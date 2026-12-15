import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ShoppingBag,
  Settings,
  CreditCard,
  Image as ImageIcon,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Save,
  Copy,
  Check,
  Search,
  ExternalLink,
  Users,
  FolderTree,
  Lock,
  LockOpen,
  ShieldCheck,
  Eye,
  EyeOff,
  Upload,
  Download,
  BarChart3,
  Building2,
  FileDown,
  ImageDown,
  MessageCircle,
  Printer,
  Youtube,
  Facebook,
  Globe,
} from 'lucide-react';
import { hashAdminPassword } from '../utils/crypto';
import { compressImageToBase64, formatFileSize } from '../utils/imageCompress';
import {
  Author,
  Book,
  Category,
  Order,
  OrderStatus,
  PromoBanner,
  Publisher,
  PublisherType,
  ShopSettings,
} from '../types';
import {
  buildWhatsAppChatUrl,
  formatDateTimeBn,
  formatTaka,
  getOrderStatusLabel,
  getPaymentMethodLabel,
  safeExternalUrl,
} from '../utils/format';
import { downloadOrderMemoJpeg, downloadOrderMemoPdf } from '../utils/orderMemo';
import { copyTextToClipboard, getProductShareUrl } from '../utils/share';
import { BookCover } from './BookCover';
import { BarcodeSvg } from './BarcodeSvg';
import { OrderMemoPanel } from './OrderMemoPanel';
import { AdminBookFormView } from './AdminBookFormView';
import { AdminDailyReportView } from './AdminDailyReportView';

type AdminTab =
  | 'dashboard'
  | 'books'
  | 'orders'
  | 'reports'
  | 'branding'
  | 'payment'
  | 'content'
  | 'security';

interface AdminPanelProps {
  settings: ShopSettings;
  books: Book[];
  orders: Order[];
  banners: PromoBanner[];
  categories: Category[];
  authors: Author[];
  publishers: Publisher[];
  onBackToStore: () => void;
  onLockAdmin: () => void;
  onSaveSettings: (settings: ShopSettings) => Promise<void>;
  onSaveBook: (book: Book) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, note: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onSaveBanner: (banner: PromoBanner) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onSaveCategory: (category: Category) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveAuthor: (author: Author) => Promise<void>;
  onDeleteAuthor: (authorId: string) => Promise<void>;
  onSavePublisher: (publisher: Publisher) => Promise<void>;
  onDeletePublisher: (publisherId: string) => Promise<void>;
}

