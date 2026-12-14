/**
 * Process-global FIFO async lock & bidirectional active-owner registry for @smartspectra/node-sdk.
 * libsmartspectra_capi maintains process-global state, so session startup, teardown,
 * and frame submission must never overlap across Round One or VitalGarden Round Two sessions.
 */

let nativeLifecycleTail: Promise<void> = Promise.resolve();
let activeOwnerId: string | null = null;
let activeOwnerCleanup: (() => Promise<void>) | null = null;

export async function withSmartSpectraNativeLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const previous = nativeLifecycleTail;
  let release!: () => void;
  nativeLifecycleTail = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

/**
 * Must be called ONLY while holding withSmartSpectraNativeLock.
 * Tears down any different active owner's native SDK session before registering the new owner.
 */
export async function activateNativeSessionOwnerUnlocked(
  ownerId: string,
  cleanupFn: () => Promise<void>
): Promise<void> {
  if (activeOwnerId && activeOwnerId !== ownerId && activeOwnerCleanup) {
    const drain = activeOwnerCleanup;
    activeOwnerId = null;
    activeOwnerCleanup = null;
    try {
      await drain();
    } catch (err) {
      console.warn('[SmartSpectraNativeLock] Owner switch drain notice:', err);
    }
  }
  activeOwnerId = ownerId;
  activeOwnerCleanup = cleanupFn;
}

/**
 * Must be called ONLY while holding withSmartSpectraNativeLock.
 */
export function clearNativeSessionOwnerUnlocked(ownerId: string): void {
  if (activeOwnerId === ownerId) {
    activeOwnerId = null;
    activeOwnerCleanup = null;
  }
}
