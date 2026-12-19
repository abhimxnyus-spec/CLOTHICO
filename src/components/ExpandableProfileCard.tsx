import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, MapPin, Phone, MessageCircle, ExternalLink } from 'lucide-react';
import { ClothicoLogo, InstagramIcon } from './ClothicoLogo';
import { BRAND_INFO } from '../data/products';

const EASE = [0.22, 1, 0.36, 1] as const;

export const ExpandableProfileCard: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  const highlights = ['Jammu', 'Tees', 'Hoodies', 'Waffle tees', 'Reviews'];

  return (
    <div className="w-full rounded-[16px] bg-[#161513] border border-[#EFE9DE]/10 overflow-hidden">
      {/* Header Row */}
      <div className="p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ClothicoLogo size={46} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-[family-name:var(--font-display)] font-medium text-base text-[#EFE9DE] truncate">
                CLOTHICO
              </h3>
              <span className="rounded-md bg-[#FF4D1C]/15 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[#FF4D1C] shrink-0">
                {BRAND_INFO.handle}
              </span>
            </div>
            <p className="text-xs text-[#AAA398] truncate mt-0.5">
              Founder {BRAND_INFO.founder} · Ranibagh, Jammu
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse brand profile' : 'Expand brand profile'}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-[#1C1A18] hover:bg-[#262421] border border-[#EFE9DE]/10 text-[#EFE9DE] shrink-0 transition-colors duration-150 cursor-pointer"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Quick Stats */}
      <div className="px-5 pb-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/6 py-2 px-2">
          <div className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-medium text-[#EFE9DE]">
            1,231+
          </div>
          <div className="text-[11px] text-[#8A847A]">Followers</div>
        </div>
        <div className="rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/6 py-2 px-2">
          <div className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-medium text-[#EFE9DE]">
            156
          </div>
          <div className="text-[11px] text-[#8A847A]">Posts</div>
        </div>
        <div className="rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/6 py-2 px-2">
          <div className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-medium text-[#EFE9DE]">
            450 GSM
          </div>
          <div className="text-[11px] text-[#8A847A]">Max weight</div>
        </div>
      </div>

      {/* Expandable Details */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="overflow-hidden border-t border-[#EFE9DE]/8"
          >
            <div className="p-5 space-y-4">
              <p className="text-xs text-[#AAA398] leading-relaxed">
                Customised T-shirts, merchandise, and heavyweight streetwear rooted in Jammu. Walk into our Ranibagh store or order custom Dogra, Mahakal, and personal photo prints online.
              </p>

              {/* Story Highlights */}
              <div>
                <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A] mb-2">
                  Instagram highlights
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {highlights.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/8 text-[11px] text-[#EFE9DE]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Location & Phone */}
              <div className="space-y-1.5 text-xs text-[#AAA398]">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#8A847A] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{BRAND_INFO.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#8A847A] shrink-0" strokeWidth={1.5} />
                  <span className="font-[family-name:var(--font-mono)]">+91 {BRAND_INFO.phone}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={BRAND_INFO.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-lg bg-[#EFE9DE] hover:bg-[#FFFFFF] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Follow</span>
                  <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                </a>
                <a
                  href={`https://wa.me/${BRAND_INFO.whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
