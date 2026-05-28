const CACHE_KEY = 'cg_cache_v2';
const STALE_MS = 24 * 60 * 60 * 1000;

export function saveCache(data) {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      ...data,
      savedAt: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* quota exceeded */
  }
}

export function loadCache() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function isCacheStale(cache) {
  if (!cache || !cache.savedAt) return true;
  return Date.now() - cache.savedAt > STALE_MS;
}

export function getCacheAge(cache) {
  if (!cache || !cache.savedAt) return 'unknown';
  const diff = Date.now() - cache.savedAt;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) {
    const mins = Math.floor(diff / 60000);
    return `${mins} min ago`;
  }
  if (diff < 86400000) {
    const hrs = Math.floor(diff / 3600000);
    return `${hrs} hr ago`;
  }
  const days = Math.floor(diff / 86400000);
  return `${days} days ago`;
}

export function clearCache() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}
