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
  pending: { text: 'قيد المراجعة', bg: '#FAF8F4', color: '#625E57' },
  approved: { text: 'معتمد', bg: '#D2F865', color: '#111111' },
  rejected: { text: 'مرفوض', bg: '#FF4D29', color: '#FFFFFF' },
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
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 text-center text-[13px]">
        يرجى{' '}
        <Link to="/auth" className="underline font-bold">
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
          <h1 className="text-[20px] font-bold">إدارة أماكني</h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
            أضف نشاطك أو خدمتك وحدد موقعها بدقة على الخريطة
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* نموذج إضافة مكان جديد */}
        <form
          onSubmit={handleCreatePlace}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="lg:col-span-7 border p-5 space-y-4"
        >
          <h2 className="text-[15px] font-bold">إضافة مكان جديد</h2>

          {msg && (
            <div
              style={{ backgroundColor: '#D2F865', color: '#111111', borderRadius: 'var(--radius-sm)' }}
              className="p-3 text-[12px] font-semibold"
            >
              {msg}
            </div>
          )}

          {errMsg && (
            <div
              style={{ backgroundColor: '#FF4D29', color: '#FFFFFF', borderRadius: 'var(--radius-sm)' }}
              className="p-3 text-[12px] font-semibold"
            >
              {errMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">اسم المكان</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: صيدلية النور"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full px-3 py-2 border text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">التصنيف</label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full px-3 py-2 border text-[13px]"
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
            <label className="block text-[11px] font-semibold mb-1">العنوان التفصيلي</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="الشارع، المنطقة، علامة مميزة"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              className="w-full px-3 py-2 border text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">رقم الهاتف</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="01xxxxxxxxx"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full px-3 py-2 border text-[13px] font-mono"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">مواعيد العمل</label>
              <input
                type="text"
                value={form.working_hours}
                onChange={(e) => setForm({ ...form, working_hours: e.target.value })}
                placeholder="9 ص - 11 م"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full px-3 py-2 border text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">مستوى الأسعار</label>
              <select
                value={form.price_level}
                onChange={(e) => setForm({ ...form, price_level: e.target.value })}
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full px-3 py-2 border text-[13px]"
              >
                <option value="low">اقتصادي</option>
                <option value="medium">متوسط</option>
                <option value="high">مرتفع</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">الوصف</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="نبذة مختصرة عن الخدمات المتاحة..."
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              className="w-full p-3 border text-[13px]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" strokeWidth={2} />
                اضغط على الخريطة لتحديد الموقع بدقة:
              </span>
              <span className="font-mono tabular-nums" dir="ltr">
                {form.latitude}, {form.longitude}
              </span>
            </div>

            <div className="h-56 rounded-2xl overflow-hidden border border-black/10 relative z-10">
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
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="w-full py-2.5 flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" strokeWidth={2} />
            <span>{saving ? 'جاري الحفظ...' : 'إرسال المكان'}</span>
          </button>
        </form>

        {/* قائمة أماكن المالك */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="lg:col-span-5 border p-5 space-y-3"
        >
          <h2 className="text-[15px] font-bold">أماكني المسجلة ({myPlaces.length})</h2>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
              جاري التحميل...
            </p>
          ) : myPlaces.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
              لم تقم بإضافة أي مكان بعد.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
              {myPlaces.map((p) => {
                const badge = statusBadge[p.status] || statusBadge.pending;
                return (
                  <div
                    key={p.id}
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                    }}
                    className="border p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/places/${p.id}`} className="text-[14px] font-bold hover:underline">
                        {p.name}
                      </Link>
                      <span
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                      >
                        {badge.text}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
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