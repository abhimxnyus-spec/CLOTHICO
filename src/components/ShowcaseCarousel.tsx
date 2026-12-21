import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Check,
  ArrowUpRight,
  ArrowLeft,
  RotateCw,
  X,
} from 'lucide-react';
import {
  CLOTHICO_COLORS,
  getProductImages,
  getProductImageForColor,
  getColorPreviewOverlay,
  type Product,
  type ColorOption,
} from '../data/products';
import { ImageMagnifier } from './ImageMagnifier';
import { useModalHistory } from '../utils/useModalHistory';

interface ShowcaseCarouselProps {
  products: Product[];
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
  onOpenProduct: (productId: string) => void;
  onViewAll?: () => void;
}

const SPRING_STIFFNESS = 0.085;
const SPRING_DAMPING = 0.78;

function wrapIndex(index: number, len: number): number {
  if (len <= 0) return 0;
  return ((index % len) + len) % len;
}

function getCircularDiff(index: number, centerPos: number, len: number): number {
  if (len <= 0) return 0;
  let diff = (index - centerPos) % len;
  if (diff > len / 2) diff -= len;
  if (diff < -len / 2) diff += len;
  return diff;
}

function shortWordmark(name: string): string {
  const cleaned = name
    .replace(/heavyweight|hoodie|sweatshirt|double[- ]zipper|zipper|acid[- ]wash|tee|t-shirt|archive|edition/gi, '')
    .trim();
  const firstWord = (cleaned || name).split(/\s+/)[0] || name;
  return firstWord.slice(0, 12).toUpperCase();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(255, 77, 28, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const ShowcaseCarousel: React.FC<ShowcaseCarouselProps> = ({
  products,
  onAddToCart,
  onOpenProduct,
  onViewAll,
}) => {
  const items = useMemo(
    () => products.filter((p) => !p.hidden && getProductImages(p).length > 0),
    [products]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [added, setAdded] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectSide, setInspectSide] = useState<'front' | 'back'>('front');
  const [inspectAdded, setInspectAdded] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordmarkRef = useRef<HTMLHeadingElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const addedTimerRef = useRef<number | null>(null);
  const wheelCooldownRef = useRef(false);
  const startLoopRef = useRef<() => void>(() => {});

  const physicsRef = useRef({
    currentPos: 0,
    targetPos: 0,
    velocity: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartPos: 0,
    lastDragX: 0,
    lastDragTime: 0,
    dragVelocity: 0,
    dragMoved: false,
    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    activeIndex: 0,
  });

  const safeActiveIndex = items.length > 0 ? wrapIndex(activeIndex, items.length) : 0;
  const activeProduct = items[safeActiveIndex];

  const availableColors = useMemo(() => {
    if (!activeProduct) return [CLOTHICO_COLORS[0]];
    const mapped = activeProduct.colors
      .map((id) => CLOTHICO_COLORS.find((c) => c.id === id))
      .filter((c): c is ColorOption => Boolean(c));
    return mapped.length > 0 ? mapped : [CLOTHICO_COLORS[0]];
  }, [activeProduct]);

  const activeColor = useMemo(() => {
    return (
      availableColors.find((c) => c.id === selectedColorId) ?? availableColors[0]
    );
  }, [availableColors, selectedColorId]);

  useEffect(() => {
    if (!activeProduct) return;
    setSelectedColorId(availableColors[0]?.id ?? CLOTHICO_COLORS[0].id);
    setSelectedSize(
      activeProduct.sizes.includes('L')
        ? 'L'
        : activeProduct.sizes[0] ?? 'L'
    );
    setAdded(false);
    setInspectAdded(false);
    setInspectSide('front');
  }, [activeProduct, availableColors]);

  useModalHistory(inspectOpen, () => setInspectOpen(false), 'inspect');

  useEffect(() => {
    if (!inspectOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [inspectOpen]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const syncActiveIndex = useCallback(
    (len: number) => {
      if (len <= 0) return;
      const nextIdx = wrapIndex(Math.round(physicsRef.current.targetPos), len);
      if (nextIdx !== physicsRef.current.activeIndex) {
        physicsRef.current.activeIndex = nextIdx;
        setActiveIndex(nextIdx);
      }
    },
    []
  );

  const goToSlide = useCallback(
    (targetIdx: number) => {
      const len = items.length;
      if (len <= 0) return;
      const currentWrapped = wrapIndex(Math.round(physicsRef.current.targetPos), len);
      const diff = getCircularDiff(targetIdx, currentWrapped, len);
      physicsRef.current.targetPos = Math.round(physicsRef.current.targetPos) + diff;
      syncActiveIndex(len);
      startLoopRef.current();
    },
    [items.length, syncActiveIndex]
  );

  const stepSlide = useCallback(
    (delta: number) => {
      if (items.length <= 0) return;
      physicsRef.current.targetPos = Math.round(physicsRef.current.targetPos) + delta;
      syncActiveIndex(items.length);
      startLoopRef.current();
    },
    [items.length, syncActiveIndex]
  );

  // On-demand spring physics & 3D parallax loop (sleeps when settled to save mobile CPU/battery)
  useEffect(() => {
    const len = items.length;
    if (len === 0) return;

    let rafId = 0;
    let running = false;

    const renderFrame = () => {
      const p = physicsRef.current;

      const vw = window.innerWidth;
      const isMobile = vw < 640;
      const spreadX = isMobile ? vw * 0.68 : vw < 1024 ? 300 : 370;

      if (wordmarkRef.current) {
        wordmarkRef.current.style.transform = `translate3d(${(p.smoothPointerX * -26).toFixed(2)}px, ${(p.smoothPointerY * -14).toFixed(2)}px, 0)`;
      }
      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${(p.smoothPointerX * 22).toFixed(2)}px, ${(p.smoothPointerY * 18).toFixed(2)}px, 0)`;
      }

      for (let idx = 0; idx < len; idx++) {
        const card = cardRefs.current[idx];
        if (!card) continue;

        const diff = getCircularDiff(idx, p.currentPos, len);
        const absDiff = Math.abs(diff);

        if (absDiff > 2.45) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          continue;
        }

        const x = diff * spreadX;
        const z = -Math.pow(absDiff, 1.32) * (isMobile ? 160 : 225);
        const rotateY = diff * (isMobile ? -18 : -24);
        const scale = Math.max(0.62, 1 - absDiff * 0.22);
        const opacity = Math.max(0, 1 - absDiff * 0.52);

        const centerWeight = Math.max(0, 1 - absDiff);
        const pX = isMobile ? 0 : p.smoothPointerX * 12 * centerWeight;
        const pY = isMobile ? 0 : p.smoothPointerY * 8 * centerWeight;
        const pRotY = isMobile ? 0 : p.smoothPointerX * 4.5 * centerWeight;
        const pRotX = isMobile ? 0 : p.smoothPointerY * -3.5 * centerWeight;

        card.style.transform = `translate(-50%, -50%) translate3d(${(x + pX).toFixed(2)}px, ${pY.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${(rotateY + pRotY).toFixed(2)}deg) rotateX(${pRotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(100 - absDiff * 20));
        card.style.pointerEvents = absDiff < 1.35 ? 'auto' : 'none';
      }
    };

    const tick = () => {
      const p = physicsRef.current;

      if (!p.isDragging) {
        const force = (p.targetPos - p.currentPos) * SPRING_STIFFNESS;
        p.velocity = (p.velocity + force) * SPRING_DAMPING;
        p.currentPos += p.velocity;

        if (Math.abs(p.targetPos - p.currentPos) < 0.0008 && Math.abs(p.velocity) < 0.0008) {
          p.currentPos = p.targetPos;
          p.velocity = 0;
        }
      }

      p.smoothPointerX += (p.pointerX - p.smoothPointerX) * 0.07;
      p.smoothPointerY += (p.pointerY - p.smoothPointerY) * 0.07;
      if (Math.abs(p.pointerX - p.smoothPointerX) < 0.001) p.smoothPointerX = p.pointerX;
      if (Math.abs(p.pointerY - p.smoothPointerY) < 0.001) p.smoothPointerY = p.pointerY;

      renderFrame();

      const settled =
        !p.isDragging &&
        p.currentPos === p.targetPos &&
        p.velocity === 0 &&
        p.smoothPointerX === p.pointerX &&
        p.smoothPointerY === p.pointerY;

      if (settled) {
        running = false;
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    startLoopRef.current = startLoop;
    renderFrame();

    const onResize = () => renderFrame();
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      running = false;
      startLoopRef.current = () => {};
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [items.length]);

  // Global drag release / pointer parallax listeners
  useEffect(() => {
    const len = items.length;
    if (len === 0) return;

    const isFinePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;

    const onMouseMove = (e: MouseEvent) => {
      const p = physicsRef.current;
      if (isFinePointer) {
        p.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        p.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
        startLoopRef.current();
      }
      if (!p.isDragging) return;

      const dx = e.clientX - p.dragStartX;
      if (Math.abs(dx) > 6) p.dragMoved = true;

      const sensitivity = window.innerWidth < 640 ? 240 : 350;
      p.currentPos = p.dragStartPos - dx / sensitivity;

      const now = performance.now();
      const dt = Math.max(8, now - p.lastDragTime);
      p.dragVelocity = (p.lastDragX - e.clientX) / dt;
      p.lastDragX = e.clientX;
      p.lastDragTime = now;

      const liveIdx = wrapIndex(Math.round(p.currentPos), len);
      if (liveIdx !== p.activeIndex) {
        p.activeIndex = liveIdx;
        setActiveIndex(liveIdx);
      }
      startLoopRef.current();
    };

    const onDragEnd = () => {
      const p = physicsRef.current;
      if (!p.isDragging) return;
      p.isDragging = false;
      viewportRef.current?.classList.remove('cursor-grabbing');
      const momentum = Math.max(-1.2, Math.min(1.2, p.dragVelocity * 0.45));
      p.targetPos = Math.round(p.currentPos + momentum);
      syncActiveIndex(len);
      startLoopRef.current();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mouseup', onDragEnd);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onDragEnd);
    };
  }, [items.length, syncActiveIndex]);

  const startDrag = (clientX: number) => {
    const p = physicsRef.current;
    p.isDragging = true;
    p.dragMoved = false;
    p.dragStartX = clientX;
    p.dragStartPos = p.currentPos;
    p.lastDragX = clientX;
    p.lastDragTime = performance.now();
    p.dragVelocity = 0;
    p.velocity = 0;
    viewportRef.current?.classList.add('cursor-grabbing');
    startLoopRef.current();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const p = physicsRef.current;
    if (!p.isDragging) return;
    const clientX = e.touches[0].clientX;
    const dx = clientX - p.dragStartX;
    if (Math.abs(dx) > 6) p.dragMoved = true;

    const sensitivity = window.innerWidth < 640 ? 230 : 340;
    p.currentPos = p.dragStartPos - dx / sensitivity;

    const now = performance.now();
    const dt = Math.max(8, now - p.lastDragTime);
    p.dragVelocity = (p.lastDragX - clientX) / dt;
    p.lastDragX = clientX;
    p.lastDragTime = now;

    const liveIdx = wrapIndex(Math.round(p.currentPos), items.length);
    if (liveIdx !== p.activeIndex) {
      p.activeIndex = liveIdx;
      setActiveIndex(liveIdx);
    }
    startLoopRef.current();
  };

  const handleTouchEnd = () => {
    const p = physicsRef.current;
    if (!p.isDragging) return;
    p.isDragging = false;
    const momentum = Math.max(-1.2, Math.min(1.2, p.dragVelocity * 0.45));
    p.targetPos = Math.round(p.currentPos + momentum);
    syncActiveIndex(items.length);
    startLoopRef.current();
  };

  // Native horizontal wheel handler with passive: false so vertical page scroll is never blocked
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaX) < 18 || wheelCooldownRef.current) return;
      e.preventDefault();
      wheelCooldownRef.current = true;
      stepSlide(e.deltaX > 0 ? 1 : -1);
      window.setTimeout(() => {
        wheelCooldownRef.current = false;
      }, 340);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [stepSlide]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepSlide(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepSlide(-1);
    }
  };

  const handleAddClick = () => {
    if (!activeProduct || activeProduct.outOfStock) return;
    if (added) {
      onOpenProduct(activeProduct.id);
      return;
    }
    onAddToCart(activeProduct, selectedSize, activeColor);
    setAdded(true);
    setInspectAdded(true);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
  };

  const handleInspectAdd = () => {
    if (!activeProduct || activeProduct.outOfStock) return;
    if (inspectAdded) {
      setInspectOpen(false);
      onOpenProduct(activeProduct.id);
      return;
    }
    onAddToCart(activeProduct, selectedSize, activeColor);
    setInspectAdded(true);
    setAdded(true);
  };

  const openInspect = () => {
    setInspectSide('front');
    setInspectOpen(true);
  };

  if (!activeProduct) return null;

  const haloHex =
    activeColor?.hex && activeColor.hex.toLowerCase() !== '#111111'
      ? activeColor.hex
      : '#FF4D1C';
  const counterText = `${String(safeActiveIndex + 1).padStart(2, '0')} / ${String(
    items.length
  ).padStart(2, '0')}`;

  return (
    <section
      aria-label="CLOTHICO 3D Product Showcase"
      className="relative overflow-hidden border-t border-[#EFE9DE]/8 py-12 sm:py-16 lg:py-20 select-none"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${hexToRgba(
          haloHex,
          0.16
        )} 0%, #161513 54%, #12110F 100%)`,
        transition: 'background 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Ambient studio halo orb */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div
          ref={haloRef}
          className="h-[52vw] w-[52vw] max-h-[680px] max-w-[680px] rounded-full opacity-90 transition-colors duration-700"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(
              haloHex,
              0.22
            )} 0%, ${hexToRgba(haloHex, 0.08)} 38%, transparent 70%)`,
          }}
        />
      </div>

      {/* Subtle grain overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-between gap-6 sm:gap-8">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.02em] leading-none text-[#EFE9DE]">
            Signature <span className="text-[#D9A441]">Drops.</span>
          </h2>

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE9DE]/15 bg-[#EFE9DE]/[0.05] px-4 py-2 text-xs font-medium text-[#EFE9DE] hover:border-[#FF4D1C]/60 hover:bg-[#FF4D1C]/10 transition cursor-pointer"
            >
              <span>View all drops</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Center 3D Carousel Stage */}
        <div className="relative flex items-center justify-center min-h-[340px] sm:min-h-[420px] lg:min-h-[490px]">
          {/* Giant Kinetic Background Wordmark */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <h2
              ref={wordmarkRef}
              className="font-[family-name:var(--font-display)] font-bold uppercase whitespace-nowrap text-[19vw] sm:text-[15vw] lg:text-[12vw] tracking-[-0.04em] leading-none text-[#EFE9DE]/[0.055] will-change-transform"
            >
              {shortWordmark(activeProduct.name)}
            </h2>
          </div>

          {/* 3D Viewport */}
          <div
            ref={viewportRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="CLOTHICO Listed Products Carousel"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              startDrag(e.clientX);
            }}
            onTouchStart={(e) => {
              if (e.touches.length === 1) startDrag(e.touches[0].clientX);
            }}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative z-10 w-full h-[330px] sm:h-[410px] lg:h-[470px] cursor-grab outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D1C]/50 rounded-2xl"
            style={{
              perspective: '1400px',
              perspectiveOrigin: '50% 48%',
              touchAction: 'pan-y',
            }}
          >
            {items.map((product, idx) => {
              const isCentered = idx === safeActiveIndex;
              const match = isCentered
                ? getProductImageForColor(product, activeColor?.id)
                : { url: getProductImages(product)[0], isExactColorMatch: false };
              const imgUrl = match.url || getProductImages(product)[0];
              const isDefaultColor =
                !isCentered || activeColor?.id === availableColors[0]?.id;
              const tintOverlay = isCentered
                ? getColorPreviewOverlay(
                    activeColor,
                    isDefaultColor,
                    match.isExactColorMatch
                  )
                : null;
              return (
                <div
                  key={product.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (physicsRef.current.dragMoved) return;
                    const diff = getCircularDiff(
                      idx,
                      Math.round(physicsRef.current.targetPos),
                      items.length
                    );
                    if (diff === 0) {
                      openInspect();
                    } else {
                      goToSlide(idx);
                    }
                  }}
                  className="absolute top-1/2 left-1/2 w-[235px] sm:w-[295px] lg:w-[340px] aspect-[4/5] rounded-3xl overflow-hidden border bg-[#1C1816]/90 shadow-[0_28px_60px_rgba(0,0,0,0.55)] will-change-transform flex items-center justify-center cursor-pointer"
                  style={{
                    transformStyle: 'preserve-3d',
                    borderColor: isCentered
                      ? 'rgba(255, 77, 28, 0.42)'
                      : 'rgba(239, 233, 222, 0.12)',
                  }}
                  aria-label={`${product.name} — ₹${product.price}`}
                >
                  <img
                    src={imgUrl}
                    alt={product.name}
                    draggable={false}
                    loading={idx <= 1 || idx === items.length - 1 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="w-full h-full object-contain p-2 pointer-events-none select-none transition-opacity duration-300"
                  />
                  {tintOverlay && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                      style={tintOverlay}
                    />
                  )}
                  {/* Bottom subtle vignette */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#12110F]/70 via-[#12110F]/20 to-transparent" />
                  {/* Minimal GSM / stock badge */}
                  <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-[#12110F]/88 sm:backdrop-blur-md border border-[#EFE9DE]/15 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[#EFE9DE]">
                      {product.gsm}
                    </span>
                    {product.outOfStock && (
                      <span className="rounded-full bg-[#991B1B]/95 sm:backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#F5F2ED]">
                        Out of Stock
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Side Arrows */}
          <button
            type="button"
            onClick={() => stepSlide(-1)}
            aria-label="Previous product"
            className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full border border-[#EFE9DE]/15 bg-[#171412]/70 backdrop-blur-md text-[#EFE9DE] hover:border-[#FF4D1C]/60 hover:bg-[#FF4D1C]/15 transition absolute left-0 lg:left-2 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => stepSlide(1)}
            aria-label="Next product"
            className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full border border-[#EFE9DE]/15 bg-[#171412]/70 backdrop-blur-md text-[#EFE9DE] hover:border-[#FF4D1C]/60 hover:bg-[#FF4D1C]/15 transition absolute right-0 lg:right-2 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Floating E-Commerce HUD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-end pt-5 border-t border-[#EFE9DE]/12">
          {/* Left: Product Identity */}
          <div className="lg:col-span-4 flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between lg:justify-start lg:gap-4">
              <button
                type="button"
                onClick={openInspect}
                className="text-left group cursor-pointer"
              >
                <h3 className="font-[family-name:var(--font-display)] font-medium text-2xl sm:text-3xl tracking-[-0.02em] text-[#EFE9DE] group-hover:text-[#D9A441] transition line-clamp-1">
                  {activeProduct.name}
                </h3>
              </button>
              <span className="text-lg sm:text-xl font-bold text-[#FF4D1C] whitespace-nowrap">
                ₹{activeProduct.price.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#AAA398] line-clamp-1">
              {activeProduct.gsm} · {activeProduct.fabric}
            </p>

            {/* Slide counter + segments + mobile arrows */}
            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-[11px] font-medium tracking-[0.16em] text-[#AAA398] tabular-nums">
                {counterText}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Product slides">
                {items.map((p, idx) => {
                  const active = idx === safeActiveIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show ${p.name}`}
                      onClick={() => goToSlide(idx)}
                      className="h-[3px] rounded-full transition-all duration-300 cursor-pointer"
                      style={{
                        width: active ? '26px' : '10px',
                        backgroundColor: active
                          ? '#FF4D1C'
                          : 'rgba(239, 233, 222, 0.22)',
                      }}
                    />
                  );
                })}
              </div>

              <div className="flex sm:hidden items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => stepSlide(-1)}
                  aria-label="Previous product"
                  className="w-8 h-8 rounded-full border border-[#EFE9DE]/15 bg-[#EFE9DE]/[0.05] flex items-center justify-center text-[#EFE9DE]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSlide(1)}
                  aria-label="Next product"
                  className="w-8 h-8 rounded-full border border-[#EFE9DE]/15 bg-[#EFE9DE]/[0.05] flex items-center justify-center text-[#EFE9DE]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center: Colorways & Sizes */}
          <div className="lg:col-span-5 flex flex-col sm:flex-row items-start sm:items-center justify-between lg:justify-center gap-4 sm:gap-7">
            {/* Color Swatches */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8A847A]">
                Colorway —{' '}
                <span className="text-[#EFE9DE]">{activeColor.name}</span>
              </span>
              <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Select color">
                {availableColors.map((col) => {
                  const isActive = col.id === activeColor.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={col.name}
                      onClick={() => setSelectedColorId(col.id)}
                      className={`relative w-6 h-6 rounded-full border transition cursor-pointer ${
                        isActive
                          ? 'scale-110 border-[#FF4D1C] ring-2 ring-[#FF4D1C]/50 ring-offset-2 ring-offset-[#161513]'
                          : 'border-[#EFE9DE]/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8A847A]">
                  Size
                </span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#D9A441]">
                  {activeProduct.category === 'bags' ? 'Standard' : 'Boxy Fit'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap" role="radiogroup" aria-label="Select size">
                {activeProduct.sizes.map((size) => {
                  const isActive = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[36px] h-9 px-2.5 rounded-full text-[11px] font-semibold transition cursor-pointer border ${
                        isActive
                          ? 'bg-[#EFE9DE] text-[#161513] border-[#EFE9DE]'
                          : 'border-[#EFE9DE]/18 text-[#AAA398] hover:text-[#EFE9DE] hover:border-[#EFE9DE]/40'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Primary CTA */}
          <div className="lg:col-span-3 flex items-center gap-2.5 lg:justify-end">
            <button
              type="button"
              disabled={Boolean(activeProduct.outOfStock)}
              onClick={handleAddClick}
              className={`flex-1 lg:flex-none lg:min-w-[170px] h-12 px-6 rounded-full text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                activeProduct.outOfStock
                  ? 'bg-[#2A2522] text-[#8A847A] border border-[#EFE9DE]/10 cursor-not-allowed'
                  : 'bg-[#FF4D1C] hover:bg-[#E64215] text-[#F5F2ED] cursor-pointer shadow-[0_8px_24px_rgba(255,77,28,0.28)]'
              }`}
            >
              {activeProduct.outOfStock ? (
                <span>Out of stock</span>
              ) : added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Buy now</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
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
              onClick={openInspect}
              aria-label={`Inspect ${activeProduct.name}`}
              title="Preview front & back"
              className="h-12 w-12 shrink-0 rounded-full border border-[#EFE9DE]/18 bg-[#EFE9DE]/[0.05] hover:border-[#D9A441]/70 hover:bg-[#D9A441]/10 text-[#EFE9DE] flex items-center justify-center transition cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Front/Back & Colorway Quick-Inspect Popup (Portaled above Navbar & Reveal transforms) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {inspectOpen && activeProduct && (() => {
              const imgs = getProductImages(activeProduct);
              const colorMatch = getProductImageForColor(activeProduct, activeColor?.id);
              const frontImg = colorMatch.url || imgs[0] || activeProduct.image || '/images/hoodie-essential.jpg';
              const backImg = imgs[1] || frontImg;
              const hasSeparateBack = imgs.length > 1;
              const isDefaultColor = activeColor?.id === availableColors[0]?.id;
              const tintOverlay = getColorPreviewOverlay(
                activeColor,
                isDefaultColor,
                colorMatch.isExactColorMatch
              );
              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setInspectOpen(false)}
                  className="fixed inset-0 z-[120] bg-[#0c0b0a]/85 backdrop-blur-md overflow-y-auto overscroll-contain"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${activeProduct.name} preview`}
                >
                  <div className="min-h-full w-full flex items-center justify-center p-4 sm:p-6">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: 14 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 14 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      onClick={(e) => e.stopPropagation()}
                      className="relative w-full max-w-4xl rounded-3xl bg-[#171412] border border-[#EFE9DE]/14 shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden grid grid-cols-1 md:grid-cols-12"
                    >
                      {/* Close Button (Top Right) */}
                      <button
                        type="button"
                        onClick={() => setInspectOpen(false)}
                        aria-label="Close preview"
                        className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[#12110F]/85 border border-[#EFE9DE]/15 flex items-center justify-center text-[#EFE9DE] hover:border-[#FF4D1C]/60 transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      {/* Left Column: 3D Flip Front/Back Image with Magnifier */}
                      <div className="md:col-span-6 bg-[#12110F] p-5 sm:p-7 flex flex-col items-center justify-center gap-4 border-b md:border-b-0 md:border-r border-[#EFE9DE]/10">
                        <div className="relative w-full max-w-[300px] sm:max-w-[320px] aspect-[3/4] [perspective:1200px]">
                          <motion.div
                            animate={{ rotateY: inspectSide === 'back' ? 180 : 0 }}
                            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            className="relative w-full h-full [transform-style:preserve-3d]"
                          >
                            {/* Front Face */}
                            <div className="absolute inset-0 [backface-visibility:hidden] rounded-2xl overflow-hidden bg-[#161412] border border-[#EFE9DE]/12 shadow-[0_20px_50px_rgba(0,0,0,0.55)] flex items-center justify-center p-2">
                              <ImageMagnifier
                                src={frontImg}
                                alt={`${activeProduct.name} front`}
                                zoomLevel={2.4}
                                lensSize={140}
                                className="w-full h-full"
                              />
                              {tintOverlay && (
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 transition-all duration-300"
                                  style={tintOverlay}
                                />
                              )}
                              <span className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#12110F]/80 border border-[#EFE9DE]/12 text-[10px] font-semibold uppercase tracking-wider text-[#EFE9DE]">
                                Front View{tintOverlay ? ` · ${activeColor.name}` : ''}
                              </span>
                            </div>

                            {/* Back Face */}
                            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl overflow-hidden bg-[#161412] border border-[#EFE9DE]/12 shadow-[0_20px_50px_rgba(0,0,0,0.55)] flex items-center justify-center p-2">
                              <ImageMagnifier
                                src={backImg}
                                alt={`${activeProduct.name} back`}
                                zoomLevel={2.4}
                                lensSize={140}
                                className="w-full h-full"
                              />
                              {tintOverlay && !hasSeparateBack && (
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 transition-all duration-300"
                                  style={tintOverlay}
                                />
                              )}
                              <span className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#12110F]/80 border border-[#EFE9DE]/12 text-[10px] font-semibold uppercase tracking-wider text-[#FF4D1C]">
                                {hasSeparateBack ? 'Back View' : 'Studio View'}
                              </span>
                            </div>
                          </motion.div>
                        </div>

                        {/* Front / Back Toggle under image */}
                        <div className="inline-flex items-center p-1 rounded-full bg-[#1C1A18] border border-[#EFE9DE]/12">
                          <button
                            type="button"
                            onClick={() => setInspectSide('front')}
                            className={`px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                              inspectSide === 'front'
                                ? 'bg-[#EFE9DE] text-[#12110F]'
                                : 'text-[#8A847A] hover:text-[#EFE9DE]'
                            }`}
                          >
                            Front
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectSide('back')}
                            className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                              inspectSide === 'back'
                                ? 'bg-[#EFE9DE] text-[#12110F]'
                                : 'text-[#8A847A] hover:text-[#EFE9DE]'
                            }`}
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Back</span>
                          </button>
                        </div>
                      </div>

                      {/* Right Column: Name, Color Options, Price, Sizes, Add to Bag */}
                      <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                        <div className="space-y-5 pr-8">
                          {/* Back pill + GSM badge */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectOpen(false)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C1A18] border border-[#EFE9DE]/12 text-[11px] font-medium text-[#AAA398] hover:text-[#EFE9DE] transition cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                              <span>Back</span>
                            </button>
                            <span className="px-2.5 py-1 rounded-full bg-[#241611] border border-[#5A2D1E] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#E09B7A]">
                              {activeProduct.gsm}
                            </span>
                            {activeProduct.outOfStock && (
                              <span className="px-2.5 py-1 rounded-full bg-[#991B1B]/90 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#F5F2ED]">
                                Out of stock
                              </span>
                            )}
                          </div>

                          {/* Product Name & Price */}
                          <div>
                            <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-[#F5F2ED] leading-tight">
                              {activeProduct.name}
                            </h3>
                            <div className="flex items-baseline gap-3 mt-2">
                              <span className="text-2xl font-bold text-[#FF4D1C] tabular-nums">
                                ₹{activeProduct.price.toLocaleString('en-IN')}
                              </span>
                              <span className="text-xs text-[#AAA398]">
                                {activeProduct.fabric}
                              </span>
                            </div>
                          </div>

                          {/* Colorway Swatches */}
                          {availableColors.length > 0 && (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A847A]">
                                  Colorways
                                </span>
                                <span className="text-xs font-medium text-[#EFE9DE]">
                                  {activeColor.name}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                {availableColors.map((col, idx) => {
                                  const isActive = col.id === activeColor.id;
                                  return (
                                    <button
                                      key={col.id}
                                      type="button"
                                      onClick={() => setSelectedColorId(col.id)}
                                      title={col.name}
                                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                                        isActive
                                          ? 'border-[#FF4D1C] bg-[#1F1A17] text-[#F5F2ED]'
                                          : 'border-[#EFE9DE]/14 bg-[#1C1A18] text-[#B8B2AB] hover:border-[#EFE9DE]/35'
                                      }`}
                                    >
                                      <span
                                        className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                                        style={{ backgroundColor: col.hex }}
                                      />
                                      <span className="text-xs font-medium whitespace-nowrap">
                                        {col.name}
                                      </span>
                                      <span className="text-[10px] text-[#8A847A]">
                                        0{idx + 1}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Size Selector */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A847A]">
                                Size
                              </span>
                              <span className="text-[11px] text-[#D9A441]">
                                {activeProduct.category === 'bags' ? 'Standard' : 'Boxy Fit'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {activeProduct.sizes.map((sz) => {
                                const active = selectedSize === sz;
                                return (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() => {
                                      setSelectedSize(sz);
                                      setInspectAdded(false);
                                      setAdded(false);
                                    }}
                                    className={`min-w-[44px] h-10 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                      active
                                        ? 'bg-[#F5F2ED] text-[#12110F] border-[#F5F2ED]'
                                        : 'bg-[#1C1A18] text-[#AAA398] border-[#EFE9DE]/14 hover:border-[#EFE9DE]/35'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Bottom Action: Add to bag -> Buy now on 2nd click */}
                        <div className="pt-4 border-t border-[#EFE9DE]/10 flex flex-col gap-2.5">
                          <button
                            type="button"
                            onClick={handleInspectAdd}
                            disabled={Boolean(activeProduct.outOfStock)}
                            className={`w-full h-12 px-6 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition ${
                              activeProduct.outOfStock
                                ? 'bg-[#262421] text-[#8A847A] cursor-not-allowed'
                                : inspectAdded
                                  ? 'bg-[#34D399] hover:bg-[#2ec48d] text-[#12110F] cursor-pointer'
                                  : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#F5F2ED] cursor-pointer shadow-[0_10px_28px_rgba(255,77,28,0.28)]'
                            }`}
                          >
                            {activeProduct.outOfStock ? (
                              <span>Out of stock</span>
                            ) : inspectAdded ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Added · Click again to Buy now</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-4 h-4" />
                                <span>Add to bag</span>
                              </>
                            )}
                          </button>
                          <p className="text-[11px] text-center text-[#8A847A]">
                            Hover or tap image to zoom · Use Front / Back toggle to flip
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};
