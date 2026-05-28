import { NextResponse } from 'next/server';

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function fetchWithTimeout(url, ms = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

const BRANDS = [
  { key: 'maruti', match: /maruti/i },
  { key: 'honda', match: /honda/i },
  { key: 'hyundai', match: /hyundai/i },
  { key: 'toyota', match: /toyota/i },
  { key: 'ford', match: /ford/i },
  { key: 'bmw', match: /bmw/i },
  { key: 'tata', match: /tata/i },
];

function detectBrand(name) {
  for (const b of BRANDS) {
    if (b.match.test(name)) return b.key;
  }
  return null;
}

function getNetworkLimits(networkQuality) {
  const q = networkQuality || '4g';
  if (q === 'slow-2g') return { limit: 0, radiusMult: 0, skip: true };
  if (q === '2g') return { limit: 3, radiusMult: 0.6, skip: false };
  if (q === '3g') return { limit: 5, radiusMult: 1, skip: false };
  return { limit: 10, radiusMult: 1, skip: false };
}

function travelTimeMins(distanceKm) {
  return Math.max(1, Math.round((distanceKm / 30) * 60));
}

function buildResult(place, originLat, originLng, category, extras = {}) {
  const plat = place.geometry?.location?.lat ?? place.lat;
  const plng = place.geometry?.location?.lng ?? place.lng;
  const dist = haversine(originLat, originLng, plat, plng);
  const name = place.name || '';
  return {
    place_id: place.place_id || place.id || `${plat}-${plng}`,
    name,
    vicinity: place.vicinity || place.address || '',
    lat: plat,
    lng: plng,
    phone: place.phone || null,
    rating: place.rating ?? null,
    open_now: place.open_now ?? null,
    distance_km: Math.round(dist * 10) / 10,
    travel_time_mins: travelTimeMins(dist),
    category,
    is_trauma: extras.is_trauma ?? /trauma/i.test(name),
    is_24h: extras.is_24h ?? /24/i.test(name),
    is_far: extras.is_far ?? dist > 5,
    detected_brand: extras.detected_brand ?? detectBrand(name),
    source: extras.source || 'google',
  };
}

async function fetchPlaceDetails(placeId, apiKey) {
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_phone_number,opening_hours,rating&key=${apiKey}`;
  try {
    const res = await fetchWithTimeout(url);
    const data = await res.json();
    if (data.status !== 'OK' || !data.result) return {};
    const r = data.result;
    return {
      phone: r.formatted_phone_number || null,
      rating: r.rating ?? null,
      open_now: r.opening_hours?.open_now ?? null,
    };
  } catch {
    return {};
  }
}

async function googleNearbySearch(lat, lng, radius, type, keyword, apiKey) {
  const params = new URLSearchParams({
    location: `${lat},${lng}`,
    radius: String(Math.min(radius, 50000)),
    key: apiKey,
  });
  if (type) params.set('type', type);
  if (keyword) params.set('keyword', keyword);
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params}`;
  const res = await fetchWithTimeout(url);
  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') return [];
  return data.results || [];
}

async function enrichPlaces(places, originLat, originLng, category, apiKey, source) {
  const enriched = [];
  for (const p of places) {
    const details = p.place_id && apiKey ? await fetchPlaceDetails(p.place_id, apiKey) : {};
    const merged = {
      ...p,
      phone: details.phone || null,
      rating: details.rating ?? p.rating ?? null,
      open_now: details.open_now ?? null,
    };
    enriched.push(buildResult(merged, originLat, originLng, category, { source }));
  }
  return enriched;
}

function dedupeByPlaceId(results) {
  const seen = new Set();
  return results.filter((r) => {
    const key = r.place_id || `${r.lat}-${r.lng}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function osmFallback(lat, lng, radiusM, filterTag, filterValue, category, originLat, originLng) {
  const radiusDeg = radiusM / 111320;
  const south = lat - radiusDeg;
  const north = lat + radiusDeg;
  const west = lng - radiusDeg;
  const east = lng + radiusDeg;
  const query = `
    [out:json][timeout:25];
    (
      node["${filterTag}"="${filterValue}"](${south},${west},${north},${east});
      way["${filterTag}"="${filterValue}"](${south},${west},${north},${east});
    );
    out center 20;
  `;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const postRes = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await postRes.json();
    const elements = data.elements || [];
    return elements.slice(0, 15).map((el) => {
      const plat = el.lat ?? el.center?.lat;
      const plng = el.lon ?? el.center?.lon;
      return buildResult(
        {
          place_id: `osm-${el.id}`,
          name: el.tags?.name || category,
          vicinity: [el.tags?.['addr:street'], el.tags?.['addr:city']].filter(Boolean).join(', '),
          geometry: { location: { lat: plat, lng: plng } },
          lat: plat,
          lng: plng,
        },
        originLat,
        originLng,
        category,
        { source: 'osm' }
      );
    });
  } catch {
    return [];
  }
}

async function searchHospital(lat, lng, radius, apiKey, originLat, originLng) {
  let r = radius;
  let results = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const places = await googleNearbySearch(
      lat,
      lng,
      r,
      'hospital',
      'trauma centre emergency',
      apiKey
    );
    results = await enrichPlaces(places, originLat, originLng, 'hospital', apiKey, 'google');
    if (results.length >= 3) break;
    r = r * 2;
  }
  if (results.length < 3) {
    const osm = await osmFallback(lat, lng, r, 'amenity', 'hospital', 'hospital', originLat, originLng);
    results = dedupeByPlaceId([...results, ...osm]);
  }
  results.sort((a, b) => {
    if (a.is_trauma !== b.is_trauma) return a.is_trauma ? -1 : 1;
    return a.distance_km - b.distance_km;
  });
  return results;
}

async function searchPolice(lat, lng, radius, apiKey, originLat, originLng) {
  let places = await googleNearbySearch(lat, lng, radius, 'police', 'police station', apiKey);
  let results = await enrichPlaces(places, originLat, originLng, 'police', apiKey, 'google');
  if (results.length < 2) {
    const osm = await osmFallback(lat, lng, radius, 'amenity', 'police', 'police', originLat, originLng);
    results = dedupeByPlaceId([...results, ...osm]);
  }
  results.sort((a, b) => a.distance_km - b.distance_km);
  return results;
}

async function parallelGoogleSearches(lat, lng, radius, searches, apiKey) {
  const all = await Promise.all(
    searches.map((s) => googleNearbySearch(lat, lng, radius, s.type, s.keyword, apiKey))
  );
  const merged = all.flat();
  const seen = new Set();
  return merged.filter((p) => {
    if (seen.has(p.place_id)) return false;
    seen.add(p.place_id);
    return true;
  });
}

async function searchAmbulance(lat, lng, radius, apiKey, originLat, originLng) {
  const searches = [
    { type: null, keyword: 'ambulance service emergency medical' },
    { type: null, keyword: 'private ambulance' },
    { type: null, keyword: 'hospital ambulance' },
  ];
  let places = await parallelGoogleSearches(lat, lng, radius, searches, apiKey);
  let results = await enrichPlaces(places, originLat, originLng, 'ambulance', apiKey, 'google');
  if (results.length < 2) {
    const osm = await osmFallback(
      lat,
      lng,
      radius,
      'emergency',
      'ambulance_station',
      'ambulance',
      originLat,
      originLng
    );
    results = dedupeByPlaceId([...results, ...osm]);
  }
  results.sort((a, b) => a.distance_km - b.distance_km);
  return results;
}

async function searchTowing(lat, lng, radius, apiKey, originLat, originLng) {
  const searches = [
    { type: null, keyword: 'vehicle towing service' },
    { type: null, keyword: 'car recovery breakdown rescue' },
    { type: null, keyword: 'road assistance vehicle rescue' },
  ];
  let r = radius;
  let results = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const places = await parallelGoogleSearches(lat, lng, r, searches, apiKey);
    const enriched = await enrichPlaces(places, originLat, originLng, 'towing', apiKey, 'google');
    results = enriched
      .filter((x) => x.phone)
      .map((x) => ({
        ...x,
        is_24h: /24/i.test(x.name),
        is_far: x.distance_km > 5,
      }));
    if (results.length > 0) break;
    r = 15000;
  }
  results.sort((a, b) => a.distance_km - b.distance_km);
  return results;
}

async function searchPuncture(lat, lng, radius, apiKey, originLat, originLng) {
  const searches = [
    { type: 'car_repair', keyword: 'tyre puncture repair' },
    { type: null, keyword: 'tyre shop wheel alignment' },
  ];
  const places = await parallelGoogleSearches(lat, lng, radius, searches, apiKey);
  let results = await enrichPlaces(places, originLat, originLng, 'puncture', apiKey, 'google');
  results.sort((a, b) => {
    const aOpen = a.open_now === true ? 0 : 1;
    const bOpen = b.open_now === true ? 0 : 1;
    if (aOpen !== bOpen) return aOpen - bOpen;
    return a.distance_km - b.distance_km;
  });
  return results;
}

async function searchShowroom(lat, lng, radius, apiKey, originLat, originLng) {
  const places = await googleNearbySearch(
    lat,
    lng,
    radius,
    'car_dealer',
    'automobile showroom service centre',
    apiKey
  );
  let results = await enrichPlaces(places, originLat, originLng, 'showroom', apiKey, 'google');
  results = results
    .filter((x) => x.distance_km <= 10)
    .map((x) => ({
      ...x,
      detected_brand: detectBrand(x.name),
    }));
  results.sort((a, b) => a.distance_km - b.distance_km);
  return results;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const lat = parseFloat(body.lat);
    const lng = parseFloat(body.lng);
    const category = (body.category || '').toUpperCase();
    let radius = parseInt(body.radius, 10) || 5000;
    const networkQuality = body.networkQuality || '4g';

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }

    const limits = getNetworkLimits(networkQuality);
    if (limits.skip) {
      return NextResponse.json({ results: [], source: 'skipped', count: 0 });
    }

    radius = Math.round(radius * limits.radiusMult);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    let results = [];
    let source = 'google';

    const catMap = {
      HOSPITAL: () => searchHospital(lat, lng, radius, apiKey, lat, lng),
      POLICE: () => searchPolice(lat, lng, radius, apiKey, lat, lng),
      AMBULANCE: () => searchAmbulance(lat, lng, radius, apiKey, lat, lng),
      TOWING: () => searchTowing(lat, lng, radius, apiKey, lat, lng),
      PUNCTURE: () => searchPuncture(lat, lng, radius, apiKey, lat, lng),
      SHOWROOM: () => searchShowroom(lat, lng, radius, apiKey, lat, lng),
    };

    const handler = catMap[category];
    if (!handler) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 });
    }

    if (!apiKey) {
      const osmMap = {
        HOSPITAL: ['amenity', 'hospital', 'hospital'],
        POLICE: ['amenity', 'police', 'police'],
        AMBULANCE: ['emergency', 'ambulance_station', 'ambulance'],
        TOWING: ['shop', 'car_repair', 'towing'],
        PUNCTURE: ['shop', 'tyres', 'puncture'],
        SHOWROOM: ['shop', 'car', 'showroom'],
      };
      const [tag, val, cat] = osmMap[category] || ['amenity', 'hospital', 'hospital'];
      results = await osmFallback(lat, lng, radius, tag, val, cat, lat, lng);
      source = 'osm';
    } else {
      try {
        results = await handler();
      } catch {
        source = 'osm';
        const osmMap = {
          HOSPITAL: ['amenity', 'hospital', 'hospital'],
          POLICE: ['amenity', 'police', 'police'],
          AMBULANCE: ['emergency', 'ambulance_station', 'ambulance'],
        };
        const cfg = osmMap[category];
        if (cfg) {
          results = await osmFallback(lat, lng, radius, cfg[0], cfg[1], cfg[2], lat, lng);
        }
      }
    }

    if (results.some((r) => r.source === 'osm')) {
      source = results.every((r) => r.source === 'osm') ? 'osm' : 'mixed';
    }

    results = results.slice(0, limits.limit);

    return NextResponse.json({
      results,
      source,
      count: results.length,
    });
  } catch (err) {
    return NextResponse.json(
      { results: [], source: 'error', count: 0, error: err.message || 'Search failed' },
      { status: 500 }
    );
  }
}
