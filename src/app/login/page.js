'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flower2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('signin'); // 'signin' | 'register' | 'forgot'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setInfoMsg('');
    setErrorMsg('');

    try {
      const cleanEmail = email.trim().toLowerCase();

      if (mode === 'forgot') {
        const { data: existingUser } = await supabase
          .from('profiles')
          .select('email')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (!existingUser) {
          setErrorMsg('Email tidak terdaftar di sistem. Periksa kembali alamat email Anda.');
          setLoading(false);
          return;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setInfoMsg(
          'Link reset password telah dikirim! Silakan cek kotak masuk email Anda.'
        );
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName, phone },
          },
        });
        if (error) throw error;

        if (data?.user) {
          await supabase.from('profiles').upsert({
            user_id: data.user.id,
            full_name: fullName,
            email: cleanEmail,
            phone,
            role: 'customer',
          });
        }

        router.push('/');
        router.refresh();
      } else {
        // Cek apakah email terdaftar di profiles terlebih dahulu
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('role')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (!existingProfile) {
          setErrorMsg(
            'Email tidak ditemukan / belum terdaftar. Silakan pindah ke tab Register untuk membuat akun.'
          );
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          if (error.message.toLowerCase().includes('invalid login credentials')) {
            setErrorMsg(
              'Password yang Anda masukkan salah. Silakan periksa kembali atau klik Forgot Password.'
            );
          } else {
            setErrorMsg(error.message);
          }
          setLoading(false);
          return;
        }

        router.push(existingProfile.role === 'admin' ? '/admin/bookings' : '/');
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-ivory rounded-3xl border border-petal-border p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-full bg-petal-blush text-petal flex items-center justify-center mx-auto">
            <Flower2 className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-cocoa">
            {mode === 'forgot'
              ? 'Recover Password'
              : mode === 'register'
              ? 'Create Account'
              : 'Welcome Back'}
          </h1>
          <p className="text-xs text-taupe">Petal &amp; Dew Botanical Studio</p>
        </div>

        {mode !== 'forgot' ? (
          <div className="grid grid-cols-2 p-1 rounded-full bg-cream border border-blush-border text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setInfoMsg('');
                setErrorMsg('');
              }}
              className={`py-2 rounded-full transition ${
                mode === 'signin' ? 'bg-petal text-white' : 'text-taupe'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setInfoMsg('');
                setErrorMsg('');
              }}
              className={`py-2 rounded-full transition ${
                mode === 'register' ? 'bg-petal text-white' : 'text-taupe'
              }`}
            >
              Register
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setInfoMsg('');
              setErrorMsg('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-petal hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </button>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Phone / WhatsApp Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
              />
            </>
          )}

          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
          />

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min. 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
              />
              {mode === 'signin' && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setInfoMsg('');
                      setErrorMsg('');
                    }}
                    className="text-xs text-petal hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-4 py-3 rounded-2xl font-medium">
              {errorMsg}
            </p>
          )}

          {infoMsg && (
            <p className="text-xs text-sage bg-sage-soft px-4 py-3 rounded-2xl font-medium">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-petal text-white text-sm font-semibold hover:bg-petal-dark transition disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'forgot'
              ? 'Send Reset Link'
              : mode === 'register'
              ? 'Create Account'
              : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}