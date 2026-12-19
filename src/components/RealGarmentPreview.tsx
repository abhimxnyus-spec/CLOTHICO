import React, { useRef, useState } from 'react';
import { PRINT_THEMES, type ColorOption, type GarmentType, type PrintThemeId } from '../data/products';

export interface PrintTransform {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  scale: number; // multiplier 0.4..2.2
  rotation: number; // degrees -180..180
}

export function getDefaultPrintTransform(
  garmentType: GarmentType = 'hoodie',
  placement: 'Back Print' | 'Front Chest' | 'Front & Back' = 'Back Print',
  view: 'front' | 'back' = 'back'
): PrintTransform {
  if (garmentType === 'tote-bag') {
    return { x: 50, y: 46, scale: 1, rotation: 0 };
  }
  if (placement === 'Front Chest' && view === 'front') {
    return { x: 56, y: 38, scale: 0.65, rotation: 0 };
  }
  return { x: 50, y: 44, scale: 1, rotation: 0 };
}

interface RealGarmentPreviewProps {
  image?: string;
  alt: string;
  garmentType?: GarmentType;
  color: ColorOption;
  defaultColorId?: string;
  themeId?: PrintThemeId;
  customText?: string;
  uploadedImage?: string | null;
  placement?: 'Back Print' | 'Front Chest' | 'Front & Back';
  view?: 'front' | 'back';
  showPrintOverlay?: boolean;
  disableColorGrade?: boolean;
  className?: string;
  imgClassName?: string;
  printTransform?: PrintTransform;
  onPrintTransformChange?: (next: PrintTransform) => void;
  interactive?: boolean;
  showGuides?: boolean;
  tilt?: { rotateX: number; rotateY: number };
}

const DARK_COLOR_IDS = new Set([
  'obsidian',
  'navy',
  'dark-brown',
  'dark-grey',
  'acid-slate',
  'red',
  'royal-blue',
]);

interface GradeProfile {
  imgFilter: string;
  tintOpacity: number;
  tintBlend: React.CSSProperties['mixBlendMode'];
  overlayColor: string;
  highlightOpacity: number;
}

function getColorGradeProfile(
  targetColor: ColorOption,
  baseIsDark: boolean
): GradeProfile {
  const id = targetColor.id;
  const targetIsDark = DARK_COLOR_IDS.has(id);

  // Dark base photo -> Dark target
  if (baseIsDark && targetIsDark) {
    if (id === 'obsidian') {
      return {
        imgFilter: 'grayscale(0.95) brightness(0.76) contrast(1.16)',
        tintOpacity: 0.35,
        tintBlend: 'multiply',
        overlayColor: '#111111',
        highlightOpacity: 0.04,
      };
    }
    if (id === 'dark-grey' || id === 'acid-slate') {
      return {
        imgFilter:
          id === 'acid-slate'
            ? 'grayscale(0.85) brightness(1.15) contrast(1.22)'
            : 'grayscale(1) brightness(1.08) contrast(1.12)',
        tintOpacity: 0.45,
        tintBlend: 'soft-light',
        overlayColor: targetColor.hex,
        highlightOpacity: 0.08,
      };
    }
    return {
      imgFilter: 'grayscale(0.9) brightness(1.18) contrast(1.12)',
      tintOpacity: 0.78,
      tintBlend: 'color',
      overlayColor: targetColor.hex,
      highlightOpacity: 0.14,
    };
  }

  // Dark base photo -> Light target
  if (baseIsDark && !targetIsDark) {
    return {
      imgFilter: 'grayscale(1) brightness(1.62) contrast(0.92)',
      tintOpacity: 0.65,
      tintBlend: 'soft-light',
      overlayColor: targetColor.hex,
      highlightOpacity: 0.18,
    };
  }

  // Light base photo -> Light target
  if (!baseIsDark && !targetIsDark) {
    if (id === 'white') {
      return {
        imgFilter: 'grayscale(0.85) brightness(1.12) contrast(1.06)',
        tintOpacity: 0.25,
        tintBlend: 'screen',
        overlayColor: '#FFFFFF',
        highlightOpacity: 0.06,
      };
    }
    if (id === 'melange') {
      return {
        imgFilter: 'grayscale(0.92) brightness(0.92) contrast(1.08)',
        tintOpacity: 0.45,
        tintBlend: 'multiply',
        overlayColor: targetColor.hex,
        highlightOpacity: 0.05,
      };
    }
    return {
      imgFilter: 'saturate(0.9) brightness(0.97) contrast(1.03)',
      tintOpacity: 0.42,
      tintBlend: 'multiply',
      overlayColor: targetColor.hex,
      highlightOpacity: 0.05,
    };
  }

  // Light base photo -> Dark / saturated target
  if (id === 'obsidian') {
    return {
      imgFilter: 'grayscale(1) brightness(0.38) contrast(1.25)',
      tintOpacity: 0.72,
      tintBlend: 'multiply',
      overlayColor: '#18181B',
      highlightOpacity: 0.04,
    };
  }
  if (id === 'dark-grey' || id === 'acid-slate') {
    return {
      imgFilter:
        id === 'acid-slate'
          ? 'grayscale(0.95) brightness(0.56) contrast(1.24)'
          : 'grayscale(1) brightness(0.5) contrast(1.16)',
      tintOpacity: 0.58,
      tintBlend: 'multiply',
      overlayColor: targetColor.hex,
      highlightOpacity: 0.06,
    };
  }

  // Rich saturated darks (navy, red, royal-blue, dark-brown) from light photo
  return {
    imgFilter: 'grayscale(0.95) brightness(0.72) contrast(1.15)',
    tintOpacity: 0.82,
    tintBlend: 'multiply',
    overlayColor: targetColor.hex,
    highlightOpacity: 0.12,
  };
}

