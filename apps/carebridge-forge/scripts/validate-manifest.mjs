// ============================================================================
// CAREBRIDGE FORGE — LOCAL MANIFEST & HANDLER INTEGRITY VALIDATOR
// Verifies nodejs22.x runtime, distinct app ID, JSM portal & issue modules,
// Confluence modules, Rovo Healthcare Navigator agent + 4 actions, local assets,
// and official Forge/JSM/Confluence permission scopes.
// Run via: node apps/carebridge-forge/scripts/validate-manifest.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const forgeRoot = path.resolve(__dirname, '..');
const manifestPath = path.join(forgeRoot, 'manifest.yml');

const OFFICIAL_ALLOWED_SCOPES = new Set([
  'read:jira-work',
  'write:jira-work',
  'read:servicedesk-request',
  'write:servicedesk-request',
  'read:page:confluence',
  'read:confluence-content.summary',
  'search:confluence',
  'read:confluence-space.summary',
  'storage:app',
]);

function fail(msg) {
  console.error(`CAREBRIDGE MANIFEST VALIDATION ERROR: ${msg}`);
  process.exit(1);
}

const manifestText = fs.readFileSync(manifestPath, 'utf8');

if (!/runtime:\s*\n\s*name:\s*nodejs22\.x/.test(manifestText)) {
  fail('manifest.yml must declare supported Forge runtime nodejs22.x');
}

const allowUnregistered = process.argv.includes('--allow-unregistered');
const appIdMatch = manifestText.match(/^\s*id:\s*(\S+)\s*$/m);
if (!appIdMatch) {
  fail('manifest.yml must declare app.id');
}
const appId = appIdMatch[1];
const careBridgePlaceholder = 'ari:cloud:ecosystem::app/REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID';
if (appId === careBridgePlaceholder) {
  if (!allowUnregistered) {
    fail('CareBridge Forge app is not registered. Replace the CareBridge-only placeholder with the App ID returned by forge register before deployment.');
  }
  console.warn('WARN: running structural CI validation with the explicit unregistered CareBridge placeholder; this mode is not a release/deployment validation.');
} else {
  if (appId.includes('REPLACE_')) {
    fail('manifest.yml app.id still contains an unrecognized placeholder.');
  }
  if (!appId.startsWith('ari:cloud:ecosystem::app/')) {
    fail('manifest.yml app.id must be a Forge app ARI.');
  }
}

if (!manifestText.includes('jiraServiceManagement:portalRequestDetailPanel:')) {
  fail('manifest.yml must declare jiraServiceManagement:portalRequestDetailPanel');
}

if (!/unlicensedAccess:\s*\n\s*- customer\s*\n\s*- unlicensed/.test(manifestText)) {
  fail('jiraServiceManagement:portalRequestDetailPanel must declare unlicensedAccess (customer, unlicensed)');
}

const functionBlockMatch = manifestText.match(/\n  function:\n([\s\S]*?)\nresources:/);
if (!functionBlockMatch) {
  fail('Could not locate modules.function block in manifest.yml');
}
const declaredFunctions = new Map();
for (const m of functionBlockMatch[1].matchAll(/- key:\s*([a-z0-9-]+)\s*\n\s*handler:\s*([a-zA-Z0-9_./-]+)/g)) {
  if (m[1].length > 23) fail(`Function key "${m[1]}" exceeds 23 characters (${m[1].length})`);
  declaredFunctions.set(m[1], m[2]);
}
if (declaredFunctions.size < 5) {
  fail(`Expected at least 5 declared functions (resolver + 4 Rovo actions); found ${declaredFunctions.size}`);
}

for (const [fnKey, handlerSpec] of declaredFunctions.entries()) {
  const [moduleBase, exportName] = handlerSpec.split('.');
  const sourceModule = moduleBase.startsWith('dist/') ? moduleBase.slice('dist/'.length) : moduleBase;
  const tsPath = path.join(forgeRoot, 'src', `${sourceModule}.ts`);
  const jsPath = path.join(forgeRoot, 'dist', `${sourceModule}.js`);
  if (!fs.existsSync(tsPath)) {
    fail(`Handler source file missing for function "${fnKey}": ${tsPath}`);
  }
  if (!fs.existsSync(jsPath)) {
    fail(`Compiled Forge handler missing for function "${fnKey}": ${jsPath} (run npm run build)`);
  }
  const srcText = fs.readFileSync(tsPath, 'utf8');
  const exportRegex = new RegExp(`export\\s+(?:async\\s+function|const|function)\\s+${exportName}\\b`);
  if (!exportRegex.test(srcText)) {
    fail(`Handler "${handlerSpec}" referenced by function "${fnKey}" is not exported in src/${sourceModule}.ts`);
  }
}

