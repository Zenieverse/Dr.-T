/**
 * Presage VitalGarden — Consent, Data Minimization & Accessibility Service
 * Handles explicit camera consent, SDK telemetry opt-in/out, opt-in reflection (OFF by default),
 * consent withdrawal, and owner-scoped consent persistence.
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import type {
  VitalGardenAccessibilitySettings,
  VitalGardenConsentRecord,
  VitalGardenUserGoals,
} from '../types/vitalGarden';

export const VITALGARDEN_CONSENT_VERSION = 'vg-consent-2026-r2-v2';

const CONSENT_STORAGE_PREFIX = 'drt_vg_consent_v1_';
const A11Y_STORAGE_KEY = 'drt_vg_a11y_v1';
const GOALS_STORAGE_PREFIX = 'drt_vg_goals_v1_';

let cachedBrowserAuthUid: string | null = null;

export async function getVitalGardenBrowserFirebase(): Promise<{ db: any; auth: any } | null> {
  if (typeof window === 'undefined') return null;
  try {
    const mod = await import('./firebase');
    cachedBrowserAuthUid = mod.auth?.currentUser?.uid || null;
    return { db: mod.db, auth: mod.auth };
  } catch {
    return null;
  }
}

export const VITALGARDEN_PRIVACY_DISCLOSURES = [
  {
    title: 'Purpose of Camera Sensing & Camera-Free Option',
    detail:
      'Your webcam is used solely during consented Live Camera Garden sessions to power real-time botanical animations via @smartspectra/node-sdk. You can use Camera-Free Mindfulness Studio anytime with your camera off.',
  },
  {
    title: 'Sampled Frame Format & Measurements Produced',
    detail:
      'Browser video is downsampled in memory to 320x240 RGB frames (max 1280x960) over HTTPS. On CPU Linux hosts, VitalGarden requests breathing rate (RPM), amplitude, and trace; on compatible Vulkan/GPU runtimes it also requests pulse rate (BPM), HRV, and expression cues.',
  },
  {
    title: 'SmartSpectra Telemetry: OFF by Default (Opt-In)',
    detail:
      'Although upstream @smartspectra/node-sdk v3.4.0 defaults enableTelemetry to ON if omitted, VitalGarden explicitly sets enableTelemetry: false by default so aggregate SDK telemetry is OFF unless you turn it on below or in Privacy Settings.',
  },
  {
    title: 'Upstream Presage API & Retention Limits',
    detail:
      'Live sessions authenticate on the server with PRESAGE_API_KEY and communicate with Presage Technologies APIs during active processing. Any upstream server request logs or opted-in telemetry are governed by Presage Technologies policies and cannot be remotely deleted by VitalGarden.',
  },
  {
    title: 'Local & Firestore Storage (Zero Raw Video)',
    detail:
      'Raw camera frames exist only in volatile RAM for the native FFI call and are never saved to disk, Firestore, or cloud storage. Only minimal participation summaries (session ID, timestamps, duration, mode, availability, garden unlocks) are kept locally or in your signed-in Firestore account for 7, 30, or 90 days (or Manual Only).',
  },
  {
    title: 'Consent Withdrawal, Erasure & Opt-In AI (OFF by Default)',
    detail:
      'Withdrawing consent immediately stops the webcam, tears down the native SDK session, and revokes AI opt-in. You can delete individual or all saved summaries anytime. Optional post-session Gemini reflections are strictly OFF by default and never receive camera frames or physiological numbers.',
  },
];

export function resolveVitalGardenUserId(explicitUid?: string | null): string {
  const activeUid = explicitUid || cachedBrowserAuthUid;
  if (activeUid) {
    return activeUid;
  }
  try {
    let guestId = localStorage.getItem('drt_vg_guest_uid');
    if (!guestId) {
      guestId = `guest_vg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      localStorage.setItem('drt_vg_guest_uid', guestId);
    }
    return guestId;
  } catch {
    return 'guest_vg_session';
  }
}

function normalizeRetentionDays(val: unknown): 0 | 7 | 30 | 90 {
  if (val === 0 || val === 7 || val === 30 || val === 90) return val;
  return 30;
}

export function createDefaultConsentRecord(userId: string): VitalGardenConsentRecord {
  return {
    userId,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    cameraConsentGranted: false,
    telemetryEnabled: false, // App default OFF (overrides SDK constructor default true); opt-in only
    aiReflectionOptIn: false, // Strictly OFF by default
    retentionDays: 30,
    consentGrantedAt: null,
    consentWithdrawnAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export class VitalGardenPrivacyService {
  public static async loadConsent(): Promise<VitalGardenConsentRecord> {
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const fallback = createDefaultConsentRecord(userId);

    try {
      const localRaw = localStorage.getItem(`${CONSENT_STORAGE_PREFIX}${userId}`);
      if (localRaw) {
        const parsed = JSON.parse(localRaw) as Partial<VitalGardenConsentRecord>;
        Object.assign(fallback, {
          ...parsed,
          userId,
          cameraConsentGranted: Boolean(parsed.cameraConsentGranted),
          telemetryEnabled: Boolean(parsed.telemetryEnabled === true),
          aiReflectionOptIn: Boolean(parsed.aiReflectionOptIn === true),
          retentionDays: normalizeRetentionDays(parsed.retentionDays),
        });
      }
    } catch {
      // ignore local parse issues
    }

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      try {
        const snap = await getDoc(doc(fb.db, 'vitalgarden_consents', userId));
        if (snap.exists()) {
          const remote = snap.data() as Partial<VitalGardenConsentRecord>;
          const merged: VitalGardenConsentRecord = {
            ...fallback,
            ...remote,
            userId,
            cameraConsentGranted: Boolean(remote.cameraConsentGranted),
            telemetryEnabled: remote.telemetryEnabled === true,
            aiReflectionOptIn: remote.aiReflectionOptIn === true,
            retentionDays: normalizeRetentionDays(remote.retentionDays ?? fallback.retentionDays),
          };
          try {
            localStorage.setItem(`${CONSENT_STORAGE_PREFIX}${userId}`, JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        }
      } catch (err) {
        console.warn('[VitalGardenPrivacyService] Firestore consent load fallback:', err);
      }
    }

    return fallback;
  }

  public static async saveConsent(
    updates: Partial<
      Pick<
        VitalGardenConsentRecord,
        'cameraConsentGranted' | 'telemetryEnabled' | 'aiReflectionOptIn' | 'retentionDays'
      >
    >
  ): Promise<VitalGardenConsentRecord> {
    const fb = await getVitalGardenBrowserFirebase();
    const current = await this.loadConsent();
    const now = new Date().toISOString();

    const nextCamera =
      updates.cameraConsentGranted !== undefined
        ? updates.cameraConsentGranted
        : current.cameraConsentGranted;

    const nextRecord: VitalGardenConsentRecord = {
      userId: current.userId,
      consentVersion: VITALGARDEN_CONSENT_VERSION,
      cameraConsentGranted: nextCamera,
      telemetryEnabled:
        updates.telemetryEnabled !== undefined
          ? updates.telemetryEnabled === true
          : current.telemetryEnabled === true,
      aiReflectionOptIn:
        updates.aiReflectionOptIn !== undefined
          ? updates.aiReflectionOptIn === true
          : current.aiReflectionOptIn === true,
      retentionDays:
        updates.retentionDays !== undefined
          ? normalizeRetentionDays(updates.retentionDays)
          : normalizeRetentionDays(current.retentionDays),
      consentGrantedAt: nextCamera
        ? current.consentGrantedAt || now
        : current.consentGrantedAt,
      consentWithdrawnAt: nextCamera ? null : now,
      updatedAt: now,
    };

    try {
      localStorage.setItem(`${CONSENT_STORAGE_PREFIX}${current.userId}`, JSON.stringify(nextRecord));
    } catch {
      // ignore
    }

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === current.userId) {
      try {
        await setDoc(doc(fb.db, 'vitalgarden_consents', current.userId), nextRecord, {
          merge: true,
        });
      } catch (err) {
        console.warn('[VitalGardenPrivacyService] Firestore consent write notice:', err);
      }
    }

    return nextRecord;
  }

  public static async grantCameraConsent(options?: {
    telemetryEnabled?: boolean;
    aiReflectionOptIn?: boolean;
    retentionDays?: 0 | 7 | 30 | 90;
  }): Promise<VitalGardenConsentRecord> {
    const now = new Date().toISOString();
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const current = await this.loadConsent();

    const record: VitalGardenConsentRecord = {
      userId,
      consentVersion: VITALGARDEN_CONSENT_VERSION,
      cameraConsentGranted: true,
      telemetryEnabled:
        options?.telemetryEnabled !== undefined
          ? options.telemetryEnabled === true
          : current.telemetryEnabled === true,
      aiReflectionOptIn: options?.aiReflectionOptIn === true,
      retentionDays:
        options?.retentionDays !== undefined
          ? normalizeRetentionDays(options.retentionDays)
          : normalizeRetentionDays(current.retentionDays),
      consentGrantedAt: now,
      consentWithdrawnAt: null,
      updatedAt: now,
    };

    try {
      localStorage.setItem(`${CONSENT_STORAGE_PREFIX}${userId}`, JSON.stringify(record));
    } catch {
      // ignore
    }

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      try {
        await setDoc(doc(fb.db, 'vitalgarden_consents', userId), record, { merge: true });
      } catch (err) {
        console.warn('[VitalGardenPrivacyService] Firestore consent save notice:', err);
      }
    }

    return record;
  }

  public static async withdrawConsent(): Promise<VitalGardenConsentRecord> {
    return this.saveConsent({
      cameraConsentGranted: false,
      aiReflectionOptIn: false,
    });
  }

  public static loadAccessibility(): VitalGardenAccessibilitySettings {
    const systemReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const defaults: VitalGardenAccessibilitySettings = {
      reducedMotion: systemReducedMotion,
      highContrast: false,
      guidedBreathingEnabled: true,
      soundCueMuted: true,
    };

    try {
      const raw = localStorage.getItem(A11Y_STORAGE_KEY);
      if (raw) {
        return { ...defaults, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return defaults;
  }

  public static saveAccessibility(
    settings: VitalGardenAccessibilitySettings
  ): VitalGardenAccessibilitySettings {
    try {
      localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    return settings;
  }

  public static loadUserGoals(explicitUserId?: string): VitalGardenUserGoals {
    const userId = resolveVitalGardenUserId(explicitUserId);
    const defaults: VitalGardenUserGoals = {
      dailyMinutesGoal: 5,
      weeklySessionsGoal: 4,
      focusIntention: 'Take unhurried breathing pauses away from screen rush.',
    };
    try {
      const raw = localStorage.getItem(`${GOALS_STORAGE_PREFIX}${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VitalGardenUserGoals>;
        return {
          dailyMinutesGoal: Math.max(1, Math.min(60, Number(parsed.dailyMinutesGoal) || 5)),
          weeklySessionsGoal: Math.max(1, Math.min(21, Number(parsed.weeklySessionsGoal) || 4)),
          focusIntention:
            typeof parsed.focusIntention === 'string' && parsed.focusIntention.trim()
              ? parsed.focusIntention.slice(0, 140)
              : defaults.focusIntention,
        };
      }
    } catch {
      // ignore
    }
    return defaults;
  }

  public static saveUserGoals(goals: VitalGardenUserGoals, explicitUserId?: string): VitalGardenUserGoals {
    const userId = resolveVitalGardenUserId(explicitUserId);
    const clean: VitalGardenUserGoals = {
      dailyMinutesGoal: Math.max(1, Math.min(60, Math.round(Number(goals.dailyMinutesGoal) || 5))),
      weeklySessionsGoal: Math.max(1, Math.min(21, Math.round(Number(goals.weeklySessionsGoal) || 4))),
      focusIntention: String(goals.focusIntention || '').trim().slice(0, 140),
    };
    try {
      localStorage.setItem(`${GOALS_STORAGE_PREFIX}${userId}`, JSON.stringify(clean));
    } catch {
      // ignore
    }
    return clean;
  }
}
