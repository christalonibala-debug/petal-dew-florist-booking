'use client';
import { useState } from 'react';
import { Download, BarChart3, Printer } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import CustomSelect from '@/components/CustomSelect';

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState('bookings');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [rows, setRows] = useState([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);

  const generateReport = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (reportType === 'bookings') {
        const { data, error } = await supabase
          .from('bookings')
          .select(`
            booking_id,
            delivery_date,
            booking_status,
            total_amount,
            profiles(full_name, email),
            payments(payment_method, payment_status)
          `)
          .gte('delivery_date', startDate)
          .lte('delivery_date', endDate)
          .order('delivery_date', { ascending: false });
        if (error) throw error;
        setRows(data || []);
      } else {
        const { data, error } = await supabase
          .from('booking_items')
          .select(`
            quantity,
            subtotal,
            bookings!inner(delivery_date, booking_status),
            products(product_name, categories(category_name))
          `)
          .gte('bookings.delivery_date', startDate)
          .lte('bookings.delivery_date', endDate);
        if (error) throw error;

        const grouped = {};
        (data || []).forEach((item) => {
          if (['rejected', 'cancelled'].includes(item.bookings?.booking_status)) {
            return;
          }
          const name = item.products?.product_name || 'Unknown Bouquet';
          if (!grouped[name]) {
            grouped[name] = {
              product_name: name,
              category: item.products?.categories?.category_name || '-',
              total_sold: 0,
              revenue: 0,
            };
          }
          grouped[name].total_sold += item.quantity;
          grouped[name].revenue += Number(item.subtotal);
        });
        setRows(Object.values(grouped));
      }
      setGenerated(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (rows.length === 0) return;
    let csv = '';
    if (reportType === 'bookings') {
      csv = 'Booking ID,Customer,Delivery Date,Status,Payment Method,Payment Status,Total Amount\n';
      rows.forEach((r) => {
        const pay = Array.isArray(r.payments) ? r.payments[0] : r.payments;
        csv += `"${r.booking_id}","${r.profiles?.full_name || ''}","${r.delivery_date}","${r.booking_status}","${pay?.payment_method || ''}","${pay?.payment_status || ''}",${r.total_amount}\n`;
      });
    } else {
      csv = 'Bouquet Name,Category,Units Sold,Total Revenue\n';
      rows.forEach((r) => {
        csv += `"${r.product_name}","${r.category}",${r.total_sold},${r.revenue}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `petal-dew-${reportType}-${startDate}-to-${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalRevenue = rows.reduce((sum, r) => {
    if (reportType === 'bookings') {
      if (['rejected', 'cancelled'].includes(r.booking_status)) return sum;
      return sum + Number(r.total_amount || 0);
    }
    return sum + Number(r.revenue || 0);
  }, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso">
          Sales &amp; Booking Reports
        </h1>
        <p className="text-xs text-taupe">
          Select report type and date range to generate or export studio analytics
        </p>
      </div>

      <form
        onSubmit={generateReport}
        className="bg-ivory p-5 rounded-3xl border border-petal-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-taupe mb-1">
            Report Type
          </label>
          <CustomSelect
            value={reportType}
            onChange={(val) => {
              setReportType(val);
              setGenerated(false);
            }}
            buttonClassName="!rounded-xl !bg-alabaster !py-2.5 !text-xs !font-medium"
            options={[
              { value: 'bookings', label: 'Booking & Revenue Report' },
              { value: 'products', label: 'Bouquet Sales Performance' },
            ]}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-taupe mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-petal-border text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-taupe mb-1">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-petal-border text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="py-2.5 px-4 rounded-full bg-petal text-white text-xs font-semibold hover:bg-petal-hover transition flex items-center justify-center gap-2"
        >
          <BarChart3 className="w-4 h-4" />
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </form>

      {generated && (
        <div id="printable-report" className="space-y-4">
          <div className="bg-ivory p-5 rounded-3xl border border-petal-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                Petal &amp; Dew Botanical Studio •{' '}
                {reportType === 'bookings'
                  ? 'Booking & Revenue Report'
                  : 'Bouquet Sales Performance'}
              </p>
              <p className="text-xs text-taupe mt-0.5">
                Active Paid Revenue ({startDate} to {endDate})
              </p>
              <p className="font-serif text-3xl font-bold text-petal mt-1">
                Rp {totalRevenue.toLocaleString('id-ID')}
              </p>
            </div>

            {rows.length > 0 && (
              <div className="no-print flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2B2124] text-white text-xs font-semibold shadow-sm hover:bg-petal transition"
                >
                  <Download className="w-4 h-4" />
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-petal-border bg-[#FFFDF9] text-espresso text-xs font-semibold hover:border-petal transition"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF
                </button>
              </div>
            )}
          </div>

          <div className="bg-ivory rounded-3xl border border-petal-border overflow-x-auto">
            {rows.length === 0 ? (
              <p className="p-8 text-center text-sm text-taupe">
                No records found for the selected date range.
              </p>
            ) : reportType === 'bookings' ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-petal-border text-xs uppercase text-taupe bg-alabaster/60">
                  <tr>
                    <th className="p-4">Booking ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Delivery Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-petal-border">
                  {rows.map((r) => (
                    <tr key={r.booking_id}>
                      <td className="p-4 font-mono text-xs">
                        #{r.booking_id.slice(0, 8)}
                      </td>
                      <td className="p-4 font-medium">{r.profiles?.full_name}</td>
                      <td className="p-4 text-xs text-taupe">{r.delivery_date}</td>
                      <td className="p-4 capitalize text-xs font-semibold">
                        {r.booking_status}
                      </td>
                      <td className="p-4 text-right font-semibold text-petal">
                        Rp {Number(r.total_amount).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-petal-border text-xs uppercase text-taupe bg-alabaster/60">
                  <tr>
                    <th className="p-4">Bouquet</th>
                    <th className="p-4">Category</th>
                    <th className="p-4 text-center">Units Sold</th>
                    <th className="p-4 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-petal-border">
                  {rows.map((r) => (
                    <tr key={r.product_name}>
                      <td className="p-4 font-semibold">{r.product_name}</td>
                      <td className="p-4 text-xs text-taupe">{r.category}</td>
                      <td className="p-4 text-center">{r.total_sold}</td>
                      <td className="p-4 text-right font-semibold text-petal">
                        Rp {Number(r.revenue).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}