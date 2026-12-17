/**
 * Presage VitalGarden — Deterministic Frame Pipeline Helpers
 *
 * Shared pure logic executed identically by VitalGardenSession (browser) and
 * scripts/test-vitalgarden.ts (Node verification) for:
 *  - Anchored monotonic microsecond timestamps & >2s gap prevention
 *  - Strict FIFO frame queue with oldest-frame age & gap-safe backpressure
 *  - Truthful rolling FPS tracking (never burst-inflated on failed batches)
 *  - Non-invasive RGB frame quality & blank/dark frame checks
 */

export const SMARTSPECTRA_NATIVE_MAX_TIMESTAMP_GAP_US = 2_000_000;
export const CLIENT_SAFE_MAX_TIMESTAMP_GAP_US = 1_800_000;
export const DEFAULT_CAPTURE_TARGET_WIDTH = 320;
export const BACKPRESSURE_CAPTURE_WIDTH = 240;

export type CaptureClockSource = 'rvfc' | 'raf_fallback';

export interface TimestampEvaluateResult {
  ok: boolean;
  timestampUs: number;
  deltaUs: number | null;
  reason?: 'NON_MONOTONIC_TIMESTAMP' | 'TIMESTAMP_GAP';
  detail?: string;
}

/**
 * Anchors browser capture event times (performance.now / rVFC expectedDisplayTime / mediaTime)
 * to monotonic Unix-epoch-scale microseconds, detects non-monotonic inputs and gaps >= 1.8s,
 * and never invents fake frames or rewrites real gaps across dropped segments.
 */
export class VitalGardenTimestampTracker {
  private epochAnchorUs: number | null = null;
  private sourceAnchorMs: number | null = null;
  private lastSubmittedTsUs = 0;
  private minDeltaUs: number | null = null;
  private maxDeltaUs: number | null = null;
  private lastDeltaUs: number | null = null;
  private monotonicViolations = 0;
  private gapViolations = 0;
  private lastGapDeltaUs: number | null = null;
  private lastGapOffendingTsUs: number | null = null;
  private lastGapReason: string | null = null;
  private readonly maxAllowedGapUs: number;

  constructor(maxAllowedGapUs = CLIENT_SAFE_MAX_TIMESTAMP_GAP_US) {
    this.maxAllowedGapUs = maxAllowedGapUs;
  }

  public reset(): void {
    this.epochAnchorUs = null;
    this.sourceAnchorMs = null;
    this.lastSubmittedTsUs = 0;
    this.minDeltaUs = null;
    this.maxDeltaUs = null;
    this.lastDeltaUs = null;
    this.monotonicViolations = 0;
    this.gapViolations = 0;
    this.lastGapDeltaUs = null;
    this.lastGapOffendingTsUs = null;
    this.lastGapReason = null;
  }

  /**
   * Evaluates the next genuine video capture timestamp (in milliseconds on a monotonic clock).
   * Strictly rejects <= previous timestamp or gaps exceeding maxAllowedGapUs.
   */
  public nextFromMonotonicMs(
    captureClockMs: number,
    wallEpochMs = Date.now()
  ): TimestampEvaluateResult {
    if (!Number.isFinite(captureClockMs) || captureClockMs < 0) {
      this.monotonicViolations += 1;
      return {
        ok: false,
        timestampUs: this.lastSubmittedTsUs,
        deltaUs: null,
        reason: 'NON_MONOTONIC_TIMESTAMP',
        detail: 'Capture clock sample is non-finite or negative.',
      };
    }

    if (this.epochAnchorUs === null || this.sourceAnchorMs === null) {
      this.sourceAnchorMs = captureClockMs;
      this.epochAnchorUs = Math.max(1_000_000, Math.round(wallEpochMs * 1000));
    }

    const candidateTsUs =
      this.epochAnchorUs + Math.round((captureClockMs - this.sourceAnchorMs) * 1000);

    return this.acceptCandidateUs(candidateTsUs);
  }

