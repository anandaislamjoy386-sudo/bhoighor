import React, { useEffect, useState } from 'react';
import { Book, CoverTheme } from '../types';

interface BookCoverProps {
  book: Pick<Book, 'title' | 'author' | 'publisher' | 'coverUrl' | 'coverTheme' | 'category'>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const THEME_STYLES: Record<
  CoverTheme,
  { bg: string; accent: string; border: string; text: string; muted: string }
> = {
  teal: {
    bg: 'from-[#0F3D3E] via-[#134E4A] to-[#0B2B2C]',
    accent: 'text-amber-300',
    border: 'border-teal-400/25',
    text: 'text-white',
    muted: 'text-teal-200/80',
  },
  emerald: {
    bg: 'from-[#064E3B] via-[#065F46] to-[#022C22]',
    accent: 'text-amber-200',
    border: 'border-emerald-300/25',
    text: 'text-white',
    muted: 'text-emerald-200/80',
  },
  crimson: {
    bg: 'from-[#7F1D1D] via-[#991B1B] to-[#450A0A]',
    accent: 'text-amber-200',
    border: 'border-rose-300/25',
    text: 'text-white',
    muted: 'text-rose-200/80',
  },
  indigo: {
    bg: 'from-[#1E293B] via-[#1E3A8A] to-[#0F172A]',
    accent: 'text-sky-300',
    border: 'border-sky-300/25',
    text: 'text-white',
    muted: 'text-slate-300',
  },
  amber: {
    bg: 'from-[#78350F] via-[#92400E] to-[#451A03]',
    accent: 'text-amber-200',
    border: 'border-amber-300/25',
    text: 'text-white',
    muted: 'text-amber-100/80',
  },
  slate: {
    bg: 'from-[#18181B] via-[#27272A] to-[#09090B]',
    accent: 'text-sky-300',
    border: 'border-zinc-500/30',
    text: 'text-white',
    muted: 'text-zinc-300',
  },
};

export const BookCover: React.FC<BookCoverProps> = ({ book, className = '', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [book.coverUrl]);

  const theme = THEME_STYLES[book.coverTheme] || THEME_STYLES.teal;
  const hasImage = Boolean(book.coverUrl && book.coverUrl.trim().length > 0 && !imgError);

  if (hasImage) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-md bg-slate-100 shadow-sm ${className}`}
      >
        <img
          src={book.coverUrl}
          alt={book.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 via-black/5 to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-md bg-gradient-to-br ${theme.bg} shadow-sm flex flex-col justify-between ${
        size === 'sm' ? 'p-2.5' : size === 'lg' ? 'p-6' : 'p-4'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-black/10 to-transparent"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-2.5 rounded-sm border ${theme.border}`}
      />

      <div className="relative z-10 flex items-center justify-between pl-1">
        <span
          className={`${theme.accent} ${
            size === 'sm' ? 'text-[9px]' : 'text-[11px]'
          } font-medium tracking-wide truncate`}
        >
          {book.category}
        </span>
      </div>

      <div className="relative z-10 my-auto pl-1">
        <h4
          className={`font-editorial font-bold leading-snug ${theme.text} ${
            size === 'sm'
              ? 'text-xs line-clamp-3'
              : size === 'lg'
              ? 'text-2xl line-clamp-4'
              : 'text-base sm:text-lg line-clamp-3'
          }`}
        >
          {book.title}
        </h4>
        <div className={`mt-2 h-px w-8 bg-white/30`} />
        <p
          className={`mt-2 ${theme.muted} ${
            size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-sm' : 'text-xs'
          } truncate`}
        >
          {book.author}
        </p>
      </div>

      <div className="relative z-10 pl-1">
        <p
          className={`${theme.muted} opacity-80 ${
            size === 'sm' ? 'text-[9px]' : 'text-[11px]'
          } truncate`}
        >
          {book.publisher || 'ডিজিটাল সংস্করণ'}
        </p>
      </div>
    </div>
  );
};
