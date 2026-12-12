import { useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, Star } from 'lucide-react';
import { distributePlacesForMap, formatDistance } from './geoUtils';
import { getCategoryVisual } from './categoryMeta';
import LiveNavigationOverlay from './LiveNavigationOverlay';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.DivIcon({
  className: 'la2eeha-user-pin',
  html: `<div class="laq-user-pulse" style="width:20px;height:20px;background:#1A75FF;border:3.5px solid #FFFFFF;border-radius:9999px;"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const pinIconCache = new Map();

function getPlacePinIcon(category, selected = false, showCategoryIcon = true) {
  const catVisual = getCategoryVisual(category);
  const cacheKey = `${catVisual.bg}_${catVisual.iconKey || 'default'}_${selected ? '1' : '0'}_${showCategoryIcon ? 'cat' : 'dot'}`;

  if (pinIconCache.has(cacheKey)) {
    return pinIconCache.get(cacheKey);
  }

  let icon;
  if (showCategoryIcon) {
    const size = selected ? 42 : 36;
    const iconPx = selected ? 21 : 18;
    const CatIcon = catVisual.Icon;
    const svgMarkup = renderToStaticMarkup(
      <CatIcon size={iconPx} strokeWidth={2.3} color="#FFFFFF" />
    );
    const ringShadow = selected
      ? '0 0 0 5px rgba(26,117,255,0.28), 0 6px 16px rgba(11,59,140,0.42)'
      : '0 4px 12px rgba(11,59,140,0.32)';

    icon = new L.DivIcon({
      className: 'la2eeha-place-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-2px);transition:transform 0.15s ease;">
          <div style="width:${size}px;height:${size}px;background:${catVisual.bg};border:2.5px solid #FFFFFF;border-radius:9999px;display:flex;align-items:center;justify-content:center;box-shadow:${ringShadow};">
            ${svgMarkup}
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${catVisual.bg};margin-top:-1px;filter:drop-shadow(0 2px 2px rgba(11,59,140,0.25));"></div>
        </div>
      `,
      iconSize: [size, size + 7],
      iconAnchor: [size / 2, size + 6],
      popupAnchor: [0, -(size + 4)],
    });
  } else {
    const size = selected ? 24 : 17;
    const bg = selected ? '#1A75FF' : catVisual.bg;
    const shadow = selected
      ? '0 0 0 5px rgba(26,117,255,0.25),0 4px 12px rgba(11,59,140,0.4)'
      : '0 2px 8px rgba(11,59,140,0.35)';

    icon = new L.DivIcon({
      className: 'la2eeha-place-pin',
      html: `<div style="width:${size}px;height:${size}px;background:${bg};border:3px solid #FFFFFF;border-radius:9999px;box-shadow:${shadow}"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -(size / 2 + 4)],
    });
  }

  pinIconCache.set(cacheKey, icon);
  return icon;
}

function getZoomForRadius(radiusMeters) {
  if (radiusMeters <= 300) return 16;
  if (radiusMeters <= 500) return 15;
  if (radiusMeters <= 1000) return 14;
  if (radiusMeters <= 5000) return 12;
  return 11;
}

function AutoResizeMap({ hiddenOnMobile }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    if (!container) return;

    const refresh = () => {
      map.invalidateSize({ animate: false });
    };

    refresh();
    const t1 = setTimeout(refresh, 100);
    const t2 = setTimeout(refresh, 350);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(refresh);
      observer.observe(container);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer?.disconnect();
    };
  }, [map, hiddenOnMobile]);

  return null;
}

function RecenterMap({ center, radiusM, hasRoute }) {
  const map = useMap();
  useEffect(() => {
    if (!hasRoute && center?.lat && center?.lng) {
      map.setView([center.lat, center.lng], getZoomForRadius(radiusM), { animate: true });
    }
  }, [center, radiusM, hasRoute, map]);
  return null;
}

function FitRouteBounds({ routeCoords, isNavigating }) {
  const map = useMap();
  useEffect(() => {
    if (!isNavigating && Array.isArray(routeCoords) && routeCoords.length > 1) {
      map.fitBounds(routeCoords, { padding: [55, 55], animate: true });
    }
  }, [routeCoords, isNavigating, map]);
  return null;
}

function NavCameraController({ coords, isNavigating, isAutoFollow, onUserDrag }) {
  const map = useMap();
  const prevNavRef = useRef(false);

  useEffect(() => {
    if (isNavigating && !prevNavRef.current && coords?.lat && coords?.lng) {
      map.setView([coords.lat, coords.lng], 17, { animate: true });
    }
    prevNavRef.current = isNavigating;
  }, [isNavigating, coords?.lat, coords?.lng, map]);

  useEffect(() => {
    if (!isNavigating) return;
    const handleDragStart = () => onUserDrag();
    map.on('dragstart', handleDragStart);
    return () => {
      map.off('dragstart', handleDragStart);
    };
  }, [isNavigating, map, onUserDrag]);

  useEffect(() => {
    if (isNavigating && isAutoFollow && coords?.lat && coords?.lng) {
      map.panTo([coords.lat, coords.lng], { animate: true, duration: 0.35 });
    }
  }, [isNavigating, isAutoFollow, coords?.lat, coords?.lng, map]);

  return null;
}

function NavUserMarker({ coords, heading }) {
  const [displayPos, setDisplayPos] = useState([coords.lat, coords.lng]);
  const animRef = useRef(null);
  const currentPosRef = useRef([coords.lat, coords.lng]);

  useEffect(() => {
    const startPos = currentPosRef.current;
    const endPos = [coords.lat, coords.lng];
    if (startPos[0] === endPos[0] && startPos[1] === endPos[1]) return;

    const duration = 350;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - (1 - t) * (1 - t);
      const lat = startPos[0] + (endPos[0] - startPos[0]) * ease;
      const lng = startPos[1] + (endPos[1] - startPos[1]) * ease;
      currentPosRef.current = [lat, lng];
      setDisplayPos([lat, lng]);
      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      }
    };

    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(step);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [coords.lat, coords.lng]);

  const navIcon = useMemo(() => {
    const rot = typeof heading === 'number' && !Number.isNaN(heading) ? heading : 0;
    return L.divIcon({
      className: 'la2eeha-nav-arrow-pin',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `
        <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:2px;border-radius:9999px;background:rgba(255,77,41,0.22);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></div>
          <div style="position:relative;width:34px;height:34px;border-radius:9999px;background:#FFFFFF;border:3px solid #FF4D29;box-shadow:0 4px 14px rgba(255,77,41,0.45);display:flex;align-items:center;justify-content:center;transform:rotate(${rot}deg);transition:transform 0.25s linear;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#FF4D29" stroke="#FF4D29" stroke-width="1.5" stroke-linejoin="round">
              <polygon points="12 2 20 20 12 16 4 20 12 2" />
            </svg>
          </div>
        </div>
      `,
    });
  }, [heading]);

  return (
    <Marker position={displayPos} icon={navIcon} zIndexOffset={1000}>
      <Popup>موقعك الحالي</Popup>
    </Marker>
  );
}

function RouteArrows({ routeCoords }) {
  const arrows = useMemo(() => {
    if (!Array.isArray(routeCoords) || routeCoords.length < 2) return [];
    const total = routeCoords.length;
    const step = Math.max(1, Math.floor(total / 8));
    const result = [];
    for (let i = step; i < total - 1; i += step) {
      const [lat1, lng1] = routeCoords[i];
      const [lat2, lng2] = routeCoords[i + 1];
      const angle = (Math.atan2(lng2 - lng1, lat2 - lat1) * 180) / Math.PI;
      result.push({
        key: `${i}-${lat1}-${lng1}`,
        pos: [lat1, lng1],
        icon: L.divIcon({
          className: 'laq-route-arrow',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          html: `<div style="transform: rotate(${angle}deg); width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#0D5BE1" stroke-width="2.5" stroke-linejoin="round">
              <polygon points="12 2 20 20 12 16 4 20 12 2"/>
            </svg>
          </div>`,
        }),
      });
    }
    return result;
  }, [routeCoords]);

  return arrows.map((a) => (
    <Marker key={a.key} position={a.pos} icon={a.icon} interactive={false} />
  ));
}

function RecenterButton({ center, radiusM, onRecenterLocation }) {
  const map = useMap();

  const handleClick = () => {
    if (onRecenterLocation) onRecenterLocation();
    if (center?.lat && center?.lng) {
      map.setView([center.lat, center.lng], getZoomForRadius(radiusM), { animate: true });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title="توسيط الخريطة على موقعي"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
        color: 'var(--brand-navy)',
        boxShadow: 'var(--shadow-card)',
      }}
      className="absolute bottom-4 left-3 z-[450] flex items-center gap-1.5 px-3 py-2 rounded-full border text-[11.5px] font-bold hover:opacity-95 transition cursor-pointer"
    >
      <Crosshair className="w-4 h-4" strokeWidth={2.3} style={{ color: 'var(--brand-blue)' }} />
      <span>موقعي</span>
    </button>
  );
}

export default function MapSection({
  hiddenOnMobile,
  coords,
  radiusM,
  places,
  categories,
  selectedCategory,
  selectedPlaceId,
  onSelectPlace,
  onRecenterLocation,
  routeCoords,
  routeInfo,
  routeMode,
  routeLoading,
  onChangeRouteMode,
  onDrawRoute,
  onClearRoute,
  isNavigating,
  userHeading,
  navStatus,
  onStartLiveNav,
  onStopLiveNav,
}) {
  const [isAutoFollow, setIsAutoFollow] = useState(true);

  useEffect(() => {
    if (isNavigating) {
      setIsAutoFollow(true);
    }
  }, [isNavigating]);
  const categoryObjMap = useMemo(
    () => Object.fromEntries((categories || []).map((c) => [c.id, c])),
    [categories]
  );

  // إظهار أيقونة الفئة على الخريطة عند اختيار "الكل"
  const showCategoryIcons = !selectedCategory;

  // توزيع العلامات جغرافياً عبر كامل النطاق عند كثرتها لتغطي القاهرة والجيزة بدون تكدس
  const mapPlaces = useMemo(
    () => distributePlacesForMap(places, 350, selectedPlaceId),
    [places, selectedPlaceId]
  );

  return (
    <section
      className={`laq-card flex-1 w-full overflow-hidden h-[460px] min-h-[420px] lg:h-[680px] relative z-10 ${
        hiddenOnMobile ? 'hidden lg:block' : 'block'
      }`}
    >
      {routeLoading && (
        <div
          style={{
            background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
            color: '#FFFFFF',
          }}
          className="absolute top-3 left-3 z-[550] px-3.5 py-1.5 rounded-full text-[11.5px] font-bold shadow-md"
        >
          جاري رسم المسار...
        </div>
      )}

      {routeInfo && !isNavigating && (
        <div
          dir="rtl"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="absolute top-3 right-3 left-3 z-[500] border rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="space-y-0.5">
            <p className="text-[13.5px] font-extrabold">الاتجاه إلى: {routeInfo.placeName}</p>
            <p
              style={{ color: 'var(--brand-blue)' }}
              className="text-[11.5px] font-bold tabular-nums"
            >
              المسافة: {formatDistance(routeInfo.distanceM)} • الوقت التقريبي:{' '}
              {routeInfo.durationMin} دقيقة
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {['foot', 'driving'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeRouteMode(mode)}
                style={
                  routeMode === mode
                    ? {
                        background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface-muted)',
                        color: 'var(--text-muted)',
                      }
                }
                className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition"
              >
                {mode === 'foot' ? 'مشي' : 'سيارة'}
              </button>
            ))}

            <button
              type="button"
              onClick={isNavigating ? onStopLiveNav : onStartLiveNav}
              style={{
                backgroundColor: isNavigating ? '#FF4D29' : '#10B981',
                color: '#FFFFFF',
              }}
              className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer flex items-center gap-1"
            >
              <span>{isNavigating ? 'إيقاف الملاحة' : 'ملاحة حية'}</span>
            </button>

            <button
              type="button"
              onClick={onClearRoute}
              style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}
              className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      <MapContainer center={[coords.lat, coords.lng]} zoom={14} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <AutoResizeMap hiddenOnMobile={hiddenOnMobile} />
        <RecenterMap center={coords} radiusM={radiusM} hasRoute={routeCoords.length > 1 || isNavigating} />
        <NavCameraController
          coords={coords}
          isNavigating={isNavigating}
          isAutoFollow={isAutoFollow}
          onUserDrag={() => setIsAutoFollow(false)}
        />
        <RecenterButton
          center={coords}
          radiusM={radiusM}
          onRecenterLocation={onRecenterLocation}
        />

        {isNavigating ? (
          <NavUserMarker coords={coords} heading={userHeading} />
        ) : (
          <Marker position={[coords.lat, coords.lng]} icon={userIcon} zIndexOffset={900}>
            <Popup>موقعك الحالي</Popup>
          </Marker>
        )}

        <Circle
          center={[coords.lat, coords.lng]}
          radius={radiusM}
          pathOptions={{
            color: '#1A75FF',
            fillColor: '#60A5FA',
            fillOpacity: 0.12,
            weight: 1.8,
          }}
        />

        {routeCoords.length > 1 && (
          <>
            <FitRouteBounds routeCoords={routeCoords} isNavigating={isNavigating} />
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#93C5FD',
                weight: 10,
                opacity: 0.55,
              }}
            />
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#1A75FF',
                weight: 5,
                opacity: 0.96,
              }}
            />
            <RouteArrows routeCoords={routeCoords} />
          </>
        )}

        {mapPlaces.map((place) => {
          const formattedDist = formatDistance(place.distance_m);
          const category = categoryObjMap[place.category_id];
          const catVisual = getCategoryVisual(category);
          const isSelected = selectedPlaceId === place.id;

          return (
            <Marker
              key={place.id}
              position={[place.latitude, place.longitude]}
              icon={getPlacePinIcon(category, isSelected, showCategoryIcons)}
              zIndexOffset={isSelected ? 1000 : 10}
              eventHandlers={{
                click: () => onSelectPlace(place.id),
              }}
            >
              <Popup>
                <div dir="rtl" className="space-y-2 text-right min-w-[195px]">
                  <div className="flex items-center justify-between gap-2">
                    {category?.name_ar && (
                      <span
                        style={{
                          backgroundColor: catVisual.softBg,
                          color: catVisual.color,
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                      >
                        {category.name_ar}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[11px] font-bold tabular-nums">
                      <Star className="w-3 h-3" fill="#F59E0B" color="#F59E0B" />
                      {Number(place.avg_rating || 0).toFixed(1)}
                    </span>
                  </div>

                  <p className="font-extrabold text-[13.5px] leading-snug">{place.name}</p>
                  <p style={{ color: 'var(--text-muted)' }} className="text-[11px] leading-snug">
                    {place.address}
                  </p>

                  {formattedDist && (
                    <p
                      style={{ color: 'var(--brand-blue)' }}
                      className="text-[11.5px] font-extrabold tabular-nums"
                    >
                      يبعد {formattedDist}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onDrawRoute(place)}
                      style={{ color: '#FFFFFF', backgroundColor: '#1A75FF' }}
                      className="px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    >
                      بدء الرحلة
                    </button>
                    <Link
                      to={`/places/${place.id}`}
                      style={{ color: 'var(--brand-navy)' }}
                      className="text-[11px] font-bold underline"
                    >
                      التفاصيل
                    </Link>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <LiveNavigationOverlay
        isNavigating={isNavigating}
        navStatus={navStatus}
        routeInfo={routeInfo}
        isAutoFollow={isAutoFollow}
        onRecenter={() => setIsAutoFollow(true)}
        onStopLiveNav={onStopLiveNav}
      />
    </section>
  );
}
