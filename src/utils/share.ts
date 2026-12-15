import { formatTaka } from './format';

export function getProductShareUrl(bookId: string): string {
  if (typeof window === 'undefined') return `#book/${encodeURIComponent(bookId)}`;
  return `${window.location.origin}${window.location.pathname}#book/${encodeURIComponent(bookId)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for iframe or non-secure context restrictions
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildProductShareMessage(book: {
  id: string;
  title: string;
  salePrice: number;
  isFree?: boolean;
}): string {
  const url = getProductShareUrl(book.id);
  const priceText = book.isFree ? 'ফ্রি' : formatTaka(book.salePrice);
  return `${book.title} (${priceText}) — বিস্তারিত দেখুন ও অর্ডার করুন:\n${url}`;
}

export async function shareProductLink(book: {
  id: string;
  title: string;
  salePrice: number;
  isFree?: boolean;
}): Promise<'shared' | 'copied' | 'failed'> {
  const url = getProductShareUrl(book.id);
  const priceText = book.isFree ? 'ফ্রি' : formatTaka(book.salePrice);
  const text = `${book.title} (${priceText})`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: book.title,
        text,
        url,
      });
      return 'shared';
    } catch (err) {
      // If user explicitly cancelled the native share dialog, do nothing
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
      // Otherwise fall back to copying the link
    }
  }

  const copied = await copyTextToClipboard(url);
  return copied ? 'copied' : 'failed';
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