  /**
   * Directly evaluates an explicit microsecond timestamp (used for deterministic tests or raw timestamps).
   */
  public acceptCandidateUs(candidateTsUs: number): TimestampEvaluateResult {
    if (!Number.isFinite(candidateTsUs) || candidateTsUs <= 0) {
      this.monotonicViolations += 1;
      return {
        ok: false,
        timestampUs: this.lastSubmittedTsUs,
        deltaUs: null,
        reason: 'NON_MONOTONIC_TIMESTAMP',
        detail: 'Timestamp must be a positive finite microsecond integer.',
      };
    }

    if (this.lastSubmittedTsUs > 0 && candidateTsUs <= this.lastSubmittedTsUs) {
      this.monotonicViolations += 1;
      const badDelta = candidateTsUs - this.lastSubmittedTsUs;
      return {
        ok: false,
        timestampUs: candidateTsUs,
        deltaUs: badDelta,
        reason: 'NON_MONOTONIC_TIMESTAMP',
        detail: `Non-monotonic capture timestamp ${candidateTsUs}us <= previous ${this.lastSubmittedTsUs}us.`,
      };
    }

    const deltaUs =
      this.lastSubmittedTsUs > 0 ? candidateTsUs - this.lastSubmittedTsUs : null;

    if (deltaUs !== null && deltaUs > this.maxAllowedGapUs) {
      this.gapViolations += 1;
      this.lastGapDeltaUs = deltaUs;
      this.lastGapOffendingTsUs = candidateTsUs;
      this.lastGapReason = `Capture gap ${Math.round(deltaUs / 1000)} ms exceeds safe limit ${Math.round(this.maxAllowedGapUs / 1000)} ms.`;
      return {
        ok: false,
        timestampUs: candidateTsUs,
        deltaUs,
        reason: 'TIMESTAMP_GAP',
        detail: this.lastGapReason,
      };
    }

    this.lastSubmittedTsUs = candidateTsUs;
    if (deltaUs !== null) {
      this.lastDeltaUs = deltaUs;
      this.minDeltaUs = this.minDeltaUs === null ? deltaUs : Math.min(this.minDeltaUs, deltaUs);
      this.maxDeltaUs = this.maxDeltaUs === null ? deltaUs : Math.max(this.maxDeltaUs, deltaUs);
    }

    return {
      ok: true,
      timestampUs: candidateTsUs,
      deltaUs,
    };
  }

  public getStats() {
    return {
      lastTimestampUs: this.lastSubmittedTsUs > 0 ? this.lastSubmittedTsUs : null,
      minDeltaUs: this.minDeltaUs,
      maxDeltaUs: this.maxDeltaUs,
      lastDeltaUs: this.lastDeltaUs,
      monotonicViolations: this.monotonicViolations,
      gapViolations: this.gapViolations,
      lastGapDeltaUs: this.lastGapDeltaUs,
      lastGapOffendingTsUs: this.lastGapOffendingTsUs,
      lastGapReason: this.lastGapReason,
      maxAllowedGapUs: this.maxAllowedGapUs,
    };
  }
}

export interface QueuedRgbFrame {
  seq: number;
  rgb: Uint8Array;
  width: number;
  height: number;
  stride: number;
  timestampUs: number;
  enqueuedAtMs: number;
  meanLuma: number;
  lumaSpread: number;
  captureSource: CaptureClockSource;
}

export interface BackpressureGuidance {
  pauseCapture: boolean;
  targetIntervalMs: number;
  targetWidth: number;
  requiresStreamReset: boolean;
  reason: string | null;
}

/**
 * Strict FIFO queue that NEVER silently drops frames from the middle of an active
 * timestamped stream. Instead, backpressure pauses or throttles capture BEFORE timestamps
 * are assigned, and triggers clean stream recovery before crossing the 2s SDK limit.
 */
export class VitalGardenFrameQueue {
  private items: QueuedRgbFrame[] = [];
  private nextSeq = 1;
  private overflowRejectCount = 0;
  private readonly maxFrames: number;
  private readonly highWaterFrames: number;
  private readonly maxQueueAgeMs: number;

