import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('user'); // 'user' | 'owner'
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await signIn({ email, password });
        if (error) throw error;
        navigate('/');
      } else {
        const { data, error } = await signUp({
          email,
          password,
          fullName,
          phone,
          role,
        });
        if (error) throw error;

        if (data?.session) {
          navigate('/');
        } else {
          setInfoMsg(
            'تم إنشاء الحساب بنجاح. راجع بريدك الإلكتروني لتأكيد الحساب ثم سجل الدخول.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'حدث خطأ، حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-10 relative overflow-hidden"
    >
      <div className="laq-card w-full max-w-md p-6 sm:p-8 relative z-10">
        <div className="flex flex-col items-center text-center mb-6 space-y-2">
          <BrandLogo showTagline size="lg" />
          <p style={{ color: 'var(--text-muted)' }} className="text-[12.5px] font-medium pt-1">
            {mode === 'login'
              ? 'سجل الدخول للوصول إلى حسابك والمفضلة والتقييمات'
              : 'أنشئ حساباً جديداً للبحث عن الخدمات أو إضافة مكانك'}
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-subtle)',
          }}
          className="grid grid-cols-2 p-1.5 rounded-2xl border mb-6 text-[13px] font-bold"
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            style={
              mode === 'login'
                ? {
                    background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                    color: '#FFFFFF',
                  }
                : { color: 'var(--text-muted)' }
            }
            className="py-2 rounded-xl transition cursor-pointer"
          >
            تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            style={
              mode === 'register'
                ? {
                    background: 'linear-gradient(135deg, #2185FF 0%, #0D5BE1 100%)',
                    color: '#FFFFFF',
                  }
                : { color: 'var(--text-muted)' }
            }
            className="py-2 rounded-xl transition cursor-pointer"
          >
            حساب جديد
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              borderColor: 'rgba(239, 68, 68, 0.35)',
              color: '#DC2626',
            }}
            className="mb-4 p-3 rounded-xl border text-[12px] font-bold"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              borderColor: 'rgba(16, 185, 129, 0.35)',
              color: '#047857',
            }}
            className="mb-4 p-3 rounded-xl border text-[12px] font-bold"
          >
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-[12px] font-bold mb-1.5">الاسم الكامل</label>
                <div className="relative">
                  <User
                    style={{ color: 'var(--brand-blue)' }}
                    className="w-4 h-4 absolute right-3.5 top-3.5"
                    strokeWidth={2.2}
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد محمود"
                    className="laq-input w-full pr-10 pl-3.5 py-2.5 text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5">رقم الهاتف</label>
                <div className="relative">
                  <Phone
                    style={{ color: 'var(--brand-blue)' }}
                    className="w-4 h-4 absolute right-3.5 top-3.5"
                    strokeWidth={2.2}
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="laq-input w-full pr-10 pl-3.5 py-2.5 text-[14px] font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5">نوع الحساب</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    style={
                      role === 'user'
                        ? {
                            backgroundColor: 'var(--brand-sky)',
                            color: 'var(--brand-navy)',
                            borderColor: 'var(--brand-blue)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface-muted)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-[12.5px] font-bold transition cursor-pointer"
                  >
                    <User className="w-4 h-4" strokeWidth={2.2} />
                    <span>مستخدم باحث</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    style={
                      role === 'owner'
                        ? {
                            backgroundColor: 'var(--brand-sky)',
                            color: 'var(--brand-navy)',
                            borderColor: 'var(--brand-blue)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface-muted)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-subtle)',
                          }
                    }
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-[12.5px] font-bold transition cursor-pointer"
                  >
                    <Store className="w-4 h-4" strokeWidth={2.2} />
                    <span>صاحب نشاط</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[12px] font-bold mb-1.5">البريد الإلكتروني</label>
            <div className="relative">
              <Mail
                style={{ color: 'var(--brand-blue)' }}
                className="w-4 h-4 absolute right-3.5 top-3.5"
                strokeWidth={2.2}
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="laq-input w-full pr-10 pl-3.5 py-2.5 text-[14px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-bold mb-1.5">كلمة المرور</label>
            <div className="relative">
              <Lock
                style={{ color: 'var(--brand-blue)' }}
                className="w-4 h-4 absolute right-3.5 top-3.5"
                strokeWidth={2.2}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="laq-input w-full pr-10 pl-3.5 py-2.5 text-[14px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="laq-btn-primary w-full py-3 !rounded-2xl text-[14px] font-extrabold disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'جاري التنفيذ...'
              : mode === 'login'
              ? 'تسجيل الدخول'
              : 'إنشاء حساب جديد'}
          </button>
        </form>
      </div>
    </div>
  );
}
