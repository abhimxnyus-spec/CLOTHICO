import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  ShoppingBag,
  PenTool,
  RotateCw,
  Check,
} from 'lucide-react';
import {
  getStoredProducts,
  getProductImages,
  CLOTHICO_COLORS,
  type Product,
  type ColorOption,
} from '../data/products';
import { getSizeStock } from '../utils/storeExtras';

const EASE = [0.16, 1, 0.3, 1] as const;

interface ArchiveRackPageProps {
  embedded?: boolean;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
  onOpenProduct: (productId: string) => void;
}

const RACK_FILTERS = [
  { id: 'all', label: 'All on Rack' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'zippers', label: 'Zippers' },
  { id: 'acid-wash', label: 'Acid Wash' },
  { id: 'tees', label: 'Tees' },
  { id: 'bags', label: 'Bags' },
] as const;

const WoodenHangerSvg: React.FC = () => (
  <svg
    className="w-[54%] max-w-[140px] h-auto pointer-events-none select-none"
    viewBox="0 0 180 68"
    aria-hidden="true"
  >
    <path
      d="M90 6 C90 2 99 2 99 9 C99 16 90 18 90 27 L90 36"
      fill="none"
      stroke="#b8b8b4"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M90 35 L24 61 C18 63 19 67 26 67 L154 67 C161 67 162 63 156 61 Z"
      fill="#c79f74"
      stroke="#8e6b46"
      strokeWidth="1.5"
    />
  </svg>
);

