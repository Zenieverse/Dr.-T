// ============================================================================
// CAREBRIDGE FORGE — CORE CARE-NAVIGATION SERVICE & KVS STORE
// Strictly isolated per-user Forge KVS prefix (`carebridge:v1:user:<id>:...`)
// Never shares identifiers or storage keys with HatBridge.
// ============================================================================

import { createHash, randomUUID } from 'node:crypto';

import {
  assertMinimizedFollowUpText,
  CareBridgeForgeError,
  sanitizeAtlassianOpenUrl,
  privacySafeSourceText,
  sanitizeSearchQuery,
  validateIssueKey,
  validateNumericId,
} from './privacyGuard.js';

export interface ForgeCareTask {
  id: string;
  contextRef: string;
  description: string;
  priority: 'routine' | 'soon' | 'time_sensitive';
  dueDate?: string;
  responsibleAssignee: string;
  status: 'open' | 'scheduled' | 'waiting_external' | 'completed' | 'deferred';
  jsmRequestKey?: string;
  jsmRequestUrl?: string;
  confluencePageId?: string;
  confluenceUrl?: string;
  updatedAt: string;
}

export interface ForgeJsmServiceDeskSummary {
  id: string;
  projectKey: string;
  projectName: string;
  requestTypes: Array<{ id: string; name: string }>;
  requestTypesStatus?: 'available' | 'empty' | 'unavailable';
}

/**
 * Resolve request types independently per service desk. A permission or API
 * failure for one desk must not erase other desks that were read successfully.
 */
export async function hydrateJsmServiceDesks<T extends { id: string }>(
  desks: T[],
  fetchRequestTypes: (deskId: string) => Promise<Array<{ id: string; name: string }>>,
): Promise<Array<T & Pick<ForgeJsmServiceDeskSummary, 'requestTypes' | 'requestTypesStatus'>>> {
  return Promise.all(desks.map(async (desk) => {
    try {
      const requestTypes = await fetchRequestTypes(desk.id);
      return {
        ...desk,
        requestTypes,
        requestTypesStatus: requestTypes.length ? 'available' as const : 'empty' as const,
      };
    } catch {
      return {
        ...desk,
        requestTypes: [],
        requestTypesStatus: 'unavailable' as const,
      };
    }
  }));
}

export interface ForgeJsmRequestSummary {
  issueId: string;
  issueKey: string;
  serviceDeskId: string;
  requestTypeId: string;
  summary: string;
  status: string;
  createdDate: string;
  openUrl: string;
}

export interface ForgeJsmRequestComment {
  id: string;
  body: string;
  isPublic: boolean;
  createdDate: string;
}

export interface ForgeConfluencePageSummary {
  id: string;
  title: string;
  spaceKey: string;
  excerpt: string;
  openUrl: string;
  updatedAt: string;
}

export interface ForgeCareAuditItem {
  id: string;
  timestamp: string;
  action: string;
  summary: string;
}

export interface ForgeCareWorkspaceVault {
  schemaVersion: 1;
  navigationContext: string;
  tasks: ForgeCareTask[];
  linkedPageIds: string[];
  linkedRequestKeys: string[];
  auditLog: ForgeCareAuditItem[];
}

export interface CareBridgeForgeAdapters {
  getUserAccountId: () => string;
  kvsGet: <T = unknown>(key: string) => Promise<T | undefined>;
  kvsSet: (key: string, value: unknown) => Promise<void>;
  kvsSetApproval: (key: string, value: unknown, ttlSeconds: number) => Promise<void>;
  kvsGetApproval: <T = unknown>(key: string) => Promise<T | undefined>;
  kvsSetIfAbsent: (key: string, value: unknown, ttlSeconds: number) => Promise<boolean>;
  kvsDelete: (key: string) => Promise<void>;
  fetchJsmServiceDesks: () => Promise<ForgeJsmServiceDeskSummary[]>;
  fetchJsmRequests: () => Promise<ForgeJsmRequestSummary[]>;
  fetchJsmRequestByKey: (issueKey: string) => Promise<ForgeJsmRequestSummary | null>;
  fetchJsmRequestComments?: (issueKey: string) => Promise<ForgeJsmRequestComment[]>;
  createJsmRequest: (input: {
    serviceDeskId: string;
    requestTypeId: string;
    summary: string;
    description: string;
  }) => Promise<ForgeJsmRequestSummary>;
  searchConfluencePages: (query: string) => Promise<ForgeConfluencePageSummary[]>;
  fetchConfluencePageById: (pageId: string) => Promise<ForgeConfluencePageSummary | null>;
}

