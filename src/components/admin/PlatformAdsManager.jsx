import { useState, useEffect, useCallback } from 'react';
import { Megaphone, Trash2, Upload, ExternalLink, Power } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

export default function PlatformAdsManager({ categories = [] }) {
  const { user } = useAuth();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    placement: 'full_width_banner',
    target_category_id: '',
    cta_label: 'اكتشف المزيد',
    cta_url: '',
    priority: 10,
    days: 14,
  });
  const [mediaFile, setMediaFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const loadAds = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('platform_ads')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setAds(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  useEffect(() => {
    if (!mediaFile) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(mediaFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [mediaFile]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg('');
    setErrMsg('');
    if (!form.title.trim()) {
      setErrMsg('يرجى إدخال عنوان الإعلان.');
      return;
    }

    if (mediaFile && mediaFile.size > 20 * 1024 * 1024) {
      setErrMsg('حجم الملف يتجاوز الحد الأقصى (20MB).');
      return;
    }

    setSaving(true);
    try {
      let mediaUrl = null;
      let mediaType = 'none';

      if (mediaFile) {
        const isVideo = mediaFile.type.startsWith('video/');
        const ext = mediaFile.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const filePath = `platform/${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('place-ads')
          .upload(filePath, mediaFile, { cacheControl: '3600', upsert: false });
        if (uploadError) throw uploadError;

        const { data: publicData } = supabase.storage
          .from('place-ads')
          .getPublicUrl(filePath);

        mediaUrl = publicData.publicUrl;
        mediaType = isVideo ? 'video' : 'image';
      }

      const expiresAt = form.days
        ? new Date(Date.now() + Number(form.days) * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { error } = await supabase.from('platform_ads').insert({
        created_by: user.id,
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || null,
        media_url: mediaUrl,
        media_type: mediaType,
        cta_label: form.cta_label.trim() || 'اكتشف المزيد',
        cta_url: form.cta_url.trim() || null,
        placement: form.placement,
        target_category_id: form.target_category_id || null,
        priority: Number(form.priority) || 0,
        is_active: true,
        expires_at: expiresAt,
      });

      if (error) throw error;

      setMsg('تم إنشاء إعلان المنصة بنجاح.');
      setForm({
        title: '',
        subtitle: '',
        placement: 'full_width_banner',
        target_category_id: '',
        cta_label: 'اكتشف المزيد',
        cta_url: '',
        priority: 10,
        days: 14,
      });
      setMediaFile(null);
      await loadAds();
    } catch (err) {
      setErrMsg(err.message || 'تعذر إنشاء الإعلان.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (ad) => {
    const { error } = await supabase
      .from('platform_ads')
      .update({ is_active: !ad.is_active })
      .eq('id', ad.id);
    if (!error) {
      setAds((prev) =>
        prev.map((item) => (item.id === ad.id ? { ...item, is_active: !ad.is_active } : item))
      );
    }
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('platform_ads').delete().eq('id', id);
    if (!error) {
      setAds((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const isPreviewVideo = mediaFile?.type?.startsWith('video/');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* نموذج إنشاء إعلان منصة */}
        <form onSubmit={handleCreate} className="laq-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone style={{ color: '#FF4D29' }} className="w-5 h-5" />
            <h2 className="text-[15px] font-extrabold">إضافة إعلان منصة جديد</h2>
          </div>

          {msg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-700 text-[12px] font-bold">
              {msg}
            </div>
          )}
          {errMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 text-red-600 text-[12px] font-bold">
              {errMsg}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[12px] font-bold">عنوان الإعلان *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="مثال: خصم 30% على اشتراكات لاقيها"
              className="laq-input w-full px-3 py-2 text-[13px]"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-bold">وصف مختصر</label>
            <textarea
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              placeholder="تفاصيل العرض أو الرسالة الترويجية..."
              className="laq-input w-full px-3 py-2 text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[12px] font-bold">شكل البوكس</label>
              <select
                value={form.placement}
                onChange={(e) => setForm((p) => ({ ...p, placement: e.target.value }))}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                <option value="full_width_banner">شريط عريض (Full Width)</option>
                <option value="square_card">بطاقة مربعة (Square Card)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[12px] font-bold">التصنيف المستهدف</label>
              <select
                value={form.target_category_id}
                onChange={(e) => setForm((p) => ({ ...p, target_category_id: e.target.value }))}
                className="laq-input w-full px-3 py-2 text-[13px]"
              >
                <option value="">عام للجميع</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[12px] font-bold">نص زر الإجراء (CTA)</label>
              <input
                type="text"
                value={form.cta_label}
                onChange={(e) => setForm((p) => ({ ...p, cta_label: e.target.value }))}
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[12px] font-bold">رابط الزر (URL)</label>
              <input
                type="url"
                value={form.cta_url}
                onChange={(e) => setForm((p) => ({ ...p, cta_url: e.target.value }))}
                placeholder="https://..."
                dir="ltr"
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[12px] font-bold">الأولوية (Priority)</label>
              <input
                type="number"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[12px] font-bold">مدة الصلاحية (أيام)</label>
              <input
                type="number"
                min={1}
                value={form.days}
                onChange={(e) => setForm((p) => ({ ...p, days: e.target.value }))}
                className="laq-input w-full px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-bold">صورة أو فيديو (بحد أقصى 20MB)</label>
            <label className="laq-input flex items-center justify-center gap-2 p-3 cursor-pointer hover:bg-black/5 transition text-[12.5px] font-bold">
              <Upload className="w-4 h-4" />
              <span>{mediaFile ? mediaFile.name : 'اختر ملف صورة أو فيديو'}</span>
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
            className="w-full py-2.5 rounded-xl text-[13px] font-extrabold hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'جاري النشر...' : 'نشر إعلان المنصة'}
          </button>
        </form>

        {/* معاينة حية */}
        <div className="laq-card p-5 space-y-3">
          <h3 className="text-[14px] font-extrabold">معاينة حية</h3>
          <div
            style={{ backgroundColor: '#FAF8F4', borderColor: 'var(--border-subtle)' }}
            className={`rounded-2xl border overflow-hidden ${
              form.placement === 'square_card' ? 'max-w-[320px] mx-auto' : 'w-full'
            }`}
          >
            {previewUrl && (
              <div
                className={`bg-black/5 ${
                  form.placement === 'square_card' ? 'aspect-square' : 'aspect-video'
                }`}
              >
                {isPreviewVideo ? (
                  <video
                    src={previewUrl}
                    muted
                    playsInline
                    loop
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                )}
              </div>
            )}
            <div className="p-4 space-y-2">
              <span
                style={{ backgroundColor: '#D2F865', color: '#111827' }}
                className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold"
              >
                {form.placement === 'square_card' ? 'إعلان مدفوع • لاقيها' : 'إعلان • لاقيها'}
              </span>
              <p className="text-[15px] font-extrabold">
                {form.title || 'عنوان الإعلان سيظهر هنا'}
              </p>
              <p style={{ color: 'var(--text-muted)' }} className="text-[12px]">
                {form.subtitle || 'وصف الإعلان المختصر سيظهر هنا...'}
              </p>
              <div
                style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-extrabold"
              >
                <span>{form.cta_label || 'اكتشف المزيد'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* قائمة الإعلانات الحالية */}
      <div className="laq-card p-5 space-y-3">
        <h3 className="text-[14px] font-extrabold">إعلانات المنصة الحالية ({ads.length})</h3>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
            جاري التحميل...
          </p>
        ) : ads.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
            لا توجد إعلانات منصة حالياً.
          </p>
        ) : (
          <div className="space-y-2.5">
            {ads.map((ad) => (
              <div
                key={ad.id}
                style={{ borderColor: 'var(--border-subtle)' }}
                className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13.5px] font-extrabold truncate">{ad.title}</span>
                    <span
                      style={{
                        backgroundColor: ad.is_active ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.12)',
                        color: ad.is_active ? '#047857' : '#DC2626',
                      }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                    >
                      {ad.is_active ? 'نشط' : 'متوقف'}
                    </span>
                    <span
                      style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                    >
                      {ad.placement === 'square_card' ? 'بطاقة مربعة' : 'شريط عريض'}
                    </span>
                  </div>
                  {ad.subtitle && (
                    <p style={{ color: 'var(--text-muted)' }} className="text-[11.5px] truncate">
                      {ad.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(ad)}
                    className="laq-btn-soft px-3 py-1.5 text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{ad.is_active ? 'إيقاف' : 'تفعيل'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ad.id)}
                    className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-600 text-[11.5px] font-bold flex items-center gap-1 hover:bg-red-500/20 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
