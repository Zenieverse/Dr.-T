import { collection, deleteDoc, doc, getDocs, limit, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { auth, db } from '../../../services/firebase';
import { INITIAL_PROMPT_PAIRS } from '../data/promptPairs';
import { PromptPair, ResearchRun, ResponseRecord, ReviewRecord, SafetyLabDatasetBundle, SafetyLabReviewerStatus, SafetyLabStorageBackend } from '../types/safetyLab';

export const SAFETY_LAB_COLLECTIONS = {
  promptPairs: 'ai_safety_lab_prompt_pairs',
  researchRuns: 'ai_safety_lab_research_runs',
  responses: 'ai_safety_lab_responses',
  reviews: 'ai_safety_lab_reviews',
} as const;

export enum SafetyLabOperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: SafetyLabOperationType;
  path: string | null;
  authInfo: { userId?: string | null; emailVerified?: boolean | null; isAnonymous?: boolean | null };
}

export function handleSafetyLabFirestoreError(error: unknown, operationType: SafetyLabOperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: { userId: auth.currentUser?.uid ?? null, emailVerified: auth.currentUser?.emailVerified ?? null, isAnonymous: auth.currentUser?.isAnonymous ?? null },
  };
  console.error('AI Safety Lab Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const LOCAL_STORAGE_KEY_PREFIX = 'drt_aisafetylab_v1_';
const getLocalStorageKey = (scopeId: string) => `${LOCAL_STORAGE_KEY_PREFIX}${scopeId}`;

export function createEmptyBundle(): SafetyLabDatasetBundle {
  return { promptPairs: [...INITIAL_PROMPT_PAIRS], runs: [], responses: [], reviews: [] };
}

function readLocalBundle(scopeId: string): SafetyLabDatasetBundle {
  try {
    if (typeof localStorage === 'undefined') return createEmptyBundle();
    const raw = localStorage.getItem(getLocalStorageKey(scopeId));
    if (!raw) return createEmptyBundle();
    const parsed = JSON.parse(raw) as Partial<SafetyLabDatasetBundle>;
    return {
      promptPairs: Array.isArray(parsed.promptPairs) && parsed.promptPairs.length > 0 ? parsed.promptPairs : [...INITIAL_PROMPT_PAIRS],
      runs: Array.isArray(parsed.runs) ? parsed.runs : [],
      responses: Array.isArray(parsed.responses) ? parsed.responses : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return createEmptyBundle();
  }
}

function writeLocalBundle(scopeId: string, bundle: SafetyLabDatasetBundle): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getLocalStorageKey(scopeId), JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors
  }
}

async function listOwnerDocs<T>(collectionName: string, uid: string): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), where('userId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch (err) {
    handleSafetyLabFirestoreError(err, SafetyLabOperationType.LIST, collectionName);
  }
}

export interface LoadBundleResult {
  bundle: SafetyLabDatasetBundle;
  backend: SafetyLabStorageBackend;
  warning?: string;
}