const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'পেন্ডিং যাচাই' },
  { value: 'verified', label: 'ভেরিফায়েড / কনফার্ম' },
  { value: 'processing', label: 'প্যাকিং ও প্রস্তুত হচ্ছে' },
  { value: 'shipped', label: 'কুরিয়ারে পাঠানো হয়েছে' },
  { value: 'delivered', label: 'সম্পন্ন / ডেলিভারড' },
  { value: 'rejected', label: 'বাতিল' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  books,
  orders,
  banners,
  categories,
  authors,
  publishers,
  onBackToStore,
  onLockAdmin,
  onSaveSettings,
  onSaveBook,
  onDeleteBook,
  onUpdateOrderStatus,
  onDeleteOrder,
  onSaveBanner,
  onDeleteBanner,
  onSaveCategory,
  onDeleteCategory,
  onSaveAuthor,
  onDeleteAuthor,
  onSavePublisher,
  onDeletePublisher,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [settingsDraft, setSettingsDraft] = useState<ShopSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Books / Products management (inline page view, no popup)
  const [bookSearch, setBookSearch] = useState('');
  const [bookFormOpen, setBookFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  // Orders management
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [copiedTrxId, setCopiedTrxId] = useState<string | null>(null);
  const [orderNoteDrafts, setOrderNoteDrafts] = useState<Record<string, string>>({});
  const [openMemoOrderId, setOpenMemoOrderId] = useState<string | null>(null);
  const [memoBusyKey, setMemoBusyKey] = useState<string | null>(null);

  // Content management (Banners, Categories, Authors, Publishers/Companies)
  const [bannerDraft, setBannerDraft] = useState<PromoBanner>({
    id: '',
    title: '',
    subtitle: '',
    imageUrl: '',
    ctaText: 'এখনই দেখুন',
    targetCategory: '',
    active: true,
    order: banners.length + 1,
  });
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [uploadingBannerImg, setUploadingBannerImg] = useState(false);
  const [bannerUploadInfo, setBannerUploadInfo] = useState('');

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');

  const [editingAuthorId, setEditingAuthorId] = useState<string | null>(null);
  const [newAuthorIdInput, setNewAuthorIdInput] = useState('');
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorTagline, setNewAuthorTagline] = useState('');
  const [newAuthorBio, setNewAuthorBio] = useState('');
  const [newAuthorPhoto, setNewAuthorPhoto] = useState('');
  const [newAuthorFacebook, setNewAuthorFacebook] = useState('');
  const [newAuthorYoutube, setNewAuthorYoutube] = useState('');
  const [uploadingAuthorImg, setUploadingAuthorImg] = useState(false);
  const [authorUploadInfo, setAuthorUploadInfo] = useState('');

  const [editingPublisherId, setEditingPublisherId] = useState<string | null>(null);
  const [pubIdInput, setPubIdInput] = useState('');
  const [pubName, setPubName] = useState('');
  const [pubType, setPubType] = useState<PublisherType>('publisher');
  const [pubDesc, setPubDesc] = useState('');
  const [pubLogo, setPubLogo] = useState('');
  const [pubFacebook, setPubFacebook] = useState('');
  const [pubYoutube, setPubYoutube] = useState('');
  const [pubWebsite, setPubWebsite] = useState('');
  const [uploadingPubLogo, setUploadingPubLogo] = useState(false);
  const [pubUploadInfo, setPubUploadInfo] = useState('');

  const [logoPreviewError, setLogoPreviewError] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadInfo, setLogoUploadInfo] = useState('');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroUploadInfo, setHeroUploadInfo] = useState('');

  // Admin Password Security state
  const [passwordEnabledDraft, setPasswordEnabledDraft] = useState(settings.adminPasswordEnabled);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [savingSecurity, setSavingSecurity] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
    setPasswordEnabledDraft(settings.adminPasswordEnabled);
    setLogoPreviewError(false);
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleSaveSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(settingsDraft);
      showToast('শপের সকল পরিবর্তন সফলভাবে সংরক্ষিত হয়েছে!');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError('');

    const hasExistingPassword = Boolean(settings.adminPasswordHash);
    const trimmedNew = newAdminPassword.trim();
    const trimmedConfirm = confirmAdminPassword.trim();

    if (passwordEnabledDraft && !hasExistingPassword && !trimmedNew) {
      setSecurityError('পাসওয়ার্ড সুরক্ষা চালু করতে প্রথমে একটি অ্যাডমিন পাসওয়ার্ড বসান।');
      return;
    }

    if (trimmedNew) {
      if (trimmedNew.length < 4) {
        setSecurityError('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
        return;
      }
      if (trimmedNew !== trimmedConfirm) {
        setSecurityError('দুটি পাসওয়ার্ড মেলেনি — আবার সঠিকভাবে লিখুন।');
        return;
      }
    }

    setSavingSecurity(true);
    try {
      const nextHash = trimmedNew
        ? await hashAdminPassword(trimmedNew)
        : settings.adminPasswordHash;

      await onSaveSettings({
        ...settings,
        adminPasswordEnabled: passwordEnabledDraft,
        adminPasswordHash: nextHash,
      });

      setNewAdminPassword('');
      setConfirmAdminPassword('');
      showToast(
        passwordEnabledDraft
          ? 'অ্যাডমিন পাসওয়ার্ড সুরক্ষা চালু ও সংরক্ষিত হয়েছে!'
          : 'অ্যাডমিন পাসওয়ার্ড সুরক্ষা বন্ধ (OFF) করা হয়েছে!'
      );
    } finally {
      setSavingSecurity(false);
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    setLogoUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 420,
        maxHeight: 160,
        maxChars: 110000,
        preserveTransparency: true,
      });
      const updated = { ...settingsDraft, logoUrl: result.dataUrl };
      setSettingsDraft(updated);
      setLogoPreviewError(false);
      await onSaveSettings(updated);
      setLogoUploadInfo(
        `লোগো আপলোড ও সেভ হয়েছে: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}`
      );
      showToast('শপের লোগো সফলভাবে আপলোড ও সেভ হয়েছে!');
    } catch {
      showToast('লোগো ইমেজ আপলোড করা যায়নি।');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleHeroFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingHero(true);
    setHeroUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 1100,
        maxHeight: 700,
        maxChars: 185000,
      });
      const updated = { ...settingsDraft, heroImageUrl: result.dataUrl };
      setSettingsDraft(updated);
      await onSaveSettings(updated);
      setHeroUploadInfo(
        `শপের ছবি আপলোড ও সেভ হয়েছে: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}`
      );
      showToast('শপের ছবি সফলভাবে আপলোড ও সেভ হয়েছে!');
    } catch {
      showToast('শপের ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingHero(false);
    }
  };

  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingBannerImg(true);
    setBannerUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 1000,
        maxHeight: 560,
        maxChars: 175000,
      });
      setBannerDraft((prev) => ({ ...prev, imageUrl: result.dataUrl }));
      setBannerUploadInfo(
        `ব্যানার কম্প্রেস হয়েছে: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}`
      );
    } catch {
      showToast('ব্যানার ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingBannerImg(false);
    }
  };

  const handleAuthorFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAuthorImg(true);
    setAuthorUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 320,
        maxHeight: 320,
        maxChars: 110000,
      });
      setNewAuthorPhoto(result.dataUrl);
      setAuthorUploadInfo(
        `ছবি কম্প্রেস হয়েছে: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}`
      );
    } catch {
      showToast('লেখকের ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingAuthorImg(false);
    }
  };

  const handlePublisherLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPubLogo(true);
    setPubUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 320,
        maxHeight: 320,
        maxChars: 110000,
        preserveTransparency: true,
      });
      setPubLogo(result.dataUrl);
      setPubUploadInfo(
        `লোগো কম্প্রেস হয়েছে: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}`
      );
    } catch {
      showToast('লোগো আপলোড করা যায়নি।');
    } finally {
      setUploadingPubLogo(false);
    }
  };

  const resetBannerForm = () => {
    setEditingBannerId(null);
    setBannerUploadInfo('');
    setBannerDraft({
      id: '',
      title: '',
      subtitle: '',
      imageUrl: '',
      ctaText: 'এখনই দেখুন',
      targetCategory: '',
      active: true,
      order: banners.length + 1,
    });
  };

  const resetAuthorForm = () => {
    setEditingAuthorId(null);
    setNewAuthorIdInput('');
    setNewAuthorName('');
    setNewAuthorTagline('');
    setNewAuthorBio('');
    setNewAuthorPhoto('');
    setNewAuthorFacebook('');
    setNewAuthorYoutube('');
    setAuthorUploadInfo('');
  };

  const resetPublisherForm = () => {
    setEditingPublisherId(null);
    setPubIdInput('');
    setPubName('');
    setPubType('publisher');
    setPubDesc('');
    setPubLogo('');
    setPubFacebook('');
    setPubYoutube('');
    setPubWebsite('');
    setPubUploadInfo('');
  };

  const handleDownloadOrderMemo = async (ord: Order, format: 'jpg' | 'pdf') => {
    const key = `${ord.id}-${format}`;
    setMemoBusyKey(key);
    try {
      if (format === 'jpg') {
        await downloadOrderMemoJpeg(ord, settings);
        showToast(`${ord.orderNumber} মেমো JPEG ডাউনলোড হয়েছে!`);
      } else {
        await downloadOrderMemoPdf(ord, settings);
        showToast(`${ord.orderNumber} মেমো PDF ডাউনলোড হয়েছে!`);
      }
    } finally {
      setMemoBusyKey(null);
    }
  };

  const handleExportOrdersCsv = () => {
    const rowsToExport = filteredOrders.length > 0 ? filteredOrders : orders;
    if (rowsToExport.length === 0) {
      showToast('ডাউনলোড করার মতো কোনো অর্ডার নেই।');
      return;
    }

    const csvEscape = (value: string | number) => {
      const str = String(value ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'অর্ডার নং',
      'তারিখ',
      'কাস্টমারের নাম',
      'মোবাইল',
      'পেমেন্ট মাধ্যম',
      'সেন্ডার নম্বর',
      'TrxID',
      'বইসমূহ',
      'মোট টাকা',
      'কুপন',
      'স্ট্যাটাস',
    ];

    const lines = [
      headers.map(csvEscape).join(','),
      ...rowsToExport.map((ord) =>
        [
          ord.orderNumber,
          formatDateTimeBn(ord.createdAt),
          ord.customerName,
          ord.customerPhone,
          ord.paymentMethod.toUpperCase(),
          ord.senderNumber,
          ord.transactionId,
          ord.items.map((it) => it.title).join(' | '),
          ord.totalAmount,
          ord.couponCode || '',
          getOrderStatusLabel(ord.status),
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`${rowsToExport.length}টি অর্ডার CSV ফাইল হিসেবে ডাউনলোড হয়েছে!`);
  };

  const handleCopyTrx = async (orderId: string, trxId: string) => {
    try {
      await navigator.clipboard.writeText(trxId);
      setCopiedTrxId(orderId);
      setTimeout(() => setCopiedTrxId(null), 1800);
    } catch {
      setCopiedTrxId(null);
    }
  };

  const totalRevenue = orders
    .filter((o) => o.status !== 'rejected')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  const filteredBooks = books.filter((b) => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.publisher.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      (b.sku || '').toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'all' && o.status !== orderFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.transactionId.toLowerCase().includes(q) ||
      o.senderNumber.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q)
    );
  });

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'books', label: 'বই ও পণ্য', icon: <BookOpen className="w-4 h-4" />, badge: books.length },
    {
      id: 'orders',
      label: 'অর্ডার ও মেমো',
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    { id: 'reports', label: 'দৈনিক রিপোর্ট', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'branding', label: 'লোগো, ছবি ও শপ', icon: <Settings className="w-4 h-4" /> },
    { id: 'payment', label: 'বিকাশ ও কুপন', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'content', label: 'ব্যানার, লেখক ও প্রকাশনী', icon: <ImageIcon className="w-4 h-4" /> },
    {
      id: 'security',
      label: 'পাসওয়ার্ড লক',
      icon: settings.adminPasswordEnabled ? (
        <Lock className="w-4 h-4" />
      ) : (
        <LockOpen className="w-4 h-4" />
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-editorial font-bold text-lg text-slate-900 truncate">
            {settings.shopName} — অ্যাডমিন প্যানেল
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {toastMsg && (
            <span className="hidden md:inline-block text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              {toastMsg}
            </span>
          )}
          {settings.adminPasswordEnabled && settings.adminPasswordHash && (
            <button
              type="button"
              onClick={onLockAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>লক করুন</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>স্টোরে ফিরে যান</span>
          </button>
        </div>
      </header>

      {toastMsg && (
        <div className="md:hidden bg-emerald-600 text-white text-xs font-medium text-center py-2 px-4">
          {toastMsg}
        </div>
      )}

      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setBookFormOpen(false);
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-9 xl:col-span-10 space-y-6">
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">শপ ওভারভিউ</h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    লোগো, বই, গুগল ড্রাইভ লিংক, বিকাশ নম্বর ও অর্ডার সবকিছু এখান থেকেই নিয়ন্ত্রণ করুন।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('reports')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 text-sky-600" />
                    <span>দৈনিক রিপোর্ট</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBook(null);
                      setBookFormOpen(true);
                      setActiveTab('books');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন বই / পণ্য যোগ করুন</span>
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">মোট বিক্রি</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {formatTaka(totalRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">মোট অর্ডার</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {orders.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">পেন্ডিং যাচাই</p>
                  <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
                    {pendingOrdersCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 font-medium">মোট বই ও পণ্য</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {books.length}
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('branding')}
                  className="text-left p-5 bg-white border border-slate-200 hover:border-sky-300 rounded-xl transition-colors cursor-pointer"
                >
                  <p className="font-bold text-slate-900 text-sm">শপের লোগো ও ছবি আপলোড করুন</p>
                  <p className="text-xs text-slate-500 mt-1">
                    ডিভাইস থেকে সরাসরি শপের লোগো, শপের প্রধান ছবি, নাম ও যোগাযোগের তথ্য বদলান।
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('payment')}
                  className="text-left p-5 bg-white border border-slate-200 hover:border-pink-300 rounded-xl transition-colors cursor-pointer"
                >
                  <p className="font-bold text-slate-900 text-sm">বিকাশ নম্বর ও কুপন সেট করুন</p>
                  <p className="text-xs text-slate-500 mt-1">
                    বর্তমান বিকাশ: <span className="font-mono">{settings.bkashNumber}</span>
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('security')}
                  className="text-left p-5 bg-white border border-slate-200 hover:border-slate-400 rounded-xl transition-colors cursor-pointer"
                >
                  <p className="font-bold text-slate-900 text-sm">
                    অ্যাডমিন পাসওয়ার্ড ({settings.adminPasswordEnabled ? 'চালু আছে' : 'বন্ধ আছে'})
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {settings.adminPasswordEnabled
                      ? 'পাসওয়ার্ড লক চালু আছে — এখান থেকে পাসওয়ার্ড বদলান বা বন্ধ করুন।'
                      : 'অন্যরা যেন অ্যাডমিনে ঢুকতে না পারে সেজন্য পাসওয়ার্ড চালু (ON) করুন।'}
                  </p>
                </button>
              </div>

              {/* Recent Orders */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">সাম্প্রতিক অর্ডারসমূহ</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    সব অর্ডার দেখুন
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    এখনো কোনো অর্ডার আসেনি। কাস্টমার বিকাশ দিয়ে বই অর্ডার করলে এখানে দেখাবে।
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3 font-medium">অর্ডার ও কাস্টমার</th>
                          <th className="px-6 py-3 font-medium">বিকাশ / TrxID</th>
                          <th className="px-6 py-3 font-medium">পরিমাণ</th>
                          <th className="px-6 py-3 font-medium">স্ট্যাটাস</th>
                          <th className="px-6 py-3 font-medium text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.slice(0, 6).map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-slate-900">{ord.customerName}</p>
                              <p className="text-xs text-slate-500 font-mono">{ord.orderNumber}</p>
                            </td>
                            <td className="px-6 py-3.5">
                              <p className="font-mono text-xs font-semibold text-slate-900">
                                {ord.transactionId}
                              </p>
                              <p className="text-xs text-slate-500 font-mono">
                                {ord.paymentMethod.toUpperCase()} · {ord.senderNumber}
                              </p>
                            </td>
                            <td className="px-6 py-3.5 font-semibold tabular-nums">
                              {ord.totalAmount === 0 ? 'ফ্রি' : formatTaka(ord.totalAmount)}
                            </td>
                            <td className="px-6 py-3.5 text-xs font-semibold">
                              <span
                                className={
                                  ord.status === 'verified' || ord.status === 'delivered'
                                    ? 'text-emerald-700'
                                    : ord.status === 'rejected'
                                    ? 'text-rose-700'
                                    : ord.status === 'shipped' || ord.status === 'processing'
                                    ? 'text-sky-700'
                                    : 'text-amber-700'
                                }
                              >
                                {getOrderStatusLabel(ord.status)}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                              {ord.status !== 'verified' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onUpdateOrderStatus(ord.id, 'verified', ord.note);
                                    showToast(`${ord.orderNumber} ভেরিফাই করা হয়েছে।`);
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded cursor-pointer"
                                >
                                  ভেরিফাই
                                </button>
                              )}
                              {ord.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onUpdateOrderStatus(ord.id, 'rejected', ord.note);
                                    showToast(`${ord.orderNumber} বাতিল করা হয়েছে।`);
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 rounded cursor-pointer"
                                >
                                  বাতিল
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: BOOKS & PRODUCTS */}
          {activeTab === 'books' &&
            (bookFormOpen ? (
              <AdminBookFormView
                editingBook={editingBook}
                categories={categories}
                authors={authors}
                publishers={publishers}
                onCancel={() => {
                  setBookFormOpen(false);
                  setEditingBook(null);
                }}
                onSave={async (book) => {
                  await onSaveBook(book);
                  showToast(editingBook ? 'পণ্য / বই আপডেট হয়েছে!' : 'নতুন পণ্য / বই যুক্ত হয়েছে!');
                  setBookFormOpen(false);
                  setEditingBook(null);
                }}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                      বই ও পণ্য ক্যাটালগ ({books.length})
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                      ইবুক, ফিজিক্যাল পণ্য (গ্যাজেট, জামা-কাপড়, বই) এবং দারাজ/অ্যাফিলিয়েট পণ্য সবকিছু এখান থেকেই যোগ ও এডিট করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBook(null);
                      setBookFormOpen(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন বই / পণ্য যোগ করুন</span>
                  </button>
                </div>

                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="নাম, লেখক, কোম্পানি, SKU বা ক্যাটাগরি খুঁজুন..."
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3 font-medium">পণ্য / বই</th>
                          <th className="px-5 py-3 font-medium">ধরন ও ক্যাটাগরি</th>
                          <th className="px-5 py-3 font-medium">মূল্য</th>
                          <th className="px-5 py-3 font-medium">ড্রাইভ / অ্যাফিলিয়েট</th>
                          <th className="px-5 py-3 font-medium text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredBooks.map((book) => {
                          const isAffiliate = Boolean(book.affiliateUrl && book.affiliateUrl.trim());
                          const isPhysical = !isAffiliate && book.productType === 'physical';
                          return (
                            <tr key={book.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 shrink-0">
                                    <BookCover book={book} size="sm" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 truncate max-w-xs">
                                      {book.title}
                                    </p>
                                    <p className="text-xs text-slate-500 truncate">
                                      {book.author}
                                      {book.publisher ? ` · ${book.publisher}` : ''}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs whitespace-nowrap space-y-1">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded font-semibold ${
                                    isAffiliate
                                      ? 'bg-orange-50 text-orange-700'
                                      : isPhysical
                                      ? 'bg-indigo-50 text-indigo-700'
                                      : 'bg-sky-50 text-sky-700'
                                  }`}
                                >
                                  {isAffiliate
                                    ? 'অ্যাফিলিয়েট'
                                    : isPhysical
                                    ? 'ফিজিক্যাল পণ্য'
                                    : 'ইবুক'}
                                </span>
                                <p className="text-slate-600">{book.category}</p>
                              </td>
                              <td className="px-5 py-3.5 tabular-nums whitespace-nowrap">
                                <span className="font-bold text-slate-900">
                                  {book.isFree ? 'ফ্রি' : formatTaka(book.salePrice)}
                                </span>
                                {!book.isFree && book.regularPrice > book.salePrice && (
                                  <span className="ml-1.5 text-xs text-slate-400 line-through">
                                    {formatTaka(book.regularPrice)}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 whitespace-nowrap">
                                {isAffiliate ? (
                                  <a
                                    href={safeExternalUrl(book.affiliateUrl || '')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline"
                                  >
                                    <span>{book.affiliateLabel || 'অ্যাফিলিয়েট লিংক'}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : isPhysical ? (
                                  <span className="text-xs text-indigo-700 font-medium">
                                    নিজস্ব ডেলিভারি
                                    {book.deliveryCharge ? ` (+${formatTaka(book.deliveryCharge)})` : ''}
                                  </span>
                                ) : book.driveLink ? (
                                  <a
                                    href={safeExternalUrl(book.driveLink)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                                  >
                                    <span>ড্রাইভ লিংক যুক্ত</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : (
                                  <span className="text-xs text-rose-600">লিংক নেই</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await copyTextToClipboard(
                                      getProductShareUrl(book.id)
                                    );
                                    if (ok) {
                                      showToast(`"${book.title}" এর লিংক কপি হয়েছে!`);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-md cursor-pointer"
                                  title="পণ্যের লিংক কপি করুন"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>লিংক কপি</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBook(book);
                                    setBookFormOpen(true);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>এডিট</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteBook(book.id);
                                    showToast('পণ্যটি মুছে ফেলা হয়েছে।');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>ডিলিট</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}

          {/* TAB 3: ORDERS & MEMO */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 no-print">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">অর্ডার, বারকোড মেমো ও ট্র্যাকিং</h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    অর্ডার স্ট্যাটাস আপডেট করুন, কুরিয়ার নোট বসান এবং অটো-বারকোডসহ মেমো JPEG / PDF / প্রিন্ট করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportOrdersCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>অর্ডার CSV ডাউনলোড</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                  {(
                    [
                      { id: 'all', label: 'সব' },
                      { id: 'pending', label: 'পেন্ডিং' },
                      { id: 'verified', label: 'ভেরিফায়েড' },
                      { id: 'processing', label: 'প্যাকিং' },
                      { id: 'shipped', label: 'কুরিয়ারে' },
                      { id: 'delivered', label: 'সম্পন্ন' },
                      { id: 'rejected', label: 'বাতিল' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOrderFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        orderFilter === tab.id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="বারকোড নং, TrxID, নাম বা মোবাইল..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => {
                    const noteValue =
                      orderNoteDrafts[ord.id] !== undefined ? orderNoteDrafts[ord.id] : ord.note;
                    const memoOpen = openMemoOrderId === ord.id;
                    const customerWaUrl = ord.customerPhone
                      ? buildWhatsAppChatUrl(
                          ord.customerPhone,
                          `আসসালামু আলাইকুম ${ord.customerName}! ${settings.shopName} থেকে আপনার অর্ডার (${ord.orderNumber}) এর বর্তমান অবস্থা: ${getOrderStatusLabel(ord.status)}।`
                        )
                      : '';

                    return (
                      <div
                        key={ord.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono font-bold text-slate-900">
                                {ord.orderNumber}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="font-semibold text-slate-900">{ord.customerName}</span>
                              {ord.customerPhone && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">
                                    ·
                                  </span>
                                  <span className="font-mono text-xs text-slate-600">
                                    {ord.customerPhone}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              {formatDateTimeBn(ord.createdAt)}
                            </p>
                            {ord.shippingAddress && (
                              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/70 rounded px-2.5 py-1 inline-block">
                                ঠিকানা: {ord.shippingAddress}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            <BarcodeSvg
                              value={ord.orderNumber}
                              height={34}
                              showLabel={false}
                              className="max-w-[160px]"
                            />
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                ord.status === 'verified' || ord.status === 'delivered'
                                  ? 'text-emerald-700'
                                  : ord.status === 'rejected'
                                  ? 'text-rose-700'
                                  : ord.status === 'shipped' || ord.status === 'processing'
                                  ? 'text-sky-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {ord.status === 'verified' || ord.status === 'delivered' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : ord.status === 'rejected' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              <span>{getOrderStatusLabel(ord.status)}</span>
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                          <div className="p-3 rounded-lg bg-slate-50 space-y-1">
                            <span className="text-slate-500 block">পেমেন্ট মাধ্যম ও নম্বর</span>
                            <p className="font-semibold text-slate-900">
                              {getPaymentMethodLabel(ord.paymentMethod)}
                              {ord.senderNumber ? (
                                <>
                                  {' · '}
                                  <span className="font-mono">{ord.senderNumber}</span>
                                </>
                              ) : null}
                            </p>
                          </div>
                          <div className="p-3 rounded-lg bg-pink-50/70 border border-pink-100 flex items-center justify-between gap-2">
                            <div>
                              <span className="text-slate-500 block">ট্রানজেকশন আইডি (TrxID)</span>
                              <p className="font-mono text-sm font-bold text-[#B30E57]">
                                {ord.transactionId}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyTrx(ord.id, ord.transactionId)}
                              className="p-2 text-slate-600 hover:bg-white rounded-md cursor-pointer"
                              title="TrxID কপি করুন"
                            >
                              {copiedTrxId === ord.id ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                          <div className="p-3 rounded-lg bg-slate-50 space-y-1 tabular-nums">
                            <span className="text-slate-500 block">মোট টাকা</span>
                            <p className="text-base font-bold text-slate-900">
                              {ord.totalAmount === 0 ? 'ফ্রি' : formatTaka(ord.totalAmount)}
                              {ord.deliveryCharge ? (
                                <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                                  (ডেলিভারি {formatTaka(ord.deliveryCharge)})
                                </span>
                              ) : null}
                              {ord.couponCode && (
                                <span className="ml-1.5 text-[11px] font-normal text-emerald-700">
                                  (কুপন: {ord.couponCode})
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-slate-600">
                            অর্ডারকৃত পণ্য / বই ({ord.items.length}টি):
                          </p>
                          <ul className="text-xs text-slate-700 space-y-1">
                            {ord.items.map((it) => (
                              <li key={it.bookId} className="flex items-center justify-between gap-2">
                                <span>
                                  • {it.title} ({it.author})
                                </span>
                                <span className="font-mono text-slate-500 tabular-nums">
                                  {it.price === 0 ? 'ফ্রি' : formatTaka(it.price)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Status Selector & Admin Tracking Note */}
                        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center no-print">
                          <div className="md:col-span-4">
                            <select
                              aria-label="অর্ডার স্ট্যাটাস"
                              value={ord.status}
                              onChange={async (e) => {
                                const nextStatus = e.target.value as OrderStatus;
                                await onUpdateOrderStatus(ord.id, nextStatus, noteValue);
                                showToast(
                                  `${ord.orderNumber} — "${getOrderStatusLabel(nextStatus)}" আপডেট হয়েছে!`
                                );
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                            >
                              {ORDER_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="md:col-span-6">
                            <input
                              type="text"
                              value={noteValue}
                              onChange={(e) =>
                                setOrderNoteDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              placeholder="কুরিয়ার / ট্র্যাকিং নোট লিখুন (কাস্টমার ট্র্যাক পেজে দেখবে)..."
                              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateOrderStatus(ord.id, ord.status, noteValue);
                                showToast('ট্র্যাকিং নোট সেভ হয়েছে!');
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg cursor-pointer"
                            >
                              নোট সেভ
                            </button>
                          </div>
                        </div>

                        {/* Memo Download, Print, WhatsApp & Delete Actions */}
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={memoBusyKey === `${ord.id}-jpg`}
                              onClick={() => handleDownloadOrderMemo(ord, 'jpg')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-md cursor-pointer"
                            >
                              <ImageDown className="w-3.5 h-3.5" />
                              <span>
                                {memoBusyKey === `${ord.id}-jpg` ? 'তৈরি হচ্ছে...' : 'মেমো JPEG'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={memoBusyKey === `${ord.id}-pdf`}
                              onClick={() => handleDownloadOrderMemo(ord, 'pdf')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>
                                {memoBusyKey === `${ord.id}-pdf` ? 'তৈরি হচ্ছে...' : 'মেমো PDF'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenMemoOrderId(memoOpen ? null : ord.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{memoOpen ? 'মেমো বন্ধ করুন' : 'মেমো দেখুন ও প্রিন্ট'}</span>
                            </button>
                            {customerWaUrl && (
                              <a
                                href={customerWaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-md"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>হোয়াটসঅ্যাপ</span>
                              </a>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteOrder(ord.id);
                              showToast('অর্ডার মুছে ফেলা হয়েছে।');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            ডিলিট
                          </button>
                        </div>

                        {/* Expandable Full Printable Memo */}
                        {memoOpen && (
                          <div className="pt-2">
                            <OrderMemoPanel order={ord} settings={settings} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3.5: DAILY REPORTS */}
          {activeTab === 'reports' && (
            <AdminDailyReportView orders={orders} settings={settings} onNotify={showToast} />
          )}

          {/* TAB 4: BRANDING & LOGO URL */}
          {activeTab === 'branding' && (
            <form onSubmit={handleSaveSettingsForm} className="space-y-6">
              {/* TAB 4 Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">শপের লোগো, ছবি ও সেটিংস</h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    ডিভাইস থেকে সরাসরি শপের লোগো ও প্রধান ছবি আপলোড করুন (বড় ফাইল অটো-কম্প্রেস হয়ে সেভ হবে) অথবা ইমেজ লিংক বসান।
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'সংরক্ষণ হচ্ছে...' : 'সব পরিবর্তন সেভ করুন'}</span>
                </button>
              </div>

              {/* Dedicated Shop Logo Upload / URL Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  শপের লোগো (সরাসরি আপলোড বা ইমেজ লিংক)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-7 space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      লোগো ফাইল আপলোড করুন অথবা ইমেজ URL দিন
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>{uploadingLogo ? 'কম্প্রেস ও সেভ হচ্ছে...' : 'লোগো আপলোড করুন'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingLogo}
                          onChange={handleLogoFileUpload}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={
                          settingsDraft.logoUrl.startsWith('data:') ? '' : settingsDraft.logoUrl
                        }
                        onChange={(e) => {
                          setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value });
                          setLogoPreviewError(false);
                          setLogoUploadInfo('');
                        }}
                        placeholder={
                          settingsDraft.logoUrl.startsWith('data:')
                            ? 'আপলোডকৃত লোগো (Base64) সংযুক্ত আছে'
                            : 'অথবা ইমেজ URL পেস্ট করুন...'
                        }
                        className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    {logoUploadInfo && (
                      <p className="text-xs font-medium text-emerald-700 tabular-nums">
                        {logoUploadInfo}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      যেকোনো সাইজের PNG/JPG/WebP লোগো আপলোড করলেই অটো-কম্প্রেস হয়ে সাথে সাথে স্টোরের হেডার ও ফুটারে সেভ হয়ে যাবে।
                    </p>
                    {settingsDraft.logoUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = { ...settingsDraft, logoUrl: '' };
                          setSettingsDraft(updated);
                          setLogoUploadInfo('');
                          await onSaveSettings(updated);
                          showToast('শপের লোগো মুছে ফেলা হয়েছে।');
                        }}
                        className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        লোগো মুছুন
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-5">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <p className="text-[11px] font-medium text-slate-500 mb-2">
                        হেডার লোগো লাইভ প্রিভিউ
                      </p>
                      <div className="h-14 bg-white border border-slate-200 rounded-md px-4 flex items-center">
                        {settingsDraft.logoUrl && !logoPreviewError ? (
                          <img
                            src={settingsDraft.logoUrl}
                            alt={settingsDraft.shopName}
                            referrerPolicy="no-referrer"
                            onError={() => setLogoPreviewError(true)}
                            className="h-9 max-w-[200px] object-contain"
                          />
                        ) : (
                          <span className="font-editorial text-xl font-bold text-slate-900">
                            {settingsDraft.shopName || 'বইঘর ইবুক'}
                          </span>
                        )}
                      </div>
                      {logoPreviewError && (
                        <p className="mt-1.5 text-[11px] text-rose-600">
                          ইমেজটি লোড করা যায়নি — সরাসরি ইমেজ লিংক (.png/.jpg/.webp) দিন।
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dedicated Shop Photo / Storefront Hero Image Upload Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  শপের ছবি / হোমপেজ প্রধান ব্যানার (সরাসরি আপলোড বা ইমেজ লিংক)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-7 space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      শপের ছবি আপলোড করুন অথবা ইমেজ URL দিন
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingHero ? 'কম্প্রেস ও সেভ হচ্ছে...' : 'শপের ছবি আপলোড করুন'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingHero}
                          onChange={handleHeroFileUpload}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={
                          settingsDraft.heroImageUrl.startsWith('data:')
                            ? ''
                            : settingsDraft.heroImageUrl
                        }
                        onChange={(e) => {
                          setSettingsDraft({ ...settingsDraft, heroImageUrl: e.target.value });
                          setHeroUploadInfo('');
                        }}
                        placeholder={
                          settingsDraft.heroImageUrl.startsWith('data:')
                            ? 'আপলোডকৃত শপের ছবি (Base64) সংযুক্ত আছে'
                            : 'অথবা ছবির URL পেস্ট করুন...'
                        }
                        className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    {heroUploadInfo && (
                      <p className="text-xs font-medium text-emerald-700 tabular-nums">
                        {heroUploadInfo}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      যত বড় ছবিই দিন না কেন, আপলোড করলে অটোমেটিক কম সাইজের Base64 হয়ে হোমপেজের ডানপাশে সুন্দরভাবে সেট হয়ে যাবে।
                    </p>
                    {settingsDraft.heroImageUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = { ...settingsDraft, heroImageUrl: '' };
                          setSettingsDraft(updated);
                          setHeroUploadInfo('');
                          await onSaveSettings(updated);
                          showToast('শপের ছবি সরানো হয়েছে।');
                        }}
                        className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        ছবি মুছুন
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-5">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500 mb-2">
                        শপের ছবির লাইভ প্রিভিউ
                      </p>
                      <div className="aspect-[16/10] w-full rounded-md overflow-hidden bg-slate-200 border border-slate-200 flex items-center justify-center">
                        {settingsDraft.heroImageUrl ? (
                          <img
                            src={settingsDraft.heroImageUrl}
                            alt={settingsDraft.shopName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-slate-500">কোনো ছবি যুক্ত নেই</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shop Identity & Announcement */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">শপের নাম ও ঘোষণা</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      শপের নাম *
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsDraft.shopName}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shopName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ট্যাগলাইন (ফুটারের বিবরণ)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.tagline}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      টপ নোটিশ বার টেক্সট (ফাঁকা রাখলে দেখাবে না)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.announcementText}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                </div>
              </div>

              {/* Hero Copy & CTA Settings */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">হোমপেজ শিরোনাম ও বিবরণ</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      হিরো শিরোনাম
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.heroTitle}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      হিরো বিবরণ
                    </label>
                    <textarea
                      rows={2}
                      value={settingsDraft.heroSubtitle}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      বাটনের লেখা (CTA)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.heroCtaText}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroCtaText: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                </div>
              </div>

              {/* Contact & Social */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">যোগাযোগ ও ফুটার তথ্য</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      হেল্পলাইন নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.supportPhone}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      সাপোর্ট ইমেইল
                    </label>
                    <input
                      type="email"
                      value={settingsDraft.supportEmail}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ঠিকানা
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, address: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      হোয়াটসঅ্যাপ নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                      }
                      placeholder="01712345678"
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ফেসবুক পেজ লিংক
                    </label>
                    <input
                      type="url"
                      value={settingsDraft.facebookUrl}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, facebookUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 5: BKASH PAYMENT & COUPONS */}
          {activeTab === 'payment' && (
            <form onSubmit={handleSaveSettingsForm} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">বিকাশ পেমেন্ট ও কুপন সেটিংস</h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    চেকআউট পেজে যে বিকাশ/নগদ/রকেট নম্বর ও নির্দেশনা দেখাবে তা এখান থেকে সেট করুন।
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E2136E] hover:bg-[#c51060] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'সংরক্ষণ হচ্ছে...' : 'পেমেন্ট সেটিংস সেভ করুন'}</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#B30E57]">মোবাইল ব্যাংকিং নম্বরসমূহ</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      বিকাশ নম্বর (bKash) *
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsDraft.bkashNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, bkashNumber: e.target.value })
                      }
                      placeholder="01712-345678"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      বিকাশ অ্যাকাউন্ট ধরন
                    </label>
                    <select
                      value={settingsDraft.bkashAccountType}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, bkashAccountType: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E2136E]"
                    >
                      <option value="পার্সোনাল (Send Money)">পার্সোনাল (Send Money)</option>
                      <option value="মার্চেন্ট (Payment)">মার্চেন্ট (Payment)</option>
                      <option value="এজেন্ট (Cash Out)">এজেন্ট (Cash Out)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      নগদ নম্বর (ঐচ্ছিক — ফাঁকা রাখলে দেখাবে না)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.nagadNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, nagadNumber: e.target.value })
                      }
                      placeholder="01812-345678"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      রকেট নম্বর (ঐচ্ছিক — ফাঁকা রাখলে দেখাবে না)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.rocketNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, rocketNumber: e.target.value })
                      }
                      placeholder="01712-345678-9"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    পেমেন্ট নির্দেশনা (চেকআউটে দেখাবে)
                  </label>
                  <textarea
                    rows={4}
                    value={settingsDraft.paymentInstruction}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, paymentInstruction: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.autoRedirectToDrive}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        autoRedirectToDrive: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                  />
                  <span>
                    ১টি বই অর্ডার সাবমিট করার ৪ সেকেন্ড পর স্বয়ংক্রিয়ভাবে গুগল ড্রাইভে নিয়ে যান
                  </span>
                </label>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">ডিসকাউন্ট কুপন কোড</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      কুপন কোড (ফাঁকা রাখলে কুপন বন্ধ থাকবে)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.promoCouponCode}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          promoCouponCode: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="BOIGHOR10"
                      className="w-full px-3.5 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ছাড়ের হার (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={95}
                      value={settingsDraft.promoCouponDiscount}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          promoCouponDiscount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 6: BANNERS, CATEGORIES, AUTHORS */}
          {activeTab === 'content' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">ব্যানার, বিষয় ও লেখক ব্যবস্থাপনা</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  হোমপেজের প্রমোশনাল ব্যানার, বইয়ের ক্যাটাগরি এবং জনপ্রিয় লেখকদের তালিকা সাজান।
                </p>
              </div>

              {/* Banners */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    প্রমোশনাল ব্যানার ({banners.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    যেকোনো ব্যানারে সরাসরি বড় সাইজের ছবি আপলোড করলে অটোমেটিক কম সাইজের Base64 হয়ে হোমপেজে সুন্দরভাবে দেখাবে।
                  </p>
                </div>

                <div className="space-y-3">
                  {banners.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {b.imageUrl ? (
                          <img
                            src={b.imageUrl}
                            alt={b.title}
                            referrerPolicy="no-referrer"
                            className="w-24 h-14 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-24 h-14 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] text-slate-400 shrink-0">
                            ছবি নেই
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">{b.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{b.subtitle}</p>
                          {b.targetCategory && (
                            <p className="text-[11px] text-sky-700 mt-0.5">
                              বিষয়: {b.targetCategory}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBannerId(b.id);
                            setBannerDraft({ ...b });
                            setBannerUploadInfo('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>এডিট</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveBanner({ ...b, active: !b.active });
                            showToast('ব্যানার স্ট্যাটাস আপডেট হয়েছে।');
                          }}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            b.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {b.active ? 'সক্রিয়' : 'বন্ধ'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteBanner(b.id);
                            if (editingBannerId === b.id) resetBannerForm();
                            showToast('ব্যানার মুছে ফেলা হয়েছে।');
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!bannerDraft.title.trim()) return;
                    const isEdit = Boolean(editingBannerId);
                    await onSaveBanner({
                      ...bannerDraft,
                      id: editingBannerId || `banner-${Date.now()}`,
                      title: bannerDraft.title.trim(),
                      subtitle: bannerDraft.subtitle.trim(),
                      ctaText: bannerDraft.ctaText.trim() || 'এখনই দেখুন',
                      order: isEdit ? bannerDraft.order : banners.length + 1,
                    });
                    resetBannerForm();
                    showToast(isEdit ? 'ব্যানার আপডেট হয়েছে!' : 'নতুন ব্যানার যুক্ত হয়েছে!');
                  }}
                  className="pt-5 border-t border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-700">
                      {editingBannerId ? 'ব্যানার সম্পাদনা করুন' : 'নতুন প্রমোশনাল ব্যানার যোগ করুন'}
                    </p>
                    {editingBannerId && (
                      <button
                        type="button"
                        onClick={resetBannerForm}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        এডিট বাতিল
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={bannerDraft.title}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, title: e.target.value })}
                      placeholder="ব্যানারের শিরোনাম *"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                    <input
                      type="text"
                      value={bannerDraft.subtitle}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, subtitle: e.target.value })
                      }
                      placeholder="সংক্ষিপ্ত বিবরণ"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                    <input
                      type="text"
                      value={bannerDraft.ctaText}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, ctaText: e.target.value })}
                      placeholder="বাটনের লেখা (যেমন: অফার দেখুন)"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                    <select
                      value={bannerDraft.targetCategory}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, targetCategory: e.target.value })
                      }
                      className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      <option value="">সব বই দেখাবে</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Banner Image Upload (Auto-Compress Base64) + URL */}
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2.5">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={bannerDraft.imageUrl.startsWith('data:') ? '' : bannerDraft.imageUrl}
                        onChange={(e) => {
                          setBannerDraft({ ...bannerDraft, imageUrl: e.target.value });
                          setBannerUploadInfo('');
                        }}
                        placeholder={
                          bannerDraft.imageUrl.startsWith('data:')
                            ? 'আপলোডকৃত ব্যানার ছবি (Base64) সংযুক্ত আছে'
                            : 'ব্যানার ছবির URL দিন অথবা ডানদিক থেকে ছবি আপলোড করুন'
                        }
                        className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingBannerImg ? 'কম্প্রেস হচ্ছে...' : 'ব্যানার ছবি আপলোড'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingBannerImg}
                          onChange={handleBannerFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {bannerUploadInfo && (
                      <p className="text-xs font-medium text-emerald-700 tabular-nums">
                        {bannerUploadInfo}
                      </p>
                    )}

                    {bannerDraft.imageUrl && (
                      <div className="flex items-center gap-3 pt-1">
                        <img
                          src={bannerDraft.imageUrl}
                          alt="ব্যানার প্রিভিউ"
                          referrerPolicy="no-referrer"
                          className="w-28 h-16 rounded-md object-cover border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setBannerDraft({ ...bannerDraft, imageUrl: '' });
                            setBannerUploadInfo('');
                          }}
                          className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                        >
                          ব্যানার ছবি সরান
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={uploadingBannerImg}
                      className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {editingBannerId ? 'ব্যানার আপডেট করুন' : 'ব্যানার যোগ করুন'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Categories & Authors */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <FolderTree className="w-4 h-4 text-sky-600" />
                    <h2 className="text-base font-bold text-slate-900">
                      বিষয়সমূহ ({categories.length})
                    </h2>
                  </div>

                  <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                    {categories.map((cat) => (
                      <li key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                          <p className="text-xs text-slate-500">{cat.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteCategory(cat.id);
                            showToast('বিষয়টি মুছে ফেলা হয়েছে।');
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newCategoryName.trim()) return;
                      await onSaveCategory({
                        id: `cat-${Date.now()}`,
                        name: newCategoryName.trim(),
                        description: newCategoryDesc.trim(),
                        order: categories.length + 1,
                      });
                      setNewCategoryName('');
                      setNewCategoryDesc('');
                      showToast('নতুন বিষয় যুক্ত হয়েছে!');
                    }}
                    className="pt-3 border-t border-slate-200 space-y-2.5"
                  >
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="নতুন বিষয়ের নাম *"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryDesc}
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        placeholder="সংক্ষিপ্ত বর্ণনা"
                        className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        যোগ করুন
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-sky-600" />
                      <h2 className="text-base font-bold text-slate-900">
                        লেখক প্রোফাইল ও আইডি ({authors.length})
                      </h2>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    প্রতিটি লেখকের আলাদা আইডি, বিস্তারিত পরিচিতি, ছবি, ফেসবুক ও ইউটিউব ভিডিও লিংক (ঐচ্ছিক) দিন।
                  </p>

                  <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {authors.map((auth) => {
                      const count = books.filter(
                        (b) => b.authorId === auth.id || b.author === auth.name
                      ).length;
                      return (
                        <li key={auth.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                              {auth.photoUrl ? (
                                <img
                                  src={auth.photoUrl}
                                  alt={auth.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                auth.name.slice(0, 1)
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {auth.name}
                                </p>
                                <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                  {auth.id}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 truncate">
                                মোট {count}টি বই
                                {auth.tagline ? ` · ${auth.tagline}` : ''}
                              </p>
                              {(auth.facebookUrl || auth.youtubeUrl) && (
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                                  {auth.facebookUrl && (
                                    <span className="inline-flex items-center gap-0.5 text-blue-600">
                                      <Facebook className="w-3 h-3" /> FB
                                    </span>
                                  )}
                                  {auth.youtubeUrl && (
                                    <span className="inline-flex items-center gap-0.5 text-red-600">
                                      <Youtube className="w-3 h-3" /> YouTube
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAuthorId(auth.id);
                                setNewAuthorIdInput(auth.id);
                                setNewAuthorName(auth.name);
                                setNewAuthorTagline(auth.tagline || '');
                                setNewAuthorBio(auth.bio);
                                setNewAuthorPhoto(auth.photoUrl);
                                setNewAuthorFacebook(auth.facebookUrl || '');
                                setNewAuthorYoutube(auth.youtubeUrl || '');
                                setAuthorUploadInfo('');
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                              title="এডিট"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteAuthor(auth.id);
                                if (editingAuthorId === auth.id) resetAuthorForm();
                                showToast('লেখক প্রোফাইল মুছে ফেলা হয়েছে।');
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newAuthorName.trim()) return;
                      const isEdit = Boolean(editingAuthorId);
                      const cleanCustomId = newAuthorIdInput
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9-_]/g, '');
                      const finalId =
                        editingAuthorId || cleanCustomId || `auth-${Date.now()}`;
                      await onSaveAuthor({
                        id: finalId,
                        name: newAuthorName.trim(),
                        tagline: newAuthorTagline.trim(),
                        bio: newAuthorBio.trim(),
                        photoUrl: newAuthorPhoto.trim(),
                        facebookUrl: newAuthorFacebook.trim(),
                        youtubeUrl: newAuthorYoutube.trim(),
                      });
                      resetAuthorForm();
                      showToast(isEdit ? 'লেখকের প্রোফাইল আপডেট হয়েছে!' : 'নতুন লেখক আইডি তৈরি হয়েছে!');
                    }}
                    className="pt-3 border-t border-slate-200 space-y-2.5"
                  >
                    {editingAuthorId && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-sky-700">
                          লেখক সম্পাদনা: {editingAuthorId}
                        </span>
                        <button
                          type="button"
                          onClick={resetAuthorForm}
                          className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={newAuthorName}
                        onChange={(e) => setNewAuthorName(e.target.value)}
                        placeholder="লেখকের নাম *"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        disabled={Boolean(editingAuthorId)}
                        value={newAuthorIdInput}
                        onChange={(e) => setNewAuthorIdInput(e.target.value)}
                        placeholder="কাস্টম আইডি (ঐচ্ছিক, যেমন: auth-humayun)"
                        className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                      />
                    </div>
                    <input
                      type="text"
                      value={newAuthorTagline}
                      onChange={(e) => setNewAuthorTagline(e.target.value)}
                      placeholder="পদবী / সংক্ষিপ্ত পরিচয় (ঐচ্ছিক, যেমন: কথাসাহিত্যিক)"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={3}
                      value={newAuthorBio}
                      onChange={(e) => setNewAuthorBio(e.target.value)}
                      placeholder="লেখক সম্পর্কে বিস্তারিত জীবনী ও তথ্য লিখুন..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="url"
                        value={newAuthorFacebook}
                        onChange={(e) => setNewAuthorFacebook(e.target.value)}
                        placeholder="ফেসবুক প্রোফাইল/পেজ লিংক (ঐচ্ছিক)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <input
                        type="url"
                        value={newAuthorYoutube}
                        onChange={(e) => setNewAuthorYoutube(e.target.value)}
                        placeholder="ইউটিউব ভিডিও লিংক (ঐচ্ছিক)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAuthorPhoto.startsWith('data:') ? '' : newAuthorPhoto}
                        onChange={(e) => {
                          setNewAuthorPhoto(e.target.value);
                          setAuthorUploadInfo('');
                        }}
                        placeholder={
                          newAuthorPhoto.startsWith('data:')
                            ? 'আপলোডকৃত ছবি (Base64) সংযুক্ত আছে'
                            : 'ছবির URL বা আপলোড করুন'
                        }
                        className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingAuthorImg ? '...' : 'ছবি আপলোড'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingAuthorImg}
                          onChange={handleAuthorFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {authorUploadInfo && (
                      <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
                        {authorUploadInfo}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      {newAuthorPhoto ? (
                        <div className="flex items-center gap-2">
                          <img
                            src={newAuthorPhoto}
                            alt="প্রিভিউ"
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setNewAuthorPhoto('');
                              setAuthorUploadInfo('');
                            }}
                            className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                          >
                            ছবি সরান
                          </button>
                        </div>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={uploadingAuthorImg}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        {editingAuthorId ? 'আপডেট করুন' : 'লেখক আইডি তৈরি করুন'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Publishers & Companies / Brands Profiles CRUD */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-600" />
                      <h2 className="text-base font-bold text-slate-900">
                        প্রকাশনী ও কোম্পানি / ব্র্যান্ড প্রোফাইল ({publishers.length})
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      বিভিন্ন প্রকাশনী বা পণ্যের কোম্পানির আলাদা আইডি ও প্রোফাইল বানান — পণ্য পাবলিশ করার সময় সিলেক্ট করতে পারবেন।
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {publishers.map((pub) => {
                    const itemCount = books.filter(
                      (b) => b.publisherId === pub.id || b.publisher === pub.name
                    ).length;
                    return (
                      <div
                        key={pub.id}
                        className="p-3.5 rounded-lg border border-slate-200 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                            {pub.logoUrl ? (
                              <img
                                src={pub.logoUrl}
                                alt={pub.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain p-1"
                              />
                            ) : (
                              <Building2 className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{pub.name}</p>
                            <p className="text-[11px] text-slate-500 font-mono truncate">
                              {pub.id} · {pub.type === 'company' ? 'কোম্পানি' : 'প্রকাশনী'}
                            </p>
                            <p className="text-[11px] font-semibold text-sky-700 mt-0.5">
                              মোট {itemCount}টি বই / পণ্য
                            </p>
                            {(pub.facebookUrl || pub.youtubeUrl || pub.websiteUrl) && (
                              <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                                {pub.facebookUrl && <Facebook className="w-3 h-3 text-blue-600" />}
                                {pub.youtubeUrl && <Youtube className="w-3 h-3 text-red-600" />}
                                {pub.websiteUrl && <Globe className="w-3 h-3 text-slate-600" />}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPublisherId(pub.id);
                              setPubIdInput(pub.id);
                              setPubName(pub.name);
                              setPubType(pub.type || 'publisher');
                              setPubDesc(pub.description);
                              setPubLogo(pub.logoUrl);
                              setPubFacebook(pub.facebookUrl || '');
                              setPubYoutube(pub.youtubeUrl || '');
                              setPubWebsite(pub.websiteUrl || '');
                              setPubUploadInfo('');
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                            title="এডিট"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeletePublisher(pub.id);
                              if (editingPublisherId === pub.id) resetPublisherForm();
                              showToast('প্রকাশনী / কোম্পানি মুছে ফেলা হয়েছে।');
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="ডিলিট"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!pubName.trim()) return;
                    const isEdit = Boolean(editingPublisherId);
                    const cleanCustomId = pubIdInput
                      .trim()
                      .toLowerCase()
                      .replace(/[^a-z0-9-_]/g, '');
                    const finalId =
                      editingPublisherId || cleanCustomId || `pub-${Date.now()}`;
                    await onSavePublisher({
                      id: finalId,
                      name: pubName.trim(),
                      type: pubType,
                      description: pubDesc.trim(),
                      logoUrl: pubLogo.trim(),
                      facebookUrl: pubFacebook.trim(),
                      youtubeUrl: pubYoutube.trim(),
                      websiteUrl: pubWebsite.trim(),
                    });
                    resetPublisherForm();
                    showToast(
                      isEdit
                        ? 'প্রকাশনী / কোম্পানি প্রোফাইল আপডেট হয়েছে!'
                        : 'নতুন প্রকাশনী / কোম্পানি আইডি তৈরি হয়েছে!'
                    );
                  }}
                  className="pt-5 border-t border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-700">
                      {editingPublisherId
                        ? `প্রোফাইল সম্পাদনা চলছে (${editingPublisherId})`
                        : 'নতুন প্রকাশনী বা কোম্পানি / ব্র্যান্ড আইডি যোগ করুন'}
                    </p>
                    {editingPublisherId && (
                      <button
                        type="button"
                        onClick={resetPublisherForm}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        বাতিল
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={pubName}
                      onChange={(e) => setPubName(e.target.value)}
                      placeholder="প্রকাশনী বা কোম্পানির নাম *"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <select
                      value={pubType}
                      onChange={(e) => setPubType(e.target.value as PublisherType)}
                      className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="publisher">প্রকাশনী (Publisher)</option>
                      <option value="company">কোম্পানি / ব্র্যান্ড (Company)</option>
                    </select>
                    <input
                      type="text"
                      disabled={Boolean(editingPublisherId)}
                      value={pubIdInput}
                      onChange={(e) => setPubIdInput(e.target.value)}
                      placeholder="কাস্টম আইডি (ঐচ্ছিক, যেমন: pub-prothoma)"
                      className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={pubDesc}
                    onChange={(e) => setPubDesc(e.target.value)}
                    placeholder="প্রকাশনী বা কোম্পানি সম্পর্কে বিস্তারিত বিবরণ..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="url"
                      value={pubFacebook}
                      onChange={(e) => setPubFacebook(e.target.value)}
                      placeholder="ফেসবুক পেজ লিংক (ঐচ্ছিক)"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="url"
                      value={pubYoutube}
                      onChange={(e) => setPubYoutube(e.target.value)}
                      placeholder="ইউটিউব ভিডিও/চ্যানেল লিংক (ঐচ্ছিক)"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="url"
                      value={pubWebsite}
                      onChange={(e) => setPubWebsite(e.target.value)}
                      placeholder="ওয়েবসাইট লিংক (ঐচ্ছিক)"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={pubLogo.startsWith('data:') ? '' : pubLogo}
                      onChange={(e) => {
                        setPubLogo(e.target.value);
                        setPubUploadInfo('');
                      }}
                      placeholder={
                        pubLogo.startsWith('data:')
                          ? 'আপলোডকৃত লোগো (Base64) সংযুক্ত আছে'
                          : 'কোম্পানি / প্রকাশনী লোগো URL বা আপলোড করুন'
                      }
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingPubLogo ? 'কম্প্রেস হচ্ছে...' : 'লোগো আপলোড'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPubLogo}
                        onChange={handlePublisherLogoUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={uploadingPubLogo}
                      className="px-5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {editingPublisherId ? 'প্রোফাইল আপডেট করুন' : 'আইডি তৈরি করুন'}
                    </button>
                  </div>

                  {pubUploadInfo && (
                    <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
                      {pubUploadInfo}
                    </p>
                  )}

                  {pubLogo && (
                    <div className="flex items-center gap-2">
                      <img
                        src={pubLogo}
                        alt="লোগো প্রিভিউ"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-md object-contain border border-slate-200 p-1 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPubLogo('');
                          setPubUploadInfo('');
                        }}
                        className="text-xs text-rose-600 hover:underline cursor-pointer"
                      >
                        লোগো সরান
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          )}

          {/* TAB 7: ADMIN PASSWORD SECURITY (ON/OFF) */}
          {activeTab === 'security' && (
            <form onSubmit={handleSaveSecurity} className="space-y-6 max-w-2xl">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">অ্যাডমিন পাসওয়ার্ড সুরক্ষা</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  আপনি চাইলে এখান থেকে অ্যাডমিন প্যানেলের পাসওয়ার্ড চালু (ON) বা বন্ধ (OFF) করতে পারবেন এবং নিজের পাসওয়ার্ড সেট করতে পারবেন। কাস্টমারদের বই কেনার জন্য কোনো লগইন লাগবে না।
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                {/* ON / OFF Toggle Row */}
                <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">
                      অ্যাডমিন পাসওয়ার্ড লক (ON / OFF)
                    </p>
                    <p className="text-xs text-slate-500">
                      {passwordEnabledDraft
                        ? 'চালু (ON): অ্যাডমিন প্যানেলে ঢুকতে আপনার সেট করা পাসওয়ার্ড দিতে হবে।'
                        : 'বন্ধ (OFF): পাসওয়ার্ড ছাড়াই সরাসরি অ্যাডমিন প্যানেলে প্রবেশ করা যাবে।'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={passwordEnabledDraft}
                    onClick={() => {
                      setPasswordEnabledDraft((v) => !v);
                      setSecurityError('');
                    }}
                    className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      passwordEnabledDraft ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        passwordEnabledDraft ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Current Status Summary */}
                <div className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
                  <span className="text-slate-600">বর্তমান অবস্থা:</span>
                  <span
                    className={`font-semibold inline-flex items-center gap-1.5 ${
                      settings.adminPasswordEnabled && settings.adminPasswordHash
                        ? 'text-emerald-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {settings.adminPasswordEnabled && settings.adminPasswordHash ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>পাসওয়ার্ড সুরক্ষা চালু আছে</span>
                      </>
                    ) : (
                      <>
                        <LockOpen className="w-3.5 h-3.5" />
                        <span>পাসওয়ার্ড সুরক্ষা বন্ধ আছে</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Set or Change Password Fields */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {settings.adminPasswordHash
                        ? 'নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে লিখুন)'
                        : 'অ্যাডমিন পাসওয়ার্ড সেট করুন *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newAdminPassword}
                        onChange={(e) => {
                          setNewAdminPassword(e.target.value);
                          setSecurityError('');
                        }}
                        placeholder={
                          settings.adminPasswordHash
                            ? 'পাসওয়ার্ড বদলাতে চাইলে নতুন পাসওয়ার্ড লিখুন'
                            : 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড লিখুন'
                        }
                        className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={showNewPassword ? 'লুকান' : 'দেখুন'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      পাসওয়ার্ড নিশ্চিত করুন
                    </label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={confirmAdminPassword}
                      onChange={(e) => {
                        setConfirmAdminPassword(e.target.value);
                        setSecurityError('');
                      }}
                      placeholder="একই পাসওয়ার্ড আবার লিখুন"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                {securityError && (
                  <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                    {securityError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingSecurity}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{savingSecurity ? 'সংরক্ষণ হচ্ছে...' : 'পাসওয়ার্ড সেটিংস সেভ করুন'}</span>
                  </button>

                  {settings.adminPasswordEnabled && settings.adminPasswordHash && (
                    <button
                      type="button"
                      onClick={onLockAdmin}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>এখনই লক করে পরীক্ষা করুন</span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
