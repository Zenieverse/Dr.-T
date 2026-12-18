import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hydrateJsmServiceDesks,
  buildCareReentryBriefInForge,
  createJsmFollowUpConfirmedInForge,
  getCareWorkspaceSnapshot,
  loadCareVault,
  prepareJsmFollowUpApprovalInForge,
  recordCareTaskInForge,
} from '../dist/coreService.js';
import { CareBridgeForgeError, assertMinimizedFollowUpText, privacySafeSourceText, sanitizeSearchQuery } from '../dist/privacyGuard.js';

function makeAdapters() {
  const store = new Map();
  let createCalls = 0;
  let accountId = 'atlassian-account-1';
  const adapters = {
    getUserAccountId: () => accountId,
    kvsGet: async (key) => store.get(key),
    kvsSet: async (key, value) => { store.set(key, value); },
    kvsSetApproval: async (key, value) => {
      if (store.has(key)) throw new Error('duplicate approval key');
      store.set(key, value);
    },
    kvsGetApproval: async (key) => store.get(key),
    kvsSetIfAbsent: async (key, value) => {
      if (store.has(key)) return false;
      store.set(key, value);
      return true;
    },
    kvsDelete: async (key) => { store.delete(key); },
    fetchJsmServiceDesks: async () => [],
    fetchJsmRequests: async () => [],
    fetchJsmRequestByKey: async () => null,
    createJsmRequest: async (payload) => {
      createCalls += 1;
      return {
        issueId: String(createCalls),
        issueKey: `CARE-${createCalls}`,
        serviceDeskId: payload.serviceDeskId,
        requestTypeId: payload.requestTypeId,
        summary: payload.summary,
        status: 'Waiting for support',
        createdDate: new Date().toISOString(),
        openUrl: '/servicedesk/customer/portal/1/CARE-1',
      };
    },
    searchConfluencePages: async () => [],
    fetchConfluencePageById: async () => null,
  };
  return {
    adapters,
    store,
    getCreateCalls: () => createCalls,
    setAccountId: (value) => { accountId = value; },
  };
}

const payload = {
  serviceDeskId: '1',
  requestTypeId: '10',
  summary: 'Confirm clinic transport window',
  description: 'Administrative follow-up only. No patient data.',
};

test('rejects missing or forged approval tokens without a JSM write', async () => {
  const f = makeAdapters();
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: '' }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_REQUIRED'
  );
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: '00000000-0000-4000-8000-000000000000' }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_EXPIRED_OR_INVALID'
  );
  assert.equal(f.getCreateCalls(), 0);
});

test('binds approval to the exact payload and permits the approved payload once', async () => {
  const f = makeAdapters();
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, {
      ...payload,
      description: 'Altered after approval',
      approvalToken: approval.approvalToken,
    }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_PAYLOAD_MISMATCH'
  );
  const created = await createJsmFollowUpConfirmedInForge(f.adapters, {
    ...payload,
    approvalToken: approval.approvalToken,
  });
  assert.equal(created.issueKey, 'CARE-1');
  assert.equal(f.getCreateCalls(), 1);
});

test('rejects replay and cross-account redemption', async () => {
  const f = makeAdapters();
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  f.setAccountId('different-atlassian-account');
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_EXPIRED_OR_INVALID'
  );
  f.setAccountId('atlassian-account-1');
  await createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken });
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_EXPIRED_OR_INVALID'
  );
  assert.equal(f.getCreateCalls(), 1);
});

test('rejects expired challenges and removes their stored record', async () => {
  const f = makeAdapters();
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  const key = [...f.store.keys()].find((candidate) => candidate.endsWith(approval.approvalToken));
  assert.ok(key);
  f.store.set(key, { ...f.store.get(key), expiresAt: new Date(Date.now() - 1000).toISOString() });
  await assert.rejects(
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'APPROVAL_EXPIRED_OR_INVALID'
  );
  assert.equal(f.store.has(key), false);
  assert.equal(f.getCreateCalls(), 0);
});

test('allows only one concurrent redemption for a challenge', async () => {
  const f = makeAdapters();
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  const results = await Promise.allSettled([
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken }),
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken }),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal(f.getCreateCalls(), 1);
});