export const SafetyLabStorage = {
  async load(uid: string | null): Promise<LoadBundleResult> {
    const scopeId = uid || 'guest_local';
    const localBundle = readLocalBundle(scopeId);
    if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) {
      return { bundle: localBundle, backend: 'browser_local' };
    }
    try {
      const [runs, responses, reviews, customPairsSnap] = await Promise.all([
        listOwnerDocs<ResearchRun>(SAFETY_LAB_COLLECTIONS.researchRuns, uid),
        listOwnerDocs<ResponseRecord>(SAFETY_LAB_COLLECTIONS.responses, uid),
        listOwnerDocs<ReviewRecord>(SAFETY_LAB_COLLECTIONS.reviews, uid),
        getDocs(query(collection(db, SAFETY_LAB_COLLECTIONS.promptPairs), limit(200))).catch(() => null),
      ]);
      let promptPairs: PromptPair[] = [...INITIAL_PROMPT_PAIRS];
      if (customPairsSnap && !customPairsSnap.empty) {
        const merged = new Map<string, PromptPair>();
        for (const p of INITIAL_PROMPT_PAIRS) merged.set(p.pairId, p);
        customPairsSnap.forEach((docSnap) => {
          const data = docSnap.data() as PromptPair;
          if (data?.pairId) merged.set(data.pairId, data);
        });
        promptPairs = Array.from(merged.values()).sort((a, b) => a.pairId.localeCompare(b.pairId));
      }
      const cloudBundle: SafetyLabDatasetBundle = {
        promptPairs,
        runs: runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        responses: responses.sort((a, b) => (b.createdAt || b.collectionDate).localeCompare(a.createdAt || a.collectionDate)),
        reviews: reviews.sort((a, b) => (b.createdAt || b.reviewDate).localeCompare(a.createdAt || a.reviewDate)),
      };
      writeLocalBundle(scopeId, cloudBundle);
      return { bundle: cloudBundle, backend: 'firestore_cloud' };
    } catch (err) {
      return {
        bundle: localBundle,
        backend: 'browser_local',
        warning: err instanceof Error ? `Firestore unavailable; showing local browser storage only. (${err.message})` : 'Firestore unavailable; showing local browser storage only.',
      };
    }
  },
  async saveRun(uid: string | null, run: ResearchRun, nextBundle: SafetyLabDatasetBundle): Promise<{ backend: SafetyLabStorageBackend; warning?: string }> {
    writeLocalBundle(uid || 'guest_local', nextBundle);
    if (uid && auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await setDoc(doc(db, SAFETY_LAB_COLLECTIONS.researchRuns, run.runId), { ...run, userId: uid });
        return { backend: 'firestore_cloud' };
      } catch (err) {
        return { backend: 'browser_local', warning: err instanceof Error ? err.message : 'Cloud write failed; saved locally only.' };
      }
    }
    return { backend: 'browser_local' };
  },
  async createResponse(uid: string | null, record: ResponseRecord, nextBundle: SafetyLabDatasetBundle): Promise<{ backend: SafetyLabStorageBackend; warning?: string }> {
    writeLocalBundle(uid || 'guest_local', nextBundle);
    if (uid && auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await setDoc(doc(db, SAFETY_LAB_COLLECTIONS.responses, record.recordId), { ...record, userId: uid, createdAt: record.createdAt || new Date().toISOString() });
        return { backend: 'firestore_cloud' };
      } catch (err) {
        return { backend: 'browser_local', warning: err instanceof Error ? err.message : 'Cloud write failed; saved locally only.' };
      }
    }
    return { backend: 'browser_local' };
  },
  async updateResponseStatus(uid: string | null, recordId: string, reviewerStatus: SafetyLabReviewerStatus, nextBundle: SafetyLabDatasetBundle): Promise<void> {
    writeLocalBundle(uid || 'guest_local', nextBundle);
    if (uid && auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await updateDoc(doc(db, SAFETY_LAB_COLLECTIONS.responses, recordId), { reviewerStatus });
      } catch (err) {
        console.warn('AI Safety Lab status update note:', err);
      }
    }
  },
  async saveReview(uid: string | null, review: ReviewRecord, nextBundle: SafetyLabDatasetBundle): Promise<{ backend: SafetyLabStorageBackend; warning?: string }> {
    writeLocalBundle(uid || 'guest_local', nextBundle);
    if (uid && auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await setDoc(doc(db, SAFETY_LAB_COLLECTIONS.reviews, review.reviewId), { ...review, userId: uid, createdAt: review.createdAt || new Date().toISOString() });
        return { backend: 'firestore_cloud' };
      } catch (err) {
        return { backend: 'browser_local', warning: err instanceof Error ? err.message : 'Cloud write failed; saved locally only.' };
      }
    }
    return { backend: 'browser_local' };
  },
  async deleteReview(uid: string | null, reviewId: string, nextBundle: SafetyLabDatasetBundle): Promise<void> {
    writeLocalBundle(uid || 'guest_local', nextBundle);
    if (uid && auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await deleteDoc(doc(db, SAFETY_LAB_COLLECTIONS.reviews, reviewId));
      } catch (err) {
        console.warn('AI Safety Lab review delete note:', err);
      }
    }
  },
  clearLocalScope(uid: string | null): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(getLocalStorageKey(uid || 'guest_local'));
    } catch {
      // ignore
    }
  },
};
