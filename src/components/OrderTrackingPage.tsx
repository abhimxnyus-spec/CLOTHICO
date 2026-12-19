import React, { useState, useEffect } from 'react';
import {
  Package,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
  XCircle,
  MessageCircle,
  ArrowLeft,
} from 'lucide-react';
import { BRAND_INFO } from '../data/products';
import { type ClothicoUser } from './AuthModal';

interface StoredOrderItem {
  name: string;
  color: string;
  size: string;
  quantity: number;
  price: number;
  isCustom?: boolean;
}

interface StoredOrder {
  dbId?: number;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMode: 'delivery' | 'pickup';
  address?: string;
  paymentMethod: string;
  couponCode?: string;
  discount?: number;
  items: StoredOrderItem[];
  subtotal?: number;
  shipping?: number;
  total: number;
  status: 'Pending' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: number;
}

const STEPS: StoredOrder['status'][] = ['Pending', 'Packed', 'Shipped', 'Delivered'];

const SEED_SAMPLE_ORDER: StoredOrder = {
  orderId: 'CLT-4821',
  customerName: 'Aarav Dogra',
  customerPhone: '9876543210',
  deliveryMode: 'delivery',
  address: 'Gandhi Nagar, Jammu',
  paymentMethod: 'UPI',
  items: [
    {
      name: 'Jammu De Dogre 450 GSM Hoodie',
      color: 'Off-White Cream',
      size: 'L',
      quantity: 1,
      price: 999,
    },
  ],
  subtotal: 999,
  shipping: 79,
  total: 1078,
  status: 'Shipped',
  createdAt: Date.now() - 2 * 86400000,
};

