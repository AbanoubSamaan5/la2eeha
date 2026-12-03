import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, Compass, Trash2, ArrowRight, Navigation } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { getCategoryVisual } from '../components/home/categoryMeta';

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
        supabase.from('categories').select('id, name_ar, name_en'),
        supabase
          .from('favorites')
          .select('place_id, created_at, places(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (favError) throw favError;

      if (cats) {
        setCategoriesMap(Object.fromEntries(cats.map((c) => [c.id, c])));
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
      <div
        dir="rtl"
        style={{ color: 'var(--text-muted)' }}
        className="max-w-5xl mx-auto px-4 py-12 text-center text-[13.5px] font-bold"
      >
        جاري تحميل الأماكن المحفوظة...
      </div>
    );
  }

  if (!user) {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10">
        <div className="laq-card p-8 text-center space-y-3">
          <p className="text-[16px] font-extrabold">سجل الدخول لعرض قائمة المفضلة</p>
          <Link
            to="/auth"
            className="laq-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-[12.5px] font-bold"
          >
            <span>تسجيل الدخول</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-black flex items-center gap-2">
            <Heart className="w-5 h-5" strokeWidth={2.2} fill="#EF4444" color="#EF4444" />
            <span>الأماكن المحفوظة ({favoritePlaces.length})</span>
          </h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium">
            الأماكن والخدمات التي قمت بحفظها للوصول السريع
          </p>
        </div>

        <Link
          to="/"
          className="laq-btn-navy inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold"
        >
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>العودة للاستكشاف</span>
        </Link>
      </div>

      {errorMsg && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            borderColor: 'rgba(239, 68, 68, 0.35)',
            color: '#DC2626',
          }}
          className="p-3.5 rounded-2xl border text-[12px] font-bold"
        >
          {errorMsg}
        </div>
      )}

      {favoritePlaces.length === 0 ? (
        <div className="laq-card p-10 text-center space-y-3">
          <p className="text-[16px] font-extrabold">قائمة المفضلة فارغة حالياً</p>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium">
            اضغط على أيقونة القلب بجانب أي مكان في الصفحة الرئيسية لحفظه هنا.
          </p>
          <Link
            to="/"
            className="laq-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-[12.5px] font-bold"
          >
            <Compass className="w-4 h-4" strokeWidth={2.2} />
            <span>استكشف الأماكن القريبة</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favoritePlaces.map((place) => {
            const cat = categoriesMap[place.category_id];
            const catVisual = getCategoryVisual(cat);
            const CatIcon = catVisual.Icon;

            return (
              <div
                key={place.id}
                className="laq-card !rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        style={{ backgroundColor: catVisual.bg }}
                        className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <CatIcon className="w-5 h-5" strokeWidth={2.2} />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to={`/places/${place.id}`}
                            className="text-[15px] font-extrabold hover:underline"
                          >
                            {place.name}
                          </Link>
                          {cat?.name_ar && (
                            <span
                              style={{
                                backgroundColor: catVisual.softBg,
                                color: catVisual.color,
                              }}
                              className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full"
                            >
                              {cat.name_ar}
                            </span>
                          )}
                        </div>

                        <p
                          style={{ color: 'var(--text-muted)' }}
                          className="text-[12px] font-medium flex items-center gap-1"
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                          <span>{place.address}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(place.id)}
                      title="إزالة من المفضلة"
                      style={{
                        backgroundColor: 'var(--bg-surface-muted)',
                        borderColor: 'var(--border-subtle)',
                        color: '#EF4444',
                      }}
                      className="p-2 rounded-xl border hover:opacity-80 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                <div
                  style={{ borderColor: 'var(--border-subtle)' }}
                  className="flex items-center justify-between pt-3 border-t text-[11.5px] font-bold gap-2"
                >
                  <span className="flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5" fill="#F59E0B" color="#F59E0B" />
                    {Number(place.avg_rating || 0).toFixed(1)} ({place.reviews_count || 0})
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/?routeTo=${place.id}`}
                      className="laq-btn-primary flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold"
                    >
                      <Navigation className="w-3.5 h-3.5" strokeWidth={2.2} />
                      <span>اتجاهات</span>
                    </Link>

                    <Link
                      to={`/places/${place.id}`}
                      className="laq-btn-soft flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold"
                    >
                      <Compass className="w-3.5 h-3.5" strokeWidth={2.2} />
                      <span>التفاصيل</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
