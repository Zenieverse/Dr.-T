import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import {
  createClawOpsRouter,
  diagnoseGatewayConfig,
  parseAllowedAgents,
  resolveGatewayConfig,
} from '../src/server/clawops/clawOpsRouter';

const ui = fs.readFileSync('src/components/clawops/ClawOpsModule.tsx', 'utf8');
const routerSource = fs.readFileSync('src/server/clawops/clawOpsRouter.ts', 'utf8');
const docs = fs.readFileSync('docs/CLAWOPS_OPENCLAW_SETUP.md', 'utf8');

assert.match(ui, /\/api\/clawops\/status/);
assert.match(ui, /\/api\/clawops\/run/);
assert.match(ui, /X-ClawOps-Key/);
assert.match(routerSource, /timingSafeEqual/);
assert.match(routerSource, /createHash\('sha256'\)/, 'token compare must hash digests for constant-time length safety');
assert.match(routerSource, /OPENCLAW_GATEWAY_TOKEN/);
assert.ok(routerSource.includes('model: `openclaw:${agentId}`'));
assert.match(routerSource, /MAX_RUNS_PER_WINDOW/);
assert.match(docs, /Gateway bearer token is an operator credential/);
assert.match(routerSource, /allowedAgents\(\)\.has\(agentId\)/, 'agent IDs must be allowlisted');
assert.match(routerSource, /redirect: 'error'/, 'Gateway redirects must be rejected');
assert.match(routerSource, /MAX_GATEWAY_RESPONSE_BYTES/, 'Gateway responses must be size-limited');
assert.match(routerSource, /getReader\(\)/, 'Gateway response body must be read with streaming byte cap');
assert.match(routerSource, /Cache-Control', 'no-store'/, 'operator responses must not be cached');
assert.match(routerSource, /Access-Control-Allow-Origin/, 'wildcard CORS headers must be stripped');
assert.match(routerSource, /X-Content-Type-Options', 'nosniff'/);
assert.match(routerSource, /toolExecutionVerified: false/, 'text completions must not claim tool execution');
assert.match(routerSource, /read-only demo/, 'demo policy must be explicit');
assert.doesNotMatch(ui, /localStorage|sessionStorage/, 'operator key must not be persisted in browser storage');
assert.doesNotMatch(ui, /Approval-first/, 'UI must not imply a separate approval service exists');
assert.match(ui, /Gateway not configured/, 'UI must distinguish unconfigured from unreachable');
console.log('ClawOps static contract checks: 21/21 PASS');

assert.equal(resolveGatewayConfig('https://169.254.169.254', 'tok'), null, 'metadata IP must be rejected');
assert.equal(resolveGatewayConfig('https://[fd00:ec2::254]', 'tok'), null, 'IPv6 metadata host must be rejected');
assert.equal(resolveGatewayConfig('http://0.0.0.0:3000', 'tok'), null, 'wildcard host must be rejected');
assert.equal(resolveGatewayConfig('https://metadata.google.internal', 'tok'), null, 'metadata hostname must be rejected');
assert.equal(resolveGatewayConfig('http://gateway.example.com', 'tok'), null, 'plain HTTP non-localhost must be rejected');
assert.equal(resolveGatewayConfig('https://user:pass@gateway.example.com', 'tok'), null, 'embedded credentials must be rejected');
assert.equal(resolveGatewayConfig('https://gateway.example.com/v1', 'tok'), null, 'trailing /v1 suffix must be rejected');
assert.equal(resolveGatewayConfig('https://gateway.example.com?foo=bar', 'tok'), null, 'query strings must be rejected');
assert.deepEqual(resolveGatewayConfig('https://gateway.example.com/', '  secret  '), {
  baseUrl: 'https://gateway.example.com',
  token: 'secret',
});
assert.deepEqual(Array.from(parseAllowedAgents('')), ['main', 'research', 'builder', 'qa']);
assert.deepEqual(Array.from(parseAllowedAgents('research, qa')), ['research', 'qa']);
assert.deepEqual(Array.from(parseAllowedAgents('!!!')), [], 'explicit invalid allowlist must fail closed');

const missingBoth = diagnoseGatewayConfig('', '', '');
assert.equal(missingBoth.config, null);
assert.equal(missingBoth.gatewayUrlConfigured, false);
assert.equal(missingBoth.gatewayTokenConfigured, false);
assert.match(String(missingBoth.blocker), /OPENCLAW_GATEWAY_URL/);
assert.match(String(missingBoth.blocker), /OPENCLAW_GATEWAY_TOKEN/);

const v1SuffixDiag = diagnoseGatewayConfig('https://gateway.example.com/v1', 'secret', '!!!');
assert.equal(v1SuffixDiag.config, null);
assert.equal(v1SuffixDiag.allowedAgentsValid, false);
assert.match(String(v1SuffixDiag.blocker), /\/v1/);
assert.match(String(v1SuffixDiag.blocker), /CLAWOPS_ALLOWED_AGENTS/);
console.log('ClawOps config, diagnostics & allowlist checks: 14/14 PASS');

type MockMode = 'ok' | 'redirect' | 'oversized-chunked' | 'echo-secret' | 'error-500' | 'unauthorized';

async function startServer(server: http.Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port));
  });
}

