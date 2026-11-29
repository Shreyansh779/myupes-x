import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { clearCache } from '../api/services';

/** A counter that goes up every time the app comes back to the foreground.
 *  Put it in a screen's useAsync deps to refetch on every open. */
let tick = 0;
const subs = new Set<(n: number) => void>();
let last = AppState.currentState;
AppState.addEventListener('change', (s) => {
  if (last !== 'active' && s === 'active') {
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
