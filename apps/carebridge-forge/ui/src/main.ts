// ============================================================================
// CAREBRIDGE FORGE — CUSTOM UI ENTRYPOINT (@forge/bridge)
// Bundled into static/carebridge-ui/app.js via `npm run build:ui`
// Supports JSM Portal Request Detail Panel, Jira Issue Panel, Jira Global Page,
// Confluence Global Page, and Confluence Content Action.
// ============================================================================

import { invoke, router, view } from '@forge/bridge';

interface ForgeServiceDesk {
  id: string;
  projectKey: string;
  projectName: string;
  requestTypes: Array<{ id: string; name: string }>;
  requestTypesStatus: 'available' | 'empty' | 'unavailable';
}

interface ForgeJsmRequest {
  issueKey: string;
  summary: string;
  status: string;
  createdDate: string;
  openUrl: string;
}

interface ForgeConfluencePage {
  id: string;
  title: string;
  spaceKey: string;
  excerpt: string;
  openUrl: string;
}

interface SnapshotPayload {
  currentRequest?: ForgeJsmRequest | null;
  currentPage?: ForgeConfluencePage | null;
  serviceDesks: ForgeServiceDesk[];
  recentRequests: ForgeJsmRequest[];
  recentPages: ForgeConfluencePage[];
  sourceAvailability?: {
    currentRequest: 'not_requested' | 'available' | 'not_found' | 'unavailable';
    currentPage: 'not_requested' | 'available' | 'not_found' | 'unavailable';
    serviceDesks: 'available' | 'empty' | 'unavailable';
    recentRequests: 'available' | 'empty' | 'unavailable';
    recentPages: 'available' | 'empty' | 'unavailable';
  };
}

interface BriefPayload {
  generatedAt: string;
  navigationContext: string;
  nonClinicalNotice: string;
  verifiedSourceInformation: Array<{ label: string; detail: string; openUrl?: string }>;
  userRecordedInformation: Array<{ taskId: string; description: string; status: string; priority: string; dueDate?: string }>;
  aiGeneratedSuggestionUnconfirmed: {
    label: string;
    suggestedNextStep: string;
    humanReviewed: boolean;
  };
  missingOrUnavailableContext: string[];
}

let statusNotice = '';