test('rejects invalid task priority and malformed calendar dates before saving', async () => {
  const f = makeAdapters();
  await assert.rejects(
    recordCareTaskInForge(f.adapters, {
      contextRef: 'Post-visit scheduling',
      description: 'Confirm appointment transport window',
      priority: 'critical',
    }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'INVALID_TASK_PRIORITY'
  );
  await assert.rejects(
    recordCareTaskInForge(f.adapters, {
      contextRef: 'Post-visit scheduling',
      description: 'Confirm appointment transport window',
      dueDate: '2026-02-30',
    }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'INVALID_TASK_DUE_DATE'
  );
  assert.equal(f.store.size, 0);
});

test('accepts valid task priority and calendar date', async () => {
  const f = makeAdapters();
  const task = await recordCareTaskInForge(f.adapters, {
    contextRef: 'Post-visit scheduling',
    description: 'Confirm appointment transport window',
    priority: 'soon',
    dueDate: '2026-12-22',
  });
  assert.equal(task.priority, 'soon');
  assert.equal(task.dueDate, '2026-12-22');
});

test('blocks email addresses from minimized follow-up text', () => {
  assert.throws(
    () => assertMinimizedFollowUpText('Contact the patient at patient@example.com to confirm the visit.'),
    (error) => error instanceof CareBridgeForgeError && error.code === 'DATA_MINIMIZATION_BLOCKED'
  );
  assert.equal(
    assertMinimizedFollowUpText('Confirm the appointment window with the care coordinator.'),
    'Confirm the appointment window with the care coordinator.'
  );
});

test('blocks personal identifiers in task assignee and knowledge search inputs', async () => {
  const f = makeAdapters();
  await assert.rejects(
    recordCareTaskInForge(f.adapters, {
      contextRef: 'Post-visit scheduling',
      description: 'Confirm appointment transport window',
      responsibleAssignee: 'patient@example.com',
    }),
    (error) => error instanceof CareBridgeForgeError && error.code === 'DATA_MINIMIZATION_BLOCKED'
  );
  assert.throws(
    () => sanitizeSearchQuery('Find guidance for patient@example.com'),
    (error) => error instanceof CareBridgeForgeError && error.code === 'DATA_MINIMIZATION_BLOCKED'
  );
  assert.equal(sanitizeSearchQuery('appointment coordination guidance'), 'appointment coordination guidance');
  assert.equal(f.store.size, 0);
});

test('continues blocking diagnostic claims in task and JSM text', () => {
  assert.throws(
    () => assertMinimizedFollowUpText('You have diabetes and should start taking medication.'),
    (error) => error instanceof CareBridgeForgeError && error.code === 'NON_DIAGNOSTIC_POLICY_BLOCKED'
  );
  assert.throws(
    () => assertMinimizedFollowUpText('Please prescribe a dosage for the patient.'),
    (error) => error instanceof CareBridgeForgeError && error.code === 'NON_DIAGNOSTIC_POLICY_BLOCKED'
  );
});


test('workspace snapshot distinguishes unavailable Atlassian sources from empty results', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmServiceDesks = async () => { throw new Error('synthetic JSM outage'); };
  f.adapters.fetchJsmRequests = async () => [];
  f.adapters.searchConfluencePages = async () => { throw new Error('synthetic Confluence outage'); };
  const snapshot = await getCareWorkspaceSnapshot(f.adapters);
  assert.equal(snapshot.sourceAvailability.serviceDesks, 'unavailable');
  assert.equal(snapshot.sourceAvailability.recentRequests, 'empty');
  assert.equal(snapshot.sourceAvailability.recentPages, 'unavailable');
  assert.deepEqual(snapshot.recentRequests, []);
  assert.deepEqual(snapshot.recentPages, []);
});

test('care re-entry brief distinguishes JSM and Confluence outages from no matches', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => { throw new Error('synthetic JSM outage'); };
  f.adapters.searchConfluencePages = async () => { throw new Error('synthetic Confluence outage'); };
  const brief = await buildCareReentryBriefInForge(f.adapters);
  assert.equal(brief.sourceAvailability.jsmRequests, 'unavailable');
  assert.equal(brief.sourceAvailability.confluence, 'unavailable');
  assert.ok(brief.missingOrUnavailableContext.some((item) => /Jira Service Management requests are unavailable/.test(item)));
  assert.ok(brief.missingOrUnavailableContext.some((item) => /Confluence knowledge search is unavailable/.test(item)));
  assert.doesNotMatch(brief.missingOrUnavailableContext.join(' '), /No authorized Jira Service Management follow-up requests/);
  assert.doesNotMatch(brief.missingOrUnavailableContext.join(' '), /No matching Confluence clinical knowledge pages/);
});

