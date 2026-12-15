import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Heart,
  X,
  Menu,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  BookOpen,
  PackageSearch,
  ChevronRight,
  ChevronDown,
  Clock,
  Building2,
  Grid2x2,
} from 'lucide-react';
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
} from './types';
import {
  DEFAULT_AUTHORS,
  DEFAULT_BANNERS,
  DEFAULT_BOOKS,
  DEFAULT_CATEGORIES,
  DEFAULT_PUBLISHERS,
  DEFAULT_REVIEWS,
  DEFAULT_SHOP_SETTINGS,
} from './data/seedData';
import {
  createOrder,
  createReview,
  initializeAndLoadStore,
  removeAuthor,
  removeBanner,
  removeBook,
  removeCategory,
  removeOrder,
  removePublisher,
  saveAuthor,
  saveBanner,
  saveBook,
  saveCategory,
  savePublisher,
  saveShopSettings,
  updateOrderStatus,
} from './services/storeService';
import { BookCard } from './components/BookCard';
import { BookCover } from './components/BookCover';
import { BookDetailPage } from './components/BookDetailPage';
import { AuthorProfilePage } from './components/AuthorProfilePage';
import { PublisherProfilePage } from './components/PublisherProfilePage';
import { CartPage } from './components/CartPage';
import { BkashCheckoutPage } from './components/BkashCheckoutPage';
import { OrderTrackPage } from './components/OrderTrackPage';
import { AdminPanel } from './components/AdminPanel';
import { AdminPasswordGate } from './components/AdminPasswordGate';
import { formatTaka, safeExternalUrl } from './utils/format';

type ActivePage =
  | 'home'
  | 'book'
  | 'author'
  | 'publisher'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'admin';
type SortOption = 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
type SpecialFilter = 'all' | 'bestseller' | 'new' | 'free' | 'affiliate' | 'wishlist';
type PriceRangeFilter = 'all' | 'under-100' | '100-200' | 'over-200';

const STORAGE_CART_KEY = 'boighor_cart_ids_v1';
const STORAGE_WISHLIST_KEY = 'boighor_wishlist_ids_v1';
const STORAGE_RECENT_ORDERS_KEY = 'boighor_recent_order_ids_v1';
const STORAGE_RECENT_VIEWED_KEY = 'boighor_recently_viewed_v1';
const SESSION_ADMIN_UNLOCK_KEY = 'boighor_admin_unlocked_hash_v1';

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

interface HashRoute {
  page: 'book' | 'author' | 'publisher' | null;
  id: string | null;
}

function parseRouteFromHash(): HashRoute {
  try {
    const hash = window.location.hash || '';
    if (hash.startsWith('#book/')) {
      return { page: 'book', id: decodeURIComponent(hash.slice('#book/'.length)).trim() || null };
    }
    if (hash.startsWith('#author/')) {
      return {
        page: 'author',
        id: decodeURIComponent(hash.slice('#author/'.length)).trim() || null,
      };
    }
    if (hash.startsWith('#publisher/')) {
      return {
        page: 'publisher',
        id: decodeURIComponent(hash.slice('#publisher/'.length)).trim() || null,
      };
    }
    return { page: null, id: null };
  } catch {
    return { page: null, id: null };
  }
}

