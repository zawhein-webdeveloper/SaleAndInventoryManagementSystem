import { useState, useCallback } from 'react';

interface UseLoadingReturn {
  loading: boolean;
  setLoading: (loading: boolean) => void;
  withLoading: <T>(promise: Promise<T>) => Promise<T>;
}

export function useLoading(initialState = false): UseLoadingReturn {
  const [loading, setLoading] = useState(initialState);

  const withLoading = useCallback(async <T,>(promise: Promise<T>): Promise<T> => {
    try {
      setLoading(true);
      return await promise;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, setLoading, withLoading };
}

