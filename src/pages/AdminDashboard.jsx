import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, FolderPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { role } = useAuth();

  const [pendingPlaces, setPendingPlaces] = useState([]);
  const [categories, setCategories] = useState([]);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrMsg('');
    try {
      const [{ data: places, error: pErr }, { data: cats, error: cErr }] = await Promise.all([
        supabase
          .from('places')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name_ar'),
      ]);

      if (pErr) throw pErr;
      if (cErr) throw cErr;

      setPendingPlaces(places || []);
      setCategories(cats || []);
    } catch (err) {
      setErrMsg(err.message || 'تعذر تحميل بيانات الإدارة');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role === 'admin') {
      loadAdminData();
    }
  }, [role, loadAdminData]);

  const handleStatusChange = async (placeId, nextStatus) => {
    const { error } = await supabase
      .from('places')
      .update({ status: nextStatus })
      .eq('id', placeId);
    if (!error) {
      setPendingPlaces((prev) => prev.filter((item) => item.id !== placeId));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!nameAr.trim() || !nameEn.trim()) return;
    setErrMsg('');

    const { error } = await supabase.from('categories').insert({
      name_ar: nameAr.trim(),
      name_en: nameEn.trim(),
    });

    if (error) {
      setErrMsg(error.message);
    } else {
      setNameAr('');
      setNameEn('');
      await loadAdminData();
    }
  };

  if (role !== 'admin') {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 text-center space-y-2">
        <p className="text-[16px] font-bold">هذه الصفحة مخصصة للمدير فقط</p>
        <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
          يمكنك تعديل صلاحية حسابك في جدول `profiles` في Supabase إلى `admin` للاختبار.
        </p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-[20px] font-bold">لوحة تحكم المدير</h1>

      {errMsg && (
        <div
          style={{ backgroundColor: '#FF4D29', color: '#FFFFFF', borderRadius: 'var(--radius-sm)' }}
          className="p-3 text-[12px] font-semibold"
        >
          {errMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* الأماكن المعلقة للمراجعة */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="lg:col-span-8 border p-5 space-y-3"
        >
          <h2 className="text-[15px] font-bold">
            أماكن بانتظار الاعتماد ({pendingPlaces.length})
          </h2>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
              جاري التحميل...
            </p>
          ) : pendingPlaces.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
              لا توجد أماكن معلقة حالياً.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingPlaces.map((place) => (
                <div
                  key={place.id}
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}
                  className="border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <Link to={`/places/${place.id}`} className="text-[15px] font-bold hover:underline">
                      {place.name}
                    </Link>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
                      {place.address}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums" dir="ltr">
                      {place.latitude}, {place.longitude}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(place.id, 'approved')}
                      style={{
                        backgroundColor: '#D2F865',
                        color: '#111111',
                        borderRadius: 'var(--radius-sm)',
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>اعتماد</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(place.id, 'rejected')}
                      style={{
                        backgroundColor: '#FF4D29',
                        color: '#FFFFFF',
                        borderRadius: 'var(--radius-sm)',
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>رفض</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* إدارة التصنيفات */}
        <section
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="lg:col-span-4 border p-5 space-y-4"
        >
          <h2 className="text-[15px] font-bold">إضافة تصنيف</h2>

          <form onSubmit={handleAddCategory} className="space-y-2.5">
            <input
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="الاسم بالعربية (مثال: صيدليات)"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              className="w-full px-3 py-2 border text-[13px]"
            />
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Name in English (e.g. Pharmacies)"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              className="w-full px-3 py-2 border text-[13px]"
              dir="ltr"
            />
            <button
              type="submit"
              style={{
                backgroundColor: '#111111',
                color: '#D2F865',
                borderRadius: 'var(--radius-sm)',
              }}
              className="w-full py-2 flex items-center justify-center gap-1.5 text-[12px] font-semibold cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" strokeWidth={2} />
              <span>إضافة الفئة</span>
            </button>
          </form>

          <div className="space-y-1.5 pt-2 border-t border-black/10">
            <p style={{ color: 'var(--text-muted)' }} className="text-[11px] font-semibold">
              التصنيفات الحالية ({categories.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <span
                  key={c.id}
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                >
                  {c.name_ar}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}