export const RealGarmentPreview: React.FC<RealGarmentPreviewProps> = ({
  image,
  alt,
  garmentType = 'hoodie',
  color,
  defaultColorId,
  themeId = 'dogra',
  customText,
  uploadedImage,
  placement = 'Back Print',
  view = 'back',
  showPrintOverlay = false,
  disableColorGrade = false,
  className = '',
  imgClassName = '',
  printTransform,
  onPrintTransformChange,
  interactive = false,
  showGuides = false,
  tilt,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    width: number;
    height: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const src = image || '/images/hoodie-essential.jpg';
  const isDefaultColor = disableColorGrade || !defaultColorId || color.id === defaultColorId;
  const baseIsDark = defaultColorId ? DARK_COLOR_IDS.has(defaultColorId) : false;
  const profile = isDefaultColor ? null : getColorGradeProfile(color, baseIsDark);

  const activeTheme = PRINT_THEMES.find((t) => t.id === themeId) || PRINT_THEMES[0];
  const displayPrintText = (customText && customText.trim()) || activeTheme.defaultText;
  const photoIsDark = disableColorGrade
    ? baseIsDark
    : DARK_COLOR_IDS.has(color.id);
  const printInk = photoIsDark ? '#F2EBD5' : '#181512';
  const isChestPlacement = placement === 'Front Chest' && view === 'front';
  const isTote = garmentType === 'tote-bag';

  const activeTransform =
    printTransform ?? getDefaultPrintTransform(garmentType, placement, view);

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !onPrintTransformChange || !containerRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    const rect = containerRef.current.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: activeTransform.x,
      startY: activeTransform.y,
      width: rect.width || 1,
      height: rect.height || 1,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId || !onPrintTransformChange) return;
    e.stopPropagation();
    const dxPct = ((e.clientX - state.startClientX) / state.width) * 100;
    const dyPct = ((e.clientY - state.startClientY) / state.height) * 100;
    const nextX = Math.max(14, Math.min(86, state.startX + dxPct));
    const nextY = Math.max(16, Math.min(84, state.startY + dyPct));
    onPrintTransformChange({
      ...activeTransform,
      x: Math.round(nextX * 10) / 10,
      y: Math.round(nextY * 10) / 10,
    });
  };

  const handleOverlayPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const baseWidthClass = isTote
    ? 'w-[38%] max-w-[160px]'
    : isChestPlacement
      ? 'w-[28%] max-w-[120px]'
      : 'w-[38%] max-w-[170px]';

  const sheenX = tilt ? Math.max(10, Math.min(90, 50 + tilt.rotateY * 1.4)) : 50;
  const sheenY = tilt ? Math.max(10, Math.min(90, 50 - tilt.rotateX * 1.4)) : 35;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{ isolation: 'isolate' }}
    >
      {/* Real studio garment photograph with optional photographic color grading */}
      <img
        src={src}
        alt={`${alt} — ${color.name}`}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`w-full h-full object-contain transition-all duration-300 pointer-events-none ${imgClassName}`}
        style={
          profile
            ? {
                filter: profile.imgFilter,
              }
            : undefined
        }
      />

      {/* Realistic fabric color-grading overlay (masked softly to the garment center so folds & texture stay real) */}
      {profile && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-all duration-300"
            style={{
              backgroundColor: profile.overlayColor,
              opacity: profile.tintOpacity,
              mixBlendMode: profile.tintBlend,
              WebkitMaskImage:
                'radial-gradient(ellipse 68% 72% at 50% 50%, #000 58%, transparent 100%)',
              maskImage:
                'radial-gradient(ellipse 68% 72% at 50% 50%, #000 58%, transparent 100%)',
            }}
          />
          {profile.highlightOpacity > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-all duration-300"
              style={{
                backgroundColor: color.hex,
                opacity: profile.highlightOpacity,
                mixBlendMode: 'color',
                WebkitMaskImage:
                  'radial-gradient(ellipse 64% 68% at 50% 50%, #000 55%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 64% 68% at 50% 50%, #000 55%, transparent 100%)',
              }}
            />
          )}
        </>
      )}

      {/* Subtle 3D specular sheen when tilted inside the Full 3D Studio */}
      {tilt && (Math.abs(tilt.rotateX) > 1 || Math.abs(tilt.rotateY) > 1) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.12), transparent 55%)`,
            mixBlendMode: 'soft-light',
          }}
        />
      )}

      {/* Print-safe guide outline when editing in Studio */}
      {showPrintOverlay && showGuides && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-[5] border border-dashed border-[#FF4D1C]/50 rounded-md transition-opacity duration-200"
          style={{
            left: isTote ? '26%' : '25%',
            top: isTote ? '28%' : '22%',
            width: isTote ? '48%' : '50%',
            height: isTote ? '48%' : '52%',
          }}
        />
      )}

      {/* Custom Studio Live Print / Artwork Overlay on the Real Photo */}
      {showPrintOverlay && (
        <div
          onPointerDown={handleOverlayPointerDown}
          onPointerMove={handleOverlayPointerMove}
          onPointerUp={handleOverlayPointerUp}
          onPointerCancel={handleOverlayPointerUp}
          className={`absolute z-10 flex flex-col items-center justify-center text-center touch-none ${baseWidthClass} ${
            interactive ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'pointer-events-none'
          } ${
            showGuides
              ? isDragging
                ? 'ring-2 ring-[#FF4D1C] ring-offset-1 ring-offset-transparent rounded-sm'
                : 'ring-1 ring-dashed ring-[#EFE9DE]/60 hover:ring-[#FF4D1C] rounded-sm'
              : ''
          }`}
          style={{
            left: `${activeTransform.x}%`,
            top: `${activeTransform.y}%`,
            transform: `translate(-50%, -50%) scale(${activeTransform.scale}) rotate(${activeTransform.rotation}deg)`,
            transition: isDragging ? 'none' : 'transform 160ms ease, left 160ms ease, top 160ms ease',
          }}
        >
          {showGuides && (
            <span
              className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-[#12110F]/85 text-[9px] font-mono uppercase tracking-wider text-[#EFE9DE] border border-[#EFE9DE]/15"
            >
              {isDragging ? `${Math.round(activeTransform.x)}%, ${Math.round(activeTransform.y)}%` : 'Drag'}
            </span>
          )}
          {uploadedImage ? (
            <img
              src={uploadedImage}
              alt="Custom uploaded artwork"
              draggable={false}
              className="w-full max-h-36 object-contain pointer-events-none"
              style={{
                opacity: 0.92,
                mixBlendMode: photoIsDark ? 'normal' : 'multiply',
                filter: photoIsDark
                  ? 'contrast(1.04) saturate(0.95) drop-shadow(0 1px 2px rgba(0,0,0,0.35))'
                  : 'contrast(1.04) saturate(0.95)',
              }}
            />
          ) : (
            <div
              className="px-1.5 py-1 pointer-events-none"
              style={{
                opacity: 0.92,
                mixBlendMode: photoIsDark ? 'normal' : 'multiply',
              }}
            >
              <p
                className="font-mono text-[8px] uppercase tracking-[0.22em]"
                style={{
                  color: activeTheme.accent,
                  textShadow: photoIsDark ? '0 1px 2px rgba(0,0,0,0.45)' : 'none',
                }}
              >
                {view === 'front' ? 'FRONT' : 'BACK'} • CLOTHICO
              </p>
              <p
                className="mt-0.5 font-serif font-semibold leading-tight text-[11px] sm:text-xs break-words"
                style={{
                  color: printInk,
                  textShadow: photoIsDark ? '0 1px 3px rgba(0,0,0,0.5)' : 'none',
                }}
              >
                {displayPrintText}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
