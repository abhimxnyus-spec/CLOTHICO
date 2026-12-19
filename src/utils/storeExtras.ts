import { type CartItem, PRODUCTS } from '../data/products';

const STOCK_KEY = 'clothico_stock_v1';
const COUPONS_KEY = 'clothico_coupons_v1';
const WISHLIST_KEY = 'clothico_wishlist_v1';
const RESTOCK_KEY = 'clothico_restock_alerts_v1';

export type StockMap = Record<string, Record<string, number>>;

const DEFAULT_SIZE_QTY: Record<string, number> = {
  S: 6,
  M: 10,
  L: 12,
  XL: 8,
  XXL: 4,
};

function buildDefaultStockMap(): StockMap {
  const map: StockMap = {};
  for (const p of PRODUCTS) {
    map[p.id] = {};
    for (const s of p.sizes) {
      map[p.id][s] = p.outOfStock ? 0 : DEFAULT_SIZE_QTY[s] ?? 8;
    }
  }
  // Seed one low-stock size so scarcity badge is visible out-of-the-box
  if (map['acid-wash-boxy']) {
    map['acid-wash-boxy']['XXL'] = 2;
  }
  return map;
}

export function getStockMap(): StockMap {
  try {
    const raw = localStorage.getItem(STOCK_KEY);
    if (!raw) return buildDefaultStockMap();
    const parsed = JSON.parse(raw) as StockMap;
    return { ...buildDefaultStockMap(), ...parsed };
  } catch {
    return buildDefaultStockMap();
  }
}

export function saveStockMap(map: StockMap): void {
  try {
    localStorage.setItem(STOCK_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event('clothico-stock-updated'));
  } catch {
    // ignore storage errors
  }
}

export function getSizeStock(productId: string, size: string): number {
  const map = getStockMap();
  const qty = map[productId]?.[size];
  return typeof qty === 'number' ? qty : DEFAULT_SIZE_QTY[size] ?? 8;
}

export function getTotalProductStock(productId: string, sizes: string[]): number {
  const map = getStockMap();
  return sizes.reduce((sum, s) => {
    const q = map[productId]?.[s];
    return sum + (typeof q === 'number' ? q : DEFAULT_SIZE_QTY[s] ?? 8);
  }, 0);
}

export function setProductSizeStock(productId: string, size: string, qty: number): StockMap {
  const map = getStockMap();
  const safeQty = Math.max(0, Math.min(999, Math.floor(qty)));
  map[productId] = { ...(map[productId] || {}), [size]: safeQty };
  saveStockMap(map);
  return map;
}

export function deductStockForItems(items: CartItem[]): void {
  const map = getStockMap();
  for (const item of items) {
    const current = map[item.productId]?.[item.size] ?? DEFAULT_SIZE_QTY[item.size] ?? 8;
    map[item.productId] = {
      ...(map[item.productId] || {}),
      [item.size]: Math.max(0, current - item.quantity),
    };
  }
  saveStockMap(map);
}

// ─── Promo / Coupon Codes ────────────────────────────────────────────────────

export interface CouponCode {
  id: string;
  code: string;
  type: 'percent' | 'flat' | 'freeship';
  value: number;
  minOrder: number;
  description: string;
  active: boolean;
}

const DEFAULT_COUPONS: CouponCode[] = [
  {
    id: 'cpn-jammu10',
    code: 'JAMMU10',
    type: 'percent',
    value: 10,
    minOrder: 999,
    description: '10% off on orders ₹999+',
    active: true,
  },
  {
    id: 'cpn-firstdrop',
    code: 'FIRSTDROP',
    type: 'flat',
    value: 150,
    minOrder: 1199,
    description: 'Flat ₹150 off on orders ₹1,199+',
    active: true,
  },
  {
    id: 'cpn-freeship',
    code: 'FREESHIP',
    type: 'freeship',
    value: 79,
    minOrder: 499,
    description: 'Free pan-India shipping on orders ₹499+',
    active: true,
  },
];

export function getCoupons(): CouponCode[] {
  try {
    const raw = localStorage.getItem(COUPONS_KEY);
    if (!raw) return DEFAULT_COUPONS;
    const parsed = JSON.parse(raw) as CouponCode[];
    return Array.isArray(parsed) ? parsed : DEFAULT_COUPONS;
  } catch {
    return DEFAULT_COUPONS;
  }
}

