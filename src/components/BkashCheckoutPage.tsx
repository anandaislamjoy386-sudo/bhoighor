import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Tag,
  Download,
  ArrowRight,
  Truck,
} from 'lucide-react';
import { Book, Order, PaymentMethod, ShopSettings } from '../types';
import { formatTaka, generateOrderNumber, safeExternalUrl } from '../utils/format';
import { BookCover } from './BookCover';
import { OrderMemoPanel } from './OrderMemoPanel';

interface BkashCheckoutPageProps {
  items: Book[];
  settings: ShopSettings;
  initialCoupon: string;
  onBack: () => void;
  onSubmitOrder: (order: Order) => Promise<Order>;
  onGoToOrderTrack: () => void;
}

export const BkashCheckoutPage: React.FC<BkashCheckoutPageProps> = ({
  items,
  settings,
  initialCoupon,
  onBack,
  onSubmitOrder,
  onGoToOrderTrack,
}) => {
  const hasPhysicalItem = items.some((b) => b.productType === 'physical');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState(initialCoupon);
  const [couponFeedback, setCouponFeedback] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    setAppliedCoupon(initialCoupon);
    setCouponInput(initialCoupon);
  }, [initialCoupon]);

  useEffect(() => {
    if (countdown === null || !completedOrder) return;
    if (countdown <= 0) {
      const firstDrive = completedOrder.items.find((it) => it.driveLink)?.driveLink;
      if (firstDrive) {
        window.location.assign(safeExternalUrl(firstDrive));
      }
      setCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, completedOrder]);

  if (items.length === 0 && !completedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">চেকআউটের জন্য কোনো পণ্য নির্বাচিত নেই</h1>
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          সব পণ্য দেখুন
        </button>
      </div>
    );
  }

  const subtotal = items.reduce((sum, b) => sum + (b.isFree ? 0 : b.salePrice), 0);
  const deliveryCharge = hasPhysicalItem
    ? Math.max(0, ...items.map((b) => (b.productType === 'physical' ? b.deliveryCharge || 0 : 0)))
    : 0;
  const hasValidCoupon =
    Boolean(settings.promoCouponCode) &&
    appliedCoupon.trim().toUpperCase() === settings.promoCouponCode.trim().toUpperCase() &&
    settings.promoCouponDiscount > 0;
  const discount = hasValidCoupon
    ? Math.round((subtotal * settings.promoCouponDiscount) / 100)
    : 0;
  const totalAmount = Math.max(0, subtotal + deliveryCharge - discount);
  const isFreeOrder = totalAmount === 0;
  const isCodOrder = hasPhysicalItem && paymentMethod === 'cod';
  const needsMobileTransfer = !isFreeOrder && !isCodOrder;

  const activePaymentNumber =
    paymentMethod === 'nagad' && settings.nagadNumber
      ? settings.nagadNumber
      : paymentMethod === 'rocket' && settings.rocketNumber
      ? settings.rocketNumber
      : settings.bkashNumber;

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(activePaymentNumber.replace(/-/g, ''));
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      setCopiedNumber(false);
    }
  };

  const handleCopyDriveLink = async (bookId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(safeExternalUrl(url));
      setCopiedLinkId(bookId);
      setTimeout(() => setCopiedLinkId(null), 2000);
    } catch {
      setCopiedLinkId(null);
    }
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon('');
      setCouponFeedback('');
      return;
    }
    if (
      settings.promoCouponCode &&
      code === settings.promoCouponCode.trim().toUpperCase() &&
      settings.promoCouponDiscount > 0
    ) {
      setAppliedCoupon(code);
      setCouponFeedback(`${settings.promoCouponDiscount}% ছাড় যুক্ত হয়েছে!`);
    } else {
      setAppliedCoupon('');
      setCouponFeedback('কুপন কোডটি সঠিক নয়।');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }

    if (hasPhysicalItem && !shippingAddress.trim()) {
      setErrorMsg('পণ্য হোম ডেলিভারির জন্য আপনার সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }

    if (needsMobileTransfer) {
      if (!senderNumber.trim() || senderNumber.trim().length < 10) {
        setErrorMsg('যে নম্বর থেকে টাকা পাঠিয়েছেন সেই সঠিক মোবাইল নম্বর দিন।');
        return;
      }
      if (!transactionId.trim() || transactionId.trim().length < 5) {
        setErrorMsg('সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।');
        return;
      }
    }

    setSubmitting(true);
    try {
      const newOrder: Order = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: generateOrderNumber(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod: isFreeOrder ? 'free' : isCodOrder ? 'cod' : paymentMethod,
        senderNumber: isFreeOrder ? 'FREE' : isCodOrder ? 'COD' : senderNumber.trim(),
        transactionId: isFreeOrder
          ? 'FREE-DOWNLOAD'
          : isCodOrder
          ? 'CASH-ON-DELIVERY'
          : transactionId.trim().toUpperCase(),
        items: items.map((book) => ({
          bookId: book.id,
          title: book.title,
          author: book.author,
          price: book.isFree ? 0 : book.salePrice,
          driveLink: book.driveLink,
          coverUrl: book.coverUrl,
          productType: book.productType || 'ebook',
        })),
        subtotal,
        deliveryCharge,
        discount,
        couponCode: hasValidCoupon ? appliedCoupon : '',
        totalAmount,
        status: isFreeOrder ? 'verified' : 'pending',
        note: '',
        createdAt: new Date().toISOString(),
      };

      const saved = await onSubmitOrder(newOrder);
      setCompletedOrder(saved);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const driveItems = saved.items.filter((i) => i.driveLink);
      if (settings.autoRedirectToDrive && driveItems.length === 1 && !hasPhysicalItem) {
        setCountdown(4);
      }
    } catch {
      setErrorMsg('অর্ডার সাবমিট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const driveItems = completedOrder.items.filter((it) => it.driveLink && it.driveLink.trim());
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="print:hidden bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              অর্ডার সফলভাবে সম্পন্ন হয়েছে!
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
              ধন্যবাদ <span className="font-semibold text-slate-900">{completedOrder.customerName}</span>! নিচে আপনার বারকোডসহ অর্ডার মেমো (JPEG/PDF ডাউনলোড ও প্রিন্ট) এবং ডাউনলোড লিংক দেওয়া হলো।
            </p>
          </div>

          {countdown !== null && (
            <div className="p-4 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-between gap-4">
              <p className="text-sm text-sky-900">
                <span className="font-bold tabular-nums">{countdown}</span> সেকেন্ড পর স্বয়ংক্রিয়ভাবে গুগল ড্রাইভে নিয়ে যাওয়া হবে...
              </p>
              <button
                type="button"
                onClick={() => setCountdown(null)}
                className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
              >
                বাতিল করুন
              </button>
            </div>
          )}

          {driveItems.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                আপনার গুগল ড্রাইভ ডাউনলোড লিংক ({driveItems.length}টি)
              </h2>
              {driveItems.map((item) => {
                const driveHref = safeExternalUrl(item.driveLink);
                return (
                  <div
                    key={item.bookId}
                    className="p-4 sm:p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-base">{item.title}</p>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{item.author}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyDriveLink(item.bookId, item.driveLink)}
                        className="px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedLinkId === item.bookId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>লিংক কপি</span>
                          </>
                        )}
                      </button>
                      <a
                        href={driveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <Download className="w-4 h-4" />
                        <span>গুগল ড্রাইভে ডাউনলোড</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Printable & Downloadable Auto-Barcode Memo */}
        <OrderMemoPanel order={completedOrder} settings={settings} />

        <div className="print:hidden pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoToOrderTrack}
            className="text-sm font-semibold text-sky-700 hover:underline cursor-pointer"
          >
            অর্ডার ট্র্যাক ও আমার সব অর্ডার দেখুন
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            শপে ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 mb-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ফিরে যান</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {isFreeOrder
            ? 'ফ্রি ডাউনলোড চেকআউট'
            : hasPhysicalItem
            ? 'অর্ডার ও পেমেন্ট চেকআউট'
            : 'বিকাশ পেমেন্ট ও তাৎক্ষণিক ডাউনলোড'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Payment Instructions & Form */}
        <div className="lg:col-span-7 space-y-6">
          {!isFreeOrder && (
            <div className="rounded-xl border border-pink-200 bg-[#FFF5F9] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#B30E57]">
                  ১. পেমেন্ট মাধ্যম নির্বাচন করুন
                </h2>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-pink-200/80 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bkash')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      paymentMethod === 'bkash'
                        ? 'bg-[#E2136E] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    বিকাশ (bKash)
                  </button>
                  {settings.nagadNumber && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('nagad')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        paymentMethod === 'nagad'
                          ? 'bg-orange-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      নগদ (Nagad)
                    </button>
                  )}
                  {settings.rocketNumber && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('rocket')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        paymentMethod === 'rocket'
                          ? 'bg-purple-700 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      রকেট (Rocket)
                    </button>
                  )}
                  {hasPhysicalItem && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        paymentMethod === 'cod'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ক্যাশ অন ডেলিভারি
                    </button>
                  )}
                </div>
              </div>

              {isCodOrder ? (
                <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-3 text-sm text-slate-700">
                  <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p>
                    পণ্য হাতে পেয়ে ডেলিভারিম্যানের কাছে টাকা পরিশোধ করবেন। নিচে আপনার নাম ও ডেলিভারি ঠিকানা দিয়ে অর্ডার কনফার্ম করুন।
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-xl border border-pink-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        {paymentMethod === 'bkash'
                          ? `বিকাশ ${settings.bkashAccountType}`
                          : paymentMethod === 'nagad'
                          ? 'নগদ পার্সোনাল (Send Money)'
                          : 'রকেট পার্সোনাল (Send Money)'}
                      </p>
                      <p className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 tracking-wide mt-0.5 tabular-nums">
                        {activePaymentNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#E2136E] hover:bg-[#c51060] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedNumber ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>নম্বর কপি হয়েছে!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>নম্বর কপি করুন</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {settings.paymentInstruction}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Customer & TrxID Form Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">
              {isFreeOrder || isCodOrder
                ? '২. আপনার তথ্য দিন'
                : '২. আপনার তথ্য ও ট্রানজেকশন আইডি (TrxID) দিন'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  আপনার নাম *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  যোগাযোগের মোবাইল নম্বর (ঐচ্ছিক)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX (না দিলেও চলবে)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                />
              </div>

              {hasPhysicalItem && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ডেলিভারি ঠিকানা (বাসা/রোড, থানা, জেলা) *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="যেমন: বাড়ি ১২, রোড ৫, মিরপুর ১০, ঢাকা"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                  />
                </div>
              )}

              {needsMobileTransfer && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      যে{' '}
                      {paymentMethod === 'bkash'
                        ? 'বিকাশ'
                        : paymentMethod === 'nagad'
                        ? 'নগদ'
                        : 'রকেট'}{' '}
                      নম্বর থেকে টাকা পাঠিয়েছেন *
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ট্রানজেকশন আইডি (Transaction ID / TrxID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      placeholder="যেমন: BJH7K9X2M1"
                      className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                    />
                  </div>
                </>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 bg-[#E2136E] hover:bg-[#c51060] disabled:opacity-60 text-white text-sm sm:text-base font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'অর্ডার প্রসেস হচ্ছে...'
                  : isFreeOrder
                  ? 'সাবমিট করুন ও ডাউনলোড মেমো নিন'
                  : hasPhysicalItem
                  ? 'অর্ডার কনফার্ম করুন ও বারকোড মেমো নিন'
                  : 'সাবমিট করুন ও গুগল ড্রাইভে ডাউনলোড করুন'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>অর্ডার সাবমিট করলেই অটো বারকোডসহ মেমো (JPEG/PDF) ও ডাউনলোড লিংক পাবেন</span>
            </div>
          </div>
        </div>

        {/* Right Sticky Order Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">
            নির্বাচিত পণ্য / ইবুক ({items.length}টি)
          </h2>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {items.map((book) => (
              <div key={book.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 shrink-0">
                    <BookCover book={book} size="sm" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{book.title}</p>
                    <p className="text-xs text-slate-500 truncate">{book.author}</p>
                  </div>
                </div>
                <span className="font-bold text-slate-900 shrink-0 tabular-nums">
                  {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
                </span>
              </div>
            ))}
          </div>

          {!isFreeOrder && settings.promoCouponCode && settings.promoCouponDiscount > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={`কুপন কোড (${settings.promoCouponCode})`}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                >
                  প্রয়োগ
                </button>
              </div>
              {couponFeedback && <p className="text-xs text-slate-600">{couponFeedback}</p>}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>মোট মূল্য</span>
              <span>{formatTaka(subtotal)}</span>
            </div>
            {deliveryCharge > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>ডেলিভারি চার্জ</span>
                <span>{formatTaka(deliveryCharge)}</span>
              </div>
            )}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>কুপন ছাড় ({appliedCoupon})</span>
                <span>-{formatTaka(discount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>সর্বমোট পরিশোধযোগ্য</span>
              <span className="text-[#E2136E] text-2xl">
                {isFreeOrder ? 'ফ্রি' : formatTaka(totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
