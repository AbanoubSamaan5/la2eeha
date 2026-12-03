import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { List, Map as MapIcon, MapPin, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import SearchFilterBar from '../components/home/SearchFilterBar';
import PlacesList from '../components/home/PlacesList';
import MapSection from '../components/home/MapSection';
import {
  calcDistanceMeters,
  getBoundingBox,
  normalizePlaceDistance,
} from '../components/home/geoUtils';

export default function Home() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [coords, setCoords] = useState({ lat: 30.0444, lng: 31.2357 });
  const [locLabel, setLocLabel] = useState('القاهرة');
  const [locLoading, setLocLoading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [radiusM, setRadiusM] = useState(1000);
  const [searchQuery, setSearchQuery] = useState('');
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

      const term = searchQuery.trim().toLowerCase();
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
          search_text: searchQuery.trim() || null,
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
  }, [coords, radiusM, selectedCategory, searchQuery]);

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

  const clearRoute = useCallback(() => {
    setRouteCoords([]);
    setRouteInfo(null);
    if (searchParams.get('routeTo')) {
      const next = new URLSearchParams(searchParams);
      next.delete('routeTo');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          <aside
            className={`w-full lg:w-[470px] lg:shrink-0 space-y-3.5 ${
              mobileView === 'map' ? 'hidden lg:block' : 'block'
            }`}
          >
            <SearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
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
