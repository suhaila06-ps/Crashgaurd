'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import TopNav from './components/TopNav';
import BottomTabBar from './components/BottomTabBar';
import NetworkStatus from './components/NetworkStatus';
import LocationSelector from './components/LocationSelector';
import EmergencyNumbers from './components/EmergencyNumbers';
import SOSButton from './components/SOSButton';
import RadarScanner from './components/RadarScanner';
import CategoryFilter from './components/CategoryFilter';
import ServiceCard from './components/ServiceCard';
import SkeletonCard from './components/SkeletonCard';
import MapSection from './components/MapSection';
import CountUp from './components/CountUp';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useNearbyServices } from './hooks/useNearbyServices';
import { useResolveLocation } from './hooks/useResolveLocation';
import { loadCache, saveCache, getCacheAge, isCacheStale } from './utils/cache';
import { getEmergencyNumbers } from './utils/emergencyNumbers';
import {
  DEFAULT_LOCATION,
  getLocationForState,
  getStatesForCountry,
  getCountryByCode,
} from './utils/regions';
import { getCurrentPosition, resolveLocationWithFallback } from './utils/geolocation';

const CATEGORY_ORDER = [
  { key: 'hospital', label: 'Hospitals', icon: '🏥' },
  { key: 'ambulance', label: 'Ambulance', icon: '🚑' },
  { key: 'police', label: 'Police', icon: '👮' },
  { key: 'towing', label: 'Towing', icon: '🔧' },
  { key: 'puncture', label: 'Puncture', icon: '🛞' },
  { key: 'showroom', label: 'Showrooms', icon: '🚗' },
];

