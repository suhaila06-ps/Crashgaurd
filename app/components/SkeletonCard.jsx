'use client';

export default function SkeletonCard() {
  return (
    <div className="service-card skeleton rounded-xl p-4 mb-3 bg-[var(--card)] border-l-4 border-gray-700">
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-lg bg-[var(--surface)] shimmer-block" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 rounded bg-[var(--surface)] shimmer-block" />
          <div className="h-3 w-1/2 rounded bg-[var(--surface)] shimmer-block" />
        </div>
        <div className="h-6 w-14 rounded-full bg-[var(--surface)] shimmer-block" />
      </div>
      <div className="h-3 w-full mt-3 rounded bg-[var(--surface)] shimmer-block" />
      <div className="flex gap-2 mt-4">
        <div className="h-9 flex-1 rounded-lg bg-[var(--surface)] shimmer-block" />
        <div className="h-9 flex-1 rounded-lg bg-[var(--surface)] shimmer-block" />
      </div>
    </div>
  );
}
