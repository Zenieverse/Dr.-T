// ============================================================================
// CAREBRIDGE FORGE — MARKETPLACE DOCUMENTATION & COMPLIANCE VALIDATOR
// Verifies all 7 required Marketplace launch docs exist, reference the real
// CareBridge App ID and all 9 declared scopes, and contain no secrets,
// signed install links, or placeholder tokens.
// Run via: node apps/carebridge-forge/scripts/validate-marketplace-docs.mjs
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const forgeRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(forgeRoot, '..', '..');
const docsDir = path.join(repoRoot, 'docs', 'marketplace');
const manifestPath = path.join(forgeRoot, 'manifest.yml');

const REQUIRED_DOCS = [
  'CAREBRIDGE_MARKETPLACE_LISTING.md',
  'CAREBRIDGE_FEATURE_MATRIX.md',
  'CAREBRIDGE_PERMISSION_JUSTIFICATION.md',
  'CAREBRIDGE_SECURITY_DISCLOSURE.md',
  'CAREBRIDGE_INSTALLATION_GUIDE.md',
  'CAREBRIDGE_REVIEWER_TEST_GUIDE.md',
  'CAREBRIDGE_RELEASE_CHECKLIST.md',
];

const FORBIDDEN_PATTERNS = [
  { regex: /REPLACE_WITH_/i, label: 'unreplaced placeholder token' },
  { regex: /FORGE_API_TOKEN\s*=\s*[A-Za-z0-9._-]{12,}/, label: 'possible hardcoded Forge API token' },
  { regex: /ATATT[A-Za-z0-9_-]{20,}/, label: 'possible Atlassian API token' },
  { regex: /https:\/\/developer\.atlassian\.com\/console\/install\/[a-z0-9-]+\?signature=/i, label: 'signed Forge install link' },
  { regex: /TBD|TODO|LOREM IPSUM/i, label: 'unfinished draft marker' },
];

function fail(msg) {
  console.error(`MARKETPLACE DOC VALIDATION ERROR: ${msg}`);
  process.exit(1);
}

const manifestText = fs.readFileSync(manifestPath, 'utf8');
const appIdMatch = manifestText.match(/^\s*id:\s*(ari:cloud:ecosystem::app\/[^\s]+)\s*$/m);
if (!appIdMatch) {
  fail('Could not extract registered app.id from manifest.yml');
}
const appId = appIdMatch[1];

const scopesMatch = manifestText.match(/\npermissions:\s*\n\s*scopes:\n([\s\S]*)$/);
if (!scopesMatch) {
  fail('Could not extract permissions.scopes from manifest.yml');
}
const manifestScopes = Array.from(scopesMatch[1].matchAll(/-\s*([^\s]+)/g)).map((m) => m[1]);
if (manifestScopes.length === 0) {
  fail('No scopes declared in manifest.yml');
}

for (const filename of REQUIRED_DOCS) {
  const fullPath = path.join(docsDir, filename);
  if (!fs.existsSync(fullPath)) {
    fail(`Missing required Marketplace document: docs/marketplace/${filename}`);
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.trim().length < 400) {
    fail(`Marketplace document looks incomplete (<400 chars): docs/marketplace/${filename}`);
  }
  for (const { regex, label } of FORBIDDEN_PATTERNS) {
    if (regex.test(content)) {
      fail(`docs/marketplace/${filename} contains forbidden ${label}`);
    }
  }
}

const permDoc = fs.readFileSync(path.join(docsDir, 'CAREBRIDGE_PERMISSION_JUSTIFICATION.md'), 'utf8');
for (const scope of manifestScopes) {
  if (!permDoc.includes(scope)) {
    fail(`CAREBRIDGE_PERMISSION_JUSTIFICATION.md is missing justification for manifest scope "${scope}"`);
  }
}
if (!permDoc.includes('carebridge-approval-claims')) {
  fail('CAREBRIDGE_PERMISSION_JUSTIFICATION.md must document Custom Entity Store "carebridge-approval-claims"');
}

const listingDoc = fs.readFileSync(path.join(docsDir, 'CAREBRIDGE_MARKETPLACE_LISTING.md'), 'utf8');
if (!listingDoc.includes(appId)) {
  fail(`CAREBRIDGE_MARKETPLACE_LISTING.md must reference registered App ID ${appId}`);
}

const securityDoc = fs.readFileSync(path.join(docsDir, 'CAREBRIDGE_SECURITY_DISCLOSURE.md'), 'utf8');
if (!securityDoc.includes('asUser()')) {
  fail('CAREBRIDGE_SECURITY_DISCLOSURE.md must document api.asUser() authorization boundary');
}

const reviewerDoc = fs.readFileSync(path.join(docsDir, 'CAREBRIDGE_REVIEWER_TEST_GUIDE.md'), 'utf8');
for (const key of ['CR2-1', 'CR2-2', 'CR2-3', 'carebridge-navigator']) {
  if (!reviewerDoc.includes(key)) {
    fail(`CAREBRIDGE_REVIEWER_TEST_GUIDE.md must reference ${key}`);
  }
}

console.log(
  `PASS: All ${REQUIRED_DOCS.length} CareBridge Marketplace docs verified (${manifestScopes.length} scopes covered, App ID matched, zero forbidden tokens).`
);
