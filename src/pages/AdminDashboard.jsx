import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  X,
  FolderPlus,
  Pencil,
  Trash2,
  ArrowLeftRight,
  Search,
  Layers,
  MapPin,
  Save,
  Eye,
  Megaphone,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import PlatformAdsManager from '../components/admin/PlatformAdsManager';
import {
  CATEGORY_ICON_OPTIONS,
  CATEGORY_COLOR_OPTIONS,
  getCategoryVisual,
  saveCategoryOverride,
  removeCategoryOverride,
} from '../components/home/categoryMeta';

const STATUS_META = {
  pending: { label: 'قيد المراجعة', bg: 'var(--brand-sky)', color: 'var(--brand-navy)' },
  approved: { label: 'معتمد', bg: 'rgba(16, 185, 129, 0.15)', color: '#047857' },
  rejected: { label: 'مرفوض', bg: 'rgba(239, 68, 68, 0.14)', color: '#DC2626' },
};

function CategoryStylePicker({ iconKey, colorHex, onIconChange, onColorChange, previewName }) {
  const activeIconObj =
    CATEGORY_ICON_OPTIONS.find((item) => item.key === iconKey) || CATEGORY_ICON_OPTIONS[0];
  const PreviewIcon = activeIconObj.Icon;

  return (
    <div className="space-y-3">
      {/* معاينة حية */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface-muted)',
          borderColor: 'var(--border-subtle)',
        }}
        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border"
      >
        <span style={{ color: 'var(--text-muted)' }} className="text-[11px] font-bold">
          معاينة الأيقونة:
        </span>
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: colorHex }}
            className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
          >
            <PreviewIcon className="w-4 h-4" strokeWidth={2.3} />
          </span>
          <span className="text-[12px] font-extrabold">{previewName || 'اسم التصنيف'}</span>
        </div>
      </div>

      {/* اختيار الأيقونة */}
      <div className="space-y-1.5">
        <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] font-bold">
          اختر الأيقونة
        </span>
        <div className="grid grid-cols-6 gap-1.5">
          {CATEGORY_ICON_OPTIONS.map(({ key, label, Icon }) => {
            const active = key === iconKey;
            return (
              <button
                key={key}
                type="button"
                title={label}
                onClick={() => onIconChange(key)}
                style={
                  active
                    ? {
                        backgroundColor: colorHex,
                        color: '#FFFFFF',
                        borderColor: colorHex,
                      }
                    : {
                        backgroundColor: 'var(--bg-surface-muted)',
                        color: 'var(--text-primary)',
                        borderColor: 'var(--border-subtle)',
                      }
                }
                className="h-9 rounded-xl border flex items-center justify-center transition cursor-pointer hover:opacity-90"
              >
                <Icon className="w-4 h-4" strokeWidth={2.2} />
              </button>
            );
          })}
        </div>
      </div>

      {/* اختيار اللون */}
      <div className="space-y-1.5">
        <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] font-bold">
          اختر اللون
        </span>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_COLOR_OPTIONS.map(({ hex, label }) => {
            const active = hex.toLowerCase() === colorHex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => onColorChange(hex)}
                style={{
                  backgroundColor: hex,
                  boxShadow: active ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${hex}` : 'none',
                }}
                className="w-6 h-6 rounded-full transition cursor-pointer"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { role } = useAuth();

  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'places'
  const [places, setPlaces] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [errMsg, setErrMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // نموذج إضافة تصنيف
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [newIconKey, setNewIconKey] = useState('sparkles');
  const [newColorHex, setNewColorHex] = useState('#1A75FF');
  const [creatingCat, setCreatingCat] = useState(false);

  // بحث وتعديل ونقل وحذف التصنيفات
  const [catSearch, setCatSearch] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editForm, setEditForm] = useState({
    name_ar: '',
    name_en: '',
    iconKey: 'sparkles',
    colorHex: '#1A75FF',
  });
  const [movingCatId, setMovingCatId] = useState(null);
  const [moveTargetId, setMoveTargetId] = useState('');
  const [deletingCatId, setDeletingCatId] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState('');

  // فلاتر تبويب الأماكن
  const [placeStatusFilter, setPlaceStatusFilter] = useState('pending');
  const [placeCatFilter, setPlaceCatFilter] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');

  const fetchAllAdminData = useCallback(async () => {
    const [{ data: placesData, error: pErr }, { data: catsData, error: cErr }] = await Promise.all([
      supabase.from('places').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name_ar'),
    ]);

    if (pErr) throw pErr;
    if (cErr) throw cErr;

    return {
      placesData: placesData || [],
      catsData: catsData || [],
    };
  }, []);

  useEffect(() => {
    if (role !== 'admin') return;
    let cancelled = false;

    fetchAllAdminData()
      .then(({ placesData, catsData }) => {
        if (cancelled) return;
        setPlaces(placesData);
        setCategories(catsData);
      })
      .catch((err) => {
        if (!cancelled) setErrMsg(err.message || 'تعذر تحميل بيانات الإدارة');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [role, fetchAllAdminData]);

  const reloadAdminData = async () => {
    try {
      const { placesData, catsData } = await fetchAllAdminData();
      setPlaces(placesData);
      setCategories(catsData);
    } catch (err) {
      setErrMsg(err.message || 'تعذر تحديث البيانات');
    }
  };

  // اكتشاف إن كان جدول categories يحتوي على أعمدة icon / color
  const supportsDbStyleCols = useMemo(() => {
    if (categories.length === 0) return false;
    const sample = categories[0];
    return Object.hasOwn(sample, 'icon') && Object.hasOwn(sample, 'color');
  }, [categories]);

  const placesCountByCat = useMemo(() => {
    const counts = {};
    for (const p of places) {
      if (!p.category_id) continue;
      if (!counts[p.category_id]) {
        counts[p.category_id] = { total: 0, approved: 0, pending: 0 };
      }
      counts[p.category_id].total += 1;
      if (p.status === 'approved') counts[p.category_id].approved += 1;
      if (p.status === 'pending') counts[p.category_id].pending += 1;
    }
    return counts;
  }, [places]);

  const pendingCount = useMemo(
    () => places.filter((p) => p.status === 'pending').length,
    [places]
  );

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name_ar?.toLowerCase().includes(q) || c.name_en?.toLowerCase().includes(q)
    );
  }, [categories, catSearch]);

  const filteredPlaces = useMemo(() => {
    const q = placeSearch.trim().toLowerCase();
    return places.filter((p) => {
      if (placeStatusFilter !== 'all' && p.status !== placeStatusFilter) return false;
      if (placeCatFilter && String(p.category_id) !== String(placeCatFilter)) return false;
      if (q) {
        const matchName = p.name?.toLowerCase().includes(q);
        const matchAddr = p.address?.toLowerCase().includes(q);
        if (!matchName && !matchAddr) return false;
      }
      return true;
    });
  }, [places, placeStatusFilter, placeCatFilter, placeSearch]);

  const showSuccess = (text) => {
    setErrMsg('');
    setSuccessMsg(text);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const ar = nameAr.trim();
    const en = nameEn.trim();
    if (!ar || !en) return;

    const duplicate = categories.some(
      (c) =>
        c.name_ar?.trim().toLowerCase() === ar.toLowerCase() ||
        c.name_en?.trim().toLowerCase() === en.toLowerCase()
    );
    if (duplicate) {
      setErrMsg('يوجد تصنيف بنفس الاسم بالفعل.');
      return;
    }

    setCreatingCat(true);
    setErrMsg('');
    setSuccessMsg('');

    try {
      const payload = { name_ar: ar, name_en: en };
      if (supportsDbStyleCols) {
        payload.icon = newIconKey;
        payload.color = newColorHex;
      }

      const { data: inserted, error } = await supabase
        .from('categories')
        .insert(payload)
        .select('*')
        .single();

      if (error) throw error;

      if (inserted?.id) {
        saveCategoryOverride(inserted.id, { iconKey: newIconKey, colorHex: newColorHex });
      }

      setNameAr('');
      setNameEn('');
      setNewIconKey('sparkles');
      setNewColorHex('#1A75FF');
      await reloadAdminData();
      showSuccess(`تمت إضافة تصنيف "${ar}" بنجاح.`);
    } catch (err) {
      setErrMsg(err.message || 'تعذر إضافة التصنيف');
    } finally {
      setCreatingCat(false);
    }
  };

  const startEditingCategory = (cat) => {
    const visual = getCategoryVisual(cat);
    setMovingCatId(null);
    setDeletingCatId(null);
    setEditingCatId(cat.id);
    setEditForm({
      name_ar: cat.name_ar || '',
      name_en: cat.name_en || '',
      iconKey: visual.iconKey,
      colorHex: visual.bg,
    });
  };

  const handleSaveCategoryEdit = async (e) => {
    e.preventDefault();
    if (!editingCatId) return;
    const ar = editForm.name_ar.trim();
    const en = editForm.name_en.trim();
    if (!ar || !en) return;

    setBusyId(editingCatId);
    setErrMsg('');
    setSuccessMsg('');

    try {
      const payload = { name_ar: ar, name_en: en };
      if (supportsDbStyleCols) {
        payload.icon = editForm.iconKey;
        payload.color = editForm.colorHex;
      }

      const { error } = await supabase
        .from('categories')
        .update(payload)
        .eq('id', editingCatId);

      if (error) throw error;

      saveCategoryOverride(editingCatId, {
        iconKey: editForm.iconKey,
        colorHex: editForm.colorHex,
      });

      setEditingCatId(null);
      await reloadAdminData();
      showSuccess(`تم تحديث تصنيف "${ar}" بنجاح.`);
    } catch (err) {
      setErrMsg(err.message || 'تعذر تعديل التصنيف');
    } finally {
      setBusyId(null);
    }
  };

  const startMovingCategoryPlaces = (catId) => {
    const firstOther = categories.find((c) => c.id !== catId);
    setEditingCatId(null);
    setDeletingCatId(null);
    setMovingCatId(catId);
    setMoveTargetId(firstOther ? firstOther.id : '');
  };

  const handleMoveCategoryPlaces = async (sourceCatId) => {
    if (!moveTargetId || moveTargetId === sourceCatId) return;
    setBusyId(sourceCatId);
    setErrMsg('');
    setSuccessMsg('');

    try {
      const { error } = await supabase
        .from('places')
        .update({ category_id: moveTargetId })
        .eq('category_id', sourceCatId);

      if (error) throw error;

      setMovingCatId(null);
      await reloadAdminData();
      showSuccess('تم نقل جميع الأماكن إلى التصنيف المحدد.');
    } catch (err) {
      setErrMsg(err.message || 'تعذر نقل الأماكن');
    } finally {
      setBusyId(null);
    }
  };

  const startDeletingCategory = (catId) => {
    const firstOther = categories.find((c) => c.id !== catId);
    setEditingCatId(null);
    setMovingCatId(null);
    setDeletingCatId(catId);
    setDeleteTargetId(firstOther ? firstOther.id : '');
  };

  const handleDeleteCategory = async (cat) => {
    const count = placesCountByCat[cat.id]?.total || 0;
    if (count > 0 && !deleteTargetId) {
      setErrMsg('يرجى اختيار تصنيف بديل لنقل الأماكن إليه قبل الحذف.');
      return;
    }

    setBusyId(cat.id);
    setErrMsg('');
    setSuccessMsg('');

    try {
      if (count > 0 && deleteTargetId) {
        const { error: moveErr } = await supabase
          .from('places')
          .update({ category_id: deleteTargetId })
          .eq('category_id', cat.id);
        if (moveErr) throw moveErr;
      }

      const { error: delErr } = await supabase.from('categories').delete().eq('id', cat.id);
      if (delErr) throw delErr;

      removeCategoryOverride(cat.id);
      setDeletingCatId(null);
      await reloadAdminData();
      showSuccess(`تم حذف تصنيف "${cat.name_ar}" بنجاح.`);
    } catch (err) {
      setErrMsg(err.message || 'تعذر حذف التصنيف (تأكد من صلاحيات الحذف في Supabase).');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (placeId, nextStatus) => {
    setBusyId(placeId);
    setErrMsg('');
    const { error } = await supabase
      .from('places')
      .update({ status: nextStatus })
      .eq('id', placeId);

    if (error) {
      setErrMsg(error.message || 'تعذر تحديث حالة المكان');
    } else {
      setPlaces((prev) =>
        prev.map((item) => (item.id === placeId ? { ...item, status: nextStatus } : item))
      );
    }
    setBusyId(null);
  };

  const handlePlaceCategoryChange = async (placeId, newCatId) => {
    setBusyId(placeId);
    setErrMsg('');
    const { error } = await supabase
      .from('places')
      .update({ category_id: newCatId })
      .eq('id', placeId);

    if (error) {
      setErrMsg(error.message || 'تعذر تغيير تصنيف المكان');
    } else {
      setPlaces((prev) =>
        prev.map((item) => (item.id === placeId ? { ...item, category_id: newCatId } : item))
      );
      showSuccess('تم تحديث تصنيف المكان.');
    }
    setBusyId(null);
  };

  const openCategoryPlaces = (catId) => {
    setPlaceStatusFilter('all');
    setPlaceCatFilter(catId);
    setActiveTab('places');
  };

  if (role !== 'admin') {
    return (
      <div dir="rtl" className="max-w-4xl mx-auto px-4 py-10 text-center space-y-2">
        <p className="text-[16px] font-extrabold">هذه الصفحة مخصصة للمدير فقط</p>
        <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
          يمكنك تعديل صلاحية حسابك في جدول `profiles` في Supabase إلى `admin` للاختبار.
        </p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* رأس الصفحة والتنقل بين الأقسام */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-black">لوحة تحكم المدير</h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium">
            تحكم كامل في التصنيفات والأيقونات ومراجعة الأماكن
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="inline-flex items-center gap-1.5 p-1.5 rounded-full border self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            style={
              activeTab === 'categories'
                ? {
                    background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                    color: '#FFFFFF',
                  }
                : { color: 'var(--text-muted)' }
            }
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-bold transition cursor-pointer"
          >
            <Layers className="w-4 h-4" strokeWidth={2.2} />
            <span>إدارة التصنيفات ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('places')}
            style={
              activeTab === 'places'
                ? {
                    background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                    color: '#FFFFFF',
                  }
                : { color: 'var(--text-muted)' }
            }
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-bold transition cursor-pointer"
          >
            <MapPin className="w-4 h-4" strokeWidth={2.2} />
            <span>إدارة الأماكن</span>
            {pendingCount > 0 && (
              <span
                style={{
                  backgroundColor: activeTab === 'places' ? '#FFFFFF' : '#EF4444',
                  color: activeTab === 'places' ? '#0D5BE1' : '#FFFFFF',
                }}
                className="px-2 py-0.5 rounded-full text-[10.5px] font-black tabular-nums"
              >
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            style={
              activeTab === 'ads'
                ? {
                    background: 'linear-gradient(135deg, #FF4D29 0%, #D93817 100%)',
                    color: '#FFFFFF',
                  }
                : { color: 'var(--text-muted)' }
            }
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-bold transition cursor-pointer"
          >
            <Megaphone className="w-4 h-4" strokeWidth={2.2} />
            <span>إعلانات المنصة</span>
          </button>
        </div>
      </div>

      {errMsg && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            borderColor: 'rgba(239, 68, 68, 0.35)',
            color: '#DC2626',
          }}
          className="p-3.5 rounded-2xl border text-[12.5px] font-bold flex items-center justify-between gap-2"
        >
          <span>{errMsg}</span>
          <button type="button" onClick={() => setErrMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            borderColor: 'rgba(16, 185, 129, 0.35)',
            color: '#047857',
          }}
          className="p-3.5 rounded-2xl border text-[12.5px] font-bold flex items-center justify-between gap-2"
        >
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'ads' ? (
        <PlatformAdsManager categories={categories} />
      ) : activeTab === 'categories' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* نموذج إضافة تصنيف جديد */}
          <section className="laq-card lg:col-span-5 p-5 sm:p-6 space-y-4">
            <h2 className="text-[16px] font-extrabold flex items-center gap-2">
              <FolderPlus style={{ color: 'var(--brand-blue)' }} className="w-5 h-5" />
              <span>إضافة تصنيف جديد</span>
            </h2>

            <form onSubmit={handleAddCategory} className="space-y-3.5">
              <div>
                <label className="block text-[11.5px] font-bold mb-1">الاسم بالعربية</label>
                <input
                  type="text"
                  required
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: صيدليات، جيم، محطات وقود"
                  className="laq-input w-full px-3.5 py-2 text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-bold mb-1">Name in English</label>
                <input
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Pharmacies, Gym, Gas Stations"
                  className="laq-input w-full px-3.5 py-2 text-[13px]"
                  dir="ltr"
                />
              </div>

              <CategoryStylePicker
                iconKey={newIconKey}
                colorHex={newColorHex}
                onIconChange={setNewIconKey}
                onColorChange={setNewColorHex}
                previewName={nameAr.trim() || 'التصنيف الجديد'}
              />

              <button
                type="submit"
                disabled={creatingCat}
                className="laq-btn-primary w-full py-2.5 flex items-center justify-center gap-1.5 text-[13px] font-extrabold cursor-pointer disabled:opacity-60"
              >
                <FolderPlus className="w-4 h-4" strokeWidth={2.2} />
                <span>{creatingCat ? 'جاري الإضافة...' : 'إضافة التصنيف'}</span>
              </button>
            </form>
          </section>

          {/* قائمة التصنيفات والتحكم الكامل */}
          <section className="laq-card lg:col-span-7 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-[16px] font-extrabold">
                التصنيفات الحالية ({filteredCategories.length})
              </h2>

              <div className="relative w-full sm:w-64">
                <Search
                  style={{ color: 'var(--brand-blue)' }}
                  className="w-4 h-4 absolute right-3 top-2.5 pointer-events-none"
                />
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="ابحث عن تصنيف..."
                  className="laq-input w-full pr-9 pl-3 py-1.5 !rounded-full text-[12.5px]"
                />
              </div>
            </div>

            {loading ? (
              <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
                جاري تحميل التصنيفات...
              </p>
            ) : filteredCategories.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
                لا توجد تصنيفات مطابقة.
              </p>
            ) : (
              <div className="space-y-3 max-h-[680px] overflow-y-auto pl-1">
                {filteredCategories.map((cat) => {
                  const visual = getCategoryVisual(cat);
                  const CatIcon = visual.Icon;
                  const counts = placesCountByCat[cat.id] || { total: 0, approved: 0, pending: 0 };
                  const isEditing = editingCatId === cat.id;
                  const isMoving = movingCatId === cat.id;
                  const isDeleting = deletingCatId === cat.id;
                  const isBusy = busyId === cat.id;

                  return (
                    <div key={cat.id} className="laq-card-soft p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            style={{ backgroundColor: visual.bg }}
                            className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm"
                          >
                            <CatIcon className="w-5 h-5" strokeWidth={2.2} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-extrabold truncate">{cat.name_ar}</p>
                            <p
                              style={{ color: 'var(--text-muted)' }}
                              className="text-[11.5px] font-medium truncate"
                              dir="ltr"
                            >
                              {cat.name_en}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openCategoryPlaces(cat.id)}
                            title="عرض الأماكن التابعة لهذا التصنيف"
                            style={{
                              backgroundColor: 'var(--brand-sky)',
                              color: 'var(--brand-navy)',
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer hover:opacity-85"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{counts.total} مكان</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingCatId(null) : startEditingCategory(cat)
                            }
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--brand-navy)',
                            }}
                            className="p-2 rounded-xl border hover:opacity-80 transition cursor-pointer"
                            title="تعديل التصنيف والأيقونة"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={2.2} />
                          </button>

                          {categories.length > 1 && counts.total > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                isMoving ? setMovingCatId(null) : startMovingCategoryPlaces(cat.id)
                              }
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--brand-blue)',
                              }}
                              className="p-2 rounded-xl border hover:opacity-80 transition cursor-pointer"
                              title="نقل الأماكن لتصنيف آخر"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              isDeleting ? setDeletingCatId(null) : startDeletingCategory(cat.id)
                            }
                            style={{
                              backgroundColor: 'rgba(239, 68, 68, 0.1)',
                              borderColor: 'rgba(239, 68, 68, 0.25)',
                              color: '#EF4444',
                            }}
                            className="p-2 rounded-xl border hover:opacity-80 transition cursor-pointer"
                            title="حذف التصنيف"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                          </button>
                        </div>
                      </div>

                      {/* وضع تعديل التصنيف */}
                      {isEditing && (
                        <form
                          onSubmit={handleSaveCategoryEdit}
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-strong)',
                          }}
                          className="p-3.5 rounded-2xl border space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold mb-1">
                                الاسم بالعربية
                              </label>
                              <input
                                type="text"
                                required
                                value={editForm.name_ar}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, name_ar: e.target.value }))
                                }
                                className="laq-input w-full px-3 py-1.5 text-[12.5px]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold mb-1">
                                Name in English
                              </label>
                              <input
                                type="text"
                                required
                                value={editForm.name_en}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, name_en: e.target.value }))
                                }
                                className="laq-input w-full px-3 py-1.5 text-[12.5px]"
                                dir="ltr"
                              />
                            </div>
                          </div>

                          <CategoryStylePicker
                            iconKey={editForm.iconKey}
                            colorHex={editForm.colorHex}
                            onIconChange={(iconKey) =>
                              setEditForm((prev) => ({ ...prev, iconKey }))
                            }
                            onColorChange={(colorHex) =>
                              setEditForm((prev) => ({ ...prev, colorHex }))
                            }
                            previewName={editForm.name_ar}
                          />

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="submit"
                              disabled={isBusy}
                              className="laq-btn-primary flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-bold cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{isBusy ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCatId(null)}
                              className="laq-btn-soft px-3.5 py-1.5 text-[12px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        </form>
                      )}

                      {/* وضع نقل أماكن التصنيف */}
                      {isMoving && (
                        <div
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-strong)',
                          }}
                          className="p-3.5 rounded-2xl border space-y-2.5"
                        >
                          <p className="text-[12px] font-bold">
                            نقل جميع الأماكن ({counts.total}) من «{cat.name_ar}» إلى:
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <select
                              value={moveTargetId}
                              onChange={(e) => setMoveTargetId(e.target.value)}
                              className="laq-input flex-1 px-3 py-1.5 text-[12.5px]"
                            >
                              {categories
                                .filter((other) => other.id !== cat.id)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.name_ar} ({other.name_en})
                                  </option>
                                ))}
                            </select>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy || !moveTargetId}
                                onClick={() => handleMoveCategoryPlaces(cat.id)}
                                className="laq-btn-primary px-3.5 py-1.5 text-[11.5px] font-bold cursor-pointer"
                              >
                                {isBusy ? 'جاري النقل...' : 'تأكيد النقل'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setMovingCatId(null)}
                                className="laq-btn-soft px-3 py-1.5 text-[11.5px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* وضع تأكيد حذف التصنيف */}
                      {isDeleting && (
                        <div
                          style={{
                            backgroundColor: 'rgba(239, 68, 68, 0.08)',
                            borderColor: 'rgba(239, 68, 68, 0.3)',
                          }}
                          className="p-3.5 rounded-2xl border space-y-2.5"
                        >
                          {counts.total > 0 ? (
                            <>
                              <p className="text-[12px] font-bold text-red-600 dark:text-red-400">
                                هذا التصنيف يحتوي على {counts.total} مكان. اختر تصنيفاً بديلاً لنقلها
                                إليه قبل الحذف:
                              </p>
                              <select
                                value={deleteTargetId}
                                onChange={(e) => setDeleteTargetId(e.target.value)}
                                className="laq-input w-full px-3 py-1.5 text-[12.5px]"
                              >
                                <option value="">-- اختر تصنيفاً بديلاً --</option>
                                {categories
                                  .filter((other) => other.id !== cat.id)
                                  .map((other) => (
                                    <option key={other.id} value={other.id}>
                                      {other.name_ar}
                                    </option>
                                  ))}
                              </select>
                            </>
                          ) : (
                            <p className="text-[12px] font-bold text-red-600 dark:text-red-400">
                              هل أنت متأكد من حذف تصنيف «{cat.name_ar}»؟
                            </p>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy || (counts.total > 0 && !deleteTargetId)}
                              onClick={() => handleDeleteCategory(cat)}
                              style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}
                              className="px-3.5 py-1.5 rounded-xl text-[11.5px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {isBusy
                                ? 'جاري التنفيذ...'
                                : counts.total > 0
                                ? 'نقل الأماكن وحذف التصنيف'
                                : 'تأكيد الحذف'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCatId(null)}
                              className="laq-btn-soft px-3 py-1.5 text-[11.5px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* تبويب إدارة ومراجعة الأماكن وتغيير تصنيفها */
        <section className="laq-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'pending', label: `قيد المراجعة (${pendingCount})` },
                { id: 'approved', label: 'معتمدة' },
                { id: 'rejected', label: 'مرفوضة' },
                { id: 'all', label: `الكل (${places.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlaceStatusFilter(tab.id)}
                  style={
                    placeStatusFilter === tab.id
                      ? {
                          background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface-muted)',
                          color: 'var(--text-muted)',
                        }
                  }
                  className="px-3.5 py-1.5 rounded-full text-[11.5px] font-bold transition cursor-pointer"
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                value={placeCatFilter}
                onChange={(e) => setPlaceCatFilter(e.target.value)}
                className="laq-input px-3 py-1.5 text-[12px] font-bold"
              >
                <option value="">كل التصنيفات</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>

              <div className="relative sm:w-56">
                <Search
                  style={{ color: 'var(--brand-blue)' }}
                  className="w-4 h-4 absolute right-3 top-2 pointer-events-none"
                />
                <input
                  type="text"
                  value={placeSearch}
                  onChange={(e) => setPlaceSearch(e.target.value)}
                  placeholder="بحث باسم المكان..."
                  className="laq-input w-full pr-9 pl-3 py-1.5 text-[12px]"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
              جاري التحميل...
            </p>
          ) : filteredPlaces.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px]">
              لا توجد أماكن مطابقة للفلاتر المحددة.
            </p>
          ) : (
            <div className="space-y-3 max-h-[680px] overflow-y-auto pl-1">
              {filteredPlaces.map((place) => {
                const statusInfo = STATUS_META[place.status] || STATUS_META.pending;
                const currentCat = categoryMap[place.category_id];
                const visual = getCategoryVisual(currentCat);
                const isBusy = busyId === place.id;

                return (
                  <div
                    key={place.id}
                    className="laq-card-soft p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/places/${place.id}`}
                          className="text-[15px] font-extrabold hover:underline"
                        >
                          {place.name}
                        </Link>
                        <span
                          style={{ backgroundColor: statusInfo.bg, color: statusInfo.color }}
                          className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                        >
                          {statusInfo.label}
                        </span>
                        {currentCat && (
                          <span
                            style={{ backgroundColor: visual.softBg, color: visual.color }}
                            className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                          >
                            {currentCat.name_ar}
                          </span>
                        )}
                      </div>
                      <p style={{ color: 'var(--text-muted)' }} className="text-[12px] font-medium">
                        {place.address}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={place.category_id || ''}
                        disabled={isBusy}
                        onChange={(e) => handlePlaceCategoryChange(place.id, e.target.value)}
                        aria-label="تغيير تصنيف المكان"
                        className="laq-input px-2.5 py-1.5 text-[11.5px] font-bold"
                      >
                        <option value="" disabled>
                          اختر تصنيفاً
                        </option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name_ar}
                          </option>
                        ))}
                      </select>

                      {place.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(place.id, 'approved')}
                          style={{ backgroundColor: '#10B981', color: '#FFFFFF' }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11.5px] font-bold cursor-pointer hover:opacity-90 transition"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                          <span>اعتماد</span>
                        </button>
                      )}

                      {place.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(place.id, 'rejected')}
                          style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11.5px] font-bold cursor-pointer hover:opacity-90 transition"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.4} />
                          <span>رفض</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