export interface CareBridgeFourBucketBrief {
  generatedAt: string;
  navigationContext: string;
  nonClinicalNotice: string;
  verifiedSourceInformation: Array<{ label: string; detail: string; openUrl?: string }>;
  userRecordedInformation: Array<{ taskId: string; description: string; status: string; priority: string; dueDate?: string }>;
  aiGeneratedSuggestionUnconfirmed: {
    label: 'AI-Generated Suggestion — Unconfirmed';
    suggestedNextStep: string;
    humanReviewed: false;
  };
  missingOrUnavailableContext: string[];
  sourceAvailability: {
    jsmRequests: 'available' | 'empty' | 'not_found' | 'unavailable';
    confluence: 'available' | 'empty' | 'unavailable';
  };
}

export function vaultKeyForUser(accountId: string): string {
  const clean = (accountId || '').trim();
  if (!clean) {
    throw new CareBridgeForgeError('AUTH_CONTEXT_REQUIRED', 'Verified Atlassian accountId is required.');
  }
  return `carebridge:v1:user:${clean}:workspace`;
}

function emptyVault(): ForgeCareWorkspaceVault {
  return {
    schemaVersion: 1,
    navigationContext: 'Non-Emergency Follow-Up Navigation',
    tasks: [],
    linkedPageIds: [],
    linkedRequestKeys: [],
    auditLog: [],
  };
}

export async function loadCareVault(adapters: CareBridgeForgeAdapters): Promise<ForgeCareWorkspaceVault> {
  const key = vaultKeyForUser(adapters.getUserAccountId());
  const existing = await adapters.kvsGet<ForgeCareWorkspaceVault>(key);
  if (!existing || existing.schemaVersion !== 1) {
    return emptyVault();
  }
  return {
    schemaVersion: 1,
    navigationContext: privacySafeSourceText(existing.navigationContext, 'Non-Emergency Follow-Up Navigation'),
    tasks: Array.isArray(existing.tasks)
      ? existing.tasks.map((task) => ({
          ...task,
          contextRef: privacySafeSourceText(task?.contextRef, 'Context withheld by CareBridge privacy guard.'),
          description: privacySafeSourceText(task?.description, 'Task description withheld by CareBridge privacy guard.'),
          responsibleAssignee: privacySafeSourceText(task?.responsibleAssignee, 'Care Coordinator'),
        }))
      : [],
    linkedPageIds: Array.isArray(existing.linkedPageIds) ? existing.linkedPageIds : [],
    linkedRequestKeys: Array.isArray(existing.linkedRequestKeys) ? existing.linkedRequestKeys : [],
    auditLog: Array.isArray(existing.auditLog)
      ? existing.auditLog.map((event) => ({
          ...event,
          summary: privacySafeSourceText(event?.summary, 'Audit detail withheld by CareBridge privacy guard.'),
        }))
      : [],
  };
}

export async function saveCareVault(
  adapters: CareBridgeForgeAdapters,
  vault: ForgeCareWorkspaceVault
): Promise<ForgeCareWorkspaceVault> {
  const key = vaultKeyForUser(adapters.getUserAccountId());
  await adapters.kvsSet(key, vault);
  return vault;
}

