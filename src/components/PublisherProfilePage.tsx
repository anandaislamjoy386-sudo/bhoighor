import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Share2,
  Check,
  Youtube,
  Facebook,
  Globe,
  Package,
} from 'lucide-react';
import { Book, Publisher } from '../types';
import { getYouTubeEmbedUrl, safeExternalUrl } from '../utils/format';
import { BookCard } from './BookCard';

interface PublisherProfilePageProps {
  publisher: Publisher;
  books: Book[];
  wishlistIds: string[];
  cartIds: string[];
  onBack: () => void;
  onSelectBook: (book: Book) => void;
  onBuyNow: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
}

export const PublisherProfilePage: React.FC<PublisherProfilePageProps> = ({
  publisher,
  books,
  wishlistIds,
  cartIds,
  onBack,
  onSelectBook,
  onBuyNow,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const publisherItems = books.filter(
    (b) => (b.publisherId && b.publisherId === publisher.id) || b.publisher === publisher.name
  );
  const youtubeEmbed = getYouTubeEmbedUrl(publisher.youtubeUrl);

  const handleCopyShare = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}#publisher/${encodeURIComponent(
        publisher.id
      )}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>হোমপেজে ফিরে যান</span>
        </button>

        <button
          type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700">প্রোফাইল লিংক কপি হয়েছে</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>প্রোফাইল শেয়ার করুন</span>
            </>
          )}
        </button>
      </div>

      {/* Publisher / Brand Hero Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-slate-100 text-slate-900 font-editorial font-bold text-3xl flex items-center justify-center overflow-hidden border border-slate-200 shrink-0 p-2">
            {publisher.logoUrl ? (
              <img
                src={publisher.logoUrl}
                alt={publisher.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <Building2 className="w-12 h-12 text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-3.5">
            <div>
              <p className="text-xs font-mono text-sky-700 font-semibold">
                {publisher.type === 'company' ? 'কোম্পানি / ব্র্যান্ড' : 'প্রকাশনী'} আইডি: #
                {publisher.id}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900">
                {publisher.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 tabular-nums">
                <Package className="w-4 h-4 text-sky-600" />
                মোট {publisherItems.length}টি বই / পণ্য আছে
              </span>
            </div>

            {publisher.description && (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line max-w-3xl">
                {publisher.description}
              </p>
            )}

            {(publisher.facebookUrl || publisher.youtubeUrl || publisher.websiteUrl) && (
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                {publisher.facebookUrl && (
                  <a
                    href={safeExternalUrl(publisher.facebookUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1877F2] hover:bg-[#1565d8] rounded-lg transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                    <span>ফেসবুক পেজ</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {publisher.youtubeUrl && (
                  <a
                    href={safeExternalUrl(publisher.youtubeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#FF0000] hover:bg-[#d90000] rounded-lg transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                    <span>ইউটিউব ভিডিও</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {publisher.websiteUrl && (
                  <a
                    href={safeExternalUrl(publisher.websiteUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                    <span>ওয়েবসাইট</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {youtubeEmbed && (
          <div className="mt-8 pt-6 border-t border-slate-200 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">পরিচিতি ভিডিও</h2>
            <div className="aspect-video w-full max-w-2xl rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
              <iframe
                src={youtubeEmbed}
                title={`${publisher.name} ইউটিউব ভিডিও`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </section>

      {/* Publisher / Brand Items Grid */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            {publisher.name}-এর সকল বই ও পণ্য ({publisherItems.length}টি)
          </h2>
        </div>

        {publisherItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            এই প্রকাশনী বা কোম্পানির কোনো পণ্য এখনো যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {publisherItems.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                isWishlisted={wishlistIds.includes(book.id)}
                isInCart={cartIds.includes(book.id)}
                onSelect={onSelectBook}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