async function stopServer(server: http.Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()));
}

async function runIntegrationTests() {
  const prevEnv = {
    CLAWOPS_UI_TOKEN: process.env.CLAWOPS_UI_TOKEN,
    OPENCLAW_GATEWAY_URL: process.env.OPENCLAW_GATEWAY_URL,
    OPENCLAW_GATEWAY_TOKEN: process.env.OPENCLAW_GATEWAY_TOKEN,
    CLAWOPS_ALLOWED_AGENTS: process.env.CLAWOPS_ALLOWED_AGENTS,
  };

  let mockMode: MockMode = 'ok';
  const uiToken = 'test-ui-operator-key-0123456789';
  const gwToken = 'test-gateway-secret-token-987654';
  let mockCalls = 0;

  const mockGateway = http.createServer((req, res) => {
    mockCalls += 1;
    if (req.headers.authorization !== `Bearer ${gwToken}`) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'bad gateway token' } }));
      return;
    }
    if (mockMode === 'redirect') {
      res.writeHead(302, { Location: 'http://127.0.0.1:9/' });
      res.end();
      return;
    }
    if (mockMode === 'oversized-chunked') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Transfer-Encoding': 'chunked' });
      res.write('{"data":"' + 'x'.repeat(70 * 1024) + '"}');
      res.end();
      return;
    }
    if (mockMode === 'unauthorized') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'invalid gateway bearer token' } }));
      return;
    }
    if (mockMode === 'error-500') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: `Internal leak ${gwToken} and Bearer abc.def` } }));
      return;
    }
    if (req.url === '/v1/models' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: [{ id: 'openclaw:main' }] }));
      return;
    }
    if (req.url === '/v1/chat/completions' && req.method === 'POST') {
      const content =
        mockMode === 'echo-secret'
          ? `Leaked ${gwToken} and Bearer leaked_tok_value`
          : 'Read-only inspection complete.';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          id: 'req_test_123',
          model: 'openclaw:research',
          choices: [{ message: { content }, finish_reason: 'stop' }],
        })
      );
      return;
    }
    res.writeHead(404).end();
  });

  const app = express();
  app.use((_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    next();
  });
  app.use(express.json());
  app.use('/api/clawops', createClawOpsRouter());
  const apiServer = http.createServer(app);

  try {
    const gwPort = await startServer(mockGateway);
    const apiPort = await startServer(apiServer);
    const apiBase = `http://127.0.0.1:${apiPort}/api/clawops`;

    process.env.CLAWOPS_UI_TOKEN = uiToken;
    delete process.env.OPENCLAW_GATEWAY_URL;
    delete process.env.OPENCLAW_GATEWAY_TOKEN;
    delete process.env.CLAWOPS_ALLOWED_AGENTS;

    const unauth = await fetch(`${apiBase}/status`);
    assert.equal(unauth.status, 401);
    const unauthBody: any = await unauth.json();
    assert.equal(unauthBody.state, 'unauthorized');
    assert.equal(unauth.headers.get('cache-control'), 'no-store');
    assert.equal(unauth.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(unauth.headers.get('access-control-allow-origin'), null);

    const crossOrigin = await fetch(`${apiBase}/status`, {
      headers: { 'X-ClawOps-Key': uiToken, Origin: 'https://evil.example' },
    });
    assert.equal(crossOrigin.status, 403);

    const unconfStatus = await fetch(`${apiBase}/status`, { headers: { 'X-ClawOps-Key': uiToken } });
    assert.equal(unconfStatus.status, 200);
    const unconfBody: any = await unconfStatus.json();
    assert.equal(unconfBody.state, 'disconnected');
    assert.equal(unconfBody.configured, false);
    assert.equal(unconfBody.reachable, false);
    assert.equal(unconfBody.configChecklist.uiTokenConfigured, true);
    assert.equal(unconfBody.configChecklist.gatewayUrlConfigured, false);
    assert.equal(unconfBody.configChecklist.gatewayTokenConfigured, false);
    assert.ok(unconfBody.blocker, 'unconfigured status must include exact blocker');
    const unconfRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'check' }),
    });
    assert.equal(unconfRun.status, 503);
    const unconfRunBody: any = await unconfRun.json();
    assert.equal(unconfRunBody.state, 'disconnected');

    process.env.OPENCLAW_GATEWAY_URL = `http://127.0.0.1:${gwPort}`;
    process.env.OPENCLAW_GATEWAY_TOKEN = gwToken;
    process.env.CLAWOPS_ALLOWED_AGENTS = 'research,qa';

    const callsBeforeBadAgent = mockCalls;
    const badAgent = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'builder', task: 'check' }),
    });
    assert.equal(badAgent.status, 400);
    const badTask = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'x'.repeat(4001) }),
    });
    assert.equal(badTask.status, 400);
    assert.equal(mockCalls, callsBeforeBadAgent, 'rejected requests must not hit Gateway');

    const okStatus = await fetch(`${apiBase}/status`, { headers: { 'X-ClawOps-Key': uiToken } });
    assert.equal(okStatus.status, 200);
    const okStatusBody: any = await okStatus.json();
    assert.equal(okStatusBody.state, 'connected');
    assert.equal(okStatusBody.configured, true);
    assert.equal(okStatusBody.reachable, true);
    assert.equal(okStatusBody.modelsEndpointVerified, true);
    assert.equal(okStatusBody.chatCompletionsVerified, false);
    assert.equal(okStatusBody.toolExecutionVerified, false);
    assert.equal(okStatusBody.model, 'openclaw:main');
    assert.equal(okStatusBody.modelsCount, 1);
    assert.deepEqual(okStatusBody.allowedAgents, ['research', 'qa']);
    const okStatusRaw = JSON.stringify(okStatusBody);
    assert.ok(!okStatusRaw.includes(gwToken), 'status payload must never leak Gateway token');
    assert.ok(!okStatusRaw.includes(uiToken), 'status payload must never leak UI token');
    assert.ok(!okStatusRaw.includes(`127.0.0.1:${gwPort}`), 'status payload must never leak Gateway URL');

    mockMode = 'unauthorized';
    const gwUnauthStatus = await fetch(`${apiBase}/status`, { headers: { 'X-ClawOps-Key': uiToken } });
    assert.equal(gwUnauthStatus.status, 200);
    const gwUnauthBody: any = await gwUnauthStatus.json();
    assert.equal(gwUnauthBody.state, 'unauthorized');
    assert.equal(gwUnauthBody.gatewayStatus, 401);
    assert.equal(gwUnauthBody.reachable, false);

    mockMode = 'ok';
    const okRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Inspect CI.' }),
    });
    assert.equal(okRun.status, 200);
    const okRunBody: any = await okRun.json();
    assert.equal(okRunBody.success, true);
    assert.equal(okRunBody.state, 'operational');
    assert.equal(okRunBody.chatCompletionsVerified, true);
    assert.equal(okRunBody.requestId, 'req_test_123');
    assert.equal(okRunBody.model, 'openclaw:research');
    assert.equal(okRunBody.finishReason, 'stop');
    assert.equal(okRunBody.toolExecutionVerified, false);

    mockMode = 'unauthorized';
    const gwUnauthRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Auth fail run.' }),
    });
    assert.equal(gwUnauthRun.status, 502);
    const gwUnauthRunBody: any = await gwUnauthRun.json();
    assert.equal(gwUnauthRunBody.state, 'unauthorized');

    mockMode = 'echo-secret';
    const echoRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Echo check.' }),
    });
    const echoBody: any = await echoRun.json();
    assert.ok(!echoBody.text.includes(gwToken), 'Gateway token must be redacted from response text');
    assert.ok(!echoBody.text.includes('leaked_tok_value'), 'Bearer strings must be redacted from response text');

    mockMode = 'error-500';
    const errRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Error check.' }),
    });
    assert.equal(errRun.status, 502);
    const errBody: any = await errRun.json();
    assert.ok(!errBody.error.includes(gwToken), 'Gateway token must be redacted from error messages');

    mockMode = 'redirect';
    const redirRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Redirect check.' }),
    });
    assert.equal(redirRun.status, 504);

    mockMode = 'oversized-chunked';
    const bigRun = await fetch(`${apiBase}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
      body: JSON.stringify({ agentId: 'research', task: 'Chunk size check.' }),
    });
    assert.equal(bigRun.status, 504);

    mockMode = 'ok';
    process.env.CLAWOPS_ALLOWED_AGENTS = '!!!';
    const invalidAllowStatus = await fetch(`${apiBase}/status`, { headers: { 'X-ClawOps-Key': uiToken } });
    const invalidAllowBody: any = await invalidAllowStatus.json();
    assert.equal(invalidAllowBody.state, 'disconnected');
    assert.equal(invalidAllowBody.configChecklist.allowedAgentsValid, false);
    assert.match(String(invalidAllowBody.blocker), /CLAWOPS_ALLOWED_AGENTS/);
    process.env.CLAWOPS_ALLOWED_AGENTS = 'research,qa';

    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const r = await fetch(`${apiBase}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-ClawOps-Key': uiToken },
        body: JSON.stringify({ agentId: 'research', task: `Rate check ${i}` }),
      });
      lastStatus = r.status;
      if (lastStatus === 429) break;
    }
    assert.equal(lastStatus, 429, 'run rate limiter must enforce MAX_RUNS_PER_WINDOW');

    console.log('ClawOps runtime integration checks: 15/15 PASS');
  } finally {
    await stopServer(apiServer);
    await stopServer(mockGateway);
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

runIntegrationTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
