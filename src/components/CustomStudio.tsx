import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PenTool,
  RotateCw,
  ShoppingBag,
  Check,
  Type,
  Maximize2,
  Eye,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  getStoredProducts,
  getProductImageForColor,
  CLOTHICO_COLORS,
  PRINT_THEMES,
  type Product,
  type ColorOption,
  type PrintThemeId,
  type CartItem,
} from '../data/products';
import {
  RealGarmentPreview,
  getDefaultPrintTransform,
  type PrintTransform,
} from './RealGarmentPreview';
import { FullStudioModal } from './FullStudioModal';
import { ClothicoProStudio } from './ClothicoProStudio';
import { FileUpload, type FileItem } from './FileUpload';
import { sanitizeText, validateRasterImageFile } from '../utils/security';

const EASE = [0.22, 1, 0.36, 1] as const;

interface CustomStudioProps {
  preselectedProduct?: Product | null;
  preselectedColor?: ColorOption | null;
  onAddCustomToCart: (item: CartItem) => void;
}

export const CustomStudio: React.FC<CustomStudioProps> = ({
  preselectedProduct,
  preselectedColor,
  onAddCustomToCart,
}) => {
  const [products, setProducts] = useState<Product[]>(() => getStoredProducts());
  const [selectedProduct, setSelectedProduct] = useState<Product>(
    () => getStoredProducts()[0]
  );

  useEffect(() => {
    const sync = () => {
      const latest = getStoredProducts();
      setProducts(latest);
      setSelectedProduct((prev) => {
        const updated = latest.find((p) => p.id === prev.id) ?? latest[0];
        if (!updated) return prev;
        if (updated.colors.length) {
          setSelectedColor((cur) => {
            if (updated.colors.includes(cur.id)) return cur;
            return CLOTHICO_COLORS.find((c) => c.id === updated.colors[0]) ?? cur;
          });
        }
        return updated;
      });
    };
    window.addEventListener('clothico-products-updated', sync);
    return () => window.removeEventListener('clothico-products-updated', sync);
  }, []);
  const [selectedColor, setSelectedColor] = useState<ColorOption>(() => {
    const initial = getStoredProducts()[0];
    const firstId = initial?.colors?.[0];
    return CLOTHICO_COLORS.find((c) => c.id === firstId) ?? CLOTHICO_COLORS[0];
  });
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [selectedTheme, setSelectedTheme] = useState<PrintThemeId>('dogra');
  const [customText, setCustomText] = useState<string>('JAMMU DE DOGRE');
  const [placement, setPlacement] = useState<
    'Back Print' | 'Front Chest' | 'Front & Back'
  >('Back Print');
  const [view, setView] = useState<'front' | 'back'>('back');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | undefined>(
    undefined
  );
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);
  const [added, setAdded] = useState(false);
  const [printTransform, setPrintTransform] = useState<PrintTransform>(() =>
    getDefaultPrintTransform('hoodie', 'Back Print', 'back')
  );
  const [isFullStudioOpen, setIsFullStudioOpen] = useState(false);
  const [isProStudioOpen, setIsProStudioOpen] = useState(false);
  const [inlineFinalView, setInlineFinalView] = useState(false);

  useEffect(() => {
    if (preselectedProduct) {
      setSelectedProduct(preselectedProduct);
      setSelectedTheme(preselectedProduct.defaultTheme);
      if (!preselectedProduct.sizes.includes(selectedSize)) {
        setSelectedSize(preselectedProduct.sizes[0]);
      }
      if (preselectedProduct.garmentType === 'double-zipper') {
        setView('front');
        setPlacement('Front Chest');
      } else {
        setView('back');
      }
    }
    if (preselectedColor && (!preselectedProduct?.colors.length || preselectedProduct.colors.includes(preselectedColor.id))) {
      setSelectedColor(preselectedColor);
    } else if (preselectedProduct?.colors?.length) {
      const firstMatch = CLOTHICO_COLORS.find(
        (c) => c.id === preselectedProduct.colors[0]
      );
      if (firstMatch) setSelectedColor(firstMatch);
    }
  }, [preselectedProduct, preselectedColor]);

  const handleFilesAdded = async (incoming: File[]) => {
    const file = incoming[0];
    if (!file) return;
    const id = `art-${Date.now()}`;
    const check = await validateRasterImageFile(file, 5);
    if (!check.valid) {
      setUploadedFiles([
        {
          id,
          file,
          progress: 0,
          status: 'error',
          errorMessage: check.reason,
        },
      ]);
      return;
    }

    const renamedFile = new File([file], check.safeName, { type: file.type });
    setUploadedFileName(check.safeName);
    setUploadedFiles([{ id, file: renamedFile, progress: 100, status: 'success' }]);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImage(reader.result);
        setSelectedTheme('custom');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileRemove = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
    setUploadedImage(null);
    setUploadedFileName(undefined);
  };

  const extraPlacementCost = placement === 'Front & Back' ? 150 : 0;
  const totalPrice = selectedProduct.price + extraPlacementCost;

  const handleAddCustom = () => {
    const item: CartItem = {
      cartId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: selectedProduct.id,
      name: `Custom ${selectedProduct.name}`,
      garmentType: selectedProduct.garmentType,
      price: totalPrice,
      size: selectedSize,
      color: selectedColor,
      quantity: 1,
      isCustom: true,
      customTheme: selectedTheme,
      customText: sanitizeText(customText, 28) || undefined,
      placement,
      uploadedFileName,
    };
    onAddCustomToCart(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <section
      id="studio"
      className="py-20 sm:py-24 bg-[#12110F] border-t border-[#EFE9DE]/8"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Heading */}
        <div className="max-w-2xl mb-12">
          <div className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
            <PenTool className="w-4 h-4 text-[#8A847A]" strokeWidth={1.5} />
            <span>Custom print studio</span>
          </div>
          <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
            Design your own piece
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#AAA398]">
            Choose a blank GSM base, pick a colorway from our Jammu rack, and preview Dogra, Mahakal, vintage, or your own uploaded artwork live.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Live Garment Preview */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 sm:p-8 flex flex-col items-center justify-between min-h-[480px]">
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#262421] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#AAA398]">
                  {selectedProduct.gsm} · {selectedColor.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setInlineFinalView((v) => !v)}
                    className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      inlineFinalView
                        ? 'bg-[#4CC38A] text-[#12110F] border-[#4CC38A]'
                        : 'bg-[#262421] hover:bg-[#2F2C28] border-[#EFE9DE]/10 text-[#EFE9DE]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span className="hidden sm:inline">{inlineFinalView ? 'Final' : 'Preview'}</span>
                  </button>
                  <button
                    onClick={() => setView(view === 'back' ? 'front' : 'back')}
                    className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/10 text-xs font-medium text-[#EFE9DE] transition-colors duration-150 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#AAA398]" strokeWidth={1.5} />
                    <span>{view === 'back' ? 'Front' : 'Back'}</span>
                  </button>
                  <button
                    onClick={() => setIsProStudioOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#EFE9DE] hover:bg-white text-xs font-medium text-[#12110F] transition-colors duration-150 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF4D1C]" strokeWidth={2} />
                    <span>Pro Studio</span>
                  </button>
                  <button
                    onClick={() => setIsFullStudioOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-xs font-medium text-[#12110F] transition-colors duration-150 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>3D Studio</span>
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedProduct.garmentType}-${view}`}
                  initial={{ opacity: 0, rotateY: 18 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: -18 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="w-72 h-80 sm:w-80 sm:h-92 my-6"
                >
                  <RealGarmentPreview
                    image={getProductImageForColor(selectedProduct, selectedColor.id).url || selectedProduct.image}
                    alt={selectedProduct.name}
                    garmentType={selectedProduct.garmentType}
                    color={selectedColor}
                    defaultColorId={selectedProduct.colors[0]}
                    themeId={selectedTheme}
                    customText={customText}
                    view={view}
                    placement={placement}
                    uploadedImage={uploadedImage}
                    showPrintOverlay
                    disableColorGrade
                    printTransform={printTransform}
                    onPrintTransformChange={setPrintTransform}
                    interactive={!inlineFinalView}
                    showGuides={!inlineFinalView}
                    imgClassName="rounded-[12px]"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Inline quick Logo Size & Reset bar */}
              <div className="w-full mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-[family-name:var(--font-mono)] text-[#AAA398]">
                <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                  <span>Size</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    value={printTransform.scale}
                    onChange={(e) =>
                      setPrintTransform((prev) => ({
                        ...prev,
                        scale: parseFloat(e.target.value),
                      }))
                    }
                    className="flex-1 max-w-[140px] accent-[#FF4D1C] cursor-pointer"
                  />
                  <span className="tabular-nums w-9">
                    {Math.round(printTransform.scale * 100)}%
                  </span>
                </div>
                <button
                  onClick={() =>
                    setPrintTransform(
                      getDefaultPrintTransform(selectedProduct.garmentType, placement, view)
                    )
                  }
                  className="inline-flex items-center gap-1 text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="w-full pt-4 border-t border-[#EFE9DE]/8 flex items-center justify-between text-xs text-[#8A847A] font-[family-name:var(--font-mono)]">
                <span>
                  {inlineFinalView ? 'Final View · Ready' : 'Drag logo on garment or open 3D Studio'}
                </span>
                <span>Size: {selectedSize}</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Controls */}
          <div className="lg:col-span-6 space-y-6 bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-[18px] p-6 sm:p-8">
            {/* 1. Garment Base */}
            <div>
              <label className="block text-xs font-medium text-[#AAA398] mb-3">
                1. Garment base
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {products.map((prod) => {
                  const active = selectedProduct.id === prod.id;
                  return (
                    <button
                      key={prod.id}
                      onClick={() => {
                        setSelectedProduct(prod);
                        if (!prod.sizes.includes(selectedSize)) {
                          setSelectedSize(prod.sizes[0]);
                        }
                        if (prod.colors.length && !prod.colors.includes(selectedColor.id)) {
                          const firstMatch = CLOTHICO_COLORS.find((c) => c.id === prod.colors[0]);
                          if (firstMatch) setSelectedColor(firstMatch);
                        }
                      }}
                      className={`text-left p-3 rounded-[10px] border transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'border-[#FF4D1C] bg-[#262421]'
                          : 'border-[#EFE9DE]/8 bg-[#161513] hover:border-[#EFE9DE]/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#EFE9DE] line-clamp-1">
                          {prod.name}
                        </span>
                        <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs text-[#EFE9DE] shrink-0">
                          ₹{prod.price}
                        </span>
                      </div>
                      <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A] mt-1">
                        {prod.gsm} · {prod.fabric}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Colorway */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-medium text-[#AAA398]">
                  2. Order shade (studio photo shown)
                </label>
                <span className="font-[family-name:var(--font-mono)] text-xs text-[#EFE9DE]">
                  {selectedColor.name}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {CLOTHICO_COLORS.filter((c) =>
                  selectedProduct.colors.includes(c.id)
                ).map((col) => {
                  const active = selectedColor.id === col.id;
                  const disabled = Boolean(selectedProduct.outOfStock);
                  return (
                    <button
                      key={col.id}
                      disabled={disabled}
                      onClick={() => setSelectedColor(col)}
                      title={disabled ? `${col.name} (Out of stock)` : col.name}
                      aria-label={`Color ${col.name}`}
                      className={`w-7 h-7 rounded-md border transition-colors duration-150 ${
                        disabled
                          ? 'opacity-40 cursor-not-allowed border-[#EFE9DE]/15'
                          : active
                            ? 'ring-2 ring-[#FF4D1C] ring-offset-2 ring-offset-[#1C1A18] border-[#EFE9DE] cursor-pointer'
                            : 'border-[#EFE9DE]/20 hover:border-[#EFE9DE]/50 cursor-pointer'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  );
                })}
                {selectedProduct.colors.length === 0 && (
                  <span className="text-xs text-[#8A847A]">
                    No colors currently in stock
                  </span>
                )}
              </div>
            </div>

            {/* 3. Print Theme */}
            <div>
              <label className="block text-xs font-medium text-[#AAA398] mb-3">
                3. Print graphic
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRINT_THEMES.map((theme) => {
                  const active = selectedTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      onClick={() => {
                        setSelectedTheme(theme.id);
                        if (theme.id !== 'custom') {
                          setUploadedImage(null);
                          setUploadedFileName(undefined);
                          setUploadedFiles([]);
                          setCustomText(theme.defaultText);
                        }
                      }}
                      className={`p-2.5 rounded-[10px] border text-left transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'border-[#FF4D1C] bg-[#262421]'
                          : 'border-[#EFE9DE]/8 bg-[#161513] hover:border-[#EFE9DE]/20'
                      }`}
                    >
                      <div className="text-xs font-medium text-[#EFE9DE]">
                        {theme.label}
                      </div>
                      <div className="text-[11px] text-[#8A847A] truncate mt-0.5">
                        {theme.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Custom Text + Drag & Drop Artwork Upload */}
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-[#AAA398] mb-2">
                  <Type className="w-4 h-4 text-[#8A847A]" strokeWidth={1.5} />
                  <span>Custom text</span>
                </label>
                <input
                  type="text"
                  maxLength={28}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="JAMMU · 1975"
                  className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                />
              </div>

              <FileUpload
                files={uploadedFiles}
                onFilesAdded={handleFilesAdded}
                onFileRemove={handleFileRemove}
                maxFiles={1}
                maxSizeMB={10}
                accept="image/*,.svg,.pdf"
                title="Upload your print artwork"
                subtitle="Drag & drop a photo, logo, or vector to preview on the garment"
              />
            </div>

            {/* 5. Placement & Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#AAA398] mb-2">
                  Print placement
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['Back Print', 'Front Chest', 'Front & Back'] as const).map(
                    (p) => (
                      <button
                        key={p}
                        onClick={() => {
                          setPlacement(p);
                          const nextView = p === 'Front Chest' ? 'front' : 'back';
                          setView(nextView);
                          setPrintTransform(
                            getDefaultPrintTransform(selectedProduct.garmentType, p, nextView)
                          );
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                          placement === p
                            ? 'bg-[#EFE9DE] text-[#12110F]'
                            : 'bg-[#262421] text-[#AAA398] hover:text-[#EFE9DE]'
                        }`}
                      >
                        {p} {p === 'Front & Back' ? '(+₹150)' : ''}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAA398] mb-2">
                  Size
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProduct.sizes.map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3 py-1.5 rounded-md font-[family-name:var(--font-mono)] text-xs font-medium transition-colors duration-150 cursor-pointer ${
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

            {/* Submit Custom Piece */}
            <button
              onClick={handleAddCustom}
              disabled={Boolean(selectedProduct.outOfStock) || selectedProduct.colors.length === 0}
              className={`w-full h-11 px-6 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 ${
                selectedProduct.outOfStock || selectedProduct.colors.length === 0
                  ? 'bg-[#262421] text-[#8A847A] border border-[#EFE9DE]/10 cursor-not-allowed'
                  : added
                    ? 'bg-[#4CC38A] text-[#12110F] active:scale-[0.98] cursor-pointer'
                    : 'bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] active:scale-[0.98] cursor-pointer'
              }`}
            >
              {selectedProduct.outOfStock || selectedProduct.colors.length === 0 ? (
                <span>Currently out of stock</span>
              ) : added ? (
                <>
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                  <span>Custom piece added to bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
                  <span className="font-[family-name:var(--font-sans)]">
                    Add custom piece to bag ·{' '}
                    <span className="font-[family-name:var(--font-mono)] tabular-nums">
                      ₹{totalPrice.toLocaleString('en-IN')}
                    </span>
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Full-Screen 3D Studio Modal */}
      <FullStudioModal
        isOpen={isFullStudioOpen}
        onClose={() => setIsFullStudioOpen(false)}
        product={selectedProduct}
        color={selectedColor}
        themeId={selectedTheme}
        customText={customText}
        uploadedImage={uploadedImage}
        placement={placement}
        onPlacementChange={(p) => {
          setPlacement(p);
          const nextView = p === 'Front Chest' ? 'front' : 'back';
          setView(nextView);
          setPrintTransform(
            getDefaultPrintTransform(selectedProduct.garmentType, p, nextView)
          );
        }}
        view={view}
        onViewChange={setView}
        selectedSize={selectedSize}
        onSizeChange={setSelectedSize}
        printTransform={printTransform}
        onPrintTransformChange={setPrintTransform}
        onUploadFile={handleFilesAdded}
        onAddToCart={handleAddCustom}
        added={added}
        totalPrice={totalPrice}
      />

      {/* Full-Featured Themed Clothico Pro AI Studio (Multi-Side, BYO, Secure CF AI Proxy) */}
      <ClothicoProStudio
        isOpen={isProStudioOpen}
        onClose={() => setIsProStudioOpen(false)}
      />
    </section>
  );
};
