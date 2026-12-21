import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Shirt,
  PlusCircle,
  Users,
  Camera,
  Menu,
  X,
  Plus,
  Search,
  IndianRupee,
  TrendingUp,
  Package,
  Volume2,
  VolumeX,
  Phone,
  MessageCircle,
  Truck,
  ArrowRight,
  ArrowLeft,
  Check,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  CheckCircle2,
  XCircle,
  Lock,
  Download,
  LogOut,
  Tag,
  Printer,
  Bell,
  ShieldCheck,
  Calendar,
  Activity,
} from 'lucide-react';
import { type ClothicoUser } from './AuthModal';
import {
  getAllFeaturedSubmissions,
  saveFeaturedSubmissions,
  type FeatureSubmission,
} from './FeatureYourselfSection';
import { FileUpload, type FileItem } from './FileUpload';
import { ClothicoLogo } from './ClothicoLogo';
import { OtpInput } from './OtpInput';
import {
  sanitizeText,
  isSafeImageSrc,
  validateRasterImageFile,
  compressRasterImageToDataUrl,
  isStrictAdmin,
} from '../utils/security';
import { apiFetch } from '../utils/api';
import { detectDominantGarmentColor } from '../utils/colorDetect';
import {
  PRODUCTS,
  CLOTHICO_COLORS,
  getStoredProducts,
  saveStoredProducts,
  markProductDeleted,
  getProductImages,
  type Product,
  type GarmentType,
} from '../data/products';
import {
  getStockMap,
  setProductSizeStock,
  getCoupons,
  saveCoupons,
  getRestockAlerts,
  removeRestockAlert,
  type CouponCode,
  type RestockAlert,
  type StockMap,
} from '../utils/storeExtras';

const ORDERS_KEY = 'clothico_orders_v1';
const FEATURED_KEY = 'clothico_featured_v1';
function getColorForPhoto(map: Record<string, string>, imgUrl: string): string {
  for (const [colorId, url] of Object.entries(map)) {
    if (url === imgUrl) return colorId;
  }
  return '';
}

function assignColorToPhoto(
  map: Record<string, string>,
  imgUrl: string,
  nextColorId: string
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [cid, url] of Object.entries(map)) {
    if (url !== imgUrl) next[cid] = url;
  }
  if (nextColorId) {
    next[nextColorId] = imgUrl;
  }
  return next;
}

