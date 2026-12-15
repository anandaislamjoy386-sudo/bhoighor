import React, { useState } from 'react';
import {
  ArrowLeft,
  Star,
  BookOpen,
  ShoppingBag,
  Heart,
  FileText,
  HardDrive,
  Globe,
  Building2,
  CheckCircle2,
  Minus,
  Plus,
  Share2,
  Check,
  Sun,
  Moon,
  BookMarked,
  ExternalLink,
  MessageCircle,
  Truck,
  Tag,
  Copy,
  Facebook,
} from 'lucide-react';
import { Book, BookReview, ShopSettings } from '../types';
import {
  buildWhatsAppChatUrl,
  formatDateTimeBn,
  formatTaka,
  getDiscountPercent,
  safeExternalUrl,
} from '../utils/format';
import {
  buildFacebookShareUrl,
  buildProductShareMessage,
  buildWhatsAppShareUrl,
  copyTextToClipboard,
  getProductShareUrl,
  shareProductLink,
} from '../utils/share';
import { BookCover } from './BookCover';

type ReaderTheme = 'sepia' | 'light' | 'dark';

interface BookDetailPageProps {
  book: Book;
  allBooks: Book[];
  reviews: BookReview[];
  settings: ShopSettings;
  isWishlisted: boolean;
  isInCart: boolean;
  onBack: () => void;
  onSelectBook: (book: Book) => void;
  onFilterByCategory: (category: string) => void;
  onFilterByAuthor: (authorName: string, authorId?: string) => void;
  onOpenPublisher: (publisherName: string, publisherId?: string) => void;
  onBuyNow: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
  onSubmitReview: (review: Omit<BookReview, 'id' | 'createdAt'>) => Promise<void>;
}

