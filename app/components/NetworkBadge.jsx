'use client';

import { useNetworkStatus } from '../hooks/useNetworkStatus';

export default function NetworkBadge() {
  const { isOnline, quality } = useNetworkStatus();

  if (!isOnline) {
    return (
      <span className="network-badge network-badge-offline animate-offline-pulse">
        OFFLINE
      </span>
    );
  }

  const q = (quality || '4g').toLowerCase();
  const label = q === 'slow-2g' ? '2G' : q.toUpperCase();
  const cls =
    q === '4g'
      ? 'network-badge-4g'
      : q === '3g'
        ? 'network-badge-3g'
        : 'network-badge-2g';

  return <span className={`network-badge ${cls}`}>{label}</span>;
}
