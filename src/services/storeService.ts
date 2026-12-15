import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  setDoc,
  updateDoc,
  writeBatch,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_AUTHORS,
  DEFAULT_BANNERS,
  DEFAULT_BOOKS,
  DEFAULT_CATEGORIES,
  DEFAULT_PUBLISHERS,
  DEFAULT_REVIEWS,
  DEFAULT_SHOP_SETTINGS,
} from '../data/seedData';
import {
  Author,
  Book,
  BookReview,
  Category,
  Order,
  OrderStatus,
  PromoBanner,
  Publisher,
  ShopSettings,
} from '../types';

const clampStr = (value: string | undefined | null, maxLen: number): string =>
  (value ?? '').trim().slice(0, maxLen);

const clampNum = (value: number, min: number, max: number): number => {
  const num = Number.isFinite(value) ? value : min;
  return Math.min(max, Math.max(min, num));
};

export const sanitizeId = (raw: string): string => {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
};

export function sanitizeShopSettings(input: ShopSettings): ShopSettings {
  return {
    shopName: clampStr(input.shopName, 120) || 'বইঘর ইবুক',
    tagline: clampStr(input.tagline, 200),
    logoUrl: clampStr(input.logoUrl, 150000),
    announcementText: clampStr(input.announcementText, 240),
    heroTitle: clampStr(input.heroTitle, 160),
    heroSubtitle: clampStr(input.heroSubtitle, 320),
    heroImageUrl: clampStr(input.heroImageUrl, 220000),
    heroCtaText: clampStr(input.heroCtaText, 60) || 'সব পণ্য দেখুন',
    bkashNumber: clampStr(input.bkashNumber, 30),
    bkashAccountType: clampStr(input.bkashAccountType, 60),
    nagadNumber: clampStr(input.nagadNumber, 30),
    rocketNumber: clampStr(input.rocketNumber, 30),
    paymentInstruction: clampStr(input.paymentInstruction, 800),
    autoRedirectToDrive: Boolean(input.autoRedirectToDrive),
    supportPhone: clampStr(input.supportPhone, 40),
    supportEmail: clampStr(input.supportEmail, 120),
    address: clampStr(input.address, 240),
    facebookUrl: clampStr(input.facebookUrl, 300),
    whatsappNumber: clampStr(input.whatsappNumber, 40),
    promoCouponCode: clampStr(input.promoCouponCode, 40).toUpperCase(),
    promoCouponDiscount: clampNum(Number(input.promoCouponDiscount) || 0, 0, 95),
    adminPasswordEnabled: Boolean(input.adminPasswordEnabled),
    adminPasswordHash: clampStr(input.adminPasswordHash, 128),
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeBook(input: Book): Book {
  const id = sanitizeId(input.id || `prod-${Date.now()}`);
  const productType =
    input.productType === 'physical' || input.productType === 'affiliate'
      ? input.productType
      : 'ebook';
  const isFree = productType === 'ebook' ? Boolean(input.isFree) : false;
  const salePrice = isFree ? 0 : clampNum(Number(input.salePrice) || 0, 0, 500000);
  const regularPrice = clampNum(
    Number(input.regularPrice) || salePrice,
    salePrice,
    500000
  );

  const sanitized: Book = {
    id,
    title: clampStr(input.title, 200) || 'শিরোনামহীন পণ্য',
    author: clampStr(input.author, 120) || (productType === 'ebook' ? 'অজানা লেখক' : 'ব্র্যান্ড আইটেম'),
    authorId: clampStr(input.authorId, 128),
    publisher: clampStr(input.publisher, 120) || 'স্বতন্ত্র',
    publisherId: clampStr(input.publisherId, 128),
    category: clampStr(input.category, 80) || 'উপন্যাস',
    productType,
    sku: clampStr(input.sku, 80),
    affiliateUrl: clampStr(input.affiliateUrl, 1000),
    affiliateLabel: clampStr(input.affiliateLabel, 80),
    deliveryCharge: clampNum(Number(input.deliveryCharge) || 0, 0, 50000),
    coverUrl: clampStr(input.coverUrl, 200000),
    coverTheme: input.coverTheme || 'teal',
    regularPrice,
    salePrice,
    rating: clampNum(Number(input.rating) || 4.8, 0, 5),
    reviewCount: clampNum(Math.round(Number(input.reviewCount) || 0), 0, 1000000),
    pages: clampNum(Math.round(Number(input.pages) || 0), 0, 10000),
    format: clampStr(input.format, 40) || (productType === 'ebook' ? 'PDF' : 'অরিজিনাল'),
    fileSize: clampStr(input.fileSize, 30) || (productType === 'ebook' ? '10 MB' : 'ইন-স্টক'),
    language: clampStr(input.language, 40) || 'বাংলা',
    description: clampStr(input.description, 2500),
    samplePreview: clampStr(input.samplePreview, 4000),
    driveLink: clampStr(input.driveLink, 1000),
    isBestseller: Boolean(input.isBestseller),
    isFeatured: Boolean(input.isFeatured),
    isNewRelease: Boolean(input.isNewRelease),
    isFree,
    salesCount: clampNum(Math.round(Number(input.salesCount) || 0), 0, 10000000),
    createdAt: clampStr(input.createdAt, 40) || new Date().toISOString(),
  };

  return sanitized;
}

export function sanitizeOrder(input: Order): Order {
  const id = sanitizeId(input.id || `ord-${Date.now()}`);
  const validStatuses: OrderStatus[] = [
    'pending',
    'verified',
    'processing',
    'shipped',
    'delivered',
    'rejected',
  ];
  const status = validStatuses.includes(input.status) ? input.status : 'pending';
  return {
    id,
    orderNumber: clampStr(input.orderNumber, 40) || `BG-${Date.now().toString().slice(-6)}`,
    customerName: clampStr(input.customerName, 120) || 'গ্রাহক',
    customerPhone: clampStr(input.customerPhone, 30),
    shippingAddress: clampStr(input.shippingAddress, 400),
    paymentMethod: input.paymentMethod || 'bkash',
    senderNumber: clampStr(input.senderNumber, 30),
    transactionId: clampStr(input.transactionId, 80) || 'DIRECT-ORDER',
    items: (input.items || []).slice(0, 30).map((item) => ({
      bookId: sanitizeId(item.bookId),
      title: clampStr(item.title, 200),
      author: clampStr(item.author, 120),
      price: clampNum(Number(item.price) || 0, 0, 500000),
      driveLink: clampStr(item.driveLink, 1000),
      coverUrl:
        item.coverUrl && item.coverUrl.startsWith('data:')
          ? ''
          : clampStr(item.coverUrl, 1000),
      productType: item.productType || 'ebook',
    })),
    subtotal: clampNum(Number(input.subtotal) || 0, 0, 5000000),
    deliveryCharge: clampNum(Number(input.deliveryCharge) || 0, 0, 50000),
    discount: clampNum(Number(input.discount) || 0, 0, 5000000),
    couponCode: clampStr(input.couponCode, 40),
    totalAmount: clampNum(Number(input.totalAmount) || 0, 0, 5000000),
    status,
    note: clampStr(input.note, 300),
    createdAt: clampStr(input.createdAt, 40) || new Date().toISOString(),
  };
}

export function sanitizeBanner(input: PromoBanner): PromoBanner {
  return {
    id: sanitizeId(input.id || `banner-${Date.now()}`),
    title: clampStr(input.title, 160) || 'নতুন অফার',
    subtitle: clampStr(input.subtitle, 260),
    imageUrl: clampStr(input.imageUrl, 200000),
    ctaText: clampStr(input.ctaText, 60) || 'এখনই দেখুন',
    targetCategory: clampStr(input.targetCategory, 80),
    active: Boolean(input.active),
    order: clampNum(Math.round(Number(input.order) || 1), 0, 1000),
  };
}

export function sanitizeCategory(input: Category): Category {
  return {
    id: sanitizeId(input.id || `cat-${Date.now()}`),
    name: clampStr(input.name, 80) || 'নতুন ক্যাটাগরি',
    description: clampStr(input.description, 200),
    order: clampNum(Math.round(Number(input.order) || 1), 0, 1000),
  };
}

export function sanitizeAuthor(input: Author): Author {
  return {
    id: sanitizeId(input.id || `auth-${Date.now()}`),
    name: clampStr(input.name, 120) || 'নতুন লেখক',
    bio: clampStr(input.bio, 2000),
    photoUrl: clampStr(input.photoUrl, 150000),
    tagline: clampStr(input.tagline, 160),
    facebookUrl: clampStr(input.facebookUrl, 300),
    youtubeUrl: clampStr(input.youtubeUrl, 300),
  };
}

export function sanitizePublisher(input: Publisher): Publisher {
  return {
    id: sanitizeId(input.id || `pub-${Date.now()}`),
    name: clampStr(input.name, 120) || 'নতুন প্রকাশনী / কোম্পানি',
    description: clampStr(input.description, 2000),
    logoUrl: clampStr(input.logoUrl, 150000),
    type: input.type === 'company' ? 'company' : 'publisher',
    facebookUrl: clampStr(input.facebookUrl, 300),
    youtubeUrl: clampStr(input.youtubeUrl, 300),
    websiteUrl: clampStr(input.websiteUrl, 300),
  };
}

export function sanitizeReview(input: BookReview): BookReview {
  return {
    id: sanitizeId(input.id || `rev-${Date.now()}`),
    bookId: sanitizeId(input.bookId),
    reviewerName: clampStr(input.reviewerName, 100) || 'গ্রাহক',
    rating: clampNum(Math.round(Number(input.rating) || 5), 1, 5),
    comment: clampStr(input.comment, 1000),
    createdAt: clampStr(input.createdAt, 40) || new Date().toISOString(),
  };
}

export interface InitialStorePayload {
  settings: ShopSettings;
  books: Book[];
  categories: Category[];
  authors: Author[];
  publishers: Publisher[];
  banners: PromoBanner[];
  reviews: BookReview[];
  orders: Order[];
}

export async function initializeAndLoadStore(): Promise<InitialStorePayload> {
  try {
    const seedRef = doc(db, 'meta', 'seed');
    const seedSnap = await getDoc(seedRef);

    if (!seedSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', 'shop'), sanitizeShopSettings(DEFAULT_SHOP_SETTINGS));
      for (const cat of DEFAULT_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), sanitizeCategory(cat));
      }
      for (const author of DEFAULT_AUTHORS) {
        batch.set(doc(db, 'authors', author.id), sanitizeAuthor(author));
      }
      for (const pub of DEFAULT_PUBLISHERS) {
        batch.set(doc(db, 'publishers', pub.id), sanitizePublisher(pub));
      }
      for (const banner of DEFAULT_BANNERS) {
        batch.set(doc(db, 'banners', banner.id), sanitizeBanner(banner));
      }
      for (const book of DEFAULT_BOOKS) {
        batch.set(doc(db, 'books', book.id), sanitizeBook(book));
      }
      for (const rev of DEFAULT_REVIEWS) {
        batch.set(doc(db, 'reviews', rev.id), sanitizeReview(rev));
      }
      batch.set(seedRef, {
        initialized: true,
        createdAt: new Date().toISOString(),
      });
      await batch.commit();
    }

    const [
      settingsSnap,
      booksSnap,
      catsSnap,
      authorsSnap,
      publishersSnap,
      bannersSnap,
      reviewsSnap,
      ordersSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'shop')),
      getDocs(query(collection(db, 'books'), limit(100))),
      getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(50))),
      getDocs(query(collection(db, 'authors'), limit(50))),
      getDocs(query(collection(db, 'publishers'), limit(50))),
      getDocs(query(collection(db, 'banners'), orderBy('order', 'asc'), limit(20))),
      getDocs(query(collection(db, 'reviews'), limit(150))),
      getDocs(query(collection(db, 'orders'), limit(200))),
    ]);

    const settings: ShopSettings = settingsSnap.exists()
      ? { ...DEFAULT_SHOP_SETTINGS, ...(settingsSnap.data() as Partial<ShopSettings>) }
      : DEFAULT_SHOP_SETTINGS;
    const books = booksSnap.docs
      .map((d) => d.data() as Book)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const categories = catsSnap.docs.map((d) => d.data() as Category);
    const authors = authorsSnap.docs.map((d) => d.data() as Author);
    let publishers = publishersSnap.docs.map((d) => d.data() as Publisher);

    // Seed default publishers if store was initialized before publishers existed
    if (publishers.length === 0) {
      const pubBatch = writeBatch(db);
      for (const pub of DEFAULT_PUBLISHERS) {
        pubBatch.set(doc(db, 'publishers', pub.id), sanitizePublisher(pub));
      }
      await pubBatch.commit();
      publishers = DEFAULT_PUBLISHERS;
    }

    const banners = bannersSnap.docs.map((d) => d.data() as PromoBanner);
    const reviews = reviewsSnap.docs
      .map((d) => d.data() as BookReview)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const orders = ordersSnap.docs
      .map((d) => d.data() as Order)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { settings, books, categories, authors, publishers, banners, reviews, orders };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'store/init');
  }
}

