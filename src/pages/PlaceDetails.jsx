import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Clock,
  Star,
  Heart,
  Navigation,
  ArrowRight,
  Send,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
  Images,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { recordPlaceInterest } from '../hooks/useAdTargeting';
import { useAuth } from '../context/AuthContext';
import { getCategoryVisual } from '../components/home/categoryMeta';

const priceLabel = {
  low: 'اقتصادي',
  medium: 'متوسط',
  high: 'مرتفع',
};

const statusLabel = {
  pending: 'قيد المراجعة',
  approved: 'معتمد',
  rejected: 'مرفوض',
};

export default function PlaceDetails() {
  const { id } = useParams();
  const { user, role } = useAuth();

  const [place, setPlace] = useState(null);
  const [category, setCategory] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [savingReplyId, setSavingReplyId] = useState(null);

  const loadPlaceData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const { data: placeData, error: placeError } = await supabase
        .from('places')
        .select('*')
        .eq('id', id)
        .single();

      if (placeError) throw placeError;
      setPlace(placeData);
      recordPlaceInterest(placeData);

      if (placeData?.category_id) {
        const { data: catData } = await supabase
          .from('categories')
          .select('id, name_ar, name_en')
          .eq('id', placeData.category_id)
          .single();
        if (catData) setCategory(catData);
      }

      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('id, user_id, rating, comment, owner_reply, owner_replied_at, created_at, profiles(full_name)')
        .eq('place_id', id)
        .order('created_at', { ascending: false });

      setReviews(reviewsData || []);

      if (user) {
        const { data: favData } = await supabase
          .from('favorites')
          .select('place_id')
          .eq('user_id', user.id)
          .eq('place_id', id)
          .maybeSingle();
        setIsFavorite(Boolean(favData));

        const existingUserReview = (reviewsData || []).find((r) => r.user_id === user.id);
        if (existingUserReview) {
          setRating(existingUserReview.rating);
          setComment(existingUserReview.comment || '');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'تعذر تحميل بيانات المكان');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadPlaceData();
  }, [loadPlaceData]);

  const handleToggleFavorite = async () => {
    if (!user || !place) return;
    const nextState = !isFavorite;
    setIsFavorite(nextState);

    if (nextState) {
      await supabase.from('favorites').insert({ user_id: user.id, place_id: place.id });
    } else {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('place_id', place.id);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user || !place) return;
    setSubmittingReview(true);

    try {
      const existing = reviews.find((r) => r.user_id === user.id);
      if (existing) {
        const { error } = await supabase
          .from('reviews')
          .update({ rating: Number(rating), comment: comment.trim() || null })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('reviews').insert({
          user_id: user.id,
          place_id: place.id,
          rating: Number(rating),
          comment: comment.trim() || null,
        });
        if (error) throw error;
      }
      await loadPlaceData();
    } catch (err) {
      setErrorMsg(err.message || 'تعذر حفظ التقييم');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div
        dir="rtl"
        style={{ color: 'var(--text-muted)' }}
        className="max-w-4xl mx-auto px-4 py-12 text-center text-[13.5px] font-bold"
      >
        جاري تحميل تفاصيل المكان...
      </div>
    );
  }

  if (errorMsg || !place) {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <div className="laq-card p-8 text-center space-y-3">
          <p className="text-[16px] font-extrabold">{errorMsg || 'المكان غير موجود'}</p>
          <Link
            to="/"
            className="laq-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-bold"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
            <span>العودة للاستكشاف</span>
          </Link>
        </div>
      </div>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
  const catVisual = getCategoryVisual(category);
  const CatIcon = catVisual.Icon;

  return (
    <div dir="rtl" className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <Link
        to="/"
        style={{ color: 'var(--brand-navy)' }}
        className="inline-flex items-center gap-1.5 text-[13px] font-bold hover:underline"
      >
        <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
        <span>العودة إلى الخريطة والقائمة</span>
      </Link>

      {/* كارت التفاصيل الرئيسي */}
      <section className="laq-card p-5 sm:p-7 space-y-5">
        {Array.isArray(place.images) && place.images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {place.images.slice(0, 2).map((imgUrl, idx) => (
              <img
                key={idx}
                src={imgUrl}
                alt={place.name}
                style={{ borderColor: 'var(--border-subtle)' }}
                className="w-full h-52 object-cover rounded-2xl border"
              />
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span
              style={{ backgroundColor: catVisual.bg }}
              className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
            >
              <CatIcon className="w-6 h-6" strokeWidth={2.2} />
            </span>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[21px] sm:text-[23px] font-black">{place.name}</h1>
                {category?.name_ar && (
                  <span
                    style={{
                      backgroundColor: catVisual.softBg,
                      color: catVisual.color,
                    }}
                    className="px-3 py-0.5 rounded-full text-[11px] font-bold"
                  >
                    {category.name_ar}
                  </span>
                )}
                {(role === 'admin' || user?.id === place.owner_id) && (
                  <span
                    style={{
                      backgroundColor:
                        place.status === 'approved'
                          ? 'rgba(16, 185, 129, 0.15)'
                          : 'var(--brand-sky)',
                      color: place.status === 'approved' ? '#047857' : 'var(--brand-navy)',
                    }}
                    className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                  >
                    {statusLabel[place.status] || place.status}
                  </span>
                )}
              </div>

              <p
                style={{ color: 'var(--text-muted)' }}
                className="text-[13px] font-medium flex items-center gap-1.5"
              >
                <MapPin className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span>{place.address}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleToggleFavorite}
                style={{
                  backgroundColor: isFavorite ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-surface-muted)',
                  borderColor: isFavorite ? 'rgba(239, 68, 68, 0.35)' : 'var(--border-subtle)',
                  color: isFavorite ? '#EF4444' : 'var(--text-primary)',
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[12px] font-bold transition cursor-pointer"
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={2.2}
                  fill={isFavorite ? '#EF4444' : 'none'}
                />
                <span>{isFavorite ? 'محفوظ' : 'حفظ'}</span>
              </button>
            )}

            {place.phone && (
              <a
                href={`tel:${place.phone}`}
                className="laq-btn-soft flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-bold"
              >
                <Phone className="w-4 h-4" strokeWidth={2.2} />
                <span>اتصال</span>
              </a>
            )}

            <Link
              to={`/?routeTo=${place.id}`}
              className="laq-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold"
            >
              <Navigation className="w-4 h-4" strokeWidth={2.2} />
              <span>بدء الرحلة</span>
            </Link>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="laq-btn-navy flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>خرائط جوجل</span>
            </a>
          </div>
        </div>

        {/* معرض الصور التفاعلي */}
        {Array.isArray(place.images) && place.images.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-extrabold flex items-center gap-1.5">
                <Images className="w-4 h-4" style={{ color: 'var(--brand-blue)' }} />
                <span>معرض الصور ({place.images.length})</span>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {place.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`relative rounded-2xl overflow-hidden border border-black/10 group cursor-pointer ${
                    idx === 0 ? 'col-span-2 row-span-2 aspect-[16/10] sm:aspect-auto sm:h-full' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${place.name} - صورة ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {place.description && (
          <p className="text-[13.5px] leading-relaxed font-medium">{place.description}</p>
        )}

        <div
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t text-[12.5px]"
        >
          <div
            style={{ color: 'var(--text-primary)' }}
            className="flex items-center gap-1.5 font-bold tabular-nums"
          >
            <Star className="w-4 h-4" strokeWidth={2} fill="#F59E0B" color="#F59E0B" />
            <span>
              {Number(place.avg_rating || 0).toFixed(1)} ({place.reviews_count || 0} تقييم)
            </span>
          </div>

          {place.price_level && (
            <div>
              المستوى:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {priceLabel[place.price_level]}
              </strong>
            </div>
          )}

          {place.working_hours && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{place.working_hours}</span>
            </div>
          )}

          {place.phone && (
            <div className="flex items-center gap-1.5 font-mono" dir="ltr">
              <Phone className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{place.phone}</span>
            </div>
          )}
        </div>

        <p
          style={{ color: 'var(--text-muted)' }}
          className="text-[11px] font-mono tabular-nums"
          dir="ltr"
        >
          LAT: {place.latitude} | LNG: {place.longitude}
        </p>
      </section>

      {/* قسم التقييمات */}
      <section className="laq-card p-5 sm:p-7 space-y-5">
        <h2 className="text-[17px] font-extrabold">التقييمات والمراجعات ({reviews.length})</h2>

        {user ? (
          <form
            onSubmit={handleReviewSubmit}
            style={{ borderColor: 'var(--border-subtle)' }}
            className="space-y-3 pb-5 border-b"
          >
            <div className="flex items-center gap-3 flex-wrap">
              <label className="text-[12.5px] font-bold">تقييمك:</label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    aria-label={`${num} نجوم`}
                    className="p-1 cursor-pointer transition hover:scale-110"
                  >
                    <Star
                      className="w-5 h-5"
                      strokeWidth={2}
                      fill={num <= rating ? '#F59E0B' : 'none'}
                      color={num <= rating ? '#F59E0B' : 'var(--text-muted)'}
                    />
                  </button>
                ))}
              </div>
              <span
                style={{ color: 'var(--brand-navy)' }}
                className="text-[12px] font-bold tabular-nums"
              >
                {rating} من 5
              </span>
            </div>

            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="اكتب تجربتك أو ملاحظتك عن المكان..."
              className="laq-input w-full p-3 text-[13px]"
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="laq-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>{submittingReview ? 'جاري الحفظ...' : 'حفظ التقييم'}</span>
            </button>
          </form>
        ) : (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium">
            <Link
              to="/auth"
              style={{ color: 'var(--brand-blue)' }}
              className="underline font-bold"
            >
              سجل الدخول
            </Link>{' '}
            لإضافة تقييمك على هذا المكان.
          </p>
        )}

        {reviews.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
            لا توجد تقييمات حتى الآن.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => {
              const isOwner = user?.id === place.owner_id;
              const draft = replyDrafts[rev.id] ?? rev.owner_reply ?? '';
              return (
                <div key={rev.id} className="laq-card-soft p-4 space-y-2">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-extrabold">
                      {rev.profiles?.full_name || 'مستخدم'}
                    </span>
                    <span className="flex items-center gap-1 font-extrabold tabular-nums">
                      <Star className="w-3.5 h-3.5" fill="#F59E0B" color="#F59E0B" />
                      {rev.rating} / 5
                    </span>
                  </div>
                  {rev.comment && <p className="text-[12.5px] font-medium">{rev.comment}</p>}

                  {rev.owner_reply && (
                    <div
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                      className="p-3 rounded-xl border text-[12px] space-y-1"
                    >
                      <span
                        style={{ color: 'var(--brand-blue)' }}
                        className="font-extrabold text-[11px] block"
                      >
                        رد صاحب المكان:
                      </span>
                      <p className="font-medium">{rev.owner_reply}</p>
                    </div>
                  )}

                  {isOwner && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const text = (replyDrafts[rev.id] ?? '').trim();
                        if (!text) return;
                        setSavingReplyId(rev.id);
                        try {
                          const { error } = await supabase
                            .from('reviews')
                            .update({
                              owner_reply: text,
                              owner_replied_at: new Date().toISOString(),
                            })
                            .eq('id', rev.id);
                          if (error) throw error;
                          await loadPlaceData();
                        } finally {
                          setSavingReplyId(null);
                        }
                      }}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                        }
                        placeholder={rev.owner_reply ? 'تعديل الرد...' : 'اكتب رداً على هذا التقييم...'}
                        className="laq-input flex-1 px-3 py-1.5 text-[12px]"
                      />
                      <button
                        type="submit"
                        disabled={savingReplyId === rev.id}
                        className="laq-btn-primary px-3 py-1.5 text-[11.5px] font-bold cursor-pointer shrink-0"
                      >
                        {savingReplyId === rev.id ? 'جاري الحفظ...' : 'رد'}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox لمعرض الصور */}
      {lightboxIndex !== null && Array.isArray(place.images) && place.images[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[2000] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>

          {place.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev - 1 + place.images.length) % place.images.length);
                }}
                className="absolute right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                title="السابق"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev + 1) % place.images.length);
                }}
                className="absolute left-16 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                title="التالي"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={place.images[lightboxIndex]}
              alt={`${place.name} - صورة ${lightboxIndex + 1}`}
              className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <span className="text-white/80 text-[12px] font-bold tabular-nums">
              {lightboxIndex + 1} / {place.images.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
