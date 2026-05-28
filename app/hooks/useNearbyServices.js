'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { saveCache, loadCache } from '../utils/cache';
import { getFallbackServices } from '../utils/fallbackServices';

const KEYS = ['hospital', 'police', 'ambulance', 'towing', 'puncture', 'showroom'];

const CATEGORY_API = {
  hospital: 'HOSPITAL',
  police: 'POLICE',
  ambulance: 'AMBULANCE',
  towing: 'TOWING',
  puncture: 'PUNCTURE',
  showroom: 'SHOWROOM',
};

const emptyService = () => ({ data: [], loading: false, error: null });

const initialServices = () =>
  Object.fromEntries(KEYS.map((k) => [k, emptyService()]));

function wrapServices(raw) {
  const out = initialServices();
  for (const k of KEYS) {
    const list = Array.isArray(raw[k]) ? raw[k] : raw[k]?.data || [];
    out[k] = { data: list, loading: false, error: null };
  }
  return out;
}

function countTotal(services) {
  return KEYS.reduce((n, k) => n + (services[k]?.data?.length || 0), 0);
}

function normalizeLocation(location) {
  if (!location) return null;
  const lat = parseFloat(location.lat);
  const lng = parseFloat(location.lng);
  if (isNaN(lat) || isNaN(lng)) return null;
  return { lat, lng };
}

function applyFallback(coords, countryCode, country, stateName) {
  const raw = getFallbackServices({
    countryCode,
    stateName: stateName || country?.state,
    city: country?.city,
    lat: coords.lat,
    lng: coords.lng,
  });
  if (!raw) return null;
  return wrapServices(raw);
}

async function fetchBulk(lat, lng, radius, signal) {
  const res = await fetch('/api/nearby/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, radius }),
    signal,
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.warning || 'Fetch failed');
  return data;
}

async function fetchByCategory(lat, lng, radius, signal) {
  const entries = await Promise.all(
    KEYS.map(async (key) => {
      try {
        const res = await fetch('/api/nearby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat,
            lng,
            category: CATEGORY_API[key],
            radius,
            networkQuality: '4g',
          }),
          signal,
          cache: 'no-store',
        });
        const data = await res.json();
        return [key, data.results || []];
      } catch {
        return [key, []];
      }
    })
  );
  return Object.fromEntries(entries);
}

export function useNearbyServices({
  location,
  countryCode,
  country,
  stateName,
  radius,
  enabled,
  isOnline,
}) {
  const [services, setServices] = useState(initialServices);
  const [usingFallback, setUsingFallback] = useState(false);
  const abortRef = useRef(null);
  const fetchGen = useRef(0);

  const refetch = useCallback(async () => {
    const coords = normalizeLocation(location);
    if (!coords) return;

    const gen = ++fetchGen.current;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setUsingFallback(false);
    setServices(
      Object.fromEntries(KEYS.map((k) => [k, { data: [], loading: true, error: null }]))
    );

    const regionState = stateName || country?.state;
    const searchRadius = radius || 10000;

    console.log('[CrashGuard] Overpass query coordinates:', {
      lat: coords.lat,
      lng: coords.lng,
      radius: searchRadius,
    });

    const tryFallback = () => {
      const fallback = applyFallback(coords, countryCode, country, regionState);
      if (fallback && countTotal(fallback) > 0) {
        setUsingFallback(true);
        setServices(fallback);
        saveCache({
          location: coords,
          countryCode,
          country,
          stateName: regionState,
          radius: searchRadius,
          services: fallback,
          usingFallback: true,
        });
        return true;
      }
      return false;
    };

    if (!isOnline) {
      const cached = loadCache();
      if (cached?.services && countTotal(wrapServices(cached.services)) > 0) {
        setUsingFallback(!!cached.usingFallback);
        setServices(wrapServices(cached.services));
        return;
      }
      if (tryFallback()) return;
      setServices(
        Object.fromEntries(
          KEYS.map((k) => [k, { data: [], loading: false, error: 'Offline — no cached data' }])
        )
      );
      return;
    }

    try {
      let data = await fetchBulk(coords.lat, coords.lng, searchRadius, controller.signal);
      if (controller.signal.aborted || gen !== fetchGen.current) return;

      let wrapped = wrapServices(data.services || {});
      let total = countTotal(wrapped);

      if (total === 0) {
        const byCat = await fetchByCategory(
          coords.lat,
          coords.lng,
          searchRadius,
          controller.signal
        );
        if (controller.signal.aborted || gen !== fetchGen.current) return;
        wrapped = wrapServices(byCat);
        total = countTotal(wrapped);
      }

      if (total === 0) {
        if (tryFallback()) return;
        setServices(
          Object.fromEntries(
            KEYS.map((k) => [
              k,
              {
                data: [],
                loading: false,
                error: 'No nearby services found for this area.',
              },
            ])
          )
        );
        return;
      }

      setServices(wrapped);
      saveCache({
        location: coords,
        countryCode,
        country,
        stateName: regionState,
        radius: searchRadius,
        services: wrapped,
        usingFallback: false,
      });
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (gen !== fetchGen.current) return;

      const cached = loadCache();
      if (cached?.services && countTotal(wrapServices(cached.services)) > 0) {
        setUsingFallback(!!cached.usingFallback);
        setServices(wrapServices(cached.services));
        return;
      }

      try {
        const byCat = await fetchByCategory(
          coords.lat,
          coords.lng,
          searchRadius,
          controller.signal
        );
        if (gen !== fetchGen.current) return;
        const wrapped = wrapServices(byCat);
        if (countTotal(wrapped) > 0) {
          setServices(wrapped);
          saveCache({
            location: coords,
            countryCode,
            country,
            stateName: regionState,
            radius: searchRadius,
            services: wrapped,
            usingFallback: false,
          });
          return;
        }
      } catch {
        /* fall through */
      }

      if (tryFallback()) return;

      setServices(
        Object.fromEntries(
          KEYS.map((k) => [
            k,
            {
              data: [],
              loading: false,
              error: err.message || 'Failed to load services. Please retry.',
            },
          ])
        )
      );
    }
  }, [location, countryCode, country, stateName, radius, isOnline]);

  useEffect(() => {
    const coords = normalizeLocation(location);
    if (!enabled || !coords) return;
    refetch();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [enabled, location?.lat, location?.lng, radius, isOnline, refetch]);

  useEffect(() => {
    if (!isOnline && enabled) {
      const cached = loadCache();
      if (cached?.services && cached.location) {
        const wrapped = wrapServices(cached.services);
        if (countTotal(wrapped) > 0) {
          setUsingFallback(!!cached.usingFallback);
          setServices(wrapped);
        }
      }
    }
  }, [isOnline, enabled]);

  return { services, refetch, usingFallback };
}
