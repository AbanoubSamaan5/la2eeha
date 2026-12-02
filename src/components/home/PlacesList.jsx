import { Link } from 'react-router-dom';
import { Star, MapPin, Heart, Phone, Clock, Compass, Navigation } from 'lucide-react';
import { formatDistance, priceLabel } from './geoUtils';

export default function PlacesList({
  places,
  loading,
  categoryMap,
  favorites,
  canFavorite,
  onToggleFavorite,
  selectedPlaceId,
  onSelectPlace,
  onDrawRoute,
}) {
  if (loading) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
          borderRadius: 'var(--radius-md)',
        }}
        className="border p-8 text-center text-[12px]"
      >
        جاري البحث عن الأماكن القريبة...
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
        }}
        className="border p-8 text-center space-y-1.5"
      >
        <p className="text-[15px] font-bold">لا توجد أماكن معتمدة في هذا النطاق</p>
        <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
          جرّب زيادة نطاق المسافة أو تغيير الفئة المحددة.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 max-h-[540px] overflow-y-auto pl-0.5">
      {places.map((place) => {
        const isFav = favorites.has(place.id);
        const isSelected = selectedPlaceId === place.id;
        const formattedDist = formatDistance(place.distance_m);

        return (
          <div
            key={place.id}
            onMouseEnter={() => onSelectPlace(place.id)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: isSelected ? '#FF4D29' : 'var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
            }}
            className="border p-3.5 transition space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/places/${place.id}`}
                    className="text-[15px] font-bold hover:underline"
                  >
                    {place.name}
                  </Link>
                  {categoryMap[place.category_id] && (
                    <span
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full border"
                    >
                      {categoryMap[place.category_id]}
                    </span>
                  )}
                </div>

                <p
                  style={{ color: 'var(--text-muted)' }}
                  className="text-[12px] flex items-center gap-1"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span className="truncate">{place.address}</span>
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {formattedDist && (
                  <span className="text-[16px] font-bold tabular-nums">{formattedDist}</span>
                )}
                {canFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(place.id)}
                    aria-label="حفظ في المفضلة"
                    style={{
                      backgroundColor: isFav ? '#D2F865' : 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                    className="p-2 border transition cursor-pointer"
                  >
                    <Heart
                      className="w-3.5 h-3.5"
                      strokeWidth={2}
                      fill={isFav ? '#111111' : 'none'}
                    />
                  </button>
                )}
              </div>
            </div>

            <div
              style={{ borderColor: 'var(--border-subtle)' }}
              className="flex items-center justify-between pt-2 border-t text-[11px] font-semibold gap-2"
            >
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5" strokeWidth={2} />
                  {Number(place.avg_rating || 0).toFixed(1)} ({place.reviews_count || 0})
                </span>
                {place.price_level && (
                  <span style={{ color: 'var(--text-muted)' }}>
                    {priceLabel[place.price_level]}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDrawRoute(place)}
                  style={{
                    backgroundColor: '#111111',
                    color: '#D2F865',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                >
                  <Navigation className="w-3 h-3" strokeWidth={2} />
                  <span>الاتجاهات</span>
                </button>

                <Link
                  to={`/places/${place.id}`}
                  style={{
                    backgroundColor: '#FF4D29',
                    color: '#FFFFFF',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition"
                >
                  <Compass className="w-3 h-3" strokeWidth={2} />
                  <span>التفاصيل</span>
                </Link>
              </div>
            </div>

            {(place.working_hours || place.phone) && (
              <div
                style={{ color: 'var(--text-muted)' }}
                className="flex items-center justify-between text-[11px]"
              >
                {place.working_hours && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" strokeWidth={2} />
                    {place.working_hours}
                  </span>
                )}
                {place.phone && (
                  <span className="flex items-center gap-1 font-mono" dir="ltr">
                    <Phone className="w-3 h-3" strokeWidth={2} />
                    {place.phone}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}