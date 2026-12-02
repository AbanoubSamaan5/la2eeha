import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, Compass, Trash2, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function Favorites() {
  const { user, loading: authLoading } = useAuth();

  const [favoritePlaces, setFavoritePlaces] = useState([]);
  const [categoriesMap, setCategoriesMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadFavorites = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const [{ data: cats }, { data: favRows, error: favError }] = await Promise.all([
        supabase.from('categories').select('id, name_ar'),
        supabase
          .from('favorites')
          .select('place_id, created_at, places(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (favError) throw favError;

      if (cats) {
        setCategoriesMap(Object.fromEntries(cats.map((c) => [c.id, c.name_ar])));
      }

      const extracted = (favRows || [])
        .map((row) => row.places)
        .filter(Boolean);

      setFavoritePlaces(extracted);
    } catch (err) {
      setErrorMsg(err.message || 'تعذر تحميل قائمة المفضلة');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadFavorites();
    }
  }, [authLoading, loadFavorites]);

  const handleRemoveFavorite = async (placeId) => {
    if (!user) return;
    setFavoritePlaces((prev) => prev.filter((p) => p.id !== placeId));

    await supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('place_id', placeId);
  };

  if (authLoading || loading) {
    return (
      <div dir="rtl" className="max-w-5xl mx-auto px-4 py-10 text-center text-[13px]">
        جاري تحميل الأماكن المحفوظة...
      </div>
    );
  }

  if (!user) {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10">
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="border p-8 text-center space-y-3"
        >
          <p className="text-[16px] font-bold">سجل الدخول لعرض قائمة المفضلة</p>
          <Link
            to="/auth"
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold"
          >
            <span>تسجيل الدخول</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold flex items-center gap-2">
            <Heart className="w-5 h-5" strokeWidth={2} />
            <span>الأماكن المحفوظة ({favoritePlaces.length})</span>
          </h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
            الأماكن والخدمات التي قمت بحفظها للوصول السريع
          </p>
        </div>

        <Link
          to="/"
          style={{
            backgroundColor: '#111111',
            color: '#D2F865',
            borderRadius: 'var(--radius-sm)',
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold"
        >
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
          <span>العودة للاستكشاف</span>
        </Link>
      </div>

      {errorMsg && (
        <div
          style={{ backgroundColor: '#FF4D29', color: '#FFFFFF', borderRadius: 'var(--radius-sm)' }}
          className="p-3 text-[12px] font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {favoritePlaces.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="border p-10 text-center space-y-3"
        >
          <p className="text-[15px] font-bold">قائمة المفضلة فارغة حالياً</p>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
            اضغط على أيقونة القلب بجانب أي مكان في الصفحة الرئيسية لحفظه هنا.
          </p>
          <Link
            to="/"
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold"
          >
            <Compass className="w-4 h-4" strokeWidth={2} />
            <span>استكشف الأماكن القريبة</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favoritePlaces.map((place) => (
            <div
              key={place.id}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
              }}
              className="border p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/places/${place.id}`}
                      className="text-[15px] font-bold hover:underline"
                    >
                      {place.name}
                    </Link>
                    {categoriesMap[place.category_id] && (
                      <span
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                        className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full border"
                      >
                        {categoriesMap[place.category_id]}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveFavorite(place.id)}
                    title="إزالة من المفضلة"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                    className="p-2 border hover:opacity-80 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>

                <p
                  style={{ color: 'var(--text-muted)' }}
                  className="text-[12px] flex items-center gap-1"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>{place.address}</span>
                </p>
              </div>

              <div
                style={{ borderColor: 'var(--border-subtle)' }}
                className="flex items-center justify-between pt-2.5 border-t text-[11px] font-semibold"
              >
                <span className="flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5" strokeWidth={2} />
                  {Number(place.avg_rating || 0).toFixed(1)} ({place.reviews_count || 0})
                </span>

                <Link
                  to={`/places/${place.id}`}
                  style={{
                    backgroundColor: '#FF4D29',
                    color: '#FFFFFF',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
                >
                  <Compass className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>عرض التفاصيل</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}