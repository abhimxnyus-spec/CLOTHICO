import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ShoppingBag,
  PenTool,
  Check,
  Truck,
  ShieldCheck,
  Heart,
  Share2,
  MapPin,
  Bell,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  CLOTHICO_COLORS,
  getProductImages,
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

const EASE = [0.22, 1, 0.36, 1] as const;

interface ProductQuickViewModalProps {
  product: Product | null;
  initialColor?: ColorOption | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
}

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  product,
  initialColor,
  onClose,
  onAddToCart,
  onCustomizeProduct,
}) => {
  const availableColors = product
    ? product.colors
        .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
        .filter((c): c is ColorOption => Boolean(c))
    : [];

  const [selectedColor, setSelectedColor] = useState<ColorOption>(
    initialColor ?? availableColors[0] ?? CLOTHICO_COLORS[0]
  );
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [added, setAdded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [notifyContact, setNotifyContact] = useState('');
  const [notifySaved, setNotifySaved] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const galleryImages = getProductImages(product);

  useEffect(() => {
    if (!product) return;
    const cols = product.colors
      .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
      .filter((c): c is ColorOption => Boolean(c));
    const safeInitial =
      initialColor && cols.some((c) => c.id === initialColor.id)
        ? initialColor
        : null;
    const resolvedColor = safeInitial ?? cols[0] ?? CLOTHICO_COLORS[0];
    setSelectedColor(resolvedColor);
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
    setAdded(false);
    setIsSaved(getWishlistIds().includes(product.id));
    setNotifySaved(false);
    const mappedUrl = product.colorImages?.[resolvedColor.id];
    const mappedIdx = mappedUrl ? getProductImages(product).indexOf(mappedUrl) : -1;
    setActiveImageIdx(mappedIdx >= 0 ? mappedIdx : 0);
  }, [product, initialColor]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const selectedSizeStock = product
    ? product.outOfStock
      ? 0
      : getSizeStock(product.id, selectedSize)
    : 0;

  const handleAdd = () => {
    if (!product || selectedSizeStock <= 0) return;
    onAddToCart(product, selectedSize, selectedColor);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  const handleCopyShare = () => {
    if (!product) return;
    const url = `${window.location.origin}/product/${product.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    setPincodeResult(checkPincodeServiceability(pincode));
  };

  const handleNotifyMe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !notifyContact.trim()) return;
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
    <AnimatePresence>
      {product && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={product.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="pointer-events-auto w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/10 grid grid-cols-1 md:grid-cols-12"
            >
              {/* Left: Visual Stage */}
              <div className="md:col-span-6 bg-[#12110F] p-4 sm:p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#EFE9DE]/8 min-h-[380px] md:min-h-[520px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#AAA398]">
                    {product.gsm} · {product.fabric}
                  </span>

                  <span className="px-2.5 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398]">
                    {galleryImages.length > 1
                      ? `${activeImageIdx + 1} / ${galleryImages.length} Photos`
                      : 'Studio Photo'}
                  </span>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center my-3 gap-3">
                  <div className="relative w-full h-[360px] sm:h-[420px] md:h-[450px] flex items-center justify-center rounded-[10px] overflow-hidden bg-[#12110F]">
                    <img
                      src={galleryImages[activeImageIdx] || product.image || '/images/hoodie-essential.jpg'}
                      alt={product.name}
                      className="w-full h-full object-contain rounded-[10px]"
                    />
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                          }
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#1C1A18]/85 hover:bg-[#262421] border border-[#EFE9DE]/15 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setActiveImageIdx((i) => (i + 1) % galleryImages.length)
                          }
                          className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#1C1A18]/85 hover:bg-[#262421] border border-[#EFE9DE]/15 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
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
                          className={`w-12 h-12 rounded-md overflow-hidden border transition-colors cursor-pointer bg-[#1C1A18] ${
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

                <div className="flex items-center justify-between text-xs text-[#8A847A] font-[family-name:var(--font-mono)]">
                  <span>
                    {availableColors.length > 1
                      ? `${availableColors.length} colors available`
                      : selectedColor.name}
                  </span>
                  <span>{product.fabric}</span>
                </div>
              </div>

              {/* Right: Details, Care & Actions */}
              <div className="md:col-span-6 p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] font-medium text-xl text-[#EFE9DE]">
                        {product.name}
                      </h2>
                      <p className="text-xs text-[#8A847A] mt-0.5">
                        {product.subtitle}
                      </p>
                    </div>
                    <button
                      onClick={onClose}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] shrink-0 cursor-pointer"
                      aria-label="Close quick view"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="font-[family-name:var(--font-mono)] tabular-nums text-xl font-medium text-[#EFE9DE] mt-3">
                    {product.price > 0 ? `₹${product.price.toLocaleString('en-IN')}` : 'Price on Restock'}
                  </div>

                  <p className="mt-3 text-xs text-[#AAA398] leading-relaxed">
                    {product.description}
                  </p>

                  {/* Available Colors (strictly admin-enabled & in stock) */}
                  {availableColors.length > 0 && (
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs text-[#AAA398] mb-2">
                        <span>Available Colors (In Stock)</span>
                        <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                          {selectedColor.name}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-[family-name:var(--font-mono)] transition-colors ${
                                isDisabled
                                  ? 'opacity-45 cursor-not-allowed bg-[#161513] border-[#EFE9DE]/8 text-[#8A847A]'
                                  : isSelected
                                    ? 'bg-[#262421] border-[#FF4D1C] ring-1 ring-[#FF4D1C] text-[#EFE9DE] cursor-pointer'
                                    : 'bg-[#161513] border-[#EFE9DE]/12 text-[#AAA398] hover:border-[#EFE9DE]/35 hover:text-[#EFE9DE] cursor-pointer'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                                style={{ backgroundColor: col.hex }}
                              />
                              {col.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Size */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs text-[#AAA398] mb-2">
                      <span>Size</span>
                      <span className="font-[family-name:var(--font-mono)] text-[11px]">
                        {selectedSizeStock <= 0 ? (
                          <span className="text-rose-400">Out of stock</span>
                        ) : selectedSizeStock <= 3 ? (
                          <span className="text-[#FF4D1C]">Only {selectedSizeStock} left</span>
                        ) : (
                          <span className="text-[#4CC38A]">In stock ({selectedSizeStock})</span>
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {product.sizes.map((sz) => {
                        const qty = getSizeStock(product.id, sz);
                        return (
                          <button
                            key={sz}
                            onClick={() => {
                              setSelectedSize(sz);
                              setNotifySaved(false);
                            }}
                            className={`px-3 py-1.5 rounded-md font-[family-name:var(--font-mono)] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                              selectedSize === sz
                                ? 'bg-[#EFE9DE] text-[#12110F]'
                                : qty <= 0
                                ? 'bg-[#262421]/60 text-[#8A847A] line-through'
                                : 'bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE]'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>

                    {selectedSizeStock <= 0 && (
                      <form onSubmit={handleNotifyMe} className="mt-3 p-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs text-[#EFE9DE]">
                          <Bell className="w-3.5 h-3.5 text-[#FF4D1C]" />
                          <span>Notify me when size {selectedSize} restocks</span>
                        </div>
                        {notifySaved ? (
                          <p className="text-xs text-[#4CC38A]">Alert saved! We’ll ping you on restock.</p>
                        ) : (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={notifyContact}
                              onChange={(e) => setNotifyContact(e.target.value)}
                              placeholder="WhatsApp no. or email"
                              required
                              className="flex-1 h-8 px-2.5 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                            />
                            <button
                              type="submit"
                              className="h-8 px-3 rounded-md bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                            >
                              Notify
                            </button>
                          </div>
                        )}
                      </form>
                    )}
                  </div>

                  {/* Pincode ETA Checker */}
                  <div className="mt-5 pt-4 border-t border-[#EFE9DE]/8">
                    <form onSubmit={handleCheckPincode} className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <MapPin className="w-3.5 h-3.5 text-[#8A847A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 6-digit pincode (e.g. 180001)"
                          className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] placeholder:text-[#8A847A] focus:outline-none focus:border-[#FF4D1C]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-9 px-3 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-xs font-medium text-[#EFE9DE] cursor-pointer"
                      >
                        Check
                      </button>
                    </form>
                    {pincodeResult && (
                      <p className={`mt-2 text-xs ${pincodeResult.valid ? 'text-[#4CC38A]' : 'text-rose-400'}`}>
                        {pincodeResult.message}
                      </p>
                    )}
                  </div>

                  {/* Dispatch & Care */}
                  <div className="mt-4 pt-3 border-t border-[#EFE9DE]/8 space-y-2 text-xs text-[#AAA398]">
                    <div className="flex items-start gap-2.5">
                      <Truck className="w-4 h-4 text-[#8A847A] shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        Ready blanks dispatch in 24–48 hrs. Custom prints take 3–5 days before dispatch.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#8A847A] shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        Care: Cold machine wash inside-out, dry in shade, do not iron directly on print.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 flex items-center gap-2">
                  <button
                    onClick={handleAdd}
                    disabled={Boolean(product.outOfStock) || selectedSizeStock <= 0}
                    className={`flex-1 h-10 px-4 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] ${
                      Boolean(product.outOfStock) || selectedSizeStock <= 0
                        ? 'bg-[#262421] text-[#8A847A] cursor-not-allowed'
                        : added
                        ? 'bg-[#4CC38A] text-[#12110F] cursor-pointer'
                        : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] cursor-pointer'
                    }`}
                  >
                    {Boolean(product.outOfStock) || selectedSizeStock <= 0 ? (
                      <span>Out of stock</span>
                    ) : added ? (
                      <>
                        <Check className="w-4 h-4" strokeWidth={1.5} />
                        <span>Added to bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
                        <span>Add to bag</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!product) return;
                      const next = toggleWishlistId(product.id);
                      setIsSaved(next.includes(product.id));
                    }}
                    title="Save to wishlist"
                    className={`h-10 w-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      isSaved
                        ? 'border-[#FF4D1C]/40 bg-[#FF4D1C]/15 text-[#FF4D1C]'
                        : 'border-[#EFE9DE]/12 bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE]'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShare}
                    title="Copy shareable product link"
                    className="h-10 w-10 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#AAA398] hover:text-[#EFE9DE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-[#4CC38A]" /> : <Share2 className="w-4 h-4" />}
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onCustomizeProduct(product, selectedColor);
                    }}
                    className="h-10 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
                  >
                    <PenTool className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                    <span className="hidden sm:inline">Customise</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
