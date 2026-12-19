import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  MessageCircle,
  Copy,
  Check,
  Phone,
  ArrowRight,
  PenTool,
  Tag,
  PackageCheck,
} from 'lucide-react';
import { type CartItem, BRAND_INFO } from '../data/products';
import { type ClothicoUser } from './AuthModal';
import { apiFetch, getCsrfToken } from '../utils/api';
import { sanitizeText } from '../utils/security';
import {
  deductStockForItems,
  validateCoupon,
  type CouponCode,
} from '../utils/storeExtras';

const EASE = [0.22, 1, 0.36, 1] as const;

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  user?: ClothicoUser | null;
  onUpdateQty: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onClearCart: () => void;
  onTrackOrder?: (orderId: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  user,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD' | 'Store Pay'>('UPI');
  const [orderId, setOrderId] = useState('');
  const [copied, setCopied] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    if (!customerName) setCustomerName(user.name);
    if (!customerPhone) setCustomerPhone(user.phone);
    if (!address && user.address) setAddress(user.address);
  }, [user, isOpen]);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const couponEval = appliedCoupon ? validateCoupon(appliedCoupon.code, subtotal) : null;
  const discount = couponEval?.valid ? couponEval.discount : 0;
  const freeViaCoupon = Boolean(couponEval?.valid && couponEval.freeShipping);
  const shipping =
    deliveryMode === 'pickup' || subtotal >= 1999 || subtotal === 0 || freeViaCoupon ? 0 : 79;
  const total = Math.max(0, subtotal - discount + shipping);

  const handleApplyCoupon = () => {
    const res = validateCoupon(couponInput, subtotal);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setCouponFeedback({ ok: true, text: res.message });
    } else {
      setAppliedCoupon(null);
      setCouponFeedback({ ok: false, text: res.message });
    }
  };

  const buildOrderSummaryText = (id: string) => {
    const lines = items.map((item, idx) => {
      const customNote = item.isCustom
        ? ` [Custom: ${item.customTheme?.toUpperCase()}${item.customText ? ` | "${item.customText}"` : ''} | ${item.placement}${item.uploadedFileName ? ` | Art: ${item.uploadedFileName}` : ''}]`
        : '';
      return `${idx + 1}. ${item.name} (${item.color.name}, Size ${item.size}) x${item.quantity} = ₹${item.price * item.quantity}${customNote}`;
    });

    return [
      `New CLOTHICO Order — ${id}`,
      `Customer: ${customerName}`,
      `Phone: ${customerPhone}`,
      `Mode: ${deliveryMode === 'pickup' ? 'Store Pickup (Ranibagh, Jammu)' : `Delivery to: ${address}`}`,
      `Payment: ${paymentMethod}`,
      ``,
      `Items:`,
      ...lines,
      ``,
      `Subtotal: ₹${subtotal}`,
      `Shipping: ${shipping === 0 ? 'Free' : `₹${shipping}`}`,
      `Total: ₹${total}`,
    ].join('\n');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(customerName, 80);
    const cleanPhone = sanitizeText(customerPhone, 20);
    const cleanAddress =
      deliveryMode === 'pickup'
        ? 'Ranibagh Store Pickup'
        : sanitizeText(address, 300);

    if (!cleanName || !cleanPhone) return;
    if (deliveryMode === 'delivery' && !cleanAddress) return;
    const generatedId = `CLT-${Math.floor(1000 + Math.random() * 9000)}`;

    let finalPaymentMethod: string = paymentMethod;

    // If Razorpay API keys are configured on Cloudflare Pages and user selected UPI/Online, launch Razorpay Checkout
    if (paymentMethod === 'UPI') {
      try {
        const cfgRes = await apiFetch('/payments/config');
        const cfg = (cfgRes.ok ? await cfgRes.json() : null) as {
          razorpayEnabled?: boolean;
          keyId?: string;
        } | null;
        if (cfg?.razorpayEnabled && cfg.keyId) {
          const loaded = await loadRazorpayCheckoutScript();
          if (loaded) {
            const rpOrderRes = await apiFetch('/payments/razorpay/create-order', {
              method: 'POST',
              body: JSON.stringify({ amountInr: total, receipt: generatedId }),
            });
            if (rpOrderRes.ok) {
              const rpOrder = (await rpOrderRes.json()) as {
                id: string;
                amount: number;
                currency: string;
                keyId: string;
              };
              const paid = await new Promise<string | null>((resolve) => {
                const RazorpayCtor = (
                  window as unknown as {
                    Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
                  }
                ).Razorpay;
                const rzp = new RazorpayCtor({
                  key: rpOrder.keyId,
                  amount: rpOrder.amount,
                  currency: rpOrder.currency,
                  name: 'CLOTHICO',
                  description: `Order ${generatedId}`,
                  order_id: rpOrder.id,
                  prefill: {
                    name: cleanName,
                    contact: cleanPhone,
                    email: user?.email || '',
                  },
                  theme: { color: '#FF4D1C' },
                  modal: { ondismiss: () => resolve(null) },
                  handler: async (resp: {
                    razorpay_order_id: string;
                    razorpay_payment_id: string;
                    razorpay_signature: string;
                  }) => {
                    const vRes = await apiFetch('/payments/razorpay/verify', {
                      method: 'POST',
                      body: JSON.stringify({ ...resp, orderCode: generatedId }),
                    });
                    resolve(vRes.ok ? `Razorpay (${resp.razorpay_payment_id})` : null);
                  },
                });
                rzp.open();
              });
              if (!paid) return;
              finalPaymentMethod = paid;
            }
          }
        }
      } catch {
        // Fallback to standard UPI flow if Razorpay unavailable
      }
    }

    const orderPayload = {
      orderCode: generatedId,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: user?.email,
      deliveryMode,
      address: cleanAddress,
      paymentMethod: finalPaymentMethod,
      items: items.map((i) => ({
        name: i.name,
        size: i.size,
        color: i.color.name,
        quantity: i.quantity,
        price: i.price,
        isCustom: Boolean(i.isCustom),
        customText: i.customText,
        placement: i.placement,
      })),
      totalInr: total,
    };

    let dbId: number | undefined;
    try {
      if (!getCsrfToken()) {
        await apiFetch('/auth/csrf');
      }
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(orderPayload),
      });
      if (res.ok) {
        const data = (await res.json()) as { order?: { id?: number } };
        if (typeof data.order?.id === 'number') {
          dbId = data.order.id;
        }
      }
    } catch {
      // Backend optional in local preview
    }

    try {
      const existingRaw = localStorage.getItem('clothico_orders_v1');
      const existingOrders = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(
        'clothico_orders_v1',
        JSON.stringify([
          {
            dbId,
            orderId: generatedId,
            customerName: cleanName,
            customerPhone: cleanPhone,
            customerEmail: user?.email,
            deliveryMode,
            address: cleanAddress,
            paymentMethod,
            couponCode: appliedCoupon?.code,
            discount,
            items: orderPayload.items,
            subtotal,
            shipping,
            total,
            status: 'Pending',
            createdAt: Date.now(),
          },
          ...existingOrders,
        ])
      );
      deductStockForItems(items);
    } catch {
      // ignore storage issues
    }
    setOrderId(generatedId);
    setStep('confirmed');
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(buildOrderSummaryText(orderId));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappUrl = `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(
    buildOrderSummaryText(orderId)
  )}`;

  const resetAndClose = () => {
    if (step === 'confirmed') {
      onClearCart();
      setStep('bag');
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={resetAndClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: EASE }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#1C1A18] border-l border-[#EFE9DE]/8 flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#EFE9DE]/8 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                <h2 className="font-[family-name:var(--font-display)] font-medium text-base text-[#EFE9DE]">
                  {step === 'bag' && `Bag (${items.reduce((s, i) => s + i.quantity, 0)})`}
                  {step === 'checkout' && 'Order details'}
                  {step === 'confirmed' && 'Order ready'}
                </h2>
              </div>
              <button
                onClick={resetAndClose}
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] transition-colors duration-150 cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {step === 'bag' && (
                <>
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-16">
                      <div className="w-12 h-12 rounded-lg bg-[#262421] border border-[#EFE9DE]/8 flex items-center justify-center mb-4">
                        <ShoppingBag className="w-5 h-5 text-[#8A847A]" strokeWidth={1.5} />
                      </div>
                      <p className="font-[family-name:var(--font-display)] font-medium text-base text-[#EFE9DE]">
                        Your bag is empty
                      </p>
                      <p className="text-xs text-[#8A847A] mt-1 max-w-xs">
                        Add a 450 GSM hoodie, double zipper, or design your own piece in the custom studio.
                      </p>
                    </div>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.cartId}
                        className="p-4 rounded-[12px] bg-[#161513] border border-[#EFE9DE]/8 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              {item.isCustom && (
                                <PenTool className="w-3.5 h-3.5 text-[#AAA398] shrink-0" strokeWidth={1.5} />
                              )}
                              <h3 className="font-medium text-sm text-[#EFE9DE]">
                                {item.name}
                              </h3>
                            </div>
                            <div className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mt-1">
                              {item.color.name} · Size {item.size}
                            </div>
                            {item.isCustom && (
                              <div className="mt-1.5 text-xs text-[#AAA398] font-[family-name:var(--font-mono)]">
                                {item.placement}
                                {item.customText ? ` · "${item.customText}"` : ''}
                                {item.uploadedFileName ? ` · Art: ${item.uploadedFileName}` : ''}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => onRemoveItem(item.cartId)}
                            className="text-[#8A847A] hover:text-[#E5484D] transition-colors duration-150 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#EFE9DE]/6">
                          <div className="inline-flex items-center gap-2 bg-[#262421] rounded-lg p-1">
                            <button
                              onClick={() => onUpdateQty(item.cartId, -1)}
                              className="p-1 rounded hover:bg-[#2F2C28] text-[#EFE9DE] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs font-medium px-1.5">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQty(item.cartId, 1)}
                              className="p-1 rounded hover:bg-[#2F2C28] text-[#EFE9DE] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>

                          <div className="font-[family-name:var(--font-mono)] tabular-nums font-medium text-sm text-[#EFE9DE]">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Full name
                    </label>
                    <input
                      required
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Phone or WhatsApp number
                    </label>
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Delivery option
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDeliveryMode('delivery')}
                        className={`h-10 px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors duration-150 ${
                          deliveryMode === 'delivery'
                            ? 'border-[#FF4D1C] bg-[#262421] text-[#EFE9DE]'
                            : 'border-[#EFE9DE]/10 bg-[#161513] text-[#AAA398]'
                        }`}
                      >
                        Pan-India delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryMode('pickup')}
                        className={`h-10 px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors duration-150 ${
                          deliveryMode === 'pickup'
                            ? 'border-[#FF4D1C] bg-[#262421] text-[#EFE9DE]'
                            : 'border-[#EFE9DE]/10 bg-[#161513] text-[#AAA398]'
                        }`}
                      >
                        Jammu store pickup
                      </button>
                    </div>
                  </div>

                  {deliveryMode === 'delivery' && (
                    <div>
                      <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                        Delivery address and pincode
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House no, street, city, state, pincode"
                        className="w-full p-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                      Payment preference
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['UPI', 'COD', 'Store Pay'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`h-9 rounded-lg text-xs font-medium border cursor-pointer transition-colors duration-150 ${
                            paymentMethod === m
                              ? 'border-[#FF4D1C] bg-[#262421] text-[#EFE9DE]'
                              : 'border-[#EFE9DE]/10 bg-[#161513] text-[#AAA398]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              )}

              {step === 'confirmed' && (
                <div className="space-y-4 py-4">
                  <div className="p-5 rounded-[12px] bg-[#161513] border border-[#4CC38A]/30 text-center">
                    <div className="font-[family-name:var(--font-mono)] text-xs text-[#4CC38A]">
                      Order ID
                    </div>
                    <div className="font-[family-name:var(--font-mono)] font-medium text-2xl text-[#EFE9DE] mt-1">
                      {orderId}
                    </div>
                    <p className="text-xs text-[#AAA398] mt-2">
                      Send this order to CLOTHICO on WhatsApp or copy and DM @cl_othico to confirm your print and dispatch.
                    </p>
                    <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A] mt-2">
                      Live tracking &amp; status alerts active for {customerPhone}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {onTrackOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          const placedId = orderId;
                          resetAndClose();
                          onTrackOrder(placedId);
                        }}
                        className="w-full h-10 px-4 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                      >
                        <PackageCheck className="w-4 h-4" strokeWidth={1.5} />
                        <span>Track order status ({orderId})</span>
                      </button>
                    )}
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full h-10 px-4 rounded-lg bg-[#4CC38A] hover:bg-[#3eb07a] text-[#12110F] font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                      <span>Confirm on WhatsApp (+91 {BRAND_INFO.phone})</span>
                    </a>

                    <button
                      onClick={handleCopySummary}
                      className="w-full h-10 px-4 rounded-lg bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
                          <span>Copied order summary</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                          <span>Copy summary for IG DM (@cl_othico)</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`tel:${BRAND_INFO.phone}`}
                      className="w-full h-10 px-4 rounded-lg border border-[#EFE9DE]/12 text-[#AAA398] hover:text-[#EFE9DE] font-medium text-xs flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <Phone className="w-4 h-4" strokeWidth={1.5} />
                      <span>Call store: {BRAND_INFO.phone}</span>
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && step !== 'confirmed' && (
              <div className="p-6 border-t border-[#EFE9DE]/8 bg-[#12110F] space-y-4">
                {/* Promo Code Input */}
                <div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-[#8A847A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Promo code (JAMMU10, FIRSTDROP)"
                        className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-xs text-[#EFE9DE] placeholder:text-[#8A847A] focus:outline-none focus:border-[#FF4D1C]"
                      />
                    </div>
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput('');
                          setCouponFeedback(null);
                        }}
                        className="h-9 px-3 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] text-xs text-[#AAA398] hover:text-[#EFE9DE] cursor-pointer"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="h-9 px-3 rounded-lg bg-[#262421] hover:bg-[#2F2C28] border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] cursor-pointer"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {couponFeedback && (
                    <p className={`mt-1.5 text-[11px] ${couponFeedback.ok ? 'text-[#4CC38A]' : 'text-rose-400'}`}>
                      {couponFeedback.text}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#AAA398]">
                    <span>Subtotal</span>
                    <span className="font-[family-name:var(--font-mono)] tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#4CC38A]">
                      <span>Promo ({appliedCoupon?.code})</span>
                      <span className="font-[family-name:var(--font-mono)] tabular-nums">
                        -₹{discount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#AAA398]">
                    <span>Shipping (free over ₹1,999 or pickup)</span>
                    <span className="font-[family-name:var(--font-mono)] tabular-nums">
                      {shipping === 0 ? 'Free' : `₹${shipping}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-medium text-[#EFE9DE] pt-2 border-t border-[#EFE9DE]/8">
                    <span>Total</span>
                    <span className="font-[family-name:var(--font-mono)] tabular-nums text-[#FF4D1C]">
                      ₹{total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {step === 'bag' ? (
                  <button
                    onClick={() => setStep('checkout')}
                    className="w-full h-11 px-5 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Proceed to order</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="h-11 px-4 rounded-lg border border-[#EFE9DE]/12 text-xs font-medium text-[#EFE9DE] hover:bg-[#262421] cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      className="flex-1 h-11 px-5 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] font-medium text-sm transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Generate order · ₹{total.toLocaleString('en-IN')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
