'use client';

export default function SOSButton({ onClick, disabled }) {
  return (
    <div className="sos-container flex flex-col items-center justify-center py-8 relative">
      <div className="sos-pulse-ring sos-pulse-ring-1" />
      <div className="sos-pulse-ring sos-pulse-ring-2" />
      <div className="sos-pulse-ring sos-pulse-ring-3" />
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="sos-button relative z-10 w-[190px] h-[190px] rounded-full flex flex-col items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
        aria-label="SOS - Find help now"
      >
        <span className="sos-shine" aria-hidden />
        <span className="font-syne font-bold text-white tracking-tight relative z-10 sos-text">
          SOS
        </span>
      </button>
      <p className="text-center text-sm text-gray-300 mt-5 px-8 max-w-xs">
        Tap for immediate emergency assistance
      </p>
    </div>
  );
}