export async function getCareWorkspaceSnapshot(
  adapters: CareBridgeForgeAdapters,
  opts?: { issueKey?: string; pageId?: string }
) {
  const vault = await loadCareVault(adapters);
  // Global-page and Confluence contexts may not supply an issue key. Resolve one
  // only when exactly one open task already carries an explicit JSM link.
  const linkedTaskKeys = [...new Set(vault.tasks
    .filter((task) => task.status !== 'completed' && task.jsmRequestKey)
    .map((task) => String(task.jsmRequestKey).toUpperCase()))];
  const unlinkedOpenTasks = vault.tasks.filter((task) => task.status !== 'completed' && !task.jsmRequestKey);
  const recordedRequestKeys = [...new Set((vault.linkedRequestKeys || []).map((key) => String(key).toUpperCase()))];
  const linkedOpenKeys = linkedTaskKeys.length
    ? linkedTaskKeys
    : unlinkedOpenTasks.length === 1 && recordedRequestKeys.length === 1
      ? recordedRequestKeys
      : [];
  const contextualIssueKey = opts?.issueKey || (linkedOpenKeys.length === 1 ? linkedOpenKeys[0] : undefined);

  const settled = await Promise.allSettled([
    contextualIssueKey ? adapters.fetchJsmRequestByKey(validateIssueKey(contextualIssueKey)) : Promise.resolve(null),
    opts?.pageId ? adapters.fetchConfluencePageById(validateNumericId(opts.pageId, 'Page ID')) : Promise.resolve(null),
    adapters.fetchJsmServiceDesks(),
    adapters.fetchJsmRequests(),
    adapters.searchConfluencePages(''),
  ]);
  const currentRequest = settled[0].status === 'fulfilled' ? settled[0].value : null;
  const currentPage = settled[1].status === 'fulfilled' ? settled[1].value : null;
  const serviceDesks = settled[2].status === 'fulfilled' ? settled[2].value : [];
  const recentRequests = settled[3].status === 'fulfilled' ? settled[3].value : [];
  const recentPages = settled[4].status === 'fulfilled' ? settled[4].value : [];
  const sourceAvailability = {
    currentRequest: !contextualIssueKey ? 'not_requested' : settled[0].status === 'rejected' ? 'unavailable' : currentRequest ? 'available' : 'not_found',
    currentPage: !opts?.pageId ? 'not_requested' : settled[1].status === 'rejected' ? 'unavailable' : currentPage ? 'available' : 'not_found',
    serviceDesks: settled[2].status === 'rejected' ? 'unavailable' : serviceDesks.length ? 'available' : 'empty',
    recentRequests: settled[3].status === 'rejected' ? 'unavailable' : recentRequests.length ? 'available' : 'empty',
    recentPages: settled[4].status === 'rejected' ? 'unavailable' : recentPages.length ? 'available' : 'empty',
  } as const;

  const safeRequest = (request: ForgeJsmRequestSummary): ForgeJsmRequestSummary => ({
    ...request,
    summary: privacySafeSourceText(request.summary, 'Request summary withheld by CareBridge privacy guard.'),
    openUrl: sanitizeAtlassianOpenUrl(request.openUrl) || '',
  });
  const safePage = (page: ForgeConfluencePageSummary): ForgeConfluencePageSummary => ({
    ...page,
    title: privacySafeSourceText(page.title, 'Page title withheld by CareBridge privacy guard.'),
    excerpt: privacySafeSourceText(page.excerpt, 'Page excerpt withheld by CareBridge privacy guard.'),
    openUrl: sanitizeAtlassianOpenUrl(page.openUrl) || '',
  });

  return {
    currentRequest: currentRequest ? safeRequest(currentRequest) : null,
    currentPage: currentPage ? safePage(currentPage) : null,
    serviceDesks,
    recentRequests: recentRequests.slice(0, 8).map(safeRequest),
    recentPages: recentPages.slice(0, 8).map(safePage),
    sourceAvailability,
    vault,
  };
}

function validateTaskPriority(value?: string): ForgeCareTask['priority'] {
  if (value === undefined || value === '') return 'routine';
  const allowed: ForgeCareTask['priority'][] = ['routine', 'soon', 'time_sensitive'];
  if (!allowed.includes(value as ForgeCareTask['priority'])) {
    throw new CareBridgeForgeError('INVALID_TASK_PRIORITY', 'Priority must be routine, soon, or time_sensitive.');
  }
  return value as ForgeCareTask['priority'];
}

function validateTaskDueDate(value?: string): string | undefined {
  if (value === undefined || value === '') return undefined;
  const raw = String(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new CareBridgeForgeError('INVALID_TASK_DUE_DATE', 'Due date must use YYYY-MM-DD format.');
  }
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw new CareBridgeForgeError('INVALID_TASK_DUE_DATE', 'Due date must be a real calendar date.');
  }
  return raw;
}

