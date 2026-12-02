import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Mail, Lock, User, Phone, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4"
    >
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}
        className="w-full max-w-md border p-6 sm:p-8"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-md)',
            }}
            className="w-12 h-12 flex items-center justify-center mb-3"
          >
            <MapPin className="w-6 h-6" strokeWidth={2} />
          </div>
          <h1 className="text-[20px] font-bold">منصة لاقيها</h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-[12px] mt-1">
            {mode === 'login'
              ? 'سجل الدخول للوصول إلى حسابك والمفضلة والتقييمات'
              : 'أنشئ حساباً جديداً للبحث عن الخدمات أو إضافة مكانك'}
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
          }}
          className="grid grid-cols-2 p-1 border mb-6 text-[12px] font-semibold"
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            style={
              mode === 'login'
                ? { backgroundColor: '#111111', color: '#D2F865', borderRadius: '8px' }
                : { color: 'var(--text-muted)' }
            }
            className="py-2 transition cursor-pointer"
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
                ? { backgroundColor: '#111111', color: '#D2F865', borderRadius: '8px' }
                : { color: 'var(--text-muted)' }
            }
            className="py-2 transition cursor-pointer"
          >
            حساب جديد
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="mb-4 p-3 text-[12px] font-semibold"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              backgroundColor: '#D2F865',
              color: '#111111',
              borderRadius: 'var(--radius-sm)',
            }}
            className="mb-4 p-3 text-[12px] font-semibold"
          >
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-[11px] font-semibold mb-1">الاسم الكامل</label>
                <div className="relative">
                  <User
                    style={{ color: 'var(--text-muted)' }}
                    className="w-4 h-4 absolute right-3 top-3"
                    strokeWidth={2}
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد محمود"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                    className="w-full pr-9 pl-3 py-2.5 border text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">رقم الهاتف</label>
                <div className="relative">
                  <Phone
                    style={{ color: 'var(--text-muted)' }}
                    className="w-4 h-4 absolute right-3 top-3"
                    strokeWidth={2}
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                    className="w-full pr-9 pl-3 py-2.5 border text-[14px] font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">نوع الحساب</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('user')}
                    style={
                      role === 'user'
                        ? {
                            backgroundColor: '#111111',
                            color: '#D2F865',
                            borderColor: '#111111',
                            borderRadius: 'var(--radius-sm)',
                          }
                        : {
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: 'var(--radius-sm)',
                          }
                    }
                    className="flex items-center justify-center gap-2 py-2.5 px-3 border text-[12px] font-semibold transition cursor-pointer"
                  >
                    <User className="w-4 h-4" strokeWidth={2} />
                    <span>مستخدم باحث</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    style={
                      role === 'owner'
                        ? {
                            backgroundColor: '#111111',
                            color: '#D2F865',
                            borderColor: '#111111',
                            borderRadius: 'var(--radius-sm)',
                          }
                        : {
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: 'var(--radius-sm)',
                          }
                    }
                    className="flex items-center justify-center gap-2 py-2.5 px-3 border text-[12px] font-semibold transition cursor-pointer"
                  >
                    <Store className="w-4 h-4" strokeWidth={2} />
                    <span>صاحب نشاط</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[11px] font-semibold mb-1">البريد الإلكتروني</label>
            <div className="relative">
              <Mail
                style={{ color: 'var(--text-muted)' }}
                className="w-4 h-4 absolute right-3 top-3"
                strokeWidth={2}
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full pr-9 pl-3 py-2.5 border text-[14px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">كلمة المرور</label>
            <div className="relative">
              <Lock
                style={{ color: 'var(--text-muted)' }}
                className="w-4 h-4 absolute right-3 top-3"
                strokeWidth={2}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
                className="w-full pr-9 pl-3 py-2.5 border text-[14px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: '#FF4D29',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
            }}
            className="w-full py-2.5 text-[13px] font-semibold hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
          >
            {loading
              ? 'جاري التنفيذ...'
              : mode === 'login'
              ? 'تسجيل الدخول'
              : 'إنشاء الحساب'}
          </button>
        </form>
      </div>
    </div>
  );
}