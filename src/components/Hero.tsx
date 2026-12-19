import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { ArrowRight, PenTool, MapPin, Layers, Tag, Truck, Sparkles, X } from 'lucide-react';
import { type AppRoute } from '../App';
import { InstagramIcon } from './ClothicoLogo';
import {
  FEATURE_PROCESS_STEPS,
  getLiveFeaturedSubmissions,
  type FeatureSubmission,
} from './FeatureYourselfSection';

const EASE = [0.22, 1, 0.36, 1] as const;

interface HeroSlide {
  id: string;
  image: string;
  title: string;
  isFeatured?: boolean;
  customerName?: string;
  handle?: string;
  productName?: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'lookbook',
    image: '/images/hero-streetwear.jpg',
    title: 'German Cotton Heavyweight',
  },
  {
    id: 'dogra',
    image: '/images/hoodie-dogra.jpg',
    title: 'Jammu De Dogre 450 GSM',
  },
  {
    id: 'zipper',
    image: '/images/hoodie-zipper.jpg',
    title: 'Double Zipper Boxy Fit',
  },
  {
    id: 'acid',
    image: '/images/hoodie-acidwash.jpg',
    title: 'Boxy Fit Acid Wash',
  },
];

const contentContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.08,
      staggerChildren: 0.08,
    },
  },
};

const contentItem: Variants = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.55, ease: EASE },
  },
};

interface HeroProps {
  onNavigate: (to: AppRoute) => void;
}

