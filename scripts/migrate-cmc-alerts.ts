// ============================================================================
// DR. T — EXPLICIT IDEMPOTENT MIGRATION: LEGACY CMC ALERTS -> FIRESTORE
// Migrates `.data/cmc-intelligence-alerts.json` into Cloud Firestore
// `cmc_market_alerts` without modifying or deleting the legacy source file.
// Default mode is DRY-RUN; pass `--confirm-migrate` to perform writes.
//
// Usage:
//   npx tsx scripts/migrate-cmc-alerts.ts --owner-uid <firebase-uid>
//   npx tsx scripts/migrate-cmc-alerts.ts --allow-workspace-owner --confirm-migrate
// ============================================================================

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_ALERT_CONDITIONS,
  CmcAlertRepository,
  CmcFirestoreAlertRepository,
  DEFAULT_DEV_WORKSPACE_UID,
  normalizeAlertId,
  normalizeOwnerUid,
} from '../src/server/cmc/cmcAlertStore';
import { normalizeCurrency } from '../src/server/cmc/cmcClient';
import { CmcPriceAlertRule } from '../src/types/cmcTypes';

export interface MigrateCmcAlertsOptions {
  sourcePath?: string;
  defaultOwnerUid?: string;
  allowWorkspaceOwner?: boolean;
  confirmMigrate?: boolean;
  repository?: CmcAlertRepository;
}

export interface MigrateCmcAlertsReport {
  sourcePath: string;
  dryRun: boolean;
  totalRead: number;
  valid: number;
  invalid: number;
  created: number;
  skippedAlreadyExists: number;
  errors: Array<{ index: number; id?: string; reason: string }>;
}

function deterministicMigrationId(raw: any, ownerUid: string, index: number): string {
  if (typeof raw?.id === 'string' && raw.id.trim()) {
    try {
      return normalizeAlertId(raw.id.trim());
    } catch {
      // Fall through to deterministic hash if legacy ID had disallowed chars
    }
  }
  const seed = `${ownerUid}:${raw?.symbol || ''}:${raw?.condition || ''}:${raw?.threshold ?? ''}:${raw?.createdAt || index}`;
  const digest = crypto.createHash('sha256').update(seed).digest('hex').slice(0, 20);
  return `cmc-alert-migrated-${digest}`;
}

export async function runCmcAlertMigration(
  options: MigrateCmcAlertsOptions = {}
): Promise<MigrateCmcAlertsReport> {
  const sourcePath = path.resolve(
    options.sourcePath || path.join(process.cwd(), '.data', 'cmc-intelligence-alerts.json')
  );
  const dryRun = !options.confirmMigrate;
  const fallbackOwner = options.defaultOwnerUid
    ? normalizeOwnerUid(options.defaultOwnerUid)
    : options.allowWorkspaceOwner
      ? DEFAULT_DEV_WORKSPACE_UID
      : '';

  const report: MigrateCmcAlertsReport = {
    sourcePath,
    dryRun,
    totalRead: 0,
    valid: 0,
    invalid: 0,
    created: 0,
    skippedAlreadyExists: 0,
    errors: [],
  };

  if (!fs.existsSync(sourcePath)) {
    return report;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  } catch (err: any) {
    throw new Error(`Unable to parse JSON at ${sourcePath}: ${err?.message || 'invalid JSON'}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${sourcePath}.`);
  }

  report.totalRead = parsed.length;
  const repo = dryRun ? null : options.repository || new CmcFirestoreAlertRepository();

  for (let i = 0; i < parsed.length; i++) {
    const raw = parsed[i] as Partial<CmcPriceAlertRule>;
    if (!raw || typeof raw !== 'object') {
      report.invalid += 1;
      report.errors.push({ index: i, reason: 'Entry is not an object.' });
      continue;
    }

    const ownerCandidate =
      typeof raw.ownerUid === 'string' && raw.ownerUid.trim()
        ? normalizeOwnerUid(raw.ownerUid)
        : fallbackOwner;

    if (!ownerCandidate) {
      report.invalid += 1;
      report.errors.push({
        index: i,
        id: raw.id,
        reason: 'Missing ownerUid and neither --owner-uid nor --allow-workspace-owner specified.',
      });
      continue;
    }

    const symbol = typeof raw.symbol === 'string' ? raw.symbol.trim().toUpperCase() : '';
    const condition = raw.condition as CmcPriceAlertRule['condition'];
    const threshold = Number(raw.threshold);

    if (!symbol || !ALLOWED_ALERT_CONDITIONS.includes(condition) || !Number.isFinite(threshold)) {
      report.invalid += 1;
      report.errors.push({
        index: i,
        id: raw.id,
        reason: 'Invalid symbol, condition, or threshold.',
      });
      continue;
    }

    let currency: CmcPriceAlertRule['currency'];
    try {
      currency = normalizeCurrency(raw.currency || 'USD');
    } catch (err: any) {
      report.invalid += 1;
      report.errors.push({
        index: i,
        id: raw.id,
        reason: err?.message || 'Unsupported currency.',
      });
      continue;
    }

    const targetId = deterministicMigrationId(raw, ownerCandidate, i);
    report.valid += 1;

    if (dryRun) {
      continue;
    }

    try {
      const { deduplicated } = await repo!.createAlertIdempotent(
        {
          explicitId: targetId,
          symbol,
          condition,
          threshold,
          currency,
          note: typeof raw.note === 'string' ? raw.note : undefined,
          idempotencyKey: `migrated-${targetId}`,
        },
        ownerCandidate
      );

      if (deduplicated) {
        report.skippedAlreadyExists += 1;
      } else {
        if (raw.enabled === false) {
          await repo!.toggleAlert(targetId, false, ownerCandidate);
        }
        report.created += 1;
      }
    } catch (err: any) {
      report.errors.push({
        index: i,
        id: targetId,
        reason: err?.message || 'Firestore migration write failed.',
      });
    }
  }

  return report;
}

function parseCliArgs(argv: string[]): MigrateCmcAlertsOptions {
  const opts: MigrateCmcAlertsOptions = {
    confirmMigrate: false,
    allowWorkspaceOwner: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--confirm-migrate') {
      opts.confirmMigrate = true;
    } else if (arg === '--allow-workspace-owner') {
      opts.allowWorkspaceOwner = true;
    } else if (arg === '--source' && argv[i + 1]) {
      opts.sourcePath = argv[++i];
    } else if (arg === '--owner-uid' && argv[i + 1]) {
      opts.defaultOwnerUid = argv[++i];
    }
  }
  return opts;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes('migrate-cmc-alerts');

if (isDirectExecution) {
  const opts = parseCliArgs(process.argv.slice(2));
  runCmcAlertMigration(opts)
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      if (report.dryRun) {
        console.log(
          '\nDRY-RUN complete. Legacy file was NOT modified. Pass --confirm-migrate to write validated alerts to Firestore.'
        );
      }
    })
    .catch((err) => {
      console.error('Migration failed:', err?.message || err);
      process.exit(1);
    });
}
