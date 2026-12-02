
import { Search, Navigation } from 'lucide-react';
import { RADIUS_OPTIONS_M, formatRadiusChip } from './geoUtils';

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
}) {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
      }}
      className="border p-3.5 space-y-3"
    >
      <div className="relative">
        <Search
          style={{ color: 'var(--text-muted)' }}
          className="w-4 h-4 absolute right-3.5 top-3"
          strokeWidth={2}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="ابحث عن مكان أو خدمة أو شارع..."
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
          }}
          className="w-full pr-10 pl-3.5 py-2.5 border text-[14px] font-normal focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onDetectLocation}
          disabled={locLoading}
          style={{
            backgroundColor: '#111111',
            color: '#D2F865',
            borderRadius: 'var(--radius-sm)',
          }}
          className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold transition cursor-pointer"
        >
          <Navigation
            className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin' : ''}`}
            strokeWidth={2}
          />
          <span>{locLoading ? 'تحديد الموقع...' : locLabel}</span>
        </button>

        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
          }}
          className="flex items-center gap-1 p-1 border overflow-x-auto max-w-full"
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
                    ? { backgroundColor: '#111111', color: '#D2F865' }
                    : { color: 'var(--text-muted)' }
                }
                className="px-2 py-1 rounded-lg text-[10px] font-semibold tabular-nums whitespace-nowrap transition cursor-pointer"
              >
                {formatRadiusChip(meters)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
        <button
          type="button"
          onClick={() => onCategoryChange('')}
          style={
            selectedCategory === ''
              ? { backgroundColor: '#FF4D29', color: '#FFFFFF' }
              : {
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border-subtle)',
                }
          }
          className="px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap transition cursor-pointer"
        >
          الكل
        </button>

        {categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              style={
                active
                  ? { backgroundColor: '#FF4D29', color: '#FFFFFF' }
                  : {
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      borderColor: 'var(--border-subtle)',
                    }
              }
              className="px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap transition cursor-pointer"
            >
              {cat.name_ar}
            </button>
          );
        })}
      </div>
    </div>
  );
}