import { haversine } from './haversine';

/**
 * Fallback nearby services when live APIs return no results.
 * Add new cities under FALLBACK_BY_REGION[countryCode][regionKey]
 */
const HESARAGHATTA_CENTER = { lat: 13.073, lng: 77.501 };

function item(partial, category, index, originLat, originLng) {
  const lat = partial.lat ?? HESARAGHATTA_CENTER.lat + (index % 5) * 0.008;
  const lng = partial.lng ?? HESARAGHATTA_CENTER.lng + (index % 5) * 0.006;
  const dist = haversine(originLat, originLng, lat, lng);
  return {
    place_id: partial.place_id || `fallback-${category}-${index}`,
    name: partial.name,
    vicinity: partial.vicinity || partial.address || 'Address unavailable',
    lat,
    lng,
    phone: partial.phone || null,
    rating: partial.rating ?? null,
    open_now: partial.open_now ?? true,
    distance_km: Math.round(dist * 10) / 10,
    travel_time_mins: Math.max(1, Math.round((dist / 25) * 60)),
    category,
    is_trauma: partial.is_trauma ?? false,
    is_24h: partial.is_24h ?? false,
    is_far: dist > 8,
    detected_brand: partial.detected_brand ?? null,
    source: 'fallback',
  };
}

const BENGALURU_KARNATAKA = {
  hospital: [
    {
      name: 'Sapthagiri Hospital',
      vicinity: 'Hesaraghatta Main Road, Chikkabanavara, Bengaluru',
      phone: '08028387200',
      lat: 13.0762,
      lng: 77.5124,
      rating: 4.1,
      open_now: true,
    },
    {
      name: 'NRR Hospital',
      vicinity: 'Hesaraghatta Road, Nagasandra, Bengaluru',
      phone: '08028388950',
      lat: 13.0688,
      lng: 77.4982,
      rating: 4.0,
      open_now: true,
      is_trauma: true,
    },
    {
      name: 'People Tree Hospital',
      vicinity: 'Yelahanka New Town, near Hesaraghatta Road',
      phone: '08040404040',
      lat: 13.0915,
      lng: 77.5842,
      rating: 4.3,
      open_now: true,
    },
    {
      name: 'Columbia Asia Hospital',
      vicinity: 'Hebbal, Bellary Road, Bengaluru',
      phone: '08041791000',
      lat: 13.0395,
      lng: 77.5981,
      rating: 4.4,
      open_now: true,
    },
  ],
  police: [
    {
      name: 'Chikkabanavara Police Station',
      vicinity: 'Chikkabanavara, Hesaraghatta Road, Bengaluru',
      phone: '08028372222',
      lat: 13.0791,
      lng: 77.5058,
      open_now: true,
    },
    {
      name: 'Madanayakanahalli Police Station',
      vicinity: 'Madanayakanahalli, Hesaraghatta Road, Bengaluru',
      phone: '08028372333',
      lat: 13.0642,
      lng: 77.4896,
      open_now: true,
    },
  ],
  ambulance: [
    {
      name: '108 Emergency Ambulance',
      vicinity: 'State-wide emergency — Hesaraghatta Road coverage',
      phone: '108',
      lat: 13.073,
      lng: 77.501,
      open_now: true,
      is_24h: true,
    },
    {
      name: 'Apollo Ambulance Service',
      vicinity: 'Hebbal, Bengaluru — Hesaraghatta corridor',
      phone: '1066',
      lat: 13.0458,
      lng: 77.5902,
      rating: 4.2,
      open_now: true,
      is_24h: true,
    },
  ],
  puncture: [
    {
      name: 'Sri Vinayaka Tyre Works',
      vicinity: 'Hesaraghatta Main Road, near BMTC depot',
      phone: '09845012345',
      lat: 13.0714,
      lng: 77.5038,
      open_now: true,
    },
    {
      name: 'Hesaraghatta Road Puncture Shop',
      vicinity: 'Hesaraghatta Road, Nagasandra cross',
      phone: '09845167890',
      lat: 13.0669,
      lng: 77.4965,
      open_now: true,
    },
  ],
  towing: [
    {
      name: 'Bangalore Highway Towing',
      vicinity: 'Hesaraghatta Road, Bengaluru North',
      phone: '09845234567',
      lat: 13.0698,
      lng: 77.5072,
      open_now: true,
      is_24h: false,
    },
    {
      name: '24/7 Vehicle Recovery',
      vicinity: 'Tumkur Road junction, Hesaraghatta area',
      phone: '09845345678',
      lat: 13.0756,
      lng: 77.4941,
      open_now: true,
      is_24h: true,
    },
  ],
  showroom: [
    {
      name: 'Honda Showroom',
      vicinity: 'Yelahanka, Bellary Road, Bengaluru',
      phone: '08040901234',
      lat: 13.0882,
      lng: 77.5712,
      detected_brand: 'honda',
      open_now: true,
    },
    {
      name: 'TVS Showroom',
      vicinity: 'Nagasandra, Hesaraghatta Road',
      phone: '08040905678',
      lat: 13.0625,
      lng: 77.4928,
      detected_brand: 'tvs',
      open_now: true,
    },
    {
      name: 'Bajaj Showroom',
      vicinity: 'Hesaraghatta Road, Chikkabanavara',
      phone: '08040909012',
      lat: 13.0778,
      lng: 77.5095,
      detected_brand: 'bajaj',
      open_now: true,
    },
  ],
};

/** countryCode -> regionKey -> category arrays */
const FALLBACK_BY_REGION = {
  IN: {
    karnataka: BENGALURU_KARNATAKA,
    bengaluru: BENGALURU_KARNATAKA,
    'hesaraghatta': BENGALURU_KARNATAKA,
  },
};

function normalizeKey(str) {
  return (str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '');
}

function resolveRegionKey(countryCode, stateName, city) {
  const code = (countryCode || 'IN').toUpperCase();
  const regions = FALLBACK_BY_REGION[code];
  if (!regions) return null;

  const stateKey = normalizeKey(stateName);
  const cityKey = normalizeKey(city);

  if (regions[stateKey]) return stateKey;
  if (regions[cityKey]) return cityKey;
  if (stateKey.includes('karnataka') || cityKey.includes('bengaluru') || cityKey.includes('bangalore')) {
    return 'karnataka';
  }
  return null;
}

/**
 * @returns {{ hospital, police, ambulance, towing, puncture, showroom } | null}
 */
export function getFallbackServices({ countryCode, stateName, city, lat, lng }) {
  const originLat = parseFloat(lat);
  const originLng = parseFloat(lng);
  if (isNaN(originLat) || isNaN(originLng)) return null;

  const regionKey = resolveRegionKey(countryCode, stateName, city);
  if (!regionKey) return null;

  const code = (countryCode || 'IN').toUpperCase();
  const dataset = FALLBACK_BY_REGION[code]?.[regionKey];
  if (!dataset) return null;

  const result = {};
  for (const [category, list] of Object.entries(dataset)) {
    result[category] = list.map((entry, i) => item(entry, category, i, originLat, originLng));
  }
  return result;
}

export function hasFallbackForLocation({ countryCode, stateName, city }) {
  return resolveRegionKey(countryCode, stateName, city) != null;
}
