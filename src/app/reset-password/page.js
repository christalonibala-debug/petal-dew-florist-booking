'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Tangkap sesi recovery saat user mengklik tautan dari email Supabase
    supabase.auth.getSession().then(() => setReady(true));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert('Konfirmasi password tidak cocok.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setSaving(false);

    if (error) {
      alert('Gagal memperbarui password: ' + error.message);
    } else {
      alert('Password berhasil diperbarui! Silakan gunakan password baru Anda.');
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-ivory rounded-3xl border border-petal-border p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-full bg-petal-blush text-petal flex items-center justify-center mx-auto">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-cocoa">
            Set New Password
          </h1>
          <p className="text-xs text-taupe">
            {ready
              ? 'Masukkan password baru untuk akun Petal & Dew Anda'
              : 'Memverifikasi tautan pemulihan...'}
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min. 6 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-cream border border-blush-border text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-full bg-petal text-white text-sm font-semibold hover:bg-petal-dark transition disabled:opacity-50"
          >
            {saving ? 'Saving New Password...' : 'Save New Password'}
          </button>
        </form>
      </div>
    </div>
  );
}