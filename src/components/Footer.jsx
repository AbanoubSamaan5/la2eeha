import { Link } from 'react-router-dom';
import { Utensils, Hospital, Pill, ShoppingBag, Bus, GraduationCap, BedDouble, LayoutGrid } from 'lucide-react';
import BrandLogo from './BrandLogo';

const FOOTER_CATEGORIES = [
  // { label: 'مطاعم', Icon: Utensils },
  // { label: 'مستشفيات', Icon: Hospital },
  // { label: 'صيدليات', Icon: Pill },
  // { label: 'محلات', Icon: ShoppingBag },
  // { label: 'مواصلات', Icon: Bus },
  // { label: 'جامعات', Icon: GraduationCap },
  // { label: 'فنادق', Icon: BedDouble },
  // { label: 'خدمات أخرى', Icon: LayoutGrid },
];

export default function Footer() {
  return (
    <footer dir="rtl" className="relative mt-10 overflow-hidden">
      {/* موجة علوية مع لمسة سماوية مطابقة لتصميم لاقيها */}
      <div className="w-full overflow-hidden leading-none pointer-events-none select-none -mb-px">
        <svg
          viewBox="0 0 1440 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-10 sm:h-14"
          preserveAspectRatio="none"
        >
          <path
            d="M0 44C260 4 540 68 860 32C1120 4 1300 18 1440 42V72H0V44Z"
            fill="#082E73"
          />
          <path
            d="M0 54C320 18 640 72 980 38C1180 18 1340 30 1440 50V72H0V54Z"
            fill="#0A398B"
            fillOpacity="0.65"
          />
        </svg>
      </div>

      <div
        style={{
          background: 'linear-gradient(135deg, #07265E 0%, #0B3B8C 55%, #0F4BB3 100%)',
        }}
        className="text-white relative"
      >
        {/* رسم خط أفق المدينة الزخرفي الخفيف */}
        <svg
          viewBox="0 0 360 90"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="hidden md:block absolute left-4 bottom-0 w-72 h-24 opacity-15 pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M10 90V52H36V90M44 90V32H74V90M82 90V14L96 6L110 14V90M118 90V42H150V90M158 90V24H186V90M194 90V46H226V90M234 90V18H264V90M272 90V38H304V90"
            stroke="#93C5FD"
            strokeWidth="2"
          />
        </svg>

        <div className="max-w-7xl mx-auto px-4 py-7 relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-right">
            <Link to="/">
              <BrandLogo showTagline size="sm" light />
            </Link>
            <p className="text-[12px] text-blue-100/85 font-medium">
              مش بس موقع .. دي كل خدمات مدينتك في إيدك
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            {FOOTER_CATEGORIES.map(({ label, Icon }) => (
              <Link
                key={label}
                to="/"
                className="flex flex-col items-center gap-1 text-blue-100/85 hover:text-white transition text-[11px] font-semibold"
              >
                <span className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </span>
                <span>{label}</span>
              </Link>
            ))}
          </div>

          <div className="text-[11px] text-blue-100/75 font-medium text-center md:text-left">
            لاقيها .. دايماً أقرب ليك
          </div>
        </div>
      </div>
    </footer>
  );
}
