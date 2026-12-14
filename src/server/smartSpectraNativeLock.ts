/**
 * Process-global FIFO async lock for @smartspectra/node-sdk native lifecycle calls.
 * libsmartspectra_capi maintains process-global state, so session startup, teardown,
 * and frame submission must never overlap across Round One or Round Two sessions.
 */

let nativeLifecycleTail: Promise<void> = Promise.resolve();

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
