import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchCareRovoAction } from '../dist/rovoCore.js';

const BANNER = 'AI-Generated Output — Unverified until reviewed by an authorized human';
const NOTICE = /Not a clinician|non-emergency administrative care-navigation/i;

function fixture(overrides = {}) {
  const store = new Map();
  const calls = { searches: [], requestKeys: [], requestLists: 0, createWrites: 0 };
  const adapters = {
    getUserAccountId: () => 'synthetic-user-01',
    kvsGet: async (key) => store.get(key),
    kvsSet: async (key, value) => { store.set(key, value); },
    kvsSetApproval: async () => {},
    kvsGetApproval: async () => undefined,
    kvsSetIfAbsent: async () => true,
    kvsDelete: async () => {},
    fetchJsmServiceDesks: async () => [],
    fetchJsmRequests: async () => { calls.requestLists++; return []; },
    fetchJsmRequestByKey: async (key) => { calls.requestKeys.push(key); return null; },
    createJsmRequest: async () => { calls.createWrites++; throw new Error('Rovo must remain read-only'); },
    searchConfluencePages: async (query) => {
      calls.searches.push(query);
      return query === 'appointment coordination'
        ? [{ id: '12345', title: 'Synthetic appointment guidance', spaceKey: 'CARE',
             excerpt: 'Confirm the administrative follow-up window.',
             openUrl: 'https://example.atlassian.net/wiki/pages/12345',
             updatedAt: '2026-12-17T00:00:00.000Z' }]
        : [];
    },
    fetchConfluencePageById: async () => null,
    ...overrides,
  };
  return { adapters, calls, store };
}

test('knowledge retrieval returns source provenance and unverified banner', async () => {
  const f = fixture();
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'retrieve-care-knowledge', query: 'appointment coordination',
  });
  assert.equal(result.unverifiedBanner, BANNER);
  assert.equal(result.verifiedSourcePages.length, 1);
  assert.equal(result.verifiedSourcePages[0].id, '12345');
  assert.equal(result.verifiedSourcePages[0].spaceKey, 'CARE');
  assert.deepEqual(result.missingInformation, []);
  assert.equal(f.calls.searches[0], 'appointment coordination');
  assert.match(result.nonClinicalNotice, NOTICE);
});

test('knowledge retrieval redacts sensitive source text and rejects untrusted links', async () => {
  const f = fixture({
    searchConfluencePages: async () => [{
      id: '98765',
      title: 'Care instructions for MRN: ABC-12345',
      spaceKey: 'CARE',
      excerpt: 'Coordinator contact zen@example.com; administrative follow-up only.',
      openUrl: 'https://attacker.example/phishing',
    }],
  });
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'retrieve-care-knowledge', query: 'appointment coordination',
  });
  assert.equal(result.verifiedSourcePages[0].title, 'Page title withheld by CareBridge privacy guard.');
  assert.equal(result.verifiedSourcePages[0].excerpt, 'Page excerpt withheld by CareBridge privacy guard.');
  assert.equal(result.verifiedSourcePages[0].openUrl, undefined);
});

test('knowledge retrieval reports no-match instead of inventing guidance', async () => {
  const f = fixture();
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'retrieve-care-knowledge', query: 'unmatched topic',
  });
  assert.deepEqual(result.verifiedSourcePages, []);
  assert.match(result.missingInformation.join(' '), /No authorized Confluence pages matched/);
});

test('knowledge retrieval distinguishes Confluence outage from a successful no-match search', async () => {
  const f = fixture({ searchConfluencePages: async () => { throw new Error('synthetic outage'); } });
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'retrieve-care-knowledge', query: 'appointment coordination',
  });
  assert.equal(result.sourceAvailability, 'unavailable');
  assert.deepEqual(result.verifiedSourcePages, []);
  assert.match(result.missingInformation.join(' '), /search is currently unavailable/);
  assert.doesNotMatch(result.missingInformation.join(' '), /No authorized Confluence pages matched/);
});

test('follow-up summary identifies empty user-scoped vault as missing context', async () => {
  const f = fixture();
  const result = await dispatchCareRovoAction(f.adapters, { actionKey: 'summarize-followup-tasks' });
  assert.equal(result.unverifiedBanner, BANNER);
  assert.deepEqual(result.userRecordedTasks, []);
  assert.match(result.missingInformation.join(' '), /No CareBridge follow-up tasks/);
});

test('follow-up summary filters tasks by status and reports missing due dates', async () => {
  const f = fixture();
  f.store.set('carebridge:v1:user:synthetic-user-01:workspace', {
    schemaVersion: 1, navigationContext: 'Synthetic follow-up', linkedPageIds: [],
    linkedRequestKeys: [], auditLog: [],
    tasks: [
      { id: 'task-open', contextRef: 'Scheduling', description: 'Confirm transport window',
        priority: 'soon', status: 'open', responsibleAssignee: 'Coordinator', updatedAt: '2026-12-17T00:00:00Z' },
      { id: 'task-done', contextRef: 'Scheduling', description: 'Archive duplicate reminder',
        priority: 'routine', status: 'completed', dueDate: '2026-12-16',
        responsibleAssignee: 'Coordinator', updatedAt: '2026-12-17T00:00:00Z' },
    ],
  });
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'summarize-followup-tasks', statusFilter: 'open',
  });
  assert.deepEqual(result.userRecordedTasks.map(t => t.id), ['task-open']);
  assert.ok(result.missingInformation.some(x => /do not yet have a confirmed target due date/i.test(x)));
});

test('care-context brief keeps four provenance buckets and reports absent records', async () => {
  const f = fixture();
  const result = await dispatchCareRovoAction(f.adapters, { actionKey: 'summarize-care-context' });
  assert.equal(result.unverifiedBanner, BANNER);
  assert.ok(Array.isArray(result.brief.verifiedSourceInformation));
  assert.ok(Array.isArray(result.brief.userRecordedInformation));
  assert.equal(result.brief.aiGeneratedSuggestionUnconfirmed.humanReviewed, false);
  assert.equal(result.brief.aiGeneratedSuggestionUnconfirmed.label, 'AI-Generated Suggestion — Unconfirmed');
  assert.ok(result.brief.missingOrUnavailableContext.length >= 2);
  assert.match(result.nonClinicalNotice, NOTICE);
});

test('handoff retrieves only explicitly requested JSM key and reports it missing', async () => {
  const f = fixture();
  const result = await dispatchCareRovoAction(f.adapters, {
    actionKey: 'prepare-care-handoff', issueKey: 'CR2-1',
    context: { extension: { request: { key: 'CR2-1' } } },
  });
  assert.equal(result.unverifiedBanner, BANNER);
  assert.deepEqual(f.calls.requestKeys, ['CR2-1']);
  assert.ok(result.brief.missingOrUnavailableContext.some(x => /Requested JSM issue CR2-1 was not found in current user scope/.test(x)));
});

test('Rovo action dispatch never creates JSM requests', async () => {
  const f = fixture();
  for (const payload of [
    { actionKey: 'summarize-care-context' },
    { actionKey: 'retrieve-care-knowledge', query: 'appointment coordination' },
    { actionKey: 'summarize-followup-tasks' },
    { actionKey: 'prepare-care-handoff' },
  ]) {
    const result = await dispatchCareRovoAction(f.adapters, payload);
    assert.match(result.nonClinicalNotice, NOTICE);
  }
  assert.equal(f.calls.createWrites, 0);
});
