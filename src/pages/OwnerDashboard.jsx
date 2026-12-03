import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { PlusCircle, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

function LocationPicker({ position, onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
    },
  });

  if (!position?.lat || !position?.lng) return null;
  return <Marker position={[position.lat, position.lng]} />;
}

const statusBadge = {
  pending: { text: 'قيد المراجعة', bg: 'var(--brand-sky)', color: 'var(--brand-navy)' },
  approved: { text: 'معتمد', bg: 'rgba(16, 185, 129, 0.15)', color: '#047857' },
  rejected: { text: 'مرفوض', bg: 'rgba(239, 68, 68, 0.14)', color: '#DC2626' },
};

export default function OwnerDashboard() {
  const { user, role } = useAuth();

  const [categories, setCategories] = useState([]);
  const [myPlaces, setMyPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    category_id: '',
    description: '',
    address: '',
    phone: '',
    working_hours: '',
    price_level: 'medium',
    latitude: 30.0444,
    longitude: 31.2357,
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [{ data: cats }, { data: places }] = await Promise.all([
      supabase.from('categories').select('id, name_ar').order('name_ar'),
      supabase
        .from('places')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    if (cats) {
      setCategories(cats);
      if (cats.length > 0 && !form.category_id) {
        setForm((prev) => ({ ...prev, category_id: cats[0].id }));
      }
    }
    setMyPlaces(places || []);
    setLoading(false);
  }, [user, form.category_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreatePlace = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMsg('');
    setErrMsg('');

    try {
      const { error } = await supabase.from('places').insert({
        owner_id: user.id,
        category_id: form.category_id,
        name: form.name.trim(),
        description: form.description.trim() || null,
        address: form.address.trim(),
        phone: form.phone.trim() || null,
        working_hours: form.working_hours.trim() || null,
        price_level: form.price_level,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        status: role === 'admin' ? 'approved' : 'pending',
      });

      if (error) throw error;

      setMsg(
        role === 'admin'
          ? 'تمت إضافة المكان واعتماده مباشرة.'
          : 'تم إرسال المكان بنجاح وهو الآن قيد مراجعة الإدارة.'
      );
      setForm((prev) => ({
        ...prev,
        name: '',
        description: '',
        address: '',
        phone: '',
        working_hours: '',
      }));
      await loadData();
    } catch (err) {
      setErrMsg(err.message || 'تعذر إضافة المكان');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-12 text-center text-[13.5px] font-semibold">
        يرجى{' '}
        <Link to="/auth" style={{ color: 'var(--brand-blue)' }} className="underline font-bold">
          تسجيل الدخول
        </Link>{' '}
        للوصول إلى إدارة الأماكن.
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-black">إدارة أماكني</h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium">
            أضف نشاطك أو خدمتك وحدد موقعها بدقة على الخريطة
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* نموذج إضافة مكان جديد */}
        <form onSubmit={handleCreatePlace} className="laq-card lg:col-span-7 p-5 sm:p-6 space-y-4">
          <h2 className="text-[16px] font-extrabold">إضافة مكان جديد</h2>

          {msg && (
            <div
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                borderColor: 'rgba(16, 185, 129, 0.35)',
                color: '#047857',
              }}
              className="p-3 rounded-xl border text-[12px] font-bold"
            >
              {msg}
            </div>
          )}

          {errMsg && (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                borderColor: 'rgba(239, 68, 68, 0.35)',
                color: '#DC2626',
              }}
              className="p-3 rounded-xl border text-[12px] font-bold"
            >
              {errMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-bold mb-1">اسم المكان</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: صيدلية النور"
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">التصنيف</label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                <option value="">اختر تصنيفاً</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-bold mb-1">العنوان التفصيلي</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="الشارع، المنطقة، علامة مميزة"
              className="laq-input w-full px-3 py-2 text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-bold mb-1">رقم الهاتف</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="01xxxxxxxxx"
                className="laq-input w-full px-3 py-2 text-[13px] font-mono"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">مواعيد العمل</label>
              <input
                type="text"
                value={form.working_hours}
                onChange={(e) => setForm({ ...form, working_hours: e.target.value })}
                placeholder="9 ص - 11 م"
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">مستوى الأسعار</label>
              <select
                value={form.price_level}
                onChange={(e) => setForm({ ...form, price_level: e.target.value })}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                <option value="low">اقتصادي</option>
                <option value="medium">متوسط</option>
                <option value="high">مرتفع</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-bold mb-1">الوصف</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="نبذة مختصرة عن الخدمات المتاحة..."
              className="laq-input w-full p-3 text-[13px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-bold flex items-center gap-1">
                <MapPin
                  style={{ color: 'var(--brand-blue)' }}
                  className="w-3.5 h-3.5"
                  strokeWidth={2.2}
                />
                اضغط على الخريطة لتحديد الموقع بدقة:
              </span>
              <span
                style={{ color: 'var(--text-muted)' }}
                className="font-mono tabular-nums"
                dir="ltr"
              >
                {form.latitude}, {form.longitude}
              </span>
            </div>

            <div
              style={{ borderColor: 'var(--border-subtle)' }}
              className="h-56 rounded-2xl overflow-hidden border relative z-10"
            >
              <MapContainer
                center={[form.latitude, form.longitude]}
                zoom={13}
                className="w-full h-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationPicker
                  position={{ lat: form.latitude, lng: form.longitude }}
                  onPick={({ lat, lng }) =>
                    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                />
              </MapContainer>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="laq-btn-primary w-full py-3 !rounded-2xl flex items-center justify-center gap-2 text-[13.5px] font-extrabold cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" strokeWidth={2.2} />
            <span>{saving ? 'جاري الحفظ...' : 'إرسال المكان'}</span>
          </button>
        </form>

        {/* قائمة أماكن المالك */}
        <div className="laq-card lg:col-span-5 p-5 sm:p-6 space-y-3">
          <h2 className="text-[16px] font-extrabold">أماكني المسجلة ({myPlaces.length})</h2>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
              جاري التحميل...
            </p>
          ) : myPlaces.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
              لم تقم بإضافة أي مكان بعد.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[560px] overflow-y-auto">
              {myPlaces.map((p) => {
                const badge = statusBadge[p.status] || statusBadge.pending;
                return (
                  <div key={p.id} className="laq-card-soft p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/places/${p.id}`}
                        className="text-[14px] font-extrabold hover:underline"
                      >
                        {p.name}
                      </Link>
                      <span
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                      >
                        {badge.text}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[12px] font-medium">
                      {p.address}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
