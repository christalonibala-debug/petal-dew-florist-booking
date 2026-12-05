'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  XCircle,
  Eye,
  FileCheck2,
  X,
  CheckCircle2,
  Ticket,
  QrCode,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';
import OfficialReceiptModal from '@/components/OfficialReceiptModal';

export default function MyBookingsPage() {
  const { user, profile, loadingAuth, showToast } = useStore();
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'passes'
  const [uploadingId, setUploadingId] = useState(null);
  const [proofModalUrl, setProofModalUrl] = useState(null);
  const [officialReceiptBooking, setOfficialReceiptBooking] = useState(null);

  useEffect(() => {
    if (!loadingAuth && !user) {
      router.push('/login');
    }
  }, [user, loadingAuth, router]);

  const fetchOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select(`
        *,
        booking_items(quantity, unit_price, products(product_name, image_url)),
        payments(payment_id, payment_method, payment_status, proof_url)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setBookings(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    let active = true;
    if (user) {
      supabase
        .from('bookings')
        .select(`
          *,
          booking_items(quantity, unit_price, products(product_name, image_url)),
          payments(payment_id, payment_method, payment_status, proof_url)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          if (!active) return;
          setBookings(data || []);
          setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [user]);

  const handleUploadProof = async (booking, file) => {
    if (!file || !user) return;
    setUploadingId(booking.booking_id);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
      const { error: uploadErr } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, file);
      if (uploadErr) throw uploadErr;

      const { data: pubUrl } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName);

      const { error: updateErr } = await supabase
        .from('payments')
        .update({ proof_url: pubUrl.publicUrl })
        .eq('booking_id', booking.booking_id);
      if (updateErr) throw updateErr;

      if (showToast) showToast('Transfer proof uploaded!');
      await fetchOrders();
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploadingId(null);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (
      !confirm(
        'Yakin ingin membatalkan pesanan ini? Pesanan yang dibatalkan tidak dapat dikembalikan.'
      )
    )
      return;

    const { error } = await supabase
      .from('bookings')
      .update({ booking_status: 'cancelled' })
      .eq('booking_id', bookingId);

    if (error) {
      alert('Gagal membatalkan pesanan: ' + error.message);
    } else {
      if (showToast) showToast('Booking berhasil dibatalkan');
      await fetchOrders();
    }
  };

  if (loadingAuth || !user) {
    return (
      <p className="p-12 text-center text-sm text-taupe">
        Redirecting to sign in...
      </p>
    );
  }

  const verifiedBookings = bookings.filter((b) =>
    ['confirmed', 'ready', 'completed'].includes(b.booking_status)
  );

  const statusStyle = {
    pending: 'bg-petal-blush text-petal',
    confirmed: 'bg-babyblue-soft text-babyblue-text',
    ready: 'bg-babyblue-soft text-babyblue-text',
    completed: 'bg-sage-soft text-sage',
    rejected: 'bg-rose-100 text-rose-700',
    cancelled: 'bg-alabaster text-taupe',
  };

  const steps = ['pending', 'confirmed', 'ready', 'completed'];

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold">My Bookings</h1>
          <p className="text-xs text-taupe">
            Real-time status updates, transfer proofs &amp; official studio pick-up passes
          </p>
        </div>

        {/* Filter Tabs: All Orders vs Official Pick-Up Passes */}
        <div className="inline-flex p-1 rounded-full bg-ivory border border-blush-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-full transition ${
              activeTab === 'all' ? 'bg-petal text-white' : 'text-taupe'
            }`}
          >
            All Reservations ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('passes')}
            className={`px-4 py-2 rounded-full transition inline-flex items-center gap-1.5 ${
              activeTab === 'passes' ? 'bg-sage text-white' : 'text-taupe'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            Pick-Up Passes ({verifiedBookings.length})
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-taupe">Loading your bookings...</p>
      ) : activeTab === 'passes' ? (
        verifiedBookings.length === 0 ? (
          <div className="bg-ivory rounded-3xl border border-petal-border p-10 text-center text-sm text-taupe">
            Belum ada Official Receipt / Pick-Up Pass. Pass akan otomatis muncul di sini setelah Admin mengonfirmasi pembayaran Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {verifiedBookings.map((b) => {
              const shortCode = b.booking_id.slice(0, 6).toUpperCase();
              const pickupCode = `PICKUP-${shortCode}`;
              return (
                <div
                  key={b.booking_id}
                  className="bg-ivory rounded-3xl border border-petal-border p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-blush-border pb-3">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-5 h-5 text-petal" />
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-taupe">
                          Official Pick-Up Code
                        </p>
                        <p className="font-mono font-bold text-base text-petal">
                          {pickupCode}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-sage-soft text-sage text-[11px] font-semibold capitalize">
                      {b.booking_status}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-serif text-lg font-bold text-cocoa">
                      {b.booking_items
                        ?.map((i) => `${i.products?.product_name} (x${i.quantity})`)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-taupe">
                      Scheduled Date: <strong>{b.delivery_date}</strong>
                    </p>
                    <p className="text-xs text-taupe">
                      Destination: {b.delivery_address}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setOfficialReceiptBooking({ ...b, profiles: profile })
                    }
                    className="w-full py-2.5 rounded-full bg-sage text-white text-xs font-semibold hover:opacity-90 transition flex items-center justify-center gap-1.5"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    Open Official Receipt &amp; Pass
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : bookings.length === 0 ? (
        <div className="bg-ivory rounded-3xl border border-petal-border p-10 text-center text-sm text-taupe">
          You haven’t placed any bouquet bookings yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const payment = Array.isArray(b.payments) ? b.payments[0] : b.payments;
            const currentStepIdx = steps.indexOf(b.booking_status);
            const hasOfficialReceipt = ['confirmed', 'ready', 'completed'].includes(
              b.booking_status
            );

            return (
              <div
                key={b.booking_id}
                className="bg-ivory rounded-2xl border border-petal-border p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-taupe">
                        #{b.booking_id.slice(0, 8)}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize ${
                          statusStyle[b.booking_status] || 'bg-alabaster'
                        }`}
                      >
                        {b.booking_status}
                      </span>
                    </div>
                    <p className="font-serif text-xl font-bold">
                      {b.booking_items
                        ?.map((i) => `${i.products?.product_name} (x${i.quantity})`)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-taupe">
                      Delivery: {b.delivery_date} • {b.delivery_address}
                    </p>
                    {b.notes && (
                      <p className="text-xs italic text-petal">Card Note: “{b.notes}”</p>
                    )}

                    {b.booking_status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-babyblue-soft text-babyblue-text text-xs font-semibold cursor-pointer hover:opacity-80">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingId === b.booking_id
                              ? 'Uploading...'
                              : payment?.proof_url
                              ? 'Replace Transfer Proof'
                              : 'Upload Transfer Proof'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleUploadProof(b, e.target.files?.[0])
                            }
                          />
                        </label>

                        <button
                          onClick={() => handleCancelBooking(b.booking_id)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel Order
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="sm:text-right space-y-2">
                    <p className="text-xs text-taupe">
                      {payment?.payment_method} ({payment?.payment_status})
                    </p>
                    <p className="font-bold text-base text-petal">
                      Rp {Number(b.total_amount).toLocaleString('id-ID')}
                    </p>
                    <div className="flex flex-wrap sm:justify-end gap-1.5">
                      {payment?.proof_url && (
                        <button
                          type="button"
                          onClick={() => setProofModalUrl(payment.proof_url)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-babyblue-soft text-babyblue-text text-[11px] font-semibold hover:opacity-80 transition"
                        >
                          <Eye className="w-3 h-3" />
                          My Proof
                        </button>
                      )}
                      {hasOfficialReceipt && (
                        <button
                          type="button"
                          onClick={() =>
                            setOfficialReceiptBooking({ ...b, profiles: profile })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sage-soft text-sage text-[11px] font-semibold hover:opacity-80 transition"
                        >
                          <FileCheck2 className="w-3 h-3" />
                          Official Receipt
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Visual Order Progress Bar */}
                {currentStepIdx !== -1 && (
                  <div className="pt-3 border-t border-blush-border grid grid-cols-4 gap-2 text-center">
                    {steps.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div
                          key={step}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold capitalize flex items-center justify-center gap-1 ${
                            done
                              ? 'bg-sage-soft text-sage'
                              : 'bg-cream text-taupe/60'
                          }`}
                        >
                          {done && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                          <span>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Customer Transfer Proof Modal */}
      {proofModalUrl && (
        <div
          onClick={() => setProofModalUrl(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-3xl border border-petal-border max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-cocoa">
                My Transfer Proof
              </h3>
              <button
                onClick={() => setProofModalUrl(null)}
                className="p-1.5 rounded-full bg-[#FAF5F2] text-taupe hover:text-cocoa"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden border border-blush-border bg-[#FAF5F2] max-h-[70vh] flex items-center justify-center">
              <img
                src={proofModalUrl}
                alt="My Transfer Proof"
                className="w-full h-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Official Studio Receipt Modal */}
      <OfficialReceiptModal
        booking={officialReceiptBooking}
        onClose={() => setOfficialReceiptBooking(null)}
      />
    </div>
  );
}