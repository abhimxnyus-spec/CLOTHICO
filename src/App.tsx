import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Hero } from './components/Hero';
import {
  DropMarquee,
  CustomStudioSteps,
  DropCountdownBanner,
  InstagramLookbookStrip,
  FloatingWhatsAppButton,
} from './components/LandingSections';
import { ProductCatalog } from './components/ProductCatalog';
import { ShowcaseCarousel } from './components/ShowcaseCarousel';
import { CraftAndStore } from './components/CraftAndStore';
import { FounderSection } from './components/FounderSection';
import { ReviewsSection } from './components/ReviewsSection';
import { FeatureYourselfSection } from './components/FeatureYourselfSection';
import { OrderFaqSection } from './components/OrderFaqSection';
import type { FontPairing } from './components/FontPreviewPage';
import type { ClothicoUser } from './components/AuthModal';
import { apiFetch } from './utils/api';
import { isStrictAdmin } from './utils/security';
import { Footer16 } from './components/Footer16';
import { PageBackBar } from './components/PageBackBar';
import { ScrollProgressBar, CinematicReveal } from './components/ScrollEffects';

const CustomStudio = lazy(() =>
  import('./components/CustomStudio').then((m) => ({ default: m.CustomStudio }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const OrderTrackingPage = lazy(() =>
  import('./components/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const LegalPage = lazy(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const BulkOrderPage = lazy(() =>
  import('./components/BulkOrderPage').then((m) => ({ default: m.BulkOrderPage }))
);
const FitFinderModal = lazy(() =>
  import('./components/FitFinderModal').then((m) => ({ default: m.FitFinderModal }))
);
const FontPreviewPage = lazy(() =>
  import('./components/FontPreviewPage').then((m) => ({ default: m.FontPreviewPage }))
);
const ProductQuickViewModal = lazy(() =>
  import('./components/ProductQuickViewModal').then((m) => ({ default: m.ProductQuickViewModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const CustomerDashboard = lazy(() =>
  import('./components/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard }))
);
const ArchiveRackPage = lazy(() =>
  import('./components/ArchiveRackPage').then((m) => ({ default: m.ArchiveRackPage }))
);
import {
  getStoredProducts,
  type Product,
  type ColorOption,
  type CartItem,
  BRAND_INFO,
} from './data/products';

const CART_STORAGE_KEY = 'clothico_bag_v1';
const SESSION_STORAGE_KEY = 'clothico_session_v1';
const ADMIN_ACTIVITY_KEY = 'clothico_admin_last_active_v1';
const ADMIN_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

export type AppRoute =
  | '/'
  | '/drops'
  | '/studio'
  | '/craft'
  | '/store'
  | '/founder'
  | '/feature'
  | '/admin'
  | '/account'
  | '/faq'
  | '/fonts'
  | '/track-order'
  | '/privacy'
  | '/terms'
  | '/returns'
  | '/bulk'
  | '/rack'
  | `/product/${string}`;

const VALID_ROUTES: string[] = [
  '/',
  '/drops',
  '/rack',
  '/studio',
  '/craft',
  '/store',
  '/founder',
  '/feature',
  '/admin',
  '/account',
  '/faq',
  '/fonts',
  '/track-order',
  '/privacy',
  '/terms',
  '/returns',
  '/bulk',
];
const FONT_STORAGE_KEY = 'clothico_font_v1';

function normalizeRoute(pathname: string): AppRoute {
  if (pathname.startsWith('/product/') && pathname.length > '/product/'.length) {
    return pathname as AppRoute;
  }
  if (VALID_ROUTES.includes(pathname)) {
    return pathname as AppRoute;
  }
  return '/';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname)
  );

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [studioProduct, setStudioProduct] = useState<Product | null>(null);
  const [studioColor, setStudioColor] = useState<ColorOption | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickViewColor, setQuickViewColor] = useState<ColorOption | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isFitFinderOpen, setIsFitFinderOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [activeFontId, setActiveFontId] = useState<string>('hp-simplified');
  const [trackedOrderId, setTrackedOrderId] = useState<string>('');

  const handleSelectFont = (pairing: FontPairing) => {
    setActiveFontId(pairing.id);
    document.documentElement.style.setProperty('--font-display', pairing.displayFont);
    document.documentElement.style.setProperty('--font-sans', pairing.sansFont);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, pairing.id);
    } catch {
      // ignore storage issues
    }
  };
  const [currentUser, setCurrentUser] = useState<ClothicoUser | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as ClothicoUser;
      if (parsed.role === 'admin' && !isStrictAdmin(parsed)) {
        return { ...parsed, role: 'customer' };
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const currentDepthRef = useRef<number>(
    typeof window !== 'undefined' &&
      typeof window.history.state?.clothicoDepth === 'number'
      ? (window.history.state.clothicoDepth as number)
      : 0
  );

  useEffect(() => {
    const existing =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    if (typeof existing.clothicoDepth !== 'number') {
      window.history.replaceState(
        { ...existing, clothicoDepth: 0 },
        '',
        window.location.pathname + window.location.search + window.location.hash
      );
      currentDepthRef.current = 0;
    }

    const onPopState = (e: PopStateEvent) => {
      const st =
        e.state && typeof e.state === 'object'
          ? (e.state as Record<string, unknown>)
          : {};
      if (typeof st.clothicoDepth === 'number') {
        currentDepthRef.current = st.clothicoDepth;
      }
      const nextRoute = normalizeRoute(window.location.pathname);
      setRoute((prev) => {
        if (prev !== nextRoute) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
        return nextRoute;
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: AppRoute) => {
    const existing =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    const hasModal = Boolean(existing.clothicoModal);

    if (window.location.pathname !== to) {
      if (hasModal) {
        // Replace transient modal entry so Back returns cleanly to the origin page
        window.history.replaceState(
          { clothicoDepth: currentDepthRef.current },
          '',
          to
        );
      } else {
        const nextDepth = currentDepthRef.current + 1;
        window.history.pushState({ clothicoDepth: nextDepth }, '', to);
        currentDepthRef.current = nextDepth;
      }
    } else if (hasModal) {
      window.history.replaceState(
        { clothicoDepth: currentDepthRef.current },
        '',
        to
      );
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback((fallback: AppRoute = '/') => {
    if (currentDepthRef.current > 0) {
      window.history.back();
      return;
    }
    window.history.replaceState({ clothicoDepth: 0 }, '', fallback);
    currentDepthRef.current = 0;
    setRoute(fallback);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleAuthSuccess = (user: ClothicoUser) => {
    const safeUser: ClothicoUser = isStrictAdmin(user)
      ? user
      : { ...user, role: 'customer' };
    setCurrentUser(safeUser);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
      if (isStrictAdmin(safeUser)) {
        localStorage.setItem(ADMIN_ACTIVITY_KEY, String(Date.now()));
      }
    } catch {
      // ignore storage issues
    }
  };

  const handleLogout = useCallback(() => {
    void apiFetch('/auth/logout', { method: 'POST' }).catch(() => {
      // ignore when backend API is not running
    });
    setCurrentUser(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(ADMIN_ACTIVITY_KEY);
    } catch {
      // ignore storage issues
    }
  }, []);

  // Hydrate & verify session truth from server cookie (/api/auth/me)
  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/auth/me', { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 401) {
          // Only clear if we actually had a local session claiming to be logged in
          setCurrentUser((prev) => {
            if (!prev) return null;
            try {
              localStorage.removeItem(SESSION_STORAGE_KEY);
              localStorage.removeItem(ADMIN_ACTIVITY_KEY);
            } catch {
              // ignore
            }
            return null;
          });
          return;
        }
        if (!res.ok) return; // keep existing state when offline/404 in dev
        const data = (await res.json()) as { user?: ClothicoUser };
        if (!data?.user?.email) return;
        const verified: ClothicoUser = isStrictAdmin(data.user)
          ? data.user
          : { ...data.user, role: 'customer' };
        setCurrentUser(verified);
        try {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(verified));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Offline or backend API not running — retain current state gracefully
      });
    return () => controller.abort();
  }, []);

  // Auto-logout admin after 5 minutes of inactivity
  useEffect(() => {
    if (!isStrictAdmin(currentUser)) return;

    try {
      const last = Number(localStorage.getItem(ADMIN_ACTIVITY_KEY) || '0');
      if (last > 0 && Date.now() - last >= ADMIN_IDLE_TIMEOUT_MS) {
        handleLogout();
        if (window.location.pathname === '/admin') {
          navigate('/');
        }
        return;
      }
    } catch {
      // ignore
    }

    let timerId: number;
    const resetTimer = () => {
      try {
        localStorage.setItem(ADMIN_ACTIVITY_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        handleLogout();
        if (window.location.pathname === '/admin') {
          navigate('/');
        }
      }, ADMIN_IDLE_TIMEOUT_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [currentUser, handleLogout, navigate]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota issues
    }
  }, [cart]);

  const handleAddToCart = (
    product: Product,
    size: string,
    color: ColorOption
  ) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          !item.isCustom &&
          item.productId === product.id &&
          item.size === size &&
          item.color.id === color.id
      );
      if (existing) {
        return prev.map((item) =>
          item.cartId === existing.cartId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          cartId: `${product.id}-${size}-${color.id}-${Date.now()}`,
          productId: product.id,
          name: product.name,
          garmentType: product.garmentType,
          price: product.price,
          size,
          color,
          quantity: 1,
        },
      ];
    });
  };

  const handleAddCustomToCart = (customItem: CartItem) => {
    setCart((prev) => [...prev, customItem]);
    setIsCartOpen(true);
  };

  const handleCustomizeProduct = (product: Product, color: ColorOption) => {
    setStudioProduct(product);
    setStudioColor(color);
    navigate('/studio');
  };

  const handleUpdateQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartId === cartId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const [liveProducts, setLiveProducts] = useState<Product[]>(() =>
    getStoredProducts()
  );

  useEffect(() => {
    const sync = () => setLiveProducts(getStoredProducts());
    window.addEventListener('clothico-products-updated', sync);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    fetch('/api/products', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { products?: Product[] } | null) => {
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          localStorage.setItem('clothico_products_v1', JSON.stringify(data.products));
          localStorage.setItem('clothico_products_synced_v1', '1');
          setLiveProducts(data.products.filter((p) => !p.hidden));
          window.dispatchEvent(new Event('clothico-products-updated'));
        }
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    fetch('/api/features', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { submissions?: unknown[] } | null) => {
        if (data && Array.isArray(data.submissions)) {
          localStorage.setItem('clothico_featured_v1', JSON.stringify(data.submissions));
          localStorage.setItem('clothico_featured_synced_v1', '1');
          window.dispatchEvent(new Event('clothico-features-updated'));
        }
      })
      .catch(() => {});
    fetch('/api/promos', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { promos?: unknown[] } | null) => {
        if (data?.promos && data.promos.length > 0) {
          localStorage.setItem('clothico_coupons_v1', JSON.stringify(data.promos));
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener('clothico-products-updated', sync);
    };
  }, []);

  if (route === '/account') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#161513] flex items-center justify-center text-xs text-[#AAA398]">
              Loading Customer Dashboard...
            </div>
          }
        >
          <CustomerDashboard
            user={currentUser}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBackToStore={() => goBack('/')}
            onLogout={handleLogout}
            onAddToCart={handleAddToCart}
          />
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            user={currentUser}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onOpenAdmin={() => navigate('/admin')}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  if (route === '/admin') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#161513] flex items-center justify-center text-xs text-[#AAA398]">
              Loading Admin Panel...
            </div>
          }
        >
          <AdminDashboard
            user={currentUser}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBackToStore={() => goBack('/')}
            onLogout={handleLogout}
          />
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            user={currentUser}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onOpenAdmin={() => navigate('/admin')}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen flex flex-col bg-[#161513] text-[#EFE9DE] selection:bg-[#FF4D1C] selection:text-[#12110F] ${
          showAnnouncement ? 'pt-10' : ''
        }`}
      >
        <AnnouncementBar
          visible={showAnnouncement}
          onDismiss={() => setShowAnnouncement(false)}
          onNavigate={navigate}
        />
        <ScrollProgressBar />
        <Navbar
          cartCount={totalCount}
          onOpenCart={() => setIsCartOpen(true)}
          user={currentUser}
          onOpenAuth={() =>
            currentUser && !isStrictAdmin(currentUser)
              ? navigate('/account')
              : setIsAuthOpen(true)
          }
          currentRoute={route}
          onNavigate={navigate}
          onOpenFitFinder={() => setIsFitFinderOpen(true)}
          hasAnnouncement={showAnnouncement}
        />

        <main className="flex-1">
          {route === '/' && (
            <>
              <Hero onNavigate={navigate} />
              <DropMarquee />
              <CinematicReveal>
                <ShowcaseCarousel
                  products={liveProducts}
                  onAddToCart={handleAddToCart}
                  onOpenProduct={(id) => navigate(`/product/${id}`)}
                  onViewAll={() => navigate('/drops')}
                />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <CustomStudioSteps onNavigate={navigate} />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <DropCountdownBanner />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <FounderSection />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <FeatureYourselfSection
                  compact
                  onNavigateFeature={() => navigate('/feature')}
                  onBuyProduct={(productId) => {
                    navigate(`/product/${productId}`);
                  }}
                />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <InstagramLookbookStrip />
              </CinematicReveal>
              <CinematicReveal delay={0.05}>
                <ReviewsSection />
              </CinematicReveal>
            </>
          )}

          {route === '/drops' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <ProductCatalog
                onAddToCart={handleAddToCart}
                onCustomizeProduct={handleCustomizeProduct}
                onQuickView={(prod) => {
                  navigate(`/product/${prod.id}`);
                }}
              />
            </div>
          )}

          {route === '/rack' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <Suspense
                fallback={
                  <div className="py-24 text-center text-xs text-[#AAA398]">
                    Loading Archive Rack...
                  </div>
                }
              >
                <ArchiveRackPage
                  onAddToCart={handleAddToCart}
                  onCustomizeProduct={handleCustomizeProduct}
                  onOpenProduct={(id) => navigate(`/product/${id}`)}
                />
              </Suspense>
            </div>
          )}

          {route === '/studio' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <Suspense
                fallback={
                  <div className="py-24 text-center text-xs text-[#AAA398]">
                    Loading Custom Studio...
                  </div>
                }
              >
                <CustomStudio
                  preselectedProduct={studioProduct}
                  preselectedColor={studioColor}
                  onAddCustomToCart={handleAddCustomToCart}
                />
              </Suspense>
            </div>
          )}

          {route === '/craft' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <CraftAndStore showStore={false} />
            </div>
          )}

          {route === '/store' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <CraftAndStore showCraft={false} />
            </div>
          )}

          {route === '/founder' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <FounderSection />
            </div>
          )}

          {route === '/feature' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <FeatureYourselfSection
                onBuyProduct={(productId) => {
                  navigate(`/product/${productId}`);
                }}
              />
            </div>
          )}

          {route === '/faq' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <OrderFaqSection />
            </div>
          )}

          {route === '/track-order' && (
            <div className="pt-16">
              <Suspense fallback={<div className="py-24 text-center text-xs text-[#AAA398]">Loading...</div>}>
                <OrderTrackingPage
                  user={currentUser}
                  initialOrderId={trackedOrderId}
                  onBack={() => goBack('/')}
                />
              </Suspense>
            </div>
          )}

          {route === '/bulk' && (
            <div className="pt-16">
              <Suspense fallback={<div className="py-24 text-center text-xs text-[#AAA398]">Loading...</div>}>
                <BulkOrderPage onBack={() => goBack('/')} />
              </Suspense>
            </div>
          )}

          {(route === '/privacy' || route === '/terms' || route === '/returns') && (
            <div className="pt-16">
              <Suspense fallback={<div className="py-24 text-center text-xs text-[#AAA398]">Loading...</div>}>
                <LegalPage
                  type={route.slice(1) as 'privacy' | 'terms' | 'returns'}
                  onBack={() => goBack('/')}
                />
              </Suspense>
            </div>
          )}

          {route.startsWith('/product/') && (
            <div className="pt-16">
              <Suspense fallback={<div className="py-24 text-center text-xs text-[#AAA398]">Loading...</div>}>
                <ProductDetailPage
                  productId={route.replace('/product/', '')}
                  onBack={() => goBack('/drops')}
                  onGoDrops={() => navigate('/drops')}
                  onAddToCart={handleAddToCart}
                  onCustomizeProduct={handleCustomizeProduct}
                  onOpenProduct={(id) => navigate(`/product/${id}`)}
                />
              </Suspense>
            </div>
          )}

          {route === '/fonts' && (
            <div>
              <PageBackBar onBack={() => goBack('/')} />
              <Suspense fallback={<div className="py-24 text-center text-xs text-[#AAA398]">Loading...</div>}>
                <FontPreviewPage
                  activeFontId={activeFontId}
                  onSelectFont={handleSelectFont}
                />
              </Suspense>
            </div>
          )}
        </main>

        <Footer16
          brandName="CLOTHICO"
          tagline={`Wear the change. Customised 400–450 GSM\nGerman cotton hoodies & street tees from ${BRAND_INFO.location}.`}
          onNavigate={navigate}
          columns={[
            {
              title: 'Shop',
              links: [
                { label: 'All drops', href: '/drops' },
                { label: 'Archive rack', href: '/rack' },
                { label: 'Custom studio', href: '/studio' },
                { label: 'Bulk & squad', href: '/bulk' },
                { label: 'Feature yourself', href: '/feature' },
                { label: 'Fabric & GSM', href: '/craft' },
              ],
            },
            {
              title: 'Store',
              links: [
                { label: 'Ranibagh flagship', href: '/store' },
                { label: 'Founder & owner', href: '/founder' },
                { label: 'Store directions', href: BRAND_INFO.storeMapUrl },
                { label: `Call ${BRAND_INFO.phone}`, href: `tel:${BRAND_INFO.phone}` },
              ],
            },
            {
              title: 'Help',
              links: [
                { label: 'Track order', href: '/track-order' },
                { label: 'Shipping & returns', href: '/returns' },
                { label: 'Order FAQ', href: '/faq' },
                { label: 'DM @cl_othico', href: BRAND_INFO.instagramUrl },
              ],
            },
          ]}
          legalLinks={[
            { label: 'Privacy policy', href: '/privacy' },
            { label: 'Terms of service', href: '/terms' },
            { label: 'Returns & exchanges', href: '/returns' },
          ]}
          socials={[
            {
              label: 'CLOTHICO Instagram',
              href: BRAND_INFO.instagramUrl,
              icon: 'instagram',
            },
            {
              label: 'CLOTHICO WhatsApp',
              href: `https://wa.me/${BRAND_INFO.whatsappNumber}`,
              icon: 'whatsapp',
            },
            {
              label: 'Call CLOTHICO',
              href: `tel:${BRAND_INFO.phone}`,
              icon: 'phone',
            },
            {
              label: 'Jammu Store Map',
              href: BRAND_INFO.storeMapUrl,
              icon: 'map',
            },
          ]}
          copyright={`© ${new Date().getFullYear()} CLOTHICO (${BRAND_INFO.handle}) · Jammu`}
        />

        <Suspense fallback={null}>
          <ProductQuickViewModal
            product={quickViewProduct}
            initialColor={quickViewColor}
            onClose={() => setQuickViewProduct(null)}
            onAddToCart={handleAddToCart}
            onCustomizeProduct={handleCustomizeProduct}
          />

          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            user={currentUser}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onOpenAdmin={() => navigate('/admin')}
          />

          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            items={cart}
            user={currentUser}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={() => setCart([])}
            onTrackOrder={(ordId) => {
              setTrackedOrderId(ordId);
              navigate('/track-order');
            }}
          />

          <FitFinderModal
            isOpen={isFitFinderOpen}
            onClose={() => setIsFitFinderOpen(false)}
            onSelectProduct={(prod, col) => {
              setQuickViewProduct(prod);
              setQuickViewColor(col);
            }}
          />
        </Suspense>

        <FloatingWhatsAppButton />
      </div>
    </MotionConfig>
  );
}

export default App;
