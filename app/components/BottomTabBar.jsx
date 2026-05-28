'use client';

const TABS = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'map', icon: '🗺', label: 'Map' },
  { id: 'services', icon: '📋', label: 'Services' },
  { id: 'settings', icon: '⚙', label: 'Settings' },
];

export default function BottomTabBar({ active, onSelect }) {
  return (
    <div className="bottom-tabs fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#060610]/98 backdrop-blur-lg safe-bottom">
      <div className="bottom-tabs-bar">
        <div className="flex justify-around py-3 px-2">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id === 'settings' ? 'about' : tab.id)}
              className={`bottom-tab-btn flex flex-col items-center justify-center gap-1 min-w-[72px] transition ${
                active === tab.id || (tab.id === 'settings' && active === 'about')
                  ? 'text-[var(--mint)]'
                  : 'text-gray-500'
              }`}
            >
              <span className="bottom-tab-icon">{tab.icon}</span>
              <span className="bottom-tab-label font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
