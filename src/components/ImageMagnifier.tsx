import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, X } from 'lucide-react';
import { useModalHistory } from '../utils/useModalHistory';

interface ImageMagnifierProps {
  src: string;
  alt: string;
  zoomLevel?: number;
  lensSize?: number;
  className?: string;
}

export const ImageMagnifier: React.FC<ImageMagnifierProps> = ({
  src,
  alt,
  zoomLevel = 2.4,
  lensSize = 150,
  className = '',
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [showLens, setShowLens] = useState(false);
  const [lensPos, setLensPos] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1.6);

  useModalHistory(lightboxOpen, () => setLightboxOpen(false), 'lightbox');

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      setShowLens(false);
      return;
    }
    setLensPos({ x, y, w: rect.width, h: rect.height });
    setShowLens(true);
  };

  return (
    <>
      <div
        className={`relative inline-flex items-center justify-center max-w-full max-h-full select-none cursor-zoom-in group ${className}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setShowLens(false)}
        onClick={() => {
          setLightboxZoom(1.6);
          setLightboxOpen(true);
        }}
        role="button"
        tabIndex={0}
        aria-label={`Zoom ${alt}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setLightboxZoom(1.6);
            setLightboxOpen(true);
          }
        }}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className="w-full max-h-[380px] object-contain rounded-[10px]"
        />

        {/* Desktop hover magnifier loupe */}
        {showLens && lensPos.w > 0 && (
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute rounded-full border-2 border-[#FF4D1A]/80 shadow-[0_8px_28px_rgba(0,0,0,0.65)] z-20"
            style={{
              width: lensSize,
              height: lensSize,
              left: lensPos.x - lensSize / 2,
              top: lensPos.y - lensSize / 2,
              backgroundImage: `url(${src})`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: `${lensPos.w * zoomLevel}px ${lensPos.h * zoomLevel}px`,
              backgroundPosition: `${-(lensPos.x * zoomLevel - lensSize / 2)}px ${-(lensPos.y * zoomLevel - lensSize / 2)}px`,
              backgroundColor: '#12110F',
            }}
          />
        )}

        {/* Subtle zoom hint chip */}
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#12110F]/85 border border-[#EFE9DE]/15 text-[10px] font-medium text-[#EFE9DE] opacity-85 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="w-3 h-3 text-[#FF4D1A]" />
          <span className="hidden md:inline">Hover or tap to zoom</span>
          <span className="md:hidden">Tap to zoom</span>
        </span>
      </div>

      {/* Fullscreen Zoom Lightbox (mobile & desktop) */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] bg-black/92 backdrop-blur-xs flex flex-col overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label={`Zoomed view of ${alt}`}
            onClick={() => setLightboxOpen(false)}
          >
          <div
            className="flex items-center justify-between px-4 py-3 border-b border-[#EFE9DE]/10 bg-[#12110F]/90"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-medium text-[#EFE9DE] truncate pr-4">{alt}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setLightboxZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                className="w-9 h-9 rounded-lg border border-[#EFE9DE]/15 bg-[#1C1A18] text-[#EFE9DE] flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#AAA398] min-w-[40px] text-center tabular-nums">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setLightboxZoom((z) => Math.min(3.5, +(z + 0.5).toFixed(1)))}
                className="w-9 h-9 rounded-lg border border-[#EFE9DE]/15 bg-[#1C1A18] text-[#EFE9DE] flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Close zoom view"
                onClick={() => setLightboxOpen(false)}
                className="w-9 h-9 rounded-lg bg-[#FF4D1A] text-[#12110F] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto overscroll-contain flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={src}
              alt={alt}
              draggable={false}
              className="max-w-none transition-transform duration-200 rounded-xl shadow-2xl"
              style={{
                width: `${lightboxZoom * 100}%`,
                maxWidth: lightboxZoom === 1 ? '100%' : 'none',
                height: 'auto',
                objectFit: 'contain',
              }}
            />
          </div>
          </div>,
          document.body
        )}
    </>
  );
};
