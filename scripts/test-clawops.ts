import assert from 'node:assert/strict';
import fs from 'node:fs';

const ui = fs.readFileSync('src/components/clawops/ClawOpsModule.tsx', 'utf8');
const router = fs.readFileSync('src/server/clawops/clawOpsRouter.ts', 'utf8');
const docs = fs.readFileSync('docs/CLAWOPS_OPENCLAW_SETUP.md', 'utf8');

assert.match(ui, /\/api\/clawops\/status/);
assert.match(ui, /\/api\/clawops\/run/);
assert.match(ui, /X-ClawOps-Key/);
assert.match(router, /timingSafeEqual/);
assert.match(router, /OPENCLAW_GATEWAY_TOKEN/);
assert.ok(router.includes('model: `openclaw:${agentId}`'));
assert.match(router, /MAX_RUNS_PER_WINDOW/);
assert.match(docs, /Gateway bearer token is an operator credential/);
assert.match(router, /allowedAgents\(\)\.has\(agentId\)/, 'agent IDs must be allowlisted');
assert.match(router, /redirect: 'error'/, 'Gateway redirects must be rejected');
assert.match(router, /MAX_GATEWAY_RESPONSE_BYTES/, 'Gateway responses must be size-limited');
assert.match(router, /response\.body\?\.getReader\(\)/, 'Gateway bodies must be streamed');
assert.match(router, /totalBytes > MAX_GATEWAY_RESPONSE_BYTES/, 'streamed bytes must be capped before buffering');
assert.doesNotMatch(router, /response\.text\(\)/, 'unbounded response.text buffering must not be used');
assert.match(router, /Cache-Control', 'no-store'/, 'operator responses must not be cached');
assert.match(router, /read-only demo/, 'demo policy must be explicit');
console.log('ClawOps static contract checks: 16/16 PASS');
