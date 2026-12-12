import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { PlusCircle, MapPin, ImagePlus, X, Pencil, Loader2, Megaphone, Power } from 'lucide-react';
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
  const [editingPlaceId, setEditingPlaceId] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]); // { file, previewUrl }

  // إعلانات النشاط
  const [myAds, setMyAds] = useState([]);
  const [adForm, setAdForm] = useState({
    place_id: '',
    title: '',
    days: 7,
  });
  const [adFile, setAdFile] = useState(null);
  const [savingAd, setSavingAd] = useState(false);
  const [adMsg, setAdMsg] = useState('');
  const [adErrMsg, setAdErrMsg] = useState('');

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

    const [{ data: cats }, { data: places }, { data: ads }] = await Promise.all([
      supabase.from('categories').select('id, name_ar').order('name_ar'),
      supabase
        .from('places')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('place_ads')
        .select('*, places(name)')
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
    if (places?.length > 0 && !adForm.place_id) {
      setAdForm((prev) => ({ ...prev, place_id: places[0].id }));
    }
    setMyAds(ads || []);
    setLoading(false);
  }, [user, form.category_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingPlaceId(null);
    setExistingImages([]);
    newImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setNewImages([]);
    setForm((prev) => ({
      ...prev,
      name: '',
      description: '',
      address: '',
      phone: '',
      working_hours: '',
      price_level: 'medium',
      latitude: 30.0444,
      longitude: 31.2357,
    }));
  };

  const handleEditPlace = (place) => {
    setEditingPlaceId(place.id);
    setExistingImages(Array.isArray(place.images) ? place.images : []);
    newImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setNewImages([]);
    setMsg('');
    setErrMsg('');
    setForm({
      name: place.name || '',
      category_id: place.category_id || categories[0]?.id || '',
      description: place.description || '',
      address: place.address || '',
      phone: place.phone || '',
      working_hours: place.working_hours || '',
      price_level: place.price_level || 'medium',
      latitude: Number(place.latitude) || 30.0444,
      longitude: Number(place.longitude) || 31.2357,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const valid = files.filter((f) => f.type.startsWith('image/'));
    const mapped = valid.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setNewImages((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index) => {
    setNewImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const uploadPlaceImages = async () => {
    const uploadedUrls = [];
    for (const item of newImages) {
      const ext = item.file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const filePath = `${user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from('place-images')
        .upload(filePath, item.file, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage
        .from('place-images')
        .getPublicUrl(filePath);
      if (publicData?.publicUrl) {
        uploadedUrls.push(publicData.publicUrl);
      }
    }
    return [...existingImages, ...uploadedUrls];
  };

  const handleSavePlace = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMsg('');
    setErrMsg('');

    try {
      const finalImages = await uploadPlaceImages();

      const payload = {
        category_id: form.category_id,
        name: form.name.trim(),
        description: form.description.trim() || null,
        address: form.address.trim(),
        phone: form.phone.trim() || null,
        working_hours: form.working_hours.trim() || null,
        price_level: form.price_level,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        images: finalImages,
      };

      if (editingPlaceId) {
        const { error } = await supabase
          .from('places')
          .update(payload)
          .eq('id', editingPlaceId)
          .eq('owner_id', user.id);
        if (error) throw error;
        setMsg('تم تحديث بيانات المكان والصور بنجاح.');
      } else {
        const { error } = await supabase.from('places').insert({
          ...payload,
          owner_id: user.id,
          status: role === 'admin' ? 'approved' : 'pending',
        });
        if (error) throw error;
        setMsg(
          role === 'admin'
            ? 'تمت إضافة المكان واعتماده مباشرة.'
            : 'تم إرسال المكان بنجاح وهو الآن قيد مراجعة الإدارة.'
        );
      }

      resetForm();
      await loadData();
    } catch (err) {
      setErrMsg(err.message || 'تعذر حفظ بيانات المكان');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAd = async (e) => {
    e.preventDefault();
    if (!user || !adForm.place_id || !adFile) {
      setAdErrMsg('يرجى اختيار المكان وإرفاق صورة أو فيديو للإعلان.');
      return;
    }
    const isVideo = adFile.type.startsWith('video/');
    if (isVideo && adFile.size > 20 * 1024 * 1024) {
      setAdErrMsg('الحد الأقصى لحجم الفيديو هو 20 ميجابايت.');
      return;
    }

    setSavingAd(true);
    setAdMsg('');
    setAdErrMsg('');

    try {
      const ext = adFile.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const filePath = `${user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from('place-ads')
        .upload(filePath, adFile, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from('place-ads')
        .getPublicUrl(filePath);

      const expiresAt = new Date(
        Date.now() + Number(adForm.days || 7) * 24 * 60 * 60 * 1000
      ).toISOString();

      const { error } = await supabase.from('place_ads').insert({
        place_id: adForm.place_id,
        owner_id: user.id,
        title: adForm.title.trim(),
        media_url: publicData.publicUrl,
        media_type: isVideo ? 'video' : 'image',
        is_active: true,
        expires_at: expiresAt,
      });
      if (error) throw error;

      setAdMsg('تم نشر الإعلان الترويجي بنجاح.');
      setAdForm((prev) => ({ ...prev, title: '' }));
      setAdFile(null);
      await loadData();
    } catch (err) {
      setAdErrMsg(err.message || 'تعذر نشر الإعلان');
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleAd = async (ad) => {
    const { error } = await supabase
      .from('place_ads')
      .update({ is_active: !ad.is_active })
      .eq('id', ad.id)
      .eq('owner_id', user.id);
    if (!error) {
      setMyAds((prev) =>
        prev.map((item) => (item.id === ad.id ? { ...item, is_active: !ad.is_active } : item))
      );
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
        {/* نموذج إضافة / تعديل مكان */}
        <form onSubmit={handleSavePlace} className="laq-card lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-extrabold">
              {editingPlaceId ? 'تعديل بيانات المكان' : 'إضافة مكان جديد'}
            </h2>
            {editingPlaceId && (
              <button
                type="button"
                onClick={resetForm}
                style={{ color: 'var(--text-muted)' }}
                className="text-[12px] font-bold hover:underline cursor-pointer"
              >
                إلغاء التعديل
              </button>
            )}
          </div>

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

          {/* معرض صور المكان */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[12px] font-bold">صور المكان (اختياري)</label>
              <span style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                الصورة الأولى ستظهر كصورة رئيسية
              </span>
            </div>

            <label
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
              }}
              className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed rounded-2xl p-4 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <ImagePlus style={{ color: 'var(--brand-blue)' }} className="w-6 h-6" strokeWidth={2} />
              <span className="text-[12px] font-bold">اضغط لاختيار صور متعددة</span>
              <span style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                PNG, JPG, WEBP
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>

            {(existingImages.length > 0 || newImages.length > 0) && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                {existingImages.map((url, idx) => (
                  <div
                    key={`existing-${idx}`}
                    className="relative group rounded-xl overflow-hidden aspect-square border border-black/10"
                  >
                    <img src={url} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer"
                      title="حذف الصورة"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {newImages.map((item, idx) => (
                  <div
                    key={`new-${idx}`}
                    className="relative group rounded-xl overflow-hidden aspect-square border border-black/10"
                  >
                    <img
                      src={item.previewUrl}
                      alt={`صورة جديدة ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewImage(idx)}
                      className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer"
                      title="إزالة"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="laq-btn-primary w-full py-3 !rounded-2xl flex items-center justify-center gap-2 text-[13.5px] font-extrabold cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
            ) : (
              <PlusCircle className="w-4 h-4" strokeWidth={2.2} />
            )}
            <span>
              {saving
                ? 'جاري الحفظ...'
                : editingPlaceId
                  ? 'حفظ التعديلات'
                  : 'إرسال المكان'}
            </span>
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
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditPlace(p)}
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                          className="px-2 py-0.5 rounded-lg border text-[10.5px] font-bold flex items-center gap-1 hover:opacity-80 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                        <span
                          style={{ backgroundColor: badge.bg, color: badge.color }}
                          className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                        >
                          {badge.text}
                        </span>
                      </div>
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

      {/* قسم الإعلانات الترويجية */}
      <section className="laq-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone style={{ color: '#FF4D29' }} className="w-5 h-5" />
            <h2 className="text-[17px] font-extrabold">الإعلانات الترويجية للأماكن</h2>
          </div>
          <span
            style={{ backgroundColor: '#D2F865', color: '#111827' }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold"
          >
            {myAds.length} إعلان
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateAd} className="lg:col-span-5 space-y-3.5 laq-card-soft p-4">
            <h3 className="text-[14px] font-extrabold">إنشاء إعلان جديد</h3>

            {adMsg && (
              <div
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                  color: '#047857',
                }}
                className="p-2.5 rounded-xl border text-[12px] font-bold"
              >
                {adMsg}
              </div>
            )}

            {adErrMsg && (
              <div
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  borderColor: 'rgba(239, 68, 68, 0.3)',
                  color: '#DC2626',
                }}
                className="p-2.5 rounded-xl border text-[12px] font-bold"
              >
                {adErrMsg}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-bold mb-1">اختر المكان *</label>
              <select
                required
                value={adForm.place_id}
                onChange={(e) => setAdForm({ ...adForm, place_id: e.target.value })}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                {myPlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">عنوان العرض / الإعلان *</label>
              <input
                type="text"
                required
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                placeholder="مثال: خصم 20% بمناسبة الافتتاح"
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">مدة الصلاحية</label>
              <select
                value={adForm.days}
                onChange={(e) => setAdForm({ ...adForm, days: Number(e.target.value) })}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                <option value={3}>3 أيام</option>
                <option value={7}>7 أيام</option>
                <option value={14}>14 يوم</option>
                <option value={30}>30 يوم</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">
                صورة أو فيديو الإعلان (بحد أقصى 20MB للفيديو) *
              </label>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => setAdFile(e.target.files?.[0] || null)}
                className="laq-input w-full px-3 py-2 text-[12px]"
              />
            </div>

            <button
              type="submit"
              disabled={savingAd || myPlaces.length === 0}
              className="laq-btn-primary w-full py-2.5 !rounded-xl flex items-center justify-center gap-2 text-[13px] font-extrabold cursor-pointer"
            >
              {savingAd ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Megaphone className="w-4 h-4" />
              )}
              <span>{savingAd ? 'جاري النشر...' : 'نشر الإعلان'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {myAds.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
                لم تقم بنشر أي إعلانات ترويجية بعد.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myAds.map((ad) => (
                  <div key={ad.id} className="laq-card-soft p-3 space-y-2.5">
                    <div className="rounded-xl overflow-hidden aspect-video bg-black/5">
                      {ad.media_type === 'video' ? (
                        <video src={ad.media_url} controls className="w-full h-full object-cover" />
                      ) : (
                        <img
                          src={ad.media_url}
                          alt={ad.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-extrabold truncate">{ad.title}</p>
                        <button
                          type="button"
                          onClick={() => handleToggleAd(ad)}
                          style={{
                            backgroundColor: ad.is_active
                              ? 'rgba(16, 185, 129, 0.15)'
                              : 'rgba(107, 114, 128, 0.15)',
                            color: ad.is_active ? '#047857' : '#4B5563',
                          }}
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Power className="w-3 h-3" />
                          <span>{ad.is_active ? 'نشط' : 'معطل'}</span>
                        </button>
                      </div>
                      <p style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                        {ad.places?.name || 'مكان'} • ينتهي:{' '}
                        {ad.expires_at
                          ? new Date(ad.expires_at).toLocaleDateString('ar-EG')
                          : 'غير محدد'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
