import React from 'react';
import { motion, type Variants } from 'framer-motion';
import { Phone, MessageCircle, MapPin } from 'lucide-react';
import { ClothicoLogo, InstagramIcon } from './ClothicoLogo';
import { type AppRoute } from '../App';

const EASE = [0.22, 1, 0.36, 1] as const;

export interface Footer16Link {
  label: string;
  href: string;
}

export interface Footer16Column {
  title: string;
  links: Footer16Link[];
}

export interface Footer16Social {
  label: string;
  href: string;
  icon: 'instagram' | 'whatsapp' | 'phone' | 'map';
}

export interface Footer16Props {
  brandName?: string;
  tagline?: string;
  columns?: Footer16Column[];
  legalLinks?: Footer16Link[];
  socials?: Footer16Social[];
  copyright?: string;
  backgroundImage?: string;
  onNavigate?: (to: AppRoute) => void;
}

const sectionVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.06,
    },
  },
};

const wordmarkVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(10px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.9, ease: EASE },
  },
};

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.55, ease: EASE },
  },
};

const listVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.04,
    },
  },
};

const linkVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE },
  },
};

const renderSocialIcon = (icon: Footer16Social['icon']) => {
  switch (icon) {
    case 'instagram':
      return <InstagramIcon className="w-4 h-4" />;
    case 'whatsapp':
      return <MessageCircle className="w-4 h-4" strokeWidth={1.5} />;
    case 'phone':
      return <Phone className="w-4 h-4" strokeWidth={1.5} />;
    case 'map':
      return <MapPin className="w-4 h-4" strokeWidth={1.5} />;
  }
};

export const Footer16: React.FC<Footer16Props> = ({
  brandName = 'CLOTHICO',
  tagline = 'Wear the change. Heavyweight 400–450 GSM\nhoodies & custom streetwear built in Jammu.',
  columns = [],
  legalLinks = [],
  socials = [],
  copyright = '© 2026 CLOTHICO (@cl_othico). All rights reserved.',
  backgroundImage = '/images/hero-streetwear.jpg',
  onNavigate,
}) => {
  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith('/') && onNavigate) {
      e.preventDefault();
      onNavigate(href as AppRoute);
    }
  };

  return (
    <footer className="relative w-full overflow-hidden bg-[#12110F] border-t border-[#EFE9DE]/8 text-[#EFE9DE] antialiased">
      {/* Subtle Atmospheric Backdrop */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: `url(${backgroundImage})` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-0 bg-[linear-gradient(180deg,rgba(18,17,15,0.85)_0%,rgba(18,17,15,0.55)_40%,rgba(18,17,15,0.88)_72%,rgba(18,17,15,0.98)_100%)]"
        aria-hidden="true"
      />

      <motion.div
        variants={sectionVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="relative z-10 mx-auto flex min-h-[520px] sm:min-h-[580px] flex-col justify-end pt-20"
      >
        {/* Monumental Background Wordmark */}
        <motion.div
          variants={wordmarkVariants}
          className="pointer-events-none absolute top-[14%] sm:top-[10%] left-1/2 flex w-[112vw] max-w-7xl -translate-x-1/2 justify-center overflow-hidden"
          aria-hidden="true"
        >
          <svg
            className="h-auto w-full select-none"
            viewBox={`0 0 ${Math.max(brandName.length * 95, 420)} 150`}
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="clothicoFooterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EFE9DE" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#12110F" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <text
              x="50%"
              y="78%"
              textAnchor="middle"
              textLength="92%"
              lengthAdjust="spacing"
              fill="url(#clothicoFooterGrad)"
              fontFamily="Outfit, sans-serif"
              fontWeight="600"
              fontSize="118"
              letterSpacing="-2"
            >
              {brandName}
            </text>
          </svg>
        </motion.div>

        {/* Bottom Glass Panel */}
        <div className="relative z-10 border-t border-[#EFE9DE]/10 bg-[#12110F]/85 backdrop-blur-md px-6 pt-10 pb-8 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[minmax(240px,1fr)_minmax(480px,1fr)] lg:gap-x-16">
              {/* Brand & Tagline */}
              <motion.div variants={riseVariants} className="max-w-md">
                <a
                  href="/"
                  onClick={(e) => handleLinkClick(e, '/')}
                  className="inline-flex items-center gap-3 text-[#EFE9DE] hover:opacity-85 transition-opacity cursor-pointer"
                  aria-label={`${brandName} home`}
                >
                  <ClothicoLogo size={36} />
                  <span className="font-[family-name:var(--font-sans)] text-base font-semibold tracking-[0.24em] uppercase text-[#EFE9DE] leading-none">
                    {brandName}
                  </span>
                </a>
                <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-[#AAA398]">
                  {tagline}
                </p>
              </motion.div>

              {/* 3 Navigation Columns */}
              <motion.nav
                variants={sectionVariants}
                aria-label="Footer navigation"
                className="grid grid-cols-2 gap-8 sm:grid-cols-3"
              >
                {columns.map((column) => (
                  <motion.div variants={riseVariants} key={column.title}>
                    <h3 className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#EFE9DE]">
                      {column.title}
                    </h3>
                    <motion.ul
                      variants={listVariants}
                      className="mt-4 space-y-2.5"
                    >
                      {column.links.map((link) => (
                        <motion.li variants={linkVariants} key={link.label}>
                          <a
                            href={link.href}
                            target={link.href.startsWith('http') ? '_blank' : undefined}
                            rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            onClick={(e) => handleLinkClick(e, link.href)}
                            className="inline-flex items-center text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors duration-150"
                          >
                            {link.label}
                          </a>
                        </motion.li>
                      ))}
                    </motion.ul>
                  </motion.div>
                ))}
              </motion.nav>
            </div>

            {/* Bottom Copyright, Socials & Legal */}
            <motion.div
              variants={riseVariants}
              className="mt-10 pt-6 border-t border-[#EFE9DE]/8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                {copyright}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                <motion.ul
                  variants={listVariants}
                  className="flex flex-wrap items-center gap-5"
                >
                  {legalLinks.map((link) => (
                    <motion.li variants={linkVariants} key={link.label}>
                      <a
                        href={link.href}
                        onClick={(e) => handleLinkClick(e, link.href)}
                        className="text-xs text-[#8A847A] hover:text-[#EFE9DE] transition-colors duration-150"
                      >
                        {link.label}
                      </a>
                    </motion.li>
                  ))}
                </motion.ul>

                <motion.ul
                  variants={listVariants}
                  className="flex items-center gap-2"
                  aria-label="Social links"
                >
                  {socials.map((social) => (
                    <motion.li variants={linkVariants} key={social.label}>
                      <a
                        href={social.href}
                        aria-label={social.label}
                        target={social.href.startsWith('http') ? '_blank' : undefined}
                        rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18] transition-colors duration-150"
                      >
                        {renderSocialIcon(social.icon)}
                      </a>
                    </motion.li>
                  ))}
                </motion.ul>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </footer>
  );
};
