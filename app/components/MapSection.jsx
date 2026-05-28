'use client';

export default function MapSection({ lat, lng, city }) {
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) {
    return (
      <section id="map" className="px-4 py-8 min-h-[280px] flex items-center justify-center">
        <p className="text-gray-500 text-sm">Waiting for your location…</p>
      </section>
    );
  }

  const delta = 0.05;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`;

  return (
    <section id="map" className="px-4 py-6 scroll-mt-24">
      <h2 className="font-syne font-bold text-xl text-white mb-3">📍 Map</h2>
      <p className="text-sm text-gray-400 mb-3">
        {city ? `Near ${city}` : 'Your area'} · {lat.toFixed(4)}, {lng.toFixed(4)}
      </p>
      <div className="map-container rounded-xl overflow-hidden border border-white/10 h-[300px] bg-[var(--card)] relative">
        <iframe
          key={`map-${lat}-${lng}`}
          title="OpenStreetMap"
          src={embedUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
        <div className="map-user-dot" aria-hidden title="Your location" />
      </div>
      <a
        href={`https://www.google.com/maps?q=${lat},${lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block mt-3 text-sm text-[var(--mint)] underline"
      >
        Open in Google Maps
      </a>
    </section>
  );
}
