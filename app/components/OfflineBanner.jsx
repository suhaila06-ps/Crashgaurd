'use client';

import { isCacheStale } from '../utils/cache';

export default function OfflineBanner({ isOnline, cache, onRefresh, partialFail }) {
  const hasCache = cache && cache.services;
  const stale = hasCache && isCacheStale(cache);

  if (isOnline && !stale && !partialFail) return null;

  if (!isOnline && !hasCache) {
    return (
      <div className="mx-4 mb-4 p-6 rounded-xl bg-[#5c0000] border border-red-800 text-center animate-fade-in">
        <p className="text-3xl mb-2">📵</p>
        <h3 className="font-syne font-bold text-white text-lg mb-2">You are offline</h3>
        <p className="text-sm text-red-200">
          No cached data available. Emergency numbers above still work. Connect to internet and tap
          SOS to find nearby help.
        </p>
      </div>
    );
  }

  let message = '';
  if (!isOnline && hasCache) {
    message = 'Offline — showing cached results. Emergency calls still work.';
  } else if (stale) {
    message = 'Cached data may be outdated. Tap refresh when online.';
  } else if (partialFail) {
    message = 'Some services failed to load. Showing available results.';
  }

  return (
    <div className="mx-4 mb-3 px-4 py-2 rounded-lg bg-[var(--surface)] flex items-center justify-between gap-3 animate-fade-in">
      <p className="text-xs text-gray-300 flex-1">{message}</p>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-[var(--red)] text-white font-medium"
        >
          Refresh
        </button>
      )}
    </div>
  );
}
