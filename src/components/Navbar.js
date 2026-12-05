'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Flower2, LogOut, User, Bell } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';

export default function Navbar() {
  const { user, profile, cart, setCartOpen, signOut } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [seenKeys, setSeenKeys] = useState([]);

  const isAuthPage = pathname === '/login' || pathname === '/reset-password';
  const isAdmin = profile?.role === 'admin';
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const storageKey = user ? `petal_seen_notifs_${user.id}` : null;

  const markKeysAsSeen = (keysToMark) => {
    if (!storageKey || keysToMark.length === 0) return;
    setSeenKeys((prev) => {
      const merged = Array.from(new Set([...prev, ...keysToMark]));
      localStorage.setItem(storageKey, JSON.stringify(merged));
      return merged;
    });
  };

  useEffect(() => {
    let active = true;
    if (!user || !profile) return;

    const savedSeen = JSON.parse(localStorage.getItem(`petal_seen_notifs_${user.id}`) || '[]');

    const loadNotifications = async () => {
      if (profile.role === 'admin') {
        const { data } = await supabase
          .from('bookings')
          .select('booking_id, booking_status, delivery_date, profiles(full_name)')
          .in('booking_status', ['pending', 'cancelled'])
          .order('created_at', { ascending: false })
          .limit(6);

        if (!active) return;
        const list = (data || []).map((b) => ({
          id: b.booking_id,
          seenKey: `${b.booking_id}:${b.booking_status}`,
          title:
            b.booking_status === 'cancelled'
              ? `Order #${b.booking_id.slice(0, 8)} dibatalkan oleh ${b.profiles?.full_name || 'Customer'}`
              : `Pesanan baru #${b.booking_id.slice(0, 8)} dari ${b.profiles?.full_name || 'Customer'} menunggu verifikasi`,
          sub: `Jadwal kirim: ${b.delivery_date}`,
          href: '/admin/bookings',
        }));
        setSeenKeys(savedSeen);
        setNotifications(list);
      } else {
        const { data } = await supabase
          .from('bookings')
          .select('booking_id, booking_status, delivery_date')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(6);

        if (!active) return;
        const statusLabel = {
          pending: 'Menunggu verifikasi pembayaran oleh Admin',
          confirmed:
            'Official Receipt & Pick-Up Pass telah dikirim ke akun Anda! Klik untuk lihat bukti ambil',
          ready:
            'Buket Anda siap diambil/dikirim! Tunjukkan Pick-Up Pass Anda',
          completed: 'Pesanan telah selesai (Completed)',
          rejected: 'Pembayaran/pesanan ditolak. Silakan cek detail booking',
          cancelled: 'Anda membatalkan pesanan ini',
        };

        const list = (data || []).map((b) => ({
          id: b.booking_id,
          seenKey: `${b.booking_id}:${b.booking_status}`,
          title: `Order #${b.booking_id.slice(0, 8)} — ${b.booking_status.toUpperCase()}`,
          sub: statusLabel[b.booking_status] || `Status: ${b.booking_status}`,
          href: '/orders',
        }));

        // Jika customer sudah membuka halaman /orders, tandai semua status saat ini telah terbaca
        if (pathname === '/orders') {
          const allKeys = Array.from(new Set([...savedSeen, ...list.map((i) => i.seenKey)]));
          localStorage.setItem(`petal_seen_notifs_${user.id}`, JSON.stringify(allKeys));
          setSeenKeys(allKeys);
        } else {
          setSeenKeys(savedSeen);
        }

        setNotifications(list);
      }
    };

    loadNotifications();
    return () => {
      active = false;
    };
  }, [user, profile, pathname]);

  const unreadCount = notifications.filter((n) => !seenKeys.includes(n.seenKey)).length;

  const handleToggleBell = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next && !isAdmin) {
        markKeysAsSeen(notifications.map((n) => n.seenKey));
      }
      return next;
    });
  };

  const handleConfirmSignOut = async () => {
    setConfirmLogout(false);
    await signOut();
    router.push('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur-md border-b border-blush-border">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-petal flex items-center justify-center text-white">
              <Flower2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-xl font-bold text-cocoa tracking-tight">
                Petal <span className="text-petal">&amp;</span> Dew
              </span>
              <p className="text-[10px] uppercase tracking-[0.2em] text-taupe -mt-1">
                Botanical Studio
              </p>
            </div>
          </Link>

          {!isAuthPage && (
            <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-taupe">
              <Link href="/" className="hover:text-petal transition">
                Bouquet Catalog
              </Link>
              {user && !isAdmin && (
                <Link href="/orders" className="hover:text-petal transition">
                  My Bookings
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/admin/bookings"
                  className="px-3 py-1 rounded-full bg-babyblue-soft text-babyblue-text text-xs font-semibold"
                >
                  Admin Studio
                </Link>
              )}
            </nav>
          )}

          <div className="flex items-center gap-2.5">
            {!isAdmin && !isAuthPage && (
              <button
                onClick={() => setCartOpen(true)}
                className="relative flex items-center gap-2 px-4 py-2 rounded-full bg-petal-blush text-petal font-medium text-sm hover:bg-petal hover:text-white transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Bag</span>
                {itemCount > 0 && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-petal text-white">
                    {itemCount}
                  </span>
                )}
              </button>
            )}

            {/* Notification Bell Dropdown */}
            {user && !isAuthPage && (
              <div className="relative">
                <button
                  onClick={handleToggleBell}
                  title="Notifications"
                  className="relative p-2.5 rounded-full bg-ivory border border-blush-border text-taupe hover:text-petal hover:border-petal transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-petal text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-[#FFFDF9] rounded-2xl border border-petal-border shadow-xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-blush-border flex items-center justify-between bg-[#FAF5F2]">
                      <span className="text-xs font-bold text-cocoa">
                        {isAdmin ? 'Admin Studio Alerts' : 'Order Updates'}
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-taupe hover:text-petal"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-blush-border">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-taupe text-center">
                          Belum ada pemberitahuan baru.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.href}
                            onClick={() => {
                              markKeysAsSeen([n.seenKey]);
                              setNotifOpen(false);
                            }}
                            className="block px-4 py-3 hover:bg-[#FAF5F2] transition space-y-0.5"
                          >
                            <p className="text-xs font-semibold text-cocoa">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-taupe leading-snug">
                              {n.sub}
                            </p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  title="Edit Profile"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-ivory border border-blush-border text-xs text-taupe hover:border-petal transition"
                >
                  <User className="w-3.5 h-3.5 text-petal" />
                  <span>
                    Hi,{' '}
                    <strong className="text-cocoa">
                      {profile?.full_name || user.email?.split('@')[0]}
                    </strong>
                  </span>
                </Link>
                <button
                  onClick={() => setConfirmLogout(true)}
                  title="Sign Out"
                  className="p-2 rounded-full border border-blush-border text-taupe hover:text-petal hover:bg-ivory transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-petal text-white text-sm font-semibold shadow-sm hover:bg-petal-dark transition"
              >
                <User className="w-4 h-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Solid Two-Step Sign Out Confirmation Modal */}
      {confirmLogout && (
        <div
          onClick={() => setConfirmLogout(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-3xl border border-petal-border max-w-sm w-full p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="w-11 h-11 rounded-full bg-petal-blush text-petal flex items-center justify-center mx-auto">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif text-xl font-bold text-cocoa">
                Sign Out of Studio?
              </h3>
              <p className="text-xs text-taupe">
                Are you sure you want to end your current session,{' '}
                <strong>{profile?.full_name || 'Member'}</strong>?
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="flex-1 py-2.5 rounded-full border border-blush-border bg-[#FAF5F2] text-cocoa text-xs font-semibold hover:border-petal transition"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={handleConfirmSignOut}
                className="flex-1 py-2.5 rounded-full bg-petal text-white text-xs font-semibold hover:bg-petal-dark transition"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}