export async function recordCareTaskInForge(
  adapters: CareBridgeForgeAdapters,
  input: {
    contextRef: string;
    description: string;
    priority?: ForgeCareTask['priority'];
    dueDate?: string;
    responsibleAssignee?: string;
    jsmRequestKey?: string;
    confluencePageId?: string;
  }
): Promise<ForgeCareTask> {
  const vault = await loadCareVault(adapters);
  const contextRef = assertMinimizedFollowUpText(input.contextRef || vault.navigationContext, 'Context reference');
  const description = assertMinimizedFollowUpText(input.description, 'Task description');
  const rawAssignee = String(input.responsibleAssignee || '').trim();
  const assignee = rawAssignee ? assertMinimizedFollowUpText(rawAssignee, 'Responsible assignee').slice(0, 80) : 'Care Coordinator';
  const priority = validateTaskPriority(input.priority);
  const dueDate = validateTaskDueDate(input.dueDate);

  let linkedReq: ForgeJsmRequestSummary | null = null;
  if (input.jsmRequestKey) {
    const cleanKey = validateIssueKey(input.jsmRequestKey);
    linkedReq = await adapters.fetchJsmRequestByKey(cleanKey).catch(() => null);
    if (!vault.linkedRequestKeys.includes(cleanKey)) {
      vault.linkedRequestKeys = [cleanKey, ...vault.linkedRequestKeys].slice(0, 25);
    }
  }

  let linkedPage: ForgeConfluencePageSummary | null = null;
  if (input.confluencePageId) {
    const cleanPageId = validateNumericId(input.confluencePageId, 'Confluence page ID');
    linkedPage = await adapters.fetchConfluencePageById(cleanPageId).catch(() => null);
    if (!vault.linkedPageIds.includes(cleanPageId)) {
      vault.linkedPageIds = [cleanPageId, ...vault.linkedPageIds].slice(0, 25);
    }
  }

  const now = new Date().toISOString();
  const task: ForgeCareTask = {
    id: `cb-task-${Date.now().toString(36)}`,
    contextRef,
    description,
    priority,
    dueDate,
    responsibleAssignee: assignee,
    status: 'open',
    jsmRequestKey: linkedReq?.issueKey || (input.jsmRequestKey ? validateIssueKey(input.jsmRequestKey) : undefined),
    jsmRequestUrl: sanitizeAtlassianOpenUrl(linkedReq?.openUrl),
    confluencePageId: linkedPage?.id || (input.confluencePageId ? validateNumericId(input.confluencePageId, 'Page ID') : undefined),
    confluenceUrl: sanitizeAtlassianOpenUrl(linkedPage?.openUrl),
    updatedAt: now,
  };

  vault.tasks = [task, ...vault.tasks].slice(0, 50);
  vault.auditLog = [
    {
      id: `cb-audit-${Date.now().toString(36)}`,
      timestamp: now,
      action: 'task_recorded',
      summary: `Recorded follow-up task ${task.id} (${task.priority}).`,
    },
    ...vault.auditLog,
  ].slice(0, 80);

  await saveCareVault(adapters, vault);
  return task;
}

export async function linkConfluencePageInForge(
  adapters: CareBridgeForgeAdapters,
  pageId: string
): Promise<ForgeConfluencePageSummary> {
  const cleanPageId = validateNumericId(pageId, 'Confluence page ID');
  const page = await adapters.fetchConfluencePageById(cleanPageId);
  if (!page) {
    throw new CareBridgeForgeError('CONFLUENCE_PAGE_UNAVAILABLE', 'Authorized Confluence page could not be retrieved.');
  }
  const vault = await loadCareVault(adapters);
  if (!vault.linkedPageIds.includes(page.id)) {
    vault.linkedPageIds = [page.id, ...vault.linkedPageIds].slice(0, 25);
  }
  const now = new Date().toISOString();
  const sanitizedTitle = privacySafeSourceText(page.title, 'Page title withheld by CareBridge privacy guard.');
  const sanitizedExcerpt = privacySafeSourceText(page.excerpt, 'Page excerpt withheld by CareBridge privacy guard.');
  const sanitizedOpenUrl = sanitizeAtlassianOpenUrl(page.openUrl) || '';
  vault.auditLog = [
    {
      id: `cb-audit-${Date.now().toString(36)}`,
      timestamp: now,
      action: 'confluence_linked',
      summary: `Linked authorized Confluence guidance page ${page.id} (${privacySafeSourceText(page.title, 'title withheld by CareBridge privacy guard')}).`,
    },
    ...vault.auditLog,
  ].slice(0, 80);
  await saveCareVault(adapters, vault);
  return {
    ...page,
    title: sanitizedTitle,
    excerpt: sanitizedExcerpt,
    openUrl: sanitizedOpenUrl,
  };
}

