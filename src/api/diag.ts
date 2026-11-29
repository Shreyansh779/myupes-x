/**
 * Tiny pub/sub for live-API failures, so screens can show WHY data is missing
 * instead of silently rendering empty values.
 */
export type ApiFailure = { what: string; message: string; at: number };

let failures: ApiFailure[] = [];
const subs = new Set<() => void>();

export function reportFailure(what: string, e: unknown) {
  const message = e instanceof Error ? e.message : String(e);
  failures = [...failures.filter((f) => f.what !== what), { what, message, at: Date.now() }];
  subs.forEach((s) => s());
}

export function clearFailure(what: string) {
  if (!failures.some((f) => f.what === what)) return;
  failures = failures.filter((f) => f.what !== what);
  subs.forEach((s) => s());
}

export function getFailures() {
  return failures;
}

export function subscribeFailures(fn: () => void) {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

// --- session expiry signal (api -> AuthProvider) ---
const expiredSubs = new Set<() => void>();
export function onSessionExpired(fn: () => void) {
  expiredSubs.add(fn);
  return () => {
    expiredSubs.delete(fn);
  };
}
export function emitSessionExpired() {
  expiredSubs.forEach((s) => s());
}

// --- "showing old data" toast (refresh failed, cache used) ---
const staleSubs = new Set<(at: number) => void>();
export function onStale(fn: (at: number) => void) {
  staleSubs.add(fn);
  return () => {
    staleSubs.delete(fn);
  };
}
let quietUntil = 0;
/** Background refreshes (app reopened) fail quietly: the cached data is already on screen. */
export function beQuiet(ms: number) {
  quietUntil = Date.now() + ms;
}
export function notifyStale(at: number) {
  if (Date.now() < quietUntil) return;
  staleSubs.forEach((s) => s(at));
}
