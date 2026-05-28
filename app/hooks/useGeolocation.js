'use client';

import { useState, useCallback, useRef } from 'react';

const ERROR_MESSAGES = {
  1: 'Location permission denied. Enable GPS in your browser settings.',
  2: 'Location unavailable. Try moving to an open area.',
  3: 'Location request timed out. Please try again.',
};

const DEFAULT_OPTIONS = {
  timeout: 15000,
  enableHighAccuracy: true,
  maximumAge: 60000,
};

export function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const watchRef = useRef(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const request = useCallback((options = {}) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported on this device.');
      return;
    }

    setLoading(true);
    setError(null);

    const opts = { ...DEFAULT_OPTIONS, ...options };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setLoading(false);
      },
      (err) => {
        const msg =
          ERROR_MESSAGES[err.code] ||
          err.message ||
          'Unable to get your location. Please try again.';
        setError(msg);
        setLoading(false);
      },
      opts
    );
  }, []);

  return { location, error, loading, request, clearError };
}