interface JsmFollowUpApprovalPayload {
  serviceDeskId: string;
  requestTypeId: string;
  summary: string;
  description: string;
  taskIdToLink?: string;
}

interface StoredJsmFollowUpApproval {
  accountId: string;
  claimedAt: string;
  payloadDigest: string;
  expiresAt: string;
}

const JSM_APPROVAL_TTL_SECONDS = 300;
const JSM_APPROVAL_TOMBSTONE_TTL_SECONDS = 600;

function normalizeJsmApprovalPayload(input: JsmFollowUpApprovalPayload): JsmFollowUpApprovalPayload {
  return {
    serviceDeskId: validateNumericId(input.serviceDeskId, 'Service Desk ID'),
    requestTypeId: validateNumericId(input.requestTypeId, 'Request Type ID'),
    summary: assertMinimizedFollowUpText(input.summary, 'JSM Request Summary'),
    description: assertMinimizedFollowUpText(input.description, 'JSM Request Description'),
    taskIdToLink: input.taskIdToLink ? String(input.taskIdToLink).slice(0, 100) : undefined,
  };
}

function jsmApprovalDigest(input: JsmFollowUpApprovalPayload): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

function jsmApprovalStorageKey(accountId: string, token: string): string {
  return `${vaultKeyForUser(accountId)}:approval:${token}`;
}

export async function prepareJsmFollowUpApprovalInForge(
  adapters: CareBridgeForgeAdapters,
  input: JsmFollowUpApprovalPayload
): Promise<{ approvalToken: string; expiresAt: string; requestPreview: { serviceDeskId: string; requestTypeId: string; summary: string; description: string } }> {
  const payload = normalizeJsmApprovalPayload(input);
  const accountId = adapters.getUserAccountId();
  const approvalToken = randomUUID();
  const expiresAt = Date.now() + JSM_APPROVAL_TTL_SECONDS * 1000;
  const record: StoredJsmFollowUpApproval = {
    accountId,
    claimedAt: new Date(0).toISOString(),
    payloadDigest: jsmApprovalDigest(payload),
    expiresAt: new Date(expiresAt).toISOString(),
  };
  await adapters.kvsSetApproval(jsmApprovalStorageKey(accountId, approvalToken), record, JSM_APPROVAL_TTL_SECONDS);
  return {
    approvalToken,
    expiresAt: record.expiresAt,
    requestPreview: {
      serviceDeskId: payload.serviceDeskId,
      requestTypeId: payload.requestTypeId,
      summary: payload.summary,
      description: payload.description,
    },
  };
}

async function consumeJsmFollowUpApproval(
  adapters: CareBridgeForgeAdapters,
  token: string,
  payload: JsmFollowUpApprovalPayload
): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) {
    throw new CareBridgeForgeError('APPROVAL_REQUIRED', 'A valid server-issued approval token is required.');
  }
  const accountId = adapters.getUserAccountId();
  const challengeKey = jsmApprovalStorageKey(accountId, token);
  const record = await adapters.kvsGetApproval<StoredJsmFollowUpApproval>(challengeKey);
  const expiresAtMs = record ? Date.parse(record.expiresAt) : Number.NaN;
  if (!record || record.accountId !== accountId || !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    if (record && (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now())) {
      await adapters.kvsDelete(challengeKey).catch(() => undefined);
    }
    throw new CareBridgeForgeError('APPROVAL_EXPIRED_OR_INVALID', 'The approval has expired or is invalid. Review the request again.');
  }
  if (record.payloadDigest !== jsmApprovalDigest(payload)) {
    throw new CareBridgeForgeError('APPROVAL_PAYLOAD_MISMATCH', 'The request changed after approval. Review it again before creating it.');
  }

  // The Forge Custom Entity Store's FAIL_IF_EXISTS conditional create is atomic:
  // only one concurrent invocation can claim this token. The claim is retained as
  // a replay tombstone even if the upstream write outcome is uncertain.
  const claimed = await adapters.kvsSetIfAbsent(
    `${challengeKey}:consumed`,
    {
      accountId,
      claimedAt: new Date().toISOString(),
      payloadDigest: record.payloadDigest,
      expiresAt: record.expiresAt,
    },
    JSM_APPROVAL_TOMBSTONE_TTL_SECONDS,
  );
  if (!claimed) {
    throw new CareBridgeForgeError('APPROVAL_ALREADY_USED', 'This approval has already been used. Prepare a new confirmation.');
  }
  await adapters.kvsDelete(challengeKey);
}

