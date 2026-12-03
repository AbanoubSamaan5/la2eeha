import {
  Utensils,
  Hospital,
  Pill,
  ShoppingBag,
  ShoppingCart,
  Banknote,
  Bus,
  GraduationCap,
  BedDouble,
  Coffee,
  LayoutGrid,
  Wrench,
  Sparkles,
  Landmark,
  Fuel,
  Dumbbell,
  Scissors,
  BookOpen,
  Car,
} from 'lucide-react';

const OVERRIDES_STORAGE_KEY = 'la2eeha_category_overrides';

export const CATEGORY_ICON_OPTIONS = [
  { key: 'utensils', label: 'مطاعم', Icon: Utensils },
  { key: 'coffee', label: 'كافيهات', Icon: Coffee },
  { key: 'hospital', label: 'مستشفيات', Icon: Hospital },
  { key: 'pill', label: 'صيدليات', Icon: Pill },
  { key: 'banknote', label: 'صراف آلي', Icon: Banknote },
  { key: 'shopping-cart', label: 'سوبر ماركت', Icon: ShoppingCart },
  { key: 'shopping-bag', label: 'محلات', Icon: ShoppingBag },
  { key: 'bus', label: 'مواصلات', Icon: Bus },
  { key: 'graduation-cap', label: 'جامعات', Icon: GraduationCap },
  { key: 'bed-double', label: 'فنادق', Icon: BedDouble },
  { key: 'fuel', label: 'وقود', Icon: Fuel },
  { key: 'car', label: 'سيارات', Icon: Car },
  { key: 'dumbbell', label: 'رياضة', Icon: Dumbbell },
  { key: 'scissors', label: 'تجميل', Icon: Scissors },
  { key: 'book-open', label: 'مكتبات', Icon: BookOpen },
  { key: 'landmark', label: 'خدمات عامة', Icon: Landmark },
  { key: 'wrench', label: 'صيانة', Icon: Wrench },
  { key: 'sparkles', label: 'أخرى', Icon: Sparkles },
];

export const CATEGORY_COLOR_OPTIONS = [
  { hex: '#1A75FF', label: 'أزرق لاقيها' },
  { hex: '#0284C7', label: 'أزرق سماوي' },
  { hex: '#0B3B8C', label: 'كحلي' },
  { hex: '#0D9488', label: 'أخضر تركوازي' },
  { hex: '#16A34A', label: 'أخضر' },
  { hex: '#EF4444', label: 'أحمر' },
  { hex: '#F97316', label: 'برتقالي' },
  { hex: '#F59E0B', label: 'كهرماني' },
  { hex: '#7C3AED', label: 'بنفسجي' },
  { hex: '#DB2777', label: 'وردي' },
  { hex: '#1D4ED8', label: 'نيلي' },
  { hex: '#475569', label: 'رمادي مزرق' },
];

const ICON_BY_KEY = Object.fromEntries(CATEGORY_ICON_OPTIONS.map((item) => [item.key, item.Icon]));

