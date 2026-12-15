import React, { useState } from 'react';
import { Printer, ImageDown, FileDown, MessageCircle } from 'lucide-react';
import { Order, ShopSettings } from '../types';
import {
  buildWhatsAppChatUrl,
  formatDateTimeBn,
  formatTaka,
  getOrderStatusLabel,
  getPaymentMethodLabel,
} from '../utils/format';
import { downloadOrderMemoJpeg, downloadOrderMemoPdf } from '../utils/orderMemo';
import { BarcodeSvg } from './BarcodeSvg';

interface OrderMemoPanelProps {
  order: Order;
  settings: ShopSettings;
  compactActions?: boolean;
}

export const OrderMemoPanel: React.FC<OrderMemoPanelProps> = ({
  order,
  settings,
  compactActions = false,
}) => {
  const [busy, setBusy] = useState<'jpg' | 'pdf' | null>(null);
  const [printing, setPrinting] = useState(false);

  const whatsappUrl = buildWhatsAppChatUrl(
    settings.whatsappNumber || settings.supportPhone,
    `আসসালামু আলাইকুম! আমার অর্ডার/বারকোড নম্বর: ${order.orderNumber} (${order.customerName})। অর্ডারের বর্তমান অবস্থা জানতে চাই।`
  );

  const handleDownloadJpeg = async () => {
    setBusy('jpg');
    try {
      await downloadOrderMemoJpeg(order, settings);
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadPdf = async () => {
    setBusy('pdf');
    try {
      await downloadOrderMemoPdf(order, settings);
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = () => {
    setPrinting(true);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrinting(false), 300);
    }, 60);
  };

  return (
    <div className={printing ? 'printable-memo-root' : ''}>
      {/* Action Buttons Row (Hidden on print) */}
      <div className="print:hidden flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={handleDownloadJpeg}
          disabled={busy !== null}
          className={`inline-flex items-center gap-1.5 ${
            compactActions ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
          } font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer`}
        >
          <ImageDown className="w-4 h-4" />
          <span>{busy === 'jpg' ? 'তৈরি হচ্ছে...' : 'মেমো JPEG ডাউনলোড'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={busy !== null}
          className={`inline-flex items-center gap-1.5 ${
            compactActions ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
          } font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer`}
        >
          <FileDown className="w-4 h-4" />
          <span>{busy === 'pdf' ? 'তৈরি হচ্ছে...' : 'মেমো PDF ডাউনলোড'}</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className={`inline-flex items-center gap-1.5 ${
            compactActions ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
          } font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer`}
        >
          <Printer className="w-4 h-4" />
          <span>প্রিন্ট করুন</span>
        </button>

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 ${
              compactActions ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
            } font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>হোয়াটসঅ্যাপে চ্যাট</span>
          </a>
        )}
      </div>

      {/* Visual Invoice / Memo Sheet */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs print:border-slate-300 print:shadow-none">
        <div className="h-2 bg-slate-900" />
        <div className="p-5 sm:p-7 space-y-5">
          {/* Header Row: Shop Info + Auto Barcode */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.shopName}
                  referrerPolicy="no-referrer"
                  className="h-10 max-w-[180px] object-contain mb-1"
                />
              ) : (
                <p className="font-editorial text-xl font-bold text-slate-900">
                  {settings.shopName}
                </p>
              )}
              {settings.address && <p className="text-xs text-slate-500">{settings.address}</p>}
              <p className="text-xs text-slate-500 font-mono">
                {[settings.supportPhone, settings.supportEmail].filter(Boolean).join(' · ')}
              </p>
            </div>

            <div className="sm:text-right flex flex-col sm:items-end gap-1.5">
              <span className="text-xs font-bold text-sky-700">অর্ডার মেমো / ক্যাশ রিসিট</span>
              <BarcodeSvg value={order.orderNumber} height={42} />
            </div>
          </div>

          {/* Customer & Payment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-500">গ্রাহকের তথ্য</p>
              <p className="font-bold text-slate-900 text-base">{order.customerName}</p>
              <p className="text-slate-600">
                মোবাইল:{' '}
                <span className="font-mono">
                  {order.customerPhone ? order.customerPhone : 'দেওয়া হয়নি'}
                </span>
              </p>
              {order.shippingAddress && (
                <p className="text-slate-600">ঠিকানা: {order.shippingAddress}</p>
              )}
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-[11px] font-semibold text-slate-500">অর্ডার ও পেমেন্ট তথ্য</p>
              <p className="text-slate-700">তারিখ: {formatDateTimeBn(order.createdAt)}</p>
              <p className="text-slate-700">
                পেমেন্ট: <span className="font-semibold">{getPaymentMethodLabel(order.paymentMethod)}</span>
                {order.senderNumber && order.senderNumber !== 'N/A' && (
                  <span className="font-mono text-xs text-slate-500"> ({order.senderNumber})</span>
                )}
              </p>
              <p className="text-slate-700">
                TrxID: <span className="font-mono font-semibold text-slate-900">{order.transactionId}</span>
              </p>
              <p className="text-slate-700">
                স্ট্যাটাস: <span className="font-bold text-sky-700">{getOrderStatusLabel(order.status)}</span>
              </p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium w-12">#</th>
                  <th className="px-3.5 py-2.5 font-medium">পণ্য / ইবুকের বিবরণ</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">মূল্য</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item, idx) => (
                  <tr key={`${item.bookId}-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                    <td className="px-3.5 py-2.5 font-mono text-slate-500">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      {item.author && <p className="text-[11px] text-slate-500">{item.author}</p>}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.price === 0 ? 'ফ্রি' : formatTaka(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Totals */}
          <div className="flex flex-col sm:items-end space-y-1.5 text-sm">
            <div className="w-full sm:w-72 space-y-1.5">
              <div className="flex justify-between text-slate-600 tabular-nums">
                <span>সাবটোটাল</span>
                <span>{formatTaka(order.subtotal)}</span>
              </div>
              {order.deliveryCharge && order.deliveryCharge > 0 ? (
                <div className="flex justify-between text-slate-600 tabular-nums">
                  <span>ডেলিভারি চার্জ</span>
                  <span>{formatTaka(order.deliveryCharge)}</span>
                </div>
              ) : null}
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700 tabular-nums">
                  <span>ছাড় ({order.couponCode || 'কুপন'})</span>
                  <span>-{formatTaka(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center bg-slate-900 text-white font-bold px-3.5 py-2.5 rounded-lg tabular-nums">
                <span>সর্বমোট বিল</span>
                <span>{order.totalAmount === 0 ? 'ফ্রি' : formatTaka(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {order.note && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
              <span className="font-semibold text-slate-800">অর্ডার নোট:</span> {order.note}
            </p>
          )}

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            ধন্যবাদ! বারকোড নম্বর (<span className="font-mono font-semibold">{order.orderNumber}</span>) দিয়ে যেকোনো সময় আমাদের ওয়েবসাইট থেকে অর্ডারের অবস্থান ট্র্যাক করতে পারবেন।
          </p>
        </div>
      </div>
    </div>
  );
};
