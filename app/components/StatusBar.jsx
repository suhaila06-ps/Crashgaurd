'use client';

export default function StatusBar({ country, servicesCount, fromCache, cacheAge }) {
  return (
    <div className="mx-4 mb-3 rounded-xl p-4 bg-[var(--card)] relative overflow-hidden animate-status-sweep">
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="font-syne font-bold text-white text-lg">
            {country?.flag} {country?.city || country?.country || 'Your area'}
          </p>
          <p className="text-xs text-gray-400">
            {[country?.state, country?.country].filter(Boolean).join(', ')}
          </p>
        </div>
        <div className="text-right">
          <p className="font-syne text-2xl font-bold text-[var(--mint)]">{servicesCount}</p>
          <p className="text-xs text-gray-400">services found</p>
          {fromCache && cacheAge && (
            <p className="text-[10px] text-amber-400 mt-1">Cached · {cacheAge}</p>
          )}
        </div>
      </div>
    </div>
  );
}