export const BookDetailPage: React.FC<BookDetailPageProps> = ({
  book,
  allBooks,
  reviews,
  settings,
  isWishlisted,
  isInCart,
  onBack,
  onSelectBook,
  onFilterByCategory,
  onFilterByAuthor,
  onOpenPublisher,
  onBuyNow,
  onAddToCart,
  onToggleWishlist,
  onSubmitReview,
}) => {
  const [showSample, setShowSample] = useState(false);
  const [sampleFontSize, setSampleFontSize] = useState(16);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('sepia');
  const [copiedShare, setCopiedShare] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const bookReviews = reviews.filter((r) => r.bookId === book.id);
  const relatedBooks = allBooks
    .filter((b) => b.id !== book.id && (b.category === book.category || b.author === book.author))
    .slice(0, 4);
  const discount = book.isFree ? 0 : getDiscountPercent(book.regularPrice, book.salePrice);

  const productShareUrl = getProductShareUrl(book.id);
  const facebookShareUrl = buildFacebookShareUrl(productShareUrl);
  const whatsappShareUrl = buildWhatsAppShareUrl(buildProductShareMessage(book));

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(productShareUrl);
    if (ok) {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    const res = await shareProductLink(book);
    if (res === 'copied') {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) return;
    setSubmittingReview(true);
    try {
      await onSubmitReview({
        bookId: book.id,
        reviewerName: reviewerName.trim(),
        rating,
        comment: comment.trim(),
      });
      setReviewerName('');
      setComment('');
      setRating(5);
      setReviewSubmitted(true);
      setTimeout(() => setReviewSubmitted(false), 3000);
    } finally {
      setSubmittingReview(false);
    }
  };

  const readerThemeClass =
    readerTheme === 'dark'
      ? 'bg-slate-900 border-slate-700 text-slate-100'
      : readerTheme === 'light'
      ? 'bg-white border-slate-200 text-slate-900'
      : 'bg-[#FAF6EC] border-amber-200/80 text-slate-800';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Breadcrumb & Back Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>সব পণ্যে ফিরুন</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onFilterByCategory(book.category)}
            className="hover:text-sky-700 transition-colors cursor-pointer"
          >
            {book.category}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-medium truncate max-w-[260px] sm:max-w-md">
            {book.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              copiedShare
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>লিংক কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>লিংক কপি করুন</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>পণ্য শেয়ার করুন</span>
          </button>
        </div>
      </div>

      {/* Main Contiguous Purchase Module */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Cover / Look Inside Sample Reader */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            {showSample ? (
              <div className={`border rounded-xl p-5 sm:p-6 min-h-[420px] flex flex-col transition-colors ${readerThemeClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-current/15">
                  <span className="text-xs font-semibold">একটু পড়ে দেখুন — নমুনা পাঠ</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReaderTheme('sepia')}
                      title="কাগজ মোড"
                      className={`p-1.5 rounded text-xs cursor-pointer ${
                        readerTheme === 'sepia'
                          ? 'bg-amber-200 text-amber-950'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <BookMarked className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReaderTheme('light')}
                      title="লাইট মোড"
                      className={`p-1.5 rounded text-xs cursor-pointer ${
                        readerTheme === 'light'
                          ? 'bg-slate-200 text-slate-900'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReaderTheme('dark')}
                      title="নাইট মোড"
                      className={`p-1.5 rounded text-xs cursor-pointer ${
                        readerTheme === 'dark'
                          ? 'bg-slate-700 text-white'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                    </button>
                    <span aria-hidden="true" className="opacity-25 mx-0.5">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={() => setSampleFontSize((s) => Math.max(13, s - 1))}
                      aria-label="ফন্ট ছোট করুন"
                      className="w-7 h-7 rounded border border-current/20 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleFontSize((s) => Math.min(22, s + 1))}
                      aria-label="ফন্ট বড় করুন"
                      className="w-7 h-7 rounded border border-current/20 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div
                  className="font-reading whitespace-pre-line flex-1 max-h-[380px] overflow-y-auto pr-1"
                  style={{ fontSize: `${sampleFontSize}px` }}
                >
                  {book.samplePreview || 'এই বইটির নমুনা অংশ এখনো যুক্ত করা হয়নি।'}
                </div>
                <button
                  type="button"
                  onClick={() => setShowSample(false)}
                  className="mt-4 w-full py-2.5 text-xs font-semibold rounded-lg border border-current/20 hover:bg-black/5 transition-colors cursor-pointer"
                >
                  কভার ছবিতে ফিরে যান
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-8 flex flex-col items-center">
                <div className="w-full max-w-[260px]">
                  <BookCover book={book} size="lg" />
                </div>
                {book.productType !== 'physical' && book.samplePreview && (
                  <button
                    type="button"
                    onClick={() => setShowSample(true)}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>একটু পড়ে দেখুন</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Purchase Details */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-semibold text-sky-700">{book.category}</p>
              <h1 className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 leading-tight">
                {book.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base text-slate-600">
                <span>
                  {book.productType === 'physical' ? 'ব্র্যান্ড / বিক্রেতা:' : 'লেখক:'}{' '}
                  <button
                    type="button"
                    onClick={() => onFilterByAuthor(book.author, book.authorId)}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    {book.author}
                  </button>
                </span>
                {book.publisher && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {book.productType === 'physical' ? 'কোম্পানি:' : 'প্রকাশনী:'}{' '}
                      <button
                        type="button"
                        onClick={() => onOpenPublisher(book.publisher, book.publisherId)}
                        className="font-semibold text-sky-700 hover:underline cursor-pointer"
                      >
                        {book.publisher}
                      </button>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
              <div className="flex items-center gap-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(book.rating)
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-slate-900">{book.rating.toFixed(1)}</span>
              <span className="text-slate-500">({book.reviewCount + bookReviews.length} রিভিউ)</span>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <span className="text-slate-600">{book.salesCount}+ গ্রাহক সংগ্রহ করেছেন</span>
            </div>

            <div className="py-5 border-y border-slate-200 flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-3xl sm:text-4xl font-bold text-slate-900">
                {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
              </span>
              {!book.isFree && book.regularPrice > book.salePrice && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatTaka(book.regularPrice)}
                  </span>
                  <span className="text-sm font-semibold text-emerald-700">
                    {discount}% সাশ্রয় ({formatTaka(book.regularPrice - book.salePrice)})
                  </span>
                </>
              )}
            </div>

            {book.productType === 'physical' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <Tag className="w-3.5 h-3.5" />
                    <span>প্রোডাক্ট কোড</span>
                  </div>
                  <p className="font-semibold font-mono text-slate-900 truncate">
                    {book.sku || book.id.slice(0, 12)}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>ধরন / সাইজ</span>
                  </div>
                  <p className="font-semibold text-slate-900 truncate">
                    {book.format || 'স্ট্যান্ডার্ড'}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <Truck className="w-3.5 h-3.5" />
                    <span>ডেলিভারি চার্জ</span>
                  </div>
                  <p className="font-semibold text-slate-900 tabular-nums">
                    {book.deliveryCharge && book.deliveryCharge > 0
                      ? formatTaka(book.deliveryCharge)
                      : 'ফ্রি ডেলিভারি'}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>ডেলিভারি</span>
                  </div>
                  <p className="font-semibold text-emerald-700">সারা দেশে হোম ডেলিভারি</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>পৃষ্ঠা</span>
                  </div>
                  <p className="font-semibold text-slate-900 tabular-nums">{book.pages} পৃষ্ঠা</p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>ফরম্যাট ও সাইজ</span>
                  </div>
                  <p className="font-semibold text-slate-900 truncate">
                    {book.format} · {book.fileSize}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <Globe className="w-3.5 h-3.5" />
                    <span>ভাষা</span>
                  </div>
                  <p className="font-semibold text-slate-900">{book.language}</p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>ডেলিভারি</span>
                  </div>
                  <p className="font-semibold text-emerald-700">
                    {book.affiliateUrl ? 'পার্টনার স্টোর' : 'তাৎক্ষণিক ড্রাইভ'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {book.affiliateUrl && book.affiliateUrl.trim() ? (
                <a
                  href={safeExternalUrl(book.affiliateUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[220px] py-3.5 px-6 bg-orange-600 hover:bg-orange-700 text-white text-sm sm:text-base font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>{book.affiliateLabel || 'দারাজ / পার্টনার স্টোর থেকে কিনুন'}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onBuyNow(book)}
                    className="flex-1 min-w-[220px] py-3.5 px-6 bg-[#E2136E] hover:bg-[#c51060] text-white text-sm sm:text-base font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {book.isFree
                      ? 'ফ্রি ডাউনলোড করুন'
                      : book.productType === 'physical'
                      ? 'এখনই অর্ডার করুন'
                      : 'এখনই কিনুন (বিকাশ পেমেন্ট)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToCart(book)}
                    className={`py-3.5 px-5 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                      isInCart
                        ? 'border-sky-600 bg-sky-50 text-sky-700'
                        : 'border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isInCart ? 'কার্টে যুক্ত আছে' : 'কার্টে যোগ করুন'}</span>
                  </button>
                </>
              )}

              {buildWhatsAppChatUrl(
                settings.whatsappNumber || settings.supportPhone,
                `আসসালামু আলাইকুম! আমি "${book.title}" (${formatTaka(book.salePrice)}) সম্পর্কে জানতে চাই।`
              ) && (
                <a
                  href={
                    buildWhatsAppChatUrl(
                      settings.whatsappNumber || settings.supportPhone,
                      `আসসালামু আলাইকুম! আমি "${book.title}" (${formatTaka(book.salePrice)}) সম্পর্কে জানতে চাই।`
                    )!
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  title="হোয়াটসঅ্যাপে চ্যাট করুন"
                  className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => onToggleWishlist(book.id)}
                aria-label="উইশলিস্ট"
                className={`p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Dedicated Product Share & Copy Link Box */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  এই পণ্যটি শেয়ার করুন বা লিংক কপি করুন
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      copiedShare
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedShare ? 'লিংক কপি হয়েছে!' : 'লিংক কপি'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>শেয়ার করুন</span>
                  </button>

                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>হোয়াটসঅ্যাপ</span>
                  </a>

                  <a
                    href={facebookShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1877F2] hover:bg-[#1565d8] text-white transition-colors"
                  >
                    <Facebook className="w-3.5 h-3.5" />
                    <span>ফেসবুক</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={productShareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="পণ্যের সরাসরি লিংক"
                  className="flex-1 px-3 py-1.5 text-xs font-mono text-slate-600 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md whitespace-nowrap cursor-pointer"
                >
                  {copiedShare ? 'কপিড ✓' : 'কপি'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {book.affiliateUrl
                  ? 'এই বাটনে ক্লিক করলে সরাসরি অফিসিয়াল পার্টনার স্টোর (যেমন দারাজ)-এ নিয়ে যাওয়া হবে।'
                  : book.productType === 'physical'
                  ? 'বিকাশ/নগদ অথবা ক্যাশ অন ডেলিভারিতে অর্ডার করুন — অর্ডার শেষে বারকোডসহ মেমো ডাউনলোড করতে পারবেন।'
                  : 'কোনো লগইন ছাড়াই বিকাশ ট্রানজেকশন আইডি দিয়ে সাথে সাথে গুগল ড্রাইভ লিংক ও বারকোড মেমো পান।'}
              </span>
            </div>

            {/* Book / Product Summary */}
            <div className="pt-6 border-t border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-2.5">
                {book.productType === 'physical' ? 'পণ্যের বিস্তারিত বিবরণ' : 'বইয়ের সারসংক্ষেপ'}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {book.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            পাঠকের রিভিউ ({bookReviews.length})
          </h2>
          {bookReviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              এখনো কোনো রিভিউ নেই। প্রথম পাঠক হিসেবে আপনার মতামত জানান।
            </p>
          ) : (
            <div className="space-y-4">
              {bookReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {rev.reviewerName}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDateTimeBn(rev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">আপনার রিভিউ লিখুন</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                রেটিং দিন
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1 cursor-pointer"
                    aria-label={`${s} স্টার`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        s <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                আপনার নাম *
              </label>
              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="যেমন: তানজিম আহমেদ"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                মতামত *
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="বইটি আপনার কেমন লাগল লিখুন..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {submittingReview ? 'সাবমিট হচ্ছে...' : 'রিভিউ প্রকাশ করুন'}
            </button>
            {reviewSubmitted && (
              <p className="text-xs text-emerald-700 font-medium">
                ধন্যবাদ! আপনার রিভিউ সফলভাবে যুক্ত হয়েছে।
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">এই ধরনের আরও জনপ্রিয় ইবুক</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
            {relatedBooks.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => {
                  setShowSample(false);
                  onSelectBook(rel);
                }}
                className="text-left group bg-white hover:shadow-md border border-slate-200 rounded-lg p-4 transition-all cursor-pointer"
              >
                <div className="max-w-[140px] mx-auto mb-3">
                  <BookCover book={rel} size="sm" />
                </div>
                <p className="text-sm font-semibold text-slate-900 line-clamp-2 group-hover:text-sky-700">
                  {rel.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{rel.author}</p>
                <p className="text-sm font-bold text-slate-900 mt-1.5 tabular-nums">
                  {rel.isFree ? 'ফ্রি' : formatTaka(rel.salePrice)}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