export async function saveShopSettings(settings: ShopSettings): Promise<ShopSettings> {
  const clean = sanitizeShopSettings(settings);
  try {
    await setDoc(doc(db, 'settings', 'shop'), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/shop');
  }
}

export async function saveBook(book: Book): Promise<Book> {
  const clean = sanitizeBook(book);
  try {
    await setDoc(doc(db, 'books', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `books/${clean.id}`);
  }
}

export async function removeBook(bookId: string): Promise<void> {
  const cleanId = sanitizeId(bookId);
  try {
    await deleteDoc(doc(db, 'books', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `books/${cleanId}`);
  }
}

export async function createOrder(order: Order): Promise<Order> {
  const clean = sanitizeOrder(order);
  try {
    await setDoc(doc(db, 'orders', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${clean.id}`);
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  note: string
): Promise<void> {
  const cleanId = sanitizeId(orderId);
  try {
    await updateDoc(doc(db, 'orders', cleanId), {
      status,
      note: clampStr(note, 300),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${cleanId}`);
  }
}

export async function removeOrder(orderId: string): Promise<void> {
  const cleanId = sanitizeId(orderId);
  try {
    await deleteDoc(doc(db, 'orders', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${cleanId}`);
  }
}

export async function saveBanner(banner: PromoBanner): Promise<PromoBanner> {
  const clean = sanitizeBanner(banner);
  try {
    await setDoc(doc(db, 'banners', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banners/${clean.id}`);
  }
}

export async function removeBanner(bannerId: string): Promise<void> {
  const cleanId = sanitizeId(bannerId);
  try {
    await deleteDoc(doc(db, 'banners', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${cleanId}`);
  }
}

export async function saveCategory(category: Category): Promise<Category> {
  const clean = sanitizeCategory(category);
  try {
    await setDoc(doc(db, 'categories', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${clean.id}`);
  }
}

export async function removeCategory(categoryId: string): Promise<void> {
  const cleanId = sanitizeId(categoryId);
  try {
    await deleteDoc(doc(db, 'categories', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${cleanId}`);
  }
}

export async function saveAuthor(author: Author): Promise<Author> {
  const clean = sanitizeAuthor(author);
  try {
    await setDoc(doc(db, 'authors', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `authors/${clean.id}`);
  }
}

export async function removeAuthor(authorId: string): Promise<void> {
  const cleanId = sanitizeId(authorId);
  try {
    await deleteDoc(doc(db, 'authors', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `authors/${cleanId}`);
  }
}

export async function savePublisher(publisher: Publisher): Promise<Publisher> {
  const clean = sanitizePublisher(publisher);
  try {
    await setDoc(doc(db, 'publishers', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publishers/${clean.id}`);
  }
}

export async function removePublisher(publisherId: string): Promise<void> {
  const cleanId = sanitizeId(publisherId);
  try {
    await deleteDoc(doc(db, 'publishers', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `publishers/${cleanId}`);
  }
}

export async function createReview(review: BookReview): Promise<BookReview> {
  const clean = sanitizeReview(review);
  try {
    await setDoc(doc(db, 'reviews', clean.id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${clean.id}`);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  const cleanId = sanitizeId(reviewId);
  try {
    await deleteDoc(doc(db, 'reviews', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${cleanId}`);
  }
}
