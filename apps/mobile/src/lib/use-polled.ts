import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Vibration } from 'react-native';

import { errorMessage } from './use-focus-query';

const POLL_MS = 15_000;

/**
 * Loads data again every 15 seconds while the app is open, and vibrates when `count` goes up.
 * `load` must be memoized, or null to load nothing. `count` must be defined outside the component.
 */
export function usePolled<T>(load: (() => Promise<T>) | null, count: (data: T) => number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Only the answer of the latest request is kept.
  const latest = useRef(0);
  const lastCount = useRef<number | null>(null);

  /** Shows data received another way, e.g. in the answer to a change. */
  const replace = useCallback(
    (next: T) => {
      latest.current++;
      const value = count(next);
      if (lastCount.current !== null && value > lastCount.current) Vibration.vibrate();
      lastCount.current = value;
      setData(next);
      setError(null);
    },
    [count],
  );

  const refresh = useCallback((): Promise<void> => {
    if (!load) return Promise.resolve();
    const request = ++latest.current;
    return load().then(
      (next) => {
        if (request === latest.current) replace(next);
      },
      (failure: unknown) => {
        if (request === latest.current) setError(errorMessage(failure));
      },
    );
  }, [load, replace]);

  useEffect(() => {
    const check = () => {
      if (AppState.currentState === 'active') void refresh();
    };
    void refresh();
    const timer = setInterval(check, POLL_MS);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  return { data, error, refresh, replace };
}
