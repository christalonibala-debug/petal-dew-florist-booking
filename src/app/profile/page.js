'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';

export default function ProfilePage() {
  const { user, profile, loadingAuth } = useStore();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!loadingAuth && !user) {
      router.push('/login');
    }
  }, [user, loadingAuth, router]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  if (loadingAuth || !user) {
    return <p className="p-12 text-center text-sm text-taupe">Loading profile...</p>;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('user_id', user.id);

    setSaving(false);
    if (error) {
      alert(error.message);
    } else {
      setSavedMsg('Profile updated! Refreshing...');
      window.location.reload();
    }
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-ivory rounded-3xl border border-petal-border p-8 space-y-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-petal-blush text-petal text-xs font-semibold capitalize">
            {profile?.role || 'customer'} Account
          </span>
          <h1 className="font-serif text-3xl font-bold mt-3">Edit Profile</h1>
          <p className="text-xs text-taupe">
            Update your contact details for bouquet deliveries
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-taupe mb-1">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user.email || ''}
              className="w-full px-4 py-3 rounded-xl bg-alabaster border border-blush-border text-sm text-taupe cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-taupe mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-cream border border-blush-border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-taupe mb-1">
              Phone / WhatsApp Number
            </label>
            <input
              type="tel"
              placeholder="e.g. 08123456789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-cream border border-blush-border text-sm"
            />
          </div>

          {savedMsg && (
            <p className="text-xs font-semibold text-sage">{savedMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-full bg-petal text-white text-sm font-semibold hover:bg-petal-dark transition"
          >
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}