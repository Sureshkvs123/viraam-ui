import { useEffect, useRef, useState } from 'react';
import { api } from './client';
import type { ConnStatus, LiveEvent } from './types';

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, set] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true }));
    fn().then(
      (data) => live && set({ data, loading: false }),
      (error) => live && set((s) => ({ ...s, error, loading: false })),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => setN((x) => x + 1) };
}

export function useLiveEvents(cb: (e: LiveEvent) => void) {
  const ref = useRef(cb);
  ref.current = cb;
  const [status, setStatus] = useState<ConnStatus>('connecting');
  useEffect(() => api.subscribe((e) => ref.current(e), setStatus), []);
  return status;
}

export function useNow(intervalMs = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), intervalMs);
    return () => clearInterval(i);
  }, [intervalMs]);
  return t;
}
