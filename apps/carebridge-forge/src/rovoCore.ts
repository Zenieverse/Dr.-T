// ============================================================================
// CAREBRIDGE FORGE — ROVO AGENT DISPATCH CORE
// Handles the 4 manifest Rovo actions with strict non-diagnostic guardrails,
// explicit missing-context reporting, and unverified AI labeling.
// ============================================================================

import {
  buildCareReentryBriefInForge,
  CareBridgeForgeAdapters,
  ForgeConfluencePageSummary,
  loadCareVault,
} from './coreService.js';
import {
  privacySafeSourceText,
  sanitizeAtlassianOpenUrl,
  sanitizeSearchQuery,
} from './privacyGuard.js';

export type CareRovoActionKey =
  | 'summarize-care-context'
  | 'retrieve-care-knowledge'
  | 'summarize-followup-tasks'
  | 'prepare-care-handoff';

export interface CareRovoActionPayload {
  actionKey?: CareRovoActionKey;
  contextRef?: string;
  issueKey?: string;
  query?: string;
  statusFilter?: string;
  taskId?: string;
  context?: {
    accountId?: string;
    principal?: { accountId?: string };
    extension?: {
      issue?: { key?: string };
      request?: { key?: string };
    };
  };
}

export async function dispatchCareRovoAction(
  adapters: CareBridgeForgeAdapters,
  payload: CareRovoActionPayload
) {
  const actionKey: CareRovoActionKey = payload.actionKey || 'summarize-care-context';
  const unverifiedBanner = 'AI-Generated Output — Unverified until reviewed by an authorized human';
  const nonClinicalNotice =
    'CareBridge Healthcare Navigator assists with non-emergency care coordination and documentation lookup only. Not a clinician or diagnostic system.';

  if (actionKey === 'retrieve-care-knowledge') {
    const query = sanitizeSearchQuery(payload.query || '');
    let pages: ForgeConfluencePageSummary[];
    let searchUnavailable = false;
    try {
      pages = await adapters.searchConfluencePages(query);
    } catch {
      // Do not collapse an authorization/API outage into a successful zero-result search.
      pages = [];
      searchUnavailable = true;
    }
    return {
      actionKey,
      unverifiedBanner,
      nonClinicalNotice,
      sourceAvailability: searchUnavailable ? 'unavailable' : 'available',
      verifiedSourcePages: pages.map((pg) => ({
        id: pg.id,
        title: privacySafeSourceText(pg.title, 'Page title withheld by CareBridge privacy guard.'),
        spaceKey: pg.spaceKey,
        excerpt: privacySafeSourceText(pg.excerpt, 'Page excerpt withheld by CareBridge privacy guard.'),
        openUrl: sanitizeAtlassianOpenUrl(pg.openUrl),
      })),
      missingInformation: searchUnavailable
        ? ['Confluence knowledge search is currently unavailable or access could not be confirmed. No guidance was retrieved. Try again later or ask an authorized administrator to verify access.']
        : pages.length === 0
          ? ['No authorized Confluence pages matched this topic in current user scope.']
          : [],
    };
  }

  if (actionKey === 'summarize-followup-tasks') {
    const vault = await loadCareVault(adapters);
    const filter = (payload.statusFilter || '').trim().toLowerCase();
    const requestedTaskId = (payload.taskId || '').trim().slice(0, 100);
    const tasks = vault.tasks.filter((task) =>
      (!filter || task.status.toLowerCase() === filter) &&
      (!requestedTaskId || task.id === requestedTaskId)
    );
    const missingDue = tasks.filter((t) => !t.dueDate).length;
    const missingInformation: string[] = [];
    if (tasks.length === 0) missingInformation.push(requestedTaskId
      ? `No saved CareBridge task with ID ${requestedTaskId} was found in the signed-in user's workspace.`
      : 'No CareBridge follow-up tasks matched the requested filter.');
    if (missingDue > 0) missingInformation.push(`${missingDue} task(s) do not yet have a confirmed target due date.`);

    return {
      actionKey,
      unverifiedBanner,
      nonClinicalNotice,
      lookup: requestedTaskId ? { taskId: requestedTaskId, found: tasks.length === 1 } : null,
      userRecordedTasks: (requestedTaskId ? tasks : tasks.slice(0, 15)).map((t) => ({
        id: t.id,
        contextRef: t.contextRef,
        description: t.description,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate || null,
        responsibleAssignee: t.responsibleAssignee,
        jsmRequestKey: t.jsmRequestKey || null,
      })),
      missingInformation,
    };
  }

  // 'summarize-care-context' or 'prepare-care-handoff' -> 4-bucket brief
  const issueKey =
    payload.issueKey || payload.context?.extension?.request?.key || payload.context?.extension?.issue?.key;
  const brief = await buildCareReentryBriefInForge(adapters, {
    issueKey,
    query: payload.contextRef || payload.query,
  });

  return {
    actionKey,
    unverifiedBanner,
    nonClinicalNotice,
    brief,
  };
}
