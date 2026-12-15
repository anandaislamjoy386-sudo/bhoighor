import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Link as LinkIcon,
  Save,
  Upload,
  Trash2,
  BookOpen,
  Package,
  ExternalLink,
  Truck,
  Tag,
} from 'lucide-react';
import { Author, Book, Category, CoverTheme, ProductType, Publisher } from '../types';
import { BookCover } from './BookCover';
import { compressImageToBase64, formatFileSize } from '../utils/imageCompress';

interface AdminBookFormViewProps {
  editingBook: Book | null;
  categories: Category[];
  authors: Author[];
  publishers: Publisher[];
  onCancel: () => void;
  onSave: (book: Book) => Promise<void>;
}

const COVER_THEMES: { value: CoverTheme; label: string; swatch: string }[] = [
  { value: 'teal', label: 'টিল সবুজ', swatch: 'bg-[#0F3D3E]' },
  { value: 'emerald', label: 'ইসলামিক এমেরাল্ড', swatch: 'bg-[#064E3B]' },
  { value: 'indigo', label: 'ডিপ ইন্ডিগো', swatch: 'bg-[#1E3A8A]' },
  { value: 'crimson', label: 'সাহিত্য লাল', swatch: 'bg-[#7F1D1D]' },
  { value: 'amber', label: 'সোনালী অ্যাম্বার', swatch: 'bg-[#78350F]' },
  { value: 'slate', label: 'থ্রিলার স্লেট', swatch: 'bg-[#18181B]' },
];

const PRODUCT_TYPES: {
  value: ProductType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'ebook',
    label: 'ইবুক / ডিজিটাল বই',
    desc: 'বিকাশে অর্ডারের পর গুগল ড্রাইভে ডাউনলোড',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    value: 'physical',
    label: 'ফিজিক্যাল পণ্য / প্রিন্ট বই',
    desc: 'গ্যাজেট, জামা-কাপড়, বই — নিজেই ডেলিভারি ও বিক্রি',
    icon: <Package className="w-4 h-4" />,
  },
  {
    value: 'affiliate',
    label: 'অ্যাফিলিয়েট পণ্য (যেমন: দারাজ)',
    desc: 'কাস্টমার বাটনে ক্লিক করলেই অ্যাফিলিয়েট লিংকে যাবে',
    icon: <ExternalLink className="w-4 h-4" />,
  },
];

const EMPTY_BOOK: Book = {
  id: '',
  title: '',
  author: '',
  authorId: '',
  publisher: '',
  publisherId: '',
  category: 'উপন্যাস',
  productType: 'ebook',
  sku: '',
  affiliateUrl: '',
  affiliateLabel: '',
  deliveryCharge: 0,
  coverUrl: '',
  coverTheme: 'teal',
  regularPrice: 200,
  salePrice: 120,
  rating: 4.8,
  reviewCount: 0,
  pages: 180,
  format: 'PDF + EPUB',
  fileSize: '10 MB',
  language: 'বাংলা',
  description: '',
  samplePreview: '',
  driveLink: '',
  isBestseller: false,
  isFeatured: false,
  isNewRelease: true,
  isFree: false,
  salesCount: 0,
  createdAt: '',
};

