import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hydrateJsmServiceDesks,
  buildCareReentryBriefInForge,
  createJsmFollowUpConfirmedInForge,
  getCareWorkspaceSnapshot,
  linkConfluencePageInForge,
  loadCareVault,
  prepareJsmFollowUpApprovalInForge,
  recordCareTaskInForge,
} from '../dist/coreService.js';
import { dispatchCareRovoAction } from '../dist/rovoCore.js';
import {
  CareBridgeForgeError,
  assertMinimizedFollowUpText,
  privacySafeSourceText,
  sanitizeAtlassianOpenUrl,
  sanitizeSearchQuery,
  validateIssueKey,
  validateNumericId,
} from '../dist/privacyGuard.js';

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
    fetchJsmRequestComments: async () => [],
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

test('passes documented TTL values (300s challenge, 600s replay tombstone) to Custom Entity Store', async () => {
  const f = makeAdapters();
  const recordedTtls = [];
  f.adapters.kvsSetApproval = async (key, value, ttlSeconds) => {
    recordedTtls.push({ kind: 'challenge', key, ttlSeconds });
    f.store.set(key, value);
  };
  f.adapters.kvsSetIfAbsent = async (key, value, ttlSeconds) => {
    recordedTtls.push({ kind: 'tombstone', key, ttlSeconds });
    if (f.store.has(key)) return false;
    f.store.set(key, value);
    return true;
  };
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  await createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken });
  assert.equal(recordedTtls.length, 2);
  assert.equal(recordedTtls[0].kind, 'challenge');
  assert.equal(recordedTtls[0].ttlSeconds, 300);
  assert.equal(recordedTtls[1].kind, 'tombstone');
  assert.equal(recordedTtls[1].ttlSeconds, 600);
  assert.ok(recordedTtls[1].key.endsWith(':consumed'));
});

test('enforces single-winner atomic FAIL_IF_EXISTS semantics under 5-way concurrency', async () => {
  const f = makeAdapters();
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  const attempts = Array.from({ length: 5 }, () =>
    createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, approvalToken: approval.approvalToken })
  );
  const results = await Promise.allSettled(attempts);
  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 4);
  for (const failure of rejected) {
    assert.ok(
      failure.reason instanceof CareBridgeForgeError &&
        (failure.reason.code === 'APPROVAL_ALREADY_USED' || failure.reason.code === 'APPROVAL_EXPIRED_OR_INVALID')
    );
  }
  assert.equal(f.getCreateCalls(), 1);
});

test('persists task-ledger round-trip and isolates vaults per Atlassian accountId', async () => {
  const f = makeAdapters();
  const created = await recordCareTaskInForge(f.adapters, {
    contextRef: 'Post-visit coordination',
    description: 'Verify non-emergency administrative follow-up',
    priority: 'routine',
    dueDate: '2026-12-22',
    responsibleAssignee: 'Care Navigation Coordinator',
  });
  const readBackA = await loadCareVault(f.adapters);
  assert.equal(readBackA.tasks.length, 1);
  assert.equal(readBackA.tasks[0].id, created.id);
  assert.equal(readBackA.tasks[0].responsibleAssignee, 'Care Navigation Coordinator');
  assert.equal(readBackA.tasks[0].status, 'open');

  f.setAccountId('atlassian-account-2');
  const readBackB = await loadCareVault(f.adapters);
  assert.equal(readBackB.tasks.length, 0);
  assert.equal(readBackB.auditLog.length, 0);
});

test('redacts sensitive Confluence page titles before persisting them in the audit log', async () => {
  const f = makeAdapters();
  f.adapters.fetchConfluencePageById = async (pageId) => ({
    id: pageId,
    title: 'Follow-up checklist for patient@example.invalid MRN: 12345',
    spaceKey: 'CARE',
    excerpt: 'Administrative guidance',
    openUrl: '/wiki/pages/' + pageId,
    updatedAt: new Date().toISOString(),
  });
  await linkConfluencePageInForge(f.adapters, '131277');
  const rawVault = f.store.get('carebridge:v1:user:atlassian-account-1:workspace');
  assert.ok(rawVault);
  assert.equal(rawVault.auditLog.length, 1);
  assert.doesNotMatch(rawVault.auditLog[0].summary, /patient@example\.invalid|12345/);
  assert.match(rawVault.auditLog[0].summary, /title withheld by CareBridge privacy guard/);
});

