'use client';

const CATEGORY_STYLES = {
  hospital: { color: 'var(--hospital)', icon: '🏥' },
  police: { color: 'var(--police)', icon: '👮' },
  ambulance: { color: 'var(--ambulance)', icon: '🚑' },
  towing: { color: 'var(--towing)', icon: '🛻' },
  puncture: { color: 'var(--puncture)', icon: '🔧' },
  showroom: { color: 'var(--showroom)', icon: '🚗' },
};

export default function ServiceCard({ service, index }) {
  const style = CATEGORY_STYLES[service.category] || CATEGORY_STYLES.hospital;
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${service.lat},${service.lng}`;
  const delay = (index || 0) * 0.08;

  return (
    <article
      className="service-card animate-card-stagger rounded-xl bg-[var(--card)] border-l-4"
      style={{
        borderLeftColor: style.color,
        animationDelay: `${delay}s`,
      }}
    >
      <div className="flex gap-3 service-card-body">
        <span className="service-card-icon shrink-0">{style.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h3 className="service-card-title font-semibold text-white line-clamp-2 leading-snug">
              {service.name}
            </h3>
            <span className="service-card-distance shrink-0 font-bold px-2.5 py-1 rounded-full bg-[var(--surface)] text-[var(--mint)]">
              {service.distance_km} km
            </span>
          </div>
          <p className="service-card-address text-gray-400 mt-1.5 truncate">
            {service.vicinity || 'Address unavailable'}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {service.open_now != null && (
              <span
                className={`service-card-status text-xs font-medium px-2 py-0.5 rounded ${
                  service.open_now
                    ? 'bg-green-500/15 text-green-400'
                    : 'bg-red-500/15 text-red-400'
                }`}
              >
                {service.open_now ? 'Open' : 'Closed'}
              </span>
            )}
            {service.is_24h && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                24H
              </span>
            )}
            {service.rating != null && (
              <span className="text-xs text-amber-400/90">★ {service.rating}</span>
            )}
            {service.travel_time_mins != null && (
              <span className="text-xs text-gray-500">~{service.travel_time_mins} min</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2.5 service-card-actions">
        <button
          type="button"
          onClick={() => window.open(mapsUrl, '_blank')}
          className="flex-1 rounded-lg bg-[var(--surface)] text-white font-semibold hover:bg-[#1e1e3a] transition"
        >
          Navigate
        </button>
        {service.phone ? (
          <a
            href={`tel:${String(service.phone).replace(/\s/g, '')}`}
            className="flex-1 rounded-lg bg-[var(--red)] text-white font-semibold text-center no-underline hover:opacity-90 transition"
          >
            Call
          </a>
        ) : (
          <span className="flex-1 rounded-lg bg-gray-800 text-gray-500 text-center font-medium">
            No phone
          </span>
        )}
      </div>
    </article>
  );
}
