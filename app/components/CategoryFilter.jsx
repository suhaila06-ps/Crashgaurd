'use client';

const PILLS = [
  { id: 'all', label: 'All', emoji: '', color: 'var(--red)' },
  { id: 'hospital', label: 'Hospitals', emoji: '🏥', color: 'var(--hospital)' },
  { id: 'police', label: 'Police', emoji: '👮', color: 'var(--police)' },
  { id: 'ambulance', label: 'Ambulance', emoji: '🚑', color: 'var(--ambulance)' },
  { id: 'towing', label: 'Towing', emoji: '🔧', color: 'var(--towing)' },
  { id: 'puncture', label: 'Puncture', emoji: '🛞', color: 'var(--puncture)' },
  { id: 'showroom', label: 'Showrooms', emoji: '🚗', color: 'var(--showroom)' },
];

export default function CategoryFilter({ services, selectedCategory, onSelect, loading }) {
  const getCount = (id) => {
    if (!services) return loading ? null : 0;
    if (id === 'all') {
      let sum = 0;
      let anyLoading = false;
      for (const pill of PILLS) {
        if (pill.id === 'all') continue;
        const cat = services[pill.id];
        if (!cat) continue;
        if (cat.loading) anyLoading = true;
        else sum += cat.data?.length || 0;
      }
      if (loading || anyLoading) return null;
      return sum;
    }
    const cat = services[id];
    if (!cat) return loading ? null : 0;
    if (cat.loading || loading) return null;
    return cat.data?.length || 0;
  };

  return (
    <div className="px-4 py-3 overflow-x-auto scrollbar-hide">
      <div className="flex gap-2 min-w-max">
        {PILLS.map((pill) => {
          const count = getCount(pill.id);
          const active = selectedCategory === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => onSelect(pill.id)}
              className={`category-pill shrink-0 px-3 py-2 rounded-full text-sm font-medium flex items-center gap-1.5 ${
                active ? 'category-pill-active text-white' : 'bg-[var(--card)] text-gray-400'
              }`}
              style={active ? { backgroundColor: pill.color } : undefined}
            >
              {pill.emoji && <span>{pill.emoji}</span>}
              {pill.label}
              {count === null ? (
                <span className="w-5 h-4 rounded shimmer-block inline-block" />
              ) : (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${active ? 'bg-black/25' : 'bg-[var(--surface)]'}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
