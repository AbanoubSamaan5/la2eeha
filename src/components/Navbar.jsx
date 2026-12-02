import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Heart,
  PlusCircle,
  ShieldCheck,
  LogOut,
  LogIn,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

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

  return (
    <header
      dir="rtl"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
      className="sticky top-0 z-40 border-b backdrop-blur"
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-[18px]">
          <span
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="w-9 h-9 flex items-center justify-center"
          >
            <MapPin className="w-5 h-5" strokeWidth={2} />
          </span>
          <span>لاقيها</span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-3 text-[12px] font-semibold">
          <Link
            to="/"
            style={{ borderRadius: 'var(--radius-sm)' }}
            className="px-3 py-1.5 hover:opacity-80 transition"
          >
            استكشف القريب
          </Link>

          {user && (
            <Link
              to="/favorites"
              style={{ borderRadius: 'var(--radius-sm)' }}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:opacity-80 transition"
            >
              <Heart className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">المفضلة</span>
            </Link>
          )}

          {(role === 'owner' || role === 'admin') && (
            <Link
              to="/owner"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 border hover:opacity-85 transition"
            >
              <PlusCircle className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">إدارة أماكني</span>
            </Link>
          )}

          {role === 'admin' && (
            <Link
              to="/admin"
              style={{
                backgroundColor: '#111111',
                color: '#D2F865',
                borderRadius: 'var(--radius-sm)',
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:opacity-90 transition"
            >
              <ShieldCheck className="w-4 h-4" strokeWidth={2} />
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
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
            }}
            className="p-2 border hover:opacity-80 transition cursor-pointer"
          >
            {dark ? (
              <Sun className="w-4 h-4" strokeWidth={2} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={2} />
            )}
          </button>

          {user ? (
            <>
              <span
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                className="hidden md:inline text-[11px] font-semibold px-3 py-1 rounded-full border"
              >
                {profile?.full_name || user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 border text-[12px] font-semibold hover:opacity-80 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={2} />
                <span>خروج</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              style={{
                backgroundColor: '#FF4D29',
                color: '#FFFFFF',
                borderRadius: 'var(--radius-sm)',
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold hover:opacity-95 transition"
            >
              <LogIn className="w-4 h-4" strokeWidth={2} />
              <span>دخول / تسجيل</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}