import React, { useState } from 'react';
import { ArrowLeft, Trash2, ShoppingBag, Tag, ArrowRight } from 'lucide-react';
import { Book, ShopSettings } from '../types';
import { formatTaka } from '../utils/format';
import { BookCover } from './BookCover';

interface CartPageProps {
  items: Book[];
  settings: ShopSettings;
  appliedCoupon: string;
  onApplyCoupon: (code: string) => void;
  onRemoveItem: (bookId: string) => void;
  onSelectBook: (book: Book) => void;
  onBack: () => void;
  onProceedCheckout: () => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  items,
  settings,
  appliedCoupon,
  onApplyCoupon,
  onRemoveItem,
  onSelectBook,
  onBack,
  onProceedCheckout,
}) => {
  const [couponInput, setCouponInput] = useState(appliedCoupon);
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const subtotal = items.reduce((sum, b) => sum + (b.isFree ? 0 : b.salePrice), 0);
  const hasValidCoupon =
    Boolean(settings.promoCouponCode) &&
    appliedCoupon.trim().toUpperCase() === settings.promoCouponCode.trim().toUpperCase() &&
    settings.promoCouponDiscount > 0;
  const discount = hasValidCoupon
    ? Math.round((subtotal * settings.promoCouponDiscount) / 100)
    : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyCoupon('');
      setCouponMsg(null);
      return;
    }
    if (
      settings.promoCouponCode &&
      cleaned === settings.promoCouponCode.trim().toUpperCase() &&
      settings.promoCouponDiscount > 0
    ) {
      onApplyCoupon(cleaned);
      setCouponMsg({
        type: 'ok',
        text: `${settings.promoCouponDiscount}% ছাড় সফলভাবে প্রযোজ্য হয়েছে!`,
      });
    } else {
      onApplyCoupon('');
      setCouponMsg({ type: 'err', text: 'কুপন কোডটি সঠিক নয়।' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>শপিং চালিয়ে যান</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            আপনার শপিং কার্ট{' '}
            <span className="text-slate-500 font-normal text-xl tabular-nums">({items.length}টি ইবুক)</span>
          </h1>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">আপনার কার্ট এখনো খালি</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            পছন্দের বাংলা ইবুক বেছে নিন এবং বিকাশে পেমেন্ট করে সাথে সাথেই গুগল ড্রাইভ থেকে ডাউনলোড করুন।
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-2 px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            সব ইবুক দেখুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {items.map((book) => (
              <div key={book.id} className="p-5 flex gap-4 sm:gap-5 items-center">
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="w-16 sm:w-20 shrink-0 cursor-pointer"
                >
                  <BookCover book={book} size="sm" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-500">{book.category}</p>
                  <button
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="mt-0.5 text-left text-base font-bold text-slate-900 hover:text-sky-700 line-clamp-2 cursor-pointer"
                  >
                    {book.title}
                  </button>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{book.author}</p>
                  <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span className="text-base font-bold text-slate-900">
                      {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
                    </span>
                    {!book.isFree && book.regularPrice > book.salePrice && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatTaka(book.regularPrice)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(book.id)}
                  aria-label={`${book.title} সরান`}
                  className="p-2.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">অর্ডার সারাংশ</h2>

            {settings.promoCouponCode && settings.promoCouponDiscount > 0 && (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  প্রমো কুপন কোড
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={`যেমন: ${settings.promoCouponCode}`}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    প্রয়োগ
                  </button>
                </div>
                {couponMsg && (
                  <p
                    className={`text-xs ${
                      couponMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {couponMsg.text}
                  </p>
                )}
              </form>
            )}

            <div className="space-y-2.5 text-sm tabular-nums pt-2 border-t border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>মোট বই ({items.length}টি)</span>
                <span>{formatTaka(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>কুপন ছাড় ({appliedCoupon})</span>
                  <span>-{formatTaka(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>ডেলিভারি চার্জ (ডিজিটাল)</span>
                <span className="text-emerald-700 font-medium">ফ্রি</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-900 pt-3 border-t border-slate-200">
                <span>সর্বমোট</span>
                <span className="text-[#E2136E]">{total === 0 ? 'ফ্রি' : formatTaka(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="w-full py-3.5 px-5 bg-[#E2136E] hover:bg-[#c51060] text-white text-sm sm:text-base font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{total === 0 ? 'ফ্রি ডাউনলোড পেজে যান' : 'বিকাশ চেকআউটে যান'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