export function saveCoupons(coupons: CouponCode[]): void {
  try {
    localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
    window.dispatchEvent(new Event('clothico-coupons-updated'));
  } catch {
    // ignore
  }
}

export function validateCoupon(
  rawCode: string,
  subtotal: number
): { valid: boolean; coupon?: CouponCode; discount: number; freeShipping: boolean; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discount: 0, freeShipping: false, message: 'Enter a promo code.' };
  }
  const found = getCoupons().find((c) => c.code.toUpperCase() === code && c.active);
  if (!found) {
    return { valid: false, discount: 0, freeShipping: false, message: 'Invalid or expired promo code.' };
  }
  if (subtotal < found.minOrder) {
    return {
      valid: false,
      discount: 0,
      freeShipping: false,
      message: `Minimum order ₹${found.minOrder.toLocaleString('en-IN')} required for ${found.code}.`,
    };
  }
  if (found.type === 'freeship') {
    return {
      valid: true,
      coupon: found,
      discount: 0,
      freeShipping: true,
      message: `${found.code} applied — Free shipping unlocked!`,
    };
  }
  const discount =
    found.type === 'percent'
      ? Math.round((subtotal * found.value) / 100)
      : Math.min(subtotal, found.value);
  return {
    valid: true,
    coupon: found,
    discount,
    freeShipping: false,
    message: `${found.code} applied — You save ₹${discount.toLocaleString('en-IN')}!`,
  };
}

// ─── Wishlist ────────────────────────────────────────────────────────────────

export function getWishlistIds(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleWishlistId(productId: string): string[] {
  const current = getWishlistIds();
  const next = current.includes(productId)
    ? current.filter((id) => id !== productId)
    : [...current, productId];
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('clothico-wishlist-updated'));
  } catch {
    // ignore
  }
  return next;
}

// ─── Restock / Drop Alerts ───────────────────────────────────────────────────

export interface RestockAlert {
  id: string;
  productId: string;
  productName: string;
  size: string;
  contact: string;
  createdAt: number;
}

export function getRestockAlerts(): RestockAlert[] {
  try {
    const raw = localStorage.getItem(RESTOCK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRestockAlert(alert: Omit<RestockAlert, 'id' | 'createdAt'>): RestockAlert[] {
  const current = getRestockAlerts();
  const entry: RestockAlert = {
    ...alert,
    id: `rst-${Date.now()}`,
    createdAt: Date.now(),
  };
  const next = [entry, ...current];
  try {
    localStorage.setItem(RESTOCK_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('clothico-restock-updated'));
  } catch {
    // ignore
  }
  void fetch('/api/restock-alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }).catch(() => {});
  return next;
}

export function removeRestockAlert(id: string): RestockAlert[] {
  const next = getRestockAlerts().filter((a) => a.id !== id);
  try {
    localStorage.setItem(RESTOCK_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// ─── Pincode Delivery & ETA Checker ──────────────────────────────────────────

export interface PincodeResult {
  valid: boolean;
  region: string;
  eta: string;
  codAvailable: boolean;
  pickupAvailable: boolean;
  message: string;
}

export function checkPincodeServiceability(rawPin: string): PincodeResult {
  const pin = rawPin.replace(/\D/g, '');
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return {
      valid: false,
      region: '',
      eta: '',
      codAvailable: false,
      pickupAvailable: false,
      message: 'Enter a valid 6-digit Indian pincode.',
    };
  }
  if (pin.startsWith('180') || pin.startsWith('181')) {
    return {
      valid: true,
      region: 'Jammu Local',
      eta: '1–2 days (or same-day Ranibagh pickup)',
      codAvailable: true,
      pickupAvailable: true,
      message: 'Express Jammu delivery in 1–2 days · Store pickup & COD available.',
    };
  }
  if (pin.startsWith('18') || pin.startsWith('19')) {
    return {
      valid: true,
      region: 'Jammu & Kashmir',
      eta: '2–4 business days',
      codAvailable: true,
      pickupAvailable: false,
      message: 'Delivery in 2–4 business days across J&K · COD available on blanks.',
    };
  }
  return {
    valid: true,
    region: 'Pan-India Express',
    eta: '4–7 business days',
    codAvailable: true,
    pickupAvailable: false,
    message: 'Pan-India delivery in 4–7 business days · Free shipping above ₹1,999.',
  };
}
