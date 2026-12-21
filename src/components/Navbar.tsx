import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  Layers,
  MapPin,
  User,
  ShieldCheck,
} from 'lucide-react';
import { ClothicoLogo, InstagramIcon } from './ClothicoLogo';
import { BRAND_INFO } from '../data/products';
import { type ClothicoUser } from './AuthModal';
import { type AppRoute } from '../App';
import { isStrictAdmin } from '../utils/security';

const EASE = [0.22, 1, 0.36, 1] as const;

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  user: ClothicoUser | null;
  onOpenAuth: () => void;
  currentRoute: AppRoute;
  onNavigate: (to: AppRoute) => void;
  onOpenFitFinder?: () => void;
  hasAnnouncement?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  user,
  onOpenAuth,
  currentRoute,
  onNavigate,
  onOpenFitFinder,
  hasAnnouncement = false,
}) => {
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDropsOpen, setMobileDropsOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 z-40 pt-3 px-4 sm:px-6 pointer-events-none transition-[top] duration-200 ${
        hasAnnouncement ? 'top-10' : 'top-0'
      }`}
    >
      <div ref={navRef} className="mx-auto max-w-6xl relative pointer-events-auto">
        {/* Floating Navbar Pill (Navigation5 proportions) */}
        <div className="flex h-16 items-center justify-between gap-2 rounded-full border border-[#EFE9DE]/12 bg-[#12110F]/96 sm:bg-[#12110F]/92 sm:backdrop-blur-md pl-4 pr-3 shadow-sm">
          {/* Logo Section */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMegaOpen(false);
              onNavigate('/');
            }}
            className="flex items-center gap-2.5 pr-4 cursor-pointer shrink-0"
          >
            <ClothicoLogo size={34} />
            <span className="font-[family-name:var(--font-sans)] text-[14px] font-semibold tracking-[0.24em] uppercase text-[#EFE9DE] leading-none">
              CLOTHICO
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 whitespace-nowrap">
            {(
              [
                { label: 'Drops', to: '/drops' },
                { label: 'Rack', to: '/rack' },
                { label: 'Custom studio', to: '/studio' },
              ] as const
            ).map((item) => {
              const isActive = currentRoute === item.to;
              return (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => {
                    e.preventDefault();
                    setMegaOpen(false);
                    onNavigate(item.to);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#262421] text-[#EFE9DE]'
                      : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}

            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              aria-expanded={megaOpen}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                megaOpen
                  ? 'bg-[#262421] text-[#EFE9DE]'
                  : 'text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18]'
              }`}
            >
              <span>Collections</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  megaOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.5}
              />
            </button>

            {(
              [
                { label: 'Track order', to: '/track-order' },
              ] as const
            ).map((item) => {
              const isActive = currentRoute === item.to;
              return (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => {
                    e.preventDefault();
                    setMegaOpen(false);
                    onNavigate(item.to);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#262421] text-[#EFE9DE]'
                      : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Action Section */}
          <div className="flex items-center gap-2">
            <a
              href={BRAND_INFO.instagramUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="CLOTHICO Instagram"
              className="hidden md:inline-flex items-center justify-center h-9 w-9 rounded-full text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18] transition-colors duration-150"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>

            <a
              href="/store"
              onClick={(e) => {
                e.preventDefault();
                setMegaOpen(false);
                onNavigate('/store');
              }}
              aria-label="Jammu Store"
              className="hidden md:inline-flex items-center justify-center h-9 w-9 rounded-full text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18] transition-colors duration-150"
            >
              <MapPin className="w-4 h-4" strokeWidth={1.5} />
            </a>

            {isStrictAdmin(user) && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className={`hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                  currentRoute === '/admin'
                    ? 'border-[#4CC38A] bg-[#4CC38A]/15 text-[#4CC38A]'
                    : 'border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-[#4CC38A]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] whitespace-nowrap transition-colors duration-150 cursor-pointer"
              aria-label={user ? 'Open account' : 'Log in or sign up'}
            >
              <User className="w-3.5 h-3.5 text-[#AAA398]" strokeWidth={1.5} />
              <span>{user ? user.name.split(' ')[0] : 'Sign in'}</span>
            </button>

            <button
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span>Bag</span>
              {cartCount > 0 && (
                <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs font-medium px-1.5 py-0.5 rounded-full bg-[#12110F] text-[#EFE9DE]">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Trigger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-full text-[#EFE9DE] hover:bg-[#1C1A18] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Desktop Mega-Menu Island */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="hidden lg:block mt-3 rounded-[24px] border border-[#EFE9DE]/12 bg-[#12110F]/98 backdrop-blur-md p-8"
            >
              <div className="grid grid-cols-4 gap-6 divide-x divide-[#EFE9DE]/8">
                {/* Column 1 */}
                <div className="flex flex-col pr-2">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8">
                    <Layers className="h-5 w-5 text-[#AAA398]" strokeWidth={1.5} />
                  </div>
                  <h4 className="mb-1 text-sm font-medium text-[#EFE9DE]">
                    Heavyweight Blanks
                  </h4>
                  <p className="mb-4 text-xs leading-relaxed text-[#AAA398]">
                    400–450 GSM German cotton, double zippers, and enzyme acid-wash silhouettes.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href="/drops"
                      onClick={(e) => {
                        e.preventDefault();
                        setMegaOpen(false);
                        onNavigate('/drops');
                      }}
                      className="inline-flex items-center gap-1.5 h-7 rounded-full border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] px-3 text-xs text-[#EFE9DE] transition-colors"
                    >
                      All drops
                    </a>
                    <a
                      href="/bulk"
                      onClick={(e) => {
                        e.preventDefault();
                        setMegaOpen(false);
                        onNavigate('/bulk');
                      }}
                      className="inline-flex items-center gap-1.5 h-7 rounded-full border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] px-3 text-xs text-[#EFE9DE] transition-colors"
                    >
                      Bulk &amp; squad
                    </a>
                    {onOpenFitFinder && (
                      <button
                        type="button"
                        onClick={() => {
                          setMegaOpen(false);
                          onOpenFitFinder();
                        }}
                        className="inline-flex items-center gap-1.5 h-7 rounded-full border border-[#FF4D1C]/35 bg-[#FF4D1C]/12 hover:bg-[#FF4D1C]/20 px-3 text-xs text-[#FF4D1C] transition-colors cursor-pointer"
                      >
                        Fit quiz
                      </button>
                    )}
                  </div>
                </div>

                {/* Column 2 */}
                <div className="flex flex-col gap-3 pl-6">
                  <h4 className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                    Silhouettes
                  </h4>
                  <a
                    href="/drops"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/drops');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    450 GSM German Cotton Hoodies
                  </a>
                  <a
                    href="/drops"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/drops');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Double Zipper Boxy Hoodies
                  </a>
                  <a
                    href="/drops"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/drops');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Boxy Fit Acid Wash
                  </a>
                  <a
                    href="/drops"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/drops');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Waffle Knit &amp; Oversized Tees
                  </a>
                </div>

                {/* Column 3 */}
                <div className="flex flex-col gap-3 pl-6">
                  <h4 className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                    Print Editions
                  </h4>
                  <a
                    href="/studio"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/studio');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Jammu De Dogre · जम्मू
                  </a>
                  <a
                    href="/studio"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/studio');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Mahakal · रुद्र Edition
                  </a>
                  <a
                    href="/store"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/store');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Jammu Flagship Store
                  </a>
                  <a
                    href="/craft"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/craft');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Fabric &amp; 450 GSM Standards
                  </a>
                  <a
                    href="/founder"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/founder');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Founder &amp; Brand Story
                  </a>
                  <a
                    href="/feature"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/feature');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Feature Yourself (3–7 Days)
                  </a>
                  <a
                    href="/faq"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/faq');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Shipping, Returns &amp; FAQ
                  </a>
                  <a
                    href="/studio"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/studio');
                    }}
                    className="text-sm text-[#AAA398] hover:text-[#EFE9DE] transition-colors"
                  >
                    Upload Your Own Art
                  </a>
                </div>

                {/* Column 4 */}
                <div className="flex flex-col pl-6">
                  <h4 className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-3">
                    Featured
                  </h4>
                  <a
                    href="/studio"
                    onClick={(e) => {
                      e.preventDefault();
                      setMegaOpen(false);
                      onNavigate('/studio');
                    }}
                    className="group flex h-full flex-col justify-between rounded-[14px] border border-[#FF4D1C]/40 bg-[#1C1A18] p-5 hover:border-[#FF4D1C] transition-colors"
                  >
                    <div>
                      <span className="inline-block rounded-md bg-[#12110F] border border-[#EFE9DE]/10 px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C] mb-3">
                        Custom Lab
                      </span>
                      <h4 className="text-sm font-medium text-[#EFE9DE] mb-1.5">
                        Build your custom hoodie
                      </h4>
                      <p className="text-xs text-[#AAA398] leading-relaxed">
                        Preview 11 colorways, front or back placement, and custom text before ordering.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center text-xs font-medium text-[#FF4D1C]">
                      <span>Open studio</span>
                      <ArrowUpRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
                    </div>
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Slide-Over Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm pointer-events-auto lg:hidden"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: EASE }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[300px] bg-[#12110F] border-l border-[#EFE9DE]/10 p-6 flex flex-col gap-6 pointer-events-auto lg:hidden"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ClothicoLogo size={30} />
                  <span className="font-[family-name:var(--font-display)] text-base font-medium text-[#EFE9DE]">
                    CLOTHICO
                  </span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full bg-[#1C1A18] text-[#EFE9DE] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex flex-col gap-4">
                <a
                  href="/drops"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/drops');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Drops
                </a>

                <a
                  href="/studio"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/studio');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Custom studio
                </a>

                <a
                  href="/rack"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/rack');
                  }}
                  className="text-base font-medium text-[#FF4D1C]"
                >
                  3D Archive Rack
                </a>

                <div>
                  <button
                    type="button"
                    onClick={() => setMobileDropsOpen(!mobileDropsOpen)}
                    className="w-full flex items-center justify-between text-base font-medium text-[#EFE9DE] cursor-pointer"
                  >
                    <span>Collections</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#8A847A] transition-transform duration-200 ${
                        mobileDropsOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>
                  {mobileDropsOpen && (
                    <div className="mt-3 ml-2 flex flex-col gap-2.5 border-l border-[#EFE9DE]/10 pl-4">
                      <a
                        href="/drops"
                        onClick={(e) => {
                          e.preventDefault();
                          setMobileOpen(false);
                          onNavigate('/drops');
                        }}
                        className="text-sm text-[#AAA398] hover:text-[#EFE9DE]"
                      >
                        450 GSM Hoodies
                      </a>
                      <a
                        href="/drops"
                        onClick={(e) => {
                          e.preventDefault();
                          setMobileOpen(false);
                          onNavigate('/drops');
                        }}
                        className="text-sm text-[#AAA398] hover:text-[#EFE9DE]"
                      >
                        Double Zipper Boxy
                      </a>
                      <a
                        href="/drops"
                        onClick={(e) => {
                          e.preventDefault();
                          setMobileOpen(false);
                          onNavigate('/drops');
                        }}
                        className="text-sm text-[#AAA398] hover:text-[#EFE9DE]"
                      >
                        Acid Wash &amp; Tees
                      </a>
                    </div>
                  )}
                </div>

                <a
                  href="/craft"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/craft');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Fabric &amp; GSM
                </a>

                <a
                  href="/store"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/store');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Jammu store
                </a>

                <a
                  href="/founder"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/founder');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Founder
                </a>

                <a
                  href="/feature"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/feature');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  Feature yourself
                </a>

                <a
                  href="/faq"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/faq');
                  }}
                  className="text-base font-medium text-[#EFE9DE]"
                >
                  FAQ
                </a>
              </div>

              <div className="mt-auto flex flex-col gap-2.5">
                {isStrictAdmin(user) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigate('/admin');
                    }}
                    className="h-10 rounded-full border border-[#4CC38A]/40 bg-[#4CC38A]/10 text-xs font-medium text-[#4CC38A] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                    <span>Admin Panel</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth();
                  }}
                  className="h-10 rounded-full border border-[#EFE9DE]/12 bg-[#1C1A18] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                  <span>{user ? user.name : 'Log in / Sign up'}</span>
                </button>
                <a
                  href={BRAND_INFO.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-10 rounded-full border border-[#EFE9DE]/12 bg-[#1C1A18] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-2"
                >
                  <InstagramIcon className="w-4 h-4" />
                  <span>@cl_othico</span>
                </a>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCart();
                  }}
                  className="h-10 rounded-full bg-[#FF4D1C] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
                  <span>Open bag ({cartCount})</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};
