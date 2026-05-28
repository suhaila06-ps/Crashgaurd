'use client';

import { getEmergencyNumbers } from '../utils/emergencyNumbers';

const DEFAULT_IN = getEmergencyNumbers('IN');

export default function EmergencyNumbers({ countryCode, detected }) {
  const display =
    detected ||
    (countryCode ? getEmergencyNumbers(countryCode) : null) ||
    DEFAULT_IN;

  const buttons = [
    { label: 'Police', number: display.police, flag: '🚔', className: 'emergency-police' },
    { label: 'Ambulance', number: display.ambulance, flag: '🚑', className: 'emergency-ambulance' },
    { label: 'Fire', number: display.fire, flag: '🔥', className: 'emergency-fire' },
    {
      label: 'Emergency',
      number: display.emergency,
      flag: display.flag,
      className: 'emergency-main emergency-shimmer',
    },
  ];

  return (
    <section className="mx-0 px-4 py-3 animate-slide-down">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{display.flag}</span>
        <h2 className="font-syne font-bold text-lg text-white">{display.country}</h2>
      </div>
      <div className="emergency-pills-row flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
        {buttons.map((btn, i) => (
          <a
            key={btn.label}
            href={`tel:${String(btn.number).replace(/\s/g, '')}`}
            className={`emergency-pill ${btn.className} shrink-0 min-w-[140px] rounded-2xl px-4 py-4 flex flex-col gap-1 no-underline animate-slide-up`}
            style={{ animationDelay: `${i * 0.06}s` }}
          >
            <span className="text-lg">{btn.flag}</span>
            <span className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold">
              {btn.label}
            </span>
            <span className="emergency-number font-syne font-bold text-white">{btn.number}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