const PhotoColorSelect: React.FC<{
  imgUrl: string;
  colorImages: Record<string, string>;
  sampledMeta?: { sampledHex: string; confidence: number; colorName: string };
  onChange: (nextColorId: string) => void;
}> = ({ imgUrl, colorImages, sampledMeta, onChange }) => {
  const assignedId = getColorForPhoto(colorImages, imgUrl);
  const assignedColor = CLOTHICO_COLORS.find((c) => c.id === assignedId);
  return (
    <div className="mt-1 space-y-1 w-full">
      <div className="flex items-center gap-1 w-full">
        <span
          className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
          style={{ backgroundColor: assignedColor?.hex ?? 'transparent' }}
        />
        <select
          aria-label="Select color for this photo"
          value={assignedId}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 px-1 py-0.5 text-[10px] font-[family-name:var(--font-mono)] bg-[#161513] border border-[#EFE9DE]/15 rounded text-[#EFE9DE] outline-none cursor-pointer focus:border-[#FF4D1C]"
        >
          <option value="">No color</option>
          {CLOTHICO_COLORS.map((col) => (
            <option key={col.id} value={col.id}>
              {col.name}
            </option>
          ))}
        </select>
      </div>
      {sampledMeta && (
        <div className="flex items-center gap-1 text-[9px] font-[family-name:var(--font-mono)] text-[#AAA398] truncate">
          <span
            className="w-2 h-2 rounded-full border border-white/20 shrink-0"
            style={{ backgroundColor: sampledMeta.sampledHex }}
            title={`Sampled fabric color: ${sampledMeta.sampledHex}`}
          />
          <span className="truncate">
            Auto: {sampledMeta.colorName} ({Math.round(sampledMeta.confidence * 100)}%)
          </span>
        </div>
      )}
    </div>
  );
};

const USERS_KEY = 'clothico_users_v1';

function sanitizeColorImages(
  map: Record<string, string>,
  colors: string[],
  gallery: string[]
): Record<string, string> | undefined {
  const allowedColors = new Set(colors);
  const allowedUrls = new Set(gallery);
  const cleaned: Record<string, string> = {};
  for (const [colorId, url] of Object.entries(map)) {
    const trimmed = url?.trim();
    if (trimmed && allowedColors.has(colorId) && allowedUrls.has(trimmed) && isSafeImageSrc(trimmed)) {
      cleaned[colorId] = trimmed;
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

const ColorImageMapper: React.FC<{
  colors: string[];
  gallery: string[];
  colorImages: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
}> = ({ colors, gallery, colorImages, onChange }) => {
  if (colors.length < 2 || gallery.length === 0) return null;
  const unmappedCount = colors.filter((id) => !colorImages[id] || !gallery.includes(colorImages[id])).length;
  return (
    <div className="rounded-xl border border-[#EFE9DE]/12 bg-[#161513] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#EFE9DE]">
          Link Photo to Each Color
        </span>
        {unmappedCount > 0 ? (
          <span className="text-[11px] font-[family-name:var(--font-mono)] text-[#D9A441]">
            {unmappedCount} color{unmappedCount > 1 ? 's' : ''} unmapped (tint fallback)
          </span>
        ) : (
          <span className="text-[11px] font-[family-name:var(--font-mono)] text-[#4CC38A]">
            All colors mapped ✓
          </span>
        )}
      </div>
      <div className="space-y-2">
        {colors.map((colorId) => {
          const col = CLOTHICO_COLORS.find((c) => c.id === colorId);
          if (!col) return null;
          const selectedUrl = colorImages[colorId] && gallery.includes(colorImages[colorId])
            ? colorImages[colorId]
            : '';
          return (
            <div
              key={colorId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/8 px-2.5 py-2"
            >
              <div className="flex items-center gap-2 min-w-[130px]">
                <span
                  className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                  style={{ backgroundColor: col.hex }}
                />
                <span className="text-xs text-[#EFE9DE]">{col.name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {gallery.map((imgUrl, idx) => {
                  const isActive = selectedUrl === imgUrl;
                  return (
                    <button
                      key={`${colorId}-${idx}`}
                      type="button"
                      title={`Assign photo ${idx + 1} to ${col.name}`}
                      onClick={() => {
                        const next = { ...colorImages };
                        if (isActive) {
                          delete next[colorId];
                        } else {
                          next[colorId] = imgUrl;
                        }
                        onChange(next);
                      }}
                      className={`relative w-9 h-9 rounded-md overflow-hidden border transition cursor-pointer bg-[#12110F] ${
                        isActive
                          ? 'border-[#FF4D1C] ring-2 ring-[#FF4D1C]/50 scale-105'
                          : 'border-[#EFE9DE]/15 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt={`${col.name} option ${idx + 1}`} className="w-full h-full object-cover" />
                      {isActive && (
                        <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-[#FF4D1C]" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
                {selectedUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...colorImages };
                      delete next[colorId];
                      onChange(next);
                    }}
                    className="ml-1 text-[10px] font-[family-name:var(--font-mono)] text-[#8A847A] hover:text-[#EFE9DE] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export type OrderStatus = 'Pending' | 'Printing' | 'Dispatched' | 'Delivered';

export interface StoredOrderItem {
  name: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  isCustom?: boolean;
  customText?: string;
  placement?: string;
}

export interface StoredOrderRecord {
  dbId?: number;
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryMode?: 'delivery' | 'pickup';
  address?: string;
  paymentMethod?: string;
  items: (StoredOrderItem | string)[];
  subtotal?: number;
  shipping?: number;
  total: number;
  status?: OrderStatus;
  createdAt: number;
}

const SEED_ORDERS: StoredOrderRecord[] = [
  {
    orderId: 'CLT-4821',
    customerName: 'Aarav Dogra',
    customerPhone: '9876543210',
    deliveryMode: 'pickup',
    address: 'Ranibagh Store Pickup, Airport Road, Jammu',
    paymentMethod: 'UPI Paid',
    items: [
      {
        name: 'Jammu De Dogre 450 GSM Hoodie',
        size: 'L',
        color: 'Off-White Cream',
        quantity: 1,
        price: 999,
        isCustom: true,
        customText: 'JAMMU DE DOGRE',
        placement: 'Back Print',
      },
    ],
    subtotal: 999,
    shipping: 0,
    total: 999,
    status: 'Delivered',
    createdAt: Date.now() - 2 * 86400000,
  },
];

const CATEGORY_TO_GARMENT: Record<Product['category'], GarmentType> = {
  hoodies: 'hoodie',
  zippers: 'double-zipper',
  'acid-wash': 'acid-wash',
  tees: 'oversized-tee',
  bags: 'tote-bag',
};

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'add-product'
  | 'features'
  | 'inquiries'
  | 'coupons'
  | 'customers'
  | 'security';

interface AuditEntry {
  id: string;
  action: string;
  detail: string;
  actor: string;
  at: number;
}

interface BulkInquiryRecord {
  id: number;
  group_name: string;
  contact_name: string;
  phone: string;
  garment: string;
  quantity: number;
  estimated_total: number;
  notes?: string;
  created_at: number;
}

interface StoreBookingRecord {
  id: number;
  customer_name: string;
  phone: string;
  date_str: string;
  slot: string;
  purpose: string;
  created_at: number;
}

const AUDIT_STORAGE_KEY = 'clothico_admin_audit_v1';

interface AdminDashboardProps {
  user: ClothicoUser | null;
  onOpenAuth: () => void;
  onBackToStore: () => void;
  onLogout?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onOpenAuth,
  onBackToStore,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderSection, setOrderSection] = useState<
    'All' | 'Pending' | 'InProgress' | 'Delivered'
  >('All');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('All');
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('All');

  // Data
  const [orders, setOrders] = useState<StoredOrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      return raw ? JSON.parse(raw) : SEED_ORDERS;
    } catch {
      return SEED_ORDERS;
    }
  });
  const [products, setProducts] = useState<Product[]>(() =>
    getStoredProducts(true)
  );
  const [submissions, setSubmissions] = useState<FeatureSubmission[]>(() =>
    getAllFeaturedSubmissions()
  );
  const [registeredUsers, setRegisteredUsers] = useState<ClothicoUser[]>([]);
  const [stockMap, setStockMap] = useState<StockMap>(() => getStockMap());
  const [coupons, setCoupons] = useState<CouponCode[]>(() => getCoupons());
  const [restockAlerts, setRestockAlerts] = useState<RestockAlert[]>(() => getRestockAlerts());
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat' | 'freeship'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('10');
  const newCouponMin = '999';

  // Modal & Toast
  const [modalOrder, setModalOrder] = useState<StoredOrderRecord | null>(null);
  const [modalStatus, setModalStatus] = useState<OrderStatus>('Pending');
  const [toast, setToast] = useState<string | null>(null);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => {
    try {
      const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuditEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [bulkInquiries, setBulkInquiries] = useState<BulkInquiryRecord[]>([]);
  const [storeBookings, setStoreBookings] = useState<StoreBookingRecord[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  // Live new-order sound & detail alert system
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('clothico_admin_sound_v1') !== 'off';
    } catch {
      return true;
    }
  });
  const [newOrderAlerts, setNewOrderAlerts] = useState<StoredOrderRecord[]>([]);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const ordersInitializedRef = useRef<boolean>(false);

  const playNewOrderChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 pleasant cash-in chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.11);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.11 + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.11);
        osc.stop(ctx.currentTime + idx * 0.11 + 0.38);
      });
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 1500);
    } catch {
      // Autoplay or audio API unavailable
    }
  }, [soundEnabled]);

  const notifyNewOrders = useCallback(
    (fresh: StoredOrderRecord[]) => {
      if (fresh.length === 0) return;
      playNewOrderChime();
      setNewOrderAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a.orderId));
        const toAdd = fresh.filter((o) => !existingIds.has(o.orderId));
        return toAdd.length > 0 ? [...toAdd, ...prev].slice(0, 6) : prev;
      });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const o = fresh[0];
        try {
          new Notification(`New CLOTHICO Order: ${o.orderId}`, {
            body: `${o.customerName} (${o.customerPhone}) · ₹${Number(o.total || 0).toLocaleString('en-IN')} · ${o.paymentMethod || 'UPI'}`,
            icon: '/images/clothico-logo.jpg',
          });
        } catch {
          // ignore notification error
        }
      }
    },
    [playNewOrderChime]
  );

  // Poll /api/admin/orders every 12s to detect new website orders in real time
  useEffect(() => {
    if (!isStrictAdmin(user)) return;
    let active = true;

    const checkOrders = () => {
      void apiFetch('/admin/orders')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { orders?: StoredOrderRecord[] } | null) => {
          if (!active || !data?.orders) return;
          const incoming = data.orders;
          if (!ordersInitializedRef.current) {
            incoming.forEach((o) => seenOrderIdsRef.current.add(o.orderId));
            ordersInitializedRef.current = true;
            setOrders(incoming);
            return;
          }
          const fresh = incoming.filter((o) => !seenOrderIdsRef.current.has(o.orderId));
          if (fresh.length > 0) {
            fresh.forEach((o) => seenOrderIdsRef.current.add(o.orderId));
            setOrders(incoming);
            notifyNewOrders(fresh);
          }
        })
        .catch(() => {});
    };

    const intervalId = window.setInterval(checkOrders, 12000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [user, notifyNewOrders]);

  // Password Change & 2FA Security Settings
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [twoFaEnabled, setTwoFaEnabled] = useState(false);
  const [twoFaSetupSecret, setTwoFaSetupSecret] = useState('');
  const [twoFaQrUrl, setTwoFaQrUrl] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaDisablePass, setTwoFaDisablePass] = useState('');
  const [twoFaBusy, setTwoFaBusy] = useState(false);
  const [twoFaMsg, setTwoFaMsg] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<{
    razorpayConfigured: boolean;
    whatsappConfigured: boolean;
    r2Configured: boolean;
  } | null>(null);

  // Add Product Form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<Product['category']>('hoodies');
  const [newGsm, setNewGsm] = useState('450 GSM');
  const [newPrice, setNewPrice] = useState('999');
  const [newBadge, setNewBadge] = useState('');
  const [newSizes, setNewSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [newColors, setNewColors] = useState<string[]>(['obsidian', 'cream']);
  const [newOutOfStock, setNewOutOfStock] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImages, setNewImages] = useState<string[]>([]);
  const [newColorImages, setNewColorImages] = useState<Record<string, string>>({});
  const [newDetectedMeta, setNewDetectedMeta] = useState<
    Record<string, { sampledHex: string; confidence: number; colorName: string }>
  >({});
  const [isDetectingNew, setIsDetectingNew] = useState(false);
  const [newDesc, setNewDesc] = useState('');
  const [newPhotoFiles, setNewPhotoFiles] = useState<FileItem[]>([]);

  // Edit Product (full modal editor)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editCategory, setEditCategory] = useState<Product['category']>('hoodies');
  const [editPrice, setEditPrice] = useState('');
  const [editGsm, setEditGsm] = useState('');
  const [editFabric, setEditFabric] = useState('');
  const [editBadge, setEditBadge] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editColorImages, setEditColorImages] = useState<Record<string, string>>({});
  const [editDetectedMeta, setEditDetectedMeta] = useState<
    Record<string, { sampledHex: string; confidence: number; colorName: string }>
  >({});
  const [isDetectingEdit, setIsDetectingEdit] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editSizes, setEditSizes] = useState<string[]>([]);
  const [editColors, setEditColors] = useState<string[]>([]);
  const [editOutOfStock, setEditOutOfStock] = useState(false);
  const [modalImageUploading, setModalImageUploading] = useState(false);
  const [modalImageProgress, setModalImageProgress] = useState(0);
  const [modalImageError, setModalImageError] = useState<string | null>(null);
  const [modalImageSizeKb, setModalImageSizeKb] = useState<number | null>(null);

  // Feature Approvals duration & Edit Modal
  const [selectedDays, setSelectedDays] = useState<Record<string, 0 | 3 | 5 | 7>>({});
  const [editingFeature, setEditingFeature] = useState<FeatureSubmission | null>(null);
  const [featName, setFeatName] = useState('');
  const [featHandle, setFeatHandle] = useState('');
  const [featProduct, setFeatProduct] = useState('');
  const [featCaption, setFeatCaption] = useState('');
  const [featPhoto, setFeatPhoto] = useState('');
  const [featDays, setFeatDays] = useState<0 | 3 | 5 | 7>(7);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(FEATURED_KEY, JSON.stringify(submissions));
    } catch {
      // ignore
    }
  }, [submissions]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (raw) setRegisteredUsers(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, [activeTab]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const recordAudit = (action: string, detail: string) => {
    const entry: AuditEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      detail,
      actor: user?.email ?? 'admin',
      at: Date.now(),
    };
    setAuditLog((prev) => {
      const next = [entry, ...prev].slice(0, 60);
      try {
        localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
    if (isStrictAdmin(user)) {
      void apiFetch('/admin/audit', {
        method: 'POST',
        body: JSON.stringify(entry),
      }).catch(() => {});
    }
  };

  useEffect(() => {
    if (!isStrictAdmin(user)) return;
    void apiFetch('/admin/orders')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { orders?: StoredOrderRecord[] } | null) => {
        if (data?.orders && data.orders.length > 0) {
          data.orders.forEach((o) => seenOrderIdsRef.current.add(o.orderId));
          ordersInitializedRef.current = true;
          setOrders(data.orders);
        }
      })
      .catch(() => {});
    // Hydrate Admin straight from Cloudflare D1 (single source of truth)
    void apiFetch('/products')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { products?: Product[] } | null) => {
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
          saveStoredProducts(data.products);
          try {
            localStorage.setItem('clothico_products_synced_v1', '1');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    void apiFetch('/features')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { submissions?: FeatureSubmission[] } | null) => {
        if (data && Array.isArray(data.submissions)) {
          setSubmissions(data.submissions);
          saveFeaturedSubmissions(data.submissions);
          try {
            localStorage.setItem('clothico_featured_synced_v1', '1');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    void apiFetch('/admin/audit')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { auditLog?: AuditEntry[] } | null) => {
        if (data?.auditLog && data.auditLog.length > 0) {
          setAuditLog(data.auditLog);
        }
      })
      .catch(() => {});
    void apiFetch('/admin/restock-alerts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { alerts?: RestockAlert[] } | null) => {
        if (data?.alerts && data.alerts.length > 0) {
          setRestockAlerts(data.alerts);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (activeTab !== 'security' || !isStrictAdmin(user)) return;
    void apiFetch('/admin/security-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { twoFactorEnabled?: boolean } | null) => {
        if (typeof data?.twoFactorEnabled === 'boolean') {
          setTwoFaEnabled(data.twoFactorEnabled);
        }
      })
      .catch(() => {});
    void apiFetch('/admin/integrations')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            razorpayConfigured?: boolean;
            whatsappConfigured?: boolean;
            r2Configured?: boolean;
          } | null
        ) => {
          if (data) {
            setIntegrations({
              razorpayConfigured: Boolean(data.razorpayConfigured),
              whatsappConfigured: Boolean(data.whatsappConfigured),
              r2Configured: Boolean(data.r2Configured),
            });
          }
        }
      )
      .catch(() => {});
  }, [activeTab, user]);

  useEffect(() => {
    if (activeTab !== 'inquiries' || !isStrictAdmin(user)) return;
    setLoadingInquiries(true);
    void apiFetch('/admin/inquiries')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            bulkInquiries?: BulkInquiryRecord[];
            bookings?: StoreBookingRecord[];
          } | null
        ) => {
          if (data?.bulkInquiries) setBulkInquiries(data.bulkInquiries);
          if (data?.bookings) setStoreBookings(data.bookings);
        }
      )
      .catch(() => {})
      .finally(() => setLoadingInquiries(false));
  }, [activeTab, user]);

  const persistProducts = (next: Product[]) => {
    if (!isStrictAdmin(user)) return;
    setProducts(next);
    saveStoredProducts(next);
    void apiFetch('/products/sync', {
      method: 'POST',
      body: JSON.stringify({ products: next }),
    })
      .then((res) => {
        if (!res.ok) {
          showToast('Saved locally, but cloud sync failed (re-login if session expired)');
        }
      })
      .catch(() => {});
  };

  const handleSyncWebsiteCatalog = () => {
    const existingIds = new Set(products.map((p) => p.id));
    const missing = PRODUCTS.filter((p) => !existingIds.has(p.id));
    const next = [...products, ...missing];
    persistProducts(next);
    showToast(
      missing.length > 0
        ? `Added ${missing.length} website product(s) to Admin`
        : 'All website clothes are already synced'
    );
  };

  if (!user || !isStrictAdmin(user)) {
    return (
      <section className="py-24 bg-[#161513] min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/10 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#262421] border border-[#EFE9DE]/8 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#FF4D1C]" strokeWidth={1.5} />
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#EFE9DE]">
            Admin access only
          </h1>
          <p className="text-xs text-[#AAA398] leading-relaxed">
            This dashboard is restricted to the CLOTHICO store admin account. Regular customer accounts do not have admin permissions.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-5 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
            >
              Sign in with Admin Email
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="h-10 px-5 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] text-[#EFE9DE] text-xs font-medium cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Computed metrics
  const totalRevenue = orders.reduce((s, o) => s + (o.total || 0), 0);
  const pendingOrders = orders.filter((o) => (o.status ?? 'Pending') === 'Pending');
  const inProgressOrders = orders.filter(
    (o) => o.status === 'Printing' || o.status === 'Dispatched'
  );
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
  const pendingFeatures = submissions.filter((s) => s.status === 'pending');
  const liveFeatures = submissions.filter(
    (s) => s.status === 'approved' && (!s.expiresAt || s.expiresAt > Date.now())
  );

  // Filtered Orders
  const filteredOrders = orders.filter((o) => {
    const st = o.status ?? 'Pending';
    const matchSec =
      orderSection === 'All' ||
      (orderSection === 'Pending' && st === 'Pending') ||
      (orderSection === 'InProgress' &&
        (st === 'Printing' || st === 'Dispatched')) ||
      (orderSection === 'Delivered' && st === 'Delivered');
    const pay = o.paymentMethod ?? 'UPI';
    const matchPay =
      orderPaymentFilter === 'All' ||
      pay.toLowerCase().includes(orderPaymentFilter.toLowerCase());
    const q = orderSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      o.orderId.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q);
    return matchSec && matchPay && matchQ;
  });

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
    const matchC = productCatFilter === 'All' || p.category === productCatFilter;
    return matchQ && matchC;
  });

  // Customer directory
  const customerMap = new Map<
    string,
    { name: string; email: string; phone: string; orders: number; spent: number }
  >();
  orders.forEach((o) => {
    const key = o.customerPhone || o.customerName;
    const prev = customerMap.get(key);
    customerMap.set(key, {
      name: o.customerName,
      email: prev?.email ?? '—',
      phone: o.customerPhone,
      orders: (prev?.orders ?? 0) + 1,
      spent: (prev?.spent ?? 0) + o.total,
    });
  });
  registeredUsers.forEach((u) => {
    const key = u.phone || u.email;
    const prev = customerMap.get(key);
    customerMap.set(key, {
      name: u.name,
      email: u.email,
      phone: u.phone,
      orders: prev?.orders ?? 0,
      spent: prev?.spent ?? 0,
    });
  });
  const customerList = Array.from(customerMap.values());

  const getStatusBadge = (st: OrderStatus) => {
    if (st === 'Delivered') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium font-[family-name:var(--font-mono)] bg-[#4CC38A]/15 text-[#4CC38A] border border-[#4CC38A]/30">
          Delivered
        </span>
      );
    }
    if (st === 'Dispatched') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium font-[family-name:var(--font-mono)] bg-[#EFE9DE]/15 text-[#EFE9DE] border border-[#EFE9DE]/25">
          Dispatched
        </span>
      );
    }
    if (st === 'Printing') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium font-[family-name:var(--font-mono)] bg-[#FF4D1C]/15 text-[#FF4D1C] border border-[#FF4D1C]/30">
          Printing
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium font-[family-name:var(--font-mono)] bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
        Pending
      </span>
    );
  };

  const openOrderModal = (order: StoredOrderRecord) => {
    setModalOrder(order);
    setModalStatus(order.status ?? 'Pending');
  };

  const saveModalStatus = () => {
    if (!modalOrder) return;
    const targetId =
      typeof modalOrder.dbId === 'number'
        ? modalOrder.dbId
        : Number(modalOrder.orderId.replace(/\D/g, ''));
    if (targetId > 0) {
      void apiFetch(`/admin/orders/${targetId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: modalStatus }),
      }).catch(() => {
        // fallback to local update if API offline
      });
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.orderId === modalOrder.orderId ? { ...o, status: modalStatus } : o
      )
    );
    showToast(`Order ${modalOrder.orderId} updated to ${modalStatus}`);
    setModalOrder(null);
  };

  const uploadSingleRasterFile = async (file: File): Promise<string> => {
    const check = await validateRasterImageFile(file, 15);
    if (!check.valid) {
      throw new Error(check.reason || 'Invalid image file');
    }
    const renamedFile = new File([file], check.safeName, { type: file.type });

    // Try authenticated server-side Cloudinary upload first
    try {
      const formData = new FormData();
      formData.append('image', renamedFile);
      const res = await apiFetch('/admin/upload', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) return data.url;
      }
    } catch {
      // Fallback to compressed DataURL when running offline / Vite-only
    }

    const compressed = await compressRasterImageToDataUrl(file);
    try {
      const upRes = await apiFetch('/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl: compressed }),
      });
      if (upRes.ok) {
        const upData = (await upRes.json()) as { url?: string };
        if (upData.url) return upData.url;
      }
    } catch {
      // fallback to compressed DataURL
    }
    return compressed;
  };

  const runAutoDetectColors = async (
    urls: string[],
    target: 'new' | 'edit',
    overwriteExisting = false
  ) => {
    if (!urls.length) return;
    if (target === 'new') setIsDetectingNew(true);
    else setIsDetectingEdit(true);

    try {
      const results: Array<{
        url: string;
        colorId: string;
        colorName: string;
        sampledHex: string;
        confidence: number;
      }> = [];

      for (const url of urls) {
        const detected = await detectDominantGarmentColor(url);
        if (!detected) continue;
        results.push({
          url,
          colorId: detected.color.id,
          colorName: detected.color.name,
          sampledHex: detected.sampledHex,
          confidence: detected.confidence,
        });
      }

      if (results.length === 0) {
        showToast('Could not auto-detect colors from these photos');
        return;
      }

      const applyResults = (
        prevMap: Record<string, string>,
        prevColors: string[]
      ): { nextMap: Record<string, string>; nextColors: string[] } => {
        const nextMap = overwriteExisting ? {} : { ...prevMap };
        const nextColors = [...prevColors];
        for (const r of results) {
          // Keep the first (usually front) photo per detected color.
          if (!nextMap[r.colorId]) {
            nextMap[r.colorId] = r.url;
          }
          if (!nextColors.includes(r.colorId)) {
            nextColors.push(r.colorId);
          }
        }
        return { nextMap, nextColors };
      };

      const metaPatch: Record<string, { sampledHex: string; confidence: number; colorName: string }> = {};
      for (const r of results) {
        metaPatch[r.url] = {
          sampledHex: r.sampledHex,
          confidence: r.confidence,
          colorName: r.colorName,
        };
      }

      if (target === 'new') {
        setNewDetectedMeta((prev) => ({ ...prev, ...metaPatch }));
        setNewColorImages((prevMap) => {
          const { nextMap } = applyResults(prevMap, newColors);
          return nextMap;
        });
        setNewColors((prevColors) => {
          const { nextColors } = applyResults(newColorImages, prevColors);
          return nextColors;
        });
      } else {
        setEditDetectedMeta((prev) => ({ ...prev, ...metaPatch }));
        setEditColorImages((prevMap) => {
          const { nextMap } = applyResults(prevMap, editColors);
          return nextMap;
        });
        setEditColors((prevColors) => {
          const { nextColors } = applyResults(editColorImages, prevColors);
          return nextColors;
        });
      }

      const uniqueNames = Array.from(new Set(results.map((r) => r.colorName)));
      showToast(`Auto-detected: ${uniqueNames.join(', ')}`);
    } finally {
      if (target === 'new') setIsDetectingNew(false);
      else setIsDetectingEdit(false);
    }
  };

  const handleProductPhotoUpload = async (incoming: File[]) => {
    if (!incoming.length) return;
    const batch = incoming.slice(0, Math.max(1, 8 - newImages.length));
    const addedUrls: string[] = [];

    for (let i = 0; i < batch.length; i++) {
      const file = batch[i];
      const id = `prod-img-${Date.now()}-${i}`;
      const check = await validateRasterImageFile(file, 15);
      if (!check.valid) {
        setNewPhotoFiles((prev) => [
          ...prev,
          { id, file, progress: 0, status: 'error', errorMessage: check.reason },
        ]);
        continue;
      }
      const renamedFile = new File([file], check.safeName, { type: file.type });
      try {
        const finalUrl = await uploadSingleRasterFile(file);
        addedUrls.push(finalUrl);
        setNewPhotoFiles((prev) => [
          ...prev,
          { id, file: renamedFile, progress: 100, status: 'success' },
        ]);
      } catch {
        setNewPhotoFiles((prev) => [
          ...prev,
          { id, file, progress: 0, status: 'error', errorMessage: 'Could not process image' },
        ]);
      }
    }

    if (addedUrls.length > 0) {
      setNewImages((prev) => {
        const next = [...prev];
        for (const u of addedUrls) {
          if (!next.includes(u)) next.push(u);
        }
        return next;
      });
      setNewImageUrl((prev) => prev || addedUrls[0]);
      showToast(
        addedUrls.length === 1
          ? 'Photo added — detecting color...'
          : `${addedUrls.length} photos added — detecting colors...`
      );
      void runAutoDetectColors(addedUrls, 'new', false);
    }
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(newName, 80);
    if (!cleanName) return;
    const safeUrlInput = isSafeImageSrc(newImageUrl) ? newImageUrl.trim() : undefined;
    const gallery = Array.from(
      new Set(
        [...newImages, safeUrlInput]
          .filter((u): u is string => Boolean(u && isSafeImageSrc(u)))
          .map((u) => u.trim())
      )
    );
    const safeImg = gallery[0];
    const priceInr = Math.max(199, Number(newPrice) || 999);

    void apiFetch('/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        title: cleanName,
        category: newCategory,
        priceInr,
        stock: 25,
        imageUrl: safeImg?.startsWith('https://') ? safeImg : undefined,
      }),
    }).catch(() => {
      // fallback to local store if API offline
    });

    const finalColors = newColors.length ? newColors : ['obsidian'];
    const cleanedColorImages = sanitizeColorImages(newColorImages, finalColors, gallery);
    const created: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      subtitle: `${sanitizeText(newGsm, 24) || '450 GSM'} · CLOTHICO Drop`,
      category: newCategory,
      garmentType: CATEGORY_TO_GARMENT[newCategory],
      price: Math.max(199, Number(newPrice) || 999),
      gsm: sanitizeText(newGsm, 24) || '450 GSM',
      fabric: '100% German Cotton',
      sizes: newSizes.length ? newSizes : ['M', 'L'],
      colors: finalColors,
      defaultTheme: 'crest',
      badge: sanitizeText(newBadge, 30) || undefined,
      image: safeImg,
      images: gallery.length ? gallery : undefined,
      colorImages: cleanedColorImages,
      description:
        sanitizeText(newDesc, 300) ||
        'Heavyweight CLOTHICO drop crafted for everyday street wear and custom printing.',
      hidden: false,
      outOfStock: newOutOfStock,
    };
    persistProducts([created, ...products]);
    setNewName('');
    setNewPrice('999');
    setNewBadge('');
    setNewImageUrl('');
    setNewImages([]);
    setNewColorImages({});
    setNewDetectedMeta({});
    setNewDesc('');
    setNewPhotoFiles([]);
    setNewColors(['obsidian', 'cream']);
    setNewOutOfStock(false);
    setActiveTab('products');
    showToast(`"${created.name}" published with ${gallery.length || 0} photo(s)`);
  };

  const handleToggleSize = (sz: string) => {
    setNewSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const handleToggleColor = (colorId: string) => {
    setNewColors((prev) =>
      prev.includes(colorId) ? prev.filter((c) => c !== colorId) : [...prev, colorId]
    );
  };

  const handleToggleHidden = (id: string) => {
    persistProducts(
      products.map((p) => (p.id === id ? { ...p, hidden: !p.hidden } : p))
    );
    showToast('Product visibility updated');
  };

  const handleToggleOutOfStock = (id: string) => {
    const target = products.find((p) => p.id === id);
    const nextState = !target?.outOfStock;
    persistProducts(
      products.map((p) => (p.id === id ? { ...p, outOfStock: nextState } : p))
    );
    recordAudit(
      nextState ? 'Marked Out of Stock' : 'Marked In Stock',
      target?.name ?? id
    );
    if (!nextState) {
      const waiting = restockAlerts.filter((a) => a.productId === id);
      if (waiting.length > 0) {
        void apiFetch('/admin/restock/broadcast', {
          method: 'POST',
          body: JSON.stringify({ productId: id, productName: target?.name }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { sentCount?: number; total?: number } | null) => {
            if (d?.sentCount) {
              showToast(`Notified ${d.sentCount} waiting customer(s) via WhatsApp!`);
            }
          })
          .catch(() => {});
      }
    }
    showToast(
      nextState
        ? `"${target?.name ?? 'Product'}" marked Out of Stock on website`
        : `"${target?.name ?? 'Product'}" marked In Stock on website`
    );
  };

  const handleDeleteProduct = async (product: Product) => {
    setDeletingProduct(true);
    markProductDeleted(product.id);
    const next = products.filter((p) => p.id !== product.id);
    setProducts(next);
    saveStoredProducts(next);

    let cloudOk = true;
    try {
      const delRes = await apiFetch(`/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
      });
      const syncRes = await apiFetch('/products/sync', {
        method: 'POST',
        body: JSON.stringify({ products: next }),
      });
      cloudOk = syncRes.ok || delRes.ok;
    } catch {
      cloudOk = false;
    }

    setDeletingProduct(false);
    setDeleteConfirmProduct(null);
    if (cloudOk) {
      showToast(`"${product.name}" permanently deleted & synced`);
    } else {
      showToast(`"${product.name}" deleted locally (re-login to sync to cloud)`);
    }
  };

  const startEditing = (p: Product) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditSubtitle(p.subtitle);
    setEditCategory(p.category);
    setEditPrice(String(p.price));
    setEditGsm(p.gsm);
    setEditFabric(p.fabric);
    setEditBadge(p.badge ?? '');
    setEditImage(p.image ?? '');
    setEditImages(getProductImages(p));
    setEditColorImages(p.colorImages ? { ...p.colorImages } : {});
    setEditDetectedMeta({});
    setEditDesc(p.description);
    setEditSizes(p.sizes);
    setEditColors(p.colors);
    setEditOutOfStock(Boolean(p.outOfStock));
    setModalImageUploading(false);
    setModalImageProgress(0);
    setModalImageError(null);
    setModalImageSizeKb(null);
  };

  const saveEdit = (id: string) => {
    const safeUrlInput = isSafeImageSrc(editImage) ? editImage.trim() : undefined;
    const gallery = Array.from(
      new Set(
        [...editImages, safeUrlInput]
          .filter((u): u is string => Boolean(u && isSafeImageSrc(u)))
          .map((u) => u.trim())
      )
    );
    const safeImg = gallery[0];
    persistProducts(
      products.map((p) =>
        p.id === id
          ? {
              ...p,
              name: sanitizeText(editName, 80) || p.name,
              subtitle: sanitizeText(editSubtitle, 100) || p.subtitle,
              category: editCategory,
              garmentType: CATEGORY_TO_GARMENT[editCategory],
              price: Math.max(199, Number(editPrice) || p.price),
              gsm: sanitizeText(editGsm, 24) || p.gsm,
              fabric: sanitizeText(editFabric, 80) || p.fabric,
              badge: sanitizeText(editBadge, 30) || undefined,
              image: safeImg,
              images: gallery.length ? gallery : undefined,
              colorImages: sanitizeColorImages(
                editColorImages,
                editColors.length ? editColors : p.colors,
                gallery
              ),
              description: sanitizeText(editDesc, 300) || p.description,
              sizes: editSizes.length ? editSizes : p.sizes,
              colors: editColors.length ? editColors : p.colors,
              outOfStock: editOutOfStock,
            }
          : p
      )
    );
    setEditingId(null);
    recordAudit('Updated Product', sanitizeText(editName, 80) || id);
    showToast(`Product updated with ${gallery.length} photo(s)`);
  };

  const handleExportCsv = () => {
    const header = ['Order ID', 'Customer', 'Phone', 'Payment', 'Total', 'Status'];
    const rows = orders.map((o) => [
      o.orderId,
      `"${o.customerName}"`,
      o.customerPhone,
      o.paymentMethod ?? 'UPI',
      String(o.total),
      o.status ?? 'Pending',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clothico-orders.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isKnownOrderId = (id: string) =>
    orders.some((o) => o.orderId.toUpperCase() === id.trim().toUpperCase());

  const handleModalImageUpload = async (
    file: File | undefined,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setModalImageError(null);
    setModalImageUploading(true);
    setModalImageProgress(20);

    try {
      const check = await validateRasterImageFile(file, 15);
      if (!check.valid) {
        const reason = check.reason || 'Invalid image file (JPG, PNG, WebP up to 15MB)';
        setModalImageError(reason);
        setModalImageProgress(0);
        showToast(reason);
        return;
      }

      setModalImageProgress(55);
      await new Promise((r) => setTimeout(r, 80));
      setModalImageProgress(82);

      const compressed = await compressRasterImageToDataUrl(file);
      const approxKb = Math.max(1, Math.round((compressed.length * 0.75) / 1024));
      setModalImageSizeKb(approxKb);

      let finalUrl = compressed;
      try {
        const upRes = await apiFetch('/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: compressed }),
        });
        if (upRes.ok) {
          const upData = (await upRes.json()) as { url?: string };
          if (upData.url) finalUrl = upData.url;
        }
      } catch {
        // fallback to compressed DataURL if offline
      }

      onSuccess(finalUrl);
      setModalImageProgress(100);
      showToast(`Photo uploaded (${approxKb} KB)`);
    } catch {
      setModalImageError('Could not process image file');
      setModalImageProgress(0);
      showToast('Could not process image file');
    } finally {
      setModalImageUploading(false);
    }
  };

  const handleModalMultiImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setModalImageError(null);
    setModalImageUploading(true);
    setModalImageProgress(10);

    try {
      const uploadedUrls: string[] = [];
      let totalKb = 0;

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const check = await validateRasterImageFile(file, 15);
        if (!check.valid) {
          setModalImageError(check.reason || 'Skipped invalid image file');
          continue;
        }
        const finalUrl = await uploadSingleRasterFile(file);
        uploadedUrls.push(finalUrl);
        if (finalUrl.startsWith('data:')) {
          totalKb += Math.max(1, Math.round((finalUrl.length * 0.75) / 1024));
        }
        setModalImageProgress(Math.round(((i + 1) / list.length) * 100));
      }

      if (uploadedUrls.length > 0) {
        setEditImages((prev) => {
          const next = [...prev];
          for (const u of uploadedUrls) {
            if (!next.includes(u)) next.push(u);
          }
          return next;
        });
        setEditImage((prev) => prev || uploadedUrls[0]);
        setModalImageSizeKb(totalKb > 0 ? totalKb : null);
        showToast(
          uploadedUrls.length === 1
            ? '1 photo uploaded — detecting color...'
            : `${uploadedUrls.length} photos uploaded — detecting colors...`
        );
        void runAutoDetectColors(uploadedUrls, 'edit', false);
      } else {
        setModalImageProgress(0);
        showToast('No valid images were uploaded');
      }
    } catch {
      setModalImageError('Could not process selected image(s)');
      setModalImageProgress(0);
      showToast('Could not process selected image(s)');
    } finally {
      setModalImageUploading(false);
    }
  };

  const syncFeaturesCloud = (next: FeatureSubmission[], deletedId?: string) => {
    saveFeaturedSubmissions(next, deletedId);
    try {
      localStorage.setItem('clothico_featured_synced_v1', '1');
    } catch {
      // ignore
    }
    void apiFetch('/admin/features/sync', {
      method: 'POST',
      body: JSON.stringify({ submissions: next }),
    })
      .then((res) => {
        if (!res.ok) {
          showToast('Cloud D1 sync failed — please re-login to Admin');
        }
      })
      .catch(() => {
        showToast('Network error: could not sync featured posts to D1');
      });
  };

  const handleApproveFeature = (id: string) => {
    const days = selectedDays[id] ?? 5;
    const approvedAt = Date.now();
    setSubmissions((prev) => {
      const next = prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: 'approved' as const,
              durationDays: days,
              approvedAt,
              expiresAt: approvedAt + days * 86400000,
            }
          : s
      );
      syncFeaturesCloud(next);
      return next;
    });
    showToast(`Feature approved for ${days} days`);
  };

  const handleRejectFeature = (id: string) => {
    setSubmissions((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, status: 'rejected' as const } : s
      );
      syncFeaturesCloud(next);
      return next;
    });
    showToast('Feature request rejected');
  };

  const handleDeleteFeature = async (id: string) => {
    const next = submissions.filter((s) => s.id !== id);
    setSubmissions(next);
    saveFeaturedSubmissions(next, id);
    try {
      localStorage.setItem('clothico_featured_synced_v1', '1');
    } catch {
      // ignore
    }
    let ok = false;
    try {
      const delRes = await apiFetch(`/admin/features/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const syncRes = await apiFetch('/admin/features/sync', {
        method: 'POST',
        body: JSON.stringify({ submissions: next }),
      });
      ok = delRes.ok || syncRes.ok;
    } catch {
      ok = false;
    }
    showToast(
      ok
        ? 'Deleted permanently from D1, Live Spotlight & Hero'
        : 'D1 delete failed — please re-login to Admin and try again'
    );
  };

  const openEditFeature = (item: FeatureSubmission) => {
    setEditingFeature(item);
    setFeatName(item.name);
    setFeatHandle(item.handle);
    setFeatProduct(item.productName);
    setFeatCaption(item.caption ?? '');
    setFeatPhoto(item.photoDataUrl);
    setFeatDays(item.durationDays);
  };

  const openNewFeature = () => {
    const blank: FeatureSubmission = {
      id: `feat-${Date.now()}`,
      orderId: `CLT-${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      handle: '@',
      productName: 'CLOTHICO 450 GSM Hoodie',
      caption: '',
      photoDataUrl: '/images/hero-streetwear.jpg',
      status: 'approved',
      durationDays: 7,
      submittedAt: Date.now(),
      approvedAt: Date.now(),
      expiresAt: Date.now() + 7 * 86400000,
    };
    openEditFeature(blank);
  };

  const saveEditFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFeature) return;
    const cleanName = sanitizeText(featName, 80) || 'CLOTHICO Buyer';
    const rawHandle = sanitizeText(featHandle, 60) || '@cl_othico';
    const cleanHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const cleanProduct = sanitizeText(featProduct, 100) || 'CLOTHICO 450 GSM Hoodie';
    const cleanCaption = sanitizeText(featCaption, 220);
    const safePhoto = isSafeImageSrc(featPhoto)
      ? featPhoto.trim()
      : editingFeature.photoDataUrl;
    const now = Date.now();

    const updated: FeatureSubmission = {
      ...editingFeature,
      name: cleanName,
      handle: cleanHandle,
      productName: cleanProduct,
      caption: cleanCaption || undefined,
      photoDataUrl: safePhoto,
      durationDays: featDays,
      status: 'approved',
      approvedAt: editingFeature.approvedAt ?? now,
      expiresAt: featDays === 0 ? undefined : now + featDays * 86400000,
    };

    setSubmissions((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      const next = exists
        ? prev.map((s) => (s.id === updated.id ? updated : s))
        : [updated, ...prev];
      syncFeaturesCloud(next);
      return next;
    });
    setEditingFeature(null);
    showToast('Featured post updated on Hero & Spotlight');
  };

  const getDaysRemaining = (expiresAt?: number) => {
    if (!expiresAt) return 0;
    return Math.max(1, Math.ceil((expiresAt - Date.now()) / 86400000));
  };

  const pageTitles: Record<AdminTab, string> = {
    dashboard: 'Dashboard Overview',
    orders: 'Orders Management',
    products: 'Product Inventory',
    'add-product': 'Add New Product',
    features: 'Feature Yourself Approvals',
    inquiries: 'Bulk Orders & Store Bookings',
    coupons: 'Promo Codes & Restock Alerts',
    customers: 'Customers Directory',
    security: 'Security & Audit Logs',
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: pendingOrders.length },
    { id: 'products', label: 'Products', icon: Shirt },
    { id: 'add-product', label: 'Add Product', icon: PlusCircle },
    { id: 'features', label: 'Feature Requests', icon: Camera, badge: pendingFeatures.length },
    { id: 'inquiries', label: 'Bulk & Bookings', icon: Calendar },
    { id: 'coupons', label: 'Promos & Alerts', icon: Tag, badge: restockAlerts.length },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'security', label: 'Security & Logs', icon: ShieldCheck },
  ];

  const exportOrdersCsv = () => {
    const headers = ['Order ID', 'Customer', 'Phone', 'Payment', 'Status', 'Total INR', 'Date'];
    const rows = filteredOrders.map((o) => [
      o.orderId,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      o.customerPhone,
      o.paymentMethod || 'UPI',
      o.status || 'Pending',
      String(o.total),
      new Date(o.createdAt).toISOString().slice(0, 10),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clothico-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Orders exported to CSV');
  };

  const printOrderInvoice = (order: StoredOrderRecord) => {
    const win = window.open('', '_blank', 'width=720,height=840');
    if (!win) return;
    const esc = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const itemRows = order.items
      .map((it) => {
        if (typeof it === 'string') return `<tr><td>${esc(it)}</td><td>1</td><td>—</td></tr>`;
        return `<tr><td>${esc(it.name)} (${esc(it.color)}, ${esc(it.size)})</td><td>${Number(it.quantity) || 1}</td><td>₹${((Number(it.price) || 0) * (Number(it.quantity) || 1)).toLocaleString('en-IN')}</td></tr>`;
      })
      .join('');
    win.document.write(`<!doctype html><html><head><title>Invoice ${order.orderId}</title><style>body{font-family:system-ui,sans-serif;padding:32px;color:#111}h1{margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border-bottom:1px solid #ddd;padding:10px;text-align:left;font-size:13px}.meta{margin-top:16px;font-size:13px;color:#444}.total{margin-top:20px;font-size:18px;font-weight:700;text-align:right}</style></head><body><h1>CLOTHICO — Tax Invoice</h1><div class="meta">Order ID: <strong>${order.orderId}</strong><br/>Customer: ${order.customerName} (${order.customerPhone})<br/>Address: ${order.address || 'Ranibagh Store Pickup, Jammu'}<br/>Payment: ${order.paymentMethod || 'UPI'} · Status: ${order.status || 'Pending'}</div><table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>${itemRows}</tbody></table><div class="total">Total Paid: ₹${order.total.toLocaleString('en-IN')}</div><script>window.print()</script></body></html>`);
    win.document.close();
  };

  const categoryBreakdown = [
    { label: 'Hoodies', pct: Math.round((products.filter((p) => p.category === 'hoodies').length / Math.max(1, products.length)) * 100), color: 'bg-[#FF4D1C]' },
    { label: 'Double Zippers', pct: Math.round((products.filter((p) => p.category === 'zippers').length / Math.max(1, products.length)) * 100), color: 'bg-[#EFE9DE]' },
    { label: 'Acid Wash', pct: Math.round((products.filter((p) => p.category === 'acid-wash').length / Math.max(1, products.length)) * 100), color: 'bg-[#4CC38A]' },
    { label: 'Tees & Waffle', pct: Math.round((products.filter((p) => p.category === 'tees').length / Math.max(1, products.length)) * 100), color: 'bg-[#F59E0B]' },
  ];

  return (
    <div className="min-h-screen bg-[#161513] text-[#EFE9DE] flex font-[family-name:var(--font-sans)]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1C1A18] border border-[#EFE9DE]/15 text-[#EFE9DE] px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#4CC38A]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-30 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#12110F] border-r border-[#EFE9DE]/8 flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 lg:shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#EFE9DE]/8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ClothicoLogo size={32} />
            <div>
              <span className="font-[family-name:var(--font-display)] font-bold text-[#EFE9DE] tracking-tight text-base block leading-none">
                CLOTHICO
              </span>
              <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                Apparel Admin
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#AAA398] hover:bg-[#1C1A18]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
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
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF4D1C] text-[#12110F]'
                    : 'text-[#AAA398] hover:bg-[#1C1A18] hover:text-[#EFE9DE]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`font-[family-name:var(--font-mono)] text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-[#12110F] text-[#EFE9DE]'
                        : 'bg-[#FF4D1C]/15 text-[#FF4D1C]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EFE9DE]/8 space-y-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full py-2 px-3 rounded-xl border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onBackToStore();
              }}
              className="w-full py-2 px-3 rounded-xl border border-[#E5484D]/30 bg-[#1C1A18] hover:bg-[#E5484D]/15 text-xs font-medium text-[#E5484D] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Admin</span>
            </button>
          )}

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8">
            <div className="w-9 h-9 rounded-full bg-[#FF4D1C]/15 text-[#FF4D1C] font-bold flex items-center justify-center text-sm shrink-0">
              A
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#EFE9DE] truncate">
                CLOTHICO Admin
              </p>
              <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A] truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-[#12110F] border-b border-[#EFE9DE]/8 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#AAA398] hover:bg-[#1C1A18]"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold text-[#EFE9DE] tracking-tight">
              {pageTitles[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                try {
                  localStorage.setItem('clothico_admin_sound_v1', next ? 'on' : 'off');
                } catch {
                  // ignore
                }
                if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  void Notification.requestPermission().catch(() => {});
                }
                showToast(next ? 'Order sound alerts ON' : 'Order sound alerts muted');
              }}
              title={soundEnabled ? 'Mute new order sound' : 'Enable new order sound'}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-2 rounded-xl border cursor-pointer transition ${
                soundEnabled
                  ? 'border-[#4CC38A]/35 bg-[#4CC38A]/10 text-[#4CC38A]'
                  : 'border-[#EFE9DE]/12 bg-[#1C1A18] text-[#8A847A]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{soundEnabled ? 'Sound ON' : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  void Notification.requestPermission().catch(() => {});
                }
                const sampleOrder: StoredOrderRecord = {
                  orderId: `CLT-${Math.floor(1000 + Math.random() * 9000)}`,
                  customerName: 'Test Customer',
                  customerPhone: '9876543210',
                  deliveryMode: 'delivery',
                  address: 'Ranibagh, Airport Road, Jammu 180003',
                  paymentMethod: 'UPI',
                  items: [{ name: 'Essential 450 GSM Hoodie', size: 'L', color: 'Obsidian Black', quantity: 1, price: 1199 }],
                  total: 1199,
                  status: 'Pending',
                  createdAt: Date.now(),
                };
                playNewOrderChime();
                setNewOrderAlerts((prev) => [sampleOrder, ...prev].slice(0, 4));
              }}
              className="hidden sm:inline-flex items-center gap-1.5 border border-[#FF4D1C]/35 bg-[#FF4D1C]/12 hover:bg-[#FF4D1C]/20 text-[#FF4D1C] text-xs font-medium px-2.5 py-2 rounded-xl cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Test Alert</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A] bg-[#4CC38A]/10 border border-[#4CC38A]/25 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#4CC38A]" />
              <span>Auto-logout: 5m idle</span>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden md:inline-flex items-center gap-1.5 border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-[#EFE9DE] text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#AAA398]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('add-product')}
              className="inline-flex items-center gap-2 bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs sm:text-sm font-medium px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Product</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-[#8A847A]">
                      Total Revenue
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#FF4D1C]/15 text-[#FF4D1C] flex items-center justify-center">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)] tabular-nums">
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-[#4CC38A]">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Live storefront total</span>
                  </div>
                </div>

                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-[#8A847A]">
                      Total Orders
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#262421] text-[#EFE9DE] flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)] tabular-nums">
                    {orders.length}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-[#AAA398]">
                    <span>{deliveredOrders.length} delivered</span>
                  </div>
                </div>

                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-[#8A847A]">
                      Active Products
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#4CC38A]/15 text-[#4CC38A] flex items-center justify-center">
                      <Package className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)] tabular-nums">
                    {products.filter((p) => !p.hidden).length}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-[#AAA398]">
                    <span>{products.length} total in catalog</span>
                  </div>
                </div>

                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-[#8A847A]">
                      Pending Shipments
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
                      <Truck className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)] tabular-nums">
                    {pendingOrders.length + inProgressOrders.length}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-[#F59E0B]">
                    <span>{pendingOrders.length} new orders</span>
                  </div>
                </div>
              </div>

              {/* Chart + Category Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 flex flex-col justify-between">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                        Monthly Sales Analytics
                      </h2>
                      <p className="text-xs text-[#8A847A] mt-0.5">
                        Revenue trend in INR (₹)
                      </p>
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#AAA398] bg-[#161513] border border-[#EFE9DE]/8 px-3 py-1 rounded-full">
                      2026 Season
                    </span>
                  </div>
                  <div className="w-full h-56">
                    <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                      <defs>
                        <linearGradient id="clothicoSalesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FF4D1C" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#FF4D1C" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {[30, 70, 110, 150].map((y) => (
                        <line
                          key={y}
                          x1="40"
                          y1={y}
                          x2="585"
                          y2={y}
                          stroke="#EFE9DE"
                          strokeOpacity="0.07"
                          strokeWidth="1"
                        />
                      ))}
                      <path
                        d="M 55 130 C 130 105, 160 115, 220 92 C 280 70, 320 82, 380 56 C 440 35, 510 42, 570 22 L 570 155 L 55 155 Z"
                        fill="url(#clothicoSalesFill)"
                      />
                      <path
                        d="M 55 130 C 130 105, 160 115, 220 92 C 280 70, 320 82, 380 56 C 440 35, 510 42, 570 22"
                        fill="none"
                        stroke="#FF4D1C"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      {[
                        { x: 55, y: 130, m: 'Jul' },
                        { x: 158, y: 112, m: 'Aug' },
                        { x: 261, y: 80, m: 'Sep' },
                        { x: 364, y: 60, m: 'Oct' },
                        { x: 467, y: 40, m: 'Nov' },
                        { x: 570, y: 22, m: 'Dec' },
                      ].map((pt) => (
                        <g key={pt.m}>
                          <circle cx={pt.x} cy={pt.y} r="4.5" fill="#EFE9DE" stroke="#FF4D1C" strokeWidth="2" />
                          <text
                            x={pt.x}
                            y="172"
                            textAnchor="middle"
                            fill="#8A847A"
                            fontSize="11"
                          >
                            {pt.m}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                {/* Top Categories */}
                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                      Catalog Mix
                    </h2>
                    <p className="text-xs text-[#8A847A] mt-0.5">
                      Share of products by category
                    </p>
                    <div className="mt-6 space-y-4">
                      {categoryBreakdown.map((cat) => (
                        <div key={cat.label}>
                          <div className="flex justify-between text-xs font-medium mb-1.5">
                            <span className="text-[#AAA398]">{cat.label}</span>
                            <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                              {cat.pct}%
                            </span>
                          </div>
                          <div className="w-full bg-[#12110F] h-2 rounded-full overflow-hidden">
                            <div
                              className={`${cat.color} h-full rounded-full`}
                              style={{ width: `${cat.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="mt-6 w-full py-2.5 px-4 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Manage Inventory</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between">
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-medium text-[#FF4D1C] hover:underline cursor-pointer"
                  >
                    View all orders
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#12110F]/60 border-b border-[#EFE9DE]/8 font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                        <th className="px-5 sm:px-6 py-3 font-medium">Order ID</th>
                        <th className="px-5 sm:px-6 py-3 font-medium">Customer</th>
                        <th className="px-5 sm:px-6 py-3 font-medium">Items</th>
                        <th className="px-5 sm:px-6 py-3 font-medium">Amount</th>
                        <th className="px-5 sm:px-6 py-3 font-medium">Status</th>
                        <th className="px-5 sm:px-6 py-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DE]/6 text-sm">
                      {orders.slice(0, 5).map((order) => (
                        <tr
                          key={order.orderId}
                          className="hover:bg-[#262421]/50 transition-colors"
                        >
                          <td className="px-5 sm:px-6 py-3.5 font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)]">
                            {order.orderId}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5 text-[#EFE9DE]">
                            {order.customerName}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5 text-[#AAA398] max-w-xs truncate">
                            {order.items
                              .map((it) => (typeof it === 'string' ? it : it.name))
                              .join(', ')}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5 font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)]">
                            ₹{order.total.toLocaleString('en-IN')}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5">
                            {getStatusBadge(order.status ?? 'Pending')}
                          </td>
                          <td className="px-5 sm:px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openOrderModal(order)}
                              className="text-xs font-medium text-[#FF4D1C] hover:bg-[#FF4D1C]/10 px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. ORDERS MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              {/* Order Sections Pill Bar */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'All', label: `All Orders (${orders.length})` },
                    { id: 'Pending', label: `New Orders (${pendingOrders.length})` },
                    {
                      id: 'InProgress',
                      label: `Printing & Dispatched (${inProgressOrders.length})`,
                    },
                    {
                      id: 'Delivered',
                      label: `Delivered (${deliveredOrders.length})`,
                    },
                  ] as const
                ).map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setOrderSection(sec.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      orderSection === sec.id
                        ? 'bg-[#EFE9DE] text-[#12110F]'
                        : 'bg-[#1C1A18] text-[#AAA398] border border-[#EFE9DE]/8 hover:text-[#EFE9DE]'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>

              {/* Search & Payment Filter */}
              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#8A847A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, customer, or phone..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-[#161513] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] rounded-xl text-[#EFE9DE] placeholder:text-[#8A847A] outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={orderPaymentFilter}
                    onChange={(e) => setOrderPaymentFilter(e.target.value)}
                    className="text-sm bg-[#161513] border border-[#EFE9DE]/10 rounded-xl px-3 py-2 text-[#EFE9DE] outline-none"
                  >
                    <option value="All">All Payments</option>
                    <option value="UPI">UPI</option>
                    <option value="COD">COD</option>
                    <option value="Store">Store Pay</option>
                  </select>
                  <button
                    type="button"
                    onClick={exportOrdersCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Full Orders Table */}
              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#12110F]/60 border-b border-[#EFE9DE]/8 font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                        <th className="px-5 py-3.5 font-medium">Order ID</th>
                        <th className="px-5 py-3.5 font-medium">Customer</th>
                        <th className="px-5 py-3.5 font-medium">Items Ordered</th>
                        <th className="px-5 py-3.5 font-medium">Amount (₹)</th>
                        <th className="px-5 py-3.5 font-medium">Payment</th>
                        <th className="px-5 py-3.5 font-medium">Fulfillment</th>
                        <th className="px-5 py-3.5 font-medium text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DE]/6 text-sm">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="px-5 py-10 text-center text-[#8A847A] text-sm"
                          >
                            No orders in this section.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr
                            key={order.orderId}
                            className="hover:bg-[#262421]/50 transition-colors"
                          >
                            <td className="px-5 py-4 font-medium text-[#EFE9DE] whitespace-nowrap font-[family-name:var(--font-mono)]">
                              {order.orderId}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <div className="font-medium text-[#EFE9DE]">
                                {order.customerName}
                              </div>
                              <div className="text-xs text-[#8A847A] font-[family-name:var(--font-mono)]">
                                {order.customerPhone}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-[#AAA398] max-w-xs truncate">
                              {order.items
                                .map((it) =>
                                  typeof it === 'string'
                                    ? it
                                    : `${it.name} (${it.size})`
                                )
                                .join(', ')}
                            </td>
                            <td className="px-5 py-4 font-medium text-[#EFE9DE] whitespace-nowrap font-[family-name:var(--font-mono)]">
                              ₹{order.total.toLocaleString('en-IN')}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-[#AAA398]">
                                {order.paymentMethod ?? 'UPI'}
                              </span>
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              {getStatusBadge(order.status ?? 'Pending')}
                            </td>
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openOrderModal(order)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#EFE9DE] bg-[#161513] border border-[#EFE9DE]/12 hover:bg-[#262421] px-3 py-1.5 rounded-lg cursor-pointer"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. PRODUCTS INVENTORY */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1C1A18] p-4 rounded-2xl border border-[#EFE9DE]/8">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#8A847A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product name..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-[#161513] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] rounded-xl text-[#EFE9DE] placeholder:text-[#8A847A] outline-none"
                  />
                </div>
                <div className="flex items-center gap-2.5">
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="text-sm bg-[#161513] border border-[#EFE9DE]/10 rounded-xl px-3 py-2 text-[#EFE9DE] outline-none"
                  >
                    <option value="All">All Categories</option>
                    <option value="hoodies">Hoodies</option>
                    <option value="zippers">Double Zipper</option>
                    <option value="acid-wash">Acid Wash</option>
                    <option value="tees">Tees &amp; Waffle</option>
                    <option value="bags">Custom Bags</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleSyncWebsiteCatalog}
                    className="inline-flex items-center gap-1.5 bg-[#161513] hover:bg-[#262421] border border-[#EFE9DE]/12 text-[#EFE9DE] text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    <span>Sync Website Catalog</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('add-product')}
                    className="inline-flex items-center gap-1.5 bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((p) => {
                  return (
                    <div
                      key={p.id}
                      className={`bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden flex flex-col ${
                        p.hidden ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-[#12110F] overflow-hidden border-b border-[#EFE9DE]/6">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8A847A]">
                            <Shirt className="w-10 h-10" />
                          </div>
                        )}
                        <span className="absolute top-3 left-3 font-[family-name:var(--font-mono)] text-[11px] px-2.5 py-1 rounded-md bg-[#12110F]/85 border border-[#EFE9DE]/10 text-[#EFE9DE]">
                          {p.category}
                        </span>
                        {p.hidden && (
                          <span className="absolute top-3 right-3 font-[family-name:var(--font-mono)] text-[10px] font-medium px-2.5 py-1 rounded-md bg-[#E5484D] text-white">
                            HIDDEN
                          </span>
                        )}
                        {!p.hidden && p.outOfStock && (
                          <span className="absolute top-3 right-3 font-[family-name:var(--font-mono)] text-[10px] font-medium px-2.5 py-1 rounded-md bg-rose-600 text-white">
                            OUT OF STOCK
                          </span>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                                    {p.gsm}
                                  </p>
                                  <h3 className="text-sm font-bold text-[#EFE9DE] mt-0.5 line-clamp-1">
                                    {p.name}
                                  </h3>
                                </div>
                                <p className="text-sm font-medium text-[#FF4D1C] whitespace-nowrap font-[family-name:var(--font-mono)]">
                                  ₹{p.price.toLocaleString('en-IN')}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-[#EFE9DE]/8">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {p.sizes.map((s) => {
                                    const qty = stockMap[p.id]?.[s] ?? 8;
                                    return (
                                      <button
                                        key={s}
                                        type="button"
                                        title={`Click to restock ${s} (+5)`}
                                        onClick={() => {
                                          const updated = setProductSizeStock(p.id, s, qty === 0 ? 5 : qty + 1);
                                          setStockMap({ ...updated });
                                          showToast(`${p.name} (${s}) stock: ${updated[p.id][s]}`);
                                        }}
                                        className={`font-[family-name:var(--font-mono)] text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${
                                          qty === 0
                                            ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                                            : qty <= 3
                                            ? 'bg-[#FF4D1C]/15 border-[#FF4D1C]/30 text-[#FF4D1C]'
                                            : 'bg-[#161513] border-[#EFE9DE]/10 text-[#AAA398]'
                                        }`}
                                      >
                                        {s}:{qty}
                                      </button>
                                    );
                                  })}
                                </div>
                                <span
                                  className={`text-xs font-medium ${
                                    p.hidden
                                      ? 'text-[#E5484D]'
                                      : p.outOfStock
                                      ? 'text-rose-400'
                                      : 'text-[#4CC38A]'
                                  }`}
                                >
                                  {p.hidden ? 'Hidden' : p.outOfStock ? 'Out of Stock' : 'Live'}
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => startEditing(p)}
                                className="flex-1 min-w-[72px] py-2 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleOutOfStock(p.id)}
                                className={`px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                                  p.outOfStock
                                    ? 'border-[#4CC38A]/35 bg-[#4CC38A]/12 text-[#4CC38A] hover:bg-[#4CC38A]/20'
                                    : 'border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                }`}
                              >
                                <span>{p.outOfStock ? 'In Stock' : 'Out of Stock'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleHidden(p.id)}
                                className="px-3 py-2 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#AAA398] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {p.hidden ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5 text-[#4CC38A]" />
                                    <span>Show</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span>Hide</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmProduct(p)}
                                aria-label={`Delete ${p.name}`}
                                className="px-3 py-2 rounded-xl border border-[#E5484D]/30 text-[#E5484D] hover:bg-[#E5484D]/15 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. ADD PRODUCT FORM */}
          {activeTab === 'add-product' && (
            <div className="max-w-3xl mx-auto bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
              <div className="px-6 py-5 border-b border-[#EFE9DE]/8 bg-[#12110F]/60">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#EFE9DE]">
                  Add New Clothing Product
                </h2>
                <p className="text-xs text-[#8A847A] mt-0.5">
                  This item will immediately appear in your live CLOTHICO storefront.
                </p>
              </div>
              <form onSubmit={handleAddProduct} className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g., Heavyweight Oversized Graphic Hoodie"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] rounded-xl text-[#EFE9DE] placeholder:text-[#8A847A] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Category *
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as Product['category'])
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    >
                      <option value="hoodies">Hoodies</option>
                      <option value="zippers">Double Zipper</option>
                      <option value="acid-wash">Acid Wash</option>
                      <option value="tees">Tees &amp; Waffle</option>
                      <option value="bags">Custom Bags</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      GSM Weight *
                    </label>
                    <input
                      type="text"
                      required
                      value={newGsm}
                      onChange={(e) => setNewGsm(e.target.value)}
                      placeholder="450 GSM"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Price in INR (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min={199}
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] font-[family-name:var(--font-mono)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Badge (Optional)
                    </label>
                    <input
                      type="text"
                      value={newBadge}
                      onChange={(e) => setNewBadge(e.target.value)}
                      placeholder="e.g., New Drop"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-2">
                      Available Sizes *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => {
                        const checked = newSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => handleToggleSize(sz)}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-medium font-[family-name:var(--font-mono)] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#EFE9DE] text-[#12110F] border-[#EFE9DE]'
                                : 'bg-[#161513] border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 text-[#FF4D1C]" strokeWidth={2.5} />}
                            <span>{sz}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewOutOfStock((v) => !v)}
                    className={`h-9 px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-2 cursor-pointer shrink-0 transition-colors ${
                      newOutOfStock
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        : 'bg-[#161513] border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE]'
                    }`}
                  >
                    {newOutOfStock && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    <span>{newOutOfStock ? 'Marked Out of Stock' : 'Mark Out of Stock'}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-2">
                    Available Colors * (Only selected colors go live on website)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CLOTHICO_COLORS.map((col) => {
                      const checked = newColors.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => handleToggleColor(col.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#EFE9DE] text-[#12110F] border-[#EFE9DE]'
                              : 'bg-[#161513] border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span>{col.name}</span>
                          {checked && <Check className="w-3.5 h-3.5 text-[#FF4D1C]" strokeWidth={2.5} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <FileUpload
                  files={newPhotoFiles}
                  onFilesAdded={handleProductPhotoUpload}
                  onFileRemove={(id) => {
                    const idx = newPhotoFiles.findIndex((f) => f.id === id);
                    setNewPhotoFiles((prev) => prev.filter((f) => f.id !== id));
                    if (idx >= 0) {
                      setNewImages((prev) => {
                        const next = prev.filter((_, i) => i !== idx);
                        setNewImageUrl(next[0] ?? '');
                        return next;
                      });
                    }
                  }}
                  maxFiles={8}
                  maxSizeMB={15}
                  accept="image/*"
                  title="Upload Product Photos (Multiple Allowed)"
                  subtitle="Drag & drop or select up to 8 studio photos, front/back & detail shots"
                />

                {newImages.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#AAA398]">
                      <span>Uploaded gallery ({newImages.length}/8)</span>
                      <button
                        type="button"
                        disabled={isDetectingNew}
                        onClick={() => void runAutoDetectColors(newImages, 'new', true)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FF4D1C]/15 hover:bg-[#FF4D1C]/25 border border-[#FF4D1C]/40 text-[#FF4D1C] text-[10px] font-medium cursor-pointer disabled:opacity-50"
                      >
                        <span>{isDetectingNew ? 'Detecting...' : 'Auto-Detect Colors'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {newImages.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl.slice(0, 32)}-${idx}`}
                          className="flex flex-col"
                        >
                          <div
                            className={`relative group w-full aspect-square rounded-lg overflow-hidden border bg-[#12110F] ${
                              idx === 0 ? 'border-[#FF4D1C] ring-1 ring-[#FF4D1C]' : 'border-[#EFE9DE]/15'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Product photo ${idx + 1}`}
                              onClick={() => {
                                setNewImages((prev) => [imgUrl, ...prev.filter((_, i) => i !== idx)]);
                                setNewImageUrl(imgUrl);
                              }}
                              className="w-full h-full object-cover cursor-pointer"
                            />
                            {idx === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#FF4D1C] text-[#12110F] text-[9px] font-mono font-semibold text-center leading-tight py-0.5">
                                Cover
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Remove photo"
                              onClick={() => {
                                setNewImages((prev) => {
                                  const next = prev.filter((_, i) => i !== idx);
                                  setNewImageUrl(next[0] ?? '');
                                  return next;
                                });
                                setNewColorImages((prev) => assignColorToPhoto(prev, imgUrl, ''));
                              }}
                              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-[#EFE9DE] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <PhotoColorSelect
                            imgUrl={imgUrl}
                            colorImages={newColorImages}
                            sampledMeta={newDetectedMeta[imgUrl]}
                            onChange={(nextColorId) => {
                              setNewColorImages((prev) => assignColorToPhoto(prev, imgUrl, nextColorId));
                              if (nextColorId) {
                                setNewColors((prev) =>
                                  prev.includes(nextColorId) ? prev : [...prev, nextColorId]
                                );
                              }
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <ColorImageMapper
                  colors={newColors}
                  gallery={newImages}
                  colorImages={newColorImages}
                  onChange={setNewColorImages}
                />

                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    Or Add Image URL (Optional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newImageUrl.startsWith('data:') ? '' : newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] placeholder:text-[#8A847A] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newImageUrl.trim();
                        if (!trimmed || !isSafeImageSrc(trimmed)) return;
                        setNewImages((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                        setNewImageUrl('');
                        showToast('Image URL added to gallery');
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] shrink-0 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    Product Description
                  </label>
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Fabric details, GSM weight, fit type..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl text-[#EFE9DE] placeholder:text-[#8A847A] outline-none"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#EFE9DE]/8">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Publish Product</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 5. FEATURE YOURSELF APPROVALS */}
          {activeTab === 'features' && (
            <div className="space-y-8">
              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-6">
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE] mb-4">
                  Pending Feature Requests ({pendingFeatures.length})
                </h2>
                {pendingFeatures.length === 0 ? (
                  <p className="text-sm text-[#8A847A]">
                    No pending photo submissions right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {pendingFeatures.map((item) => {
                      const verifiedOrder = isKnownOrderId(item.orderId);
                      const days = selectedDays[item.id] ?? 5;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl bg-[#161513] border border-[#EFE9DE]/10 p-4 flex flex-col sm:flex-row gap-4"
                        >
                          <img
                            src={item.photoDataUrl}
                            alt={item.name}
                            className="w-full sm:w-28 h-36 sm:h-auto rounded-lg object-cover bg-[#12110F] shrink-0"
                          />
                          <div className="flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-sm text-[#EFE9DE]">
                                  {item.name} ({item.handle})
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded font-[family-name:var(--font-mono)] text-[10px] ${
                                    verifiedOrder
                                      ? 'bg-[#4CC38A]/15 text-[#4CC38A]'
                                      : 'bg-[#FF4D1C]/15 text-[#FF4D1C]'
                                  }`}
                                >
                                  {verifiedOrder
                                    ? `${item.orderId} Verified`
                                    : `Check ${item.orderId}`}
                                </span>
                              </div>
                              <div className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mt-1">
                                {item.productName}
                              </div>
                              {item.caption && (
                                <p className="text-xs text-[#AAA398] mt-1">
                                  &ldquo;{item.caption}&rdquo;
                                </p>
                              )}
                            </div>

                            <div className="space-y-2 pt-2 border-t border-[#EFE9DE]/8">
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className="text-[#8A847A]">Duration:</span>
                                {([3, 5, 7] as const).map((d) => (
                                  <button
                                    key={d}
                                    type="button"
                                    onClick={() =>
                                      setSelectedDays((prev) => ({
                                        ...prev,
                                        [item.id]: d,
                                      }))
                                    }
                                    className={`px-2.5 py-1 rounded-lg font-[family-name:var(--font-mono)] text-xs cursor-pointer ${
                                      days === d
                                        ? 'bg-[#EFE9DE] text-[#12110F]'
                                        : 'bg-[#1C1A18] text-[#AAA398]'
                                    }`}
                                  >
                                    {d}d
                                  </button>
                                ))}
                              </div>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleApproveFeature(item.id)}
                                  className="flex-1 py-2 rounded-xl bg-[#4CC38A] hover:bg-[#3eb07a] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve ({days}d)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectFeature(item.id)}
                                  className="px-3 py-2 rounded-xl border border-[#E5484D]/30 text-[#E5484D] hover:bg-[#E5484D]/15 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                    Currently Live on Website ({liveFeatures.length})
                  </h3>
                  <button
                    type="button"
                    onClick={openNewFeature}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Featured Post</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {liveFeatures.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.photoDataUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#EFE9DE] truncate">
                            {item.name}
                          </div>
                          <div className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A] truncate">
                            {item.handle} · {item.orderId}
                          </div>
                          <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A]">
                            {item.durationDays === 0 || !item.expiresAt
                              ? 'Never Hide · Always Live'
                              : `${getDaysRemaining(item.expiresAt)}d remaining`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditFeature(item)}
                          className="p-2 rounded-lg text-[#AAA398] hover:text-[#EFE9DE] hover:bg-[#262421] cursor-pointer"
                          aria-label="Edit featured post"
                          title="Edit featured post"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeature(item.id)}
                          className="p-2 rounded-lg text-[#E5484D] hover:bg-[#E5484D]/15 cursor-pointer"
                          aria-label="Remove featured photo"
                          title="Delete featured post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. PROMO CODES & RESTOCK ALERTS */}
          {activeTab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-6 space-y-5">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                    Promo &amp; Coupon Codes
                  </h2>
                  <p className="text-xs text-[#8A847A]">
                    Create discount codes for checkout (CartDrawer)
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                    if (!clean) return;
                    const created: CouponCode = {
                      id: `cpn-${Date.now()}`,
                      code: clean,
                      type: newCouponType,
                      value: Number(newCouponValue) || 10,
                      minOrder: Number(newCouponMin) || 0,
                      description:
                        newCouponType === 'percent'
                          ? `${newCouponValue}% off orders ₹${newCouponMin}+`
                          : newCouponType === 'flat'
                          ? `₹${newCouponValue} off orders ₹${newCouponMin}+`
                          : `Free shipping on orders ₹${newCouponMin}+`,
                      active: true,
                    };
                    const next = [created, ...coupons];
                    setCoupons(next);
                    saveCoupons(next);
                    void apiFetch('/admin/promos/sync', {
                      method: 'POST',
                      body: JSON.stringify({ promos: next }),
                    }).catch(() => {});
                    setNewCouponCode('');
                    showToast(`Promo code ${clean} created`);
                  }}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    placeholder="CODE (e.g. WINTER15)"
                    required
                    className="h-9 px-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#EFE9DE] outline-none"
                  />
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat' | 'freeship')}
                    className="h-9 px-2.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] outline-none"
                  >
                    <option value="percent">% Off</option>
                    <option value="flat">Flat ₹ Off</option>
                    <option value="freeship">Free Ship</option>
                  </select>
                  <input
                    type="number"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    placeholder="Value"
                    className="h-9 px-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#EFE9DE] outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-xl bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                  >
                    Add Code
                  </button>
                </form>

                <div className="space-y-2.5">
                  {coupons.map((cpn) => (
                    <div
                      key={cpn.id}
                      className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-[#FF4D1C]">
                            {cpn.code}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full ${
                              cpn.active
                                ? 'bg-[#4CC38A]/15 text-[#4CC38A]'
                                : 'bg-[#262421] text-[#8A847A]'
                            }`}
                          >
                            {cpn.active ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-[#AAA398] mt-0.5">{cpn.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = coupons.map((c) =>
                              c.id === cpn.id ? { ...c, active: !c.active } : c
                            );
                            setCoupons(next);
                            saveCoupons(next);
                    void apiFetch('/admin/promos/sync', {
                      method: 'POST',
                      body: JSON.stringify({ promos: next }),
                    }).catch(() => {});
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#262421] text-xs text-[#EFE9DE] cursor-pointer"
                        >
                          {cpn.active ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = coupons.filter((c) => c.id !== cpn.id);
                            setCoupons(next);
                            saveCoupons(next);
                    void apiFetch('/admin/promos/sync', {
                      method: 'POST',
                      body: JSON.stringify({ promos: next }),
                    }).catch(() => {});
                          }}
                          className="p-1.5 rounded-lg text-[#E5484D] hover:bg-[#E5484D]/15 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#FF4D1C]" />
                    <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                      Restock Alerts ({restockAlerts.length})
                    </h2>
                  </div>
                  {restockAlerts.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await apiFetch('/admin/restock/broadcast', {
                            method: 'POST',
                            body: JSON.stringify({}),
                          });
                          const data = (await res.json().catch(() => ({}))) as {
                            sentCount?: number;
                            total?: number;
                            waLinks?: { waLink: string }[];
                          };
                          if (data.sentCount && data.sentCount > 0) {
                            showToast(`Broadcast sent to ${data.sentCount} customer(s)`);
                          } else if (data.waLinks?.[0]?.waLink) {
                            window.open(data.waLinks[0].waLink, '_blank', 'noopener,noreferrer');
                            showToast(`Opened WhatsApp for 1 of ${data.total ?? 1} waiting customer(s)`);
                          }
                        } catch {
                          showToast('Could not send broadcast');
                        }
                      }}
                      className="h-7 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-medium cursor-pointer"
                    >
                      Notify All
                    </button>
                  )}
                </div>
                {restockAlerts.length === 0 ? (
                  <p className="text-xs text-[#8A847A]">
                    No customers waiting for restocks yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {restockAlerts.map((al) => (
                      <div
                        key={al.id}
                        className="p-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#EFE9DE] truncate">
                            {al.productName} · Size {al.size}
                          </div>
                          <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C] mt-0.5 truncate">
                            {al.contact}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              const msg = `Good news from CLOTHICO! ${al.productName} (Size ${al.size}) is back in stock now: https://clothico-store.pages.dev/drops`;
                              const res = await apiFetch('/admin/whatsapp/notify', {
                                method: 'POST',
                                body: JSON.stringify({ phone: al.contact, message: msg }),
                              });
                              const data = (await res.json().catch(() => ({}))) as {
                                sent?: boolean;
                                waLink?: string;
                              };
                              if (data.sent) showToast(`Notified ${al.contact}`);
                              else if (data.waLink) window.open(data.waLink, '_blank', 'noopener,noreferrer');
                            }}
                            className="px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-300 cursor-pointer"
                          >
                            Notify
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRestockAlerts(removeRestockAlert(al.id));
                              void apiFetch(`/admin/restock-alerts/${al.id}`, {
                                method: 'DELETE',
                              }).catch(() => {});
                            }}
                            className="text-xs text-[#8A847A] hover:text-[#EFE9DE] cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. CUSTOMERS DIRECTORY */}
          {activeTab === 'customers' && (
            <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-[#EFE9DE]/8">
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#EFE9DE]">
                  Customer Directory
                </h2>
                <p className="text-xs text-[#8A847A]">
                  Registered shoppers and order spend in INR (₹)
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#12110F]/60 border-b border-[#EFE9DE]/8 font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                      <th className="px-5 sm:px-6 py-3.5 font-medium">Customer</th>
                      <th className="px-5 sm:px-6 py-3.5 font-medium">Email</th>
                      <th className="px-5 sm:px-6 py-3.5 font-medium">Phone</th>
                      <th className="px-5 sm:px-6 py-3.5 font-medium text-center">
                        Total Orders
                      </th>
                      <th className="px-5 sm:px-6 py-3.5 font-medium text-right">
                        Total Spent
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9DE]/6 text-sm">
                    {customerList.map((c, idx) => (
                      <tr key={idx} className="hover:bg-[#262421]/50">
                        <td className="px-5 sm:px-6 py-4 font-medium text-[#EFE9DE]">
                          {c.name}
                        </td>
                        <td className="px-5 sm:px-6 py-4 text-[#AAA398]">
                          {c.email}
                        </td>
                        <td className="px-5 sm:px-6 py-4 text-[#AAA398] whitespace-nowrap font-[family-name:var(--font-mono)]">
                          {c.phone}
                        </td>
                        <td className="px-5 sm:px-6 py-4 text-center font-medium text-[#EFE9DE] font-[family-name:var(--font-mono)]">
                          {c.orders}
                        </td>
                        <td className="px-5 sm:px-6 py-4 text-right font-medium text-[#FF4D1C] font-[family-name:var(--font-mono)]">
                          ₹{c.spent.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 8. BULK & STORE BOOKINGS ==================== */}
          {activeTab === 'inquiries' && (
            <div className="space-y-6">
              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#EFE9DE]">
                      Bulk &amp; College / Corporate Inquiries
                    </h2>
                    <p className="text-xs text-[#8A847A]">
                      Synced live from Cloudflare D1 ({bulkInquiries.length})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="text-xs text-[#FF4D1C] cursor-pointer"
                  >
                    {loadingInquiries ? 'Loading...' : 'Live D1'}
                  </button>
                </div>

                {bulkInquiries.length === 0 ? (
                  <p className="px-6 py-8 text-xs text-[#8A847A] text-center">
                    {loadingInquiries
                      ? 'Fetching inquiries from database...'
                      : 'No bulk inquiries submitted yet.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#EFE9DE]/8 text-[11px] uppercase tracking-wider text-[#8A847A] bg-[#161513]/60">
                          <th className="px-5 py-3 font-medium">Group / Brand</th>
                          <th className="px-5 py-3 font-medium">Contact</th>
                          <th className="px-5 py-3 font-medium">Garment &amp; Qty</th>
                          <th className="px-5 py-3 font-medium">Notes</th>
                          <th className="px-5 py-3 font-medium text-right">Est. Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9DE]/6 text-sm">
                        {bulkInquiries.map((b) => (
                          <tr key={b.id} className="hover:bg-[#262421]/50">
                            <td className="px-5 py-3.5 font-medium text-[#EFE9DE]">
                              {b.group_name}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#AAA398]">
                              {b.contact_name} ·{' '}
                              <span className="font-[family-name:var(--font-mono)]">
                                {b.phone}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#EFE9DE]">
                              {b.garment} × {b.quantity}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#8A847A] max-w-xs truncate">
                              {b.notes || '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                              ₹{Number(b.estimated_total || 0).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[#EFE9DE]/8">
                  <h2 className="text-base font-bold text-[#EFE9DE]">
                    Ranibagh Store &amp; Studio Visit Bookings
                  </h2>
                  <p className="text-xs text-[#8A847A]">
                    In-person fabric &amp; custom print appointments ({storeBookings.length})
                  </p>
                </div>
                {storeBookings.length === 0 ? (
                  <p className="px-6 py-8 text-xs text-[#8A847A] text-center">
                    No store bookings yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFE9DE]/6">
                    {storeBookings.map((bk) => (
                      <div
                        key={bk.id}
                        className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#EFE9DE]">
                            {bk.customer_name}{' '}
                            <span className="font-[family-name:var(--font-mono)] text-xs text-[#AAA398]">
                              ({bk.phone})
                            </span>
                          </p>
                          <p className="text-xs text-[#8A847A]">{bk.purpose}</p>
                        </div>
                        <span className="font-[family-name:var(--font-mono)] text-xs px-3 py-1 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 text-[#FF4D1C] w-fit">
                          {bk.date_str} · {bk.slot}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== 9. SECURITY & AUDIT LOGS ==================== */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#4CC38A] text-xs font-medium">
                    <ShieldCheck className="w-4 h-4" />
                    <span>RBAC &amp; Admin Lock</span>
                  </div>
                  <p className="text-sm font-bold text-[#EFE9DE]">Strict Email Lock Active</p>
                  <p className="text-xs text-[#8A847A]">
                    Only the authorized admin account with signed HTTP-only <span className="font-[family-name:var(--font-mono)]">clothico_token</span> + CSRF token can mutate store data.
                  </p>
                </div>

                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#FF4D1C] text-xs font-medium">
                    <Lock className="w-4 h-4" />
                    <span>Session &amp; Brute-Force</span>
                  </div>
                  <p className="text-sm font-bold text-[#EFE9DE]">5-Min Idle Auto-Logout</p>
                  <p className="text-xs text-[#8A847A]">
                    Automatic lock after 5 minutes of inactivity, plus IP rate-limiting (12 attempts / 15 min) on login.
                  </p>
                </div>

                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#4CC38A] text-xs font-medium">
                    <Activity className="w-4 h-4" />
                    <span>Uploads &amp; Headers</span>
                  </div>
                  <p className="text-sm font-bold text-[#EFE9DE]">CSP + Magic-Byte Guard</p>
                  <p className="text-xs text-[#8A847A]">
                    Strict CSP, HSTS, X-Frame-Options DENY, input sanitization, and magic-byte + WebP verification on uploads.
                  </p>
                </div>
              </div>

              {/* Password Change & 2-Factor Authentication */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Change Admin Password */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPassMsg(null);
                    if (newPass.length < 8) {
                      setPassMsg('New password must be at least 8 characters.');
                      return;
                    }
                    if (newPass !== confirmPass) {
                      setPassMsg('New passwords do not match.');
                      return;
                    }
                    setPassSaving(true);
                    try {
                      const res = await apiFetch('/admin/change-password', {
                        method: 'POST',
                        body: JSON.stringify({
                          currentPassword: currPass,
                          newPassword: newPass,
                        }),
                      });
                      const data = (await res.json().catch(() => ({}))) as { error?: string };
                      if (!res.ok) {
                        setPassMsg(data.error || 'Could not update password.');
                        return;
                      }
                      setCurrPass('');
                      setNewPass('');
                      setConfirmPass('');
                      setPassMsg('Password updated successfully.');
                      recordAudit('Password Changed', 'Admin password updated in D1');
                      showToast('Admin password updated');
                    } catch {
                      setPassMsg('Network error updating password.');
                    } finally {
                      setPassSaving(false);
                    }
                  }}
                  className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <h2 className="text-base font-bold text-[#EFE9DE]">
                      Change Admin Password
                    </h2>
                    <p className="text-xs text-[#8A847A]">
                      Updates your salted SHA-256 credentials in Cloudflare D1.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-[#AAA398] mb-1">
                        Current Password
                      </label>
                      <input
                        type="password"
                        required
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#AAA398] mb-1">
                        New Password (min 8 chars)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#AAA398] mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                      />
                    </div>
                  </div>
                  {passMsg && (
                    <p
                      className={`text-xs ${
                        passMsg.includes('successfully') ? 'text-[#4CC38A]' : 'text-rose-400'
                      }`}
                    >
                      {passMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={passSaving}
                    className="h-9 px-4 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    {passSaving ? 'Updating...' : 'Update Password'}
                  </button>
                </form>

                {/* Two-Factor Authentication (2FA) */}
                <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#EFE9DE]">
                        Two-Factor Authentication (2FA)
                      </h2>
                      <p className="text-xs text-[#8A847A]">
                        Protect admin login with Google Authenticator or Authy.
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                        twoFaEnabled
                          ? 'bg-[#4CC38A]/15 text-[#4CC38A] border border-[#4CC38A]/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {twoFaEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {!twoFaEnabled && !twoFaSetupSecret && (
                    <button
                      type="button"
                      disabled={twoFaBusy}
                      onClick={async () => {
                        setTwoFaBusy(true);
                        setTwoFaMsg(null);
                        try {
                          const res = await apiFetch('/admin/2fa/setup', { method: 'POST' });
                          const data = (await res.json().catch(() => ({}))) as {
                            secret?: string;
                            otpauthUrl?: string;
                            error?: string;
                          };
                          if (!res.ok || !data.secret) {
                            setTwoFaMsg(data.error || 'Could not start 2FA setup.');
                            return;
                          }
                          setTwoFaSetupSecret(data.secret);
                          setTwoFaQrUrl(
                            `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                              data.otpauthUrl || ''
                            )}`
                          );
                        } catch {
                          setTwoFaMsg('Network error starting 2FA setup.');
                        } finally {
                          setTwoFaBusy(false);
                        }
                      }}
                      className="h-9 px-4 rounded-xl bg-[#4CC38A] hover:bg-[#3fb17b] text-[#12110F] text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      {twoFaBusy ? 'Generating key...' : 'Setup 2FA Authenticator'}
                    </button>
                  )}

                  {!twoFaEnabled && twoFaSetupSecret && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[#161513] p-3 rounded-xl border border-[#EFE9DE]/10">
                        {twoFaQrUrl && (
                          <img
                            src={twoFaQrUrl}
                            alt="2FA QR Code"
                            className="w-28 h-28 rounded-lg bg-white p-1.5 shrink-0"
                          />
                        )}
                        <div className="space-y-1.5 min-w-0">
                          <p className="text-xs text-[#AAA398]">
                            Scan this QR code in Google Authenticator / Authy, or enter the key manually:
                          </p>
                          <p className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C] break-all select-all">
                            {twoFaSetupSecret}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <OtpInput
                          label=""
                          value={twoFaCode}
                          onChange={setTwoFaCode}
                        />
                        <button
                          type="button"
                          disabled={twoFaBusy || twoFaCode.length !== 6}
                          onClick={async () => {
                            setTwoFaBusy(true);
                            setTwoFaMsg(null);
                            try {
                              const res = await apiFetch('/admin/2fa/enable', {
                                method: 'POST',
                                body: JSON.stringify({ code: twoFaCode }),
                              });
                              const data = (await res.json().catch(() => ({}))) as { error?: string };
                              if (!res.ok) {
                                setTwoFaMsg(data.error || 'Invalid verification code.');
                                return;
                              }
                              setTwoFaEnabled(true);
                              setTwoFaSetupSecret('');
                              setTwoFaQrUrl('');
                              setTwoFaCode('');
                              setTwoFaMsg('2FA enabled! Required on next login.');
                              recordAudit('2FA Enabled', 'TOTP authenticator enabled for admin');
                              showToast('2-Factor Authentication enabled');
                            } catch {
                              setTwoFaMsg('Network error enabling 2FA.');
                            } finally {
                              setTwoFaBusy(false);
                            }
                          }}
                          className="h-9 px-4 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Verify &amp; Enable
                        </button>
                      </div>
                    </div>
                  )}

                  {twoFaEnabled && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs text-[#AAA398]">
                        To disable 2FA, confirm your current admin password:
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          placeholder="Current password"
                          value={twoFaDisablePass}
                          onChange={(e) => setTwoFaDisablePass(e.target.value)}
                          className="flex-1 h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                        />
                        <button
                          type="button"
                          disabled={twoFaBusy || !twoFaDisablePass}
                          onClick={async () => {
                            setTwoFaBusy(true);
                            setTwoFaMsg(null);
                            try {
                              const res = await apiFetch('/admin/2fa/disable', {
                                method: 'POST',
                                body: JSON.stringify({ password: twoFaDisablePass }),
                              });
                              const data = (await res.json().catch(() => ({}))) as { error?: string };
                              if (!res.ok) {
                                setTwoFaMsg(data.error || 'Could not disable 2FA.');
                                return;
                              }
                              setTwoFaEnabled(false);
                              setTwoFaDisablePass('');
                              setTwoFaMsg('2FA disabled.');
                              recordAudit('2FA Disabled', 'TOTP authenticator disabled for admin');
                              showToast('2-Factor Authentication disabled');
                            } catch {
                              setTwoFaMsg('Network error disabling 2FA.');
                            } finally {
                              setTwoFaBusy(false);
                            }
                          }}
                          className="h-9 px-4 rounded-xl border border-rose-400/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          Disable 2FA
                        </button>
                      </div>
                    </div>
                  )}

                  {twoFaMsg && (
                    <p
                      className={`text-xs ${
                        twoFaMsg.includes('enabled') ? 'text-[#4CC38A]' : 'text-rose-400'
                      }`}
                    >
                      {twoFaMsg}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-[#EFE9DE]">
                    Payment Gateway, WhatsApp &amp; R2 API Status
                  </h2>
                  <p className="text-xs text-[#8A847A]">
                    Add your API keys in Cloudflare Pages → Settings → Environment Variables to switch from fallback mode to live automated APIs.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#EFE9DE]">Razorpay Gateway</span>
                      <span className={integrations?.razorpayConfigured ? 'text-[#4CC38A]' : 'text-amber-300'}>
                        {integrations?.razorpayConfigured ? 'Live' : 'Needs Keys'}
                      </span>
                    </div>
                    <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                      RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#EFE9DE]">WhatsApp Cloud API</span>
                      <span className={integrations?.whatsappConfigured ? 'text-[#4CC38A]' : 'text-amber-300'}>
                        {integrations?.whatsappConfigured ? 'Live' : 'Needs Keys'}
                      </span>
                    </div>
                    <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                      WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#161513] border border-[#EFE9DE]/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#EFE9DE]">Cloudflare R2 Media</span>
                      <span className={integrations?.r2Configured ? 'text-[#4CC38A]' : 'text-amber-300'}>
                        {integrations?.r2Configured ? 'Live' : 'D1 Fallback'}
                      </span>
                    </div>
                    <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                      R2 Bucket Binding: MEDIA
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#EFE9DE]">
                    Store Backup &amp; Emergency Session Controls
                  </h2>
                  <p className="text-xs text-[#8A847A]">
                    Download a full JSON snapshot of products, orders, promo codes, and audit history.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const snapshot = {
                        exportedAt: new Date().toISOString(),
                        products,
                        orders,
                        coupons,
                        auditLog,
                      };
                      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `clothico-backup-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      recordAudit('Exported Backup', `${products.length} products, ${orders.length} orders`);
                      showToast('Store JSON backup downloaded');
                    }}
                    className="h-9 px-4 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Backup JSON</span>
                  </button>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        recordAudit('Manual Lock', 'Admin signed out from Security panel');
                        onLogout();
                      }}
                      className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Lock &amp; Sign Out</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/8 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#EFE9DE]">
                      Admin Activity Audit Log
                    </h2>
                    <p className="text-xs text-[#8A847A]">
                      Recent admin edits, stock changes, and exports ({auditLog.length})
                    </p>
                  </div>
                  {auditLog.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuditLog([]);
                        localStorage.removeItem(AUDIT_STORAGE_KEY);
                        showToast('Audit log cleared');
                      }}
                      className="text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                    >
                      Clear log
                    </button>
                  )}
                </div>
                {auditLog.length === 0 ? (
                  <p className="px-6 py-8 text-xs text-[#8A847A] text-center">
                    No admin actions recorded in this session yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFE9DE]/6">
                    {auditLog.map((entry) => (
                      <div
                        key={entry.id}
                        className="px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                      >
                        <div>
                          <span className="font-medium text-[#EFE9DE]">{entry.action}</span>
                          <span className="text-[#8A847A]"> — {entry.detail}</span>
                        </div>
                        <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                          {new Date(entry.at).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Edit / Add Featured Post Modal */}
      {editingFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <form
            onSubmit={saveEditFeature}
            className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/12 shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between bg-[#12110F]">
              <div>
                <h3 className="text-base font-bold text-[#EFE9DE]">
                  Edit Featured Post
                </h3>
                <p className="text-xs text-[#8A847A]">
                  Updates Hero Featured Showcase &amp; Customer Spotlight live
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingFeature(null)}
                className="p-1.5 rounded-lg text-[#AAA398] hover:bg-[#262421] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Buyer / Post Name *</label>
                  <input
                    type="text"
                    required
                    value={featName}
                    onChange={(e) => setFeatName(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Instagram Username *</label>
                  <input
                    type="text"
                    required
                    value={featHandle}
                    onChange={(e) => setFeatHandle(e.target.value)}
                    placeholder="@username"
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg font-[family-name:var(--font-mono)] text-[#EFE9DE] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Product Worn</label>
                  <input
                    type="text"
                    value={featProduct}
                    onChange={(e) => setFeatProduct(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Live Duration</label>
                  <select
                    value={featDays}
                    onChange={(e) => setFeatDays(Number(e.target.value) as 0 | 3 | 5 | 7)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  >
                    <option value={3}>3 Days</option>
                    <option value={5}>5 Days</option>
                    <option value={7}>7 Days</option>
                    <option value={0}>Never Hide</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#AAA398] mb-1">Photo URL or Upload Image</label>
                <div className="flex items-center gap-2">
                  {isSafeImageSrc(featPhoto) && (
                    <img
                      src={featPhoto}
                      alt="Featured preview"
                      className="w-9 h-9 rounded-lg object-cover border border-[#EFE9DE]/15 bg-[#12110F] shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    required={!featPhoto}
                    value={featPhoto.startsWith('data:') ? '' : featPhoto}
                    onChange={(e) => setFeatPhoto(e.target.value)}
                    placeholder={
                      featPhoto.startsWith('data:')
                        ? 'Uploaded photo ready (or paste URL)'
                        : 'https://...'
                    }
                    className="flex-1 min-w-0 h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                  <label className="h-9 px-3 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/15 text-xs font-medium text-[#EFE9DE] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        void handleModalImageUpload(e.target.files?.[0], setFeatPhoto);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#AAA398] mb-1">Caption</label>
                <textarea
                  rows={2}
                  value={featCaption}
                  onChange={(e) => setFeatCaption(e.target.value)}
                  className="w-full p-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingFeature(null)}
                  className="h-10 px-4 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] text-xs text-[#AAA398] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#4CC38A] text-[#12110F] text-xs font-medium cursor-pointer"
                >
                  Save Featured Post
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Full Product Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/12 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between bg-[#12110F]">
              <div>
                <h3 className="text-base font-bold text-[#EFE9DE]">
                  Edit Website Product
                </h3>
                <p className="text-xs text-[#8A847A]">
                  Changes sync immediately to the live storefront
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-1.5 rounded-lg text-[#AAA398] hover:bg-[#262421] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Product Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Price (₹)</label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg font-[family-name:var(--font-mono)] text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">GSM</label>
                  <input
                    type="text"
                    value={editGsm}
                    onChange={(e) => setEditGsm(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as Product['category'])}
                    className="w-full h-9 px-2.5 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  >
                    <option value="hoodies">Hoodies</option>
                    <option value="zippers">Double Zipper</option>
                    <option value="acid-wash">Acid Wash</option>
                    <option value="tees">Tees &amp; Waffle</option>
                    <option value="bags">Custom Bags</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Badge</label>
                  <input
                    type="text"
                    value={editBadge}
                    onChange={(e) => setEditBadge(e.target.value)}
                    placeholder="e.g. Bestseller"
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">Fabric</label>
                  <input
                    type="text"
                    value={editFabric}
                    onChange={(e) => setEditFabric(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1">
                    Product Photos ({editImages.length}) · Upload Multiple or Add URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editImage.startsWith('data:') ? '' : editImage}
                      onChange={(e) => setEditImage(e.target.value)}
                      placeholder="Paste image URL & click Add..."
                      className="flex-1 min-w-0 h-9 px-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = editImage.trim();
                        if (!trimmed || !isSafeImageSrc(trimmed)) return;
                        setEditImages((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                        setEditImage('');
                        showToast('Image URL added');
                      }}
                      className="h-9 px-2.5 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/12 text-xs text-[#EFE9DE] shrink-0 cursor-pointer"
                    >
                      Add
                    </button>
                    <label
                      className={`h-9 px-3 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-xs font-medium text-[#12110F] inline-flex items-center gap-1.5 shrink-0 ${
                        modalImageUploading ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                      }`}
                    >
                      <span>{modalImageUploading ? `${modalImageProgress}%` : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        disabled={modalImageUploading}
                        className="hidden"
                        onChange={(e) => {
                          void handleModalMultiImageUpload(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {editImages.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-[family-name:var(--font-mono)] text-[#8A847A]">
                          Click photo for cover · Color auto-detected below
                        </span>
                        <button
                          type="button"
                          disabled={isDetectingEdit}
                          onClick={() => void runAutoDetectColors(editImages, 'edit', true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FF4D1C]/15 hover:bg-[#FF4D1C]/25 border border-[#FF4D1C]/40 text-[#FF4D1C] text-[10px] font-medium cursor-pointer disabled:opacity-50"
                        >
                          <span>{isDetectingEdit ? 'Detecting...' : 'Auto-Detect Colors'}</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {editImages.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl.slice(0, 32)}-${idx}`}
                          className="flex flex-col"
                        >
                          <div
                            className={`relative group w-full aspect-square rounded-lg overflow-hidden border bg-[#12110F] ${
                              idx === 0 ? 'border-[#FF4D1C] ring-1 ring-[#FF4D1C]' : 'border-[#EFE9DE]/15'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Product ${idx + 1}`}
                              onClick={() => {
                                setEditImages((prev) => [imgUrl, ...prev.filter((_, i) => i !== idx)]);
                                setEditImage(imgUrl);
                              }}
                              title="Click to set as cover photo"
                              className="w-full h-full object-cover cursor-pointer"
                            />
                            {idx === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-[#FF4D1C] text-[#12110F] text-[8px] font-mono font-semibold text-center leading-tight py-0.5">
                                Cover
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Remove photo"
                              onClick={() => {
                                setEditImages((prev) => {
                                  const next = prev.filter((_, i) => i !== idx);
                                  if (editImage === imgUrl) setEditImage(next[0] ?? '');
                                  return next;
                                });
                                setEditColorImages((prev) => assignColorToPhoto(prev, imgUrl, ''));
                              }}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-[#EFE9DE] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <PhotoColorSelect
                            imgUrl={imgUrl}
                            colorImages={editColorImages}
                            sampledMeta={editDetectedMeta[imgUrl]}
                            onChange={(nextColorId) => {
                              setEditColorImages((prev) => assignColorToPhoto(prev, imgUrl, nextColorId));
                              if (nextColorId) {
                                setEditColors((prev) =>
                                  prev.includes(nextColorId) ? prev : [...prev, nextColorId]
                                );
                              }
                            }}
                          />
                        </div>
                      ))}
                      </div>
                    </div>
                  )}
                  {(modalImageUploading || modalImageProgress > 0) && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={modalImageProgress === 100 && !modalImageUploading ? 'text-[#4CC38A] font-medium' : 'text-[#AAA398]'}>
                          {modalImageUploading
                            ? 'Uploading & optimizing photo...'
                            : `Photo uploaded & ready${modalImageSizeKb ? ` (${modalImageSizeKb} KB)` : ''}`}
                        </span>
                        <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                          {modalImageProgress}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#161513] overflow-hidden border border-[#EFE9DE]/8">
                        <div
                          className={`h-full transition-all duration-200 ${
                            modalImageProgress === 100 && !modalImageUploading
                              ? 'bg-[#4CC38A]'
                              : 'bg-[#FF4D1C]'
                          }`}
                          style={{ width: `${modalImageProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {modalImageError && (
                    <p className="mt-1.5 text-[11px] text-red-400">{modalImageError}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <label className="block text-xs text-[#AAA398] mb-1.5">Available Sizes</label>
                  <div className="flex flex-wrap gap-2">
                    {(['S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => {
                      const active = editSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setEditSizes((prev) =>
                              prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
                            )
                          }
                          className={`px-3 py-1 rounded-md font-[family-name:var(--font-mono)] text-xs inline-flex items-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-[#FF4D1C] text-[#12110F] font-medium'
                              : 'bg-[#161513] border border-[#EFE9DE]/10 text-[#AAA398]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" strokeWidth={2.5} />}
                          <span>{sz}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditOutOfStock((v) => !v)}
                  className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    editOutOfStock
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                      : 'bg-[#161513] border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  {editOutOfStock && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  <span>{editOutOfStock ? 'Out of Stock' : 'Mark Out of Stock'}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs text-[#AAA398] mb-1.5">
                  Available Colors (Shown live on website)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CLOTHICO_COLORS.map((col) => {
                    const active = editColors.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          setEditColors((prev) =>
                            prev.includes(col.id)
                              ? prev.filter((c) => c !== col.id)
                              : [...prev, col.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-[#EFE9DE] text-[#12110F] font-medium'
                            : 'bg-[#161513] border border-[#EFE9DE]/10 text-[#AAA398]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                          style={{ backgroundColor: col.hex }}
                        />
                        <span>{col.name}</span>
                        {active && <Check className="w-3 h-3 text-[#FF4D1C]" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
                <ColorImageMapper
                  colors={editColors}
                  gallery={editImages}
                  colorImages={editColorImages}
                  onChange={setEditColorImages}
                />
              </div>

              <div>
                <label className="block text-xs text-[#AAA398] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full p-3 text-xs bg-[#161513] border border-[#EFE9DE]/12 rounded-lg text-[#EFE9DE] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="h-10 px-4 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] text-xs text-[#AAA398] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={modalImageUploading}
                  onClick={() => saveEdit(editingId)}
                  className={`h-10 px-5 rounded-xl bg-[#4CC38A] text-[#12110F] text-xs font-medium ${
                    modalImageUploading
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer hover:bg-[#3fb17b]'
                  }`}
                >
                  {modalImageUploading
                    ? `Uploading (${modalImageProgress}%)...`
                    : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {modalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#1C1A18] rounded-2xl border border-[#EFE9DE]/12 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between bg-[#12110F]">
              <div>
                <h3 className="text-base font-bold text-[#EFE9DE] font-[family-name:var(--font-mono)]">
                  {modalOrder.orderId}
                </h3>
                <p className="text-xs text-[#8A847A]">
                  Order Details &amp; Live Status Update
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOrder(null)}
                className="p-1.5 rounded-lg text-[#AAA398] hover:bg-[#262421] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#8A847A]">Customer</p>
                  <p className="font-medium text-[#EFE9DE] mt-0.5">
                    {modalOrder.customerName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8A847A]">Payment Mode</p>
                  <p className="font-medium text-[#EFE9DE] mt-0.5">
                    {modalOrder.paymentMethod ?? 'UPI'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-[#8A847A]">
                  Shipping / Pickup Address
                </p>
                <p className="text-sm text-[#AAA398] mt-1 p-3 bg-[#161513] rounded-xl border border-[#EFE9DE]/8">
                  {modalOrder.address || 'Ranibagh Store Pickup'}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#8A847A]">Items Ordered</p>
                <div className="text-sm font-medium text-[#EFE9DE] mt-1 space-y-1">
                  {modalOrder.items.map((it, idx) =>
                    typeof it === 'string' ? (
                      <div key={idx}>· {it}</div>
                    ) : (
                      <div key={idx}>
                        · {it.name} ({it.color}, {it.size}) ×{it.quantity}
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#EFE9DE]/8">
                <span className="text-sm text-[#AAA398]">Total Amount</span>
                <span className="text-lg font-medium text-[#FF4D1C] font-[family-name:var(--font-mono)]">
                  ₹{modalOrder.total.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="pt-3 border-t border-[#EFE9DE]/8">
                <label className="block text-xs font-medium text-[#AAA398] mb-2">
                  Update Fulfillment Status
                </label>
                <div className="flex gap-2.5">
                  <select
                    value={modalStatus}
                    onChange={(e) =>
                      setModalStatus(e.target.value as OrderStatus)
                    }
                    className="flex-1 text-sm bg-[#161513] border border-[#EFE9DE]/12 rounded-xl px-3 py-2.5 text-[#EFE9DE] outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Printing">Printing</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => printOrderInvoice(modalOrder)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const msg = `Hi ${modalOrder.customerName}, your CLOTHICO order ${modalOrder.orderId} (₹${modalOrder.total}) is now: ${modalStatus}. Track at https://clothico-store.pages.dev/track-order`;
                      try {
                        const res = await apiFetch('/admin/whatsapp/notify', {
                          method: 'POST',
                          body: JSON.stringify({
                            phone: modalOrder.customerPhone,
                            message: msg,
                          }),
                        });
                        const data = (await res.json().catch(() => ({}))) as {
                          sent?: boolean;
                          waLink?: string;
                        };
                        if (data.sent) {
                          showToast('WhatsApp message sent via Cloud API');
                        } else if (data.waLink) {
                          window.open(data.waLink, '_blank', 'noopener,noreferrer');
                        }
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium cursor-pointer"
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={saveModalStatus}
                    className="px-5 py-2.5 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-sm font-medium cursor-pointer"
                  >
                    Update
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live New Order Notification Stack */}
      {newOrderAlerts.length > 0 && (
        <div
          aria-live="assertive"
          className="fixed top-20 right-4 z-50 w-[min(92vw,390px)] max-h-[80vh] overflow-y-auto space-y-3"
        >
          {newOrderAlerts.map((ord) => {
            const cleanPhone = (ord.customerPhone || '').replace(/\D/g, '').slice(-10);
            return (
              <div
                key={ord.orderId}
                className="rounded-2xl bg-[#1C1A18] border-2 border-[#FF4D1C] shadow-[0_18px_45px_rgba(0,0,0,0.75)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#FF4D1C]/20 text-[#FF4D1C] flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4 animate-bounce" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF4D1C]">
                        New Order Received
                      </p>
                      <p className="text-sm font-bold text-[#EFE9DE] tabular-nums">
                        {ord.orderId} · ₹{Number(ord.total || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss order notification"
                    onClick={() =>
                      setNewOrderAlerts((prev) => prev.filter((a) => a.orderId !== ord.orderId))
                    }
                    className="p-1 rounded-lg text-[#8A847A] hover:text-[#EFE9DE] hover:bg-[#262421] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-[#161513] border border-[#EFE9DE]/8 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#EFE9DE]">{ord.customerName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FF4D1C]/15 text-[#FF4D1C] text-[10px] font-semibold">
                      {ord.paymentMethod || 'UPI'}
                    </span>
                  </div>
                  <p className="text-[#AAA398] tabular-nums">{ord.customerPhone}</p>
                  <p className="text-[#8A847A] leading-snug">
                    {ord.deliveryMode === 'pickup' ? 'Store Pickup · Ranibagh' : ord.address || 'Jammu'}
                  </p>
                  <div className="pt-1.5 border-t border-[#EFE9DE]/8 space-y-1">
                    {(Array.isArray(ord.items) ? ord.items : []).slice(0, 4).map((it, idx) => {
                      if (typeof it === 'string') {
                        return (
                          <p key={idx} className="text-[#EFE9DE]">
                            • {it}
                          </p>
                        );
                      }
                      return (
                        <p key={idx} className="text-[#EFE9DE]">
                          • {it.name} ({it.size} · {it.color}) × {it.quantity}
                          {it.customText ? ` — "${it.customText}"` : ''}
                        </p>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      setModalOrder(ord);
                      setModalStatus(ord.status || 'Pending');
                      setNewOrderAlerts((prev) => prev.filter((a) => a.orderId !== ord.orderId));
                    }}
                    className="flex-1 h-9 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-semibold cursor-pointer"
                  >
                    View Order
                  </button>
                  {cleanPhone && (
                    <>
                      <a
                        href={`tel:+91${cleanPhone}`}
                        title="Call customer"
                        className="w-9 h-9 rounded-xl border border-[#EFE9DE]/12 bg-[#161513] hover:bg-[#262421] text-[#EFE9DE] flex items-center justify-center"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                          `Hi ${ord.customerName}! We received your CLOTHICO order ${ord.orderId} (₹${ord.total}).`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        title="WhatsApp customer"
                        className="w-9 h-9 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 flex items-center justify-center"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {deleteConfirmProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm product deletion"
          onClick={() => !deletingProduct && setDeleteConfirmProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#1C1A18] border border-[#E5484D]/30 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 flex items-center justify-center text-[#E5484D] shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#EFE9DE]">
                  Delete this product?
                </h3>
                <p className="text-xs text-[#AAA398] mt-1 leading-relaxed">
                  This will remove it from your inventory and the live storefront permanently.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#161513] border border-[#EFE9DE]/8 p-3">
              {deleteConfirmProduct.image && (
                <img
                  src={deleteConfirmProduct.image}
                  alt={deleteConfirmProduct.name}
                  className="w-14 h-14 rounded-lg object-cover bg-[#12110F] shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#EFE9DE] truncate">
                  {deleteConfirmProduct.name}
                </p>
                <p className="text-xs text-[#8A847A] mt-0.5">
                  {deleteConfirmProduct.gsm} · ₹{deleteConfirmProduct.price.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingProduct}
                onClick={() => setDeleteConfirmProduct(null)}
                className="h-10 px-4 rounded-xl border border-[#EFE9DE]/15 bg-[#161513] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProduct}
                onClick={() => void handleDeleteProduct(deleteConfirmProduct)}
                className="h-10 px-5 rounded-xl bg-[#E5484D] hover:bg-[#cf393e] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {deletingProduct ? 'Deleting...' : 'Yes, Delete Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
