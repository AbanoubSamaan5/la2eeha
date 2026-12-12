import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { List, Map as MapIcon, MapPin, Sparkles, Megaphone, X, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useAdTargeting } from '../hooks/useAdTargeting';
import SearchFilterBar from '../components/home/SearchFilterBar';
import PlacesList from '../components/home/PlacesList';
import MapSection from '../components/home/MapSection';
import {
  calcDistanceMeters,
  formatDistance,
  getBoundingBox,
  normalizePlaceDistance,
} from '../components/home/geoUtils';
import {
  findClosestRoutePoint,
  calcRemainingDistanceM,
} from '../components/home/navUtils';

export default function Home() {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const { recordSearch, recordCategory, rankPlaceAds, rankPlatformAds } = useAdTargeting();

  const [coords, setCoords] = useState({ lat: 30.0444, lng: 31.2357 });
  const [locLabel, setLocLabel] = useState('القاهرة');
  const [locLoading, setLocLoading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [radiusM, setRadiusM] = useState(1000);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      if (searchQuery.trim().length >= 2) {
        recordSearch(searchQuery);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, recordSearch]);

  useEffect(() => {
    if (selectedCategory) {
      recordCategory(selectedCategory, 1);
    }
  }, [selectedCategory, recordCategory]);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [mobileView, setMobileView] = useState('list');

  const [places, setPlaces] = useState([]);
  const [favorites, setFavorites] = useState(new Set());
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [routeCoords, setRouteCoords] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeMode, setRouteMode] = useState('foot');
  const [routeLoading, setRouteLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [userHeading, setUserHeading] = useState(null);
  const [navStatus, setNavStatus] = useState('idle');
  const [promotedAds, setPromotedAds] = useState([]);
  const [platformAds, setPlatformAds] = useState([]);
  const [dismissedBannerIds, setDismissedBannerIds] = useState(new Set());
  const watchIdRef = useRef(null);
  const lastNavFetchRef = useRef(0);
  const routeCoordsRef = useRef([]);
  const wakeLockRef = useRef(null);
  const orientationHandlerRef = useRef(null);

  useEffect(() => {
    routeCoordsRef.current = routeCoords;
  }, [routeCoords]);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocLabel('القاهرة (غير مدعوم)');
      return;
    }

    setLocLoading(true);
    const onSuccess = (pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setLocLabel('موقعي الحالي');
      setLocLoading(false);
    };
    const onError = (err) => {
      if (err?.code === 1) setLocLabel('الإذن مرفوض — القاهرة');
      else if (err?.code === 2) setLocLabel('الموقع غير متاح — القاهرة');
      else setLocLabel('القاهرة (افتراضي)');
      setLocLoading(false);
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err?.code === 3) {
          navigator.geolocation.getCurrentPosition(onSuccess, onError, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 60000,
          });
        } else {
          onError(err);
        }
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name_ar, name_en')
      .order('name_ar')
      .then(({ data }) => {
        if (data) setCategories(data);
      });
  }, []);

  useEffect(() => {
    if (!user) {
      setFavorites(new Set());
      return;
    }
    supabase
      .from('favorites')
      .select('place_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data) setFavorites(new Set(data.map((item) => item.place_id)));
      });
  }, [user]);

  const fetchPlaces = useCallback(async () => {
    setLoadingPlaces(true);
    setErrorMsg('');

    try {
      const box = getBoundingBox(coords.lat, coords.lng, Number(radiusM));
      const pageSize = 1000;
      const maxPages = 4;
      const collected = [];

      for (let page = 0; page < maxPages; page += 1) {
        const from = page * pageSize;
        const to = from + pageSize - 1;

        let query = supabase
          .from('places')
          .select('*')
          .eq('status', 'approved')
          .gte('latitude', box.minLat)
          .lte('latitude', box.maxLat)
          .gte('longitude', box.minLng)
          .lte('longitude', box.maxLng)
          .range(from, to);

        if (selectedCategory) {
          query = query.eq('category_id', selectedCategory);
        }

        const { data: batch, error: batchError } = await query;
        if (batchError) throw batchError;

        if (Array.isArray(batch) && batch.length > 0) {
          collected.push(...batch);
        }
        if (!batch || batch.length < pageSize) {
          break;
        }
      }

      const term = debouncedSearchQuery.trim().toLowerCase();
      const filtered = collected
        .filter((p) => {
          if (!term) return true;
          return (
            p.name?.toLowerCase().includes(term) ||
            p.address?.toLowerCase().includes(term) ||
            p.description?.toLowerCase().includes(term)
          );
        })
        .map((p) => ({
          ...p,
          distance_m: calcDistanceMeters(coords.lat, coords.lng, p.latitude, p.longitude),
        }))
        .filter((p) => p.distance_m <= Number(radiusM))
        .sort((a, b) => a.distance_m - b.distance_m);

      setPlaces(filtered);
    } catch (directErr) {
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_nearby_places', {
          user_lat: coords.lat,
          user_lng: coords.lng,
          radius_m: Number(radiusM),
          filter_category: selectedCategory || null,
          search_text: debouncedSearchQuery.trim() || null,
        });
        if (rpcError) throw rpcError;
        setPlaces(
          (rpcData || []).map((p) => ({ ...p, distance_m: normalizePlaceDistance(p, coords) }))
        );
      } catch (rpcErr) {
        setErrorMsg(rpcErr.message || directErr.message || 'تعذر تحميل الأماكن');
      }
    } finally {
      setLoadingPlaces(false);
    }
  }, [coords, radiusM, selectedCategory, debouncedSearchQuery]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  const drawRouteToPlace = useCallback(
    async (place, mode = routeMode) => {
      if (!place?.latitude || !place?.longitude) return;
      setSelectedPlaceId(place.id);
      setMobileView('map');
      setRouteLoading(true);

      const fallbackDist =
        typeof place.distance_m === 'number'
          ? place.distance_m
          : calcDistanceMeters(coords.lat, coords.lng, place.latitude, place.longitude);
      const fallbackLine = [
        [coords.lat, coords.lng],
        [place.latitude, place.longitude],
      ];

      try {
        const profile = mode === 'driving' ? 'driving' : 'foot';
        const url = `https://router.project-osrm.org/route/v1/${profile}/${coords.lng},${coords.lat};${place.longitude},${place.latitude}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.code === 'Ok' && data.routes?.length > 0) {
          const best = data.routes[0];
          setRouteCoords(best.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
          setRouteInfo({
            place,
            placeName: place.name,
            distanceM: Math.round(best.distance),
            durationMin: Math.max(1, Math.round(best.duration / 60)),
            mode,
          });
          return;
        }
      } catch {
        // fallback below
      } finally {
        setRouteLoading(false);
      }

      setRouteCoords(fallbackLine);
      setRouteInfo({
        place,
        placeName: place.name,
        distanceM: fallbackDist,
        durationMin: Math.max(1, Math.round(fallbackDist / 80)),
        mode,
      });
    },
    [coords.lat, coords.lng, routeMode]
  );

  const stopLiveNavigation = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (orientationHandlerRef.current) {
      window.removeEventListener('deviceorientation', orientationHandlerRef.current);
      window.removeEventListener('deviceorientationabsolute', orientationHandlerRef.current);
      orientationHandlerRef.current = null;
    }
    if (wakeLockRef.current) {
      try {
        wakeLockRef.current.release();
      } catch {
        // ignore wakeLock release errors
      }
      wakeLockRef.current = null;
    }
    setIsNavigating(false);
    setNavStatus('idle');
    setUserHeading(null);
  }, []);

  const clearRoute = useCallback(() => {
    stopLiveNavigation();
    setRouteCoords([]);
    setRouteInfo(null);
    if (searchParams.get('routeTo')) {
      const next = new URLSearchParams(searchParams);
      next.delete('routeTo');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, stopLiveNavigation]);

  const startLiveNavigation = useCallback(async () => {
    if (!navigator.geolocation || !routeInfo?.place) return;
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setIsNavigating(true);
    setNavStatus('navigating');
    const targetPlace = routeInfo.place;
    const activeMode = routeMode;

    // Request screen wake lock safely
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // Wake lock may be denied or unsupported
      }
    }

    // Fallback compass heading from deviceorientation
    const handleOrientation = (event) => {
      let compass = null;
      if (typeof event.webkitCompassHeading === 'number') {
        compass = event.webkitCompassHeading;
      } else if (event.absolute && typeof event.alpha === 'number') {
        compass = (360 - event.alpha) % 360;
      }
      if (compass !== null && !Number.isNaN(compass)) {
        setUserHeading((prev) => (prev === null ? compass : prev));
      }
    };
    orientationHandlerRef.current = handleOrientation;
    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setCoords({ lat: nextLat, lng: nextLng });

        const gpsHeading = pos.coords.heading;
        const speed = pos.coords.speed;
        if (
          typeof gpsHeading === 'number' &&
          !Number.isNaN(gpsHeading) &&
          (speed === null || speed >= 0.5)
        ) {
          setUserHeading(gpsHeading);
        }

        // Check arrival (< 25 meters)
        const distToDest = calcDistanceMeters(
          nextLat,
          nextLng,
          targetPlace.latitude,
          targetPlace.longitude
        );
        if (distToDest < 25) {
          setNavStatus('arrived');
          setRouteInfo((prev) =>
            prev ? { ...prev, distanceM: Math.round(distToDest), durationMin: 0 } : prev
          );
          return;
        }

        // Check route progress & off-route (> 45 meters)
        const currentRoute = routeCoordsRef.current;
        const closest = findClosestRoutePoint(nextLat, nextLng, currentRoute);

        if (closest && closest.distM <= 45) {
          const trimmed = [closest.point, ...currentRoute.slice(closest.index + 1)];
          const remainingM = calcRemainingDistanceM(trimmed);
          const avgSpeedMPerMin = activeMode === 'driving' ? 500 : 80;
          const remainingMin = Math.max(1, Math.round(remainingM / avgSpeedMPerMin));
          setRouteCoords(trimmed);
          setRouteInfo((prev) =>
            prev
              ? {
                  ...prev,
                  distanceM: remainingM,
                  durationMin: remainingMin,
                }
              : prev
          );
          return;
        }

        // Off-route (> 45m): throttle OSRM re-routing
        const now = Date.now();
        if (now - lastNavFetchRef.current < 4000) return;
        lastNavFetchRef.current = now;
        setNavStatus('rerouting');

        try {
          const profile = activeMode === 'driving' ? 'driving' : 'foot';
          const url = `https://router.project-osrm.org/route/v1/${profile}/${nextLng},${nextLat};${targetPlace.longitude},${targetPlace.latitude}?overview=full&geometries=geojson`;
          const res = await fetch(url);
          const data = await res.json();
          if (data.code === 'Ok' && data.routes?.length > 0) {
            const best = data.routes[0];
            setRouteCoords(best.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
            setRouteInfo({
              place: targetPlace,
              placeName: targetPlace.name,
              distanceM: Math.round(best.distance),
              durationMin: Math.max(1, Math.round(best.duration / 60)),
              mode: activeMode,
            });
          }
        } catch {
          // keep existing route if transient error
        } finally {
          setNavStatus('navigating');
        }
      },
      () => {
        stopLiveNavigation();
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }, [routeInfo, routeMode, stopLiveNavigation]);

  useEffect(() => {
    const fetchActiveAds = async () => {
      const nowIso = new Date().toISOString();
      const [placeAdsRes, platformAdsRes] = await Promise.all([
        supabase
          .from('place_ads')
          .select(
            'id, place_id, title, media_url, media_type, expires_at, places(id, name, address, description, category_id, latitude, longitude)'
          )
          .eq('is_active', true)
          .gt('expires_at', nowIso)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('platform_ads')
          .select('*')
          .eq('is_active', true)
          .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
          .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
          .order('priority', { ascending: false })
          .limit(20),
      ]);
      setPromotedAds(placeAdsRes.data || []);
      setPlatformAds(platformAdsRes.data || []);
    };
    fetchActiveAds();
  }, []);

  const rankedPlaceAds = useMemo(
    () => rankPlaceAds(promotedAds, coords),
    [rankPlaceAds, promotedAds, coords]
  );

  const rankedPlatformAds = useMemo(
    () => rankPlatformAds(platformAds),
    [rankPlatformAds, platformAds]
  );

  const activeFullWidthBanner = useMemo(
    () =>
      rankedPlatformAds.find(
        (ad) => ad.placement === 'full_width_banner' && !dismissedBannerIds.has(ad.id)
      ) || null,
    [rankedPlatformAds, dismissedBannerIds]
  );

  const squarePlatformAds = useMemo(
    () => rankedPlatformAds.filter((ad) => ad.placement === 'square_card'),
    [rankedPlatformAds]
  );

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const targetId = searchParams.get('routeTo');
    if (!targetId) return;

    const match = places.find((p) => String(p.id) === String(targetId));
    if (match) {
      drawRouteToPlace(match);
      return;
    }

    let cancelled = false;
    supabase
      .from('places')
      .select('*')
      .eq('id', targetId)
      .single()
      .then(({ data }) => {
        if (!cancelled && data) drawRouteToPlace(data);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, places, drawRouteToPlace]);

  const toggleFavorite = async (placeId) => {
    if (!user) return;
    const exists = favorites.has(placeId);
    const next = new Set(favorites);
    if (exists) next.delete(placeId);
    else next.add(placeId);
    setFavorites(next);

    if (exists) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('place_id', placeId);
    } else {
      await supabase.from('favorites').insert({ user_id: user.id, place_id: placeId });
    }
  };

  return (
    <div dir="rtl" className="min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 py-5 space-y-4">
        {/* شريط ترحيبي سماوي مدمج بهوية لاقيها */}
        <div
          style={{
            background: 'linear-gradient(125deg, #082E73 0%, #0E4BB2 52%, #1A75FF 100%)',
            boxShadow: '0 14px 34px -14px rgba(11, 59, 140, 0.45)',
          }}
          className="rounded-3xl px-5 py-4 text-white relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="relative z-10 space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>كل اللي محتاجه .. في مكان واحد</span>
            </div>
            <h1 className="text-[19px] sm:text-[22px] font-black tracking-tight">
              خدماتك القريبة بضغطة زر
            </h1>
            <p className="text-[12px] text-blue-100/90 font-medium">
              مطاعم، مستشفيات، صيدليات ومحلات حواليك مع أسرع مسار للوصول.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-3.5 py-2 flex items-center gap-2 text-[12px] font-bold">
              <MapPin className="w-4 h-4 text-sky-200" strokeWidth={2.2} />
              <span className="tabular-nums">
                {loadingPlaces ? '...' : `${places.length} مكان قريب`}
              </span>
            </div>
          </div>

          {/* لمسة سحابية زخرفية خفيفة */}
          <div
            aria-hidden="true"
            className="absolute -left-10 -bottom-12 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none"
          />
        </div>

        {/* تبديل القائمة والخريطة على الموبايل */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="flex lg:hidden items-center gap-1.5 p-1.5 rounded-full border w-fit"
        >
          {[
            { id: 'list', label: 'القائمة', Icon: List },
            { id: 'map', label: 'الخريطة', Icon: MapIcon },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileView(id)}
              style={
                mobileView === id
                  ? {
                      background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                      color: '#FFFFFF',
                    }
                  : { color: 'var(--text-muted)' }
              }
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-bold transition cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* شريط العروض المميزة (الإعلانات النشطة) */}
        {rankedPlaceAds.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Megaphone style={{ color: '#FF4D29' }} className="w-4 h-4" />
              <h2 className="text-[14px] font-extrabold">عروض مميزة بالقرب منك</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {rankedPlaceAds.map((ad) => (
                <Link
                  key={ad.id}
                  to={`/places/${ad.place_id}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: ad._isRecommended ? '#FF4D29' : 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  className="min-w-[240px] max-w-[260px] rounded-2xl border overflow-hidden shrink-0 hover:scale-[1.01] transition-transform"
                >
                  <div className="relative aspect-video bg-black/5">
                    {ad.media_type === 'video' ? (
                      <video
                        src={ad.media_url}
                        muted
                        playsInline
                        loop
                        autoPlay
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={ad.media_url}
                        alt={ad.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span
                      style={{
                        backgroundColor: ad._isRecommended ? '#FF4D29' : '#D2F865',
                        color: ad._isRecommended ? '#FFFFFF' : '#111827',
                      }}
                      className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-sm"
                    >
                      {ad._isRecommended ? 'مُروّج • مقترح لك' : 'مُروّج'}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-[13px] font-extrabold truncate">{ad.title}</p>
                    <div className="flex items-center justify-between gap-2">
                      <p style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium truncate">
                        {ad.places?.name || 'عرض خاص'}
                      </p>
                      {ad._distanceM != null && (
                        <span
                          style={{ color: '#FF4D29' }}
                          className="text-[10.5px] font-bold shrink-0"
                        >
                          {formatDistance(ad._distanceM)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* إعلان منصة لاقيها العريض (Full Width Banner) */}
        {activeFullWidthBanner ? (
          <div
            style={{
              backgroundColor: '#FAF8F4',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
            className="w-full max-w-7xl mx-auto rounded-2xl border overflow-hidden relative"
          >
            <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10.5px] font-bold hover:bg-black/80 transition"
                >
                  تغيير
                </Link>
              )}
              <button
                type="button"
                onClick={() =>
                  setDismissedBannerIds((prev) => new Set([...prev, activeFullWidthBanner.id]))
                }
                aria-label="إغلاق الإعلان"
                className="w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch">
              {activeFullWidthBanner.media_type !== 'none' && activeFullWidthBanner.media_url && (
                <div className="w-full sm:w-44 md:w-52 h-28 sm:h-auto bg-black/5 shrink-0">
                  {activeFullWidthBanner.media_type === 'video' ? (
                    <video
                      src={activeFullWidthBanner.media_url}
                      muted
                      playsInline
                      loop
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={activeFullWidthBanner.media_url}
                      alt={activeFullWidthBanner.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              )}

              <div className="flex-1 p-3 md:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      style={{ backgroundColor: '#D2F865', color: '#111827' }}
                      className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold"
                    >
                      إعلان • لاقيها
                    </span>
                    {activeFullWidthBanner._isRecommended && (
                      <span
                        style={{ backgroundColor: 'rgba(255, 77, 41, 0.12)', color: '#FF4D29' }}
                        className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold"
                      >
                        مقترح لك
                      </span>
                    )}
                  </div>
                  <h3 className="text-[14px] md:text-[15px] font-extrabold leading-snug truncate">
                    {activeFullWidthBanner.title}
                  </h3>
                  {activeFullWidthBanner.subtitle && (
                    <p
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11.5px] font-medium line-clamp-1"
                    >
                      {activeFullWidthBanner.subtitle}
                    </p>
                  )}
                </div>

                {activeFullWidthBanner.cta_url && (
                  <div className="shrink-0">
                    <a
                      href={activeFullWidthBanner.cta_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11.5px] font-extrabold hover:opacity-90 transition"
                    >
                      <span>{activeFullWidthBanner.cta_label || 'اكتشف المزيد'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.04)',
              borderColor: 'var(--border-subtle)',
            }}
            className="w-full max-w-7xl mx-auto rounded-2xl border border-dashed px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <Megaphone style={{ color: 'var(--text-muted)' }} className="w-4 h-4 shrink-0" />
              <span style={{ color: 'var(--text-muted)' }} className="text-[12px] font-bold">
                {isAdmin ? 'لا يوجد إعلان منصة نشط حالياً' : 'مساحة إعلانية • لاقيها'}
              </span>
            </div>
            {isAdmin && (
              <Link
                to="/admin"
                style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
                className="px-3.5 py-1.5 rounded-xl text-[11.5px] font-extrabold hover:opacity-90 transition shrink-0"
              >
                أضف إعلان
              </Link>
            )}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          <aside
            className={`w-full lg:w-[470px] lg:shrink-0 space-y-3.5 ${
              mobileView === 'map' ? 'hidden lg:block' : 'block'
            }`}
          >
            <SearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              places={places}
              onSelectPlace={setSelectedPlaceId}
              locLabel={locLabel}
              locLoading={locLoading}
              onDetectLocation={detectLocation}
              radiusM={radiusM}
              onRadiusChange={setRadiusM}
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />

            {errorMsg && (
              <div
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                  color: '#DC2626',
                }}
                className="p-3.5 rounded-2xl border text-[12px] font-bold"
              >
                {errorMsg}
              </div>
            )}

            <PlacesList
              places={places}
              loading={loadingPlaces}
              categories={categories}
              favorites={favorites}
              canFavorite={Boolean(user)}
              onToggleFavorite={toggleFavorite}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={setSelectedPlaceId}
              onDrawRoute={drawRouteToPlace}
              squareAds={squarePlatformAds}
            />
          </aside>

          <MapSection
            hiddenOnMobile={mobileView === 'list'}
            coords={coords}
            radiusM={radiusM}
            places={places}
            categories={categories}
            selectedCategory={selectedCategory}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
            onRecenterLocation={detectLocation}
            routeCoords={routeCoords}
            routeInfo={routeInfo}
            routeMode={routeMode}
            routeLoading={routeLoading}
            isNavigating={isNavigating}
            userHeading={userHeading}
            navStatus={navStatus}
            onStartLiveNav={startLiveNavigation}
            onStopLiveNav={stopLiveNavigation}
            onChangeRouteMode={(mode) => {
              setRouteMode(mode);
              if (routeInfo?.place) drawRouteToPlace(routeInfo.place, mode);
            }}
            onDrawRoute={drawRouteToPlace}
            onClearRoute={clearRoute}
          />
        </div>
      </div>
    </div>
  );
}
