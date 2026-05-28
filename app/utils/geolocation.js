import { DEFAULT_LOCATION } from './regions';

export function getCurrentPosition(timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      reject(new Error('unsupported'));
      return;
    }

    const timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (isNaN(lat) || isNaN(lng)) {
          reject(new Error('invalid'));
          return;
        }
        resolve({ lat, lng, source: 'gps', accuracy: pos.coords.accuracy });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
    );
  });
}

export async function fetchIpLocation() {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 5000);
  const res = await fetch('https://ip-api.com/json', { signal: controller.signal });
  clearTimeout(t);
  const data = await res.json();
  if (data.lat == null || data.lon == null) throw new Error('ip failed');
  return {
    lat: parseFloat(data.lat),
    lng: parseFloat(data.lon),
    city: data.city || '',
    state: data.regionName || '',
    country: data.country || '',
    countryCode: data.countryCode || 'IN',
    source: 'ip',
  };
}

/** GPS first, then IP; Bangalore default only if both fail. */
export async function resolveLocationWithFallback(onStatus) {
  onStatus?.({ message: 'Allow location access when prompted', permission: true });

  try {
    const gps = await getCurrentPosition(15000);
    onStatus?.({ message: 'GPS location found', permission: false });
    return { ...gps, city: '', state: '', country: '', countryCode: '' };
  } catch {
    /* try IP */
  }

  onStatus?.({ message: 'Using network location...', permission: false });
  try {
    const ip = await fetchIpLocation();
    onStatus?.({ message: 'Location detected via network', permission: false });
    return ip;
  } catch {
    /* fallback */
  }

  onStatus?.({
    message: `Using default: ${DEFAULT_LOCATION.city} (GPS unavailable)`,
    permission: false,
  });
  return {
    lat: DEFAULT_LOCATION.lat,
    lng: DEFAULT_LOCATION.lng,
    city: DEFAULT_LOCATION.city,
    state: DEFAULT_LOCATION.state,
    country: DEFAULT_LOCATION.country,
    countryCode: DEFAULT_LOCATION.countryCode,
    source: 'default',
  };
}
