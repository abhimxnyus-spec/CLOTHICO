import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1] as const;

export interface RadialCarouselItem {
  id: string | number;
  url: string;
  title: string;
  subtitle?: string;
  price?: number;
}

interface RadialCarouselProps {
  items: RadialCarouselItem[];
  radius?: number;
  thumbnailSize?: number;
  centerSize?: number;
  onCenterClick?: (item: RadialCarouselItem) => void;
}

export const RadialCarousel: React.FC<RadialCarouselProps> = ({
  items,
  radius = 250,
  thumbnailSize = 110,
  centerSize = 350,
  onCenterClick,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const activeItem = items[activeIndex];
  const stepAngle = (2 * Math.PI) / items.length;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full flex flex-col items-center justify-center select-none"
    >
      {/* Desktop / Tablet Radial Orbit Stage */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: `min(100%, ${radius * 2 + thumbnailSize + 32}px)`,
          height: `${radius * 2 + thumbnailSize + 24}px`,
        }}
      >
        {/* Subtle Orbital Track Ring */}
        <div
          className="absolute rounded-full border border-[#EFE9DE]/8 pointer-events-none hidden sm:block"
          style={{
            width: `${radius * 2}px`,
            height: `${radius * 2}px`,
          }}
        />

        {/* Orbiting Thumbnails */}
        <div className="hidden sm:block absolute inset-0">
          {items.map((item, idx) => {
            const offset = idx - activeIndex;
            const angle = offset * stepAngle - Math.PI / 2;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const isActive = idx === activeIndex;

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                animate={{
                  x,
                  y,
                  scale: isActive ? 1.08 : 0.92,
                  opacity: isActive ? 1 : 0.7,
                }}
                transition={{ duration: 0.45, ease: EASE }}
                style={{
                  width: `${thumbnailSize}px`,
                  height: `${thumbnailSize}px`,
                  left: '50%',
                  top: '50%',
                  marginLeft: `-${thumbnailSize / 2}px`,
                  marginTop: `-${thumbnailSize / 2}px`,
                }}
                aria-label={`Select ${item.title}`}
                className={`absolute rounded-[12px] overflow-hidden border transition-colors duration-150 cursor-pointer bg-[#12110F] ${
                  isActive
                    ? 'border-[#FF4D1C] z-20'
                    : 'border-[#EFE9DE]/12 hover:border-[#EFE9DE]/35 z-10'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </motion.button>
            );
          })}
        </div>

        {/* Center Featured Showcase */}
        <div
          className="relative z-30 rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/12 overflow-hidden flex flex-col justify-between"
          style={{
            width: `min(84vw, ${centerSize}px)`,
            height: `min(84vw, ${centerSize}px)`,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25, ease: EASE }}
              onClick={() => onCenterClick?.(activeItem)}
              className={`relative w-full h-full bg-[#12110F] ${
                onCenterClick ? 'cursor-pointer group' : ''
              }`}
            >
              <img
                src={activeItem.url}
                alt={activeItem.title}
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#12110F] via-[#12110F]/85 to-transparent flex items-end justify-between gap-3">
                <div>
                  <div className="font-[family-name:var(--font-display)] font-medium text-sm sm:text-base text-[#EFE9DE] leading-snug">
                    {activeItem.title}
                  </div>
                  {activeItem.subtitle && (
                    <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398] mt-0.5">
                      {activeItem.subtitle}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeItem.price && (
                    <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs font-medium text-[#EFE9DE] px-2 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10">
                      ₹{activeItem.price.toLocaleString('en-IN')}
                    </span>
                  )}
                  {onCenterClick && (
                    <span className="w-8 h-8 rounded-lg bg-[#FF4D1C] text-[#12110F] inline-flex items-center justify-center">
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls & Mobile Thumbnails */}
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous drop"
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-[#EFE9DE] transition-colors duration-150 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs text-[#AAA398]">
          {activeIndex + 1} / {items.length}
        </span>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next drop"
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-[#EFE9DE] transition-colors duration-150 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
