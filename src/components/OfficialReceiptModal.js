'use client';
import { useState } from 'react';
import { X, Printer, CheckCircle2, Flower2, Send, QrCode } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function OfficialReceiptModal({
  booking,
  onClose,
  isAdmin = false,
  onSent,
}) {
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!booking) return null;

  const payment = Array.isArray(booking.payments)
    ? booking.payments[0]
    : booking.payments;

  const shortCode = booking.booking_id.slice(0, 6).toUpperCase();
  const invoiceNo = `INV-${booking.delivery_date?.replaceAll('-', '') || '2026'}-${shortCode}`;
  const pickupCode = `PICKUP-${shortCode}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
    pickupCode
  )}`;

  const handleSendToAccount = async () => {
    setSending(true);
    try {
      await supabase
        .from('payments')
        .update({ payment_status: 'paid' })
        .eq('booking_id', booking.booking_id);

      if (booking.booking_status === 'pending') {
        await supabase
          .from('bookings')
          .update({ booking_status: 'confirmed' })
          .eq('booking_id', booking.booking_id);
      }

      setSentSuccess(true);
      if (onSent) onSent();
    } catch (err) {
      alert('Gagal mengirim receipt: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  const handlePrintCleanPdf = () => {
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk menyimpan PDF.');
      return;
    }

    const itemsRowsHtml = (booking.booking_items || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #f0dfe4;font-weight:600;color:#2b2124;">
            ${item.products?.product_name || 'Bouquet'}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #f0dfe4;text-align:center;color:#6f5e63;">
            ${item.quantity}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #f0dfe4;text-align:right;font-weight:600;color:#2b2124;">
            Rp ${(Number(item.unit_price) * Number(item.quantity)).toLocaleString('id-ID')}
          </td>
        </tr>`
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${invoiceNo} - Petal & Dew Official Receipt</title>
          <style>
            @page { size: A4 portrait; margin: 14mm; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              color: #2b2124;
              background: #ffffff;
              margin: 0;
              padding: 0;
            }
            .card {
              max-width: 620px;
              margin: 0 auto;
              border: 1.5px solid #f0dfe4;
              border-radius: 20px;
              padding: 28px;
              background: #fffdf9;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #f0dfe4;padding-bottom:16px;margin-bottom:18px;">
              <div>
                <h1 style="margin:0;font-size:22px;color:#2b2124;">Petal &amp; Dew Studio</h1>
                <p style="margin:2px 0 0;font-size:12px;color:#6f5e63;">Official Payment Receipt &amp; Pick-Up Pass</p>
              </div>
              <span style="background:#e8f3ec;color:#3d7a57;font-size:11px;font-weight:700;padding:6px 12px;border-radius:999px;">
                ✓ PAID &amp; VERIFIED
              </span>
            </div>

            <div style="background:#faf5f2;border:1px solid #f0dfe4;border-radius:14px;padding:16px;margin-bottom:16px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:12px;">
                <div>
                  <div style="color:#6f5e63;">Receipt Number</div>
                  <div style="font-family:monospace;font-weight:700;font-size:13px;">${invoiceNo}</div>
                </div>
                <div style="text-align:right;">
                  <div style="color:#6f5e63;">Scheduled Date</div>
                  <div style="font-weight:700;font-size:13px;">${booking.delivery_date}</div>
                </div>
              </div>

              <div style="border-top:1px solid #f0dfe4;padding-top:12px;display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-size:12px;color:#6f5e63;">Studio Pick-Up / Handover Pass</div>
                  <div style="display:inline-block;margin-top:4px;font-family:monospace;font-weight:700;font-size:15px;background:#fdeef2;color:#d95d79;padding:4px 10px;border-radius:8px;">
                    ${pickupCode}
                  </div>
                  <div style="font-size:11px;color:#6f5e63;margin-top:4px;">
                    Scan QR or present this code upon pick-up / courier handover
                  </div>
                </div>
                <img src="${qrImageUrl}" width="76" height="76" style="background:#fff;padding:4px;border:1px solid #f0dfe4;border-radius:10px;" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;font-size:12px;">
              <div style="background:#faf5f2;border:1px solid #f0dfe4;border-radius:14px;padding:12px;">
                <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#6f5e63;">Billed To</div>
                <div style="font-weight:700;margin-top:4px;">${booking.profiles?.full_name || 'Valued Customer'}</div>
                <div style="color:#6f5e63;margin-top:2px;">${booking.profiles?.phone || booking.profiles?.email || '-'}</div>
              </div>
              <div style="background:#faf5f2;border:1px solid #f0dfe4;border-radius:14px;padding:12px;">
                <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#6f5e63;">Pick-Up / Delivery Info</div>
                <div style="margin-top:4px;">${booking.delivery_address}</div>
              </div>
            </div>

            <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #f0dfe4;border-radius:12px;overflow:hidden;margin-bottom:16px;">
              <thead>
                <tr style="background:#faf5f2;color:#6f5e63;text-transform:uppercase;font-size:11px;">
                  <th style="padding:10px 12px;text-align:left;">Arrangement</th>
                  <th style="padding:10px 12px;text-align:center;">Qty</th>
                  <th style="padding:10px 12px;text-align:right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>${itemsRowsHtml}</tbody>
            </table>

            <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid #f0dfe4;padding-top:14px;">
              <div style="font-size:12px;color:#6f5e63;">
                <div>Method: <strong style="color:#2b2124;">${payment?.payment_method || 'QRIS'}</strong></div>
                ${booking.notes ? `<div style="font-style:italic;color:#d95d79;margin-top:4px;">Card: “${booking.notes}”</div>` : ''}
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px;color:#6f5e63;">Total Paid</div>
                <div style="font-size:22px;font-weight:700;color:#d95d79;">
                  Rp ${Number(booking.total_amount).toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 300);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF9] rounded-3xl border border-petal-border max-w-lg w-full p-6 md:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header Studio */}
        <div className="flex items-start justify-between border-b border-blush-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-petal text-white flex items-center justify-center">
              <Flower2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-cocoa">
                Petal &amp; Dew Studio
              </h3>
              <p className="text-[11px] text-taupe">
                Official Payment Receipt &amp; Pick-Up Pass
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-[#FAF5F2] text-taupe hover:text-cocoa"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Invoice Meta, Pick-Up Code & Paid Stamp */}
        <div className="bg-[#FAF5F2] p-4 rounded-2xl border border-blush-border space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-taupe">Receipt Number</p>
              <p className="font-mono font-bold text-cocoa">{invoiceNo}</p>
            </div>
            <div>
              <p className="text-taupe">Scheduled Date</p>
              <p className="font-semibold text-cocoa">{booking.delivery_date}</p>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sage-soft text-sage font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              PAID &amp; VERIFIED
            </span>
          </div>

          <div className="pt-2.5 border-t border-blush-border flex items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-taupe">
                <QrCode className="w-4 h-4 text-petal" />
                <span>Studio Pick-Up / Handover Pass</span>
              </div>
              <span className="inline-block font-mono font-bold text-sm px-3 py-1 rounded-lg bg-petal-blush text-petal">
                {pickupCode}
              </span>
              <p className="text-[10px] text-taupe">
                Scan QR atau sebutkan kode di kasir saat pengambilan
              </p>
            </div>

            <div className="bg-white p-1.5 rounded-xl border border-blush-border shrink-0">
              <img
                src={qrImageUrl}
                alt={`QR ${pickupCode}`}
                className="w-16 h-16"
              />
            </div>
          </div>
        </div>

        {/* Customer & Delivery Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-[#FAF5F2] p-3.5 rounded-2xl border border-blush-border space-y-1">
            <p className="text-[11px] font-semibold uppercase text-taupe">
              Billed To
            </p>
            <p className="font-bold text-cocoa">
              {booking.profiles?.full_name || 'Valued Customer'}
            </p>
            <p className="text-taupe">
              {booking.profiles?.phone || booking.profiles?.email || '-'}
            </p>
          </div>
          <div className="bg-[#FAF5F2] p-3.5 rounded-2xl border border-blush-border space-y-1">
            <p className="text-[11px] font-semibold uppercase text-taupe">
              Pick-Up / Delivery Info
            </p>
            <p className="text-cocoa leading-relaxed">
              {booking.delivery_address}
            </p>
          </div>
        </div>

        {/* Itemized Bouquet List */}
        <div className="border border-blush-border rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF5F2] border-b border-blush-border text-taupe uppercase">
              <tr>
                <th className="p-3">Arrangement</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blush-border">
              {booking.booking_items?.map((item, idx) => (
                <tr key={idx}>
                  <td className="p-3 font-medium text-cocoa">
                    {item.products?.product_name}
                  </td>
                  <td className="p-3 text-center text-taupe">{item.quantity}</td>
                  <td className="p-3 text-right font-semibold text-cocoa">
                    Rp{' '}
                    {(
                      Number(item.unit_price) * Number(item.quantity)
                    ).toLocaleString('id-ID')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Payment Summary */}
        <div className="flex items-center justify-between pt-2 border-t border-blush-border">
          <div className="text-xs text-taupe">
            <p>
              Method:{' '}
              <strong className="text-cocoa">
                {payment?.payment_method || 'QRIS'}
              </strong>
            </p>
            {booking.notes && (
              <p className="italic text-petal mt-0.5">Card: “{booking.notes}”</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[11px] text-taupe">Total Paid</p>
            <p className="font-serif text-2xl font-bold text-petal">
              Rp {Number(booking.total_amount).toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-center text-taupe bg-[#FAF5F2] py-2 px-3 rounded-xl">
          Present this Official Receipt &amp; Code <strong>{pickupCode}</strong> upon bouquet pick-up or courier handover.
        </p>

        {sentSuccess && (
          <p className="text-xs text-sage bg-sage-soft px-4 py-2.5 rounded-2xl text-center font-semibold">
            ✓ E-Receipt &amp; Pick-Up Pass ({pickupCode}) telah dikirim ke akun{' '}
            {booking.profiles?.full_name}!
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          {isAdmin && (
            <button
              type="button"
              disabled={sending}
              onClick={handleSendToAccount}
              className="flex-1 py-3 px-4 rounded-full bg-sage text-white text-xs font-semibold hover:opacity-90 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {sending
                ? 'Sending...'
                : sentSuccess
                ? 'Sent to Customer Account ✓'
                : 'Send to Customer Account'}
            </button>
          )}
          <button
            type="button"
            onClick={handlePrintCleanPdf}
            className="flex-1 py-3 px-4 rounded-full bg-petal text-white text-xs font-semibold hover:bg-petal-dark transition flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Save Clean PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 rounded-full border border-blush-border bg-[#FAF5F2] text-cocoa text-xs font-semibold hover:border-petal transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}