for (const m of manifestText.matchAll(/\n[ \t]+function:[ \t]+([a-z0-9-]+)/g)) {
  const referencedKey = m[1];
  if (!declaredFunctions.has(referencedKey)) {
    fail(`Referenced function key "${referencedKey}" is missing from modules.function`);
  }
}

const actionBlockMatch = manifestText.match(/\n  action:\n([\s\S]*?)\n  function:/);
const declaredActions = new Set(
  Array.from((actionBlockMatch?.[1] || '').matchAll(/- key:\s*([a-z0-9-]+)/g)).map((m) => m[1])
);
const agentBlockMatch = manifestText.match(/\n  rovo:agent:\n([\s\S]*?)\n  action:/);
if (!agentBlockMatch) {
  fail('Missing rovo:agent module definition');
}
const agentNameMatch = agentBlockMatch[1].match(/\n\s+name:\s*(.+)/);
if (!agentNameMatch || agentNameMatch[1].trim().length === 0 || agentNameMatch[1].trim().length > 30) fail(`rovo:agent name must be 1–30 characters`);
for (const m of agentBlockMatch[1].matchAll(/\n\s{8}- ([a-z0-9-]+)/g)) {
  if (!declaredActions.has(m[1])) {
    fail(`Rovo agent references undeclared action "${m[1]}"`);
  }
}

const contentActionMatch = manifestText.match(/\n  confluence:contentAction:\n([\s\S]*?)\n  rovo:agent:/);
if (!contentActionMatch || !/viewportSize:\s*(small|medium|large|xlarge|max)/.test(contentActionMatch[1])) {
  fail('confluence:contentAction must specify a valid viewportSize (e.g. medium)');
}

const resourcesMatch = manifestText.match(/\nresources:\n([\s\S]*?)\napp:/);
if (!resourcesMatch) {
  fail('Missing resources block in manifest.yml');
}
const resourcePaths = new Map();
for (const m of resourcesMatch[1].matchAll(/- key:\s*([a-z0-9-]+)\s*\n\s*path:\s*([^\s]+)/g)) {
  const absDir = path.join(forgeRoot, m[2]);
  if (!fs.existsSync(absDir)) {
    fail(`Resource directory missing for "${m[1]}": ${m[2]}`);
  }
  resourcePaths.set(m[1], absDir);
}
if (!fs.existsSync(path.join(resourcePaths.get('carebridge-ui') || '', 'index.html'))) {
  fail('Custom UI index.html missing inside carebridge-ui resource path');
}
if (!fs.existsSync(path.join(resourcePaths.get('carebridge-ui') || '', 'app.js'))) {
  fail('Bundled Custom UI app.js missing inside carebridge-ui resource path (run npm run build:ui)');
}
for (const m of manifestText.matchAll(/icon:\s*resource:([a-z0-9-]+);([^\s]+)/g)) {
  const dir = resourcePaths.get(m[1]);
  if (!dir || !fs.existsSync(path.join(dir, m[2]))) {
    fail(`Referenced icon asset missing: resource:${m[1]};${m[2]}`);
  }
}

const scopesMatch = manifestText.match(/\npermissions:\s*\n\s*scopes:\n([\s\S]*)$/);
if (!scopesMatch) {
  fail('Missing permissions.scopes block');
}
const scopes = Array.from(scopesMatch[1].matchAll(/-\s*([^\s]+)/g)).map((m) => m[1]);
if (scopes.length === 0) {
  fail('No scopes declared in manifest.yml');
}
for (const scope of scopes) {
  if (!OFFICIAL_ALLOWED_SCOPES.has(scope)) {
    fail(`Unexpected or unverified scope "${scope}" in manifest.yml`);
  }
}

console.log(
  `PASS: CareBridge Forge manifest.yml verified (${declaredFunctions.size} functions, ${declaredActions.size} Rovo actions, ${scopes.length} official scopes, JSM portal module & all local assets present).`
);