export async function createJsmFollowUpConfirmedInForge(
  adapters: CareBridgeForgeAdapters,
  input: JsmFollowUpApprovalPayload & { approvalToken: string }
): Promise<ForgeJsmRequestSummary> {
  const payload = normalizeJsmApprovalPayload(input);
  await consumeJsmFollowUpApproval(adapters, input.approvalToken, payload);

  const created = await adapters.createJsmRequest({
    serviceDeskId: payload.serviceDeskId,
    requestTypeId: payload.requestTypeId,
    summary: payload.summary,
    description: payload.description,
  });

  const vault = await loadCareVault(adapters);
  if (!vault.linkedRequestKeys.includes(created.issueKey)) {
    vault.linkedRequestKeys = [created.issueKey, ...vault.linkedRequestKeys].slice(0, 25);
  }
  if (input.taskIdToLink) {
    vault.tasks = vault.tasks.map((t) =>
      t.id === input.taskIdToLink
        ? {
            ...t,
            jsmRequestKey: created.issueKey,
            jsmRequestUrl: sanitizeAtlassianOpenUrl(created.openUrl),
            updatedAt: new Date().toISOString(),
          }
        : t
    );
  }
  vault.auditLog = [
    {
      id: `cb-audit-${Date.now().toString(36)}`,
      timestamp: new Date().toISOString(),
      action: 'jsm_request_created',
      summary: `Created JSM follow-up request ${created.issueKey} with data-minimized summary.`,
    },
    ...vault.auditLog,
  ].slice(0, 80);
  await saveCareVault(adapters, vault);
  return {
    ...created,
    summary: privacySafeSourceText(created.summary, 'Request summary withheld by CareBridge privacy guard.'),
    openUrl: sanitizeAtlassianOpenUrl(created.openUrl) || '',
  };
}

function isMeaningfulCareSourceSummary(value: string): boolean {
  const normalized = String(value || '').replace(/\s+/g, ' ').trim();
  if (normalized.length < 12) return false;
  const generic = new Set([
    'all', 'none', 'n/a', 'na', 'test', 'todo', 'to do', 'request',
    'care coordination request', 'follow up', 'follow-up', 'help',
  ]);
  if (generic.has(normalized.toLowerCase())) return false;
  return /[a-z]{3}/i.test(normalized) && normalized.split(' ').length >= 3;
}

function isRelevantCareKnowledgePage(page: ForgeConfluencePageSummary): boolean {
  const title = String(page.title || '').toLowerCase();
  const excerpt = String(page.excerpt || '').toLowerCase();
  const combined = title + ' ' + excerpt;
  // Generic PM templates are not clinical/care-navigation evidence.
  if (/template\s*-\s*(status report|decision documentation|project plan)|project management/.test(combined)) {
    return false;
  }
  return /care navigation|care coordination|follow.?up|care transition|discharge|patient support|clinical pathway|care plan|appointment coordination|healthcare access/.test(combined);
}