export function hexToRgba(hex, alpha = 0.13) {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return `rgba(59, 130, 246, ${alpha})`;
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getCategoryOverrides() {
  try {
    const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCategoryOverride(categoryId, { iconKey, colorHex }) {
  if (!categoryId) return;
  try {
    const current = getCategoryOverrides();
    current[categoryId] = { iconKey, colorHex };
    localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

export function removeCategoryOverride(categoryId) {
  if (!categoryId) return;
  try {
    const current = getCategoryOverrides();
    delete current[categoryId];
    localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

const CATEGORY_RULES = [
  {
    keywords: ['صراف', 'atm', 'بنك', 'ماكين', 'كاش', 'bank', 'cash'],
    iconKey: 'banknote',
    Icon: Banknote,
    bg: '#0D9488',
    softBg: 'rgba(13, 148, 136, 0.13)',
    color: '#0F766E',
  },
  {
    keywords: ['سوبر', 'ماركت', 'بقال', 'هايبر', 'supermarket', 'grocery', 'market'],
    iconKey: 'shopping-cart',
    Icon: ShoppingCart,
    bg: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.13)',
    color: '#7C3AED',
  },
  {
    keywords: ['مطعم', 'مطاعم', 'أكل', 'طعام', 'بيتزا', 'restaurant', 'food', 'pizza'],
    iconKey: 'utensils',
    Icon: Utensils,
    bg: '#EF4444',
    softBg: 'rgba(239, 68, 68, 0.12)',
    color: '#EF4444',
  },
  {
    keywords: ['مستشف', 'عياد', 'طب', 'دكتور', 'طوارئ', 'صحة', 'hospital', 'clinic', 'medical'],
    iconKey: 'hospital',
    Icon: Hospital,
    bg: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.13)',
    color: '#0284C7',
  },
  {
    keywords: ['صيدل', 'دواء', 'أدوي', 'pharmacy'],
    iconKey: 'pill',
    Icon: Pill,
    bg: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.13)',
    color: '#16A34A',
  },
  {
    keywords: ['محل', 'تسوق', 'مول', 'سوق', 'متجر', 'ملابس', 'shop', 'store', 'mall'],
    iconKey: 'shopping-bag',
    Icon: ShoppingBag,
    bg: '#DB2777',
    softBg: 'rgba(219, 39, 119, 0.12)',
    color: '#DB2777',
  },
  {
    keywords: ['مواصل', 'نقل', 'محط', 'موقف', 'مترو', 'باص', 'transport', 'bus', 'station'],
    iconKey: 'bus',
    Icon: Bus,
    bg: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.14)',
    color: '#D97706',
  },
  {
    keywords: ['جامع', 'مدرس', 'تعليم', 'كلي', 'معهد', 'university', 'school', 'edu'],
    iconKey: 'graduation-cap',
    Icon: GraduationCap,
    bg: '#1D4ED8',
    softBg: 'rgba(29, 78, 216, 0.12)',
    color: '#1D4ED8',
  },
  {
    keywords: ['فندق', 'فنادق', 'إقام', 'سكن', 'hotel', 'stay'],
    iconKey: 'bed-double',
    Icon: BedDouble,
    bg: '#0EA5E9',
    softBg: 'rgba(14, 165, 233, 0.12)',
    color: '#0284C7',
  },
  {
    keywords: ['كافيه', 'قهو', 'مشروب', 'cafe', 'coffee'],
    iconKey: 'coffee',
    Icon: Coffee,
    bg: '#F97316',
    softBg: 'rgba(249, 115, 22, 0.12)',
    color: '#EA580C',
  },
  {
    keywords: ['وقود', 'بنزين', 'محطة', 'fuel', 'gas'],
    iconKey: 'fuel',
    Icon: Fuel,
    bg: '#0B3B8C',
    softBg: 'rgba(11, 59, 140, 0.12)',
    color: '#0B3B8C',
  },
  {
    keywords: ['سيار', 'مغسل', 'كراج', 'جراج', 'car', 'auto', 'parking'],
    iconKey: 'car',
    Icon: Car,
    bg: '#1A75FF',
    softBg: 'rgba(26, 117, 255, 0.12)',
    color: '#1A75FF',
  },
  {
    keywords: ['جيم', 'رياض', 'نادي', 'gym', 'sport', 'fitness'],
    iconKey: 'dumbbell',
    Icon: Dumbbell,
    bg: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.12)',
    color: '#16A34A',
  },
  {
    keywords: ['حلاق', 'تجميل', 'صالون', 'كوافير', 'salon', 'barber', 'beauty'],
    iconKey: 'scissors',
    Icon: Scissors,
    bg: '#DB2777',
    softBg: 'rgba(219, 39, 119, 0.12)',
    color: '#DB2777',
  },
  {
    keywords: ['مكتب', 'كتب', 'قرطاس', 'book', 'library', 'stationery'],
    iconKey: 'book-open',
    Icon: BookOpen,
    bg: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
    color: '#7C3AED',
  },
  {
    keywords: ['حكوم', 'سجل', 'مرور', 'معلم', 'landmark', 'gov'],
    iconKey: 'landmark',
    Icon: Landmark,
    bg: '#0B3B8C',
    softBg: 'rgba(11, 59, 140, 0.12)',
    color: '#0B3B8C',
  },
  {
    keywords: ['صيان', 'ورشة', 'خدم', 'repair', 'service'],
    iconKey: 'wrench',
    Icon: Wrench,
    bg: '#475569',
    softBg: 'rgba(71, 85, 105, 0.12)',
    color: '#475569',
  },
];

const FALLBACK_STYLE = {
  iconKey: 'sparkles',
  Icon: Sparkles,
  bg: '#3B82F6',
  softBg: 'rgba(59, 130, 246, 0.12)',
  color: '#2563EB',
};

export const ALL_CATEGORY_STYLE = {
  iconKey: 'layout-grid',
  Icon: LayoutGrid,
  bg: '#1A75FF',
  softBg: 'rgba(26, 117, 255, 0.12)',
  color: '#1A75FF',
};

/**
 * إرجاع الأيقونة واللون المناسبين للتصنيف (مع دعم تخصيصات المدير).
 */
export function getCategoryVisual(category) {
  if (!category) return FALLBACK_STYLE;

  const label = `${category.name_ar || ''} ${category.name_en || ''}`.toLowerCase();
  const baseRule =
    CATEGORY_RULES.find((rule) => rule.keywords.some((kw) => label.includes(kw))) ||
    FALLBACK_STYLE;

  const overrides = getCategoryOverrides();
  const localOverride = category.id ? overrides[category.id] : null;

  const iconKey = localOverride?.iconKey || category.icon || baseRule.iconKey;
  const colorHex = localOverride?.colorHex || category.color || baseRule.bg;
  const ResolvedIcon = ICON_BY_KEY[iconKey] || baseRule.Icon;

  return {
    iconKey,
    Icon: ResolvedIcon,
    bg: colorHex,
    softBg: hexToRgba(colorHex, 0.13),
    color: colorHex,
  };
}