export const ArchiveRackPage: React.FC<ArchiveRackPageProps> = ({
  embedded = false,
  onAddToCart,
  onCustomizeProduct,
  onOpenProduct,
}) => {
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<ColorOption>(CLOTHICO_COLORS[0]);
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const sync = () => setProducts(getStoredProducts());
    window.addEventListener('clothico-products-updated', sync);
    return () => window.removeEventListener('clothico-products-updated', sync);
  }, []);

  useEffect(() => {
    if (embedded) return;
    document.title = 'Interactive Archive Rack — CLOTHICO';
    return () => {
      document.title = 'CLOTHICO — Wear The Change | Custom Streetwear Jammu';
    };
  }, [embedded]);

  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedProduct]);

  const rackItems = useMemo(() => {
    const list =
      activeFilter === 'all'
        ? products
        : products.filter((p) => p.category === activeFilter);
    return list.slice(0, 10);
  }, [products, activeFilter]);

  const openGarment = (product: Product) => {
    const cols = product.colors
      .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
      .filter((c): c is ColorOption => Boolean(c));
    setSelectedProduct(product);
    setSelectedColor(cols[0] ?? CLOTHICO_COLORS[0]);
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0] ?? 'L');
    setSide('front');
    setAdded(false);
  };

  const activeColors = useMemo(() => {
    if (!selectedProduct) return [];
    return selectedProduct.colors
      .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
      .filter((c): c is ColorOption => Boolean(c));
  }, [selectedProduct]);

  const activeImages = selectedProduct ? getProductImages(selectedProduct) : [];
  const frontImg = activeImages[0] || selectedProduct?.image || '/images/hoodie-essential.jpg';
  const backImg = activeImages[1] || frontImg;
  const hasSeparateBack = activeImages.length > 1;
  const selectedStock = selectedProduct
    ? getSizeStock(selectedProduct.id, selectedSize)
    : 0;
  const isOutOfStock = Boolean(selectedProduct?.outOfStock) || selectedStock <= 0;

  const handleAdd = () => {
    if (!selectedProduct || isOutOfStock) return;
    onAddToCart(selectedProduct, selectedSize, selectedColor);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <section
      className={`relative bg-[#161513] text-[#EFE9DE] overflow-x-clip ${
        embedded ? 'py-16 sm:py-20 border-t border-[#EFE9DE]/8' : 'min-h-[calc(100vh-4rem)] pt-6 pb-20'
      }`}
    >
      {/* Subtle Ambient Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,77,28,0.14),rgba(217,164,65,0.05)_42%,transparent_70%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#241611] border border-[#5A2D1E] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E09B7A] mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D1C]" />
            <span>CLOTHICO · Interactive 3D Archive</span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl font-bold tracking-tight text-[#F7F4EB]">
            On The <span className="text-[#D9A441]">Rack.</span>
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-[#AAA398]">
            Hover to part the rack on desktop or swipe on mobile. Tap any garment to inspect front &amp; back, test colorways, and add to bag.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-2 mb-8">
          {RACK_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFE9DE] text-[#12110F] font-semibold'
                    : 'bg-[#1C1A18] border border-[#EFE9DE]/10 text-[#AAA398] hover:text-[#EFE9DE]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Brushed Stainless-Steel Clothing Rack Rail */}
        <div className="rack-rail-wrapper" aria-hidden="true">
          <div className="rack-rail">
            <div className="rack-bracket left" />
            <div className="rack-bracket right" />
          </div>
        </div>

        {/* 3D Accordion Clothing Rack */}
        {rackItems.length === 0 ? (
          <div className="py-20 text-center text-sm text-[#8A847A]">
            No garments hanging in this category yet.
          </div>
        ) : (
          <div className="rack-stage" aria-label="Interactive Clothing Rack">
            {rackItems.map((product) => {
              const img = getProductImages(product)[0] || '/images/hoodie-essential.jpg';
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => openGarment(product)}
                  className="rack-slot text-left focus:outline-none"
                  aria-label={`Inspect ${product.name}, ₹${product.price}`}
                >
                  <div className="rack-garment-3d flex flex-col items-center">
                    <WoodenHangerSvg />
                    <div className="relative -mt-3 w-[90%] aspect-[4/5] rounded-2xl overflow-hidden bg-[#1C1A18] border border-[#EFE9DE]/14 shadow-[0_20px_40px_rgba(0,0,0,0.55)]">
                      <img
                        src={img}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                      {product.outOfStock && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-rose-600/90 text-[10px] font-semibold uppercase tracking-wide text-white">
                          Out of stock
                        </span>
                      )}
                      {!product.outOfStock && product.badge && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#FF4D1A] text-[10px] font-semibold uppercase tracking-wide text-[#12110F]">
                          {product.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rack-label mt-3">
                    <div className="inline-flex flex-col items-center px-3 py-1.5 rounded-full bg-[#1C1A18]/92 border border-[#EFE9DE]/12 shadow-lg">
                      <span className="text-[10px] font-bold tracking-wider uppercase text-[#F5F2ED] max-w-[180px] truncate">
                        {product.name}
                      </span>
                      <span className="text-[11px] font-semibold text-[#FF4D1A] tabular-nums">
                        ₹{product.price.toLocaleString('en-IN')} · {product.gsm}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Helper Pill */}
        <div className="mt-4 flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1C1A18] border border-[#EFE9DE]/10 text-[11px] text-[#AAA398]">
            <span className="w-2 h-2 rounded-full bg-[#FF4D1C]" />
            <span>Hover to part rack · Click to inspect &amp; test colorways</span>
          </div>
        </div>
      </div>

      {/* Infinite Archive Marquee (standalone /rack view only) */}
      {!embedded && (
        <div className="mt-14 border-y border-[#EFE9DE]/10 bg-[#FF4D1C] text-[#12110F] h-10 flex items-center overflow-hidden select-none">
          <div className="rack-marquee-track flex w-max font-semibold text-xs uppercase tracking-[0.12em]">
            <span className="px-4 whitespace-nowrap">
              CLOTHICO ARCHIVE • 450 GSM GERMAN COTTON • RANIBAGH, JAMMU • CUSTOM PRINTS • FREE SHIPPING ABOVE ₹1,999 •&nbsp;
            </span>
            <span className="px-4 whitespace-nowrap" aria-hidden="true">
              CLOTHICO ARCHIVE • 450 GSM GERMAN COTTON • RANIBAGH, JAMMU • CUSTOM PRINTS • FREE SHIPPING ABOVE ₹1,999 •&nbsp;
            </span>
            <span className="px-4 whitespace-nowrap" aria-hidden="true">
              CLOTHICO ARCHIVE • 450 GSM GERMAN COTTON • RANIBAGH, JAMMU • CUSTOM PRINTS • FREE SHIPPING ABOVE ₹1,999 •&nbsp;
            </span>
            <span className="px-4 whitespace-nowrap" aria-hidden="true">
              CLOTHICO ARCHIVE • 450 GSM GERMAN COTTON • RANIBAGH, JAMMU • CUSTOM PRINTS • FREE SHIPPING ABOVE ₹1,999 •&nbsp;
            </span>
          </div>
        </div>
      )}

      {/* Interactive Detail Inspection Overlay (3D Flip + Hanging Swatch Tags) */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-50 bg-[#12110F]/92 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.name}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.42, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl my-auto space-y-5"
            >
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1C1A18] border border-[#EFE9DE]/15 text-xs font-semibold text-[#EFE9DE] hover:border-[#FF4D1A] transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#FF4D1A]" />
                  <span>Back to Rack</span>
                </button>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#AAA398]">
                  {selectedColor.name}
                </span>
              </div>

              {/* Center Stage: 3D Flip Garment + Vertical Hanging Swatch Tags */}
              <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8">
                <div className="w-full max-w-[330px] aspect-[4/5] [perspective:1400px]">
                  <motion.div
                    animate={{ rotateY: side === 'back' ? 180 : 0 }}
                    transition={{ duration: 0.65, ease: EASE }}
                    className="relative w-full h-full [transform-style:preserve-3d]"
                  >
                    {/* Front Face */}
                    <div className="absolute inset-0 [backface-visibility:hidden] rounded-2xl overflow-hidden bg-[#1C1A18] border border-[#EFE9DE]/14 shadow-[0_28px_60px_rgba(0,0,0,0.65)]">
                      <img
                        src={frontImg}
                        alt={`${selectedProduct.name} front`}
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#12110F]/80 border border-[#EFE9DE]/12 text-[10px] font-semibold uppercase tracking-wider text-[#EFE9DE]">
                        Front View
                      </span>
                    </div>

                    {/* Back Face */}
                    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl overflow-hidden bg-[#1C1A18] border border-[#EFE9DE]/14 shadow-[0_28px_60px_rgba(0,0,0,0.65)]">
                      <img
                        src={backImg}
                        alt={`${selectedProduct.name} back`}
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#12110F]/80 border border-[#EFE9DE]/12 text-[10px] font-semibold uppercase tracking-wider text-[#FF4D1A]">
                        {hasSeparateBack ? 'Back View' : 'Studio View'}
                      </span>
                    </div>
                  </motion.div>
                </div>

                {/* Vertical Hanging Colorway Swatch Tags */}
                {activeColors.length > 0 && (
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A847A]">
                      Colorways
                    </span>
                    <div className="flex md:flex-col items-center gap-4 px-4 py-3 md:py-5 rounded-2xl bg-[#1C1A18]/80 border border-[#EFE9DE]/10">
                      {activeColors.map((col, idx) => {
                        const isActive = selectedColor.id === col.id;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => setSelectedColor(col)}
                            title={col.name}
                            className={`relative w-10 h-14 rounded-lg border flex flex-col items-center justify-between py-2 transition-all cursor-pointer shadow-lg ${
                              isActive
                                ? 'scale-105 border-[#FF4D1A] ring-2 ring-[#FF4D1A]/40 -translate-y-0.5'
                                : 'border-[#EFE9DE]/20 hover:-translate-y-0.5'
                            }`}
                            style={{ backgroundColor: col.hex }}
                          >
                            <span className="w-2 h-2 rounded-full bg-[#161513] border border-white/25" />
                            <span
                              className={`text-[9px] font-bold ${
                                col.textContrast === 'dark' ? 'text-[#12110F]' : 'text-[#F5F2ED]'
                              }`}
                            >
                              0{idx + 1}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Control Panel */}
              <div className="rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/12 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold uppercase text-[#F5F2ED]">
                      {selectedProduct.name}
                    </h2>
                    <p className="text-sm font-bold text-[#FF4D1A] tabular-nums mt-0.5">
                      ₹{selectedProduct.price.toLocaleString('en-IN')} · {selectedProduct.gsm}
                    </p>
                  </div>

                  {/* Segmented Front | Back Toggle */}
                  <div className="inline-flex items-center p-1 rounded-full bg-[#12110F] border border-[#EFE9DE]/10 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setSide('front')}
                      className={`px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        side === 'front'
                          ? 'bg-[#EFE9DE] text-[#12110F]'
                          : 'text-[#8A847A] hover:text-[#EFE9DE]'
                      }`}
                    >
                      Front
                    </button>
                    <button
                      type="button"
                      onClick={() => setSide('back')}
                      className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        side === 'back'
                          ? 'bg-[#EFE9DE] text-[#12110F]'
                          : 'text-[#8A847A] hover:text-[#EFE9DE]'
                      }`}
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Back</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFE9DE]/8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  {/* Size Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedProduct.sizes.map((sz) => {
                      const active = selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          className={`min-w-[40px] h-9 px-2.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-[#F5F2ED] text-[#12110F] border-[#F5F2ED]'
                              : 'bg-[#161513] text-[#AAA398] border-[#EFE9DE]/12 hover:border-[#EFE9DE]/35'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAdd}
                      disabled={isOutOfStock}
                      className={`flex-1 sm:flex-none h-10 px-5 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition ${
                        isOutOfStock
                          ? 'bg-[#262421] text-[#8A847A] cursor-not-allowed'
                          : added
                            ? 'bg-[#34D399] text-[#12110F] cursor-pointer'
                            : 'bg-[#FF4D1A] hover:bg-[#e54317] text-[#12110F] cursor-pointer'
                      }`}
                    >
                      {isOutOfStock ? (
                        <span>Out of stock</span>
                      ) : added ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Bag</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProduct(null);
                        onCustomizeProduct(selectedProduct, selectedColor);
                      }}
                      className="h-10 px-4 rounded-full border border-[#EFE9DE]/15 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PenTool className="w-3.5 h-3.5 text-[#FF4D1A]" />
                      <span>Customise</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProduct(null);
                        onOpenProduct(selectedProduct.id);
                      }}
                      className="h-10 px-4 rounded-full border border-[#EFE9DE]/15 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Full Page</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