export const Hero: React.FC<HeroProps> = ({ onNavigate }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [featuredList, setFeaturedList] = useState<FeatureSubmission[]>(() =>
    getLiveFeaturedSubmissions()
  );
  const [showFeatureProcess, setShowFeatureProcess] = useState(false);

  useEffect(() => {
    const syncFeatured = () => setFeaturedList(getLiveFeaturedSubmissions());
    window.addEventListener('storage', syncFeatured);
    window.addEventListener('clothico-featured-updated', syncFeatured);
    return () => {
      window.removeEventListener('storage', syncFeatured);
      window.removeEventListener('clothico-featured-updated', syncFeatured);
    };
  }, []);

  useEffect(() => {
    if (!showFeatureProcess) return;
    const prevOverflow = document.body.style.overflow;
    const prevTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowFeatureProcess(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.touchAction = prevTouchAction;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showFeatureProcess]);

  const slides = useMemo<HeroSlide[]>(() => {
    const featuredSlides: HeroSlide[] = featuredList.map((sub) => ({
      id: `featured-${sub.id}`,
      image: sub.photoDataUrl,
      title: sub.name,
      isFeatured: true,
      customerName: sub.name,
      handle: sub.handle.startsWith('@') ? sub.handle : `@${sub.handle}`,
      productName: sub.productName,
    }));
    return featuredSlides.length > 0 ? featuredSlides : HERO_SLIDES.slice(0, 1);
  }, [featuredList]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const safeIndex = activeSlide % slides.length;
  const current = slides[safeIndex];

  return (
    <section className="relative isolate w-full overflow-hidden bg-[#161513] text-[#EFE9DE] pt-24 pb-12 sm:pt-32 sm:pb-20">
      {/* Editorial Hoodie Studio Backdrop + Subtle Grid */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <img
          src="/images/hero-streetwear.jpg"
          alt=""
          className="h-full w-full object-cover object-center opacity-[0.28] scale-[1.02]"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(239,233,222,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(239,233,222,0.03)_1px,transparent_1px)] bg-[size:64px_64px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#161513]/95 via-[#161513]/78 to-[#161513]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161513] via-transparent to-[#161513]/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_40%,rgba(255,77,28,0.14),transparent_58%)]" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT: Editorial Copy & Actions */}
          <motion.div
            variants={contentContainer}
            initial="hidden"
            animate="visible"
            className="lg:col-span-6"
          >
            {/* Top Eyebrow Pills */}
            <motion.div
              variants={contentItem}
              className="flex flex-wrap items-center gap-2 mb-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#EFE9DE]/14 bg-[#12110F]/85 backdrop-blur-sm px-3.5 py-1.5 font-[family-name:var(--font-mono)] text-[11px] tracking-wide text-[#EFE9DE]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                <span>RANIBAGH, JAMMU</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4D1C]/30 bg-[#FF4D1C]/10 px-3 py-1.5 font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C]">
                <MapPin className="w-3 h-3" strokeWidth={1.75} />
                <span>SAME-DAY PICKUP</span>
              </span>
            </motion.div>

            {/* Editorial Display Headline */}
            <motion.h1
              variants={contentItem}
              className="font-[family-name:var(--font-display)] text-[clamp(2.85rem,5.2vw,4.75rem)] leading-[1.01] font-semibold tracking-[-0.03em] text-[#EFE9DE]"
            >
              Wear the change.
              <span className="block mt-1.5 text-[#AAA398] font-medium">
                Built in{' '}
                <span className="text-[#FF4D1C] italic font-semibold">
                  Jammu.
                </span>
              </span>
            </motion.h1>

            {/* Concise Subcopy */}
            <motion.p
              variants={contentItem}
              className="mt-5 max-w-lg text-base sm:text-[17px] leading-relaxed text-[#C7C0B5]"
            >
              400–450 GSM German cotton hoodies, double zippers, boxy acid-wash blanks &amp; custom Dogra / Mahakal prints made to order.
            </motion.p>

            {/* Action Buttons */}
            <motion.div
              variants={contentItem}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <motion.a
                href="/drops"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/drops');
                }}
                whileTap={{ scale: 0.97 }}
                className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-[#FF4D1C] hover:bg-[#e54317] px-6 text-sm font-semibold text-[#12110F] shadow-[0_8px_28px_rgba(255,77,28,0.28)] transition-all duration-150 cursor-pointer"
              >
                <span>Explore collection</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </motion.a>

              <motion.a
                href="/studio"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/studio');
                }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#EFE9DE]/16 bg-[#12110F]/80 backdrop-blur-sm hover:bg-[#1C1A18] hover:border-[#EFE9DE]/30 px-6 text-sm font-medium text-[#EFE9DE] transition-colors duration-150 cursor-pointer"
              >
                <PenTool className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.75} />
                <span>Custom studio</span>
              </motion.a>
            </motion.div>

            {/* Unified Glassmorphic Spec Strip */}
            <motion.div
              variants={contentItem}
              className="mt-9 max-w-xl rounded-2xl border border-[#EFE9DE]/12 bg-[#12110F]/80 backdrop-blur-md grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EFE9DE]/10 overflow-hidden"
            >
              <div className="p-4 flex items-center gap-3 hover:bg-[#EFE9DE]/[0.03] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[#FF4D1C]/12 border border-[#FF4D1C]/25 flex items-center justify-center text-[#FF4D1C] shrink-0">
                  <Layers className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="font-[family-name:var(--font-sans)] text-[10px] font-medium uppercase tracking-[0.1em] text-[#8A847A]">
                    German Cotton
                  </div>
                  <div className="font-[family-name:var(--font-sans)] text-[15px] font-semibold tracking-tight text-[#EFE9DE] mt-0.5">
                    400–450 GSM
                  </div>
                </div>
              </div>

              <div className="p-4 flex items-center gap-3 hover:bg-[#EFE9DE]/[0.03] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[#FF4D1C]/12 border border-[#FF4D1C]/25 flex items-center justify-center text-[#FF4D1C] shrink-0">
                  <Tag className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="font-[family-name:var(--font-sans)] text-[10px] font-medium uppercase tracking-[0.1em] text-[#8A847A]">
                    Drops From
                  </div>
                  <div className="font-[family-name:var(--font-sans)] text-[15px] font-semibold tracking-tight text-[#EFE9DE] mt-0.5">
                    ₹599 – ₹1,200
                  </div>
                </div>
              </div>

              <div className="p-4 flex items-center gap-3 hover:bg-[#EFE9DE]/[0.03] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[#FF4D1C]/12 border border-[#FF4D1C]/25 flex items-center justify-center text-[#FF4D1C] shrink-0">
                  <Truck className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="font-[family-name:var(--font-sans)] text-[10px] font-medium uppercase tracking-[0.1em] text-[#8A847A]">
                    Fast Dispatch
                  </div>
                  <div className="font-[family-name:var(--font-sans)] text-[15px] font-semibold tracking-tight text-[#EFE9DE] mt-0.5">
                    3–5 Days
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* RIGHT: Crisp Full-Clarity Lookbook & Hoodie Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15, ease: EASE }}
            className="lg:col-span-6"
          >
            <div className="flex items-center justify-end mb-3">
              <button
                type="button"
                onClick={() => setShowFeatureProcess(true)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1C1A18]/85 hover:bg-[#262421] border border-[#EFE9DE]/12 hover:border-[#FF4D1C]/50 backdrop-blur-sm transition-all cursor-pointer group shadow-sm"
              >
                <span className="w-5 h-5 rounded-full bg-[#FF4D1C]/15 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3 h-3 text-[#FF4D1C]" strokeWidth={1.9} />
                </span>
                <span className="text-[12px] font-medium text-[#EFE9DE] tracking-[-0.01em]">
                  Wanna get featured here?
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#8A847A] group-hover:text-[#FF4D1C] group-hover:translate-x-0.5 transition-all"
                  strokeWidth={1.9}
                />
              </button>
            </div>
            <div className="relative rounded-[20px] bg-[#12110F] border border-[#EFE9DE]/10 overflow-hidden">
              <div className="relative aspect-[4/4.3] sm:aspect-[4/4] w-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={current.id}
                    src={current.image}
                    alt={current.title}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className={`h-full w-full object-cover ${
                      current.isFeatured ? 'object-top' : 'object-center'
                    }`}
                  />
                </AnimatePresence>

                {/* Top-left Featured badge ONLY on approved customer featured slides */}
                {current.isFeatured && (
                  <div className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#FF4D1C] px-3 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[#12110F] shadow-md">
                    Featured
                  </div>
                )}

                {/* Subtle bottom gradient only for caption readability */}
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#12110F] via-[#12110F]/70 to-transparent pointer-events-none" />

                {/* Bottom Caption & Slide Switcher */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    {current.isFeatured ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-[family-name:var(--font-display)] text-base sm:text-lg font-medium text-[#EFE9DE]">
                            {current.customerName}
                          </span>
                          {current.handle && (
                            <a
                              href={`https://www.instagram.com/${current.handle.replace(/^@/, '')}/`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Instagram ${current.handle}`}
                              title={current.handle}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#1C1A18]/90 border border-[#EFE9DE]/15 text-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#12110F] transition-colors"
                            >
                              <InstagramIcon className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {current.productName && (
                          <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398] mt-0.5 truncate">
                            {current.productName}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="font-[family-name:var(--font-display)] text-base sm:text-lg font-medium text-[#EFE9DE]">
                          {current.title}
                        </div>
                        <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398] mt-0.5">
                          Available in S – XXL · Customisable
                        </div>
                      </>
                    )}
                  </div>

                  {/* Thumbnail Dots */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {slides.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveSlide(idx)}
                        aria-label={
                          slide.isFeatured
                            ? `Show Featured: ${slide.customerName}`
                            : `Show ${slide.title}`
                        }
                        className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                          safeIndex === idx
                            ? 'w-6 bg-[#FF4D1C]'
                            : 'w-2 bg-[#EFE9DE]/35 hover:bg-[#EFE9DE]/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* How to get featured modal */}
      <AnimatePresence>
        {showFeatureProcess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFeatureProcess(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-hidden overscroll-contain touch-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto overscroll-contain touch-pan-y rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/12 p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-[#FF4D1C] mb-1">
                    Get Featured · 3–7 Days Live
                  </p>
                  <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#EFE9DE]">
                    How to get featured here
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFeatureProcess(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-[#AAA398] hover:text-[#EFE9DE] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                {FEATURE_PROCESS_STEPS.map(({ step, title, desc, icon: Icon }) => (
                  <div
                    key={step}
                    className="rounded-xl bg-[#161513] border border-[#EFE9DE]/8 p-3.5 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#FF4D1C]/12 border border-[#FF4D1C]/25 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.7} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                        Step {step}
                      </p>
                      <h4 className="text-sm font-semibold text-[#EFE9DE] leading-snug">{title}</h4>
                      <p className="text-xs text-[#AAA398] mt-0.5 leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFeatureProcess(false)}
                  className="h-10 px-4 rounded-xl border border-[#EFE9DE]/12 text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeatureProcess(false);
                    onNavigate('/feature');
                  }}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-semibold cursor-pointer"
                >
                  <span>Submit your photo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
