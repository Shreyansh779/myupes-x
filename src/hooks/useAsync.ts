import { useCallback, useEffect, useState } from 'react';

/** Minimal data-fetch hook with loading + pull-to-refresh support. */
/** `initial` (usually the on-phone cache) paints immediately; the live call still runs. */
export function useAsync<T>(fn: (isRefresh: boolean) => Promise<T>, deps: unknown[] = [], initial: T | null = null) {
  const [data, setData] = useState<T | null>(initial);
  const [loading, setLoading] = useState(initial === null);
  const [refreshing, setRefreshing] = useState(false);

  const run = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      setData(await fn(isRefresh));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    // New deps (e.g. another week): show that one's cached copy, if any, while it loads.
    setData(initial);
    setLoading(initial === null);
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, refreshing, refresh: () => run(true) };
}
