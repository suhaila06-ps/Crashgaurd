'use client';

import { COUNTRIES, getStatesForCountry } from '../utils/regions';

export default function LocationSelector({
  countryCode,
  stateName,
  onCountryChange,
  onStateChange,
}) {
  const states = getStatesForCountry(countryCode);

  return (
    <div className="px-4 py-3 flex gap-2">
      <select
        value={countryCode}
        onChange={(e) => onCountryChange(e.target.value)}
        className="flex-1 bg-[var(--surface)] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--mint)]"
        aria-label="Select country"
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
      <select
        value={stateName}
        onChange={(e) => onStateChange(e.target.value)}
        className="flex-1 bg-[var(--surface)] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--mint)]"
        aria-label="Select state or region"
      >
        {states.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