function sanitizeOpenTarget(url?: string): string | null {
  const val = (url || '').trim();
  if (!val || /[\\\r\n\t]/.test(val)) return null;
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (/^https:\/\/[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.atlassian\.net(\/|$)/i.test(val)) return val;
  return null;
}

async function renderCareBridgeForgeUi() {
  const root = document.getElementById('carebridge-forge-root');
  if (!root) return;

  root.innerHTML = '<div class="cb-card">Loading CareBridge healthcare coordination workspace...</div>';

  try {
    const context = await view.getContext();
    const issueKey =
      (context as any)?.extension?.request?.key || (context as any)?.extension?.issue?.key;
    const pageId = (context as any)?.extension?.content?.id;
    // A JSM portal request-detail panel is already inside an existing request.
    // Never expose request creation there, even when Forge omits the request key
    // from the extension context and the backend cannot resolve currentRequest.
    const extensionType = String((context as any)?.extension?.type || '');
    const moduleKey = String((context as any)?.moduleKey || (context as any)?.extension?.moduleKey || '');
    const isPortalRequestDetail =
      extensionType.includes('portalRequestDetailPanel') ||
      moduleKey === 'carebridge-jsm-portal-panel';

    const [snapshot, brief] = await Promise.all([
      invoke<SnapshotPayload>('getCareWorkspaceSnapshot', { issueKey, pageId }),
      invoke<BriefPayload>('getCareReentryBrief', { issueKey }),
    ]);

    // Never invent Service Desk or Request Type IDs: use only values returned
    // by the current authenticated Atlassian API response.
    const defaultDesk = snapshot.serviceDesks?.find((desk) => desk.requestTypesStatus === 'available') || snapshot.serviceDesks?.[0];
    const defaultType = defaultDesk?.requestTypes?.[0];

    root.innerHTML = `
      <div class="cb-shell">
        <header class="cb-header">
          <div>
            <div class="cb-eyebrow">Dr. T — CareBridge Forge</div>
            <h1 class="cb-title">Healthcare Care-Navigation &amp; Follow-Up Continuity</h1>
          </div>
          <div class="cb-account">Signed-in Atlassian workspace</div>
        </header>
        <div class="cb-card" role="note" aria-label="CareBridge build diagnostics" style="font-size:11px;opacity:.75">
          Build: CB-PORTAL-GUARD-2026-12-22-R1 · Module: ${escapeHtml(moduleKey || 'not-reported')} · Extension: ${escapeHtml(extensionType || 'not-reported')} · Frame host: ${escapeHtml(window.location.host)}
        </div>

        <div class="cb-card cb-warning" role="note">
          ${escapeHtml(brief.nonClinicalNotice)}
        </div>

        ${snapshot.sourceAvailability && Object.values(snapshot.sourceAvailability).some((state) => state === 'unavailable')
          ? `<div class="cb-card cb-error" role="alert"><strong>Atlassian source unavailable.</strong> One or more Jira/Confluence records could not be verified. CareBridge will not treat an access failure as an empty result. Check permissions or service status and retry.</div>`
          : ''
        }
        ${snapshot.serviceDesks?.some((desk) => desk.requestTypesStatus === 'unavailable')
          ? '<div class="cb-card cb-warning" role="status">Some Service Desk request types could not be verified. CareBridge has retained other readable desks and selected a desk with verified request types where available.</div>'
          : ''
        }

        ${
          statusNotice
            ? `<div class="cb-card cb-notice" role="status">${escapeHtml(statusNotice)}</div>`
            : ''
        }

        ${
          snapshot.currentRequest
            ? `<section class="cb-card">
                <div class="cb-card-head">
                  <h2>Current JSM Request: ${escapeHtml(snapshot.currentRequest.issueKey)}</h2>
                  ${sanitizeOpenTarget(snapshot.currentRequest.openUrl)
                    ? `<button type="button" class="cb-btn cb-btn-link" data-open-url="${escapeHtml(sanitizeOpenTarget(snapshot.currentRequest.openUrl) || '')}">Open in JSM</button>`
                    : ''}
                </div>
                <p class="cb-text">${escapeHtml(snapshot.currentRequest.summary)} · <strong>${escapeHtml(snapshot.currentRequest.status)}</strong></p>
              </section>`
            : ''
        }

        ${
          snapshot.currentPage
            ? `<section class="cb-card">
                <div class="cb-card-head">
                  <h2>Current Confluence Knowledge Page</h2>
                  <div class="cb-actions">
                    <button id="cb-link-page-btn" type="button" class="cb-btn cb-btn-primary">Link Guidance to CareBridge</button>
                    ${sanitizeOpenTarget(snapshot.currentPage.openUrl)
                      ? `<button type="button" class="cb-btn cb-btn-link" data-open-url="${escapeHtml(sanitizeOpenTarget(snapshot.currentPage.openUrl) || '')}">Open Page</button>`
                      : ''}
                  </div>
                </div>
                <p class="cb-text">${escapeHtml(snapshot.currentPage.title)} (${escapeHtml(snapshot.currentPage.spaceKey)})</p>
              </section>`
            : ''
        }

        <section class="cb-card">
          <h2>Care Re-entry Brief (Strict 4-Bucket Provenance)</h2>
          <div class="cb-bucket-grid">
            <div class="cb-bucket">
              <div class="cb-bucket-label">1. Verified Source Information</div>
              <ul class="cb-list">
                ${
                  brief.verifiedSourceInformation.length > 0
                    ? brief.verifiedSourceInformation
                        .map(
                          (item) =>
                            `<li><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.detail)}${
                              sanitizeOpenTarget(item.openUrl)
                                ? ` <button type="button" class="cb-inline-open" data-open-url="${escapeHtml(sanitizeOpenTarget(item.openUrl) || '')}">Source</button>`
                                : ''
                            }</li>`
                        )
                        .join('')
                    : '<li>None retrieved in current user scope.</li>'
                }
              </ul>
            </div>

            <div class="cb-bucket">
              <div class="cb-bucket-label">2. User-Recorded Information</div>
              <ul class="cb-list">
                ${
                  brief.userRecordedInformation.length > 0
                    ? brief.userRecordedInformation
                        .map(
                          (t) =>
                            `<li>[${escapeHtml(t.status)}] ${escapeHtml(t.description)}${
                              t.dueDate ? ` (Due ${escapeHtml(t.dueDate)})` : ''
                            }</li>`
                        )
                        .join('')
                    : '<li>No administrative follow-up tasks recorded yet.</li>'
                }
              </ul>
            </div>

            <div class="cb-bucket">
              <div class="cb-bucket-label">3. ${escapeHtml(brief.aiGeneratedSuggestionUnconfirmed.label)}</div>
              <p class="cb-text">${escapeHtml(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep)}</p>
            </div>

            <div class="cb-bucket">
              <div class="cb-bucket-label">4. Missing or Unavailable Context</div>
              <ul class="cb-list">
                ${
                  brief.missingOrUnavailableContext.length > 0
                    ? brief.missingOrUnavailableContext.map((m) => `<li>${escapeHtml(m)}</li>`).join('')
                    : '<li>No missing gaps detected.</li>'
                }
              </ul>
            </div>
          </div>
        </section>

        ${isPortalRequestDetail ? '' : `<section class="cb-grid-two">
          <form id="cb-task-form" class="cb-card cb-form">
            <h2>Record Non-Emergency Follow-Up Task</h2>
            <input id="cb-task-context" class="cb-input" required value="${escapeHtml(brief.navigationContext)}" placeholder="Context reference (e.g. Post-Visit Scheduling)" />
            <textarea id="cb-task-desc" class="cb-textarea" rows="2" required placeholder="Administrative follow-up task (avoid SSN, MRN, DOB, diagnoses)"></textarea>
            <div class="cb-row">
              <select id="cb-task-priority" class="cb-select" aria-label="Task Priority">
                <option value="routine">Routine</option>
                <option value="soon">Soon</option>
                <option value="time_sensitive">Time-Sensitive</option>
              </select>
              <input id="cb-task-due" type="date" class="cb-input" aria-label="Due Date" />
            </div>
            <input id="cb-task-assignee" class="cb-input" value="Care Navigation Coordinator" placeholder="Responsible person or team" />
            <button type="submit" class="cb-btn cb-btn-primary">Save CareBridge Task</button>
          </form>

          ${snapshot.currentRequest || isPortalRequestDetail || brief.verifiedSourceInformation.some((item) => /^JSM [A-Z][A-Z0-9]+-\d+ \(/.test(item.label)) ? '' : `<form id="cb-jsm-form" class="cb-card cb-form">
            <h2>Create Jira Service Management Follow-Up Request</h2>
            <div class="cb-row">
              <input id="cb-jsm-desk" class="cb-input" value="${escapeHtml(defaultDesk?.id || '')}" placeholder="Verified Service Desk ID" required />
              <input id="cb-jsm-type" class="cb-input" value="${escapeHtml(defaultType?.id || '')}" placeholder="Verified Request Type ID" required />
            </div>
            ${defaultDesk?.requestTypesStatus === 'unavailable'
              ? '<p class="cb-error" role="status">Request types could not be verified for this service desk. Other readable desks remain available. Confirm a valid request type with your Jira administrator before submitting.</p>'
              : defaultDesk?.requestTypesStatus === 'empty'
                ? '<p class="cb-warning" role="status">No request types were returned for the selected service desk. Confirm the correct desk and request type before submitting.</p>'
                : ''}
            <input id="cb-jsm-summary" class="cb-input" required placeholder="Minimal follow-up summary (no sensitive medical IDs)" />
            <textarea id="cb-jsm-desc" class="cb-textarea" rows="2" required placeholder="Consented administrative request notes"></textarea>
            <label class="cb-checkbox">
              <input id="cb-jsm-confirm" type="checkbox" />
              <span>I confirm this JSM request uses minimal consented administrative wording and approve creating it.</span>
            </label>
            <button type="submit" class="cb-btn cb-btn-secondary">Confirm &amp; Create JSM Request</button>
          </form>`}
        </section>`}
      </div>
    `;

    wireCareBridgeHandlers(root, snapshot);
  } catch (err: any) {
    root.innerHTML = `
      <div class="cb-card cb-error">
        <h2>Atlassian Forge Bridge Unavailable</h2>
        <p>${escapeHtml(err?.message || 'Open inside Jira Service Management or Confluence after forge register, deploy, and install.')}</p>
      </div>
    `;
  }
}

