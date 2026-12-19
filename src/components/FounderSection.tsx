import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, MessageCircle, ArrowUpRight, Award } from 'lucide-react';
import { ClothicoLogo, InstagramIcon } from './ClothicoLogo';
import { BRAND_INFO } from '../data/products';

const EASE = [0.22, 1, 0.36, 1] as const;

export const FounderSection: React.FC = () => {
  return (
    <section
      id="founder"
      className="py-20 sm:py-24 bg-[#161513] border-t border-[#EFE9DE]/8"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="rounded-[20px] bg-[#1C1A18] border border-[#EFE9DE]/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left: Founder Identity & Crest */}
          <div className="lg:col-span-5 bg-[#12110F] p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EFE9DE]/8">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-md bg-[#1C1A18] border border-[#EFE9DE]/10 px-3 py-1 font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Founder &amp; Owner</span>
              </div>
              <ClothicoLogo size={42} />
            </div>

            <div className="my-8">
              <div className="w-16 h-16 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/12 flex items-center justify-center font-[family-name:var(--font-display)] text-2xl font-medium text-[#EFE9DE] mb-5">
                T
              </div>
              <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
                {BRAND_INFO.founder}
              </h2>
              <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mt-1.5">
                Founder · {BRAND_INFO.name} ({BRAND_INFO.handle})
              </p>
            </div>

            <div className="space-y-2 text-xs text-[#AAA398] pt-5 border-t border-[#EFE9DE]/8">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#8A847A] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{BRAND_INFO.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#8A847A] shrink-0" strokeWidth={1.5} />
                <span className="font-[family-name:var(--font-mono)]">+91 {BRAND_INFO.phone}</span>
              </div>
            </div>
          </div>

          {/* Right: Story, Vision & Direct Contact */}
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                Behind CLOTHICO
              </p>
              <h3 className="font-[family-name:var(--font-display)] font-medium text-2xl sm:text-3xl text-[#EFE9DE] leading-snug tracking-[-0.02em]">
                &ldquo;Wear the change — streetwear rooted in Jammu, built on 450 GSM quality.&rdquo;
              </h3>
              <p className="text-sm sm:text-base text-[#AAA398] leading-relaxed">
                Founded by <span className="text-[#EFE9DE] font-medium">{BRAND_INFO.founder}</span> in Ranibagh, Jammu, CLOTHICO started with one focus: bringing true heavyweight 400–450 GSM German cotton hoodies, boxy acid-wash blanks, and double zippers together with custom Dogra, Mahakal, and personal gift prints.
              </p>
              <p className="text-sm text-[#8A847A] leading-relaxed">
                Every drop and custom order is checked in-house at our Airport Road studio before it reaches you—whether you pick it up in Jammu or order from anywhere in India.
              </p>
            </div>

            {/* Milestones / Quick Facts */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EFE9DE]/8">
              <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/6">
                <div className="font-[family-name:var(--font-mono)] tabular-nums text-base font-medium text-[#EFE9DE]">
                  450 GSM
                </div>
                <div className="text-[11px] text-[#8A847A] mt-0.5">German cotton</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/6">
                <div className="font-[family-name:var(--font-mono)] tabular-nums text-base font-medium text-[#EFE9DE]">
                  100%
                </div>
                <div className="text-[11px] text-[#8A847A] mt-0.5">Customisable</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/6">
                <div className="font-[family-name:var(--font-mono)] text-base font-medium text-[#EFE9DE]">
                  Jammu
                </div>
                <div className="text-[11px] text-[#8A847A] mt-0.5">Flagship studio</div>
              </div>
            </div>

            {/* Direct Links */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/t_anishkkaa"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium transition-colors duration-150"
              >
                <InstagramIcon className="w-4 h-4" />
                <span>Founder {BRAND_INFO.founder}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>

              <a
                href={BRAND_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-[#EFE9DE] text-xs font-medium transition-colors duration-150"
              >
                <InstagramIcon className="w-4 h-4 text-[#AAA398]" />
                <span>Brand {BRAND_INFO.handle}</span>
              </a>

              <a
                href={`https://wa.me/${BRAND_INFO.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-[#EFE9DE] text-xs font-medium transition-colors duration-150"
              >
                <MessageCircle className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                <span>Direct WhatsApp</span>
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
