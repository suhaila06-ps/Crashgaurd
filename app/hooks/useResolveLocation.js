'use client';

import { useCallback } from 'react';
import { resolveLocationWithFallback } from '../utils/geolocation';

export function useResolveLocation() {
  const resolveLocation = useCallback(async (onStatus) => {
    return resolveLocationWithFallback(onStatus);
  }, []);

  return { resolveLocation };
}
