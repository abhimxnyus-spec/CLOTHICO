import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  Box,
  Eye,
  Upload,
  ShoppingBag,
  Check,
  FlipHorizontal2,
} from 'lucide-react';
import {
  type Product,
  type ColorOption,
  type PrintThemeId,
} from '../data/products';
import {
  RealGarmentPreview,
  getDefaultPrintTransform,
  type PrintTransform,
} from './RealGarmentPreview';

interface FullStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  color: ColorOption;
  themeId: PrintThemeId;
  customText: string;
  uploadedImage: string | null;
  placement: 'Back Print' | 'Front Chest' | 'Front & Back';
  onPlacementChange: (next: 'Back Print' | 'Front Chest' | 'Front & Back') => void;
  view: 'front' | 'back';
  onViewChange: (next: 'front' | 'back') => void;
  selectedSize: string;
  onSizeChange: (next: string) => void;
  printTransform: PrintTransform;
  onPrintTransformChange: (next: PrintTransform) => void;
  onUploadFile: (files: File[]) => void;
  onAddToCart: () => void;
  added: boolean;
  totalPrice: number;
}

export const FullStudioModal: React.FC<FullStudioModalProps> = ({
  isOpen,
  onClose,
  product,
  color,
  themeId,
  customText,
  uploadedImage,
  placement,
  onPlacementChange,
  view,
  onViewChange,
  selectedSize,
  onSizeChange,
  printTransform,
  onPrintTransformChange,
  onUploadFile,
  onAddToCart,
  added,
  totalPrice,
}) => {
  const [mode, setMode] = useState<'drag' | 'rotate3d'>('drag');
  const [zoom, setZoom] = useState(1.1);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isFinalView, setIsFinalView] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTiltX: number;
    startTiltY: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'rotate3d' && !isFinalView) return;
    stageDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTiltX: tilt.rotateX,
      startTiltY: tilt.rotateY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stageDragRef.current;
    if (!s || e.pointerId !== s.pointerId) return;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    setTilt({
      rotateY: Math.max(-38, Math.min(38, s.startTiltY + dx * 0.25)),
      rotateX: Math.max(-24, Math.min(24, s.startTiltX - dy * 0.2)),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stageDragRef.current;
    if (!s || e.pointerId !== s.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    stageDragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      setZoom((prev) =>
        Math.max(0.8, Math.min(2.4, Math.round((prev - e.deltaY * 0.0012) * 100) / 100))
      );
    }
  };

  const handleResetPlacement = () => {
    onPrintTransformChange(getDefaultPrintTransform(product.garmentType, placement, view));
  };

  const handleResetView = () => {
    setZoom(1.1);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] bg-[#0B0A09]/95 backdrop-blur-md flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Full 3D Custom Studio"
        >
          {/* Top Bar */}
          <div className="shrink-0 h-16 px-4 sm:px-6 border-b border-[#EFE9DE]/10 bg-[#12110F] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#EFE9DE] truncate">
                  {product.name}
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#262421] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398]">
                  {product.gsm} · {color.name}
                </span>
              </div>
              <p className="text-[11px] text-[#8A847A] hidden sm:block">
                {isFinalView
                  ? 'Final preview — drag to inspect in 3D'
                  : mode === 'drag'
                    ? 'Drag your logo/text anywhere on the garment · Scroll to zoom'
                    : 'Drag anywhere to tilt & inspect in 3D · Scroll to zoom'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsFinalView((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  isFinalView
                    ? 'bg-[#4CC38A] text-[#12110F] border-[#4CC38A]'
                    : 'bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] border-[#EFE9DE]/12'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isFinalView ? 'Final View On' : 'Final View'}</span>
              </button>
              <button
                onClick={onClose}
                aria-label="Close Full Studio"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/12 text-[#EFE9DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Workspace */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* LEFT: 3D Zoomable Stage */}
            <div className="relative flex-1 min-h-[340px] flex flex-col bg-[radial-gradient(circle_at_center,_#201E1B_0%,_#11100E_70%)] overflow-hidden">
              {/* Floating Stage Mode Toolbar */}
              <div className="absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#161513]/90 border border-[#EFE9DE]/10 backdrop-blur pointer-events-auto">
                  <button
                    onClick={() => {
                      setIsFinalView(false);
                      setMode('drag');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      !isFinalView && mode === 'drag'
                        ? 'bg-[#FF4D1C] text-[#12110F]'
                        : 'text-[#AAA398] hover:text-[#EFE9DE]'
                    }`}
                  >
                    <Move className="w-3.5 h-3.5" />
                    <span>Move Logo</span>
                  </button>
                  <button
                    onClick={() => setMode('rotate3d')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      isFinalView || mode === 'rotate3d'
                        ? 'bg-[#EFE9DE] text-[#12110F]'
                        : 'text-[#AAA398] hover:text-[#EFE9DE]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D View</span>
                  </button>
                  <button
                    onClick={() => onViewChange(view === 'back' ? 'front' : 'back')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                    <span>{view === 'back' ? 'Back' : 'Front'}</span>
                  </button>
                </div>

                {/* Quick 3D Camera Angles */}
                <div className="hidden sm:inline-flex items-center gap-1 p-1 rounded-lg bg-[#161513]/90 border border-[#EFE9DE]/10 backdrop-blur pointer-events-auto">
                  <button
                    onClick={() => setTilt({ rotateX: 0, rotateY: 0 })}
                    className="px-2 py-1 rounded text-[11px] font-mono text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    Flat
                  </button>
                  <button
                    onClick={() => setTilt({ rotateX: 6, rotateY: -22 })}
                    className="px-2 py-1 rounded text-[11px] font-mono text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    Left 3D
                  </button>
                  <button
                    onClick={() => setTilt({ rotateX: 6, rotateY: 22 })}
                    className="px-2 py-1 rounded text-[11px] font-mono text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    Right 3D
                  </button>
                  <button
                    onClick={() => setTilt({ rotateX: 16, rotateY: 0 })}
                    className="px-2 py-1 rounded text-[11px] font-mono text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    Top
                  </button>
                </div>
              </div>

              {/* Interactive 3D Canvas */}
              <div
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                onWheel={handleWheel}
                className={`flex-1 flex items-center justify-center overflow-hidden p-8 sm:p-12 select-none ${
                  isFinalView || mode === 'rotate3d' ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                style={{ perspective: '1200px' }}
              >
                <div
                  className="relative w-[290px] h-[340px] sm:w-[360px] sm:h-[420px] md:w-[400px] md:h-[460px] rounded-[16px] shadow-[0_32px_90px_rgba(0,0,0,0.65)] transition-transform duration-150 ease-out"
                  style={{
                    transform: `scale(${zoom}) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <RealGarmentPreview
                    image={product.image}
                    alt={product.name}
                    garmentType={product.garmentType}
                    color={color}
                    defaultColorId={product.colors[0]}
                    themeId={themeId}
                    customText={customText}
                    uploadedImage={uploadedImage}
                    placement={placement}
                    view={view}
                    showPrintOverlay
                    disableColorGrade
                    printTransform={printTransform}
                    onPrintTransformChange={onPrintTransformChange}
                    interactive={!isFinalView && mode === 'drag'}
                    showGuides={!isFinalView}
                    tilt={tilt}
                    imgClassName="rounded-[16px]"
                  />
                </div>
              </div>

              {/* Bottom Zoom Bar */}
              <div className="shrink-0 h-14 px-4 sm:px-6 border-t border-[#EFE9DE]/8 bg-[#12110F]/90 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setZoom((z) => Math.max(0.8, Math.round((z - 0.15) * 100) / 100))}
                    aria-label="Zoom out"
                    className="w-8 h-8 rounded-md bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.8}
                    max={2.4}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-24 sm:w-36 accent-[#FF4D1C] cursor-pointer"
                  />
                  <button
                    onClick={() => setZoom((z) => Math.min(2.4, Math.round((z + 0.15) * 100) / 100))}
                    aria-label="Zoom in"
                    className="w-8 h-8 rounded-md bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 flex items-center justify-center text-[#EFE9DE] cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[#AAA398] w-11 text-right tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>

                <button
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1.5 text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset View</span>
                </button>
              </div>
            </div>

            {/* RIGHT: Placement & Controls Inspector */}
            <div className="w-full lg:w-[340px] shrink-0 bg-[#161513] border-t lg:border-t-0 lg:border-l border-[#EFE9DE]/10 p-5 overflow-y-auto space-y-5 max-h-[42vh] lg:max-h-none">
              {/* Upload / Replace Logo */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.svg"
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files ? Array.from(e.target.files) : [];
                    if (files.length) onUploadFile(files);
                    e.target.value = '';
                  }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-10 px-4 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/15 text-xs font-medium text-[#EFE9DE] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#FF4D1C]" />
                  <span>{uploadedImage ? 'Replace uploaded logo' : 'Upload logo / sticker'}</span>
                </button>
              </div>

              {/* Position X & Y */}
              <div className="space-y-3 pt-1 border-t border-[#EFE9DE]/8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#EFE9DE]">Logo Position</span>
                  <button
                    onClick={handleResetPlacement}
                    className="text-[11px] font-mono text-[#FF4D1C] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#AAA398] mb-1">
                    <span>Left ↔ Right (X)</span>
                    <span>{Math.round(printTransform.x)}%</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={86}
                    step={0.5}
                    value={printTransform.x}
                    onChange={(e) =>
                      onPrintTransformChange({
                        ...printTransform,
                        x: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#FF4D1C] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#AAA398] mb-1">
                    <span>Up ↕ Down (Y)</span>
                    <span>{Math.round(printTransform.y)}%</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={84}
                    step={0.5}
                    value={printTransform.y}
                    onChange={(e) =>
                      onPrintTransformChange({
                        ...printTransform,
                        y: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#FF4D1C] cursor-pointer"
                  />
                </div>

                {/* Quick Position Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Center Back', x: 50, y: 44, scale: 1 },
                    { label: 'Upper Back', x: 50, y: 34, scale: 0.9 },
                    { label: 'Left Chest', x: 57, y: 37, scale: 0.55 },
                    { label: 'Center Chest', x: 50, y: 40, scale: 0.85 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() =>
                        onPrintTransformChange({
                          ...printTransform,
                          x: preset.x,
                          y: preset.y,
                          scale: preset.scale,
                        })
                      }
                      className="px-2 py-1 rounded bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-[11px] text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale & Rotation */}
              <div className="space-y-3 pt-3 border-t border-[#EFE9DE]/8">
                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#AAA398] mb-1">
                    <span>Logo Size</span>
                    <span>{Math.round(printTransform.scale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    value={printTransform.scale}
                    onChange={(e) =>
                      onPrintTransformChange({
                        ...printTransform,
                        scale: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#FF4D1C] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#AAA398] mb-1">
                    <span>Rotation</span>
                    <span>{Math.round(printTransform.rotation)}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={printTransform.rotation}
                    onChange={(e) =>
                      onPrintTransformChange({
                        ...printTransform,
                        rotation: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#FF4D1C] cursor-pointer"
                  />
                  <div className="flex gap-1.5 mt-1.5">
                    {[-90, 0, 90].map((deg) => (
                      <button
                        key={deg}
                        onClick={() =>
                          onPrintTransformChange({ ...printTransform, rotation: deg })
                        }
                        className="flex-1 py-1 rounded bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-[11px] font-mono text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Placement & Size */}
              <div className="space-y-3 pt-3 border-t border-[#EFE9DE]/8">
                <div>
                  <label className="block text-[11px] text-[#AAA398] mb-1.5">
                    Print Placement
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Back Print', 'Front Chest', 'Front & Back'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          onPlacementChange(p);
                          onViewChange(p === 'Front Chest' ? 'front' : 'back');
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                          placement === p
                            ? 'bg-[#EFE9DE] text-[#12110F]'
                            : 'bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#AAA398] mb-1.5">
                    Garment Size
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((sz) => (
                      <button
                        key={sz}
                        onClick={() => onSizeChange(sz)}
                        className={`px-2.5 py-1 rounded font-[family-name:var(--font-mono)] text-[11px] cursor-pointer ${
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
              </div>

              {/* Add to Bag */}
              <div className="pt-2 space-y-2">
                <button
                  onClick={onAddToCart}
                  className={`w-full h-11 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    added
                      ? 'bg-[#4CC38A] text-[#12110F]'
                      : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F]'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        Add to bag · ₹{totalPrice.toLocaleString('en-IN')}
                      </span>
                    </>
                  )}
                </button>
                <button
                  onClick={onClose}
                  className="w-full h-9 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                >
                  Done editing
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