export const AdminBookFormView: React.FC<AdminBookFormViewProps> = ({
  editingBook,
  categories,
  authors,
  publishers,
  onCancel,
  onSave,
}) => {
  const [form, setForm] = useState<Book>(EMPTY_BOOK);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [uploadInfo, setUploadInfo] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUploadInfo('');
    setUploadError('');
    setFormError('');
    if (editingBook) {
      setForm({
        ...EMPTY_BOOK,
        ...editingBook,
        productType:
          editingBook.productType ||
          (editingBook.affiliateUrl?.trim() ? 'affiliate' : 'ebook'),
      });
    } else {
      setForm({
        ...EMPTY_BOOK,
        id: `prod-${Date.now()}`,
        category: categories[0]?.name || 'উপন্যাস',
        createdAt: new Date().toISOString(),
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [editingBook, categories]);

  const activeType: ProductType = form.productType || 'ebook';
  const hasAffiliateLink = Boolean(form.affiliateUrl && form.affiliateUrl.trim());
  const isEbookMode = activeType === 'ebook' && !hasAffiliateLink;
  const isPhysicalMode = activeType === 'physical' && !hasAffiliateLink;

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCompressing(true);
    setUploadError('');
    setUploadInfo('');
    try {
      const result = await compressImageToBase64(file, {
        maxWidth: 540,
        maxHeight: 720,
        maxChars: 145000,
      });
      setForm((prev) => ({ ...prev, coverUrl: result.dataUrl }));
      const savedPct =
        result.originalBytes > result.compressedBytes
          ? Math.round(((result.originalBytes - result.compressedBytes) / result.originalBytes) * 100)
          : 0;
      setUploadInfo(
        `কম্প্রেস সম্পন্ন: ${formatFileSize(result.originalBytes)} → ${formatFileSize(
          result.compressedBytes
        )}${savedPct > 0 ? ` (${savedPct}% কমেছে)` : ''}`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'ইমেজ আপলোড করতে সমস্যা হয়েছে।');
    } finally {
      setCompressing(false);
    }
  };

  const handleProductTypeChange = (nextType: ProductType) => {
    setFormError('');
    setForm((prev) => {
      const next: Book = { ...prev, productType: nextType };
      if (nextType === 'physical') {
        if (!prev.format || prev.format === 'PDF + EPUB') next.format = 'অরিজিনাল পণ্য';
        if (!prev.fileSize || prev.fileSize === '10 MB') next.fileSize = 'স্ট্যান্ডার্ড';
        if (!prev.deliveryCharge) next.deliveryCharge = 80;
        next.isFree = false;
      } else if (nextType === 'ebook') {
        if (!prev.format || prev.format === 'অরিজিনাল পণ্য') next.format = 'PDF + EPUB';
        if (!prev.fileSize || prev.fileSize === 'স্ট্যান্ডার্ড') next.fileSize = '10 MB';
        next.deliveryCharge = 0;
      } else if (nextType === 'affiliate') {
        if (!prev.affiliateLabel) next.affiliateLabel = 'দারাজ থেকে কিনুন';
        next.deliveryCharge = 0;
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('বই বা পণ্যের নাম লিখুন।');
      return;
    }

    const effectiveAuthor = form.author.trim() || form.publisher.trim() || 'বইঘর কালেকশন';

    if (activeType === 'affiliate' && !form.affiliateUrl?.trim()) {
      setFormError('অ্যাফিলিয়েট পণ্যের জন্য দারাজ বা অন্য ওয়েবসাইটের লিংক দিন (অথবা ইবুক/ফিজিক্যাল পণ্য বেছে নিন)।');
      return;
    }

    if (activeType === 'ebook' && !hasAffiliateLink && !form.driveLink.trim()) {
      setFormError('ইবুকের জন্য গুগল ড্রাইভ ডাউনলোড লিংক দিন।');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        author: effectiveAuthor,
        publisher: form.publisher.trim(),
        productType: hasAffiliateLink ? 'affiliate' : activeType,
        sku: (form.sku || '').trim(),
        affiliateUrl: (form.affiliateUrl || '').trim(),
        affiliateLabel: (form.affiliateLabel || '').trim(),
        deliveryCharge:
          activeType === 'physical' && !hasAffiliateLink
            ? Math.max(0, Number(form.deliveryCharge) || 0)
            : 0,
        salePrice: form.isFree ? 0 : Math.max(0, Number(form.salePrice) || 0),
        regularPrice: Math.max(0, Number(form.regularPrice) || 0),
        pages: Math.max(0, Number(form.pages) || 0),
        rating: Math.min(5, Math.max(1, Number(form.rating) || 4.8)),
      });
      onCancel();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 mb-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>বই ও পণ্যের তালিকায় ফিরে যান</span>
          </button>
          <h1 className="text-2xl font-bold text-slate-900">
            {editingBook ? 'বই / পণ্য সম্পাদনা করুন' : 'নতুন বই বা পণ্য যোগ করুন'}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-6"
      >
        {/* Product Mode Selector */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-slate-700">
            পণ্যের ধরন বেছে নিন *
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PRODUCT_TYPES.map((pt) => {
              const selected = activeType === pt.value;
              return (
                <button
                  key={pt.value}
                  type="button"
                  onClick={() => handleProductTypeChange(pt.value)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? pt.value === 'affiliate'
                        ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500'
                        : pt.value === 'physical'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                        : 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span
                      className={
                        selected
                          ? pt.value === 'affiliate'
                            ? 'text-orange-600'
                            : pt.value === 'physical'
                            ? 'text-indigo-600'
                            : 'text-sky-600'
                          : 'text-slate-500'
                      }
                    >
                      {pt.icon}
                    </span>
                    <span>{pt.label}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{pt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Live Cover Preview & Upload */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col items-center">
              <p className="text-xs font-semibold text-slate-600 mb-3">লাইভ ছবি / কভার প্রিভিউ</p>
              <div className="w-44">
                <BookCover
                  book={{
                    title: form.title || 'পণ্যের নাম',
                    author: form.author || form.publisher || 'লেখক / ব্র্যান্ড',
                    publisher: form.publisher || 'প্রকাশনী / কোম্পানি',
                    coverUrl: form.coverUrl,
                    coverTheme: form.coverTheme,
                    category: form.category,
                  }}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverFileChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{compressing ? 'সাইজ কমানো হচ্ছে...' : 'ছবি / কভার আপলোড করুন'}</span>
                </button>
                {form.coverUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, coverUrl: '' }));
                      setUploadInfo('');
                      setUploadError('');
                    }}
                    title="ছবি মুছুন"
                    aria-label="ছবি মুছুন"
                    className="p-2.5 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {uploadInfo && (
                <p className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1.5 tabular-nums">
                  {uploadInfo}
                </p>
              )}
              {uploadError && (
                <p className="text-[11px] font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
                  {uploadError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  অথবা ছবির লিংক (URL)
                </label>
                <input
                  type="text"
                  value={form.coverUrl.startsWith('data:') ? '' : form.coverUrl}
                  onChange={(e) => {
                    setUploadInfo('');
                    setUploadError('');
                    setForm({ ...form, coverUrl: e.target.value });
                  }}
                  placeholder={
                    form.coverUrl.startsWith('data:')
                      ? 'আপলোডকৃত ছবি (Base64) সংযুক্ত আছে'
                      : 'https://example.com/product-image.jpg'
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  যেকোনো বড় ছবি (৫–২০ MB) আপলোড করলে অটোমেটিক কম সাইজের Base64-এ সেভ হবে।
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ডিফল্ট কভার থিম রঙ (ছবি না দিলে)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {COVER_THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setForm({ ...form, coverTheme: t.value })}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer ${
                      form.coverTheme === t.value
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full shrink-0 ${t.swatch}`} />
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeType === 'ebook' ? 'বইয়ের নাম *' : 'পণ্য / বইয়ের নাম *'}
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={
                    activeType === 'ebook'
                      ? 'যেমন: পদ্মার তীরে গোধূলি'
                      : 'যেমন: স্মার্ট ওয়াচ T800 Ultra বা প্রিমিয়াম পাঞ্জাবি'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              {/* Author Profile Selector + Custom Name */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  {activeType === 'ebook'
                    ? 'লেখক প্রোফাইল সিলেক্ট করুন *'
                    : 'লেখক / মডেল / বিক্রেতা (ঐচ্ছিক)'}
                </label>
                {authors.length > 0 && (
                  <select
                    value={form.authorId || ''}
                    onChange={(e) => {
                      const picked = authors.find((a) => a.id === e.target.value);
                      if (picked) {
                        setForm({ ...form, authorId: picked.id, author: picked.name });
                      } else {
                        setForm({ ...form, authorId: '' });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="">-- অ্যাডমিন লেখক আইডি থেকে বাছাই করুন --</option>
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.id})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  required={activeType === 'ebook'}
                  value={form.author}
                  onChange={(e) => {
                    const val = e.target.value;
                    const exact = authors.find(
                      (a) => a.name.toLowerCase() === val.trim().toLowerCase()
                    );
                    setForm({ ...form, author: val, authorId: exact ? exact.id : '' });
                  }}
                  placeholder={
                    activeType === 'ebook'
                      ? 'লেখকের নাম লিখুন'
                      : 'যেমন: Xiaomi / অরিজিনাল কটন / লেখকের নাম'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              {/* Publisher / Company Profile Selector + Custom Name */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  প্রকাশনী / কোম্পানি বা ব্র্যান্ড সিলেক্ট করুন
                </label>
                {publishers.length > 0 && (
                  <select
                    value={form.publisherId || ''}
                    onChange={(e) => {
                      const picked = publishers.find((p) => p.id === e.target.value);
                      if (picked) {
                        setForm({ ...form, publisherId: picked.id, publisher: picked.name });
                      } else {
                        setForm({ ...form, publisherId: '' });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="">-- প্রকাশনী / কোম্পানি আইডি থেকে বাছাই করুন --</option>
                    {publishers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.type === 'company' ? 'কোম্পানি' : 'প্রকাশনী'} · {p.id})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={form.publisher}
                  onChange={(e) => {
                    const val = e.target.value;
                    const exact = publishers.find(
                      (p) => p.name.toLowerCase() === val.trim().toLowerCase()
                    );
                    setForm({ ...form, publisher: val, publisherId: exact ? exact.id : '' });
                  }}
                  placeholder="যেমন: প্রথমা প্রকাশন / দারাজ / অ্যাপল"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্যাটাগরি (বিষয় / পণ্যের ধরন) *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeType === 'ebook' ? 'ফরম্যাট ও সাইজ' : 'ধরণ / সাইজ ও ওজন'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                    placeholder={activeType === 'ebook' ? 'PDF + EPUB' : 'M/L/XL বা কালো'}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  <input
                    type="text"
                    value={form.fileSize}
                    onChange={(e) => setForm({ ...form, fileSize: e.target.value })}
                    placeholder={activeType === 'ebook' ? '12 MB' : '২৫০ গ্রাম'}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>
              </div>
            </div>

            {/* Optional Affiliate Link Box (e.g. Daraz) */}
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                activeType === 'affiliate' || hasAffiliateLink
                  ? 'bg-orange-50/80 border-orange-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-orange-950">
                  <ExternalLink className="w-3.5 h-3.5 text-orange-600" />
                  <span>
                    অ্যাফিলিয়েট লিংক — যেমন: দারাজ (Daraz){' '}
                    {activeType === 'affiliate' ? '*' : '(ঐচ্ছিক)'}
                  </span>
                </label>
                {hasAffiliateLink && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, affiliateUrl: '', affiliateLabel: '' })}
                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    লিংক সরান
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="url"
                  value={form.affiliateUrl || ''}
                  onChange={(e) => setForm({ ...form, affiliateUrl: e.target.value })}
                  placeholder="https://www.daraz.com.bd/products/..."
                  className="sm:col-span-2 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <input
                  type="text"
                  value={form.affiliateLabel || ''}
                  onChange={(e) => setForm({ ...form, affiliateLabel: e.target.value })}
                  placeholder="বাটন: দারাজ থেকে কিনুন"
                  className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <p className="text-[11px] text-slate-600">
                ফাঁকা রাখলে আপনি নিজেই সরাসরি এই পণ্য বিক্রি করবেন। দারাজ বা অন্য কোনো অ্যাফিলিয়েট লিংক বসালে কাস্টমার ক্লিক করে সরাসরি সেই ওয়েবসাইটে চলে যাবে।
              </p>
            </div>

            {/* Google Drive Download Link (Required for direct eBooks, optional for others) */}
            {!hasAffiliateLink && (
              <div
                className={`p-4 rounded-xl border space-y-1.5 ${
                  isEbookMode
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>
                    গুগল ড্রাইভ ডাউনলোড লিংক {isEbookMode ? '*' : '(ঐচ্ছিক — ডিজিটাল ফাইল থাকলে)'}
                  </span>
                </label>
                <input
                  type="url"
                  required={isEbookMode}
                  value={form.driveLink}
                  onChange={(e) => setForm({ ...form, driveLink: e.target.value })}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-emerald-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <p className="text-[11px] text-emerald-800">
                  {isEbookMode
                    ? 'বিকাশ ট্রানজেকশন আইডি সাবমিট করার সাথে সাথেই কাস্টমার এই লিংকে গিয়ে ডাউনলোড করতে পারবে।'
                    : 'ফিজিক্যাল পণ্যের ক্ষেত্রে এটি ফাঁকা রাখুন। ম্যানুয়াল বা বোনাস PDF দিতে চাইলে লিংক বসাতে পারেন।'}
                </p>
              </div>
            )}

            {/* Physical Product SKU & Delivery Charge */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  <span>প্রোডাক্ট কোড / SKU (ঐচ্ছিক)</span>
                </label>
                <input
                  type="text"
                  value={form.sku || ''}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="যেমন: BG-GADGET-101"
                  className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              {isPhysicalMode && (
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
                    <Truck className="w-3.5 h-3.5 text-indigo-500" />
                    <span>ডেলিভারি চার্জ (৳) — ০ দিলে ফ্রি ডেলিভারি</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.deliveryCharge ?? 0}
                    onChange={(e) =>
                      setForm({ ...form, deliveryCharge: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              )}
            </div>

            {/* Pricing & Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  রেগুলার দাম (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.regularPrice}
                  onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বিক্রয় মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={form.isFree}
                  value={form.isFree ? 0 : form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {activeType === 'ebook' ? 'পৃষ্ঠা সংখ্যা' : 'স্টক / ইউনিট'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.pages}
                  onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  রেটিং (১-৫)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isBestseller}
                  onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                বেস্টসেলার
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                নির্বাচিত (Featured)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isNewRelease}
                  onChange={(e) => setForm({ ...form, isNewRelease: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                নতুন পণ্য / প্রকাশ
              </label>
              {activeType === 'ebook' && !hasAffiliateLink && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFree}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        isFree: e.target.checked,
                        salePrice: e.target.checked ? 0 : form.salePrice || 100,
                      })
                    }
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  ফ্রি ইবুক
                </label>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeType === 'ebook' ? 'বইয়ের বিবরণ' : 'পণ্যের বিস্তারিত বিবরণ'}
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="পণ্য বা বইটির বৈশিষ্ট্য, মান ও বিস্তারিত লিখুন..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            {activeType === 'ebook' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  একটু পড়ে দেখুন (নমুনা অধ্যায় — ঐচ্ছিক)
                </label>
                <textarea
                  rows={4}
                  value={form.samplePreview}
                  onChange={(e) => setForm({ ...form, samplePreview: e.target.value })}
                  placeholder="পাঠকেরা কেনার আগে যে কয়েক প্যারা পড়ে দেখতে পারবে..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            )}

            {formError && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                {formError}
              </p>
            )}
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ ও পাবলিশ করুন'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
