import React, { useMemo, useState } from 'react';
import { Calendar, Download, Printer, BarChart3, TrendingUp, ShoppingBag, CheckCircle2, Clock } from 'lucide-react';
import { Order, ShopSettings } from '../types';
import {
  formatDateOnlyIso,
  formatDateTimeBn,
  formatTaka,
  getOrderStatusLabel,
  getPaymentMethodLabel,
} from '../utils/format';

interface AdminDailyReportViewProps {
  orders: Order[];
  settings: ShopSettings;
  onNotify: (msg: string) => void;
}

type ReportPreset = 'today' | '7d' | '30d' | 'all' | 'date';

function getTodayIso(): string {
  return formatDateOnlyIso(new Date().toISOString());
}

function getDaysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatDateOnlyIso(d.toISOString());
}

export const AdminDailyReportView: React.FC<AdminDailyReportViewProps> = ({
  orders,
  settings,
  onNotify,
}) => {
  const [preset, setPreset] = useState<ReportPreset>('today');
  const [pickedDate, setPickedDate] = useState<string>(() => getTodayIso());

  const todayIso = getTodayIso();

  const filteredOrders = useMemo(() => {
    if (preset === 'all') return orders;
    if (preset === 'today') {
      return orders.filter((o) => formatDateOnlyIso(o.createdAt) === todayIso);
    }
    if (preset === 'date') {
      return orders.filter((o) => formatDateOnlyIso(o.createdAt) === pickedDate);
    }
    const cutoff = preset === '7d' ? getDaysAgoIso(6) : getDaysAgoIso(29);
    return orders.filter((o) => {
      const iso = formatDateOnlyIso(o.createdAt);
      return iso >= cutoff && iso <= todayIso;
    });
  }, [orders, preset, pickedDate, todayIso]);

  const metrics = useMemo(() => {
    const valid = filteredOrders.filter((o) => o.status !== 'rejected');
    const revenue = valid.reduce((sum, o) => sum + o.totalAmount, 0);
    const completed = filteredOrders.filter(
      (o) => o.status === 'verified' || o.status === 'delivered'
    ).length;
    const inProgress = filteredOrders.filter(
      (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped'
    ).length;
    const rejected = filteredOrders.filter((o) => o.status === 'rejected').length;
    const avgOrder = valid.length > 0 ? Math.round(revenue / valid.length) : 0;

    const byPayment: Record<string, { count: number; total: number }> = {
      bkash: { count: 0, total: 0 },
      nagad: { count: 0, total: 0 },
      rocket: { count: 0, total: 0 },
      cod: { count: 0, total: 0 },
      free: { count: 0, total: 0 },
    };

    valid.forEach((o) => {
      const key = o.paymentMethod || 'bkash';
      if (!byPayment[key]) byPayment[key] = { count: 0, total: 0 };
      byPayment[key].count += 1;
      byPayment[key].total += o.totalAmount;
    });

    const dailyMap = new Map<
      string,
      { date: string; totalOrders: number; completed: number; pending: number; rejected: number; revenue: number }
    >();

    filteredOrders.forEach((o) => {
      const day = formatDateOnlyIso(o.createdAt) || 'অজানা';
      const entry = dailyMap.get(day) || {
        date: day,
        totalOrders: 0,
        completed: 0,
        pending: 0,
        rejected: 0,
        revenue: 0,
      };
      entry.totalOrders += 1;
      if (o.status === 'rejected') {
        entry.rejected += 1;
      } else {
        entry.revenue += o.totalAmount;
        if (o.status === 'verified' || o.status === 'delivered') {
          entry.completed += 1;
        } else {
          entry.pending += 1;
        }
      }
      dailyMap.set(day, entry);
    });

    const dailyRows = Array.from(dailyMap.values()).sort((a, b) => b.date.localeCompare(a.date));

    return {
      totalOrders: filteredOrders.length,
      revenue,
      completed,
      inProgress,
      rejected,
      avgOrder,
      byPayment,
      dailyRows,
    };
  }, [filteredOrders]);

  const reportPeriodLabel =
    preset === 'today'
      ? `আজ (${todayIso})`
      : preset === '7d'
      ? 'গত ৭ দিন'
      : preset === '30d'
      ? 'গত ৩০ দিন'
      : preset === 'date'
      ? `তারিখ: ${pickedDate}`
      : 'সকল সময়';

  const handleDownloadCsv = () => {
    if (filteredOrders.length === 0) {
      onNotify('এই সময়ের মধ্যে কোনো অর্ডার নেই।');
      return;
    }
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'তারিখ ও সময়',
      'বারকোড / অর্ডার নং',
      'কাস্টমার',
      'মোবাইল',
      'পেমেন্ট মাধ্যম',
      'TrxID',
      'পণ্যসমূহ',
      'ডেলিভারি চার্জ',
      'মোট টাকা',
      'স্ট্যাটাস',
    ];
    const lines = [
      headers.map(esc).join(','),
      ...filteredOrders.map((o) =>
        [
          formatDateTimeBn(o.createdAt),
          o.orderNumber,
          o.customerName,
          o.customerPhone || '',
          getPaymentMethodLabel(o.paymentMethod),
          o.transactionId,
          o.items.map((it) => it.title).join(' | '),
          o.deliveryCharge || 0,
          o.totalAmount,
          getOrderStatusLabel(o.status),
        ]
          .map(esc)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daily-report-${preset === 'date' ? pickedDate : todayIso}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('দৈনিক রিপোর্ট CSV ডাউনলোড সম্পন্ন হয়েছে!');
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">দৈনিক বিক্রয় ও অর্ডার রিপোর্ট</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            প্রতিদিনের বিক্রি, পেমেন্ট মাধ্যম এবং অর্ডারের হিসাব এক নজরে দেখুন, প্রিন্ট বা CSV ডাউনলোড করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>CSV ডাউনলোড</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>রিপোর্ট প্রিন্ট</span>
          </button>
        </div>
      </div>

      {/* Date Range Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'today', label: 'আজকের রিপোর্ট' },
              { id: '7d', label: 'গত ৭ দিন' },
              { id: '30d', label: 'গত ৩০ দিন' },
              { id: 'all', label: 'সব সময়' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                preset === item.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          <label className="text-xs font-semibold text-slate-600">নির্দিষ্ট তারিখ:</label>
          <input
            type="date"
            value={pickedDate}
            onChange={(e) => {
              setPickedDate(e.target.value);
              setPreset('date');
            }}
            className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      {/* Printable Report Area */}
      <div className="print-memo-area space-y-6">
        {/* Print Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sky-700 uppercase tracking-wider">
              {settings.shopName} — দৈনিক হিসাব রিপোর্ট
            </p>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">সময়কাল: {reportPeriodLabel}</h2>
          </div>
          <p className="text-xs text-slate-500">
            রিপোর্ট তৈরির সময়: {formatDateTimeBn(new Date().toISOString())}
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">মোট বিক্রি (নিট)</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatTaka(metrics.revenue)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              গড় অর্ডার: {formatTaka(metrics.avgOrder)}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">মোট অর্ডার</span>
              <ShoppingBag className="w-4 h-4 text-sky-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{metrics.totalOrders}টি</p>
            <p className="text-[11px] text-rose-600 tabular-nums">বাতিল: {metrics.rejected}টি</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">সম্পন্ন / ভেরিফায়েড</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums">{metrics.completed}টি</p>
            <p className="text-[11px] text-slate-500">পেমেন্ট কনফার্ম বা ডেলিভারড</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">চলমান / পেন্ডিং</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-700 tabular-nums">{metrics.inProgress}টি</p>
            <p className="text-[11px] text-slate-500">যাচাই, প্যাকিং বা কুরিয়ারে</p>
          </div>
        </div>

        {/* Payment Method Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900">পেমেন্ট মাধ্যম অনুযায়ী বিক্রি</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(['bkash', 'nagad', 'rocket', 'cod', 'free'] as const).map((method) => {
              const stat = metrics.byPayment[method] || { count: 0, total: 0 };
              return (
                <div
                  key={method}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1"
                >
                  <p className="text-xs font-semibold text-slate-600">
                    {getPaymentMethodLabel(method)}
                  </p>
                  <p className="text-lg font-bold text-slate-900 tabular-nums">
                    {formatTaka(stat.total)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">{stat.count}টি অর্ডার</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Day-by-Day Summary Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">তারিখভিত্তিক দৈনিক সারসংক্ষেপ</h3>
          </div>
          {metrics.dailyRows.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              নির্বাচিত সময়ের মধ্যে কোনো অর্ডার পাওয়া যায়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">তারিখ</th>
                    <th className="px-5 py-3 font-semibold text-center">মোট অর্ডার</th>
                    <th className="px-5 py-3 font-semibold text-center">সম্পন্ন</th>
                    <th className="px-5 py-3 font-semibold text-center">চলমান</th>
                    <th className="px-5 py-3 font-semibold text-center">বাতিল</th>
                    <th className="px-5 py-3 font-semibold text-right">মোট বিক্রি (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {metrics.dailyRows.map((row) => (
                    <tr key={row.date} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                        {row.date}
                      </td>
                      <td className="px-5 py-3 text-center font-semibold">{row.totalOrders}</td>
                      <td className="px-5 py-3 text-center text-emerald-700 font-semibold">
                        {row.completed}
                      </td>
                      <td className="px-5 py-3 text-center text-amber-700 font-semibold">
                        {row.pending}
                      </td>
                      <td className="px-5 py-3 text-center text-rose-700 font-semibold">
                        {row.rejected}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-slate-900">
                        {formatTaka(row.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
