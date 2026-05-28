'use client';

import { useState, useEffect } from 'react';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [quality, setQuality] = useState('4g');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateOnline = () => setIsOnline(navigator.onLine);
    const updateConnection = () => {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn && conn.effectiveType) {
        setQuality(conn.effectiveType);
      } else {
        setQuality('4g');
      }
    };

    setIsOnline(navigator.onLine);
    updateConnection();

    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      conn.addEventListener('change', updateConnection);
    }

    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      if (conn) {
        conn.removeEventListener('change', updateConnection);
      }
    };
  }, []);

  const isOffline = !isOnline;
  const isSlow = quality === 'slow-2g' || quality === '2g' || quality === '3g';

  return { isOnline, quality, isOffline, isSlow };
}
