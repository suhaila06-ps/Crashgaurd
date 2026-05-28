import { NextResponse } from 'next/server';

const DENSE = ['IN', 'JP', 'SG', 'CN'];
const SPARSE = ['KE', 'NG', 'NP', 'ZA'];

function getDefaultRadius(countryCode) {
  const code = (countryCode || '').toUpperCase();
  if (DENSE.includes(code)) return 3000;
  if (SPARSE.includes(code)) return 10000;
  return 5000;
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

async function geocodeGoogle(lat, lng, apiKey) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
  const res = await fetchWithTimeout(url, 8000);
  const data = await res.json();
  if (data.status !== 'OK' || !data.results?.length) {
    throw new Error('Geocoding failed');
  }
  const result = data.results[0];
  let countryCode = '';
  let country = '';
  let city = '';
  let state = '';
  for (const comp of result.address_components || []) {
    if (comp.types.includes('country')) {
      countryCode = comp.short_name;
      country = comp.long_name;
    }
    if (comp.types.includes('locality')) city = comp.long_name;
    if (comp.types.includes('administrative_area_level_1')) state = comp.long_name;
    if (!city && comp.types.includes('administrative_area_level_2')) city = comp.long_name;
  }
  return {
    countryCode,
    country,
    city,
    state,
    formattedAddress: result.formatted_address || '',
    defaultRadius: getDefaultRadius(countryCode),
  };
}

async function geocodeIpFallback() {
  const res = await fetchWithTimeout('https://ip-api.com/json', 8000);
  const data = await res.json();
  const countryCode = data.countryCode || '';
  return {
    countryCode,
    country: data.country || '',
    city: data.city || '',
    state: data.regionName || '',
    formattedAddress: [data.city, data.regionName, data.country].filter(Boolean).join(', '),
    defaultRadius: getDefaultRadius(countryCode),
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const lat = parseFloat(body.lat);
    const lng = parseFloat(body.lng);
    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (apiKey) {
      try {
        const geo = await geocodeGoogle(lat, lng, apiKey);
        return NextResponse.json(geo);
      } catch {
        /* fall through to IP */
      }
    }
    const fallback = await geocodeIpFallback();
    return NextResponse.json(fallback);
  } catch (err) {
    try {
      const fallback = await geocodeIpFallback();
      return NextResponse.json(fallback);
    } catch {
      return NextResponse.json(
        {
          countryCode: '',
          country: '',
          city: '',
          state: '',
          formattedAddress: '',
          defaultRadius: 5000,
          error: err.message || 'Geocoding failed',
        },
        { status: 500 }
      );
    }
  }
}
