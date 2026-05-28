'use client';

import { useNetworkStatus } from '../hooks/useNetworkStatus';

export default function NetworkStatus() {
  const { isOnline, quality } = useNetworkStatus();

  if (isOnline && quality === '4g') return null;

  let message = '';

  if (!isOnline) {
    return (
      <div className="offline-banner sticky top-[52px] z-30 animate-offline-pulse" role="status">
        ⚡ OFFLINE MODE — Showing cached emergency data &amp; saved results
      </div>
    );
  }

  if (quality === 'slow-2g') message = '🔴 Very slow network — Limited results';
  else if (quality === '2g') message = '🟠 Slow network — Reduced nearby results';
  else if (quality === '3g') message = '🟡 Weak signal — Loading reduced set';
  else return null;

  return (
    <div className="sticky top-[52px] z-30 bg-amber-800/90 text-white text-center text-xs py-2 px-4 font-medium">
      {message}
    </div>
  );
}
