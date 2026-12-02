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
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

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
  const [categoryName, setCategoryName] = useState('');
  const [reviews, setReviews] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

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

      if (placeData?.category_id) {
        const { data: catData } = await supabase
          .from('categories')
          .select('name_ar')
          .eq('id', placeData.category_id)
          .single();
        if (catData?.name_ar) setCategoryName(catData.name_ar);
      }

      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('id, user_id, rating, comment, created_at, profiles(full_name)')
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
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 text-center text-[13px]">
        جاري تحميل تفاصيل المكان...
      </div>
    );
  }

  if (errorMsg || !place) {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="border p-6 text-center space-y-3"
        >
          <p className="text-[16px] font-bold">{errorMsg || 'المكان غير موجود'}</p>
          <Link
            to="/"
            style={{ backgroundColor: '#111111', color: '#D2F865', borderRadius: 'var(--radius-sm)' }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
            <span>العودة للاستكشاف</span>
          </Link>
        </div>
      </div>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  return (
    <div dir="rtl" className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <Link
        to="/"
        style={{ color: 'var(--text-muted)' }}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold hover:underline"
      >
        <ArrowRight className="w-4 h-4" strokeWidth={2} />
        <span>العودة إلى الخريطة والقائمة</span>
      </Link>

      {/* كارت التفاصيل الرئيسي بـ 24px */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}
        className="border p-5 sm:p-6 space-y-5"
      >
        {Array.isArray(place.images) && place.images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {place.images.slice(0, 2).map((imgUrl, idx) => (
              <img
                key={idx}
                src={imgUrl}
                alt={place.name}
                style={{ borderRadius: 'var(--radius-md)' }}
                className="w-full h-48 object-cover border border-black/10"
              />
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[20px] font-bold">{place.name}</h1>
              {categoryName && (
                <span
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="px-3 py-0.5 rounded-full text-[11px] font-semibold border"
                >
                  {categoryName}
                </span>
              )}
              {(role === 'admin' || user?.id === place.owner_id) && (
                <span
                  style={{
                    backgroundColor: place.status === 'approved' ? '#D2F865' : 'var(--bg-canvas)',
                    color: '#111111',
                  }}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                >
                  {statusLabel[place.status] || place.status}
                </span>
              )}
            </div>

            <p style={{ color: 'var(--text-muted)' }} className="text-[12px] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{place.address}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleToggleFavorite}
                style={{
                  backgroundColor: isFavorite ? '#D2F865' : 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 border text-[12px] font-semibold transition cursor-pointer"
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={2}
                  fill={isFavorite ? '#111111' : 'none'}
                />
                <span>{isFavorite ? 'محفوظ' : 'حفظ'}</span>
              </button>
            )}

            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: '#FF4D29',
                color: '#FFFFFF',
                borderRadius: 'var(--radius-sm)',
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold transition"
            >
              <Navigation className="w-4 h-4" strokeWidth={2} />
              <span>فتح الاتجاهات</span>
            </a>
          </div>
        </div>

        {place.description && (
          <p className="text-[13px] leading-relaxed">{place.description}</p>
        )}

        <div
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t text-[12px]"
        >
          <div className="flex items-center gap-1.5 font-semibold text-[#111111] tabular-nums">
            <Star className="w-4 h-4" strokeWidth={2} />
            <span>
              {Number(place.avg_rating || 0).toFixed(1)} ({place.reviews_count || 0} تقييم)
            </span>
          </div>

          {place.price_level && (
            <div>
              المستوى: <strong className="text-[#111111]">{priceLabel[place.price_level]}</strong>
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

        <p style={{ color: 'var(--text-muted)' }} className="text-[11px] font-mono tabular-nums" dir="ltr">
          LAT: {place.latitude} | LNG: {place.longitude}
        </p>
      </section>

      {/* قسم التقييمات */}
      <section
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}
        className="border p-5 sm:p-6 space-y-5"
      >
        <h2 className="text-[16px] font-bold">التقييمات والمراجعات ({reviews.length})</h2>

        {user ? (
          <form onSubmit={handleReviewSubmit} className="space-y-3 pb-4 border-b border-black/10">
            <div className="flex items-center gap-3">
              <label className="text-[12px] font-semibold">تقييمك:</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="border px-3 py-1.5 text-[12px] font-semibold tabular-nums"
              >
                {[5, 4, 3, 2, 1].map((num) => (
                  <option key={num} value={num}>
                    {num} من 5
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="اكتب تجربتك أو ملاحظتك عن المكان..."
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
              }}
              className="w-full p-3 border text-[13px] focus:outline-none"
            />

            <button
              type="submit"
              disabled={submittingReview}
              style={{
                backgroundColor: '#111111',
                color: '#D2F865',
                borderRadius: 'var(--radius-sm)',
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{submittingReview ? 'جاري الحفظ...' : 'حفظ التقييم'}</span>
            </button>
          </form>
        ) : (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
            <Link to="/auth" className="underline font-semibold text-[#111111]">
              سجل الدخول
            </Link>{' '}
            لإضافة تقييمك على هذا المكان.
          </p>
        )}

        {reviews.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
            لا توجد تقييمات حتى الآن.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                }}
                className="border p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-bold">
                    {rev.profiles?.full_name || 'مستخدم'}
                  </span>
                  <span className="font-bold tabular-nums">{rev.rating} / 5</span>
                </div>
                {rev.comment && <p className="text-[12px]">{rev.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}