import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  PlusCircle,
  ShieldCheck,
  LogOut,
  LogIn,
  Sun,
  Moon,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [dark, setDark] = useState(() => {
    return localStorage.getItem('la2eeha_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      localStorage.setItem('la2eeha_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('la2eeha_theme', 'light');
    }
  }, [dark]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const navPillStyle = (active) =>
    active
      ? {
          backgroundColor: 'var(--brand-sky)',
          color: 'var(--brand-navy)',
          borderColor: 'var(--border-strong)',
        }
      : {
          color: 'var(--text-primary)',
          borderColor: 'transparent',
        };

  return (
    <header
      dir="rtl"
      style={{
        backgroundColor: dark ? 'rgba(13, 30, 61, 0.88)' : 'rgba(255, 255, 255, 0.88)',
        borderColor: 'var(--border-subtle)',
      }}
      className="sticky top-0 z-40 border-b backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="shrink-0">
          <BrandLogo size="sm" />
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2 text-[13px] font-bold">
          <Link
            to="/"
            style={navPillStyle(pathname === '/')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border hover:opacity-85 transition"
          >
            <Compass className="w-4 h-4" strokeWidth={2.2} />
            <span>استكشف القريب</span>
          </Link>

          {user && (
            <Link
              to="/favorites"
              style={navPillStyle(pathname === '/favorites')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border hover:opacity-85 transition"
            >
              <Heart className="w-4 h-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">المفضلة</span>
            </Link>
          )}

          {(role === 'owner' || role === 'admin') && (
            <Link
              to="/owner"
              style={navPillStyle(pathname === '/owner')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border hover:opacity-85 transition"
            >
              <PlusCircle className="w-4 h-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">إدارة أماكني</span>
            </Link>
          )}

          {role === 'admin' && (
            <Link
              to="/admin"
              className="laq-btn-navy flex items-center gap-1.5 px-3 py-1.5 !rounded-full text-[12px]"
            >
              <ShieldCheck className="w-4 h-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">لوحة المدير</span>
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDark((prev) => !prev)}
            aria-label="تبديل الوضع الليلي"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--brand-navy)',
            }}
            className="p-2 rounded-full border hover:opacity-85 transition cursor-pointer"
          >
            {dark ? (
              <Sun className="w-4 h-4" strokeWidth={2.2} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={2.2} />
            )}
          </button>

          {user ? (
            <>
              <span
                style={{
                  backgroundColor: 'var(--brand-sky)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--brand-navy)',
                }}
                className="hidden md:inline text-[12px] font-bold px-3 py-1 rounded-full border"
              >
                {profile?.full_name || user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-bold hover:opacity-85 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={2.2} />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="laq-btn-primary flex items-center gap-1.5 px-4 py-2 !rounded-full text-[12px] font-bold"
            >
              <LogIn className="w-4 h-4" strokeWidth={2.2} />
              <span>دخول / تسجيل</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
