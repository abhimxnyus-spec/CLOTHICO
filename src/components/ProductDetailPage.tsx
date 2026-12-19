import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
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
  getStoredProducts,
  getProductImages,
  CLOTHICO_COLORS,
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

interface ProductDetailPageProps {
  productId: string;
  onBack: () => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onBack,
  onAddToCart,
  onCustomizeProduct,
}) => {
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  useEffect(() => {
    const sync = () => setProducts(getStoredProducts());
    window.addEventListener('clothico-products-updated', sync);
    return () => window.removeEventListener('clothico-products-updated', sync);
  }, []);
  const product = products.find((p) => p.id === productId) ?? products[0];
  const galleryImages = getProductImages(product);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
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
    setSelectedColor(cols[0] ?? CLOTHICO_COLORS[0]);
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
    setIsSaved(getWishlistIds().includes(product.id));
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
    <section className="py-12 sm:py-16 bg-[#161513] text-[#EFE9DE]">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-[#AAA398] hover:text-[#EFE9DE] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all drops</span>
        </button>

        <div className="rounded-[20px] bg-[#1C1A18] border border-[#EFE9DE]/10 overflow-hidden grid grid-cols-1 md:grid-cols-12">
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
              <div className="relative w-full h-[380px] flex items-center justify-center">
                <img
                  src={galleryImages[activeImageIdx] || product.image || '/images/hoodie-essential.jpg'}
                  alt={product.name}
                  className="w-full max-h-[380px] object-contain rounded-[10px]"
                />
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
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-medium text-[#EFE9DE]">
                    {product.name}
                  </h1>
                  <p className="text-sm text-[#8A847A] mt-1">{product.subtitle}</p>
                </div>
                <div className="font-[family-name:var(--font-mono)] text-2xl font-medium text-[#EFE9DE] shrink-0">
                  {product.price > 0 ? `₹${product.price.toLocaleString('en-IN')}` : 'Price on Restock'}
                </div>
              </div>

              <p className="mt-4 text-sm text-[#AAA398] leading-relaxed">
                {product.description}
              </p>

              {/* Available Colors (strictly admin-enabled & in stock) */}
              {availableColors.length > 0 && (
                <div className="mt-6">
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
                          onClick={() => setSelectedColor(col)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-[family-name:var(--font-mono)] transition-colors ${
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

              {/* Size & Stock */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#AAA398]">Size</span>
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
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => {
                    const qty = getSizeStock(product.id, sz);
                    return (
                      <button
                        key={sz}
                        onClick={() => {
                          setSelectedSize(sz);
                          setNotifySaved(false);
                        }}
                        className={`px-3.5 py-2 rounded-md font-[family-name:var(--font-mono)] text-xs font-medium cursor-pointer ${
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

              {/* Pincode ETA */}
              <div className="mt-6 pt-4 border-t border-[#EFE9DE]/8">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPincodeResult(checkPincodeServiceability(pincode));
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <MapPin className="w-3.5 h-3.5 text-[#8A847A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Check delivery pincode (e.g. 180001)"
                      className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-xs font-medium text-[#EFE9DE] cursor-pointer"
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

              <div className="mt-4 pt-4 border-t border-[#EFE9DE]/8 space-y-2 text-xs text-[#AAA398]">
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#8A847A] shrink-0 mt-0.5" />
                  <span>Ready blanks dispatch in 24–48 hrs. Custom prints take 3–5 days.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#8A847A] shrink-0 mt-0.5" />
                  <span>Cold machine wash inside-out, dry in shade.</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleAdd}
                disabled={Boolean(product.outOfStock) || selectedSizeStock <= 0}
                className={`flex-1 h-11 px-4 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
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
                    <Check className="w-4 h-4" />
                    <span>Added to bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to bag</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = toggleWishlistId(product.id);
                  setIsSaved(next.includes(product.id));
                }}
                title="Save to wishlist"
                className={`h-11 w-11 rounded-lg border flex items-center justify-center cursor-pointer ${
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
                title="Copy product link"
                className="h-11 w-11 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#AAA398] hover:text-[#EFE9DE] flex items-center justify-center cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-[#4CC38A]" /> : <Share2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => onCustomizeProduct(product, selectedColor)}
                className="h-11 px-4 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <PenTool className="w-4 h-4 text-[#AAA398]" />
                <span>Customise</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