function clearRouteHash() {
  try {
    const h = window.location.hash || '';
    if (h.startsWith('#book/') || h.startsWith('#author/') || h.startsWith('#publisher/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  } catch {
    // Ignore history restrictions
  }
}

export default function App() {
  const initialHash = parseRouteFromHash();
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    initialHash.page && initialHash.id ? initialHash.page : 'home'
  );
  const [activeBookId, setActiveBookId] = useState<string | null>(() =>
    initialHash.page === 'book' ? initialHash.id : null
  );
  const [activeAuthorId, setActiveAuthorId] = useState<string | null>(() =>
    initialHash.page === 'author' ? initialHash.id : null
  );
  const [fallbackAuthor, setFallbackAuthor] = useState<Author | null>(null);
  const [activePublisherId, setActivePublisherId] = useState<string | null>(() =>
    initialHash.page === 'publisher' ? initialHash.id : null
  );
  const [fallbackPublisher, setFallbackPublisher] = useState<Publisher | null>(null);
  const [checkoutReturnPage, setCheckoutReturnPage] = useState<'home' | 'book' | 'cart'>('home');

  const [unlockedHash, setUnlockedHash] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_ADMIN_UNLOCK_KEY) || '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(true);
  const [loadNotice, setLoadNotice] = useState('');

  // Persisted Store Data
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [books, setBooks] = useState<Book[]>(DEFAULT_BOOKS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [authors, setAuthors] = useState<Author[]>(DEFAULT_AUTHORS);
  const [publishers, setPublishers] = useState<Publisher[]>(DEFAULT_PUBLISHERS);
  const [banners, setBanners] = useState<PromoBanner[]>(DEFAULT_BANNERS);
  const [reviews, setReviews] = useState<BookReview[]>(DEFAULT_REVIEWS);
  const [orders, setOrders] = useState<Order[]>([]);

  // Storefront UI State
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [logoImgError, setLogoImgError] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPublisher, setSelectedPublisher] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [specialFilter, setSpecialFilter] = useState<SpecialFilter>('all');
  const [selectedAuthor, setSelectedAuthor] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  // Local Shopper State (no login required)
  const [cartIds, setCartIds] = useState<string[]>(() => readStringArray(STORAGE_CART_KEY));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStringArray(STORAGE_WISHLIST_KEY)
  );
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>(() =>
    readStringArray(STORAGE_RECENT_ORDERS_KEY)
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readStringArray(STORAGE_RECENT_VIEWED_KEY)
  );
  const [appliedCoupon, setAppliedCoupon] = useState('');

  // Checkout page payload
  const [checkoutItems, setCheckoutItems] = useState<Book[]>([]);
  const [checkoutFromCart, setCheckoutFromCart] = useState(false);
  const [toast, setToast] = useState('');

  const catalogRef = useRef<HTMLElement | null>(null);
  const authorsRef = useRef<HTMLDivElement | null>(null);
  const publishersRef = useRef<HTMLDivElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    initializeAndLoadStore()
      .then((data) => {
        if (!active) return;
        setSettings(data.settings);
        setBooks(data.books);
        setCategories(data.categories);
        setAuthors(data.authors);
        setPublishers(data.publishers);
        setBanners(data.banners);
        setReviews(data.reviews);
        setOrders(data.orders);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadNotice('ক্লাউড সিঙ্ক লোড করতে সাময়িক সমস্যা হয়েছে — ডিফল্ট ক্যাটালগ দেখানো হচ্ছে।');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync URL hash deep-links (#book/<id>, #author/<id>, #publisher/<id>)
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseRouteFromHash();
      if (parsed.page === 'book' && parsed.id) {
        setActiveBookId(parsed.id);
        setActivePage('book');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (parsed.page === 'author' && parsed.id) {
        setActiveAuthorId(parsed.id);
        setFallbackAuthor(null);
        setActivePage('author');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (parsed.page === 'publisher' && parsed.id) {
        setActivePublisherId(parsed.id);
        setFallbackPublisher(null);
        setActivePage('publisher');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (
        activePage === 'book' ||
        activePage === 'author' ||
        activePage === 'publisher'
      ) {
        setActivePage('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activePage]);

  // Close live search dropdown and category menu on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    setLogoImgError(false);
  }, [settings.logoUrl]);

  useEffect(() => {
    setHeroImgError(false);
  }, [settings.heroImageUrl]);

  const activeBook = useMemo(
    () => (activeBookId ? books.find((b) => b.id === activeBookId) ?? null : null),
    [activeBookId, books]
  );

  const activeAuthor = useMemo(() => {
    if (activeAuthorId) {
      const match =
        authors.find((a) => a.id === activeAuthorId) ||
        authors.find((a) => a.name.toLowerCase() === activeAuthorId.toLowerCase());
      if (match) return match;
    }
    return fallbackAuthor;
  }, [activeAuthorId, authors, fallbackAuthor]);

  const activePublisher = useMemo(() => {
    if (activePublisherId) {
      const match =
        publishers.find((p) => p.id === activePublisherId) ||
        publishers.find((p) => p.name.toLowerCase() === activePublisherId.toLowerCase());
      if (match) return match;
    }
    return fallbackPublisher;
  }, [activePublisherId, publishers, fallbackPublisher]);

  // If deep-linked entity doesn't exist once loaded, return safely to home
  useEffect(() => {
    if (!loading && activePage === 'book' && !activeBook) {
      setActivePage('home');
      clearRouteHash();
    }
    if (!loading && activePage === 'author' && !activeAuthor) {
      setActivePage('home');
      clearRouteHash();
    }
    if (!loading && activePage === 'publisher' && !activePublisher) {
      setActivePage('home');
      clearRouteHash();
    }
  }, [loading, activePage, activeBook, activeAuthor, activePublisher]);

  useEffect(() => {
    if (activePage === 'book' && activeBook) {
      document.title = `${activeBook.title} — ${settings.shopName}`;
    } else if (activePage === 'author' && activeAuthor) {
      document.title = `${activeAuthor.name} — লেখক প্রোফাইল | ${settings.shopName}`;
    } else if (activePage === 'publisher' && activePublisher) {
      document.title = `${activePublisher.name} — ${settings.shopName}`;
    } else if (activePage === 'cart') {
      document.title = `শপিং কার্ট — ${settings.shopName}`;
    } else if (activePage === 'checkout') {
      document.title = `অর্ডার ও পেমেন্ট — ${settings.shopName}`;
    } else if (activePage === 'orders') {
      document.title = `অর্ডার ট্র্যাক ও মেমো — ${settings.shopName}`;
    } else {
      document.title = `${settings.shopName} — ইবুক ও অনলাইন শপ`;
    }
  }, [activePage, activeBook, activeAuthor, activePublisher, settings.shopName]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cartIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECENT_ORDERS_KEY, JSON.stringify(recentOrderIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentOrderIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECENT_VIEWED_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentlyViewedIds]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const cartBooks = useMemo(
    () => cartIds.map((id) => books.find((b) => b.id === id)).filter((b): b is Book => Boolean(b)),
    [cartIds, books]
  );

  const recentlyViewedBooks = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => books.find((b) => b.id === id))
        .filter((b): b is Book => Boolean(b))
        .slice(0, 4),
    [recentlyViewedIds, books]
  );

  const publisherNames = useMemo(() => {
    const unique = new Set<string>();
    publishers.forEach((p) => {
      if (p.name.trim()) unique.add(p.name.trim());
    });
    books.forEach((b) => {
      if (b.publisher.trim()) unique.add(b.publisher.trim());
    });
    return Array.from(unique);
  }, [books, publishers]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return books
      .filter((book) => {
        const hay = `${book.title} ${book.author} ${book.publisher} ${book.category} ${book.sku || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);
  }, [books, searchQuery]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((book) => {
      if (selectedCategory !== 'all' && book.category !== selectedCategory) return false;
      if (selectedPublisher !== 'all' && book.publisher !== selectedPublisher) return false;
      if (selectedAuthor && book.author !== selectedAuthor) return false;
      if (specialFilter === 'bestseller' && !book.isBestseller) return false;
      if (specialFilter === 'new' && !book.isNewRelease) return false;
      if (specialFilter === 'free' && !book.isFree) return false;
      if (specialFilter === 'affiliate' && !(book.affiliateUrl && book.affiliateUrl.trim()))
        return false;
      if (specialFilter === 'wishlist' && !wishlistIds.includes(book.id)) return false;

      const effectivePrice = book.isFree ? 0 : book.salePrice;
      if (priceRange === 'under-100' && effectivePrice >= 100) return false;
      if (priceRange === '100-200' && (effectivePrice < 100 || effectivePrice > 200)) return false;
      if (priceRange === 'over-200' && effectivePrice <= 200) return false;

      if (q) {
        const hay =
          `${book.title} ${book.author} ${book.publisher} ${book.category} ${book.description} ${book.sku || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === 'price-asc') return (a.isFree ? 0 : a.salePrice) - (b.isFree ? 0 : b.salePrice);
      if (sortBy === 'price-desc') return (b.isFree ? 0 : b.salePrice) - (a.isFree ? 0 : a.salePrice);
      if (sortBy === 'rating') return b.rating - a.rating;
      return b.salesCount - a.salesCount;
    });
  }, [
    books,
    searchQuery,
    selectedCategory,
    selectedPublisher,
    priceRange,
    selectedAuthor,
    specialFilter,
    wishlistIds,
    sortBy,
  ]);

  const activeBanners = useMemo(
    () => banners.filter((b) => b.active).sort((a, b) => a.order - b.order),
    [banners]
  );

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedPublisher !== 'all' ||
    priceRange !== 'all' ||
    specialFilter !== 'all' ||
    Boolean(selectedAuthor) ||
    Boolean(searchQuery.trim());

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSelectedPublisher('all');
    setPriceRange('all');
    setSpecialFilter('all');
    setSelectedAuthor('');
    setSearchQuery('');
  };

  // Full-Page Navigation Helpers
  const navigateHome = (scrollTarget?: 'top' | 'catalog' | 'authors' | 'publishers') => {
    clearRouteHash();
    setActivePage('home');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    const delay = activePage === 'home' ? 0 : 60;
    window.setTimeout(() => {
      if (scrollTarget === 'catalog') {
        catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (scrollTarget === 'authors') {
        authorsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (scrollTarget === 'publishers') {
        publishersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, delay);
  };

  const openBookPage = (book: Book) => {
    setActiveBookId(book.id);
    setActivePage('book');
    setSearchFocused(false);
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    setRecentlyViewedIds((prev) => [book.id, ...prev.filter((id) => id !== book.id)].slice(0, 6));
    try {
      const targetHash = `#book/${encodeURIComponent(book.id)}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    } catch {
      // Ignore history restrictions
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuthorProfile = (authorName: string, authorId?: string) => {
    const matched =
      (authorId ? authors.find((a) => a.id === authorId) : undefined) ||
      authors.find((a) => a.name.toLowerCase() === authorName.trim().toLowerCase());
    if (matched) {
      setActiveAuthorId(matched.id);
      setFallbackAuthor(null);
      try {
        window.history.pushState(null, '', `#author/${encodeURIComponent(matched.id)}`);
      } catch {
        // Ignore history restrictions
      }
    } else {
      const tempId = authorId || authorName.trim();
      setActiveAuthorId(null);
      setFallbackAuthor({
        id: tempId,
        name: authorName.trim(),
        bio: '',
        photoUrl: '',
      });
      clearRouteHash();
    }
    setActivePage('author');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPublisherProfile = (publisherName: string, publisherId?: string) => {
    const matched =
      (publisherId ? publishers.find((p) => p.id === publisherId) : undefined) ||
      publishers.find((p) => p.name.toLowerCase() === publisherName.trim().toLowerCase());
    if (matched) {
      setActivePublisherId(matched.id);
      setFallbackPublisher(null);
      try {
        window.history.pushState(null, '', `#publisher/${encodeURIComponent(matched.id)}`);
      } catch {
        // Ignore history restrictions
      }
    } else {
      const tempId = publisherId || publisherName.trim();
      setActivePublisherId(null);
      setFallbackPublisher({
        id: tempId,
        name: publisherName.trim(),
        description: '',
        logoUrl: '',
        type: 'publisher',
      });
      clearRouteHash();
    }
    setActivePage('publisher');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCartPage = () => {
    clearRouteHash();
    setActivePage('cart');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrdersPage = () => {
    clearRouteHash();
    setActivePage('orders');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdminPage = () => {
    clearRouteHash();
    setActivePage('admin');
    setMobileMenuOpen(false);
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (book: Book) => {
    if (cartIds.includes(book.id)) {
      openCartPage();
      return;
    }
    setCartIds((prev) => [...prev, book.id]);
    showToast(`"${book.title}" কার্টে যোগ হয়েছে`);
  };

  const handleRemoveFromCart = (bookId: string) => {
    setCartIds((prev) => prev.filter((id) => id !== bookId));
  };

  const handleToggleWishlist = (bookId: string) => {
    setWishlistIds((prev) => {
      if (prev.includes(bookId)) {
        showToast('উইশলিস্ট থেকে সরানো হয়েছে');
        return prev.filter((id) => id !== bookId);
      }
      showToast('উইশলিস্টে সংরক্ষিত হয়েছে');
      return [...prev, bookId];
    });
  };

  const handleBuyNow = (book: Book) => {
    setCheckoutReturnPage(activePage === 'book' ? 'book' : 'home');
    setCheckoutItems([book]);
    setCheckoutFromCart(false);
    clearRouteHash();
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckoutFromCart = () => {
    if (cartBooks.length === 0) return;
    setCheckoutReturnPage('cart');
    setCheckoutItems(cartBooks);
    setCheckoutFromCart(true);
    clearRouteHash();
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromCheckout = () => {
    if (checkoutReturnPage === 'cart') {
      openCartPage();
    } else if (checkoutReturnPage === 'book' && activeBook) {
      openBookPage(activeBook);
    } else {
      navigateHome('top');
    }
  };

  const handleSubmitOrder = async (order: Order): Promise<Order> => {
    const saved = await createOrder(order);
    setOrders((prev) => [saved, ...prev]);
    setRecentOrderIds((prev) => [saved.id, ...prev.filter((id) => id !== saved.id)].slice(0, 20));
    if (checkoutFromCart) {
      setCartIds([]);
      setAppliedCoupon('');
    }
    return saved;
  };

  const handleSubmitReview = async (reviewData: Omit<BookReview, 'id' | 'createdAt'>) => {
    const created = await createReview({
      ...reviewData,
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    });
    setReviews((prev) => [created, ...prev]);
  };

  // Admin CRUD Handlers
  const handleAdminSaveSettings = async (next: ShopSettings) => {
    const saved = await saveShopSettings(next);
    setSettings(saved);
    if (saved.adminPasswordEnabled && saved.adminPasswordHash) {
      setUnlockedHash(saved.adminPasswordHash);
      try {
        sessionStorage.setItem(SESSION_ADMIN_UNLOCK_KEY, saved.adminPasswordHash);
      } catch {
        // Ignore sessionStorage errors
      }
    }
  };

  const handleUnlockAdmin = (hash: string) => {
    setUnlockedHash(hash);
    try {
      sessionStorage.setItem(SESSION_ADMIN_UNLOCK_KEY, hash);
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const handleLockAdmin = () => {
    setUnlockedHash('');
    try {
      sessionStorage.removeItem(SESSION_ADMIN_UNLOCK_KEY);
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const handleAdminSaveBook = async (book: Book) => {
    const saved = await saveBook(book);
    setBooks((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [saved, ...prev];
    });
  };

  const handleAdminDeleteBook = async (bookId: string) => {
    await removeBook(bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    note: string
  ) => {
    await updateOrderStatus(orderId, status, note);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status, note } : o)));
  };

  const handleAdminDeleteOrder = async (orderId: string) => {
    await removeOrder(orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleAdminSaveBanner = async (banner: PromoBanner) => {
    const saved = await saveBanner(banner);
    setBanners((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [...prev, saved];
    });
  };

  const handleAdminDeleteBanner = async (bannerId: string) => {
    await removeBanner(bannerId);
    setBanners((prev) => prev.filter((b) => b.id !== bannerId));
  };

  const handleAdminSaveCategory = async (category: Category) => {
    const saved = await saveCategory(category);
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
    });
  };

  const handleAdminDeleteCategory = async (categoryId: string) => {
    await removeCategory(categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
  };

  const handleAdminSaveAuthor = async (author: Author) => {
    const saved = await saveAuthor(author);
    setAuthors((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      return exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [...prev, saved];
    });
  };

  const handleAdminDeleteAuthor = async (authorId: string) => {
    await removeAuthor(authorId);
    setAuthors((prev) => prev.filter((a) => a.id !== authorId));
  };

  const handleAdminSavePublisher = async (publisher: Publisher) => {
    const saved = await savePublisher(publisher);
    setPublishers((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
    });
  };

  const handleAdminDeletePublisher = async (publisherId: string) => {
    await removePublisher(publisherId);
    setPublishers((prev) => prev.filter((p) => p.id !== publisherId));
  };

  if (activePage === 'admin') {
    const needsPassword =
      Boolean(settings.adminPasswordEnabled) &&
      Boolean(settings.adminPasswordHash) &&
      unlockedHash !== settings.adminPasswordHash;

    if (needsPassword) {
      return (
        <AdminPasswordGate
          shopName={settings.shopName}
          expectedHash={settings.adminPasswordHash}
          onUnlocked={handleUnlockAdmin}
          onBackToStore={() => navigateHome('top')}
        />
      );
    }

    return (
      <AdminPanel
        settings={settings}
        books={books}
        orders={orders}
        banners={banners}
        categories={categories}
        authors={authors}
        publishers={publishers}
        onBackToStore={() => navigateHome('top')}
        onLockAdmin={handleLockAdmin}
        onSaveSettings={handleAdminSaveSettings}
        onSaveBook={handleAdminSaveBook}
        onDeleteBook={handleAdminDeleteBook}
        onUpdateOrderStatus={handleAdminUpdateOrderStatus}
        onDeleteOrder={handleAdminDeleteOrder}
        onSaveBanner={handleAdminSaveBanner}
        onDeleteBanner={handleAdminDeleteBanner}
        onSaveCategory={handleAdminSaveCategory}
        onDeleteCategory={handleAdminDeleteCategory}
        onSaveAuthor={handleAdminSaveAuthor}
        onDeleteAuthor={handleAdminDeleteAuthor}
        onSavePublisher={handleAdminSavePublisher}
        onDeletePublisher={handleAdminDeletePublisher}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900">
      {/* Slim Dismissible Announcement Bar */}
      {showAnnouncement && settings.announcementText && (
        <div className="bg-slate-900 text-white text-xs px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate mx-auto text-center font-medium">{settings.announcementText}</p>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="নোটিশ বন্ধ করুন"
              className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark or Admin-Configured Logo Image */}
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              navigateHome('top');
            }}
            className="flex items-center whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded cursor-pointer"
          >
            {settings.logoUrl && !logoImgError ? (
              <img
                src={settings.logoUrl}
                alt={settings.shopName}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgError(true)}
                className="h-9 sm:h-10 max-w-[180px] object-contain"
              />
            ) : (
              <span className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {settings.shopName}
              </span>
            )}
          </button>

          {/* Zone 2: Clean Navigation with Product Category Menu */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            {/* Category Dropdown Menu */}
            <div ref={categoryMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryMenuOpen || selectedCategory !== 'all'
                    ? 'border-sky-200 bg-sky-50 text-sky-800 font-semibold'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Grid2x2 className="w-4 h-4" />
                <span>ক্যাটাগরি</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    categoryMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {categoryMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      navigateHome('catalog');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-sky-50 text-sky-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>সকল পণ্য ও ইবুক</span>
                    <span className="font-mono text-[11px] text-slate-400">{books.length}</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <div className="max-h-72 overflow-y-auto space-y-0.5">
                    {categories.map((cat) => {
                      const count = books.filter((b) => b.category === cat.name).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.name);
                            setSelectedAuthor('');
                            setSelectedPublisher('all');
                            setSpecialFilter('all');
                            navigateHome('catalog');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            selectedCategory === cat.name
                              ? 'bg-sky-50 text-sky-800 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{cat.name}</span>
                          <span className="font-mono text-[11px] text-slate-400 shrink-0">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                resetAllFilters();
                navigateHome('catalog');
              }}
              className={`hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'home' && specialFilter === 'all' && selectedCategory === 'all'
                  ? 'text-slate-900 font-semibold'
                  : ''
              }`}
            >
              সব পণ্য
            </button>
            <button
              type="button"
              onClick={() => navigateHome('authors')}
              className={`hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'author' ? 'text-sky-700 font-semibold' : ''
              }`}
            >
              লেখক
            </button>
            <button
              type="button"
              onClick={() => navigateHome('publishers')}
              className={`hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'publisher' ? 'text-sky-700 font-semibold' : ''
              }`}
            >
              প্রকাশনী ও কোম্পানি
            </button>
            <button
              type="button"
              onClick={openOrdersPage}
              className={`hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'orders' ? 'text-sky-700 font-semibold' : ''
              }`}
            >
              অর্ডার ট্র্যাক
            </button>
          </nav>

          {/* Zone 3: Primary Cart Page Action + Discreet T Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openCartPage}
              aria-label="শপিং কার্ট পেজ খুলুন"
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'cart'
                  ? 'bg-slate-900 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>কার্ট</span>
              <span className="font-mono text-xs tabular-nums">({cartBooks.length})</span>
            </button>

            <button
              type="button"
              onClick={openAdminPage}
              aria-label="T"
              className="w-9 h-9 inline-flex items-center justify-center text-xs font-semibold text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              T
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="মেনু"
              className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Menu with Product Categories */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3 max-h-[80vh] overflow-y-auto">
            <div className="space-y-1">
              {[
                {
                  label: 'সব পণ্য ও ইবুক',
                  action: () => {
                    resetAllFilters();
                    navigateHome('catalog');
                  },
                },
                {
                  label: 'জনপ্রিয় লেখক',
                  action: () => navigateHome('authors'),
                },
                {
                  label: 'প্রকাশনী ও কোম্পানি',
                  action: () => navigateHome('publishers'),
                },
                {
                  label: 'অর্ডার ট্র্যাক ও মেমো ডাউনলোড',
                  action: () => openOrdersPage(),
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="block w-full text-left px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-lg"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                পণ্য ক্যাটাগরি মেনু
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setSelectedAuthor('');
                      setSelectedPublisher('all');
                      setSpecialFilter('all');
                      navigateHome('catalog');
                    }}
                    className={`text-left px-3 py-2 rounded-lg text-xs font-medium truncate ${
                      selectedCategory === cat.name
                        ? 'bg-sky-50 text-sky-800 font-semibold'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content — Full Page Views (Zero Popups) */}
      <main className="flex-1">
        {activePage === 'book' && activeBook ? (
          <BookDetailPage
            book={activeBook}
            allBooks={books}
            reviews={reviews}
            settings={settings}
            isWishlisted={wishlistIds.includes(activeBook.id)}
            isInCart={cartIds.includes(activeBook.id)}
            onBack={() => navigateHome('top')}
            onSelectBook={openBookPage}
            onFilterByCategory={(catName) => {
              setSelectedCategory(catName);
              setSelectedAuthor('');
              setSpecialFilter('all');
              navigateHome('catalog');
            }}
            onFilterByAuthor={(authorName, authorId) => openAuthorProfile(authorName, authorId)}
            onOpenPublisher={(publisherName, publisherId) =>
              openPublisherProfile(publisherName, publisherId)
            }
            onBuyNow={handleBuyNow}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onSubmitReview={handleSubmitReview}
          />
        ) : activePage === 'author' && activeAuthor ? (
          <AuthorProfilePage
            author={activeAuthor}
            books={books}
            wishlistIds={wishlistIds}
            cartIds={cartIds}
            onBack={() => navigateHome('authors')}
            onSelectBook={openBookPage}
            onBuyNow={handleBuyNow}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
          />
        ) : activePage === 'publisher' && activePublisher ? (
          <PublisherProfilePage
            publisher={activePublisher}
            books={books}
            wishlistIds={wishlistIds}
            cartIds={cartIds}
            onBack={() => navigateHome('publishers')}
            onSelectBook={openBookPage}
            onBuyNow={handleBuyNow}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
          />
        ) : activePage === 'cart' ? (
          <CartPage
            items={cartBooks}
            settings={settings}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            onRemoveItem={handleRemoveFromCart}
            onSelectBook={openBookPage}
            onBack={() => navigateHome('catalog')}
            onProceedCheckout={handleCheckoutFromCart}
          />
        ) : activePage === 'checkout' ? (
          <BkashCheckoutPage
            items={checkoutItems}
            settings={settings}
            initialCoupon={appliedCoupon}
            onBack={handleBackFromCheckout}
            onSubmitOrder={handleSubmitOrder}
            onGoToOrderTrack={openOrdersPage}
          />
        ) : activePage === 'orders' ? (
          <OrderTrackPage
            orders={orders}
            recentOrderIds={recentOrderIds}
            settings={settings}
            onBack={() => navigateHome('top')}
          />
        ) : (
          <>
            {loadNotice && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {loadNotice}
                </div>
              </div>
            )}

            {/* Section 1: Storefront Hero Split */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                    <div className="space-y-4">
                      <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-slate-900 leading-[1.18] tracking-tight">
                        {settings.heroTitle}
                      </h1>
                      <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                        {settings.heroSubtitle}
                      </p>
                    </div>

                    {/* Rokomari-Style Instant Search Bar with Live Dropdown Suggestions */}
                    <div ref={searchContainerRef} className="relative max-w-2xl">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          setSearchFocused(false);
                          navigateHome('catalog');
                        }}
                        className="flex flex-col sm:flex-row gap-2.5"
                      >
                        <div className="relative flex-1">
                          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={searchQuery}
                            onFocus={() => setSearchFocused(true)}
                            onChange={(e) => {
                              setSearchQuery(e.target.value);
                              setSearchFocused(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setSearchFocused(false);
                            }}
                            placeholder="বইয়ের নাম, লেখক বা প্রকাশনী দিয়ে খুঁজুন..."
                            className="w-full pl-11 pr-9 py-3 text-sm sm:text-base bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              onClick={() => setSearchQuery('')}
                              aria-label="সার্চ মুছুন"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm sm:text-base font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                        >
                          <span>{settings.heroCtaText || 'সব ইবুক দেখুন'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </form>

                      {/* Live Search Suggestions Dropdown */}
                      {searchFocused && searchQuery.trim().length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden">
                          {searchSuggestions.length === 0 ? (
                            <p className="px-4 py-3 text-xs text-slate-500">
                              &ldquo;{searchQuery}&rdquo; নামে কোনো বই পাওয়া যায়নি।
                            </p>
                          ) : (
                            <ul className="divide-y divide-slate-100">
                              {searchSuggestions.map((book) => (
                                <li key={book.id}>
                                  <button
                                    type="button"
                                    onClick={() => openBookPage(book)}
                                    className="w-full px-4 py-2.5 hover:bg-slate-50 flex items-center gap-3 text-left transition-colors cursor-pointer"
                                  >
                                    <div className="w-9 shrink-0">
                                      <BookCover book={book} size="sm" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-sm font-semibold text-slate-900 truncate">
                                        {book.title}
                                      </p>
                                      <p className="text-xs text-slate-500 truncate">
                                        {book.author} · {book.category}
                                      </p>
                                    </div>
                                    <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                                      {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Clean Unboxed Trust Metadata Row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-600 pt-1">
                      <span>বিকাশে পেমেন্ট (TrxID)</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>তাৎক্ষণিক গুগল ড্রাইভ লিংক</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>কোনো লগইন বা পাসওয়ার্ড নেই</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={openOrdersPage}
                        className="text-sky-700 font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PackageSearch className="w-4 h-4" />
                        <span>আগের অর্ডার খুঁজুন</span>
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80">
                      {settings.heroImageUrl && !heroImgError ? (
                        <img
                          src={settings.heroImageUrl}
                          alt={settings.shopName}
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-sky-950 to-slate-800 flex flex-col items-center justify-center text-white p-8 text-center">
                          <BookOpen className="w-12 h-12 text-sky-300 mb-3" />
                          <p className="font-editorial text-2xl font-bold">{settings.shopName}</p>
                          <p className="text-xs text-slate-300 mt-1">
                            {books.length}+ ডিজিটাল ইবুক
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Interactive Book Catalog & Category Shelves */}
            <section
              ref={catalogRef}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-7"
            >
              {/* Header & Filters / Sort Row */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                    {selectedAuthor
                      ? `লেখক: ${selectedAuthor}`
                      : selectedCategory !== 'all'
                      ? selectedCategory
                      : specialFilter === 'bestseller'
                      ? 'সর্বাধিক বিক্রিত বেস্টসেলার ইবুক'
                      : specialFilter === 'new'
                      ? 'নতুন প্রকাশিত ইবুক'
                      : specialFilter === 'free'
                      ? 'ফ্রি ইবুক সংগ্রহ'
                      : specialFilter === 'affiliate'
                      ? 'অ্যাফিলিয়েট ডিল ও অফার'
                      : specialFilter === 'wishlist'
                      ? 'আপনার উইশলিস্ট'
                      : 'ইবুক ও পণ্য সংগ্রহশালা'}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1 tabular-nums">
                    মোট {filteredBooks.length}টি ইবুক আছে
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  )}

                  {/* Publisher / Company Filter */}
                  {publisherNames.length > 1 && (
                    <select
                      aria-label="প্রকাশনী বা কোম্পানি ফিল্টার"
                      value={selectedPublisher}
                      onChange={(e) => setSelectedPublisher(e.target.value)}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
                    >
                      <option value="all">সকল প্রকাশনী / কোম্পানি</option>
                      {publisherNames.map((pub) => (
                        <option key={pub} value={pub}>
                          {pub}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Price Range Filter */}
                  <select
                    aria-label="মূল্য পরিসীমা"
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value as PriceRangeFilter)}
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
                  >
                    <option value="all">সব দাম</option>
                    <option value="under-100">৳১০০ এর নিচে</option>
                    <option value="100-200">৳১০০ – ৳২০০</option>
                    <option value="over-200">৳২০০+</option>
                  </select>

                  {/* Sort Select */}
                  <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
                    <select
                      aria-label="সাজানোর ক্রম"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="text-xs sm:text-sm text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="popular">সর্বাধিক জনপ্রিয়</option>
                      <option value="newest">নতুন প্রকাশ</option>
                      <option value="price-asc">কম থেকে বেশি দাম</option>
                      <option value="price-desc">বেশি থেকে কম দাম</option>
                      <option value="rating">সর্বোচ্চ রেটিং</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Interactive Filter Controls (Segmented Tabs + Categories) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
                    {(
                      [
                        { id: 'all', label: 'সব পণ্য' },
                        { id: 'bestseller', label: 'বেস্টসেলার' },
                        { id: 'new', label: 'নতুন' },
                        { id: 'free', label: 'ফ্রি ইবুক' },
                        { id: 'affiliate', label: 'অ্যাফিলিয়েট ডিল' },
                        { id: 'wishlist', label: `উইশলিস্ট (${wishlistIds.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSpecialFilter(tab.id)}
                        className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          specialFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    সকল বিষয়
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.name);
                        setSelectedAuthor('');
                      }}
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategory === cat.name
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Book Grid */}
              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 animate-pulse"
                    >
                      <div className="aspect-[3/4] bg-slate-100 rounded-md" />
                      <div className="h-4 bg-slate-100 rounded w-3/4" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                      <div className="h-8 bg-slate-100 rounded" />
                    </div>
                  ))}
                </div>
              ) : filteredBooks.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                  <p className="text-lg font-bold text-slate-900">কোনো ইবুক পাওয়া যায়নি</p>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    আপনার সার্চ বা ফিল্টারের সাথে মিলে এমন কোনো বই নেই। সব বই দেখতে নিচের বাটনে ক্লিক করুন।
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    সব ইবুক দেখুন
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      isWishlisted={wishlistIds.includes(book.id)}
                      isInCart={cartIds.includes(book.id)}
                      onSelect={openBookPage}
                      onBuyNow={handleBuyNow}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      onOpenAuthor={openAuthorProfile}
                    />
                  ))}
                </div>
              )}

              {/* Recently Viewed Shelf */}
              {recentlyViewedBooks.length > 0 && (
                <div className="pt-8 border-t border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-sky-600" />
                      <h3 className="text-lg font-bold text-slate-900">আপনার সম্প্রতি দেখা ইবুক</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRecentlyViewedIds([])}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {recentlyViewedBooks.map((book) => (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => openBookPage(book)}
                        className="text-left p-3 rounded-xl bg-white border border-slate-200/80 hover:border-sky-300 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <div className="w-12 shrink-0">
                          <BookCover book={book} size="sm" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-2">
                            {book.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{book.author}</p>
                          <p className="text-xs font-bold text-slate-900 mt-1 tabular-nums">
                            {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Section 3: Active Promo Banners (Image-backed or Editorial) + Authors + 3-Step Guide */}
            <section className="bg-white border-y border-slate-200 py-14">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
                {/* Active Campaign Banners */}
                {activeBanners.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {activeBanners.slice(0, 4).map((banner, idx) => {
                      const hasImage = Boolean(banner.imageUrl && banner.imageUrl.trim());
                      const isDarkCard = hasImage || idx % 2 === 0;
                      return (
                        <div
                          key={banner.id}
                          className={`relative rounded-xl overflow-hidden min-h-[210px] p-7 sm:p-8 flex flex-col justify-between gap-5 ${
                            hasImage
                              ? 'bg-slate-900 text-white'
                              : idx % 2 === 0
                              ? 'bg-slate-900 text-white'
                              : 'bg-[#F0F7FF] border border-sky-200/80 text-slate-900'
                          }`}
                        >
                          {hasImage && (
                            <>
                              <img
                                src={banner.imageUrl}
                                alt={banner.title}
                                referrerPolicy="no-referrer"
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/35"
                              />
                            </>
                          )}
                          <div className="relative z-10 space-y-2 max-w-md">
                            <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-snug">
                              {banner.title}
                            </h3>
                            <p
                              className={`text-sm leading-relaxed ${
                                isDarkCard ? 'text-slate-200' : 'text-slate-600'
                              }`}
                            >
                              {banner.subtitle}
                            </p>
                          </div>
                          <div className="relative z-10">
                            <button
                              type="button"
                              onClick={() => {
                                if (banner.targetCategory) {
                                  setSelectedCategory(banner.targetCategory);
                                  setSpecialFilter('all');
                                } else {
                                  setSelectedCategory('all');
                                  setSpecialFilter('bestseller');
                                }
                                setSelectedAuthor('');
                                navigateHome('catalog');
                              }}
                              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                                isDarkCard
                                  ? 'bg-white text-slate-900 hover:bg-slate-100'
                                  : 'bg-sky-600 text-white hover:bg-sky-700'
                              }`}
                            >
                              <span>{banner.ctaText || 'এখনই দেখুন'}</span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Popular Authors (Opens Full Author Profile Page) */}
                <div ref={authorsRef} className="space-y-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">জনপ্রিয় লেখকবৃন্দ</h2>
                      <p className="text-sm text-slate-500 mt-0.5">
                        লেখকের বিস্তারিত জীবনী, ভিডিও ও সকল বই দেখতে লেখকের প্রোফাইলে ক্লিক করুন
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {authors.map((author) => {
                      const bookCount = books.filter(
                        (b) => b.authorId === author.id || b.author === author.name
                      ).length;
                      return (
                        <button
                          key={author.id}
                          type="button"
                          onClick={() => openAuthorProfile(author.name, author.id)}
                          className="text-left p-5 rounded-xl border border-slate-200 hover:border-sky-300 bg-[#F8F9FA] hover:bg-white transition-all flex items-start gap-4 cursor-pointer"
                        >
                          <div className="w-13 h-13 rounded-full bg-slate-900 text-white font-editorial font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
                            {author.photoUrl ? (
                              <img
                                src={author.photoUrl}
                                alt={author.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              author.name.slice(0, 1)
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-slate-900 text-base truncate">
                              {author.name}
                            </h3>
                            {author.tagline && (
                              <p className="text-[11px] font-medium text-sky-700 truncate">
                                {author.tagline}
                              </p>
                            )}
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                              {author.bio || 'বিস্তারিত পরিচিতি ও বইসমূহ দেখতে ক্লিক করুন।'}
                            </p>
                            <p className="text-xs font-semibold text-sky-700 mt-2 tabular-nums">
                              মোট {bookCount}টি বই · প্রোফাইল দেখুন →
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Publishers & Companies / Brands Showcase (Opens Full Profile Page) */}
                {publishers.length > 0 && (
                  <div ref={publishersRef} className="pt-8 border-t border-slate-200 space-y-5">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">
                        প্রকাশনী ও কোম্পানি / ব্র্যান্ডসমূহ
                      </h2>
                      <p className="text-sm text-slate-500 mt-0.5">
                        পছন্দের প্রকাশনী বা কোম্পানির সব বই ও পণ্য একসাথে দেখতে প্রোফাইলে ক্লিক করুন
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {publishers.map((pub) => {
                        const itemCount = books.filter(
                          (b) => b.publisherId === pub.id || b.publisher === pub.name
                        ).length;
                        return (
                          <button
                            key={pub.id}
                            type="button"
                            onClick={() => openPublisherProfile(pub.name, pub.id)}
                            className="text-left p-5 rounded-xl border border-slate-200 hover:border-sky-300 bg-[#F8F9FA] hover:bg-white transition-all flex items-start gap-4 cursor-pointer"
                          >
                            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                              {pub.logoUrl ? (
                                <img
                                  src={pub.logoUrl}
                                  alt={pub.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain p-1.5"
                                />
                              ) : (
                                <Building2 className="w-6 h-6 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-slate-900 text-base truncate">
                                  {pub.name}
                                </h3>
                              </div>
                              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                                {pub.type === 'company' ? 'কোম্পানি / ব্র্যান্ড' : 'প্রকাশনী'}
                              </p>
                              <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                                {pub.description || 'সকল প্রকাশিত বই ও পণ্য দেখতে ক্লিক করুন।'}
                              </p>
                              <p className="text-xs font-semibold text-sky-700 mt-2 tabular-nums">
                                মোট {itemCount}টি পণ্য · প্রোফাইল দেখুন →
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3-Step bKash to Google Drive Process */}
                <div className="pt-8 border-t border-slate-200 space-y-6">
                  <div className="max-w-xl">
                    <h2 className="text-2xl font-bold text-slate-900">
                      কীভাবে বিকাশে অর্ডার ও ডাউনলোড করবেন
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      মাত্র ৩টি সহজ ধাপে কোনো লগইন ছাড়াই আপনার প্রিয় বই সংগ্রহ করুন
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 rounded-xl bg-[#F8F9FA] border border-slate-200/80 space-y-2">
                      <p className="font-mono text-sm font-semibold text-sky-700">০১.</p>
                      <h3 className="font-bold text-slate-900 text-base">
                        পছন্দের ইবুক বাছাই করুন
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        বইয়ের ভেতরের নমুনা অংশ একটু পড়ে দেখে &ldquo;এখনই কিনুন&rdquo; অথবা একাধিক বই কার্টে যোগ করুন।
                      </p>
                    </div>
                    <div className="p-6 rounded-xl bg-[#F8F9FA] border border-slate-200/80 space-y-2">
                      <p className="font-mono text-sm font-semibold text-[#E2136E]">০২.</p>
                      <h3 className="font-bold text-slate-900 text-base">
                        বিকাশে টাকা পাঠিয়ে TrxID দিন
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        আমাদের বিকাশ নম্বরে ({settings.bkashNumber}) টাকা পাঠিয়ে ট্রানজেকশন আইডি ফর্মে লিখে সাবমিট করুন।
                      </p>
                    </div>
                    <div className="p-6 rounded-xl bg-[#F8F9FA] border border-slate-200/80 space-y-2">
                      <p className="font-mono text-sm font-semibold text-emerald-700">০৩.</p>
                      <h3 className="font-bold text-slate-900 text-base">
                        সাথে সাথেই গুগল ড্রাইভে ডাউনলোড
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        সাবমিট করার পরপরই সরাসরি গুগল ড্রাইভ লিংক পেয়ে যাবেন — মোবাইল বা কম্পিউটারে আজীবন সংরক্ষণ করুন।
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            {settings.logoUrl && !logoImgError ? (
              <img
                src={settings.logoUrl}
                alt={settings.shopName}
                referrerPolicy="no-referrer"
                className="h-9 max-w-[180px] object-contain brightness-0 invert"
              />
            ) : (
              <p className="font-editorial text-2xl font-bold text-white">{settings.shopName}</p>
            )}
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">{settings.tagline}</p>
            <p className="text-xs text-slate-400 pt-1">
              পেমেন্ট মাধ্যম: বিকাশ (bKash)
              {settings.nagadNumber ? ' · নগদ (Nagad)' : ''}
              {settings.rocketNumber ? ' · রকেট (Rocket)' : ''}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-bold text-white">জনপ্রিয় বিষয়</h3>
            <ul className="space-y-2 text-sm">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setSpecialFilter('all');
                      navigateHome('catalog');
                    }}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-bold text-white">যোগাযোগ ও সাপোর্ট</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              {settings.supportPhone && (
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="font-mono">{settings.supportPhone}</span>
                </li>
              )}
              {settings.supportEmail && (
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{settings.supportEmail}</span>
                </li>
              )}
              {settings.address && (
                <li className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{settings.address}</span>
                </li>
              )}
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
              {settings.facebookUrl && (
                <a
                  href={safeExternalUrl(settings.facebookUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 hover:text-white underline underline-offset-4"
                >
                  ফেসবুক পেজ
                </a>
              )}
              {settings.whatsappNumber && (
                <a
                  href={`https://wa.me/88${settings.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 hover:text-white underline underline-offset-4"
                >
                  হোয়াটসঅ্যাপ সাপোর্ট
                </a>
              )}
              <button
                type="button"
                onClick={openOrdersPage}
                className="text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                অর্ডার ট্র্যাক করুন
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>
              © {new Date().getFullYear()} {settings.shopName}। সর্বস্বত্ব সংরক্ষিত।
            </p>
            <button
              type="button"
              onClick={openAdminPage}
              aria-label="T"
              className="text-slate-600 hover:text-slate-300 font-mono text-xs px-2 py-1 transition-colors cursor-pointer"
            >
              T
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
          <Heart className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
