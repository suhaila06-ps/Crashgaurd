'use client';

import NetworkBadge from './NetworkBadge';

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'map', label: 'Map' },
  { id: 'about', label: 'About' },
];

export default function TopNav({ activeSection, onNavigate }) {
  return (
    <nav className="top-nav sticky top-0 z-40 px-3 py-2.5 flex items-center justify-between gap-2 border-b border-white/5 bg-[#060610]/95 backdrop-blur-md">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="flex items-center gap-1.5 shrink-0"
      >
        <span className="shield-logo text-xl">🛡️</span>
        <span className="font-syne font-bold text-white text-sm hidden xs:inline">CG</span>
      </button>
      <div className="flex gap-1 overflow-x-auto scrollbar-hide flex-1 justify-center">
        {LINKS.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onNavigate(link.id)}
            className={`nav-link shrink-0 px-2.5 py-1 rounded-full text-xs font-medium transition ${
              activeSection === link.id
                ? 'bg-[var(--red)] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>
      <NetworkBadge />
    </nav>
  );
}
