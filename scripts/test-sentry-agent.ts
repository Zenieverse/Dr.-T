/**
 * Sentry Agent Tracing helper smoke tests.
 * These tests verify the no-DSN path preserves application behavior.
 * Live trace delivery and privacy inspection are separate acceptance gates.
 */
import assert from 'node:assert/strict';
import { withAgentSpan, withToolSpan } from '../src/server/sentryAgentTracing';

async function main() {
  delete process.env.SENTRY_DSN;

  assert.equal(withAgentSpan('test.agent', () => 42), 42);
  assert.equal(withToolSpan('test.tool', () => 'ok'), 'ok');

  const asyncValue = await withAgentSpan('test.async-agent', async () => 'async-ok');
  assert.equal(asyncValue, 'async-ok');

  assert.throws(
    () => withToolSpan('test.failure', () => {
      throw new Error('expected-test-error');
    }),
    /expected-test-error/,
  );

  await assert.rejects(
    () => withAgentSpan('test.async-failure', async () => {
      throw new Error('expected-async-test-error');
    }),
    /expected-async-test-error/,
  );

  console.log('PASS: Sentry tracing helpers preserve sync, async, and error behavior with no DSN.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
