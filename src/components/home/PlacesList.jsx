import { useState, Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, Heart, Phone, Clock, Compass, Navigation, ExternalLink } from 'lucide-react';
import { formatDistance, priceLabel } from './geoUtils';
import { getCategoryVisual } from './categoryMeta';

const PAGE_SIZE = 80;

export default function PlacesList({
  places,
  loading,
  categories,
  favorites,
  canFavorite,
  onToggleFavorite,
  selectedPlaceId,
  onSelectPlace,
  onDrawRoute,
  squareAds = [],
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const categoryObjMap = Object.fromEntries((categories || []).map((c) => [c.id, c]));

  if (loading) {
    return (
      <div
        style={{ color: 'var(--text-muted)' }}
        className="laq-card p-8 text-center text-[13px] font-semibold"
      >
        جاري البحث عن الأماكن القريبة منك...
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="laq-card p-8 text-center space-y-2">
        <p className="text-[15px] font-extrabold">لا توجد أماكن معتمدة في هذا النطاق</p>
        <p style={{ color: 'var(--text-muted)' }} className="text-[12px] font-medium">
          جرّب توسيع نطاق المسافة أو اختيار تصنيف آخر.
        </p>
      </div>
    );
  }

  const visiblePlaces = places.slice(0, visibleCount);
  const hasMore = places.length > visibleCount;

  return (
    <div className="space-y-3 max-h-[560px] overflow-y-auto pl-1">
      {visiblePlaces.map((place, idx) => {
        const isFav = favorites.has(place.id);
        const isSelected = selectedPlaceId === place.id;
        const formattedDist = formatDistance(place.distance_m);
        const category = categoryObjMap[place.category_id];
        const catVisual = getCategoryVisual(category);
        const CatIcon = catVisual.Icon;
        const squareAd =
          squareAds.length > 0 && (idx + 1) % 4 === 0
            ? squareAds[Math.floor((idx + 1) / 4 - 1) % squareAds.length]
            : null;

        return (
          <Fragment key={place.id}>
          <div
            onMouseEnter={() => onSelectPlace(place.id)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: isSelected ? 'var(--brand-blue)' : 'var(--border-subtle)',
              boxShadow: isSelected
                ? '0 10px 26px -8px rgba(26, 117, 255, 0.25)'
                : 'var(--shadow-card)',
            }}
            className="rounded-2xl border p-4 transition-all space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0">
                {place.images?.[0] ? (
                  <img
                    src={place.images[0]}
                    alt={place.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm mt-0.5 border border-black/10"
                  />
                ) : (
                  <span
                    style={{ backgroundColor: catVisual.bg }}
                    className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5"
                  >
                    <CatIcon className="w-5 h-5" strokeWidth={2.2} />
                  </span>
                )}

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/places/${place.id}`}
                      style={{ color: 'var(--text-primary)' }}
                      className="text-[15px] font-extrabold hover:underline truncate"
                    >
                      {place.name}
                    </Link>
                    {category?.name_ar && (
                      <span
                        style={{
                          backgroundColor: catVisual.softBg,
                          color: catVisual.color,
                        }}
                        className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full"
                      >
                        {category.name_ar}
                      </span>
                    )}
                  </div>

                  <p
                    style={{ color: 'var(--text-muted)' }}
                    className="text-[12px] font-medium flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                    <span className="truncate">{place.address}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {formattedDist && (
                  <span
                    style={{
                      backgroundColor: 'var(--brand-sky)',
                      color: 'var(--brand-navy)',
                    }}
                    className="text-[12px] font-extrabold px-2.5 py-1 rounded-full tabular-nums"
                  >
                    {formattedDist}
                  </span>
                )}
                {canFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(place.id)}
                    aria-label="حفظ في المفضلة"
                    style={{
                      backgroundColor: isFav ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-surface-muted)',
                      borderColor: isFav ? 'rgba(239, 68, 68, 0.35)' : 'var(--border-subtle)',
                      color: isFav ? '#EF4444' : 'var(--text-muted)',
                    }}
                    className="p-2 rounded-xl border transition cursor-pointer"
                  >
                    <Heart
                      className="w-4 h-4"
                      strokeWidth={2.2}
                      fill={isFav ? '#EF4444' : 'none'}
                    />
                  </button>
                )}
              </div>
            </div>

            <div
              style={{ borderColor: 'var(--border-subtle)' }}
              className="flex items-center justify-between pt-2.5 border-t text-[11.5px] font-bold gap-2"
            >
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 tabular-nums">
                  <Star
                    className="w-3.5 h-3.5"
                    strokeWidth={2}
                    fill="#F59E0B"
                    color="#F59E0B"
                  />
                  <span>{Number(place.avg_rating || 0).toFixed(1)}</span>
                  <span style={{ color: 'var(--text-muted)' }} className="font-semibold">
                    ({place.reviews_count || 0})
                  </span>
                </span>
                {place.price_level && (
                  <span style={{ color: 'var(--text-muted)' }} className="font-semibold">
                    • {priceLabel[place.price_level]}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDrawRoute(place)}
                  className="laq-btn-primary flex items-center gap-1 px-3 py-1.5 !rounded-xl text-[11px] font-bold cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>الاتجاهات</span>
                </button>

                <Link
                  to={`/places/${place.id}`}
                  className="laq-btn-soft flex items-center gap-1 px-3 py-1.5 !rounded-xl text-[11px] font-bold"
                >
                  <Compass className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>التفاصيل</span>
                </Link>
              </div>
            </div>

            {(place.working_hours || place.phone) && (
              <div
                style={{ color: 'var(--text-muted)' }}
                className="flex items-center justify-between text-[11px] font-medium"
              >
                {place.working_hours && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                    {place.working_hours}
                  </span>
                )}
                {place.phone && (
                  <a
                    href={`tel:${place.phone}`}
                    className="flex items-center gap-1 font-mono hover:underline"
                    style={{ color: 'var(--brand-blue)' }}
                    dir="ltr"
                  >
                    <Phone className="w-3 h-3" strokeWidth={2.2} />
                    {place.phone}
                  </a>
                )}
              </div>
            )}
          </div>

          {squareAd && (
            <div
              style={{
                backgroundColor: '#FAF8F4',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="rounded-2xl border overflow-hidden"
            >
              {squareAd.media_type !== 'none' && squareAd.media_url && (
                <div className="relative aspect-square bg-black/5">
                  {squareAd.media_type === 'video' ? (
                    <video
                      src={squareAd.media_url}
                      muted
                      playsInline
                      loop
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={squareAd.media_url}
                      alt={squareAd.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span
                    style={{ backgroundColor: '#D2F865', color: '#111827' }}
                    className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold shadow-sm"
                  >
                    إعلان مدفوع • لاقيها
                  </span>
                </div>
              )}
              <div className="p-4 space-y-2.5">
                {squareAd.media_type === 'none' && (
                  <span
                    style={{ backgroundColor: '#D2F865', color: '#111827' }}
                    className="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold"
                  >
                    إعلان مدفوع • لاقيها
                  </span>
                )}
                <h4 className="text-[14.5px] font-extrabold leading-snug">{squareAd.title}</h4>
                {squareAd.subtitle && (
                  <p style={{ color: 'var(--text-muted)' }} className="text-[12px] font-medium">
                    {squareAd.subtitle}
                  </p>
                )}
                {squareAd.cta_url && (
                  <a
                    href={squareAd.cta_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
                    className="w-full py-2.5 rounded-xl text-[12.5px] font-extrabold flex items-center justify-center gap-1.5 hover:opacity-90 transition"
                  >
                    <span>{squareAd.cta_label || 'اكتشف المزيد'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
          </Fragment>
        );
      })}

      {hasMore && (
        <button
          type="button"
          onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          className="laq-btn-soft w-full py-2.5 text-[12px] font-extrabold cursor-pointer"
        >
          عرض المزيد ({places.length - visibleCount} مكان إضافي)
        </button>
      )}
    </div>
  );
}