  constructor(options?: {
    maxFrames?: number;
    highWaterFrames?: number;
    maxQueueAgeMs?: number;
  }) {
    this.maxFrames = options?.maxFrames ?? 48;
    this.highWaterFrames = options?.highWaterFrames ?? 18;
    this.maxQueueAgeMs = options?.maxQueueAgeMs ?? 1_550;
  }

  public get length(): number {
    return this.items.length;
  }

  public get overflowCount(): number {
    return this.overflowRejectCount;
  }

  public getOldestAgeMs(nowMs = Date.now()): number | null {
    if (this.items.length === 0) return null;
    return Math.max(0, nowMs - this.items[0].enqueuedAtMs);
  }

  public clear(): number {
    const cleared = this.items.length;
    this.items = [];
    return cleared;
  }

  public resetAll(): void {
    this.items = [];
    this.nextSeq = 1;
    this.overflowRejectCount = 0;
  }

  /**
   * Evaluates adaptive backpressure BEFORE capturing/timestamping a frame so we never
   * create silent mid-stream timestamp gaps by dropping already-queued frames.
   */
  public getBackpressureGuidance(
    smoothedLatencyMs: number | null,
    nowMs = Date.now()
  ): BackpressureGuidance {
    const oldestAgeMs = this.getOldestAgeMs(nowMs);
    if (oldestAgeMs !== null && oldestAgeMs >= this.maxQueueAgeMs) {
      return {
        pauseCapture: true,
        targetIntervalMs: 42,
        targetWidth: BACKPRESSURE_CAPTURE_WIDTH,
        requiresStreamReset: true,
        reason: `Queued frames aged ${Math.round(oldestAgeMs)} ms approaching 2000 ms SDK gap ceiling.`,
      };
    }

    if (this.items.length >= this.maxFrames) {
      return {
        pauseCapture: true,
        targetIntervalMs: 42,
        targetWidth: BACKPRESSURE_CAPTURE_WIDTH,
        requiresStreamReset: false,
        reason: `Queue full (${this.items.length}/${this.maxFrames}); pausing new capture until batch drains.`,
      };
    }

    if (
      this.items.length >= this.highWaterFrames ||
      (smoothedLatencyMs !== null && smoothedLatencyMs >= 220)
    ) {
      return {
        pauseCapture: false,
        targetIntervalMs: 41, // ~24.4 FPS (still well above SmartSpectra's 20 FPS floor)
        targetWidth: BACKPRESSURE_CAPTURE_WIDTH,
        requiresStreamReset: false,
        reason: `Adaptive backpressure active (queue=${this.items.length}, latency=${smoothedLatencyMs ?? 0}ms).`,
      };
    }

    return {
      pauseCapture: false,
      targetIntervalMs: 33, // ~30 FPS
      targetWidth: DEFAULT_CAPTURE_TARGET_WIDTH,
      requiresStreamReset: false,
      reason: null,
    };
  }

  /**
   * Enqueues only if queue is below capacity; refuses new tail frame rather than
   * silently shifting/deleting older frames and breaking timestamp continuity.
   */
  public enqueue(frame: Omit<QueuedRgbFrame, 'seq'>): boolean {
    if (this.items.length >= this.maxFrames) {
      this.overflowRejectCount += 1;
      return false;
    }
    this.items.push({
      ...frame,
      seq: this.nextSeq++,
    });
    return true;
  }

  public dequeueBatch(maxBatchSize = 10): QueuedRgbFrame[] {
    if (this.items.length === 0) return [];
    const take = Math.max(1, Math.min(12, maxBatchSize));
    return this.items.splice(0, take);
  }
}

/**
 * Truthful sliding-window FPS calculator that weights each completed event by actual
 * acknowledged frame count rather than pushing identical timestamps or unconfirmed batches.
 */
export class RollingFrameRateCounter {
  private samples: Array<{ atMs: number; count: number }> = [];
  private readonly windowMs: number;

