import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ShoppingBag,
  Check,
  Copy,
  Bell,
  PenTool,
  Shirt,
  Sparkles,
  Truck,
  MessageCircle,
  Heart,
  Eye,
} from 'lucide-react';
import {
  BRAND_INFO,
  CLOTHICO_COLORS,
  getStoredProducts,
  type Product,
  type ColorOption,
} from '../data/products';
import {
  addRestockAlert,
  getWishlistIds,
  toggleWishlistId,
} from '../utils/storeExtras';
import { InstagramIcon } from './ClothicoLogo';
import { type AppRoute } from '../App';

// 1. Kinetic Marquee / Drop Ticker
export const DropMarquee: React.FC = () => {
  const items = [
    '450 GSM GERMAN COTTON',
    'BUILT IN RANIBAGH, JAMMU',
    'CODE: JAMMU10 FOR 10% OFF',
    'CUSTOM DOGRA & MAHAKAL PRINTS',
    '3–5 DAY DISPATCH',
    'FREE SHIPPING ABOVE ₹1,999',
  ];

  return (
    <div className="w-full overflow-hidden border-y border-[#EFE9DE]/8 bg-[#12110F] py-3 select-none">
      <motion.div
        className="flex w-max items-center gap-8 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
      >
        {[...items, ...items].map((text, idx) => (
          <div key={idx} className="flex items-center gap-8">
            <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.16em] text-[#AAA398] uppercase">
              {text}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          </div>
        ))}
      </motion.div>
    </div>
  );
};

// 2. Bestsellers Grid (Top 4 Drops)
interface BestsellersStripProps {
  onNavigate: (to: AppRoute) => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onQuickView: (product: Product, color: ColorOption) => void;
}

