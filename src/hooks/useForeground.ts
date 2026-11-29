import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { peek } from '../api/cache';
import { beQuiet } from '../api/diag';
import { clearCache } from '../api/services';

/** A counter that goes up when the app comes back to the foreground with data
 *  older than 5 minutes. Put it in a screen's useAsync deps to refetch then.
 *  That refetch is quiet: if it fails, the cached data stays with no toast. */
const STALE_MS = 5 * 60 * 1000;
let tick = 0;
const subs = new Set<(n: number) => void>();
let last = AppState.currentState;
AppState.addEventListener('change', (s) => {
  const age = Date.now() - (peek('attendance')?.at ?? 0);
  if (last !== 'active' && s === 'active' && age > STALE_MS) {
    beQuiet(30_000);
    clearCache();
    tick += 1;
    subs.forEach((f) => f(tick));
  }
  last = s;
});

export function useForeground() {
  const [n, setN] = useState(tick);
  useEffect(() => {
    subs.add(setN);
    return () => {
      subs.delete(setN);
    };
  }, []);
  return n;
}
