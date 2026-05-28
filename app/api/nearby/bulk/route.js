import { NextResponse } from 'next/server';

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildUnifiedQuery(lat, lng, radius) {
  const r = Math.min(Math.max(radius, 2000), 15000);
  return `
[out:json][timeout:55];
(
  node["amenity"="hospital"](around:${r},${lat},${lng});
  way["amenity"="hospital"](around:${r},${lat},${lng});
  node["amenity"="clinic"](around:${r},${lat},${lng});
  way["amenity"="clinic"](around:${r},${lat},${lng});
  node["amenity"="police"](around:${r},${lat},${lng});
  way["amenity"="police"](around:${r},${lat},${lng});
  node["emergency"="ambulance_station"](around:${r},${lat},${lng});
  way["emergency"="ambulance_station"](around:${r},${lat},${lng});
  node["amenity"="car_repair"](around:${r},${lat},${lng});
  way["amenity"="car_repair"](around:${r},${lat},${lng});
  node["shop"="car_repair"](around:${r},${lat},${lng});
  way["shop"="car_repair"](around:${r},${lat},${lng});
  node["shop"="tyres"](around:${r},${lat},${lng});
  way["shop"="tyres"](around:${r},${lat},${lng});
  node["shop"="car"](around:${r},${lat},${lng});
  way["shop"="car"](around:${r},${lat},${lng});
  node["shop"="car_dealer"](around:${r},${lat},${lng});
  way["shop"="car_dealer"](around:${r},${lat},${lng});
);
out center tags;
`;
}

function parseElement(el, originLat, originLng) {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat == null || lng == null) return null;
  const tags = el.tags || {};
  const name = tags.name || tags['name:en'] || tags['name:hi'] || 'Unnamed place';
  const street = tags['addr:street'] || tags['addr:full'] || tags['addr:place'] || '';
  const city = tags['addr:city'] || '';
  const address = street
    ? [street, city].filter(Boolean).join(', ')
    : 'Address unavailable';
  const dist = haversine(originLat, originLng, lat, lng);
  return {
    place_id: `osm-${el.type}-${el.id}`,
    name,
    nameLower: name.toLowerCase(),
    tags,
    vicinity: address,
    lat,
    lng,
    phone: tags.phone || tags['contact:phone'] || tags['contact:mobile'] || null,
    rating: null,
    open_now: null,
    distance_km: Math.round(dist * 10) / 10,
    travel_time_mins: Math.max(1, Math.round((dist / 30) * 60)),
    is_trauma: /trauma/i.test(name),
    is_24h: /24/i.test(name),
    is_far: dist > 5,
    detected_brand: null,
    source: 'osm',
  };
}

function categorize(item) {
  const tags = item.tags || {};
  const amenity = tags.amenity;
  const shop = tags.shop;
  const emergency = tags.emergency;
  const name = item.nameLower || '';
  const cats = new Set();

  if (emergency === 'ambulance_station' || /ambulance|ems|emergency medical/i.test(name)) {
    cats.add('ambulance');
  }
  if (amenity === 'police') cats.add('police');
  if (amenity === 'hospital' || amenity === 'clinic') {
    if (!cats.has('ambulance')) cats.add('hospital');
  }
  if (shop === 'tyres' || /tyre|tire|puncture|wheel alignment/i.test(name)) {
    cats.add('puncture');
  }
  if (
    shop === 'car_repair' ||
    amenity === 'car_repair' ||
    /towing|tow truck|breakdown|garage|mechanic|repair/i.test(name)
  ) {
    if (!cats.has('puncture')) cats.add('towing');
  }
  if (shop === 'car' || shop === 'car_dealer' || /showroom|dealer|automobile/i.test(name)) {
    cats.add('showroom');
  }

  if (cats.size === 0 && amenity === 'hospital') cats.add('hospital');
  return [...cats];
}

function toCategoryResult(item, category) {
  const { tags, nameLower, ...rest } = item;
  return { ...rest, category };
}

function splitIntoServices(elements, originLat, originLng) {
  const services = {
    hospital: [],
    police: [],
    ambulance: [],
    towing: [],
    puncture: [],
    showroom: [],
  };
  const seen = {
    hospital: new Set(),
    police: new Set(),
    ambulance: new Set(),
    towing: new Set(),
    puncture: new Set(),
    showroom: new Set(),
  };

  for (const el of elements) {
    const item = parseElement(el, originLat, originLng);
    if (!item) continue;
    const cats = categorize(item);
    for (const cat of cats) {
      if (seen[cat].has(item.place_id)) continue;
      seen[cat].add(item.place_id);
      services[cat].push(toCategoryResult(item, cat));
    }
  }

  for (const key of Object.keys(services)) {
    services[key].sort((a, b) => a.distance_km - b.distance_km);
    services[key] = services[key].slice(0, 25);
  }

  if (services.ambulance.length < 2 && services.hospital.length > 0) {
    const extra = services.hospital
      .filter((h) => /ambulance|medical|emergency|ems/i.test(h.name))
      .slice(0, 10);
    for (const e of extra) {
      if (!seen.ambulance.has(e.place_id)) {
        seen.ambulance.add(e.place_id);
        services.ambulance.push({ ...e, category: 'ambulance' });
      }
    }
    services.ambulance.sort((a, b) => a.distance_km - b.distance_km);
  }

  return services;
}

async function runOverpass(query) {
  let lastError = null;
  for (const baseUrl of OVERPASS_URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);
    try {
      const res = await fetch(baseUrl, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        lastError = new Error('Invalid Overpass response');
        continue;
      }
      if (data.remark && !data.elements?.length) {
        lastError = new Error(data.remark);
        continue;
      }
      if (!res.ok) {
        lastError = new Error(`Overpass HTTP ${res.status}`);
        continue;
      }
      return data.elements || [];
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }
  throw lastError || new Error('Overpass unavailable');
}

export async function POST(request) {
  try {
    const body = await request.json();
    const lat = parseFloat(body.lat);
    const lng = parseFloat(body.lng);
    const radius = parseInt(body.radius, 10) || 10000;

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }

    console.log('[CrashGuard] Overpass bulk query at:', { lat, lng, radius });

    let services = {
      hospital: [],
      police: [],
      ambulance: [],
      towing: [],
      puncture: [],
      showroom: [],
    };
    let source = 'osm';
    let warning = null;

    try {
      const elements = await runOverpass(buildUnifiedQuery(lat, lng, radius));
      services = splitIntoServices(elements, lat, lng);
    } catch (err) {
      warning = err.message || 'OpenStreetMap temporarily unavailable';
    }

    const total = Object.values(services).reduce((n, arr) => n + arr.length, 0);

    return NextResponse.json({
      services,
      source,
      total,
      lat,
      lng,
      radius,
      warning: total === 0 ? warning || 'No services found for this area' : warning,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err.message || 'Bulk fetch failed',
        services: {
          hospital: [],
          police: [],
          ambulance: [],
          towing: [],
          puncture: [],
          showroom: [],
        },
        total: 0,
      },
      { status: 500 }
    );
  }
}
