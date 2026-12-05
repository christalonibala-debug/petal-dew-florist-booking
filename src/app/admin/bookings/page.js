'use client';
import { useEffect, useState, useCallback } from 'react';
import { Eye, FileCheck2, X, Calendar, MapPin, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';
import OfficialReceiptModal from '@/components/OfficialReceiptModal';
import CustomSelect from '@/components/CustomSelect';

export default function AdminBookingsPage() {
  const { user, showToast } = useStore();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [proofUrl, setProofUrl] = useState(null);
  const [officialReceiptBooking, setOfficialReceiptBooking] = useState(null);
  const [pickupInput, setPickupInput] = useState('');

  const loadBookings = useCallback(async () => {
    const { data } = await supabase
      .from('bookings')
      .select(`
        *,
        profiles(full_name, email, phone),
        booking_items(quantity, unit_price, products(product_name)),
        payments(payment_id, payment_method, payment_status, proof_url)
      `)
      .order('created_at', { ascending: false });
    setBookings(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    supabase
      .from('bookings')
      .select(`
        *,
        profiles(full_name, email, phone),
        booking_items(quantity, unit_price, products(product_name)),
        payments(payment_id, payment_method, payment_status, proof_url)
      `)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        setBookings(data || []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateBookingStatus = async (booking, nextStatus) => {
    const { error } = await supabase
      .from('bookings')
      .update({ booking_status: nextStatus })
      .eq('booking_id', booking.booking_id);

    if (error) {
      alert(error.message);
      return;
    }

    if (nextStatus === 'confirmed' || nextStatus === 'rejected') {
      await supabase
        .from('payments')
        .update({
          payment_status: nextStatus === 'confirmed' ? 'paid' : 'rejected',
          verified_by: user?.id || null,
        })
        .eq('booking_id', booking.booking_id);
    }

    if (showToast) {
      showToast(
        nextStatus === 'confirmed'
          ? `Order #${booking.booking_id.slice(0, 8)} confirmed & Official Receipt sent!`
          : `Order #${booking.booking_id.slice(0, 8)} updated to ${nextStatus}`
      );
    }
    loadBookings();
  };

  const handleVerifyPickupCode = async (e) => {
    e.preventDefault();
    const cleaned = pickupInput.trim().toUpperCase().replace('PICKUP-', '');
    if (cleaned.length < 6) {
      alert('Masukkan 6 karakter kode Pick-Up (contoh: PICKUP-EB278B atau EB278B).');
      return;
    }

    const matched = bookings.find((b) =>
      b.booking_id.toUpperCase().startsWith(cleaned)
    );

    if (!matched) {
      alert(`Kode PICKUP-${cleaned} tidak ditemukan di daftar booking.`);
      return;
    }

    if (matched.booking_status === 'completed') {
      alert(`Order #${cleaned} (${matched.profiles?.full_name}) sudah pernah diambil (Completed).`);
      return;
    }

    if (!['confirmed', 'ready'].includes(matched.booking_status)) {
      alert(`Order #${cleaned} berstatus "${matched.booking_status}" dan belum terverifikasi lunas.`);
      return;
    }

    await updateBookingStatus(matched, 'completed');
    setPickupInput('');
    if (showToast) {
      showToast(`✓ Pick-Up terverifikasi! Buket untuk ${matched.profiles?.full_name} selesai diserahkan.`);
    }
  };

  const badgeStyle = {
    pending: 'bg-petal-blush text-petal',
    confirmed: 'bg-babyblue-soft text-babyblue-text',
    ready: 'bg-babyblue-soft text-babyblue-text',
    completed: 'bg-sage-soft text-sage',
    rejected: 'bg-rose-100 text-rose-700',
    cancelled: 'bg-alabaster text-taupe',
  };

  const filteredBookings =
    statusFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.booking_status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">
            Booking &amp; Payments
          </h1>
          <p className="text-xs text-taupe">
            Verify customer transfer proof and issue official studio receipts
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {['all', 'pending', 'confirmed', 'ready', 'completed', 'cancelled'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                  statusFilter === st
                    ? 'bg-petal text-white'
                    : 'bg-ivory border border-petal-border text-taupe hover:border-petal'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {/* Quick Studio Pick-Up / Handover Code Verification */}
      <form
        onSubmit={handleVerifyPickupCode}
        className="bg-ivory p-4 rounded-3xl border border-petal-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
      >
        <div className="text-xs">
          <p className="font-bold text-espresso">
            Studio Pick-Up / Handover Verification
          </p>
          <p className="text-taupe">
            Scan customer QR Pass or enter code (e.g.{' '}
            <span className="font-mono font-semibold text-petal">PICKUP-EB278B</span>) to complete handover
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="PICKUP-XXXXXX"
            value={pickupInput}
            onChange={(e) => setPickupInput(e.target.value)}
            className="px-4 py-2 rounded-full bg-alabaster border border-petal-border font-mono text-xs uppercase focus:outline-none focus:border-petal"
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-sage text-white text-xs font-semibold hover:opacity-90 transition shrink-0"
          >
            Verify &amp; Handover
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-taupe">Loading customer bookings...</p>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-ivory rounded-3xl border border-petal-border p-10 text-center text-sm text-taupe">
          No bookings found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((b) => {
            const payment = Array.isArray(b.payments) ? b.payments[0] : b.payments;
            const isVerified = ['confirmed', 'ready', 'completed'].includes(
              b.booking_status
            );

            return (
              <div
                key={b.booking_id}
                className="bg-ivory rounded-3xl border border-petal-border p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center shadow-2xs"
              >
                {/* Left Column: Customer & Bouquet Details (8 cols) */}
                <div className="lg:col-span-8 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-alabaster text-taupe">
                      #{b.booking_id.slice(0, 8)}
                    </span>
                    <span
                      className={`px-3 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        badgeStyle[b.booking_status] || 'bg-alabaster'
                      }`}
                    >
                      {b.booking_status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-taupe">
                      <User className="w-3.5 h-3.5 text-petal" />
                      <strong className="text-espresso">
                        {b.profiles?.full_name}
                      </strong>
                      <span>({b.profiles?.phone || b.profiles?.email})</span>
                    </span>
                  </div>

                  <p className="font-serif text-xl font-bold text-espresso leading-snug">
                    {b.booking_items
                      ?.map((i) => `${i.products?.product_name} (x${i.quantity})`)
                      .join(', ')}
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-taupe">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-petal" />
                      Delivery: <strong className="text-espresso">{b.delivery_date}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-petal" />
                      {b.delivery_address}
                    </span>
                  </div>

                  {b.notes && (
                    <p className="text-xs italic text-petal bg-petal-blush/60 px-3 py-1.5 rounded-xl inline-block">
                      Card Note: “{b.notes}”
                    </p>
                  )}
                </div>

                {/* Right Column: Price, Documents & Status Control (4 cols) */}
                <div className="lg:col-span-4 lg:border-l lg:border-petal-border lg:pl-5 flex flex-col justify-between gap-3">
                  <div className="flex items-baseline justify-between lg:flex-col lg:items-end">
                    <p className="font-serif text-2xl font-bold text-petal">
                      Rp {Number(b.total_amount).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] text-taupe">
                      {payment?.payment_method || 'QRIS'} • Payment:{' '}
                      <strong className="capitalize text-espresso">
                        {payment?.payment_status || 'pending'}
                      </strong>
                    </p>
                  </div>

                  {/* Document Action Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    {payment?.proof_url ? (
                      <button
                        type="button"
                        onClick={() => setProofUrl(payment.proof_url)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-babyblue-soft text-babyblue-text text-xs font-semibold hover:opacity-85 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Proof
                      </button>
                    ) : (
                      <span className="inline-flex items-center justify-center px-3 py-2 rounded-full bg-alabaster text-taupe text-[11px]">
                        No Proof
                      </span>
                    )}

                    {isVerified ? (
                      <button
                        type="button"
                        onClick={() => setOfficialReceiptBooking(b)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-sage-soft text-sage text-xs font-semibold hover:opacity-85 transition"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    ) : (
                      <span className="inline-flex items-center justify-center px-3 py-2 rounded-full bg-alabaster text-taupe text-[11px]">
                        Unverified
                      </span>
                    )}
                  </div>

                  {/* Custom Pastel Status Dropdown */}
                  <CustomSelect
                    value={b.booking_status}
                    onChange={(val) => updateBookingStatus(b, val)}
                    options={[
                      { value: 'pending', label: 'Status: Pending' },
                      { value: 'confirmed', label: 'Confirm & Send Receipt' },
                      { value: 'ready', label: 'Ready for Delivery' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'rejected', label: 'Reject Order' },
                      { value: 'cancelled', label: 'Cancelled' },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Customer Transfer Proof Modal */}
      {proofUrl && (
        <div
          onClick={() => setProofUrl(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-3xl border border-petal-border max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-espresso">
                Customer Transfer Proof
              </h3>
              <button
                onClick={() => setProofUrl(null)}
                className="p-1.5 rounded-full bg-[#FAF5F2] text-taupe hover:text-espresso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden border border-petal-border bg-[#FAF5F2] max-h-[70vh] flex items-center justify-center">
              <img
                src={proofUrl}
                alt="Customer Transfer Proof"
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
        isAdmin={true}
        onSent={loadBookings}
      />
    </div>
  );
}