export default function Home() {
  const [phase, setPhase] = useState('idle');
  const [location, setLocation] = useState(null);
  const [country, setCountry] = useState({
    flag: '🇮🇳',
    country: 'India',
    city: 'Detecting location…',
    state: '',
  });
  const [countryCode, setCountryCode] = useState('IN');
  const [stateName, setStateName] = useState('Karnataka');
  const [emergNums, setEmergNums] = useState(() => getEmergencyNumbers('IN'));
  const [selectedCat, setSelectedCat] = useState('all');
  const [fromCache, setFromCache] = useState(false);
  const [cache, setCache] = useState(null);
  const [cacheAge, setCacheAgeState] = useState('');
  const [sosTapped, setSosTapped] = useState(false);
  const [radius] = useState(10000);
  const [activeSection, setActiveSection] = useState('home');
  const [radarStatus, setRadarStatus] = useState('Scanning for your location...');
  const [permissionHint, setPermissionHint] = useState(false);
  const [servicesEnabled, setServicesEnabled] = useState(false);
  const [locationSource, setLocationSource] = useState('pending');
  const [gpsRefreshing, setGpsRefreshing] = useState(false);
  const sectionRefs = useRef({});

  const { isOnline, quality } = useNetworkStatus();
  const { resolveLocation } = useResolveLocation();

  const fetchEnabled = servicesEnabled && !!location;

  const { services, refetch, usingFallback } = useNearbyServices({
    location,
    countryCode,
    country,
    stateName,
    radius,
    enabled: fetchEnabled,
    isOnline,
  });

  const navigateTo = useCallback((id) => {
    setActiveSection(id);
    const el = sectionRefs.current[id] || document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const applyLocation = useCallback((loc, code, state) => {
    setLocation({
      lat: parseFloat(loc.lat),
      lng: parseFloat(loc.lng),
    });
    setCountryCode(code);
    setStateName(state);
    setEmergNums(getEmergencyNumbers(code));
    setCountry({
      flag: getEmergencyNumbers(code).flag,
      country: loc.country || getCountryByCode(code).name,
      city: loc.city,
      state: loc.state,
    });
    setServicesEnabled(true);
    setFromCache(false);
  }, []);

  const applyCoordsFromLatLng = useCallback(async (lat, lng, source, ipMeta = null) => {
    const plat = parseFloat(lat);
    const plng = parseFloat(lng);
    if (isNaN(plat) || isNaN(plng)) return;

    setLocation({ lat: plat, lng: plng });
    setLocationSource(source);
    setFromCache(false);
    setServicesEnabled(true);

    let code = ipMeta?.countryCode || 'IN';
    let city = ipMeta?.city || '';
    let state = ipMeta?.state || '';
    let countryName = ipMeta?.country || getCountryByCode(code).name;

    if (source === 'default') {
      city = DEFAULT_LOCATION.city;
      state = DEFAULT_LOCATION.state;
      countryName = DEFAULT_LOCATION.country;
      code = DEFAULT_LOCATION.countryCode;
    } else if (source === 'gps' || (source === 'ip' && !city)) {
      try {
        const res = await fetch('/api/geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: plat, lng: plng }),
        });
        const geo = await res.json();
        code = geo.countryCode || code;
        city = geo.city || city;
        state = geo.state || state;
        countryName = geo.country || countryName;
      } catch {
        /* keep IP or empty */
      }
    }

    const states = getStatesForCountry(code);
    const matchedState = states.find((s) => s === state) || states[0] || state;

    setCountryCode(code);
    setStateName(matchedState);
    setEmergNums(getEmergencyNumbers(code));
    setCountry({
      flag: getEmergencyNumbers(code).flag,
      country: countryName,
      city,
      state: matchedState,
    });
    setPhase('done');
  }, []);

  useEffect(() => {
    const cached = loadCache();
    if (cached) setCache(cached);
    if (!isOnline && cached?.services) {
      setFromCache(true);
      setCacheAgeState(getCacheAge(cached));
      if (cached.location) setLocation(cached.location);
      if (cached.countryCode) {
        setCountryCode(cached.countryCode);
        setEmergNums(getEmergencyNumbers(cached.countryCode));
      }
      if (cached.country) setCountry(cached.country);
      setServicesEnabled(true);
      setLocationSource('cache');
      setPhase('done');
    }
  }, [isOnline]);

  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;

    (async () => {
      setPermissionHint(true);
      setRadarStatus('Getting your GPS location...');
      try {
        const gps = await getCurrentPosition(15000);
        if (cancelled) return;
        await applyCoordsFromLatLng(gps.lat, gps.lng, 'gps');
        setRadarStatus('Location updated from GPS');
      } catch {
        try {
          const resolved = await resolveLocationWithFallback((s) => {
            if (s.message) setRadarStatus(s.message);
          });
          if (cancelled) return;
          if (resolved.source === 'ip') {
            await applyCoordsFromLatLng(resolved.lat, resolved.lng, 'ip', resolved);
          } else if (resolved.source === 'default') {
            await applyCoordsFromLatLng(
              resolved.lat,
              resolved.lng,
              'default',
              resolved
            );
          }
        } catch {
          if (!cancelled) {
            await applyCoordsFromLatLng(
              DEFAULT_LOCATION.lat,
              DEFAULT_LOCATION.lng,
              'default'
            );
          }
        }
      } finally {
        if (!cancelled) {
          setPermissionHint(false);
          setPhase('done');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOnline, applyCoordsFromLatLng]);

  useEffect(() => {
    if (phase !== 'done' || fromCache) return;
    const allLoaded = CATEGORY_ORDER.every((c) => !services[c.key]?.loading);
    if (!allLoaded || !location) return;
    saveCache({ location, countryCode, country, radius, services });
    setCache(loadCache());
    setCacheAgeState(getCacheAge(loadCache()));
  }, [phase, services, location, countryCode, country, radius, fromCache]);

  const finishLocating = useCallback(async () => {
    setPhase('locating');
    setRadarStatus('Scanning for your location...');
    setPermissionHint(true);

    try {
      const resolved = await resolveLocation((s) => {
        if (s.permission) setPermissionHint(true);
        if (s.message) setRadarStatus(s.message);
      });
      setPermissionHint(false);
      if (resolved.source === 'ip') {
        await applyCoordsFromLatLng(resolved.lat, resolved.lng, 'ip', resolved);
      } else if (resolved.source === 'default') {
        await applyCoordsFromLatLng(resolved.lat, resolved.lng, 'default', resolved);
      } else {
        await applyCoordsFromLatLng(resolved.lat, resolved.lng, 'gps');
      }
    } catch {
      await applyCoordsFromLatLng(
        DEFAULT_LOCATION.lat,
        DEFAULT_LOCATION.lng,
        'default'
      );
      setPermissionHint(false);
    }
    setPhase('done');
  }, [resolveLocation, applyCoordsFromLatLng]);

  const handleUseMyLocation = useCallback(async () => {
    setGpsRefreshing(true);
    setPermissionHint(true);
    setRadarStatus('Reading GPS...');
    setFromCache(false);
    try {
      const gps = await getCurrentPosition(15000);
      await applyCoordsFromLatLng(gps.lat, gps.lng, 'gps');
      setRadarStatus('Location updated from GPS');
    } catch {
      setRadarStatus('Could not get GPS — check browser location permission');
    } finally {
      setGpsRefreshing(false);
      setPermissionHint(false);
    }
  }, [applyCoordsFromLatLng]);

  const handleSOS = () => {
    setSosTapped(true);
    finishLocating();
  };

  const handleCountryChange = (code) => {
    const states = getStatesForCountry(code);
    const first = states[0];
    const loc = getLocationForState(code, first);
    setLocationSource('manual');
    applyLocation(loc, code, first);
    setPhase('done');
    navigateTo('services');
  };

  const handleStateChange = (state) => {
    const loc = getLocationForState(countryCode, state);
    setLocationSource('manual');
    applyLocation(loc, countryCode, state);
    setPhase('done');
    navigateTo('services');
  };

  const displayServices = useMemo(() => {
    if (fromCache && cache?.services) return cache.services;
    return services;
  }, [fromCache, cache, services]);

  const servicesCount = useMemo(() => {
    return CATEGORY_ORDER.reduce((n, c) => n + (displayServices[c.key]?.data?.length || 0), 0);
  }, [displayServices]);

  const anyLoading = useMemo(() => {
    return CATEGORY_ORDER.some((c) => displayServices[c.key]?.loading);
  }, [displayServices]);

  const locationLabel = country.city
    ? `📍 ${country.city}${country.state ? `, ${country.state}` : ''}`
    : null;

  const coordinates =
    location?.lat != null && location?.lng != null
      ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${locationSource})`
      : 'Detecting…';

  const renderCategorySection = (key, label, icon, limit) => {
    const cat = displayServices[key];
    if (!cat) return null;
    const items = limit ? (cat.data || []).slice(0, limit) : cat.data || [];
    const showSkeletons = cat.loading || (anyLoading && items.length === 0 && servicesEnabled);

    return (
      <section key={key} className="mb-6 service-category-section">
        <h3 className="font-syne font-bold text-white mb-3 flex items-center gap-2 px-1">
          <span>{icon}</span> {label}
        </h3>
        {showSkeletons && (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        )}
        {!showSkeletons && cat.error && (
          <p className="text-sm text-red-400 py-2">{cat.error}</p>
        )}
        {!showSkeletons && !cat.error && items.length === 0 && (
          <p className="text-sm text-gray-500 py-2">No {label.toLowerCase()} found nearby.</p>
        )}
        {!showSkeletons &&
          items.map((svc, i) => (
            <ServiceCard key={svc.place_id || i} service={{ ...svc, category: key }} index={i} />
          ))}
      </section>
    );
  };

  const renderResults = () => {
    if (!servicesEnabled) {
      return (
        <p className="text-center text-gray-500 text-sm py-8 px-4">
          Tap SOS or select a location to load nearby services.
        </p>
      );
    }
    if (selectedCat === 'all') {
      return CATEGORY_ORDER.map((c) => renderCategorySection(c.key, c.label, c.icon, null));
    }
    const c = CATEGORY_ORDER.find((x) => x.key === selectedCat);
    if (!c) return null;
    return renderCategorySection(c.key, c.label, c.icon, null);
  };

  const cityName = country.city && country.city !== 'Detecting location…'
    ? country.city
    : 'your area';

  return (
    <div className="app-shell min-h-screen pb-24">
      <TopNav activeSection={activeSection} onNavigate={navigateTo} />
      <NetworkStatus />

      {/* HERO */}
      <section
        id="home"
        ref={(el) => { sectionRefs.current.home = el; }}
        className="scroll-mt-28 animate-logo-in"
      >
        <header className="hero-header text-center pt-4 pb-2 px-4">
          <div className="flex justify-center mb-2">
            <span className="shield-logo hero-shield text-5xl">🛡️</span>
          </div>
          <h1 className="font-syne font-bold text-3xl text-white tracking-tight">CrashGuard</h1>
          <p className="tagline-mint text-sm font-semibold mt-1 tracking-wide">
            Nearest Help. Right Now.
          </p>
        </header>

        <LocationSelector
          countryCode={countryCode}
          stateName={stateName}
          onCountryChange={handleCountryChange}
          onStateChange={handleStateChange}
        />

        <div className="px-4 mb-3">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={gpsRefreshing}
            className="w-full py-2.5 rounded-xl bg-[var(--card)] border border-[var(--mint)]/40 text-[var(--mint)] text-sm font-semibold disabled:opacity-50"
          >
            {gpsRefreshing ? 'Getting location…' : '📍 Use My Current Location'}
          </button>
        </div>

        <EmergencyNumbers countryCode={countryCode} detected={emergNums} />

        {phase === 'idle' && !sosTapped && (
          <>
            <SOSButton onClick={handleSOS} disabled={false} />
            {cache && isOnline && (
              <div className="text-center px-4 mb-2">
                <button
                  type="button"
                  onClick={() => {
                    const c = loadCache();
                    if (!c) return;
                    setCache(c);
                    setFromCache(true);
                    setCacheAgeState(getCacheAge(c));
                    if (c.location) setLocation(c.location);
                    setServicesEnabled(true);
                    setPhase('done');
                    navigateTo('services');
                  }}
                  className="text-sm text-[var(--mint)] underline"
                >
                  Load cached results{isCacheStale(cache) ? ' (stale)' : ''}
                </button>
              </div>
            )}
          </>
        )}

        {phase === 'locating' && (
          <>
            {permissionHint && (
              <p className="text-center text-amber-300 text-sm px-6 mb-2 animate-fade-in">
                📍 Allow location access in your browser for accurate results
              </p>
            )}
            <RadarScanner
              status={radarStatus}
              locationLabel={phase === 'done' ? locationLabel : null}
              coordinates={phase === 'done' ? coordinates : null}
            />
          </>
        )}
      </section>

      {/* SERVICES */}
      <section
        id="services"
        ref={(el) => { sectionRefs.current.services = el; }}
        className="scroll-mt-24 px-4 pt-6"
      >
        <h2 className="font-syne font-bold text-xl text-white mb-2">📋 Nearby Services</h2>

        {servicesEnabled && (
          <p className="text-sm text-gray-300 mb-3 services-count-line">
            <CountUp value={servicesCount} /> services found near{' '}
            <span className="text-[var(--mint)] font-semibold">{cityName}</span>
            {fromCache && cacheAge && (
              <span className="text-amber-400 text-xs ml-1">· cached {cacheAge}</span>
            )}
            {usingFallback && (
              <span className="text-gray-500 text-xs block mt-1">
                Showing representative nearby listings for this area
              </span>
            )}
          </p>
        )}

        {servicesEnabled && (
          <CategoryFilter
            services={displayServices}
            selectedCategory={selectedCat}
            onSelect={setSelectedCat}
            loading={anyLoading}
          />
        )}

        <div className="mt-2">{renderResults()}</div>

        {servicesEnabled && !isOnline && (
          <button
            type="button"
            onClick={() => refetch()}
            className="w-full mt-4 py-3 rounded-xl bg-[var(--surface)] text-white text-sm font-medium border border-white/10"
          >
            Retry when online
          </button>
        )}
      </section>

      {/* MAP */}
      <div ref={(el) => { sectionRefs.current.map = el; }}>
        <MapSection lat={location?.lat} lng={location?.lng} city={country.city} />
      </div>

      {/* ABOUT */}
      <section
        id="about"
        ref={(el) => { sectionRefs.current.about = el; }}
        className="scroll-mt-24 px-4 py-8 pb-12"
      >
        <h2 className="font-syne font-bold text-xl text-white mb-3">About CrashGuard</h2>
        <div className="bg-[var(--card)] rounded-xl p-5 border border-white/5 space-y-3 text-sm text-gray-300 leading-relaxed">
          <p>
            <strong className="text-white">CrashGuard</strong> is a road accident emergency
            response platform that instantly surfaces local emergency numbers, hospitals, police,
            ambulance, towing, tyre repair, and showrooms near you.
          </p>
          <p>
            Works offline with cached results. Uses OpenStreetMap for free, accurate nearby
            service discovery. Built for mobile-first emergency use.
          </p>
          <p className="text-[var(--mint)] font-medium">
            In an emergency, call local emergency services first. Then use SOS to find help
            nearby.
          </p>
        </div>
      </section>

      <BottomTabBar active={activeSection} onSelect={navigateTo} />
    </div>
  );
}
