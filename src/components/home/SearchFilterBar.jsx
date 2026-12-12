import { useState, useMemo } from 'react';
import { Search, Navigation, X, MapPin } from 'lucide-react';
import { RADIUS_OPTIONS_M, formatRadiusChip } from './geoUtils';
import { ALL_CATEGORY_STYLE, getCategoryVisual } from './categoryMeta';

export default function SearchFilterBar({
  searchQuery,
  onSearchChange,
  locLabel,
  locLoading,
  onDetectLocation,
  radiusM,
  onRadiusChange,
  categories,
  selectedCategory,
  onCategoryChange,
  places = [],
  onSelectPlace,
}) {
  const AllIcon = ALL_CATEGORY_STYLE.Icon;
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { cats: [], items: [] };
    const cats = (categories || [])
      .filter((c) => c.name_ar?.toLowerCase().includes(q))
      .slice(0, 3);
    const items = (places || [])
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.address?.toLowerCase().includes(q)
      )
      .slice(0, 5);
    return { cats, items };
  }, [searchQuery, categories, places]);

  const hasSuggestions = suggestions.cats.length > 0 || suggestions.items.length > 0;

  return (
    <div className="laq-card p-4 space-y-3.5">
      {/* شريط البحث المستدير */}
      <div className="relative">
        <Search
          style={{ color: 'var(--brand-blue)' }}
          className="w-4 h-4 absolute right-3.5 top-3.5 pointer-events-none"
          strokeWidth={2.4}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
          placeholder="ابحث عن مطعم، مستشفى، صيدلية أو شارع..."
          className="laq-input w-full pr-10 pl-9 py-2.5 !rounded-full text-[13.5px] font-medium"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setShowSuggestions(false);
            }}
            aria-label="مسح البحث"
            style={{ color: 'var(--text-muted)' }}
            className="absolute left-3 top-3 p-0.5 rounded-full hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={2.2} />
          </button>
        )}

        {/* قائمة الاقتراحات السريعة (Autocomplete) */}
        {showSuggestions && searchQuery.trim() && hasSuggestions && (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
            className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border z-50 overflow-hidden divide-y divide-black/5"
          >
            {suggestions.cats.map((cat) => {
              const vis = getCategoryVisual(cat);
              const CatIcon = vis.Icon;
              return (
                <button
                  key={`cat-${cat.id}`}
                  type="button"
                  onMouseDown={() => {
                    onCategoryChange(cat.id);
                    onSearchChange('');
                    setShowSuggestions(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-right hover:bg-black/5 transition cursor-pointer"
                >
                  <span
                    style={{ backgroundColor: vis.softBg, color: vis.color }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  >
                    <CatIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold truncate">{cat.name_ar}</p>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[10.5px]">
                      تصنيف
                    </p>
                  </div>
                </button>
              );
            })}

            {suggestions.items.map((place) => (
              <button
                key={`place-${place.id}`}
                type="button"
                onMouseDown={() => {
                  onSearchChange(place.name);
                  onSelectPlace?.(place.id);
                  setShowSuggestions(false);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-right hover:bg-black/5 transition cursor-pointer"
              >
                <span
                  style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--brand-blue)' }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                >
                  <MapPin className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-extrabold truncate">{place.name}</p>
                  <p style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                    {place.address}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* الموقع الحالي ونطاق البحث */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onDetectLocation}
          disabled={locLoading}
          className="laq-btn-navy flex items-center gap-1.5 px-3.5 py-2 !rounded-full text-[11.5px] font-bold cursor-pointer"
        >
          <Navigation
            className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin' : ''}`}
            strokeWidth={2.2}
          />
          <span>{locLoading ? 'تحديد الموقع...' : locLabel}</span>
        </button>

        <div
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
          }}
          className="flex items-center gap-1 p-1 rounded-full border overflow-x-auto max-w-full"
        >
          {RADIUS_OPTIONS_M.map((meters) => {
            const active = radiusM === meters;
            return (
              <button
                key={meters}
                type="button"
                onClick={() => onRadiusChange(meters)}
                style={
                  active
                    ? {
                        background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                        color: '#FFFFFF',
                      }
                    : { color: 'var(--text-muted)' }
                }
                className="px-2.5 py-1 rounded-full text-[10.5px] font-bold tabular-nums whitespace-nowrap transition cursor-pointer"
              >
                {formatRadiusChip(meters)}
              </button>
            );
          })}
        </div>
      </div>

      {/* تصنيفات أيقونات ملونة مستوحاة من واجهة التطبيق */}
      <div className="space-y-1.5 pt-0.5">
        <div className="flex items-center justify-between">
          <span
            style={{ color: 'var(--text-muted)' }}
            className="text-[11px] font-bold"
          >
            اختر التصنيف
          </span>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            style={
              selectedCategory === ''
                ? {
                    backgroundColor: 'var(--brand-sky)',
                    borderColor: 'var(--brand-blue)',
                    color: 'var(--brand-navy)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }
            }
            className="flex flex-col items-center justify-center gap-1.5 min-w-[68px] px-2.5 py-2 rounded-2xl border transition shrink-0 cursor-pointer"
          >
            <span
              style={{ backgroundColor: ALL_CATEGORY_STYLE.bg }}
              className="w-9 h-9 rounded-full text-white flex items-center justify-center shadow-sm"
            >
              <AllIcon className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <span className="text-[11px] font-bold whitespace-nowrap">الكل</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            const { Icon, bg } = getCategoryVisual(cat);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--brand-sky)',
                        borderColor: 'var(--brand-blue)',
                        color: 'var(--brand-navy)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface-muted)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
                className="flex flex-col items-center justify-center gap-1.5 min-w-[72px] px-2.5 py-2 rounded-2xl border transition shrink-0 cursor-pointer hover:opacity-90"
              >
                <span
                  style={{ backgroundColor: bg }}
                  className="w-9 h-9 rounded-full text-white flex items-center justify-center shadow-sm"
                >
                  <Icon className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <span className="text-[11px] font-bold whitespace-nowrap">{cat.name_ar}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