test('care re-entry brief reports a confirmed empty result separately from an outage', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => [];
  f.adapters.searchConfluencePages = async () => [];
  const brief = await buildCareReentryBriefInForge(f.adapters);
  assert.equal(brief.sourceAvailability.jsmRequests, 'empty');
  assert.equal(brief.sourceAvailability.confluence, 'empty');
  assert.ok(brief.missingOrUnavailableContext.some((item) => /No authorized Jira Service Management follow-up requests/.test(item)));
  assert.ok(brief.missingOrUnavailableContext.some((item) => /No matching Confluence clinical knowledge pages/.test(item)));
});

test('withholds sensitive text in authorized source records and legacy stored tasks', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => [{
    issueId: '1', issueKey: 'CARE-1', serviceDeskId: '1', requestTypeId: '10',
    summary: 'MRN: SYNTHETIC-99812 appointment follow-up', status: 'Open',
    createdDate: new Date().toISOString(), openUrl: '/browse/CARE-1',
  }];
  f.adapters.searchConfluencePages = async () => [{
    id: '22', title: 'Follow-up for person@example.invalid', spaceKey: 'CARE',
    excerpt: 'Contact patient@example.invalid for instructions', openUrl: '/wiki/pages/22',
    updatedAt: new Date().toISOString(),
  }];
  const snapshot = await getCareWorkspaceSnapshot(f.adapters);
  assert.equal(Object.hasOwn(snapshot, 'accountId'), false);
  assert.equal(snapshot.recentRequests[0].summary, 'Request summary withheld by CareBridge privacy guard.');
  assert.equal(snapshot.recentPages[0].title, 'Page title withheld by CareBridge privacy guard.');
  assert.equal(snapshot.recentPages[0].excerpt, 'Page excerpt withheld by CareBridge privacy guard.');

  const brief = await buildCareReentryBriefInForge(f.adapters);
  assert.ok(brief.verifiedSourceInformation.every((item) => !/SYNTHETIC-99812|person@example\.invalid/i.test(item.detail + item.label)));
  assert.ok(brief.verifiedSourceInformation.some((item) => item.detail.includes('withheld by CareBridge privacy guard')));
  assert.equal(privacySafeSourceText('Safe scheduling note'), 'Safe scheduling note');
  assert.equal(privacySafeSourceText('DOB: 01/02/1980'), 'Content withheld by CareBridge privacy guard.');

  f.store.set('carebridge:v1:user:atlassian-account-1:workspace', {
    schemaVersion: 1,
    navigationContext: 'Post-visit scheduling',
    tasks: [{
      id: 'legacy-1', contextRef: 'MRN: SYNTHETIC-99812', description: 'Call patient@example.invalid',
      responsibleAssignee: 'patient@example.invalid', priority: 'routine', status: 'open',
    }],
    linkedPageIds: [], linkedRequestKeys: [], auditLog: [],
  });
  const vault = await loadCareVault(f.adapters);
  assert.equal(vault.tasks[0].contextRef, 'Context withheld by CareBridge privacy guard.');
  assert.equal(vault.tasks[0].description, 'Task description withheld by CareBridge privacy guard.');
  assert.equal(vault.tasks[0].responsibleAssignee, 'Care Coordinator');
});


test('preserves readable service desks when an individual request-type lookup fails', async () => {
  const desks = [
    { id: 'desk-a', projectKey: 'A', projectName: 'Desk A' },
    { id: 'desk-b', projectKey: 'B', projectName: 'Desk B' },
    { id: 'desk-c', projectKey: 'C', projectName: 'Desk C' },
  ];
  const result = await hydrateJsmServiceDesks(desks, async (deskId) => {
    if (deskId === 'desk-b') throw new Error('synthetic request-type permission failure');
    if (deskId === 'desk-c') return [];
    return [{ id: 'type-1', name: 'Follow-up' }];
  });
  assert.equal(result.length, 3);
  assert.deepEqual(result[0].requestTypes, [{ id: 'type-1', name: 'Follow-up' }]);
  assert.equal(result[0].requestTypesStatus, 'available');
  assert.deepEqual(result[1].requestTypes, []);
  assert.equal(result[1].requestTypesStatus, 'unavailable');
  assert.deepEqual(result[2].requestTypes, []);
  assert.equal(result[2].requestTypesStatus, 'empty');
});
