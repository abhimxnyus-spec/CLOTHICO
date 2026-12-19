import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  User,
  LifeBuoy,
  ArrowLeft,
  Menu,
  X,
  Search,
  ShoppingBag,
  LogOut,
  Check,
  Plus,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { type ClothicoUser } from './AuthModal';
import {
  getStoredProducts,
  CLOTHICO_COLORS,
  type Product,
  type ColorOption,
} from '../data/products';
import {
  getWishlistIds,
  toggleWishlistId,
} from '../utils/storeExtras';
import { calculateOrderGst } from '../utils/gst';
import { InlineAction } from './InlineAction';

interface StoredOrderRecord {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address?: string;
  paymentMethod?: string;
  items: unknown[];
  total: number;
  status?: string;
  createdAt: number;
}

function getOrders(): StoredOrderRecord[] {
  try {
    const raw = localStorage.getItem('clothico_orders_v1');
    return raw ? (JSON.parse(raw) as StoredOrderRecord[]) : [];
  } catch {
    return [];
  }
}
import { sanitizeText } from '../utils/security';
import { apiFetch } from '../utils/api';

type CustomerTab =
  | 'overview'
  | 'orders'
  | 'wishlist'
  | 'addresses'
  | 'profile'
  | 'support';

interface SavedAddress {
  id: string;
  label: string;
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pin: string;
  isDefault: boolean;
}

interface FitProfile {
  name: string;
  email: string;
  phone: string;
  dob: string;
  topSize: string;
  bottomSize: string;
  fit: string;
  notifOrder: boolean;
  notifDrops: boolean;
  notifSale: boolean;
}

interface SupportTicket {
  id: string;
  order: string;
  type: string;
  message: string;
  date: string;
}

interface CustomerDashboardProps {
  user: ClothicoUser | null;
  onOpenAuth: () => void;
  onBackToStore: () => void;
  onLogout: () => void;
  onAddToCart: (product: Product, size: string, color: ColorOption) => void;
}

