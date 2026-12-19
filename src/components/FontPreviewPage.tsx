import React from 'react';
import { Check } from 'lucide-react';

export interface FontPairing {
  id: string;
  name: string;
  displayFont: string;
  sansFont: string;
  vibe: string;
}

export const FONT_PAIRINGS: FontPairing[] = [
  {
    id: 'instrument',
    name: 'Instrument Serif + Instrument Sans',
    displayFont: '"Instrument Serif", "Noto Sans Devanagari", serif',
    sansFont: '"Instrument Sans", "Noto Sans Devanagari", sans-serif',
    vibe: 'Editorial luxury lookbook & high contrast',
  },
  {
    id: 'playfair-manrope',
    name: 'Playfair Display + Manrope',
    displayFont: '"Playfair Display", "Noto Sans Devanagari", serif',
    sansFont: '"Manrope", "Noto Sans Devanagari", sans-serif',
    vibe: 'Classic fashion house & crisp UI',
  },
  {
    id: 'fraunces-dm',
    name: 'Fraunces + DM Sans',
    displayFont: '"Fraunces", "Noto Sans Devanagari", serif',
    sansFont: '"DM Sans", "Noto Sans Devanagari", sans-serif',
    vibe: 'Vintage-modern craft & soft character',
  },
  {
    id: 'montserrat-inter',
    name: 'Montserrat + Inter',
    displayFont: '"Montserrat", "Noto Sans Devanagari", sans-serif',
    sansFont: '"Inter", "Noto Sans Devanagari", sans-serif',
    vibe: 'Bold, clean streetwear staple',
  },
  {
    id: 'rubik-jakarta',
    name: 'Rubik + Plus Jakarta Sans',
    displayFont: '"Rubik", "Noto Sans Devanagari", sans-serif',
    sansFont: '"Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif',
    vibe: 'Rounded modern street-brand energy',
  },
  {
    id: 'space-inter',
    name: 'Space Grotesk + Inter',
    displayFont: '"Space Grotesk", "Noto Sans Devanagari", sans-serif',
    sansFont: '"Inter", "Noto Sans Devanagari", sans-serif',
    vibe: 'Architectural & sharp studio style',
  },
];

interface FontPreviewPageProps {
  activeFontId: string;
  onSelectFont: (pairing: FontPairing) => void;
}

export const FontPreviewPage: React.FC<FontPreviewPageProps> = ({
  activeFontId,
  onSelectFont,
}) => {
  return (
    <section className="py-20 sm:py-24 bg-[#161513] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
            Typography selector
          </p>
          <h1 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
            Choose your CLOTHICO font pairing
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#AAA398]">
            Click any card below to preview and apply that font across the entire website immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FONT_PAIRINGS.map((pair, idx) => {
            const isActive = activeFontId === pair.id;
            return (
              <div
                key={pair.id}
                onClick={() => onSelectFont(pair)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectFont(pair);
                  }
                }}
                className={`rounded-[16px] p-6 border flex flex-col justify-between gap-6 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#262421] border-[#FF4D1C]'
                    : 'bg-[#1C1A18] border-[#EFE9DE]/8 hover:border-[#EFE9DE]/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                      {String(idx + 1).padStart(2, '0')} · {pair.name}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FF4D1C] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[#12110F]">
                        <Check className="w-3 h-3" strokeWidth={2} />
                        Active
                      </span>
                    )}
                  </div>

                  {/* Live Display Font Sample */}
                  <div
                    style={{ fontFamily: pair.displayFont }}
                    className="text-3xl sm:text-4xl font-medium leading-[1.06] tracking-[-0.02em] text-[#EFE9DE]"
                  >
                    CLOTHICO
                    <span className="block text-[#AAA398] mt-1">
                      Wear the change.
                    </span>
                  </div>

                  {/* Live Body Font Sample */}
                  <p
                    style={{ fontFamily: pair.sansFont }}
                    className="mt-4 text-sm text-[#AAA398] leading-relaxed"
                  >
                    450 GSM German cotton hoodies, double zippers, and custom Dogra prints built in Ranibagh, Jammu.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#EFE9DE]/8 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#8A847A]">{pair.vibe}</span>
                  <span
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium ${
                      isActive
                        ? 'bg-[#EFE9DE] text-[#12110F]'
                        : 'bg-[#161513] text-[#EFE9DE] border border-[#EFE9DE]/10'
                    }`}
                  >
                    {isActive ? 'Selected' : 'Preview'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
