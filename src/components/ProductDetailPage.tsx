import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ShoppingBag,
  PenTool,
  Check,
  Truck,
  ShieldCheck,
  Share2,
  MapPin,
  Bell,
  ChevronLeft,
  ChevronRight,
  Star,
  Ruler,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import {
  getStoredProducts,
  getProductImages,
  getColorPreviewOverlay,
  CLOTHICO_COLORS,
  BRAND_INFO,
  type Product,
  type ColorOption,
} from '../data/products';
import {
  getSizeStock,
  getWishlistIds,
  toggleWishlistId,
  addRestockAlert,
  checkPincodeServiceability,
  type PincodeResult,
} from '../utils/storeExtras';
import { getHsnCode, getApparelGstRate } from '../utils/gst';
import { apiFetch } from '../utils/api';
import { ExpandableProfileCard } from './ExpandableProfileCard';
import { ImageMagnifier } from './ImageMagnifier';
import { SaveToggle } from './SaveToggle';

interface ProductReviewItem {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedBuyer?: boolean;
  createdAt: number;
}

const DROP_SHOULDER_SIZE_CHART = {
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  rows: [
    { label: 'Chest', values: ['42', '44', '46', '48', '50'] },
    { label: 'Length', values: ['27.5', '28', '28.5', '29', '29.5'] },
    { label: 'Shoulder', values: ['20', '21', '22', '23', '24'] },
    { label: 'Sleeve Length', values: ['8.5', '9', '9.5', '10', '10.5'] },
  ],
};

const SIZE_CHART_ROWS = [
  { size: 'S', chest: '38"', length: '26.5"', shoulder: '18.5"' },
  { size: 'M', chest: '40"', length: '27.5"', shoulder: '19.5"' },
  { size: 'L', chest: '42"', length: '28.5"', shoulder: '20.5"' },
  { size: 'XL', chest: '44"', length: '29.5"', shoulder: '21.5"' },
  { size: 'XXL', chest: '46"', length: '30.5"', shoulder: '22.5"' },
];

