import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from './api';

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Une erreur est survenue. Réessayez.';
}

/**
 * Loads data when the screen appears and each time it is shown again, e.g. after going back.
 * `load` must be memoized with useCallback.
 */
export function useFocusQuery<T>(load: () => Promise<T>) {
  const navigation = useNavigation();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Only the answer of the latest request is kept.
  const latest = useRef(0);
  const isLoading = useRef(false);

  const run = useCallback((): Promise<void> => {
    const request = ++latest.current;
    const settle = (apply: () => void) => {
      if (request !== latest.current) return;
      isLoading.current = false;
      apply();
    };
    isLoading.current = true;
    return load().then(
      (result) =>
        settle(() => {
          setData(result);
          setError(null);
        }),
      (failure: unknown) => settle(() => setError(errorMessage(failure))),
    );
  }, [load]);

  // Not useFocusEffect: it does not run on the screen that replaces the login screen.
  useEffect(() => {
    void run();
  }, [run]);

  useEffect(
    () =>
      navigation.addListener('focus', () => {
        // The first focus comes with the first load.
        if (!isLoading.current) void run();
      }),
    [navigation, run],
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await run();
    setIsRefreshing(false);
  }, [run]);

  /** Shows data received another way, e.g. in the answer to a change. */
  const replace = useCallback((next: T) => {
    // An older request still running must not overwrite it.
    latest.current++;
    isLoading.current = false;
    setData(next);
    setError(null);
  }, []);

  return { data, error, isRefreshing, refresh, replace };
}
