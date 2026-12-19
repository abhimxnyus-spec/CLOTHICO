import React, { useState } from 'react';
import {
  Users,
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  Shirt,
} from 'lucide-react';
import { BRAND_INFO } from '../data/products';

interface BulkOrderPageProps {
  onBack: () => void;
}

const GARMENTS = [
  { id: '450-hoodie', label: '450 GSM German Cotton Hoodie', unitPrice: 999 },
  { id: '450-zipper', label: '450 GSM Double Zipper Hoodie', unitPrice: 1200 },
  { id: 'acid-wash', label: 'Boxy Acid Wash Hoodie', unitPrice: 1149 },
  { id: 'oversized-tee', label: '240 GSM Oversized Tee', unitPrice: 599 },
] as const;

export const BulkOrderPage: React.FC<BulkOrderPageProps> = ({ onBack }) => {
  const [groupName, setGroupName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [garmentId, setGarmentId] = useState<string>('450-hoodie');
  const [quantity, setQuantity] = useState<number>(20);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const garment = GARMENTS.find((g) => g.id === garmentId) ?? GARMENTS[0];
  const discountPct = quantity >= 50 ? 28 : quantity >= 25 ? 20 : quantity >= 10 ? 12 : 0;
  const discountedUnit = Math.round(garment.unitPrice * (1 - discountPct / 100));
  const estimatedTotal = discountedUnit * quantity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !contactName.trim() || !phone.trim()) return;
    setSubmitting(true);

    const payload = {
      groupName: groupName.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      garment: garment.label,
      quantity,
      estimatedTotal,
      notes: notes.trim(),
    };

    try {
      await fetch('/api/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // ignore offline
    }

    try {
      const existing = JSON.parse(localStorage.getItem('clothico_bulk_v1') || '[]');
      localStorage.setItem(
        'clothico_bulk_v1',
        JSON.stringify([{ ...payload, createdAt: Date.now() }, ...existing])
      );
    } catch {
      // ignore
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  const whatsappUrl = `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(
    `Hi CLOTHICO! Bulk Quote Request:\nGroup/College: ${groupName || 'Squad'}\nContact: ${contactName} (${phone})\nGarment: ${garment.label}\nQty: ${quantity} pcs (${discountPct}% tier discount)\nEstimated Total: ₹${estimatedTotal.toLocaleString('en-IN')}\nNotes: ${notes || 'Custom print'}`
  )}`;

  return (
    <section className="py-16 sm:py-20 bg-[#161513] text-[#EFE9DE] min-h-[80vh]">
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-[#AAA398] hover:text-[#EFE9DE] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to store</span>
        </button>

        <div className="max-w-2xl mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF4D1C]/15 border border-[#FF4D1C]/30 font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C] mb-3">
            <Users className="w-3.5 h-3.5" />
            <span>COLLEGES · GYM CREWS · EVENTS</span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium">
            Bulk &amp; Squad Hoodies
          </h1>
          <p className="text-sm text-[#AAA398] mt-2 leading-relaxed">
            Custom 400–450 GSM hoodies and tees for Jammu college fests, farewells, sports teams, and gym crews with automatic tier discounts up to 28% off.
          </p>
        </div>

        {/* Tier Cards */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { range: '10 – 24 pcs', off: '12% OFF', active: quantity >= 10 && quantity < 25 },
            { range: '25 – 49 pcs', off: '20% OFF', active: quantity >= 25 && quantity < 50 },
            { range: '50+ pcs', off: '28% OFF', active: quantity >= 50 },
          ].map((t) => (
            <div
              key={t.range}
              className={`p-4 rounded-xl border transition-colors ${
                t.active
                  ? 'bg-[#FF4D1C]/12 border-[#FF4D1C]/50'
                  : 'bg-[#1C1A18] border-[#EFE9DE]/8'
              }`}
            >
              <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398]">
                {t.range}
              </div>
              <div className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#EFE9DE] mt-1">
                {t.off}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 p-6 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/10 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#AAA398] mb-1.5">
                  College / Squad / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. JU Tech Fest / Iron Gym"
                  className="w-full h-10 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#AAA398] mb-1.5">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Full name"
                  className="w-full h-10 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#AAA398] mb-1.5">
                  WhatsApp Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full h-10 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#AAA398] mb-1.5">
                  Garment Base
                </label>
                <select
                  value={garmentId}
                  onChange={(e) => setGarmentId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
                >
                  {GARMENTS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label} (₹{g.unitPrice})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#AAA398]">Quantity (10 – 200 pcs)</span>
                <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                  {quantity} pcs
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full accent-[#FF4D1C]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#AAA398] mb-1.5">
                Print Notes (logo placement, colors, names on back)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Obsidian Black hoodies, small chest crest + big back logo..."
                className="w-full p-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] focus:outline-none focus:border-[#FF4D1C]"
              />
            </div>

            {submitted ? (
              <div className="p-4 rounded-xl bg-[#4CC38A]/10 border border-[#4CC38A]/30 space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#4CC38A] font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Bulk inquiry saved! Send your logo on WhatsApp to lock your slot.</span>
                </div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 px-4 rounded-lg bg-[#4CC38A] text-[#12110F] text-xs font-medium items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Quote on WhatsApp</span>
                </a>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Request Bulk Quote'}
              </button>
            )}
          </form>

          {/* Live Quote Breakdown */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#12110F] border border-[#EFE9DE]/10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                <Sparkles className="w-4 h-4" />
                <span>INSTANT ESTIMATE</span>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#1C1A18] border border-[#EFE9DE]/8">
                <Shirt className="w-5 h-5 text-[#AAA398]" />
                <div>
                  <div className="text-xs font-medium text-[#EFE9DE]">{garment.label}</div>
                  <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                    Base ₹{garment.unitPrice} → ₹{discountedUnit}/pc ({discountPct}% off)
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs pt-2">
                <div className="flex justify-between text-[#AAA398]">
                  <span>Quantity</span>
                  <span className="font-[family-name:var(--font-mono)]">{quantity} pieces</span>
                </div>
                <div className="flex justify-between text-[#AAA398]">
                  <span>Tier discount</span>
                  <span className="font-[family-name:var(--font-mono)] text-[#4CC38A]">
                    {discountPct}% OFF
                  </span>
                </div>
                <div className="flex justify-between text-base font-medium text-[#EFE9DE] pt-3 border-t border-[#EFE9DE]/10">
                  <span>Estimated total</span>
                  <span className="font-[family-name:var(--font-mono)] text-[#FF4D1C]">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#8A847A] leading-relaxed">
              Includes complimentary size breakdown (`S–XXL`) and digital mockup preview before printing at our Ranibagh, Jammu studio.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
