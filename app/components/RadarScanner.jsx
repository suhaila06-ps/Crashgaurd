'use client';

export default function RadarScanner({ status, locationLabel, coordinates }) {
  const blips = [
    { cx: 140, cy: 90, r: 4 },
    { cx: 180, cy: 130, r: 3 },
    { cx: 110, cy: 160, r: 3.5 },
    { cx: 200, cy: 180, r: 4 },
    { cx: 125, cy: 115, r: 2.5 },
    { cx: 165, cy: 75, r: 3 },
  ];

  return (
    <div className="flex flex-col items-center py-6 animate-fade-in px-4">
      <div className="relative mb-4">
        <svg width="280" height="280" viewBox="0 0 240 240" className="radar-svg-red">
          <circle cx="120" cy="120" r="110" fill="none" stroke="rgba(230,57,70,0.15)" strokeWidth="1.5" />
          <circle cx="120" cy="120" r="80" fill="none" stroke="rgba(230,57,70,0.22)" strokeWidth="1.5" />
          <circle cx="120" cy="120" r="50" fill="none" stroke="rgba(230,57,70,0.3)" strokeWidth="1.5" />
          <circle cx="120" cy="120" r="20" fill="none" stroke="rgba(230,57,70,0.4)" strokeWidth="1.5" />
          <g className="radar-sweep-red" style={{ transformOrigin: '120px 120px' }}>
            <path
              d="M 120 120 L 120 15 A 105 105 0 0 1 175 45 Z"
              fill="url(#sweepRed)"
              opacity="0.4"
            />
            <line x1="120" y1="120" x2="120" y2="15" stroke="#e63946" strokeWidth="2.5" />
          </g>
          <defs>
            <radialGradient id="sweepRed" cx="120" cy="120" r="105">
              <stop offset="0%" stopColor="#e63946" stopOpacity="0" />
              <stop offset="100%" stopColor="#e63946" stopOpacity="0.6" />
            </radialGradient>
          </defs>
          <circle cx="120" cy="120" r="5" fill="#e63946" />
          {blips.map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill="#ff6b6b"
              className="radar-blip-red"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          ))}
        </svg>
      </div>
      <p className="font-syne text-[var(--red)] text-sm text-center font-medium">{status}</p>
      {locationLabel && (
        <p className="text-white text-sm mt-2 font-medium">{locationLabel}</p>
      )}
      {coordinates && (
        <p className="text-gray-500 text-xs mt-1 font-mono">{coordinates}</p>
      )}
      <div className="flex gap-1.5 mt-3">
        <span className="w-2 h-2 rounded-full bg-[var(--red)] animate-dot-bounce" />
        <span className="w-2 h-2 rounded-full bg-[var(--red)] animate-dot-bounce" style={{ animationDelay: '0.15s' }} />
        <span className="w-2 h-2 rounded-full bg-[var(--red)] animate-dot-bounce" style={{ animationDelay: '0.3s' }} />
      </div>
    </div>
  );
}