function wireCareBridgeHandlers(root: HTMLElement, snapshot: SnapshotPayload) {
  root.querySelectorAll<HTMLButtonElement>('[data-open-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = sanitizeOpenTarget(btn.dataset.openUrl);
      if (target) {
        await router.open(target);
      }
    });
  });

  root.querySelector('#cb-link-page-btn')?.addEventListener('click', async () => {
    if (!snapshot.currentPage) return;
    try {
      await invoke('linkConfluencePage', { pageId: snapshot.currentPage.id });
      statusNotice = `Linked Confluence guidance "${snapshot.currentPage.title}" to CareBridge.`;
    } catch (err: any) {
      statusNotice = err?.message || 'Unable to link Confluence page.';
    }
    await renderCareBridgeForgeUi();
  });

  root.querySelector<HTMLFormElement>('#cb-task-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const created = await invoke<{ id: string }>('recordCareTask', {
        contextRef: root.querySelector<HTMLInputElement>('#cb-task-context')?.value || '',
        description: root.querySelector<HTMLTextAreaElement>('#cb-task-desc')?.value || '',
        priority: root.querySelector<HTMLSelectElement>('#cb-task-priority')?.value || 'routine',
        dueDate: root.querySelector<HTMLInputElement>('#cb-task-due')?.value || undefined,
        responsibleAssignee: root.querySelector<HTMLInputElement>('#cb-task-assignee')?.value || '',
        jsmRequestKey: snapshot.currentRequest?.issueKey,
        confluencePageId: snapshot.currentPage?.id,
      });
      statusNotice = `Saved CareBridge follow-up task ${created.id}.`;
    } catch (err: any) {
      statusNotice = err?.message || 'Unable to save CareBridge task.';
    }
    await renderCareBridgeForgeUi();
  });

  root.querySelector<HTMLFormElement>('#cb-jsm-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        serviceDeskId: root.querySelector<HTMLInputElement>('#cb-jsm-desk')?.value || '',
        requestTypeId: root.querySelector<HTMLInputElement>('#cb-jsm-type')?.value || '',
        summary: root.querySelector<HTMLInputElement>('#cb-jsm-summary')?.value || '',
        description: root.querySelector<HTMLTextAreaElement>('#cb-jsm-desc')?.value || '',
      };
      if (!root.querySelector<HTMLInputElement>('#cb-jsm-confirm')?.checked) {
        throw new Error('Tick the confirmation box after reviewing the request details.');
      }
      const approval = await invoke<{ approvalToken: string; expiresAt: string; requestPreview: { summary: string; description: string; serviceDeskId: string; requestTypeId: string } }>(
        'prepareJsmFollowUpApproval',
        payload
      );
      const approved = window.confirm(
        `Review JSM request before creation:\\n\\nDesk: ${approval.requestPreview.serviceDeskId}\\nType: ${approval.requestPreview.requestTypeId}\\nSummary: ${approval.requestPreview.summary}\\nDescription: ${approval.requestPreview.description}\\n\\nThis approval expires at ${new Date(approval.expiresAt).toLocaleTimeString()}. Create this request?`
      );
      if (!approved) {
        statusNotice = 'Request not created. Approval was not submitted.';
        await renderCareBridgeForgeUi();
        return;
      }
      const created = await invoke<ForgeJsmRequest>('createJsmFollowUpConfirmed', {
        ...payload,
        approvalToken: approval.approvalToken,
      });
      statusNotice = `Created JSM follow-up request ${created.issueKey}.`;
    } catch (err: any) {
      statusNotice = err?.message || 'Confirmation and valid Service Desk / Request Type IDs are required.';
    }
    await renderCareBridgeForgeUi();
  });
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

void renderCareBridgeForgeUi();