export const BestsellersStrip: React.FC<BestsellersStripProps> = ({
  onNavigate,
  onAddToCart,
  onQuickView,
}) => {
  const [products, setProducts] = useState<Product[]>(() =>
    getStoredProducts().slice(0, 4)
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlistIds());
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setProducts(getStoredProducts().slice(0, 4));
    const syncWish = () => setWishlistIds(getWishlistIds());
    window.addEventListener('clothico-products-updated', sync);
    window.addEventListener('clothico-wishlist-updated', syncWish);
    return () => {
      window.removeEventListener('clothico-products-updated', sync);
      window.removeEventListener('clothico-wishlist-updated', syncWish);
    };
  }, []);

  return (
    <section className="py-20 bg-[#161513] border-t border-[#EFE9DE]/8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C] uppercase tracking-wider mb-2">
              Top picks · Ready to order
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Bestsellers &amp; new drops
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/drops')}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#EFE9DE] hover:text-[#FF4D1C] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>View all drops</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const defaultColor =
              CLOTHICO_COLORS.find((c) => c.id === product.colors[0]) ??
              CLOTHICO_COLORS[0];
            const defaultSize = product.sizes.includes('L')
              ? 'L'
              : product.sizes[0] ?? 'L';
            const saved = wishlistIds.includes(product.id);
            const justAdded = addedId === product.id;

            return (
              <article
                key={product.id}
                className="group rounded-[16px] bg-[#1C1A18] border border-[#EFE9DE]/8 hover:border-[#EFE9DE]/20 overflow-hidden flex flex-col transition-colors"
              >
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
                  className="relative w-full aspect-[4/5] shrink-0 bg-[#12110F] overflow-hidden cursor-pointer border-b border-[#EFE9DE]/6"
                >
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8A847A]">
                      <Shirt className="w-10 h-10" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#12110F]/85 border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[10px] text-[#EFE9DE]">
                        {product.gsm}
                      </span>
                      {product.outOfStock && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-600/90 border border-rose-400/30 font-[family-name:var(--font-mono)] text-[10px] font-medium text-white">
                          Out of Stock
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setWishlistIds(toggleWishlistId(product.id));
                      }}
                      aria-label={`Save ${product.name}`}
                      className={`w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer ${
                        saved
                          ? 'bg-[#FF4D1C]/20 border-[#FF4D1C]/40 text-[#FF4D1C]'
                          : 'bg-[#12110F]/80 border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE]'
                      }`}
                    >
                      <Heart
                        className="w-3.5 h-3.5"
                        fill={saved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-[family-name:var(--font-display)] text-sm font-medium text-[#EFE9DE] line-clamp-1">
                        {product.name}
                      </h3>
                      <span className="font-[family-name:var(--font-mono)] text-sm font-medium text-[#FF4D1C] shrink-0">
                        ₹{product.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-xs text-[#8A847A] mt-0.5 line-clamp-1">
                      {product.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(product.outOfStock)}
                      onClick={() => {
                        if (product.outOfStock) return;
                        onAddToCart(product, defaultSize, defaultColor);
                        setAddedId(product.id);
                        setTimeout(() => setAddedId(null), 1300);
                      }}
                      className={`flex-1 h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                        product.outOfStock
                          ? 'bg-[#262421] text-[#8A847A] border border-[#EFE9DE]/10 cursor-not-allowed'
                          : justAdded
                          ? 'bg-[#4CC38A] text-[#12110F] cursor-pointer'
                          : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] cursor-pointer'
                      }`}
                    >
                      {product.outOfStock ? (
                        <span>Out of Stock</span>
                      ) : justAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Quick add ({defaultSize})</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickView(product, defaultColor)}
                      title="Quick view"
                      className="h-9 w-9 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#AAA398] hover:text-[#EFE9DE] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// 3. 3-Step "How Custom Studio Works" Banner
export const CustomStudioSteps: React.FC<{ onNavigate: (to: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const steps = [
    {
      num: '01',
      icon: Shirt,
      image: '/images/step-blank.jpg',
      title: 'Pick blank & GSM',
      desc: 'Choose from 400–450 GSM German cotton hoodies, double zippers, boxy acid-wash, or oversized tees.',
    },
    {
      num: '02',
      icon: Sparkles,
      image: '/images/step-print.jpg',
      title: 'Add print or artwork',
      desc: 'Select Dogra pride, Mahakal calligraphy, or upload your own high-resolution graphic or photo.',
    },
    {
      num: '03',
      icon: Truck,
      image: '/images/step-dispatch.jpg',
      title: 'Cured & dispatched',
      desc: 'Printed fresh at our Ranibagh, Jammu studio and dispatched pan-India within 3–5 business days.',
    },
  ];

  return (
    <section className="py-20 bg-[#12110F] border-t border-[#EFE9DE]/8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
              Made-to-order workflow
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              How Custom Studio works
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/studio')}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] px-5 text-xs font-medium text-[#12110F] transition-colors cursor-pointer self-start md:self-auto"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Launch Custom Studio</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="group relative overflow-hidden p-6 min-h-[240px] rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/10 flex flex-col justify-between gap-4"
              >
                <img
                  src={s.image}
                  alt={s.title}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-45 group-hover:opacity-55 group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12110F] via-[#12110F]/75 to-[#12110F]/35 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#FF4D1C] bg-[#12110F]/85 border border-[#EFE9DE]/10 px-2.5 py-1 rounded-md sm:backdrop-blur-xs">
                    STEP {s.num}
                  </span>
                  <div className="w-9 h-9 rounded-lg bg-[#12110F]/85 border border-[#EFE9DE]/12 flex items-center justify-center text-[#EFE9DE] sm:backdrop-blur-xs">
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="relative z-10">
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-medium text-[#EFE9DE]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[#D6CFC2] leading-relaxed mt-1.5">
                    {s.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// 4. Next Drop Countdown + Promo Strip
export const DropCountdownBanner: React.FC = () => {
  const [secondsLeft, setSecondsLeft] = useState(
    3 * 86400 + 14 * 3600 + 28 * 60 + 42
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [notifyContact, setNotifyContact] = useState('');
  const [notifySaved, setNotifySaved] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 3 * 86400));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  const handleNotify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyContact.trim()) return;
    addRestockAlert({
      productId: 'next-winter-drop',
      productName: 'Limited Winter Acid-Wash Drop',
      size: 'ALL',
      contact: notifyContact.trim(),
    });
    setNotifySaved(true);
    setNotifyContact('');
  };

  return (
    <section className="py-16 bg-[#161513] border-t border-[#EFE9DE]/8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="rounded-[20px] bg-gradient-to-br from-[#1C1A18] to-[#12110F] border border-[#EFE9DE]/10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4D1C]/15 border border-[#FF4D1C]/30 font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C]">
              NEXT LIMITED DROP · WINTER 450 GSM
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-medium text-[#EFE9DE]">
              Unlock early drop access &amp; instant promo codes
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {[
                { code: 'JAMMU10', label: '10% OFF ₹999+' },
                { code: 'FIRSTDROP', label: '₹150 OFF ₹1,199+' },
              ].map((cpn) => (
                <button
                  key={cpn.code}
                  type="button"
                  onClick={() => copyCode(cpn.code)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 hover:border-[#FF4D1C]/50 text-xs cursor-pointer transition-colors"
                >
                  <span className="font-[family-name:var(--font-mono)] font-semibold text-[#FF4D1C]">
                    {cpn.code}
                  </span>
                  <span className="text-[#8A847A]">{cpn.label}</span>
                  {copiedCode === cpn.code ? (
                    <Check className="w-3.5 h-3.5 text-[#4CC38A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#AAA398]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-4 gap-2.5 text-center">
              {[
                { val: days, label: 'Days' },
                { val: hours, label: 'Hrs' },
                { val: mins, label: 'Min' },
                { val: secs, label: 'Sec' },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="p-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/8"
                >
                  <div className="font-[family-name:var(--font-mono)] text-xl sm:text-2xl font-semibold text-[#EFE9DE] tabular-nums">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A] uppercase mt-0.5">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>

            {notifySaved ? (
              <p className="text-xs text-[#4CC38A] font-medium">
                You’re on the early drop list! We’ll ping you before launch.
              </p>
            ) : (
              <form onSubmit={handleNotify} className="flex gap-2">
                <input
                  type="text"
                  value={notifyContact}
                  onChange={(e) => setNotifyContact(e.target.value)}
                  placeholder="WhatsApp number or email for drop alert"
                  required
                  className="flex-1 h-10 px-3.5 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE] placeholder:text-[#8A847A] focus:outline-none focus:border-[#FF4D1C]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notify me</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

// 5. Instagram @cl_othico Lookbook Strip
export const InstagramLookbookStrip: React.FC = () => {
  const tiles = [
    {
      img: '/images/seen-exhibition-1.jpg',
      caption: 'Dogri Tees & Rack · Akhnoor Exhibition',
      href: 'https://www.instagram.com/p/DZF0TLhGDPE/?img_index=1',
    },
    {
      img: '/images/seen-exhibition-2.jpg',
      caption: 'Graphic Tees Showcase · Jammu',
      href: 'https://www.instagram.com/p/DZF0TLhGDPE/?img_index=2',
    },
    {
      img: '/images/seen-exhibition-3.jpg',
      caption: 'CLOTHICO Live Stall · Wear The Change',
      href: 'https://www.instagram.com/p/DZF0TLhGDPE/?img_index=3',
    },
    {
      img: '/images/seen-exhibition-4.jpg',
      caption: 'Custom Print Stack · Exhibition Drop',
      href: 'https://www.instagram.com/p/DZF0TLhGDPE/?img_index=4',
    },
  ];

  return (
    <section className="py-20 bg-[#12110F] border-t border-[#EFE9DE]/8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
              Community &amp; reels
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Seen on {BRAND_INFO.handle}
            </h2>
          </div>
          <a
            href={BRAND_INFO.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#EFE9DE]/14 bg-[#1C1A18] hover:bg-[#262421] px-4 text-xs font-medium text-[#EFE9DE] transition-colors self-start sm:self-auto"
          >
            <InstagramIcon className="w-4 h-4 text-[#FF4D1C]" />
            <span>Follow {BRAND_INFO.handle}</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tiles.map((tile, idx) => (
            <a
              key={idx}
              href={tile.href}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-video rounded-2xl overflow-hidden bg-[#1C1A18] border border-[#EFE9DE]/8"
            >
              <img
                src={tile.img}
                alt={tile.caption}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#12110F] via-[#12110F]/65 to-transparent">
                <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#EFE9DE] truncate">
                  {tile.caption}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

// 6. Floating WhatsApp Quick-Help Button
export const FloatingWhatsAppButton: React.FC = () => {
  return (
    <a
      href={`https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(
        'Hi CLOTHICO! I need help with sizing / custom hoodie order.'
      )}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 sm:right-5 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-11 px-0 sm:px-4 rounded-full bg-[#4CC38A] hover:bg-[#3eb07a] text-[#12110F] font-medium text-xs shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.97]"
    >
      <MessageCircle className="w-4 h-4" strokeWidth={2} />
      <span className="hidden sm:inline">WhatsApp help</span>
    </a>
  );
};
