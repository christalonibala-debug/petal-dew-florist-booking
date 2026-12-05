'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';

export default function AdminLayout({ children }) {
  const { profile, loadingAuth } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loadingAuth && profile?.role !== 'admin') {
      router.push('/');
    }
  }, [profile, loadingAuth, router]);

  const isAuthorized = !loadingAuth && profile?.role === 'admin';

  const navItems = [
    { href: '/admin/bookings', label: 'Booking & Payments' },
    { href: '/admin/products', label: 'Product Management' },
    { href: '/admin/reports', label: 'Sales Reports' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row gap-8">
      <aside className="w-full md:w-60 shrink-0 space-y-2">
        <div className="px-4 py-2">
          <span className="px-2.5 py-1 rounded-full bg-babyblue-soft text-babyblue-text text-[11px] font-bold">
            Admin Studio
          </span>
        </div>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname === item.href
                ? 'bg-petal-blush text-petal font-semibold'
                : 'text-taupe hover:bg-ivory'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </aside>
      <main className="flex-1">
        <Suspense fallback={<p className="p-10 text-center text-sm text-taupe">Loading studio...</p>}>
          <div className={isAuthorized ? 'block' : 'hidden'}>{children}</div>
        </Suspense>
      </main>
    </div>
  );
}