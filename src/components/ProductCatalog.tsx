import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, PenTool, Check, Search, Ruler, Heart } from 'lucide-react';
import {
  getStoredProducts,
  CLOTHICO_COLORS,
  type Product,
  type ColorOption,
} from '../data/products';
import {
  getSizeStock,
  getTotalProductStock,
  getWishlistIds,
  toggleWishlistId,
} from '../utils/storeExtras';
import { SizeGuideModal } from './SizeGuideModal';

const EASE = [0.22, 1, 0.36, 1] as const;

interface ProductCatalogProps {
  onAddToCart: (
    product: Product,
    size: string,
    color: ColorOption
  ) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
  onQuickView: (product: Product, color: ColorOption) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All drops' },
  { id: 'upper-wears', label: 'Upper wears' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'zippers', label: 'Double zipper' },
  { id: 'acid-wash', label: 'Acid wash' },
  { id: 'tees', label: 'Tees & waffle' },
  { id: 'bags', label: 'Bags' },
  { id: 'wishlist', label: 'Saved' },
] as const;

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  onAddToCart,
  onCustomizeProduct,
  onQuickView,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<
    'featured' | 'price-asc' | 'price-desc' | 'gsm-desc'
  >('featured');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlistIds());
  const [, setStockTick] = useState(0);

  useEffect(() => {
    const sync = () => setProducts(getStoredProducts());
    const syncWish = () => setWishlistIds(getWishlistIds());
    const syncStock = () => setStockTick((t) => t + 1);
    window.addEventListener('clothico-products-updated', sync);
    window.addEventListener('clothico-wishlist-updated', syncWish);
    window.addEventListener('clothico-stock-updated', syncStock);
    return () => {
      window.removeEventListener('clothico-products-updated', sync);
      window.removeEventListener('clothico-wishlist-updated', syncWish);
      window.removeEventListener('clothico-stock-updated', syncStock);
    };
  }, []);

  const parseGsm = (gsm: string) => Number(gsm.replace(/\D/g, '')) || 0;

  const filtered = (
    activeCategory === 'all'
      ? products
      : activeCategory === 'upper-wears'
      ? products.filter((p) => p.category !== 'bags')
      : activeCategory === 'wishlist'
      ? products.filter((p) => wishlistIds.includes(p.id))
      : products.filter((p) => p.category === activeCategory)
  )
    .filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.gsm.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'gsm-desc') return parseGsm(b.gsm) - parseGsm(a.gsm);
      return 0;
    });

  return (
    <section id="drops" className="py-20 sm:py-24 bg-[#161513] border-t border-[#EFE9DE]/8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
              Seasonal drops &amp; blanks
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Streetwear catalog
            </h2>
          </div>

          {/* Category Tabs */}
          <div className="flex overflow-x-auto max-w-full gap-1 bg-[#12110F] p-1 rounded-[10px] border border-[#EFE9DE]/8">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    active ? 'text-[#12110F]' : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="categoryPill"
                      transition={{ duration: 0.22, ease: EASE }}
                      className="absolute inset-0 rounded-lg bg-[#EFE9DE]"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search, Sort & Size Guide Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#8A847A] absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hoodies, tees, 450 GSM..."
              className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | 'featured'
                    | 'price-asc'
                    | 'price-desc'
                    | 'gsm-desc'
                )
              }
              aria-label="Sort products"
              className="h-10 px-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 text-xs font-medium text-[#EFE9DE] outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="gsm-desc">Heavyweight First (450 GSM)</option>
            </select>

            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] transition-colors cursor-pointer"
            >
              <Ruler className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.5} />
              <span>Size &amp; Fit Guide</span>
            </button>
          </div>
        </div>

        {/* Grids: Separated Upper Wears & Bags sections on 'All drops' */}
        {filtered.length === 0 ? (
          <div className="rounded-[14px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-10 text-center text-sm text-[#8A847A]">
            No products match your search. Try clearing the filter.
          </div>
        ) : activeCategory === 'all' ? (
          (() => {
            const upperWears = filtered.filter((p) => p.category !== 'bags');
            const bags = filtered.filter((p) => p.category === 'bags');
            return (
              <div className="space-y-16">
                {upperWears.length > 0 && (
                  <div id="upper-wears-section">
                    <div className="flex flex-wrap items-end justify-between gap-3 pb-4 mb-6 border-b border-[#EFE9DE]/10">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#FF4D1C] font-semibold mb-1">
                          Apparel · {upperWears.length} {upperWears.length === 1 ? 'item' : 'items'}
                        </p>
                        <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-[#EFE9DE]">
                          Upper Wears
                        </h3>
                        <p className="text-xs text-[#8A847A] mt-0.5">
                          Heavyweight hoodies, double zippers, acid-wash &amp; waffle tees
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCategory('upper-wears')}
                        className="text-xs font-medium text-[#AAA398] hover:text-[#FF4D1C] transition-colors cursor-pointer"
                      >
                        View only upper wears →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <AnimatePresence mode="popLayout">
                        {upperWears.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            isSaved={wishlistIds.includes(product.id)}
                            onToggleSave={() => setWishlistIds(toggleWishlistId(product.id))}
                            onAddToCart={onAddToCart}
                            onCustomizeProduct={onCustomizeProduct}
                            onQuickView={onQuickView}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {bags.length > 0 && (
                  <div id="bags-section">
                    <div className="flex flex-wrap items-end justify-between gap-3 pb-4 mb-6 border-b border-[#EFE9DE]/10">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[#FF4D1C] font-semibold mb-1">
                          Carry · {bags.length} {bags.length === 1 ? 'item' : 'items'}
                        </p>
                        <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-[#EFE9DE]">
                          Bags
                        </h3>
                        <p className="text-xs text-[#8A847A] mt-0.5">
                          380 GSM heavyweight canvas tote bags with custom print options
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCategory('bags')}
                        className="text-xs font-medium text-[#AAA398] hover:text-[#FF4D1C] transition-colors cursor-pointer"
                      >
                        View only bags →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <AnimatePresence mode="popLayout">
                        {bags.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            isSaved={wishlistIds.includes(product.id)}
                            onToggleSave={() => setWishlistIds(toggleWishlistId(product.id))}
                            onAddToCart={onAddToCart}
                            onCustomizeProduct={onCustomizeProduct}
                            onQuickView={onQuickView}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filtered.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={wishlistIds.includes(product.id)}
                  onToggleSave={() => setWishlistIds(toggleWishlistId(product.id))}
                  onAddToCart={onAddToCart}
                  onCustomizeProduct={onCustomizeProduct}
                  onQuickView={onQuickView}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        defaultTab={activeCategory === 'tees' ? 'tees' : 'hoodies'}
      />
    </section>
  );
};

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onToggleSave: () => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onCustomizeProduct: (product: Product, color: ColorOption) => void;
  onQuickView: (product: Product, color: ColorOption) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isSaved,
  onToggleSave,
  onAddToCart,
  onCustomizeProduct,
  onQuickView,
}) => {
  const availableColors = product.colors
    .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
    .filter((c): c is ColorOption => Boolean(c));

  const defaultColor = availableColors[0] ?? CLOTHICO_COLORS[0];
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes.includes('L') ? 'L' : product.sizes[0]
  );
  const [added, setAdded] = useState(false);

  const selectedSizeStock = getSizeStock(product.id, selectedSize);
  const totalStock = getTotalProductStock(product.id, product.sizes);

  const isOutOfStock = Boolean(product.outOfStock) || totalStock === 0;
  const selectedSizeOutOfStock = Boolean(product.outOfStock) || selectedSizeStock <= 0;

  const handleAdd = () => {
    if (selectedSizeOutOfStock) {
      onQuickView(product, defaultColor);
      return;
    }
    onAddToCart(product, selectedSize, defaultColor);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="group flex flex-col rounded-[14px] bg-[#1C1A18] border border-[#EFE9DE]/8 hover:border-[#EFE9DE]/18 overflow-hidden transition-colors duration-150"
    >
      {/* Visual Stage (click to open quick view) */}
      <div
        onClick={() => onQuickView(product, defaultColor)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickView(product, defaultColor);
          }
        }}
        className="relative w-full aspect-[4/5] shrink-0 bg-[#12110F] flex items-center justify-center p-6 border-b border-[#EFE9DE]/6 overflow-hidden cursor-pointer"
      >
        {/* Spec Tag & Wishlist */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
          <div className="flex items-center gap-1.5 pointer-events-none">
            <span className="px-2 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398]">
              {product.gsm}
            </span>
            {isOutOfStock ? (
              <span className="px-2 py-1 rounded-md bg-rose-600/85 border border-rose-400/30 font-[family-name:var(--font-mono)] text-[10px] font-medium text-white">
                Out of stock
              </span>
            ) : selectedSizeStock > 0 && selectedSizeStock <= 3 ? (
              <span className="px-2 py-1 rounded-md bg-[#FF4D1C]/15 border border-[#FF4D1C]/30 font-[family-name:var(--font-mono)] text-[10px] text-[#FF4D1C]">
                Only {selectedSizeStock} left ({selectedSize})
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#FF4D1C]/15 border-[#FF4D1C]/40 text-[#FF4D1C]'
                : 'bg-[#1C1A18]/90 border-[#EFE9DE]/10 text-[#AAA398] hover:text-[#EFE9DE]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" strokeWidth={1.75} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <img
          src={product.image || '/images/hoodie-essential.jpg'}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain rounded-[8px]"
        />
      </div>

      {/* Info */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => onQuickView(product, defaultColor)}
                className="text-left font-[family-name:var(--font-display)] font-medium text-base text-[#EFE9DE] hover:text-[#FF4D1C] leading-snug transition-colors duration-150 cursor-pointer"
              >
                {product.name}
              </button>
              <p className="text-xs text-[#8A847A] mt-0.5">{product.subtitle}</p>
            </div>
            <div className="font-[family-name:var(--font-mono)] tabular-nums font-medium text-base text-[#EFE9DE] shrink-0">
              {product.price > 0 ? `₹${product.price.toLocaleString('en-IN')}` : 'Price TBA'}
            </div>
          </div>

          <p className="mt-3 text-xs text-[#AAA398] leading-relaxed line-clamp-2">
            {product.description}
          </p>

          {/* Available Colors (read-only indicator from Admin) */}
          {availableColors.length > 0 && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {availableColors.map((col) => (
                  <span
                    key={col.id}
                    title={col.name}
                    className="w-3.5 h-3.5 rounded-full border border-[#EFE9DE]/25"
                    style={{ backgroundColor: col.hex }}
                  />
                ))}
              </div>
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A] truncate">
                {availableColors.length === 1
                  ? availableColors[0].name
                  : `${availableColors.length} colors available`}
              </span>
            </div>
          )}

          {/* Size Pills */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {product.sizes.map((sz) => (
              <button
                key={sz}
                onClick={() => setSelectedSize(sz)}
                className={`px-2.5 py-1 rounded-md font-[family-name:var(--font-mono)] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  selectedSize === sz
                    ? 'bg-[#EFE9DE] text-[#12110F]'
                    : 'bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center gap-2">
          <button
            onClick={handleAdd}
            className={`flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
              selectedSizeOutOfStock
                ? 'bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE] border border-[#EFE9DE]/12'
                : added
                ? 'bg-[#4CC38A] text-[#12110F]'
                : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F]'
            }`}
          >
            {selectedSizeOutOfStock ? (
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
            onClick={() => onCustomizeProduct(product, defaultColor)}
            title="Customise this garment in studio"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] text-xs font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer"
          >
            <PenTool className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
            <span className="hidden sm:inline">Customise</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
