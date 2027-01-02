import { useCallback, useEffect, useRef, useState } from 'react';

export interface Loaded<T> {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
  readonly setData: (data: T) => void;
}

/** Loads once per `load` function, and keeps only the newest answer. Pass a memoized function. */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [data, setLoadedData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    load().then(
      (next) => {
        if (request === latest.current) {
          setLoadedData(next);
          setLoading(false);
        }
      },
      (reason: unknown) => {
        if (request === latest.current) {
          setError(reason);
          setLoading(false);
        }
      },
    );
  }, [load]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  /** A saved change is newer than any answer still on its way. */
  const setData = useCallback((next: T) => {
    latest.current += 1;
    setLoadedData(next);
    setError(null);
    setLoading(false);
  }, []);

  return { data, error, loading, reload, setData };
}