export async function buildCareReentryBriefInForge(
  adapters: CareBridgeForgeAdapters,
  opts?: { issueKey?: string; query?: string }
): Promise<CareBridgeFourBucketBrief> {
  const vault = await loadCareVault(adapters);
  // On global pages, use a request only when the user's open task explicitly links
  // exactly one distinct JSM key. Never infer a link from summary similarity.
  const linkedOpenKeys = [...new Set(vault.tasks
    .filter((task) => task.status !== 'completed' && task.jsmRequestKey)
    .map((task) => String(task.jsmRequestKey).toUpperCase()))];
  const contextualIssueKey = opts?.issueKey || (linkedOpenKeys.length === 1 ? linkedOpenKeys[0] : undefined);
  const verifiedSourceInformation: CareBridgeFourBucketBrief['verifiedSourceInformation'] = [];
  const missingOrUnavailableContext: string[] = [];

  let jsmAvailability: CareBridgeFourBucketBrief['sourceAvailability']['jsmRequests'];
  let latestPublicComment: ForgeJsmRequestComment | null = null;
  if (contextualIssueKey) {
    const cleanKey = validateIssueKey(contextualIssueKey);
    try {
      const req = await adapters.fetchJsmRequestByKey(cleanKey);
      jsmAvailability = req ? 'available' : 'not_found';
      if (req) {
        verifiedSourceInformation.push({
          label: `JSM ${req.issueKey} (${req.status})`,
          detail: privacySafeSourceText(req.summary, 'Request summary withheld by CareBridge privacy guard.'),
          openUrl: sanitizeAtlassianOpenUrl(req.openUrl),
        });
        try {
          if (!adapters.fetchJsmRequestComments) throw new Error('JSM comment adapter unavailable');
          const comments = await adapters.fetchJsmRequestComments(cleanKey);
          // JSM's explicit public flag is the visibility boundary. Missing or false
          // values are treated as internal/unknown and are never surfaced.
          const publicComments = comments
            .filter((comment) => comment.isPublic === true)
            .sort((a, b) => Date.parse(b.createdDate) - Date.parse(a.createdDate));
          latestPublicComment = publicComments[0] || null;
          if (latestPublicComment) {
            verifiedSourceInformation.push({
              label: `Public JSM comment — ${req.issueKey} (unconfirmed)`,
              detail: privacySafeSourceText(latestPublicComment.body, 'Comment text withheld by CareBridge privacy guard.'),
              openUrl: sanitizeAtlassianOpenUrl(req.openUrl),
            });
          }
        } catch {
          missingOrUnavailableContext.push(`JSM comment activity for ${cleanKey} is unavailable; no comment content was used.`);
        }
      } else {
        missingOrUnavailableContext.push(`Requested JSM issue ${cleanKey} was not found in current user scope.`);
      }
    } catch {
      jsmAvailability = 'unavailable';
      missingOrUnavailableContext.push(`Jira Service Management lookup for ${cleanKey} is unavailable or access could not be confirmed. No request details were retrieved.`);
    }
  } else {
    let requests: ForgeJsmRequestSummary[] = [];
    try {
      const retrievedRequests = await adapters.fetchJsmRequests();
      requests = retrievedRequests.filter((req) => isMeaningfulCareSourceSummary(req.summary));
      jsmAvailability = retrievedRequests.length ? 'available' : 'empty';
      if (retrievedRequests.length > requests.length) {
        missingOrUnavailableContext.push('Some recent JSM requests were omitted because their summaries were blank, generic, or too short to establish meaningful administrative context.');
      }
    } catch {
      jsmAvailability = 'unavailable';
      missingOrUnavailableContext.push('Jira Service Management requests are unavailable or access could not be confirmed. No request details were retrieved.');
    }
    for (const req of requests.slice(0, 4)) {
      verifiedSourceInformation.push({
        label: `JSM ${req.issueKey} (${req.status})`,
        detail: privacySafeSourceText(req.summary, 'Request summary withheld by CareBridge privacy guard.'),
        openUrl: sanitizeAtlassianOpenUrl(req.openUrl),
      });
    }
    if (jsmAvailability === 'empty') {
      missingOrUnavailableContext.push('No authorized Jira Service Management follow-up requests found in current user scope.');
    }
  }

  let pages: ForgeConfluencePageSummary[] = [];
  let confluenceAvailability: CareBridgeFourBucketBrief['sourceAvailability']['confluence'];
  try {
    const retrievedPages = await adapters.searchConfluencePages(sanitizeSearchQuery(opts?.query || 'care coordination follow-up'));
    pages = retrievedPages.filter(isRelevantCareKnowledgePage);
    confluenceAvailability = retrievedPages.length ? 'available' : 'empty';
    if (retrievedPages.length > pages.length) {
      missingOrUnavailableContext.push('Generic project-management pages and pages without clear care-navigation relevance were excluded from verified sources.');
    }
  } catch {
    confluenceAvailability = 'unavailable';
    missingOrUnavailableContext.push('Confluence knowledge search is unavailable or access could not be confirmed. No guidance was retrieved.');
  }
  for (const pg of pages.slice(0, 4)) {
    verifiedSourceInformation.push({
      label: `Confluence ${pg.id} — ${privacySafeSourceText(pg.title, 'Page title withheld by CareBridge privacy guard.')}`,
      detail: privacySafeSourceText(pg.excerpt || `Space ${pg.spaceKey}`, 'Page excerpt withheld by CareBridge privacy guard.'),
      openUrl: sanitizeAtlassianOpenUrl(pg.openUrl),
    });
  }
  if (confluenceAvailability === 'empty') {
    missingOrUnavailableContext.push('No matching Confluence clinical knowledge pages retrieved in current user scope.');
  }

  // Older vaults may contain duplicate synthetic or repeated task records.
  // De-duplicate the brief presentation only; preserve the underlying audit/storage
  // records and never silently delete user data.
  const seenTaskFingerprints = new Set<string>();
  const userRecordedInformation = vault.tasks
    // Exclude explicitly named synthetic persistence-test fixtures from the user-facing brief.
    // Keep stored task and audit records intact; this is display-only filtering.
    .filter((t) => !/(?:CB-TASK-TEST-001|CareBridge — Synthetic Task Persistence Test)/i.test(String(t.description || '')))
    .filter((t) => {
      const fingerprint = [
        String(t.description || '').trim().toLowerCase().replace(/\s+/g, ' '),
        t.status,
        t.priority,
        t.dueDate || '',
      ].join('|');
      if (seenTaskFingerprints.has(fingerprint)) return false;
      seenTaskFingerprints.add(fingerprint);
      return true;
    })
    .map((t) => ({
      taskId: t.id,
      description: t.description,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
    }));

  if (userRecordedInformation.length === 0) {
    missingOrUnavailableContext.push('No CareBridge administrative follow-up tasks recorded yet.');
  }

  const cleanIssueKey = contextualIssueKey ? contextualIssueKey.toUpperCase() : undefined;
  const requestTasks = cleanIssueKey
    ? vault.tasks.filter((task) => task.status !== 'completed' && task.jsmRequestKey === cleanIssueKey)
    : vault.tasks.filter((task) => task.status !== 'completed');
  // A task can be recorded immediately before its JSM request is created. The
  // request-creation flow records the request key in linkedRequestKeys, but older
  // tasks may not have received taskIdToLink. Only use an unlinked task as a
  // contextual candidate when this request is known to this user's vault and
  // there is exactly one open unlinked task; never guess among multiple tasks.
  const unlinkedOpenTasks = cleanIssueKey && vault.linkedRequestKeys.includes(cleanIssueKey)
    ? vault.tasks.filter((task) => task.status !== 'completed' && !task.jsmRequestKey)
    : [];
  const openTask = requestTasks[0] || (unlinkedOpenTasks.length === 1 ? unlinkedOpenTasks[0] : undefined);
  const suggestedNextStep = latestPublicComment && openTask
    ? `Review the latest public update on JSM ${cleanIssueKey} with ${openTask.responsibleAssignee}; it is an unconfirmed administrative comment. Keep task "${openTask.description}" open until a coordinator explicitly confirms the appointment logistics.`
    : openTask
      ? `Verify status of task "${openTask.description}" (due ${openTask.dueDate || 'unspecified'}) with ${openTask.responsibleAssignee}.`
      : 'Review authorized Confluence follow-up checklist and confirm whether a non-emergency JSM coordination request is needed.';

  return {
    generatedAt: new Date().toISOString(),
    navigationContext: vault.navigationContext,
    nonClinicalNotice:
      'CareBridge provides non-emergency administrative care-navigation support only. Never treat summaries as medical diagnosis or treatment instructions.',
    verifiedSourceInformation,
    userRecordedInformation,
    aiGeneratedSuggestionUnconfirmed: {
      label: 'AI-Generated Suggestion — Unconfirmed',
      suggestedNextStep,
      humanReviewed: false,
    },
    missingOrUnavailableContext,
    sourceAvailability: { jsmRequests: jsmAvailability, confluence: confluenceAvailability },
  };
}
