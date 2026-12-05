'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Trash2, Plus, Minus, CalendarCheck, PlusCircle, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/context/StoreContext';
import CustomSelect from '@/components/CustomSelect';

export default function CartDrawer() {
  const {
    user,
    cart,
    updateQty,
    clearCart,
    cartTotal,
    cartOpen,
    setCartOpen,
  } = useStore();
  const router = useRouter();

  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [proofFile, setProofFile] = useState(null);
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!cartOpen) return null;

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      setCartOpen(false);
      router.push('/login');
      return;
    }
    if (cart.length === 0) return;

    if (deliveryAddress.trim().length < 10) {
      setFormError('Mohon isi alamat pengiriman lengkap beserta nomor WhatsApp penerima.');
      return;
    }

    if (!proofFile) {
      setFormError('Wajib mengunggah bukti pembayaran (foto/screenshot transfer atau QRIS) sebelum melakukan booking.');
      return;
    }

    if (!agreedPolicy) {
      setFormError('Silakan centang persetujuan kebijakan pemesanan Petal & Dew terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const fileExt = proofFile.name.split('.').pop();
      const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
      const { error: uploadErr } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, proofFile);
      if (uploadErr) throw uploadErr;

      const { data: pubUrl } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName);
      const proofUrl = pubUrl.publicUrl;

      const { data: booking, error: bookErr } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          delivery_date: deliveryDate,
          delivery_address: deliveryAddress.trim(),
          total_amount: cartTotal,
          notes: notes.trim(),
          booking_status: 'pending',
        })
        .select()
        .single();
      if (bookErr) throw bookErr;

      const itemsPayload = cart.map((item) => ({
        booking_id: booking.booking_id,
        product_id: item.product.product_id,
        quantity: item.qty,
        unit_price: item.product.price,
        subtotal: Number(item.product.price) * item.qty,
      }));
      const { error: itemsErr } = await supabase
        .from('booking_items')
        .insert(itemsPayload);
      if (itemsErr) throw itemsErr;

      const { error: payErr } = await supabase.from('payments').insert({
        booking_id: booking.booking_id,
        payment_method: paymentMethod,
        payment_status: 'pending',
        amount: cartTotal,
        payment_date: new Date().toISOString(),
        proof_url: proofUrl,
      });
      if (payErr) throw payErr;

      clearCart();
      setProofFile(null);
      setAgreedPolicy(false);
      setCartOpen(false);
      router.push('/orders');
    } catch (err) {
      setFormError('Booking gagal: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => setCartOpen(false)}
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FFFDF9] h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl border-l border-blush-border"
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-blush-border pb-4">
            <h2 className="font-serif text-2xl font-bold text-cocoa">
              Your Bouquet Bag
            </h2>
            <button
              onClick={() => setCartOpen(false)}
              className="p-2 rounded-full hover:bg-[#F7F1EE] text-taupe"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-taupe text-sm">
                Your bouquet bag is currently empty.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-5 py-2.5 rounded-full bg-petal text-white text-xs font-semibold hover:bg-petal-dark transition"
              >
                Browse Bouquets
              </button>
            </div>
          ) : (
            <>
              {/* Scrollable Visual Flower Strip */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                    Selected Blooms ({cart.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      router.push('/#catalog');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-petal hover:underline"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Add Another
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                  {cart.map(({ product, qty }) => (
                    <div
                      key={product.product_id}
                      className="min-w-[140px] w-[140px] shrink-0 snap-start bg-[#FAF5F2] rounded-2xl border border-petal-border overflow-hidden"
                    >
                      <div className="h-24 bg-[#F2EAE6] relative">
                        <img
                          src={
                            product.image_url ||
                            'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=400&q=80'
                          }
                          alt={product.product_name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-cocoa text-white text-[10px] font-bold">
                          x{qty}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="text-xs font-semibold text-cocoa truncate">
                          {product.product_name}
                        </p>
                        <p className="text-[11px] text-petal font-medium">
                          Rp {Number(product.price).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quantity & Remove Controls */}
              <div className="space-y-2.5">
                {cart.map(({ product, qty }) => (
                  <div
                    key={product.product_id}
                    className="flex items-center justify-between bg-[#FAF5F2] p-3.5 rounded-2xl border border-petal-border"
                  >
                    <div>
                      <p className="font-semibold text-sm text-cocoa">
                        {product.product_name}
                      </p>
                      <p className="text-xs text-petal font-medium">
                        Rp {(Number(product.price) * qty).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQty(product.product_id, -1)}
                        className="p-1 rounded-full bg-[#FFFDF9] border border-blush-border"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-semibold w-4 text-center">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(product.product_id, 1)}
                        className="p-1 rounded-full bg-[#FFFDF9] border border-blush-border"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQty(product.product_id, -qty)}
                        className="p-1 text-taupe hover:text-petal ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Booking Form */}
              <form
                onSubmit={handleBookingSubmit}
                className="space-y-3.5 pt-4 border-t border-blush-border"
              >
                <h3 className="font-serif text-lg font-bold text-cocoa">
                  Reservation Details
                </h3>

                <div>
                  <label className="block text-xs font-medium text-taupe mb-1">
                    Delivery Date <span className="text-petal">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5F2] border border-blush-border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-taupe mb-1">
                    Recipient Address &amp; WhatsApp <span className="text-petal">*</span>
                  </label>
                  <textarea
                    required
                    rows="2"
                    placeholder="Full street address, recipient name & active WhatsApp..."
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5F2] border border-blush-border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-taupe mb-1">
                    Greeting Card Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Write a sweet message..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5F2] border border-blush-border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-taupe mb-1">
                    Payment Method <span className="text-petal">*</span>
                  </label>
                  <CustomSelect
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                    buttonClassName="!rounded-xl !bg-[#FAF5F2] !py-2.5 !text-sm !font-normal"
                    options={[
                      { value: 'QRIS', label: 'QRIS Instant' },
                      {
                        value: 'Bank Transfer',
                        label: 'Bank Transfer (BCA 8830-1928-44 a.n. Petal & Dew)',
                      },
                    ]}
                  />
                  {paymentMethod === 'QRIS' ? (
                    <div className="mt-2 bg-[#FAF5F2] border border-blush-border rounded-2xl p-4 text-center space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-cocoa border-b border-blush-border pb-2">
                        <span>QRIS • PETAL &amp; DEW STUDIO</span>
                        <span className="text-petal">NMID: ID10269988123</span>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-blush-border inline-block shadow-2xs">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                            `00020101021226580014ID.CO.QRIS.WWW01189360001400000000000215ID102699881230303UME520459925303360540${cartTotal}5802ID5919PETAL & DEW STUDIO6007JAKARTA6304`
                          )}`}
                          alt="Dynamic Studio QRIS Code"
                          className="w-36 h-36 mx-auto"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-cocoa">
                          Total: Rp {cartTotal.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-taupe">
                          Scan with GoPay, OVO, DANA, ShopeePay, or Mobile Banking, then upload the receipt below.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-taupe mt-1.5 bg-[#FDEEF2] px-3 py-2 rounded-xl">
                      Transfer ke <strong>BCA 8830-1928-44</strong> a.n. <strong>Petal &amp; Dew Studio</strong> sesuai nominal total (Rp {cartTotal.toLocaleString('id-ID')}).
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-taupe mb-1">
                    Upload Payment Receipt <span className="text-petal">* (Required)</span>
                  </label>
                  <input
                    type="file"
                    required
                    accept="image/*"
                    onChange={(e) => {
                      setProofFile(e.target.files?.[0] || null);
                      setFormError('');
                    }}
                    className="w-full text-xs text-taupe file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#FDEEF2] file:text-petal file:font-medium"
                  />
                  {proofFile ? (
                    <p className="text-[11px] text-sage font-medium mt-1">
                      ✓ File terpilih: {proofFile.name}
                    </p>
                  ) : (
                    <p className="text-[11px] text-taupe mt-1">
                      Format JPG/PNG. Booking tidak dapat diproses tanpa bukti transfer.
                    </p>
                  )}
                </div>

                {/* Studio Booking Policy Box */}
                <div className="bg-[#FAF5F2] p-3.5 rounded-2xl border border-blush-border space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-cocoa">
                    <ShieldCheck className="w-4 h-4 text-petal" />
                    <span>Studio Booking Policy</span>
                  </div>
                  <ul className="text-[11px] text-taupe space-y-1 list-disc pl-4">
                    <li>Reservasi baru masuk antrean florist setelah bukti pembayaran valid diunggah.</li>
                    <li>Pembatalan mandiri hanya berlaku selama status masih <strong>Pending</strong>.</li>
                    <li>Perubahan jadwal pengiriman maksimal H-1 sebelum tanggal kirim.</li>
                  </ul>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer text-xs text-cocoa">
                    <input
                      type="checkbox"
                      checked={agreedPolicy}
                      onChange={(e) => {
                        setAgreedPolicy(e.target.checked);
                        setFormError('');
                      }}
                      className="mt-0.5 accent-petal"
                    />
                    <span>Saya telah mengunggah bukti pembayaran yang valid dan menyetujui kebijakan studio.</span>
                  </label>
                </div>

                {formError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2.5 rounded-xl font-medium">
                    {formError}
                  </p>
                )}

                <div className="pt-3 border-t border-blush-border flex items-center justify-between font-bold text-base">
                  <span>Total Amount</span>
                  <span className="text-petal">
                    Rp {cartTotal.toLocaleString('id-ID')}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || (user && (!proofFile || !agreedPolicy))}
                  className="w-full py-3.5 rounded-full bg-petal text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-petal-dark transition disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {submitting
                    ? 'Confirming Reservation...'
                    : user
                    ? 'Submit Booking & Payment'
                    : 'Sign In to Complete Booking'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}