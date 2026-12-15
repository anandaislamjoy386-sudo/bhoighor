import React, { useState } from 'react';
import {
  ArrowLeft,
  Search,
  Download,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  Package,
  Truck,
  FileText,
  ImageDown,
  MessageCircle,
  Barcode,
} from 'lucide-react';
import { Order, ShopSettings } from '../types';
import {
  buildWhatsAppChatUrl,
  formatDateTimeBn,
  formatTaka,
  getOrderStatusLabel,
  getOrderStatusStepIndex,
  safeExternalUrl,
} from '../utils/format';
import { downloadOrderMemoJpeg } from '../utils/orderMemo';
import { BarcodeSvg } from './BarcodeSvg';
import { OrderMemoPanel } from './OrderMemoPanel';

interface OrderTrackPageProps {
  orders: Order[];
  recentOrderIds: string[];
  settings: ShopSettings;
  onBack: () => void;
}

const TRACK_STEPS = [
  { label: 'অর্ডার গ্রহণ', icon: Clock },
  { label: 'কনফার্ম', icon: CheckCircle2 },
  { label: 'প্যাকিং', icon: Package },
  { label: 'কুরিয়ারে', icon: Truck },
  { label: 'সম্পন্ন', icon: CheckCircle2 },
];

export const OrderTrackPage: React.FC<OrderTrackPageProps> = ({
  orders,
  recentOrderIds,
  settings,
  onBack,
}) => {
  const [queryText, setQueryText] = useState('');
  const [searched, setSearched] = useState(false);
  const [expandedMemoId, setExpandedMemoId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const trimmed = queryText.trim().toUpperCase();
  const matchedOrders = trimmed
    ? orders.filter(
        (o) =>
          o.orderNumber.toUpperCase().includes(trimmed) ||
          o.transactionId.toUpperCase().includes(trimmed) ||
          o.customerPhone.includes(trimmed) ||
          o.senderNumber.includes(trimmed)
      )
    : orders.filter((o) => recentOrderIds.includes(o.id));

  const handleQuickJpeg = async (order: Order) => {
    setDownloadingId(order.id);
    try {
      await downloadOrderMemoJpeg(order, settings);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="print:hidden pb-4 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 mb-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>শপে ফিরে যান</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          লাইভ অর্ডার ট্র্যাকিং ও মেমো ডাউনলোড
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          কোনো লগইন ছাড়াই আপনার বারকোড / অর্ডার নম্বর, মোবাইল নম্বর অথবা TrxID দিয়ে পণ্যের বর্তমান অবস্থান দেখুন, মেমো JPEG/PDF ডাউনলোড করুন বা সরাসরি হোয়াটসঅ্যাপে চ্যাট করুন।
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(true);
        }}
        className="print:hidden flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              setSearched(true);
            }}
            placeholder="বারকোড / অর্ডার নম্বর (যেমন: BG...), মোবাইল নম্বর বা TrxID লিখুন"
            className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          অর্ডার খুঁজুন
        </button>
      </form>

      {matchedOrders.length === 0 ? (
        <div className="print:hidden text-center py-14 bg-white rounded-xl border border-slate-200 px-6 space-y-2.5">
          <Barcode className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">
            {searched && trimmed
              ? 'এই নম্বর দিয়ে কোনো অর্ডার পাওয়া যায়নি'
              : 'এই ডিভাইসে এখনো কোনো সাম্প্রতিক অর্ডার নেই'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            মেমোতে থাকা বারকোড নম্বর (BG...), মোবাইল নম্বর অথবা বিকাশ TrxID দিয়ে সার্চ করলে আপনার অর্ডারের লাইভ অবস্থা ও মেমো সাথে সাথেই দেখাবে।
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="print:hidden text-xs font-semibold text-slate-500">
            {trimmed ? 'খুঁজে পাওয়া অর্ডার' : 'এই ডিভাইসে আপনার সাম্প্রতিক অর্ডারসমূহ'} (
            {matchedOrders.length})
          </p>
          {matchedOrders.map((order) => {
            const stepIdx = getOrderStatusStepIndex(order.status);
            const whatsappUrl = buildWhatsAppChatUrl(
              settings.whatsappNumber || settings.supportPhone,
              `আসসালামু আলাইকুম! আমার অর্ডার/বারকোড নম্বর: ${order.orderNumber} (${order.customerName})। পণ্যের বর্তমান অবস্থান জানতে চাই।`
            );
            const isMemoOpen = expandedMemoId === order.id;

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-5"
              >
                {/* Header + Barcode */}
                <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-bold text-slate-900 text-base">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-semibold text-slate-800">{order.customerName}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatDateTimeBn(order.createdAt)} · TrxID:{' '}
                      <span className="font-mono">{order.transactionId}</span>
                    </p>
                    <p className="text-xs font-bold text-sky-700 pt-0.5">
                      বর্তমান অবস্থা: {getOrderStatusLabel(order.status)}
                    </p>
                  </div>

                  <BarcodeSvg value={order.orderNumber} height={36} />
                </div>

                {/* Live Status Stepper */}
                <div className="print:hidden">
                  {order.status === 'rejected' ? (
                    <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>এই অর্ডারটি বাতিল করা হয়েছে। বিস্তারিত জানতে হোয়াটসঅ্যাপে যোগাযোগ করুন।</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {TRACK_STEPS.map((step, idx) => {
                        const Icon = step.icon;
                        const completed = idx <= stepIdx;
                        const current = idx === stepIdx;
                        return (
                          <div
                            key={step.label}
                            className={`rounded-lg p-2 sm:p-3 border text-center transition-colors ${
                              current
                                ? 'border-sky-600 bg-sky-50 text-sky-800'
                                : completed
                                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-700'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4 mx-auto mb-1" />
                            <p className="text-[10px] sm:text-xs font-semibold leading-tight">
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {order.note && (
                    <p className="mt-3 text-xs text-slate-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3.5 py-2">
                      <span className="font-semibold">অ্যাডমিন আপডেট:</span> {order.note}
                    </p>
                  )}
                </div>

                {/* Items List + Drive Links */}
                <div className="print:hidden space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.bookId}-${idx}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 text-sm sm:text-base">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.author} · {item.price === 0 ? 'ফ্রি' : formatTaka(item.price)}
                        </p>
                      </div>
                      {order.status !== 'rejected' && item.driveLink && item.driveLink.trim() && (
                        <a
                          href={safeExternalUrl(item.driveLink)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>গুগল ড্রাইভ লিংক</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                {/* Action Bar: JPEG Memo Download, Full Memo Preview/PDF/Print, WhatsApp Chat */}
                <div className="print:hidden pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickJpeg(order)}
                      disabled={downloadingId === order.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <ImageDown className="w-3.5 h-3.5" />
                      <span>
                        {downloadingId === order.id ? 'তৈরি হচ্ছে...' : 'মেমো JPEG ডাউনলোড'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedMemoId(isMemoOpen ? null : order.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isMemoOpen ? 'মেমো লুকান' : 'পূর্ণ মেমো / PDF / প্রিন্ট'}</span>
                    </button>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>হোয়াটসঅ্যাপে চ্যাট</span>
                      </a>
                    )}
                  </div>

                  <span className="font-bold text-slate-900 text-sm tabular-nums">
                    মোট: {order.totalAmount === 0 ? 'ফ্রি' : formatTaka(order.totalAmount)}
                  </span>
                </div>

                {/* Expanded Full Printable/Downloadable Memo */}
                {isMemoOpen && (
                  <div className="pt-3 border-t border-slate-200">
                    <OrderMemoPanel order={order} settings={settings} compactActions />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
