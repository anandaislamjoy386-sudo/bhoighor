import { OrderStatus, PaymentMethod } from '../types';

export function formatTaka(amount: number): string {
  if (!amount || amount <= 0) return 'ফ্রি';
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

export function getDiscountPercent(regularPrice: number, salePrice: number): number {
  if (regularPrice <= 0 || salePrice >= regularPrice) return 0;
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function formatDateTimeBn(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatDateOnlyIso(iso: string): string {
  try {
    const d = new Date(iso);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return (iso || '').slice(0, 10);
  }
}

export function safeExternalUrl(url: string | undefined | null): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;
  return `https://${trimmed}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BG${yy}${mm}${dd}-${rand}`;
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'verified':
      return 'কনফার্ম / ভেরিফায়েড';
    case 'processing':
      return 'প্যাকিং চলছে';
    case 'shipped':
      return 'কুরিয়ার / ডেলিভারির পথে';
    case 'delivered':
      return 'ডেলিভারি সম্পন্ন';
    case 'rejected':
      return 'বাতিল';
    default:
      return 'পেন্ডিং যাচাই';
  }
}

export function getOrderStatusStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'verified':
      return 1;
    case 'processing':
      return 2;
    case 'shipped':
      return 3;
    case 'delivered':
      return 4;
    case 'rejected':
      return -1;
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'bkash':
      return 'বিকাশ (bKash)';
    case 'nagad':
      return 'নগদ (Nagad)';
    case 'rocket':
      return 'রকেট (Rocket)';
    case 'cod':
      return 'ক্যাশ অন ডেলিভারি';
    case 'free':
      return 'ফ্রি অর্ডার';
    default:
      return String(method).toUpperCase();
  }
}

export function getYouTubeEmbedUrl(rawUrl: string | undefined | null): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return `https://www.youtube.com/embed/${parts[1]}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function buildWhatsAppChatUrl(
  whatsappNumber: string | undefined | null,
  message: string
): string | null {
  const digits = (whatsappNumber ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('88') ? digits : `88${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
