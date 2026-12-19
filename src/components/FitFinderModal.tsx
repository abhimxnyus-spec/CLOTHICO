import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ruler, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { getStoredProducts, type Product, type ColorOption, CLOTHICO_COLORS } from '../data/products';

interface FitFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product, color: ColorOption) => void;
}

export const FitFinderModal: React.FC<FitFinderModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const [heightCm, setHeightCm] = useState(174);
  const [weightKg, setWeightKg] = useState(68);
  const [fitPref, setFitPref] = useState<'boxy' | 'regular'>('boxy');
  const [gsmPref, setGsmPref] = useState<'450' | '400'>('450');
  const [showResult, setShowResult] = useState(false);

  const computeSize = (): 'S' | 'M' | 'L' | 'XL' | 'XXL' => {
    let score = 0;
    if (heightCm >= 184 || weightKg >= 88) score = 4;
    else if (heightCm >= 178 || weightKg >= 76) score = 3;
    else if (heightCm >= 170 || weightKg >= 65) score = 2;
    else if (heightCm >= 162 || weightKg >= 55) score = 1;
    else score = 0;

    if (fitPref === 'boxy' && score < 4) score += 1;
    return (['S', 'M', 'L', 'XL', 'XXL'] as const)[score];
  };

  const recommendedSize = computeSize();
  const products = getStoredProducts().filter((p) =>
    gsmPref === '450' ? p.gsm.includes('450') : true
  );
  const recommendedProducts = (products.length > 0 ? products : getStoredProducts()).slice(0, 2);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Smart Size and Fit Finder"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="pointer-events-auto w-full max-w-lg rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/12 overflow-hidden text-[#EFE9DE]"
            >
              <div className="px-6 py-4 border-b border-[#EFE9DE]/8 bg-[#12110F] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-[#FF4D1C]" />
                  <h2 className="font-[family-name:var(--font-display)] text-base font-medium">
                    Smart Size &amp; Fit Finder
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[#AAA398] hover:bg-[#262421] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {!showResult ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-[#AAA398]">Height</span>
                          <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                            {heightCm} cm
                          </span>
                        </div>
                        <input
                          type="range"
                          min={150}
                          max={200}
                          value={heightCm}
                          onChange={(e) => setHeightCm(Number(e.target.value))}
                          className="w-full accent-[#FF4D1C]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-[#AAA398]">Weight</span>
                          <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                            {weightKg} kg
                          </span>
                        </div>
                        <input
                          type="range"
                          min={42}
                          max={115}
                          value={weightKg}
                          onChange={(e) => setWeightKg(Number(e.target.value))}
                          className="w-full accent-[#FF4D1C]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-[#AAA398] mb-2">Preferred Fit</div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['boxy', 'regular'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setFitPref(f)}
                            className={`p-3 rounded-xl border text-left cursor-pointer ${
                              fitPref === f
                                ? 'border-[#FF4D1C] bg-[#FF4D1C]/12'
                                : 'border-[#EFE9DE]/10 bg-[#12110F]'
                            }`}
                          >
                            <div className="text-xs font-medium capitalize">
                              {f === 'boxy' ? 'Boxy / Oversized' : 'Clean Regular'}
                            </div>
                            <div className="text-[11px] text-[#8A847A] mt-0.5">
                              {f === 'boxy' ? 'Drop-shoulder drape' : 'True-to-size cut'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-[#AAA398] mb-2">Fabric Weight</div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['450', '400'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGsmPref(g)}
                            className={`p-3 rounded-xl border text-left cursor-pointer ${
                              gsmPref === g
                                ? 'border-[#FF4D1C] bg-[#FF4D1C]/12'
                                : 'border-[#EFE9DE]/10 bg-[#12110F]'
                            }`}
                          >
                            <div className="font-[family-name:var(--font-mono)] text-xs font-medium">
                              {g} GSM
                            </div>
                            <div className="text-[11px] text-[#8A847A] mt-0.5">
                              {g === '450' ? 'Heavy winter fleece' : 'All-season French terry'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowResult(true)}
                      className="w-full h-11 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Find My Exact Size</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-[#12110F] border border-[#4CC38A]/35 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-[#4CC38A]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Recommended CLOTHICO Size</span>
                        </div>
                        <div className="text-xs text-[#8A847A] mt-1">
                          Based on {heightCm}cm · {weightKg}kg · {fitPref} fit
                        </div>
                      </div>
                      <div className="font-[family-name:var(--font-mono)] text-3xl font-bold text-[#EFE9DE] px-4 py-2 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/10">
                        {recommendedSize}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs text-[#AAA398]">Top matches for you</div>
                      {recommendedProducts.map((p) => {
                        const col =
                          CLOTHICO_COLORS.find((c) => c.id === p.colors[0]) ??
                          CLOTHICO_COLORS[0];
                        return (
                          <div
                            key={p.id}
                            className="p-3 rounded-xl bg-[#12110F] border border-[#EFE9DE]/8 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-xs font-medium text-[#EFE9DE]">
                                {p.name}
                              </div>
                              <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                                {p.gsm} · ₹{p.price.toLocaleString('en-IN')}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectProduct(p, col);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                            >
                              <span>View</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowResult(false)}
                      className="w-full h-9 rounded-lg border border-[#EFE9DE]/12 text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                    >
                      Adjust measurements
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
