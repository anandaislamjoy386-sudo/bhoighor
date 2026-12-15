import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Heart, Share2, ShoppingBag, Star } from 'lucide-react';
import { Book } from '../types';
import { formatTaka, getDiscountPercent, safeExternalUrl } from '../utils/format';
import { copyTextToClipboard, getProductShareUrl, shareProductLink } from '../utils/share';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  isWishlisted: boolean;
  isInCart: boolean;
  onSelect: (book: Book) => void;
  onBuyNow: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
  onOpenAuthor?: (authorName: string, authorId?: string) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  isWishlisted,
  isInCart,
  onSelect,
  onBuyNow,
  onAddToCart,
  onToggleWishlist,
  onOpenAuthor,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const isAffiliate = Boolean(book.affiliateUrl && book.affiliateUrl.trim());
  const isPhysical = book.productType === 'physical';
  const discount = book.isFree ? 0 : getDiscountPercent(book.regularPrice, book.salePrice);

  const handleCopyProductLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyTextToClipboard(getProductShareUrl(book.id));
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleShareProduct = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await shareProductLink(book);
    if (res === 'copied') {
      setSharedFeedback(true);
      window.setTimeout(() => setSharedFeedback(false), 2000);
    }
  };

  return (
    <article className="group bg-white border border-slate-200/90 rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative bg-slate-50 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => onSelect(book)}
          className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md cursor-pointer"
          aria-label={`${book.title} এর বিস্তারিত দেখুন`}
        >
          <div className="mx-auto max-w-[175px]">
            <BookCover book={book} />
          </div>
        </button>

        {isAffiliate ? (
          <span className="absolute top-3 left-3 bg-orange-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded">
            অ্যাফিলিয়েট ডিল
          </span>
        ) : book.isFree ? (
          <span className="absolute top-3 left-3 bg-emerald-700 text-white text-[11px] font-semibold px-2 py-0.5 rounded">
            ফ্রি ইবুক
          </span>
        ) : discount > 0 ? (
          <span className="absolute top-3 left-3 bg-rose-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded tabular-nums">
            {discount}% ছাড়
          </span>
        ) : null}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(book.id);
          }}
          aria-label={isWishlisted ? 'উইশলিস্ট থেকে সরান' : 'উইশলিস্টে রাখুন'}
          className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-rose-50 text-rose-600'
              : 'bg-white/90 text-slate-500 hover:text-rose-600'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
          <span className="truncate">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">
            {isAffiliate ? 'অ্যাফিলিয়েট' : isPhysical ? 'হোম ডেলিভারি' : book.format}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(book)}
          className="mt-1.5 text-left font-semibold text-[15px] sm:text-base text-slate-900 leading-snug line-clamp-2 hover:text-sky-700 transition-colors cursor-pointer"
        >
          {book.title}
        </button>

        {onOpenAuthor && !isPhysical ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAuthor(book.author, book.authorId);
            }}
            className="mt-1 text-left text-xs sm:text-sm text-slate-600 hover:text-sky-700 hover:underline truncate cursor-pointer"
          >
            {book.author}
          </button>
        ) : (
          <p className="mt-1 text-xs sm:text-sm text-slate-600 truncate">
            {isPhysical ? book.publisher || book.author : book.author}
          </p>
        )}

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
          <span className="font-medium text-slate-700">{book.rating.toFixed(1)}</span>
          <span aria-hidden="true">·</span>
          <span>{book.reviewCount} রিভিউ</span>
        </div>

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-lg font-bold text-slate-900">
              {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
            </span>
            {!book.isFree && book.regularPrice > book.salePrice && (
              <span className="text-xs text-slate-400 line-through">
                {formatTaka(book.regularPrice)}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {isAffiliate ? (
              <a
                href={safeExternalUrl(book.affiliateUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span className="truncate">{book.affiliateLabel || 'দারাজ / অফার দেখুন'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onBuyNow(book)}
                  className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {book.isFree ? 'ফ্রি নিন' : 'এখনই কিনুন'}
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(book)}
                  aria-label="কার্টে যোগ করুন"
                  title={isInCart ? 'কার্টে যুক্ত আছে' : 'কার্টে যোগ করুন'}
                  className={`p-2 rounded-md border transition-colors shrink-0 cursor-pointer ${
                    isInCart
                      ? 'border-sky-600 bg-sky-50 text-sky-700'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Product Link Copy & Share Buttons */}
          <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleCopyProductLink}
              className={`py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                copiedLink
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-3 h-3 shrink-0" />
                  <span className="truncate">কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 shrink-0" />
                  <span className="truncate">লিংক কপি</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShareProduct}
              className={`py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                sharedFeedback
                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
              }`}
            >
              {sharedFeedback ? (
                <>
                  <Check className="w-3 h-3 shrink-0" />
                  <span className="truncate">শেয়ার কপি</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">শেয়ার করুন</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