test('validates issue keys, numeric IDs, and Atlassian navigation URLs strictly', () => {
  assert.equal(validateIssueKey('cr2-4'), 'CR2-4');
  assert.throws(() => validateIssueKey('bad key!'), (e) => e instanceof CareBridgeForgeError && e.code === 'INVALID_ISSUE_KEY');
  assert.equal(validateNumericId('131277', 'Page ID'), '131277');
  assert.throws(() => validateNumericId('13abc', 'Page ID'), (e) => e instanceof CareBridgeForgeError && e.code === 'INVALID_NUMERIC_ID');
  assert.equal(sanitizeAtlassianOpenUrl('/servicedesk/customer/portal/2/CR2-4'), '/servicedesk/customer/portal/2/CR2-4');
  assert.equal(sanitizeAtlassianOpenUrl('https://zenieverse.atlassian.net/browse/CR2-4'), 'https://zenieverse.atlassian.net/browse/CR2-4');
  assert.equal(sanitizeAtlassianOpenUrl('//evil.example/phish'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('https://evil.example/browse/CR2-4'), undefined);
});

test('blocks backslash-relative, control-character, and malformed Atlassian host URLs', () => {
  assert.equal(sanitizeAtlassianOpenUrl('/\\evil.example/phish'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('/wiki/pages/131277\r\nSet-Cookie: a=b'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('/wiki/pages/131277\tbad'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('https://.atlassian.net/browse/CR2-4'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('https://zenieverse..atlassian.net/browse/CR2-4'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('https://evil.example?.atlassian.net/browse/CR2-4'), undefined);
  assert.equal(sanitizeAtlassianOpenUrl('https://sub.zenieverse.atlassian.net/wiki/pages/131277'), 'https://sub.zenieverse.atlassian.net/wiki/pages/131277');
});

test('sanitizes returned title, excerpt, and openUrl when linking a Confluence page', async () => {
  const f = makeAdapters();
  f.adapters.fetchConfluencePageById = async (pageId) => ({
    id: pageId,
    title: 'Guide for patient@example.invalid',
    spaceKey: 'CARE',
    excerpt: 'DOB: 01/02/1980',
    openUrl: 'https://evil.example/phish',
    updatedAt: new Date().toISOString(),
  });
  const linked = await linkConfluencePageInForge(f.adapters, '131277');
  assert.equal(linked.title, 'Page title withheld by CareBridge privacy guard.');
  assert.equal(linked.excerpt, 'Page excerpt withheld by CareBridge privacy guard.');
  assert.equal(linked.openUrl, '');
});

test('strips untrusted openUrl values from workspace snapshot requests and Confluence pages', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => [{
    issueId: '4', issueKey: 'CR2-4', serviceDeskId: '2', requestTypeId: '6',
    summary: 'Administrative coordination check', status: 'To Do',
    createdDate: new Date().toISOString(), openUrl: 'https://evil.example/redirect',
  }];
  f.adapters.searchConfluencePages = async () => [{
    id: '131277', title: 'Template - Status report', spaceKey: 'PM',
    excerpt: 'Administrative template', openUrl: '/\\evil.example/wiki',
    updatedAt: new Date().toISOString(),
  }];
  const snapshot = await getCareWorkspaceSnapshot(f.adapters);
  assert.equal(snapshot.recentRequests[0].openUrl, '');
  assert.equal(snapshot.recentPages[0].openUrl, '');
});

test('sanitizes returned summary and openUrl after confirmed JSM follow-up creation', async () => {
  const f = makeAdapters();
  f.adapters.createJsmRequest = async (input) => ({
    issueId: '9', issueKey: 'CR2-9',
    serviceDeskId: input.serviceDeskId,
    requestTypeId: input.requestTypeId,
    summary: 'Contact patient@example.invalid',
    status: 'Waiting for support',
    createdDate: new Date().toISOString(),
    openUrl: 'https://evil.example/browse/CR2-9',
  });
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, payload);
  const created = await createJsmFollowUpConfirmedInForge(f.adapters, {
    ...payload,
    approvalToken: approval.approvalToken,
  });
  assert.equal(created.summary, 'Request summary withheld by CareBridge privacy guard.');
  assert.equal(created.openUrl, '');
});



test('care re-entry brief excludes generic JSM summaries and irrelevant Confluence templates', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => [
    { issueId: '1', issueKey: 'CR2-2', serviceDeskId: '2', requestTypeId: '6', summary: 'All', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-2' },
    { issueId: '2', issueKey: 'CR2-3', serviceDeskId: '2', requestTypeId: '6', summary: '', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-3' },
    { issueId: '3', issueKey: 'CR2-4', serviceDeskId: '2', requestTypeId: '6', summary: 'CareBridge non-emergency administrative follow-up coordination', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-4' },
  ];
  f.adapters.searchConfluencePages = async () => [
    { id: '131277', title: 'Template - Status report', spaceKey: 'PM', excerpt: 'Project Management', openUrl: '/wiki/pages/131277', updatedAt: new Date().toISOString() },
    { id: '200001', title: 'Care Coordination Follow-Up Checklist', spaceKey: 'CARE', excerpt: 'Administrative appointment coordination and follow-up continuity', openUrl: '/wiki/pages/200001', updatedAt: new Date().toISOString() },
  ];
  const brief = await buildCareReentryBriefInForge(f.adapters);
  assert.deepEqual(brief.verifiedSourceInformation.map((item) => item.label), [
    'JSM CR2-4 (To Do)',
    'Confluence 200001 — Care Coordination Follow-Up Checklist',
  ]);
  assert.ok(brief.missingOrUnavailableContext.some((item) => /blank, generic, or too short/.test(item)));
  assert.ok(brief.missingOrUnavailableContext.some((item) => /Generic project-management pages/.test(item)));
});


test('Rovo read-back returns the exact saved task only within the signed-in account workspace', async () => {
  const f = makeAdapters();
  const saved = await recordCareTaskInForge(f.adapters, {
    contextRef: 'Post-visit coordination',
    description: 'Verify administrative follow-up was saved',
    priority: 'routine',
  });
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'summarize-followup-tasks',
    taskId: saved.id,
  });
  assert.deepEqual(result.lookup, { taskId: saved.id, found: true });
  assert.equal(result.userRecordedTasks.length, 1);
  assert.equal(result.userRecordedTasks[0].id, saved.id);
  assert.equal(result.userRecordedTasks[0].description, 'Verify administrative follow-up was saved');

  f.setAccountId('another-atlassian-account');
  const isolated = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'summarize-followup-tasks',
    taskId: saved.id,
  });
  assert.deepEqual(isolated.lookup, { taskId: saved.id, found: false });
  assert.equal(isolated.userRecordedTasks.length, 0);
  assert.equal(isolated.missingInformation[0], `No saved CareBridge task with ID ${saved.id} was found in the signed-in user's workspace.`);
});

test('excludes multi-space short JSM summaries and PM template pages even when excerpt mentions follow-up', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequests = async () => [
    { issueId: '10', issueKey: 'CR2-10', serviceDeskId: '2', requestTypeId: '5', summary: 'Follow   up   note', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-10' },
    { issueId: '11', issueKey: 'CR2-11', serviceDeskId: '2', requestTypeId: '5', summary: 'Clinic   visit', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-11' },
    { issueId: '12', issueKey: 'CR2-12', serviceDeskId: '2', requestTypeId: '5', summary: 'Confirm non-emergency transport window', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-12' },
  ];
  f.adapters.searchConfluencePages = async () => [
    { id: '131278', title: 'Template - Status report', spaceKey: 'OPS', excerpt: 'Weekly follow-up tracker for sprint milestones', openUrl: '/wiki/pages/131278', updatedAt: new Date().toISOString() },
    { id: '131279', title: 'Template - Decision documentation', spaceKey: 'OPS', excerpt: 'Decision follow-up log', openUrl: '/wiki/pages/131279', updatedAt: new Date().toISOString() },
    { id: '200002', title: 'Post-visit appointment coordination guide', spaceKey: 'CARE', excerpt: 'Non-emergency care coordination steps', openUrl: '/wiki/pages/200002', updatedAt: new Date().toISOString() },
  ];
  const brief = await buildCareReentryBriefInForge(f.adapters);
  assert.deepEqual(brief.verifiedSourceInformation.map((item) => item.label), [
    'JSM CR2-10 (To Do)',
    'JSM CR2-12 (To Do)',
    'Confluence 200002 — Post-visit appointment coordination guide',
  ]);
  assert.ok(brief.missingOrUnavailableContext.some((item) => /blank, generic, or too short/.test(item)));
  assert.ok(brief.missingOrUnavailableContext.some((item) => /Generic project-management pages/.test(item)));
});

test('care re-entry brief surfaces only explicitly public JSM comments and keeps linked task open', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequestByKey = async (issueKey) => ({
    issueId: '10067', issueKey, serviceDeskId: '2', requestTypeId: '5',
    summary: 'Non-emergency administrative follow-up: appointment logistics',
    status: 'To Do', createdDate: new Date().toISOString(),
    openUrl: '/servicedesk/customer/portal/2/CR2-5',
  });
  const task = await recordCareTaskInForge(f.adapters, {
    contextRef: 'Appointment logistics',
    description: 'Confirm appointment logistics with clinic administration',
    responsibleAssignee: 'Care Navigation Coordinator',
    jsmRequestKey: 'CR2-5',
  });
  f.adapters.fetchJsmRequestComments = async () => [
    { id: 'internal-1', body: 'Internal-only note must not be shown', isPublic: false, createdDate: '2026-12-22T12:41:00Z' },
    { id: 'unknown-1', body: 'Unknown visibility must not be shown', isPublic: undefined, createdDate: '2026-12-22T12:42:00Z' },
    { id: 'public-1', body: 'Please confirm whether appointment logistics have been coordinated. This remains unconfirmed.', isPublic: true, createdDate: '2026-12-22T12:39:00Z' },
  ];
  const brief = await buildCareReentryBriefInForge(f.adapters, { issueKey: 'CR2-5' });
  const commentSource = brief.verifiedSourceInformation.find((item) => item.label.includes('Public JSM comment'));
  assert.ok(commentSource);
  assert.match(commentSource.detail, /appointment logistics have been coordinated/);
  assert.doesNotMatch(JSON.stringify(brief), /Internal-only note|Unknown visibility/);
  assert.match(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /latest public update on JSM CR2-5/);
  assert.match(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /Keep task .* open until a coordinator explicitly confirms/);
  assert.equal(brief.userRecordedInformation.find((item) => item.taskId === task.id).status, 'open');
  assert.equal(brief.aiGeneratedSuggestionUnconfirmed.humanReviewed, false);
});

test('care re-entry brief gracefully reports unavailable JSM comments without treating them as empty', async () => {
  const f = makeAdapters();
  f.adapters.fetchJsmRequestByKey = async (issueKey) => ({
    issueId: '10067', issueKey, serviceDeskId: '2', requestTypeId: '5',
    summary: 'Administrative appointment coordination follow-up',
    status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-5',
  });
  f.adapters.fetchJsmRequestComments = async () => { throw new Error('synthetic comments outage'); };
  const brief = await buildCareReentryBriefInForge(f.adapters, { issueKey: 'CR2-5' });
  assert.ok(brief.missingOrUnavailableContext.some((item) => /JSM comment activity for CR2-5 is unavailable/.test(item)));
  assert.doesNotMatch(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /latest public update/);
});


test('uses a single unlinked open task only when the current request is linked in the user vault', async () => {
  const f = makeAdapters();
  const task = await recordCareTaskInForge(f.adapters, { contextRef: 'Appointment logistics', description: 'Confirm appointment logistics with clinic administration', responsibleAssignee: 'Care Navigation Coordinator' });
  const approval = await prepareJsmFollowUpApprovalInForge(f.adapters, { ...payload, summary: 'Non-emergency administrative follow-up: appointment logistics', description: 'Related CareBridge task: ' + task.id + '.' });
  const created = await createJsmFollowUpConfirmedInForge(f.adapters, { ...payload, summary: 'Non-emergency administrative follow-up: appointment logistics', description: 'Related CareBridge task: ' + task.id + '.', approvalToken: approval.approvalToken });
  f.adapters.fetchJsmRequestByKey = async (key) => ({ issueId: '10067', issueKey: key, serviceDeskId: '2', requestTypeId: '5', summary: 'Non-emergency administrative follow-up: appointment logistics', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-5' });
  f.adapters.fetchJsmRequestComments = async () => [{ id: '10000', body: 'Please confirm whether appointment logistics have been coordinated.', isPublic: true, createdDate: '2026-12-22T05:39:00.000Z' }];
  const brief = await buildCareReentryBriefInForge(f.adapters, { issueKey: created.issueKey });
  assert.ok(brief.verifiedSourceInformation.some((item) => item.label.includes('Public JSM comment') && item.detail.includes('Please confirm')));
  assert.match(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /Review the latest public update/);
  assert.match(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /Keep task .* open/);
  assert.equal(brief.userRecordedInformation.find((item) => item.taskId === task.id)?.status, 'open');
});

test('does not guess among multiple unlinked open tasks for a linked request', async () => {
  const f = makeAdapters();
  await recordCareTaskInForge(f.adapters, { contextRef: 'Scheduling', description: 'Confirm appointment window' });
  await recordCareTaskInForge(f.adapters, { contextRef: 'Transport', description: 'Confirm transport arrangement' });
  f.adapters.fetchJsmRequestByKey = async (key) => ({ issueId: '10067', issueKey: key, serviceDeskId: '2', requestTypeId: '5', summary: 'Appointment logistics', status: 'To Do', createdDate: new Date().toISOString(), openUrl: '/browse/CR2-5' });
  const brief = await buildCareReentryBriefInForge(f.adapters, { issueKey: 'CR2-5' });
  assert.doesNotMatch(brief.aiGeneratedSuggestionUnconfirmed.suggestedNextStep, /Confirm appointment window|Confirm transport arrangement/);
});
