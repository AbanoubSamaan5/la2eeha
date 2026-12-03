/**
 * شعار لاقيها الرسمي: دبوس خريطة مع حلقة مدارية وهوية كحلية/زرقاء.
 */
export function BrandPinIcon({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="laqPinGrad" x1="16" y1="6" x2="48" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A75FF" />
          <stop offset="100%" stopColor="#083078" />
        </linearGradient>
      </defs>
      <ellipse
        cx="32"
        cy="49.5"
        rx="22"
        ry="7"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeOpacity="0.28"
      />
      <ellipse
        cx="32"
        cy="49"
        rx="13"
        ry="4.2"
        stroke="#1A75FF"
        strokeWidth="2.5"
        strokeOpacity="0.7"
      />
      <path
        d="M32 7C21.5 7 13 15.4 13 25.75C13 38.9 32 50 32 50C32 50 51 38.9 51 25.75C51 15.4 42.5 7 32 7Z"
        fill="url(#laqPinGrad)"
      />
      <circle cx="32" cy="25.5" r="7.2" fill="#FFFFFF" />
    </svg>
  );
}

export default function BrandLogo({ showTagline = false, size = 'md', light = false }) {
  const sizes = {
    sm: { icon: 'w-8 h-8', title: 'text-[18px]', sub: 'text-[10px]' },
    md: { icon: 'w-10 h-10', title: 'text-[22px]', sub: 'text-[11px]' },
    lg: { icon: 'w-14 h-14', title: 'text-[30px]', sub: 'text-[12px]' },
  };
  const cfg = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        style={{ color: light ? '#93C5FD' : 'var(--brand-navy)' }}
        className="shrink-0 flex items-center justify-center"
      >
        <BrandPinIcon className={cfg.icon} />
      </div>
      <div className="leading-tight">
        <span
          style={{ color: light ? '#FFFFFF' : 'var(--brand-navy)' }}
          className={`block font-black tracking-tight ${cfg.title}`}
        >
          لاقيها
        </span>
        {showTagline && (
          <span
            style={{ color: light ? 'rgba(255,255,255,0.82)' : 'var(--text-muted)' }}
            className={`block font-semibold ${cfg.sub}`}
          >
            كل اللي محتاجه .. في مكان واحد
          </span>
        )}
      </div>
    </div>
  );
}
