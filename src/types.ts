export type CoverTheme = 'teal' | 'emerald' | 'crimson' | 'indigo' | 'amber' | 'slate';

export type ProductType = 'ebook' | 'physical' | 'affiliate';

export interface ShopSettings {
  shopName: string;
  tagline: string;
  logoUrl: string;
  announcementText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroCtaText: string;
  bkashNumber: string;
  bkashAccountType: string;
  nagadNumber: string;
  rocketNumber: string;
  paymentInstruction: string;
  autoRedirectToDrive: boolean;
  supportPhone: string;
  supportEmail: string;
  address: string;
  facebookUrl: string;
  whatsappNumber: string;
  promoCouponCode: string;
  promoCouponDiscount: number;
  adminPasswordEnabled: boolean;
  adminPasswordHash: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  authorId?: string;
  publisher: string;
  publisherId?: string;
  category: string;
  productType?: ProductType;
  sku?: string;
  affiliateUrl?: string;
  affiliateLabel?: string;
  deliveryCharge?: number;
  coverUrl: string;
  coverTheme: CoverTheme;
  regularPrice: number;
  salePrice: number;
  rating: number;
  reviewCount: number;
  pages: number;
  format: string;
  fileSize: string;
  language: string;
  description: string;
  samplePreview: string;
  driveLink: string;
  isBestseller: boolean;
  isFeatured: boolean;
  isNewRelease: boolean;
  isFree: boolean;
  salesCount: number;
  createdAt: string;
}

export interface OrderItem {
  bookId: string;
  title: string;
  author: string;
  price: number;
  driveLink: string;
  coverUrl: string;
  productType?: ProductType;
}

export type OrderStatus =
  | 'pending'
  | 'verified'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'rejected';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'cod' | 'free';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress?: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge?: number;
  discount: number;
  couponCode: string;
  totalAmount: number;
  status: OrderStatus;
  note: string;
  createdAt: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaText: string;
  targetCategory: string;
  active: boolean;
  order: number;
}

export interface BookReview {
  id: string;
  bookId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  order: number;
}

export interface Author {
  id: string;
  name: string;
  bio: string;
  photoUrl: string;
  tagline?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
}

export type PublisherType = 'publisher' | 'company';

export interface Publisher {
  id: string;
  name: string;
  description: string;
  logoUrl: string;
  type: PublisherType;
  facebookUrl?: string;
  youtubeUrl?: string;
  websiteUrl?: string;
}

export interface CartItem {
  book: Book;
  quantity: number;
}