interface ProductDetailPageProps {
  productId: string;
  onBack: () => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
  onOpenProduct?: (productId: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onBack,
  onAddToCart,
  onCustomizeProduct,
  onOpenProduct,
}) => {
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  useEffect(() => {
    const sync = () => setProducts(getStoredProducts());
    window.addEventListener('clothico-products-updated', sync);
    return () => window.removeEventListener('clothico-products-updated', sync);
  }, []);
  const product = products.find((p) => p.id === productId);
  const galleryImages = getProductImages(product);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  // Reviews state (synced with /api/reviews)
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revFeedback, setRevFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setActiveImageIdx(0);
    setRevFeedback(null);
    const defaultTitle = 'CLOTHICO — Wear The Change | Custom Streetwear Jammu';
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const prevCanonical = canonicalEl?.getAttribute('href') ?? 'https://clothico.store/';
    const metaDescEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = metaDescEl?.getAttribute('content') ?? '';
    const schemaId = 'clothico-product-jsonld';

    if (product?.name) {
      const productUrl = `https://clothico.store/product/${product.id}`;
      document.title = `${product.name} — CLOTHICO`;
      if (canonicalEl) canonicalEl.setAttribute('href', productUrl);
      if (metaDescEl) {
        metaDescEl.setAttribute(
          'content',
          `${product.name} (${product.gsm} ${product.fabric}) — ${product.description}`.slice(0, 160)
        );
      }

      const imgs = getProductImages(product).map((u) =>
        u.startsWith('http') ? u : `https://clothico.store${u}`
      );
      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Product',
            name: product.name,
            description: product.description,
            sku: product.id,
            image: imgs,
            brand: { '@type': 'Brand', name: 'CLOTHICO' },
            category: product.category,
            offers: {
              '@type': 'Offer',
              url: productUrl,
              priceCurrency: 'INR',
              price: product.price,
              availability: product.outOfStock
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/InStock',
              itemCondition: 'https://schema.org/NewCondition',
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                  '@type': 'MonetaryAmount',
                  value: product.price >= 1999 ? 0 : 79,
                  currency: 'INR',
                },
                shippingDestination: {
                  '@type': 'DefinedRegion',
                  addressCountry: 'IN',
                },
                deliveryTime: {
                  '@type': 'ShippingDeliveryTime',
                  handlingTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 1,
                    maxValue: 2,
                    unitCode: 'DAY',
                  },
                  transitTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 2,
                    maxValue: 7,
                    unitCode: 'DAY',
                  },
                },
              },
              hasMerchantReturnPolicy: {
                '@type': 'MerchantReturnPolicy',
                applicableCountry: 'IN',
                returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                merchantReturnDays: 7,
                returnMethod: 'https://schema.org/ReturnByMail',
                returnFees: 'https://schema.org/FreeReturn',
              },
            },
            ...(reviews.length > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: (
                      reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
                      reviews.length
                    ).toFixed(1),
                    reviewCount: reviews.length,
                  },
                }
              : {}),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://clothico.store/' },
              { '@type': 'ListItem', position: 2, name: 'Drops', item: 'https://clothico.store/drops' },
              { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
            ],
          },
        ],
      };

      let script = document.getElementById(schemaId) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = schemaId;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    }

    return () => {
      document.title = defaultTitle;
      if (canonicalEl) canonicalEl.setAttribute('href', prevCanonical);
      if (metaDescEl) metaDescEl.setAttribute('content', prevDesc);
      document.getElementById(schemaId)?.remove();
    };
  }, [productId, product, reviews]);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    apiFetch(`/reviews?productId=${encodeURIComponent(productId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reviews?: ProductReviewItem[] } | null) => {
        if (active && Array.isArray(data?.reviews)) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productId]);

  const availableColors = product
    ? product.colors
        .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
        .filter((c): c is ColorOption => Boolean(c))
    : [];

  const [selectedColor, setSelectedColor] = useState<ColorOption>(
    availableColors[0] ?? CLOTHICO_COLORS[0]
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    product?.sizes.includes('L') ? 'L' : product?.sizes[0] ?? 'L'
  );
  const [added, setAdded] = useState(false);
  const [isSaved, setIsSaved] = useState(() =>
    product ? getWishlistIds().includes(product.id) : false
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [notifyContact, setNotifyContact] = useState('');
  const [notifySaved, setNotifySaved] = useState(false);

  useEffect(() => {
    if (!product) return;
    const cols = product.colors
      .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
      .filter((c): c is ColorOption => Boolean(c));
    const defaultCol = cols[0] ?? CLOTHICO_COLORS[0];
    setSelectedColor(defaultCol);
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
    setIsSaved(getWishlistIds().includes(product.id));
    const mappedUrl = product.colorImages?.[defaultCol.id];
    const mappedIdx = mappedUrl ? getProductImages(product).indexOf(mappedUrl) : -1;
    setActiveImageIdx(mappedIdx >= 0 ? mappedIdx : 0);
  }, [productId]);

  if (!product) {
    return (
      <section className="py-24 max-w-4xl mx-auto px-6 text-center">
        <p className="text-[#AAA398] text-sm">Product not found.</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 rounded-lg bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
        >
          Back to drops
        </button>
      </section>
    );
  }

  const selectedSizeStock = getSizeStock(product.id, selectedSize);

  const handleAdd = () => {
    if (selectedSizeStock <= 0) return;
    onAddToCart(product, selectedSize, selectedColor);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  const handleCopyShare = () => {
    const url = `${window.location.origin}/product/${product.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleNotifyMe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyContact.trim()) return;
    addRestockAlert({
      productId: product.id,
      productName: product.name,
      size: selectedSize,
      contact: notifyContact.trim(),
    });
    setNotifySaved(true);
    setNotifyContact('');
  };

  return (
    <motion.section
      key={product.id}
      initial={{ opacity: 0, scale: 0.84, borderRadius: 28 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0 }}
      transition={{ duration: 0.48, ease: [0.34, 1.26, 0.64, 1] }}
      className="py-12 sm:py-16 bg-[#161513] text-[#EFE9DE] origin-center will-change-transform"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back button + Breadcrumb bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#1C1A18] hover:bg-[#262421] border border-[#2A2522] text-xs font-medium text-[#EFE9DE] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#FF4D1A]" />
            <span>Back to all drops</span>
          </button>
          <nav aria-label="Breadcrumb" className="text-[11px] sm:text-xs font-medium text-[#9A948E] flex items-center flex-wrap gap-2">
            <button type="button" onClick={onBack} className="hover:text-[#F5F2ED] transition cursor-pointer">
              Drops
            </button>
            <span>/</span>
            <span className="capitalize">{product.category.replace('-', ' ')}</span>
            <span>/</span>
            <span className="text-[#F5F2ED] uppercase tracking-wide">{product.name}</span>
          </nav>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[20px] bg-[#1C1A18] border border-[#EFE9DE]/10 overflow-hidden grid grid-cols-1 md:grid-cols-12"
        >
          {/* Left Stage */}
          <div className="md:col-span-6 bg-[#12110F] p-8 flex flex-col items-center justify-center relative border-b md:border-b-0 md:border-r border-[#EFE9DE]/8 min-h-[420px]">
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398]">
                {product.gsm}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#AAA398]">
                {availableColors.length > 1
                  ? `${availableColors.length} colors available`
                  : selectedColor.name}
              </span>
            </div>

            <div className="w-full flex flex-col items-center gap-4">
              <div className="relative w-full h-[380px] flex items-center justify-center rounded-xl overflow-hidden">
                {(() => {
                  const currentSrc = galleryImages[activeImageIdx] || product.image || '/images/hoodie-essential.jpg';
                  const isExactMatch = product.colorImages?.[selectedColor.id] === currentSrc;
                  const isDefaultColor = selectedColor.id === availableColors[0]?.id;
                  const selectedColorHasPhoto = Boolean(product.colorImages?.[selectedColor.id]);
                  const tintOverlay = selectedColorHasPhoto
                    ? null
                    : getColorPreviewOverlay(selectedColor, isDefaultColor, isExactMatch);
                  return (
                    <>
                      <ImageMagnifier
                        src={currentSrc}
                        alt={product.name}
                      />
                      {tintOverlay && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 transition-all duration-300"
                          style={tintOverlay}
                        />
                      )}
                      {tintOverlay && (
                        <span className="pointer-events-none absolute top-2 right-2 px-2.5 py-1 rounded-full bg-[#12110F]/80 border border-[#EFE9DE]/15 text-[10px] font-medium text-[#D9A441]">
                          Color preview · {selectedColor.name}
                        </span>
                      )}
                    </>
                  );
                })()}
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() =>
                        setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                      }
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1C1A18]/85 hover:bg-[#262421] border border-[#EFE9DE]/15 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() =>
                        setActiveImageIdx((i) => (i + 1) % galleryImages.length)
                      }
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#1C1A18]/85 hover:bg-[#262421] border border-[#EFE9DE]/15 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
              {galleryImages.length > 1 && (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl.slice(0, 24)}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-14 h-14 rounded-lg overflow-hidden border transition-colors cursor-pointer bg-[#1C1A18] ${
                        idx === activeImageIdx
                          ? 'border-[#FF4D1C] ring-1 ring-[#FF4D1C]'
                          : 'border-[#EFE9DE]/15 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Info */}
          <div className="md:col-span-6 p-6 sm:p-8 bg-[#171412] flex flex-col justify-between gap-6 border-t md:border-t-0 md:border-l border-[#2A2522]">
            <div>
              {/* Edition Pill Badge */}
              {product.subtitle && (
                <div className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#5A2D1E] bg-[#241611] mb-5">
                  <span className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#E09B7A]">
                    {product.subtitle}
                  </span>
                </div>
              )}

              {/* Product Title & Price Row */}
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#2B2623]">
                <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-[34px] font-extrabold uppercase tracking-tight leading-[1.08] text-[#F5F2ED]">
                  {product.name}
                </h1>
                <div className="text-2xl sm:text-[26px] font-bold text-[#FF4D1A] whitespace-nowrap pt-0.5 tabular-nums shrink-0">
                  {product.price > 0 ? `₹${product.price.toLocaleString('en-IN')}` : 'Price TBA'}
                </div>
              </div>

              {/* Distinct Description Block */}
              <div className="my-6 pl-4 border-l-2 border-[#FF4D1A]">
                <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#A8A29B]">
                  {product.description}
                </p>
              </div>

              {/* Color Selector */}
              {availableColors.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9A948E]">
                      Available Colors
                    </span>
                    <span className="text-xs font-medium text-[#EAE6E1]">
                      {selectedColor.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {availableColors.map((col) => {
                      const isSelected = selectedColor.id === col.id;
                      const isDisabled = Boolean(product.outOfStock);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => {
                            setSelectedColor(col);
                            const mappedUrl = product.colorImages?.[col.id];
                            if (mappedUrl) {
                              const idx = galleryImages.indexOf(mappedUrl);
                              if (idx >= 0) setActiveImageIdx(idx);
                            }
                          }}
                          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-medium transition ${
                            isDisabled
                              ? 'opacity-45 cursor-not-allowed border-[#322C28] bg-[#1B1816] text-[#8A847A]'
                              : isSelected
                                ? 'border-[#FF4D1A] bg-[#1F1A17] text-[#F5F2ED] cursor-pointer'
                                : 'border-[#322C28] bg-[#1B1816] text-[#B8B2AB] hover:border-[#4A423C] cursor-pointer'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-[#4A423C] inline-block shrink-0"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span>{col.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-[#F5F2ED] ml-0.5" strokeWidth={2} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9A948E]">
                    Size
                  </span>
                  {selectedSizeStock <= 0 ? (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-rose-950/60 text-rose-400">
                      Out of stock
                    </span>
                  ) : selectedSizeStock <= 3 ? (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#2B1710] text-[#FF4D1A]">
                      Only {selectedSizeStock} left
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#13291E] text-[#34D399]">
                      In stock ({selectedSizeStock})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.sizes.map((sz) => {
                    const qty = getSizeStock(product.id, sz);
                    const isActive = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz);
                          setNotifySaved(false);
                        }}
                        className={`min-w-[48px] h-11 px-3 rounded-lg border text-sm transition cursor-pointer ${
                          isActive
                            ? 'border-[#F5F2ED] bg-[#F5F2ED] font-bold text-[#171412]'
                            : qty <= 0
                              ? 'border-[#322C28] bg-[#1B1816]/60 text-[#8A847A] line-through'
                              : 'border-[#322C28] bg-[#1B1816] font-medium text-[#C8C2BA] hover:border-[#4A423C]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {selectedSizeStock <= 0 && (
                  <form onSubmit={handleNotifyMe} className="mt-3 p-3 rounded-lg bg-[#12110F] border border-[#2B2623] space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-[#EFE9DE]">
                      <Bell className="w-3.5 h-3.5 text-[#FF4D1A]" />
                      <span>Notify me when size {selectedSize} restocks</span>
                    </div>
                    {notifySaved ? (
                      <p className="text-xs text-[#34D399]">Alert saved! We’ll ping you on restock.</p>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={notifyContact}
                          onChange={(e) => setNotifyContact(e.target.value)}
                          placeholder="WhatsApp no. or email"
                          required
                          className="flex-1 h-9 px-3 rounded-md bg-[#1C1816] border border-[#322C28] text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1A]"
                        />
                        <button
                          type="submit"
                          className="h-9 px-3.5 rounded-md bg-[#FF4D1A] text-[#F5F2ED] text-xs font-semibold cursor-pointer"
                        >
                          Notify
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </div>

              {/* Divider */}
              <div className="border-t border-[#2B2623] my-6" />

              {/* Delivery Pincode Checker */}
              <div className="mb-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPincodeResult(checkPincodeServiceability(pincode));
                  }}
                  className="flex gap-2.5"
                >
                  <div className="flex-1 flex items-center gap-2.5 px-3.5 h-11 rounded-lg border border-[#322C28] bg-[#1B1816] focus-within:border-[#FF4D1A] transition">
                    <MapPin className="w-4 h-4 text-[#8C857F] shrink-0" strokeWidth={1.8} />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Check delivery pincode (e.g. 180001)"
                      className="w-full bg-transparent text-sm text-[#EAE6E1] placeholder-[#7A746E] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 h-11 rounded-lg border border-[#38322D] bg-[#24201D] text-sm font-medium text-[#EAE6E1] hover:bg-[#2F2A26] transition cursor-pointer"
                  >
                    Check
                  </button>
                </form>
                {pincodeResult && (
                  <p className={`mt-2 text-xs ${pincodeResult.valid ? 'text-[#34D399]' : 'text-rose-400'}`}>
                    {pincodeResult.message}
                  </p>
                )}
              </div>

              {/* Shipping & Care Info Box */}
              <div className="rounded-xl border border-[#2B2623] bg-[#1C1816] p-4 space-y-2.5">
                <div className="flex items-start gap-3 text-[13px] text-[#B8B2AB]">
                  <Truck className="w-4 h-4 text-[#8C857F] mt-0.5 shrink-0" strokeWidth={1.7} />
                  <span>Ready blanks dispatch in 24–48 hrs. Custom prints take 3–5 days.</span>
                </div>
                <div className="flex items-start gap-3 text-[13px] text-[#B8B2AB]">
                  <ShieldCheck className="w-4 h-4 text-[#8C857F] mt-0.5 shrink-0" strokeWidth={1.7} />
                  <span>Cold machine wash inside-out, dry in shade.</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={handleAdd}
                disabled={Boolean(product.outOfStock) || selectedSizeStock <= 0}
                className={`flex-1 h-12 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  Boolean(product.outOfStock) || selectedSizeStock <= 0
                    ? 'bg-[#262421] text-[#8A847A] cursor-not-allowed'
                    : added
                    ? 'bg-[#34D399] text-[#12110F] cursor-pointer'
                    : 'bg-[#FF4D1A] hover:bg-[#E64215] text-[#F5F2ED] cursor-pointer'
                }`}
              >
                {Boolean(product.outOfStock) || selectedSizeStock <= 0 ? (
                  <span>Out of stock</span>
                ) : added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" strokeWidth={2} />
                    <span>Add to bag</span>
                  </>
                )}
              </button>

              <SaveToggle
                size="md"
                idleText="Save"
                savedText="Saved"
                saved={isSaved}
                loadingDuration={550}
                successDuration={900}
                onToggle={() => {
                  const next = toggleWishlistId(product.id);
                  setIsSaved(next.includes(product.id));
                }}
              />

              <button
                type="button"
                onClick={handleCopyShare}
                aria-label="Copy product link"
                title="Copy product link"
                className="w-12 h-12 rounded-lg border border-[#322C28] bg-[#1B1816] hover:border-[#4A423C] text-[#EAE6E1] flex items-center justify-center transition cursor-pointer shrink-0"
              >
                {copiedLink ? <Check className="w-4 h-4 text-[#34D399]" /> : <Share2 className="w-4 h-4" strokeWidth={1.8} />}
              </button>

              <button
                onClick={() => onCustomizeProduct(product, selectedColor)}
                className="h-12 px-4 rounded-lg border border-[#322C28] bg-[#1B1816] hover:border-[#4A423C] text-sm font-medium text-[#EAE6E1] flex items-center gap-2 transition cursor-pointer shrink-0"
              >
                <PenTool className="w-4 h-4 text-[#C8C2BA]" strokeWidth={1.8} />
                <span className="hidden sm:inline">Customise</span>
              </button>
            </div>

            {/* WhatsApp inquiry + inline size guide toggle */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(
                  `Hi CLOTHICO! I want to order/ask about:\n${product.name}\nSize: ${selectedSize}\nColor: ${selectedColor.name}\nLink: ${window.location.origin}/product/${product.id}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#4CC38A]/12 border border-[#4CC38A]/30 text-[#4CC38A] hover:bg-[#4CC38A]/20 text-xs font-medium transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Ask / Order on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setShowSizeGuide((v) => !v)}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs text-[#EFE9DE] transition-colors cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5 text-[#FF4D1C]" />
                <span>{showSizeGuide ? 'Hide Size Chart' : 'Size Chart (inches)'}</span>
              </button>
            </div>

            {showSizeGuide && (
              <div className="rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#12110F] text-[#8A847A]">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Size</th>
                      <th className="text-center px-2 py-2 font-medium">Chest</th>
                      <th className="text-center px-2 py-2 font-medium">Length</th>
                      <th className="text-center px-2 py-2 font-medium">Shoulder</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9DE]/8">
                    {SIZE_CHART_ROWS.filter((r) => product.sizes.includes(r.size)).map((r) => (
                      <tr
                        key={r.size}
                        className={selectedSize === r.size ? 'bg-[#FF4D1C]/10 text-[#EFE9DE]' : 'text-[#AAA398]'}
                      >
                        <td className="px-3 py-2 font-semibold">{r.size}</td>
                        <td className="px-2 py-2 text-center tabular-nums">{r.chest}</td>
                        <td className="px-2 py-2 text-center tabular-nums">{r.length}</td>
                        <td className="px-2 py-2 text-center tabular-nums">{r.shoulder}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>

        {/* Fabric & Fit Specs Strip */}
        <div className="mt-8 rounded-xl border border-[#2A2522] bg-[#171412] px-5 py-4">
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-x-6 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8B2AB]">
            <span>{product.gsm} Heavyweight</span>
            <span className="hidden sm:inline text-[#38322D]">&bull;</span>
            <span>{product.fabric}</span>
            <span className="hidden sm:inline text-[#38322D]">&bull;</span>
            <span>Reinforced Ribbed Cuffs</span>
            <span className="hidden sm:inline text-[#38322D]">&bull;</span>
            <span>Oversized Streetwear Fit</span>
            <span className="hidden sm:inline text-[#38322D]">&bull;</span>
            <span>Pre-Shrunk Fabric</span>
          </div>
        </div>

        {/* Size Guide Table & Styling Lookbook */}
        <div id="size-guide" className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F5F2ED]">
                Size Guide
              </h2>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#9A948E] mt-0.5">
                CLOTHICO &bull; Drop-Shoulder Fit
              </p>
            </div>

            <div className="rounded-2xl border border-[#2A2522] bg-[#171412] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-center text-sm min-w-[460px]">
                  <thead className="bg-[#0B192C] border-b border-[#2A2522] text-[11px] uppercase tracking-[0.1em] text-[#F5F2ED]">
                    <tr>
                      <th className="px-4 py-3.5 text-left font-bold">Size (Inches)</th>
                      {DROP_SHOULDER_SIZE_CHART.sizes.map((sz) => (
                        <th
                          key={sz}
                          className={`px-4 py-3.5 font-bold ${
                            selectedSize === sz ? 'text-[#FF4D1A]' : ''
                          }`}
                        >
                          {sz}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A2522] text-[#C8C2BA]">
                    {DROP_SHOULDER_SIZE_CHART.rows.map((row) => (
                      <tr key={row.label} className="hover:bg-[#1C1816]/60 transition">
                        <td className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-[#F5F2ED]">
                          {row.label}
                        </td>
                        {row.values.map((val, idx) => {
                          const sz = DROP_SHOULDER_SIZE_CHART.sizes[idx];
                          return (
                            <td
                              key={sz}
                              className={`px-4 py-3.5 tabular-nums ${
                                selectedSize === sz
                                  ? 'font-semibold text-[#F5F2ED] bg-[#FF4D1A]/10'
                                  : ''
                              }`}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 sm:px-5 py-4 bg-[#1C1816] border-t border-[#2A2522]">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-px flex-1 bg-[#38322D]" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A948E] text-center">
                    All measurements in inches &bull; Tolerance &plusmn; 1 inch
                  </p>
                  <div className="h-px flex-1 bg-[#38322D]" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#2A2522] bg-[#171412]">
                    <span className="w-9 h-9 rounded-full border border-[#38322D] flex items-center justify-center text-[#FF4D1A] shrink-0">
                      <Ruler className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#F5F2ED] leading-tight">
                      Drop-Shoulder<br />Fit
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#2A2522] bg-[#171412]">
                    <span className="w-9 h-9 rounded-full border border-[#38322D] flex items-center justify-center text-[#FF4D1A] shrink-0">
                      <Check className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#F5F2ED] leading-tight">
                      Premium Combed<br />Cotton
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#2A2522] bg-[#171412]">
                    <span className="w-9 h-9 rounded-full border border-[#38322D] flex items-center justify-center text-[#FF4D1A] shrink-0">
                      <ShieldCheck className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#F5F2ED] leading-tight">
                      Durable &amp;<br />Long Lasting
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Styling Lookbook */}
          <div className="lg:col-span-5 flex flex-col">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold uppercase tracking-tight text-[#F5F2ED] mb-4">
              Styling Lookbook
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 sm:gap-4 flex-1">
              <div className="rounded-2xl border border-[#2A2522] bg-gradient-to-r from-[#1E3A8A]/35 to-[#141210] p-5 flex flex-col justify-end min-h-[112px]">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF4D1A]">
                  Look 01
                </span>
                <p className="text-sm font-semibold text-[#F5F2ED] mt-0.5">
                  Baggy Denim &amp; {selectedColor.name}
                </p>
              </div>
              <div className="rounded-2xl border border-[#2A2522] bg-gradient-to-r from-[#2A2623] to-[#141210] p-5 flex flex-col justify-end min-h-[112px]">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF4D1A]">
                  Look 02
                </span>
                <p className="text-sm font-semibold text-[#F5F2ED] mt-0.5">
                  Street Cargo &amp; High-Tops
                </p>
              </div>
              <div className="rounded-2xl border border-[#2A2522] bg-gradient-to-r from-[#1F1B18] to-[#141210] p-5 flex flex-col justify-end min-h-[112px] waffle-texture">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF4D1A]">
                  Detail
                </span>
                <p className="text-sm font-semibold text-[#F5F2ED] mt-0.5">
                  {product.gsm} Ribbed Cuff &amp; Collar
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full Product Specifications */}
        <div className="mt-14 pt-10 border-t border-[#EFE9DE]/8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-5 sm:p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#EFE9DE] mb-4">
              Product Specifications
            </h2>
            <dl className="divide-y divide-[#EFE9DE]/8 text-xs">
              {[
                ['Category', product.category.replace('-', ' ').toUpperCase()],
                ['Garment Type', product.garmentType.replace('-', ' ')],
                ['Fabric Weight', product.gsm],
                ['Material', product.fabric],
                ['Available Sizes', product.sizes.join(', ')],
                ['Available Colors', availableColors.map((c) => c.name).join(', ')],
                ['HSN / GST Slab', `${getHsnCode(product.garmentType)} · ${getApparelGstRate(product.price)}% GST (inclusive)`],
                ['Print / Custom', 'DTF / Screen Print · Front, Back, or Both'],
                ['Dispatch Time', '24–48 hrs (blanks) · 3–5 days (custom)'],
                ['Wash Care', 'Cold machine wash inside-out · Dry in shade'],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="text-[#8A847A] shrink-0">{k}</dt>
                  <dd className="text-[#EFE9DE] text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#EFE9DE]">
                Delivery, Returns &amp; Support
              </h2>
              <div className="space-y-3 text-xs text-[#AAA398] leading-relaxed">
                <div className="flex items-start gap-3">
                  <Truck className="w-4 h-4 text-[#FF4D1C] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#EFE9DE]">Jammu Express:</strong> Same-day pickup at our
                    Ranibagh studio or 1–2 day local delivery. Pan-India shipping in 4–7 business days.
                    Free shipping on orders ₹1,999+.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <RotateCcw className="w-4 h-4 text-[#FF4D1C] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#EFE9DE]">Easy Exchanges:</strong> 7-day size exchange on
                    unused standard drops with tags intact. Custom-printed pieces are made to order.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-[#FF4D1C] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#EFE9DE]">Quality Guarantee:</strong> Heavyweight pre-shrunk
                    fabric with crisp crack-resistant prints inspected before dispatch.
                  </p>
                </div>
              </div>
            </div>
            <ExpandableProfileCard />
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="mt-14 pt-10 border-t border-[#EFE9DE]/8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#EFE9DE]">
                Customer Reviews
              </h2>
              <p className="text-xs text-[#8A847A] mt-0.5">
                {reviews.length > 0
                  ? `${reviews.length} approved review${reviews.length > 1 ? 's' : ''}`
                  : 'Be the first to review this drop'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {reviews.length === 0 ? (
                <div className="rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 text-xs text-[#8A847A]">
                  No published reviews for {product.name} yet. Bought it? Share your fit check on the right!
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#EFE9DE]">{rev.authorName}</span>
                        {rev.verifiedBuyer && (
                          <span className="px-2 py-0.5 rounded-full bg-[#4CC38A]/15 border border-[#4CC38A]/30 text-[10px] text-[#4CC38A]">
                            Verified buyer
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 text-[#FF4D1C]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5"
                            fill={i < rev.rating ? 'currentColor' : 'none'}
                          />
                        ))}
                      </div>
                    </div>
                    {rev.title && <p className="text-xs font-semibold text-[#EFE9DE]">{rev.title}</p>}
                    <p className="text-xs text-[#AAA398] leading-relaxed">{rev.comment}</p>
                    <p className="text-[10px] text-[#8A847A]">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setRevSubmitting(true);
                setRevFeedback(null);
                try {
                  const res = await apiFetch('/reviews', {
                    method: 'POST',
                    body: JSON.stringify({
                      productId: product.id,
                      authorName: revName.trim(),
                      authorEmail: revEmail.trim() || undefined,
                      rating: revRating,
                      title: revTitle.trim(),
                      comment: revComment.trim(),
                    }),
                  });
                  if (res.ok) {
                    setRevName('');
                    setRevEmail('');
                    setRevRating(5);
                    setRevTitle('');
                    setRevComment('');
                    setRevFeedback({
                      ok: true,
                      text: 'Thanks! Your review has been submitted for approval.',
                    });
                  } else {
                    const err = (await res.json().catch(() => null)) as { error?: string } | null;
                    setRevFeedback({ ok: false, text: err?.error || 'Could not submit review.' });
                  }
                } catch {
                  setRevFeedback({ ok: false, text: 'Network error. Please try again.' });
                } finally {
                  setRevSubmitting(false);
                }
              }}
              className="lg:col-span-5 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-5 space-y-3 self-start"
            >
              <h3 className="text-sm font-semibold text-[#EFE9DE]">Write a review</h3>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 text-[#FF4D1C] cursor-pointer"
                  >
                    <Star className="w-5 h-5" fill={star <= revRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="Your name"
                className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
              />
              <input
                type="email"
                value={revEmail}
                onChange={(e) => setRevEmail(e.target.value)}
                placeholder="Email (optional, for verified badge)"
                className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
              />
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Short title (optional)"
                className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="How is the fit, fabric & print?"
                className="w-full p-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
              />
              {revFeedback && (
                <p className={`text-xs ${revFeedback.ok ? 'text-[#4CC38A]' : 'text-rose-400'}`}>
                  {revFeedback.text}
                </p>
              )}
              <button
                type="submit"
                disabled={revSubmitting}
                className="w-full h-10 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] disabled:opacity-60 text-[#12110F] text-xs font-semibold cursor-pointer"
              >
                {revSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Related Products */}
        {(() => {
          const related = products
            .filter((p) => p.id !== product.id && !p.hidden)
            .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
            .slice(0, 4);
          if (related.length === 0) return null;
          return (
            <div className="mt-14 pt-10 border-t border-[#EFE9DE]/8">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#EFE9DE] mb-6">
                You may also like
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {related.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => {
                      if (onOpenProduct) {
                        onOpenProduct(rp.id);
                      } else {
                        window.history.pushState({}, '', `/product/${rp.id}`);
                        window.dispatchEvent(new PopStateEvent('popstate'));
                      }
                    }}
                    className="group text-left rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 hover:border-[#FF4D1C]/40 overflow-hidden transition-colors cursor-pointer"
                  >
                    <div className="relative aspect-[4/5] bg-[#12110F] overflow-hidden">
                      <img
                        src={rp.image || '/images/hoodie-essential.jpg'}
                        alt={rp.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5">
                      <p className="text-xs font-semibold text-[#EFE9DE] line-clamp-1">{rp.name}</p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-[11px] text-[#8A847A]">{rp.gsm}</span>
                        <span className="text-xs font-semibold text-[#FF4D1C] tabular-nums">
                          {rp.price > 0 ? `₹${rp.price.toLocaleString('en-IN')}` : 'TBA'}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </motion.section>
  );
};
