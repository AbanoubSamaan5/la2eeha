import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { formatDistance } from './geoUtils';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.DivIcon({
  className: 'la2eeha-user-pin',
  html: `<div style="width:18px;height:18px;background:#D2F865;border:3px solid #111111;border-radius:9999px;box-shadow:0 2px 8px rgba(17,17,17,0.35)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const createPlacePin = (selected = false) =>
  new L.DivIcon({
    className: 'la2eeha-place-pin',
    html: `<div style="width:${selected ? '22px' : '16px'};height:${
      selected ? '22px' : '16px'
    };background:${
      selected ? '#FF4D29' : '#111111'
    };border:2.5px solid #FAF8F4;border-radius:9999px;box-shadow:0 2px 6px rgba(17,17,17,0.3)"></div>`,
    iconSize: [selected ? 22 : 16, selected ? 22 : 16],
    iconAnchor: [selected ? 11 : 8, selected ? 11 : 8],
  });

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

function FitRouteBounds({ routeCoords }) {
  const map = useMap();
  useEffect(() => {
    if (Array.isArray(routeCoords) && routeCoords.length > 1) {
      map.fitBounds(routeCoords, { padding: [55, 55], animate: true });
    }
  }, [routeCoords, map]);
  return null;
}

export default function MapSection({
  hiddenOnMobile,
  coords,
  radiusM,
  places,
  selectedPlaceId,
  onSelectPlace,
  routeCoords,
  routeInfo,
  routeMode,
  routeLoading,
  onChangeRouteMode,
  onDrawRoute,
  onClearRoute,
}) {
  return (
    <section
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
      }}
      className={`flex-1 w-full border overflow-hidden h-[440px] min-h-[400px] lg:h-[640px] relative z-10 ${
        hiddenOnMobile ? 'hidden lg:block' : 'block'
      }`}
    >
      {routeLoading && (
        <div
          style={{
            backgroundColor: '#111111',
            color: '#D2F865',
            borderRadius: 'var(--radius-sm)',
          }}
          className="absolute top-3 left-3 z-[550] px-3 py-1.5 text-[11px] font-semibold"
        >
          جاري رسم المسار...
        </div>
      )}

      {routeInfo && (
        <div
          dir="rtl"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
          }}
          className="absolute top-3 right-3 left-3 z-[500] border p-3 flex flex-wrap items-center justify-between gap-2 shadow-sm"
        >
          <div className="space-y-0.5">
            <p className="text-[13px] font-bold">الاتجاه إلى: {routeInfo.placeName}</p>
            <p
              style={{ color: 'var(--text-muted)' }}
              className="text-[11px] font-semibold tabular-nums"
            >
              المسافة الفعلية: {formatDistance(routeInfo.distanceM)} — حوالي{' '}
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
                    ? { backgroundColor: '#111111', color: '#D2F865' }
                    : { backgroundColor: 'var(--bg-canvas)' }
                }
                className="px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer"
              >
                {mode === 'foot' ? 'مشي' : 'سيارة'}
              </button>
            ))}

            <button
              type="button"
              onClick={onClearRoute}
              style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
              className="px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer"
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
        <RecenterMap center={coords} radiusM={radiusM} hasRoute={routeCoords.length > 1} />

        <Marker position={[coords.lat, coords.lng]} icon={userIcon}>
          <Popup>موقعك الحالي</Popup>
        </Marker>

        <Circle
          center={[coords.lat, coords.lng]}
          radius={radiusM}
          pathOptions={{
            color: '#111111',
            fillColor: '#D2F865',
            fillOpacity: 0.14,
            weight: 1.5,
          }}
        />

        {routeCoords.length > 1 && (
          <>
            <FitRouteBounds routeCoords={routeCoords} />
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#FF4D29',
                weight: 5,
                opacity: 0.92,
              }}
            />
          </>
        )}

        {places.map((place) => {
          const formattedDist = formatDistance(place.distance_m);
          return (
            <Marker
              key={place.id}
              position={[place.latitude, place.longitude]}
              icon={createPlacePin(selectedPlaceId === place.id)}
              eventHandlers={{
                click: () => onSelectPlace(place.id),
              }}
            >
              <Popup>
                <div dir="rtl" className="space-y-1.5 text-right min-w-[160px]">
                  <p className="font-bold text-[13px]">{place.name}</p>
                  <p className="text-[11px]">{place.address}</p>
                  {formattedDist && (
                    <p className="text-[11px] font-bold tabular-nums">{formattedDist}</p>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onDrawRoute(place)}
                      className="text-[11px] font-bold underline cursor-pointer"
                    >
                      رسم المسار
                    </button>
                    <Link
                      to={`/places/${place.id}`}
                      className="text-[11px] font-semibold underline"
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
    </section>
  );
}