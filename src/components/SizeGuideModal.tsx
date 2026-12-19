import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ruler } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1] as const;

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'hoodies' | 'tees';
}

const HOODIE_SIZES = [
  { size: 'S', chest: '42"', length: '26.5"', shoulder: '20.5"' },
  { size: 'M', chest: '44"', length: '27.5"', shoulder: '21.5"' },
  { size: 'L', chest: '46"', length: '28.5"', shoulder: '22.5"' },
  { size: 'XL', chest: '48"', length: '29.5"', shoulder: '23.5"' },
  { size: 'XXL', chest: '50"', length: '30.5"', shoulder: '24.5"' },
];

const TEE_SIZES = [
  { size: 'S', chest: '40"', length: '27"', shoulder: '19.5"' },
  { size: 'M', chest: '42"', length: '28"', shoulder: '20.5"' },
  { size: 'L', chest: '44"', length: '29"', shoulder: '21.5"' },
  { size: 'XL', chest: '46"', length: '30"', shoulder: '22.5"' },
  { size: 'XXL', chest: '48"', length: '31"', shoulder: '23.5"' },
];

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'hoodies',
}) => {
  const [tab, setTab] = useState<'hoodies' | 'tees'>(defaultTab);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const rows = tab === 'hoodies' ? HOODIE_SIZES : TEE_SIZES;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="CLOTHICO Size & Fit Guide"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="pointer-events-auto w-full max-w-lg rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/10 p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#262421] border border-[#EFE9DE]/8 flex items-center justify-center">
                    <Ruler className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#EFE9DE]">
                      Size &amp; Fit Guide
                    </h2>
                    <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                      Measurements in inches · Boxy drop-shoulder fit
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close size guide"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* Switcher */}
              <div className="grid grid-cols-2 gap-1 bg-[#12110F] p-1 rounded-[10px] border border-[#EFE9DE]/8">
                <button
                  type="button"
                  onClick={() => setTab('hoodies')}
                  className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'hoodies'
                      ? 'bg-[#EFE9DE] text-[#12110F]'
                      : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  Hoodies &amp; Zippers (400–450 GSM)
                </button>
                <button
                  type="button"
                  onClick={() => setTab('tees')}
                  className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'tees'
                      ? 'bg-[#EFE9DE] text-[#12110F]'
                      : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  Oversized &amp; Waffle Tees
                </button>
              </div>

              {/* Table */}
              <div className="overflow-hidden rounded-[12px] border border-[#EFE9DE]/8 bg-[#161513]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE9DE]/8 bg-[#12110F] font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                      <th className="px-4 py-3 font-medium">Size</th>
                      <th className="px-4 py-3 font-medium">Chest (Round)</th>
                      <th className="px-4 py-3 font-medium">Length</th>
                      <th className="px-4 py-3 font-medium">Drop Shoulder</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9DE]/6 font-[family-name:var(--font-mono)] text-xs">
                    {rows.map((r) => (
                      <tr key={r.size} className="hover:bg-[#1C1A18]">
                        <td className="px-4 py-3 font-bold text-[#FF4D1C]">
                          {r.size}
                        </td>
                        <td className="px-4 py-3 text-[#EFE9DE]">{r.chest}</td>
                        <td className="px-4 py-3 text-[#EFE9DE]">{r.length}</td>
                        <td className="px-4 py-3 text-[#AAA398]">{r.shoulder}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-xs text-[#AAA398] leading-relaxed">
                <strong className="text-[#EFE9DE]">Fit tip:</strong> CLOTHICO blanks are cut in a relaxed, boxy streetwear silhouette. Pick your regular size for an oversized drape, or size down one for a closer fit.
              </p>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