interface OrderTrackingPageProps {
  user: ClothicoUser | null;
  initialOrderId?: string;
  onBack: () => void;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  user,
  initialOrderId,
  onBack,
}) => {
  const [queryId, setQueryId] = useState(initialOrderId || '');
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<StoredOrder | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadOrders = (): StoredOrder[] => {
    try {
      const raw = localStorage.getItem('clothico_orders_v1');
      const parsed: StoredOrder[] = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed) ? parsed : [];
      if (!list.some((o) => o.orderId === SEED_SAMPLE_ORDER.orderId)) {
        return [...list, SEED_SAMPLE_ORDER];
      }
      return list;
    } catch {
      return [SEED_SAMPLE_ORDER];
    }
  };

  useEffect(() => {
    const list = loadOrders();
    setOrders(list);
    if (initialOrderId) {
      const match = list.find(
        (o) => o.orderId.toUpperCase() === initialOrderId.trim().toUpperCase()
      );
      if (match) {
        setSelectedOrder(match);
        setNotFound(false);
      }
    }
  }, [initialOrderId]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = loadOrders();
    setOrders(list);
    const q = queryId.trim().toUpperCase();
    if (!q) return;
    let match = list.find((o) => o.orderId.toUpperCase() === q) || null;
    if (!match) {
      try {
        const res = await fetch(`/api/orders?code=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = (await res.json()) as { order?: StoredOrder };
          if (data.order) match = data.order;
        }
      } catch {
        // offline fallback
      }
    }
    if (match) {
      setSelectedOrder(match);
      setNotFound(false);
    } else {
      setSelectedOrder(null);
      setNotFound(true);
    }
  };

  const myOrders = orders.filter((o) => {
    if (o.orderId === SEED_SAMPLE_ORDER.orderId && !user) return false;
    if (!user) return true;
    return (
      o.customerPhone === user.phone ||
      (o.customerEmail && o.customerEmail.toLowerCase() === user.email.toLowerCase()) ||
      o.customerName.toLowerCase() === user.name.toLowerCase()
    );
  });

  const renderTimeline = (status: StoredOrder['status']) => {
    if (status === 'Cancelled') {
      return (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-400/20 text-xs text-rose-300">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>This order was cancelled. Contact CLOTHICO on WhatsApp for assistance.</span>
        </div>
      );
    }
    const activeIdx = Math.max(0, STEPS.indexOf(status));
    const icons = [Clock, Package, Truck, PackageCheck];

    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STEPS.map((stepName, idx) => {
          const Icon = icons[idx];
          const done = idx <= activeIdx;
          return (
            <div
              key={stepName}
              className={`p-3 rounded-xl border ${
                done
                  ? 'bg-[#FF4D1C]/10 border-[#FF4D1C]/35 text-[#EFE9DE]'
                  : 'bg-[#12110F] border-[#EFE9DE]/8 text-[#8A847A]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Icon className={`w-4 h-4 ${done ? 'text-[#FF4D1C]' : 'text-[#8A847A]'}`} />
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#4CC38A]" />}
              </div>
              <div className="text-xs font-medium">{stepName}</div>
              <div className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A] mt-0.5">
                {idx === activeIdx ? 'Current stage' : done ? 'Completed' : 'Upcoming'}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="py-16 sm:py-20 bg-[#161513] text-[#EFE9DE] min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-6 lg:px-8 space-y-8">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs text-[#AAA398] hover:text-[#EFE9DE] mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to store</span>
          </button>
          <p className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C] uppercase tracking-wider mb-1">
            Order tracker &amp; history
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium">
            Track your CLOTHICO order
          </h1>
          <p className="text-sm text-[#AAA398] mt-2">
            Enter your Order ID (e.g. <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">CLT-4821</span>) to view live print &amp; dispatch status.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8A847A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value.toUpperCase())}
              placeholder="Enter Order ID (e.g. CLT-4821)"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/12 font-[family-name:var(--font-mono)] text-sm text-[#EFE9DE] placeholder:text-[#8A847A] focus:outline-none focus:border-[#FF4D1C]"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-sm font-medium cursor-pointer"
          >
            Track Order
          </button>
        </form>

        {notFound && (
          <div className="p-4 rounded-xl bg-[#1C1A18] border border-rose-400/25 text-xs text-rose-300">
            No order found with ID <span className="font-[family-name:var(--font-mono)]">{queryId}</span>. Double-check your Order ID or message @cl_othico on WhatsApp.
          </div>
        )}

        {selectedOrder && (
          <div className="rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/12 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE9DE]/8 pb-4">
              <div>
                <div className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                  {selectedOrder.orderId}
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-medium mt-0.5">
                  {selectedOrder.customerName}
                </h2>
                <p className="text-xs text-[#8A847A] mt-0.5">
                  {selectedOrder.deliveryMode === 'pickup'
                    ? 'Store Pickup · Ranibagh, Jammu'
                    : `Delivery · ${selectedOrder.address || 'Jammu'}`}{' '}
                  · {selectedOrder.paymentMethod}
                </p>
              </div>
              <div className="text-right">
                <div className="font-[family-name:var(--font-mono)] text-lg font-medium text-[#EFE9DE]">
                  ₹{selectedOrder.total.toLocaleString('en-IN')}
                </div>
                <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                  {new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              </div>
            </div>

            {renderTimeline(selectedOrder.status)}

            <div className="space-y-2 pt-2">
              <div className="text-xs font-medium text-[#AAA398]">Items</div>
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs p-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/8"
                >
                  <div>
                    <span className="text-[#EFE9DE] font-medium">{item.name}</span>
                    <span className="text-[#8A847A] ml-2">
                      ({item.color}, Size {item.size} × {item.quantity})
                    </span>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={`https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(
                  `Hi CLOTHICO, checking status for Order ${selectedOrder.orderId}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#4CC38A] text-[#12110F] text-xs font-medium"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Support</span>
              </a>
            </div>
          </div>
        )}

        {/* Recent / Customer Order History */}
        <div className="space-y-3 pt-4 border-t border-[#EFE9DE]/8">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-medium">
            {user ? `Order history for ${user.name}` : 'Recent orders on this device'}
          </h2>
          {myOrders.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8 text-xs text-[#8A847A]">
              No orders found yet. Place an order or search by your Order ID above (try <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">CLT-4821</span>).
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myOrders.map((ord) => (
                <button
                  key={ord.orderId}
                  type="button"
                  onClick={() => {
                    setSelectedOrder(ord);
                    setQueryId(ord.orderId);
                    setNotFound(false);
                  }}
                  className="text-left p-4 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8 hover:border-[#FF4D1C]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                      {ord.orderId}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#262421] text-[10px] font-medium text-[#EFE9DE]">
                      {ord.status}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#EFE9DE] mt-1.5">
                    {ord.items.map((i) => i.name).join(', ')}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#8A847A] mt-2">
                    <span>₹{ord.total.toLocaleString('en-IN')}</span>
                    <span>
                      {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