  constructor(windowMs = 3_000) {
    this.windowMs = windowMs;
  }

  public reset(): void {
    this.samples = [];
  }

  public record(count = 1, nowMs = Date.now()): void {
    if (count <= 0 || !Number.isFinite(nowMs)) return;
    this.samples.push({ atMs: nowMs, count });
    this.prune(nowMs);
  }

  public computeFps(nowMs = Date.now()): number {
    this.prune(nowMs);
    if (this.samples.length === 0) return 0;
    const totalCount = this.samples.reduce((sum, s) => sum + s.count, 0);
    if (this.samples.length === 1) {
      return 0;
    }
    const spanMs = Math.max(500, nowMs - this.samples[0].atMs);
    // Exclude first boundary event count when measuring interval rate on single-frame events
    const intervalCount =
      this.samples[0].count === 1 && totalCount > 1 ? totalCount - 1 : totalCount;
    return Math.round((intervalCount / (spanMs / 1000)) * 10) / 10;
  }

  private prune(nowMs: number): void {
    const cutoff = nowMs - this.windowMs;
    while (this.samples.length > 0 && this.samples[0].atMs < cutoff) {
      this.samples.shift();
    }
  }
}

export interface RgbFrameQualitySummary {
  meanLuma: number;
  lumaSpread: number;
  minLuma: number;
  maxLuma: number;
  isBlankOrCorrupt: boolean;
  isLowLight: boolean;
  reason: string | null;
}

/**
 * Fast grid-sampled luminance check over an RGB buffer (no pixel mutation, no storage).
 */
export function analyzeRgbFrameQuality(
  rgb: Uint8Array,
  width: number,
  height: number,
  stride = width * 3
): RgbFrameQualitySummary {
  if (
    width <= 0 ||
    height <= 0 ||
    stride < width * 3 ||
    rgb.byteLength < stride * height
  ) {
    return {
      meanLuma: 0,
      lumaSpread: 0,
      minLuma: 0,
      maxLuma: 0,
      isBlankOrCorrupt: true,
      isLowLight: true,
      reason: 'Frame byte length does not match declared RGB dimensions/stride.',
    };
  }

  const cols = Math.min(12, width);
  const rows = Math.min(12, height);
  let sumLuma = 0;
  let samples = 0;
  let minLuma = 255;
  let maxLuma = 0;

  for (let r = 0; r < rows; r++) {
    const y = Math.min(height - 1, Math.floor(((r + 0.5) * height) / rows));
    const rowOffset = y * stride;
    for (let c = 0; c < cols; c++) {
      const x = Math.min(width - 1, Math.floor(((c + 0.5) * width) / cols));
      const idx = rowOffset + x * 3;
      const luma = 0.299 * rgb[idx] + 0.587 * rgb[idx + 1] + 0.114 * rgb[idx + 2];
      sumLuma += luma;
      if (luma < minLuma) minLuma = luma;
      if (luma > maxLuma) maxLuma = luma;
      samples += 1;
    }
  }

  const meanLuma = samples > 0 ? Math.round((sumLuma / samples) * 10) / 10 : 0;
  const lumaSpread = Math.round((maxLuma - minLuma) * 10) / 10;

  const isBlankOrCorrupt =
    samples === 0 ||
    (maxLuma < 2 && minLuma < 2) ||
    (lumaSpread < 1 && (meanLuma < 2 || meanLuma > 253));

  const isLowLight = meanLuma < 28;

  const reason = isBlankOrCorrupt
    ? 'Camera frame appears blank or completely occluded (zero luminance variance).'
    : isLowLight
      ? `Low frame brightness (mean luma ${meanLuma}/255); increase soft front lighting.`
      : null;

  return {
    meanLuma,
    lumaSpread,
    minLuma: Math.round(minLuma * 10) / 10,
    maxLuma: Math.round(maxLuma * 10) / 10,
    isBlankOrCorrupt,
    isLowLight,
    reason,
  };
}