const ADDR_KEY = 'clothico_customer_addresses_v1';
const FIT_KEY = 'clothico_customer_fit_v1';
const TICKETS_KEY = 'clothico_customer_tickets_v1';

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  user,
  onOpenAuth,
  onBackToStore,
  onLogout,
  onAddToCart,
}) => {
  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const [products] = useState<Product[]>(() => getStoredProducts());
  const [orders, setOrders] = useState<StoredOrderRecord[]>(() => getOrders());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlistIds());
  const [wishlistSizes, setWishlistSizes] = useState<Record<string, string>>({});

  const [addresses, setAddresses] = useState<SavedAddress[]>(() => {
    try {
      const raw = localStorage.getItem(ADDR_KEY);
      if (raw) return JSON.parse(raw) as SavedAddress[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'addr-default-1',
        label: 'Home',
        name: user?.name || 'CLOTHICO Member',
        phone: user?.phone || '+91 60055 69744',
        street: 'Ranibagh, Airport Road, Near Satwari',
        city: 'Jammu',
        state: 'J&K',
        pin: '180003',
        isDefault: true,
      },
    ];
  });

  const [profile, setProfile] = useState<FitProfile>(() => {
    try {
      const raw = localStorage.getItem(FIT_KEY);
      if (raw) return JSON.parse(raw) as FitProfile;
    } catch {
      // ignore
    }
    return {
      name: user?.name || 'CLOTHICO Member',
      email: user?.email || '',
      phone: user?.phone || '',
      dob: '',
      topSize: 'L',
      bottomSize: '32',
      fit: 'Oversized',
      notifOrder: true,
      notifDrops: true,
      notifSale: false,
    };
  });

  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    try {
      const raw = localStorage.getItem(TICKETS_KEY);
      return raw ? (JSON.parse(raw) as SupportTicket[]) : [];
    } catch {
      return [];
    }
  });

  // Modals
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrName, setAddrName] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Jammu');
  const [addrState, setAddrState] = useState('J&K');
  const [addrPin, setAddrPin] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);

  const [returnOrder, setReturnOrder] = useState<StoredOrderRecord | null>(null);
  const [returnType, setReturnType] = useState('Size Exchange');
  const [returnSize, setReturnSize] = useState('L');
  const [returnReason, setReturnReason] = useState('Fit is too loose / oversized');

  const [invoiceOrder, setInvoiceOrder] = useState<StoredOrderRecord | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ticketOrder, setTicketOrder] = useState('General Inquiry');
  const [ticketType, setTicketType] = useState('Delivery & Tracking');
  const [ticketMsg, setTicketMsg] = useState('');

  useEffect(() => {
    setOrders(getOrders());
    setWishlistIds(getWishlistIds());
    if (!user) return;
    void apiFetch('/my-orders')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { orders?: StoredOrderRecord[] } | null) => {
        if (data?.orders && data.orders.length > 0) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
    void apiFetch('/customer/profile')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            addresses?: SavedAddress[] | null;
            fit?: FitProfile | null;
            tickets?: SupportTicket[] | null;
            wishlist?: string[] | null;
          } | null
        ) => {
          if (data?.addresses) setAddresses(data.addresses);
          if (data?.fit) setProfile(data.fit);
          if (data?.tickets) setTickets(data.tickets);
          if (Array.isArray(data?.wishlist) && data.wishlist.length > 0) {
            setWishlistIds(data.wishlist);
            try {
              localStorage.setItem('clothico_wishlist_v1', JSON.stringify(data.wishlist));
            } catch {
              // ignore
            }
          }
        }
      )
      .catch(() => {});
  }, [activeTab, user]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  if (!user) {
    return (
      <section className="py-24 bg-[#161513] min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/10 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#262421] border border-[#EFE9DE]/10 flex items-center justify-center mx-auto">
            <User className="w-5 h-5 text-[#FF4D1C]" strokeWidth={1.5} />
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#EFE9DE]">
            Sign in to your account
          </h1>
          <p className="text-xs text-[#AAA398] leading-relaxed">
            Track your CLOTHICO drops, manage saved addresses, wishlist items, and fit preferences.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-5 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
            >
              Sign in / Create account
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="h-10 px-5 rounded-xl border border-[#EFE9DE]/12 bg-[#262421] text-[#EFE9DE] text-xs font-medium cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      </section>
    );
  }

  const customerOrders = orders.filter(
    (o) =>
      !o.customerEmail ||
      o.customerEmail.toLowerCase() === user.email.toLowerCase() ||
      o.customerPhone === user.phone
  );

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const activeCount = customerOrders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  ).length;
  const latestActiveOrder =
    customerOrders.find((o) => o.status !== 'Delivered' && o.status !== 'Cancelled') ??
    customerOrders[0];

  const initials = (user.name || 'CM')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems: {
    id: CustomerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'My Orders', icon: Package, badge: customerOrders.length },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistProducts.length },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile & Fit', icon: User },
    { id: 'support', label: 'Support & Returns', icon: LifeBuoy },
  ];

  const tabTitles: Record<CustomerTab, string> = {
    overview: 'Account Overview',
    orders: 'My Orders',
    wishlist: 'Wishlist',
    addresses: 'Saved Addresses',
    profile: 'Profile & Fit Preferences',
    support: 'Support & Returns',
  };

  const filteredOrders = customerOrders.filter((o) => {
    const matchesStatus =
      orderFilter === 'All' || (o.status ?? 'Pending') === orderFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.orderId.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const nextAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: sanitizeText(addrLabel, 24) || 'Home',
      name: sanitizeText(addrName, 60) || user.name,
      phone: sanitizeText(addrPhone, 20) || user.phone,
      street: sanitizeText(addrStreet, 160),
      city: sanitizeText(addrCity, 40),
      state: sanitizeText(addrState, 40),
      pin: sanitizeText(addrPin, 12),
      isDefault: addrDefault || addresses.length === 0,
    };
    const next = (nextAddr.isDefault
      ? addresses.map((a) => ({ ...a, isDefault: false }))
      : addresses
    ).concat(nextAddr);
    setAddresses(next);
    localStorage.setItem(ADDR_KEY, JSON.stringify(next));
    void apiFetch('/customer/profile', {
      method: 'POST',
      body: JSON.stringify({ addresses: next }),
    }).catch(() => {});
    setAddrModalOpen(false);
    setAddrStreet('');
    setAddrPin('');
    showToast('Address saved');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(FIT_KEY, JSON.stringify(profile));
    void apiFetch('/customer/profile', {
      method: 'POST',
      body: JSON.stringify({ fit: profile }),
    }).catch(() => {});
    showToast('Profile & Fit Preferences saved');
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(ticketMsg, 400);
    if (!clean) return;
    const next: SupportTicket[] = [
      {
        id: `TKT-${Math.floor(10000 + Math.random() * 90000)}`,
        order: ticketOrder,
        type: ticketType,
        message: clean,
        date: new Date().toLocaleDateString('en-IN'),
      },
      ...tickets,
    ];
    setTickets(next);
    localStorage.setItem(TICKETS_KEY, JSON.stringify(next));
    void apiFetch('/customer/profile', {
      method: 'POST',
      body: JSON.stringify({ tickets: next }),
    }).catch(() => {});
    setTicketMsg('');
    showToast('Support ticket submitted');
  };

  return (
    <div className="min-h-screen bg-[#161513] text-[#EFE9DE] flex">
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] bg-[#1C1A18] border border-[#FF4D1C]/40 text-[#EFE9DE] px-4 py-3 rounded-xl shadow-2xl text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-[#4CC38A]" />
          <span>{toast}</span>
        </div>
      )}

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen w-72 lg:w-64 bg-[#12110F] border-r border-[#EFE9DE]/8 flex flex-col justify-between transition-transform duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-[0.22em] uppercase text-[#EFE9DE] block">
                CLOTHICO
              </span>
              <span className="text-[10px] font-[family-name:var(--font-mono)] uppercase tracking-[0.18em] text-[#FF4D1C]">
                Customer Studio
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#AAA398] hover:bg-[#1C1A18]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8 mb-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FF4D1C] text-[#12110F] flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#EFE9DE] truncate">{user.name}</p>
              <p className="text-[11px] text-[#4CC38A] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4CC38A]" />
                Clothico Insider
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF4D1C] text-[#12110F] font-semibold'
                      : 'text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#1C1A18]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full font-[family-name:var(--font-mono)] text-[10px] ${
                        active
                          ? 'bg-[#12110F]/20 text-[#12110F]'
                          : 'bg-[#262421] text-[#EFE9DE]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#EFE9DE]/8 space-y-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full h-9 px-3 rounded-xl border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full h-9 px-3 rounded-xl text-xs font-medium text-[#AAA398] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#161513]/90 backdrop-blur-md border-b border-[#EFE9DE]/8 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#EFE9DE] hover:bg-[#1C1A18]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#EFE9DE] truncate">
              {tabTitles[activeTab]}
            </h1>
          </div>

          <div className="hidden md:flex items-center flex-1 max-w-xs relative">
            <Search className="w-4 h-4 text-[#8A847A] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID (CLT-...)"
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-full text-[#EFE9DE] placeholder:text-[#8A847A] outline-none focus:border-[#FF4D1C]"
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1C1A18] border border-[#FF4D1C]/30 text-[11px] font-[family-name:var(--font-mono)] text-[#FF4D1C] mb-2">
                    CLOTHICO INSIDER · JAMMU
                  </span>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-[#EFE9DE]">
                    Welcome back, {user.name.split(' ')[0]}
                  </h2>
                  <p className="text-xs text-[#AAA398] mt-1">
                    Track your 450 GSM drops, manage addresses, and save your fit profile.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('wishlist')}
                    className="h-9 px-4 rounded-xl border border-[#EFE9DE]/12 bg-[#1C1A18] text-xs font-medium text-[#EFE9DE] cursor-pointer"
                  >
                    View Wishlist
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="h-9 px-4 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                  >
                    All Orders
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8A847A]">Active Orders</p>
                  <p className="font-[family-name:var(--font-display)] text-2xl font-bold mt-2 text-[#EFE9DE]">
                    {activeCount}
                  </p>
                  <p className="text-xs text-[#FF4D1C] mt-1">In progress</p>
                </div>
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8A847A]">Total Orders</p>
                  <p className="font-[family-name:var(--font-display)] text-2xl font-bold mt-2 text-[#EFE9DE]">
                    {customerOrders.length}
                  </p>
                  <p className="text-xs text-[#AAA398] mt-1">Lifetime drops</p>
                </div>
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8A847A]">Wishlist</p>
                  <p className="font-[family-name:var(--font-display)] text-2xl font-bold mt-2 text-[#EFE9DE]">
                    {wishlistProducts.length}
                  </p>
                  <p className="text-xs text-[#AAA398] mt-1">Saved items</p>
                </div>
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8A847A]">My Fit</p>
                  <p className="font-[family-name:var(--font-display)] text-2xl font-bold mt-2 text-[#4CC38A]">
                    {profile.topSize}
                  </p>
                  <p className="text-xs text-[#AAA398] mt-1">{profile.fit} silhouette</p>
                </div>
              </div>

              {latestActiveOrder && (
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE9DE]/8">
                    <div>
                      <span className="text-[11px] font-[family-name:var(--font-mono)] uppercase tracking-wider text-[#FF4D1C]">
                        Live Order Tracker
                      </span>
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold mt-0.5">
                        Order {latestActiveOrder.orderId}
                      </h3>
                      <p className="text-xs text-[#AAA398]">
                        Status: {latestActiveOrder.status ?? 'Pending'} · ₹
                        {latestActiveOrder.total.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedOrders({ [latestActiveOrder.orderId]: true });
                        setActiveTab('orders');
                      }}
                      className="h-9 px-4 rounded-xl bg-[#262421] border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] cursor-pointer self-start sm:self-center"
                    >
                      View Details
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(['Pending', 'Printing', 'Dispatched', 'Delivered'] as const).map(
                      (step, idx) => {
                        const steps = ['Pending', 'Printing', 'Dispatched', 'Delivered'];
                        const currIdx = Math.max(
                          0,
                          steps.indexOf(latestActiveOrder.status ?? 'Pending')
                        );
                        const done = idx <= currIdx;
                        return (
                          <div
                            key={step}
                            className={`p-3 rounded-xl border ${
                              done
                                ? 'bg-[#161513] border-[#FF4D1C]/40'
                                : 'bg-[#161513]/40 border-[#EFE9DE]/6 opacity-50'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#EFE9DE]">{step}</p>
                            <p className="text-[11px] text-[#8A847A] mt-0.5">
                              {done ? 'Completed / Active' : 'Upcoming'}
                            </p>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <InlineAction
                label="Order History"
                icon={<Package className="w-5 h-5" />}
                actionText="Sync Orders"
                successText="Up to date"
                onAction={async () => {
                  const res = await apiFetch('/my-orders');
                  if (!res.ok) throw new Error('Sync failed');
                  const data = (await res.json()) as { orders?: StoredOrderRecord[] };
                  if (Array.isArray(data?.orders)) {
                    setOrders(data.orders);
                    showToast(`Synced ${data.orders.length} order(s)`);
                  }
                }}
              />
              <div className="flex flex-wrap gap-2">
                {['All', 'Pending', 'Printing', 'Dispatched', 'Delivered'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                      orderFilter === st
                        ? 'bg-[#FF4D1C] text-[#12110F]'
                        : 'bg-[#1C1A18] border border-[#EFE9DE]/10 text-[#AAA398]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-10 text-center text-xs text-[#8A847A]">
                  No orders found for this filter.
                </div>
              ) : (
                filteredOrders.map((o) => {
                  const open = Boolean(expandedOrders[o.orderId]);
                  return (
                    <div
                      key={o.orderId}
                      className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl overflow-hidden"
                    >
                      <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-[#EFE9DE]">
                              {o.orderId}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#262421] text-[#FF4D1C] border border-[#FF4D1C]/25">
                              {o.status ?? 'Pending'}
                            </span>
                          </div>
                          <p className="text-xs text-[#8A847A] mt-1">
                            {new Date(o.createdAt).toLocaleDateString('en-IN')} · {o.paymentMethod ?? 'UPI'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-[family-name:var(--font-mono)] text-base font-bold text-[#EFE9DE]">
                            ₹{o.total.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrders((prev) => ({
                                ...prev,
                                [o.orderId]: !prev[o.orderId],
                              }))
                            }
                            className="h-9 px-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE] cursor-pointer"
                          >
                            {open ? 'Hide' : 'Actions'}
                          </button>
                        </div>
                      </div>
                      {open && (
                        <div className="px-5 pb-5 pt-3 border-t border-[#EFE9DE]/8 bg-[#12110F]/50 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setReturnOrder(o)}
                            className="h-9 px-3.5 rounded-xl border border-[#EFE9DE]/12 bg-[#1C1A18] text-xs text-[#EFE9DE] cursor-pointer"
                          >
                            Request Return / Exchange
                          </button>
                          {(o.status || 'Pending') === 'Pending' && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`Cancel order ${o.orderId}?`)) return;
                                try {
                                  const res = await apiFetch('/orders/cancel', {
                                    method: 'POST',
                                    body: JSON.stringify({
                                      orderCode: o.orderId,
                                      customerPhone: o.customerPhone,
                                      reason: 'Cancelled by customer',
                                    }),
                                  });
                                  if (!res.ok && res.status !== 404) {
                                    const err = (await res.json().catch(() => null)) as { error?: string } | null;
                                    showToast(err?.error || 'Could not cancel order');
                                    return;
                                  }
                                } catch {
                                  // offline fallback: update local view
                                }
                                setOrders((prev) =>
                                  prev.map((row) =>
                                    row.orderId === o.orderId ? { ...row, status: 'Cancelled' } : row
                                  )
                                );
                                showToast(`Order ${o.orderId} cancelled`);
                              }}
                              className="h-9 px-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 cursor-pointer"
                            >
                              Cancel Order
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(o)}
                            className="h-9 px-3.5 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>View Invoice</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 3. WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {wishlistProducts.length === 0 ? (
                <div className="col-span-full bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-10 text-center text-xs text-[#8A847A]">
                  Your wishlist is empty. Tap the heart icon on any drop in the store to save it here.
                </div>
              ) : (
                wishlistProducts.map((p) => {
                  const chosenSize = wishlistSizes[p.id] ?? (p.sizes.includes('L') ? 'L' : p.sizes[0]);
                  const defaultCol =
                    CLOTHICO_COLORS.find((c) => c.id === p.colors[0]) ?? CLOTHICO_COLORS[0];
                  return (
                    <div
                      key={p.id}
                      className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/5] bg-[#12110F]">
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const next = toggleWishlistId(p.id);
                            setWishlistIds(next);
                            void apiFetch('/customer/profile', {
                              method: 'POST',
                              body: JSON.stringify({ wishlist: next }),
                            }).catch(() => {});
                            showToast('Removed from wishlist');
                          }}
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#12110F]/85 text-[#FF4D1C] flex items-center justify-center cursor-pointer"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                      <div className="p-4 space-y-3">
                        <div className="flex justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[#EFE9DE] line-clamp-1">{p.name}</h4>
                          <span className="font-[family-name:var(--font-mono)] text-sm text-[#FF4D1C]">
                            ₹{p.price}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          {p.sizes.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setWishlistSizes((prev) => ({ ...prev, [p.id]: sz }))}
                              className={`flex-1 py-1 rounded-lg text-[11px] font-[family-name:var(--font-mono)] cursor-pointer ${
                                chosenSize === sz
                                  ? 'bg-[#EFE9DE] text-[#12110F] font-semibold'
                                  : 'bg-[#161513] text-[#AAA398] border border-[#EFE9DE]/10'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(p.outOfStock)}
                          onClick={() => {
                            onAddToCart(p, chosenSize, defaultCol);
                            showToast(`Added ${p.name} (${chosenSize}) to bag`);
                          }}
                          className="w-full h-9 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{p.outOfStock ? 'Out of Stock' : 'Move to Bag'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 4. SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setAddrModalOpen(true)}
                  className="h-9 px-4 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Address</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className={`bg-[#1C1A18] rounded-2xl p-5 border ${
                      a.isDefault ? 'border-[#FF4D1C]/50' : 'border-[#EFE9DE]/8'
                    } space-y-2`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-[family-name:var(--font-mono)] uppercase text-[#FF4D1C]">
                        {a.label}
                      </span>
                      {a.isDefault && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FF4D1C]/15 text-[#FF4D1C] text-[10px]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#EFE9DE]">{a.name}</p>
                    <p className="text-xs text-[#AAA398]">
                      {a.street}, {a.city}, {a.state} — {a.pin}
                    </p>
                    <p className="text-xs font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                      {a.phone}
                    </p>
                    <div className="pt-2 flex items-center gap-3 border-t border-[#EFE9DE]/8">
                      {!a.isDefault && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = addresses.map((x) => ({
                              ...x,
                              isDefault: x.id === a.id,
                            }));
                            setAddresses(next);
                            localStorage.setItem(ADDR_KEY, JSON.stringify(next));
                            showToast('Default address updated');
                          }}
                          className="text-xs text-[#4CC38A] cursor-pointer"
                        >
                          Set as Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const next = addresses.filter((x) => x.id !== a.id);
                          setAddresses(next);
                          localStorage.setItem(ADDR_KEY, JSON.stringify(next));
                          showToast('Address removed');
                        }}
                        className="text-xs text-[#8A847A] hover:text-rose-400 ml-auto cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. PROFILE & FIT */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-6 space-y-4">
                <h3 className="font-[family-name:var(--font-display)] text-base font-bold">
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Email</label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Phone</label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Preferred Fit</label>
                    <select
                      value={profile.fit}
                      onChange={(e) => setProfile({ ...profile, fit: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    >
                      <option value="Oversized">Oversized</option>
                      <option value="Relaxed">Relaxed</option>
                      <option value="Regular">Regular</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Top Size</label>
                    <select
                      value={profile.topSize}
                      onChange={(e) => setProfile({ ...profile, topSize: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    >
                      {['S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#AAA398] mb-1">Bottom Size</label>
                    <select
                      value={profile.bottomSize}
                      onChange={(e) => setProfile({ ...profile, bottomSize: e.target.value })}
                      className="w-full h-10 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    >
                      {['28', '30', '32', '34', '36'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="h-10 px-6 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* 6. SUPPORT & RETURNS */}
          {activeTab === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5 sm:p-6 space-y-3">
                <h3 className="font-[family-name:var(--font-display)] text-base font-bold">
                  Frequently Asked Questions
                </h3>
                {[
                  {
                    q: 'What are CLOTHICO shipping times across India?',
                    a: 'Custom & standard drops dispatch in 3–5 business days from Jammu. Metro cities receive delivery in 2–4 days after dispatch.',
                  },
                  {
                    q: 'How does the 7-day size exchange policy work?',
                    a: 'Unworn items with tags can be exchanged within 7 days of delivery from the My Orders tab.',
                  },
                  {
                    q: 'How do 450 GSM oversized hoodies fit?',
                    a: 'Boxy drop-shoulder cut. Pick your true size for the signature streetwear drape, or size down for a regular fit.',
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="border border-[#EFE9DE]/10 rounded-xl overflow-hidden bg-[#161513]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full flex items-center justify-between p-3.5 text-left text-xs font-semibold text-[#EFE9DE] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#AAA398] transition-transform ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="px-3.5 pb-3.5 text-xs text-[#AAA398] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-[#1C1A18] border border-[#EFE9DE]/8 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="font-[family-name:var(--font-display)] text-base font-bold">
                  Raise a Support Ticket
                </h3>
                <form onSubmit={handleTicketSubmit} className="space-y-3">
                  <select
                    value={ticketOrder}
                    onChange={(e) => setTicketOrder(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    {customerOrders.map((o) => (
                      <option key={o.orderId} value={o.orderId}>
                        {o.orderId} — ₹{o.total}
                      </option>
                    ))}
                  </select>
                  <select
                    value={ticketType}
                    onChange={(e) => setTicketType(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                  >
                    <option value="Delivery & Tracking">Delivery &amp; Tracking</option>
                    <option value="Size Exchange / Return">Size Exchange / Return</option>
                    <option value="Custom Print Query">Custom Print Query</option>
                  </select>
                  <textarea
                    rows={3}
                    required
                    value={ticketMsg}
                    onChange={(e) => setTicketMsg(e.target.value)}
                    placeholder="Describe your issue..."
                    className="w-full p-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                  >
                    Submit Ticket
                  </button>
                </form>

                {tickets.length > 0 && (
                  <div className="pt-3 border-t border-[#EFE9DE]/8 space-y-2">
                    {tickets.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        className="p-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 text-xs"
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{t.type}</span>
                          <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                            {t.id}
                          </span>
                        </div>
                        <p className="text-[#AAA398] mt-1">{t.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add Address Modal */}
      {addrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <form
            onSubmit={handleSaveAddress}
            className="bg-[#1C1A18] border border-[#EFE9DE]/12 rounded-2xl max-w-md w-full p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">
                Add New Address
              </h3>
              <button
                type="button"
                onClick={() => setAddrModalOpen(false)}
                className="text-[#AAA398] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Label (Home / Office)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
              />
              <input
                type="tel"
                required
                placeholder="Phone"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                className="h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Recipient Name"
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
            />
            <input
              type="text"
              required
              placeholder="Street / Sector"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                className="h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
              />
              <input
                type="text"
                required
                placeholder="PIN"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                className="h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#AAA398] cursor-pointer">
              <input
                type="checkbox"
                checked={addrDefault}
                onChange={(e) => setAddrDefault(e.target.checked)}
                className="accent-[#FF4D1C]"
              />
              <span>Set as default address</span>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddrModalOpen(false)}
                className="flex-1 h-9 rounded-xl border border-[#EFE9DE]/12 text-xs text-[#AAA398] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-9 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
              >
                Save Address
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Return / Exchange Modal */}
      {returnOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              showToast(`${returnType} requested for ${returnOrder.orderId}`);
              setReturnOrder(null);
            }}
            className="bg-[#1C1A18] border border-[#EFE9DE]/12 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">
                  Request Return / Exchange
                </h3>
                <p className="text-xs text-[#8A847A]">{returnOrder.orderId}</p>
              </div>
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="text-[#AAA398] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              value={returnType}
              onChange={(e) => setReturnType(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
            >
              <option value="Size Exchange">Free Size Exchange</option>
              <option value="Store Credit">Return for Store Credit</option>
              <option value="Original Payment Refund">Refund to Original Payment</option>
            </select>
            {returnType === 'Size Exchange' && (
              <div className="grid grid-cols-4 gap-2">
                {['S', 'M', 'L', 'XL'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setReturnSize(s)}
                    className={`py-2 rounded-lg text-xs font-[family-name:var(--font-mono)] cursor-pointer ${
                      returnSize === s
                        ? 'bg-[#FF4D1C] text-[#12110F] font-bold'
                        : 'bg-[#161513] border border-[#EFE9DE]/10 text-[#AAA398]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE]"
            >
              <option value="Fit is too loose / oversized">Fit is too loose / oversized</option>
              <option value="Fit is too tight">Fit is too tight</option>
              <option value="Changed my mind">Changed my mind</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="flex-1 h-9 rounded-xl border border-[#EFE9DE]/12 text-xs text-[#AAA398] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-9 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
              >
                Confirm Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceOrder && (() => {
        const gstItems = (Array.isArray(invoiceOrder.items) ? invoiceOrder.items : []).map((raw) => {
          const it = raw as { name?: string; garmentType?: string; quantity?: number; price?: number };
          return {
            name: String(it.name || 'CLOTHICO Garment'),
            garmentType: it.garmentType,
            quantity: Math.max(1, Number(it.quantity || 1)),
            price: Math.max(0, Number(it.price || 0)),
          };
        });
        const gst = calculateOrderGst(
          gstItems.length > 0
            ? gstItems
            : [{ name: 'CLOTHICO Order', quantity: 1, price: invoiceOrder.total }],
          invoiceOrder.address
        );
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-[#1C1A18] border border-[#EFE9DE]/12 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-[#EFE9DE]/10 pb-3">
              <div>
                <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-[0.2em]">
                  CLOTHICO
                </span>
                <p className="text-[11px] text-[#8A847A]">
                  Tax Invoice (GST Inclusive) · Ranibagh, Jammu, J&amp;K 180003
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-[family-name:var(--font-mono)] font-bold">{invoiceOrder.orderId}</p>
                <p className="text-[#8A847A]">
                  {new Date(invoiceOrder.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>
            <div className="text-xs space-y-1">
              <p className="text-[#8A847A] uppercase text-[10px]">Billed To</p>
              <p className="font-semibold text-[#EFE9DE]">{invoiceOrder.customerName}</p>
              <p className="text-[#AAA398]">{invoiceOrder.address || 'Ranibagh, Jammu'}</p>
            </div>
            <div className="rounded-xl border border-[#EFE9DE]/10 overflow-hidden">
              <table className="w-full text-[11px]">
                <thead className="bg-[#12110F] text-[#8A847A]">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Item</th>
                    <th className="text-center px-2 py-2 font-medium">HSN</th>
                    <th className="text-center px-2 py-2 font-medium">GST</th>
                    <th className="text-right px-3 py-2 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE9DE]/8">
                  {gst.lines.map((line, i) => (
                    <tr key={`${line.name}-${i}`}>
                      <td className="px-3 py-2 text-[#EFE9DE]">
                        {line.name} × {line.quantity}
                      </td>
                      <td className="px-2 py-2 text-center font-[family-name:var(--font-mono)] text-[#8A847A]">
                        {line.hsn}
                      </td>
                      <td className="px-2 py-2 text-center font-[family-name:var(--font-mono)] text-[#8A847A]">
                        {line.gstRate}%
                      </td>
                      <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                        ₹{line.grossAmount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-xs space-y-1 pt-2 border-t border-[#EFE9DE]/10">
              <div className="flex justify-between text-[#AAA398]">
                <span>Taxable Value</span>
                <span className="font-[family-name:var(--font-mono)]">
                  ₹{gst.totalTaxable.toFixed(2)}
                </span>
              </div>
              {gst.isIntraState ? (
                <>
                  <div className="flex justify-between text-[#AAA398]">
                    <span>CGST (Intra-State J&amp;K)</span>
                    <span className="font-[family-name:var(--font-mono)]">₹{gst.cgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#AAA398]">
                    <span>SGST (Intra-State J&amp;K)</span>
                    <span className="font-[family-name:var(--font-mono)]">₹{gst.sgst.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[#AAA398]">
                  <span>IGST (Inter-State)</span>
                  <span className="font-[family-name:var(--font-mono)]">₹{gst.igst.toFixed(2)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between font-bold text-sm pt-3 border-t border-[#EFE9DE]/10">
              <span>Total Paid</span>
              <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                ₹{invoiceOrder.total.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="h-9 px-4 rounded-xl border border-[#EFE9DE]/12 text-xs text-[#AAA398] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
};
