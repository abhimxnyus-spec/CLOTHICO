import React, { useState, useEffect } from 'react';
import {
  Layers,
  ShieldCheck,
  Printer,
  MapPin,
  Phone,
  ExternalLink,
  Heart,
  Calendar,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { InstagramIcon } from './ClothicoLogo';
import { ExpandableProfileCard } from './ExpandableProfileCard';
import { BRAND_INFO } from '../data/products';

interface CraftAndStoreProps {
  showCraft?: boolean;
  showStore?: boolean;
}

export const CraftAndStore: React.FC<CraftAndStoreProps> = ({
  showCraft = true,
  showStore = true,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [slotDate, setSlotDate] = useState(todayStr);
  const [selectedSlot, setSelectedSlot] = useState('12:30 PM');
  const [purpose, setPurpose] = useState('Try-On & Sizing');
  const [bookName, setBookName] = useState('');
  const [bookPhone, setBookPhone] = useState('');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [bookingDone, setBookingDone] = useState(false);

  const SLOTS = ['11:00 AM', '12:30 PM', '3:00 PM', '4:30 PM', '6:00 PM'];

  useEffect(() => {
    if (!showStore) return;
    fetch(`/api/bookings?date=${encodeURIComponent(slotDate)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { slots?: string[] } | null) => {
        if (data?.slots) setBookedSlots(data.slots);
      })
      .catch(() => {});
  }, [slotDate, showStore]);

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookName.trim() || !bookPhone.trim()) return;
    const payload = {
      customerName: bookName.trim(),
      phone: bookPhone.trim(),
      dateStr: slotDate,
      slot: selectedSlot,
      purpose,
    };
    try {
      await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // fallback
    }
    setBookedSlots((prev) => [...prev, selectedSlot]);
    setBookingDone(true);
  };
  const highlights = [
    {
      title: '450 GSM German cotton',
      desc: 'Dense fleece that holds its boxy drop-shoulder structure wash after wash.',
      icon: Layers,
    },
    {
      title: 'High-density prints',
      desc: 'Crack-resistant DTF and screen prints for Dogra, Mahakal, and custom photo gifts.',
      icon: Printer,
    },
    {
      title: 'Zero-shrinkage blanks',
      desc: 'Pre-washed enzyme and mineral acid-wash hoodies built for Indian winters.',
      icon: ShieldCheck,
    },
    {
      title: 'Made in Jammu',
      desc: 'Rooted in Dogri culture with local pop-ups and Pan-India custom shipping.',
      icon: Heart,
    },
  ];

  return (
    <>
      {/* Fabric & Craft Section */}
      {showCraft && (
      <section id="craft" className="py-20 sm:py-24 bg-[#161513] border-t border-[#EFE9DE]/8">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
              Fabric &amp; construction
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Heavyweight standards
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-[14px] bg-[#1C1A18] border border-[#EFE9DE]/8"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#262421] border border-[#EFE9DE]/8 flex items-center justify-center mb-4">
                    <Icon className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] font-medium text-base text-[#EFE9DE]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#AAA398] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Jammu Flagship Store & Contact */}
      {showStore && (
      <section
        id="store"
        className="py-20 sm:py-24 bg-[#12110F] border-t border-[#EFE9DE]/8"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                <MapPin className="w-4 h-4 text-[#8A847A]" strokeWidth={1.5} />
                <span>Flagship store · Jammu</span>
              </div>
              <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
                Visit CLOTHICO in Ranibagh
              </h2>
              <p className="text-sm sm:text-base text-[#AAA398] max-w-xl leading-relaxed">
                Feel our 450 GSM German cotton and acid wash blanks in person, drop off custom print orders, or order directly online.
              </p>

              <div className="space-y-2.5 pt-2 text-sm text-[#EFE9DE]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#8A847A] mt-0.5 shrink-0" strokeWidth={1.5} />
                  <span>{BRAND_INFO.location}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#8A847A] shrink-0" strokeWidth={1.5} />
                  <a
                    href={`tel:${BRAND_INFO.phone}`}
                    className="hover:text-[#FF4D1C] font-[family-name:var(--font-mono)] tabular-nums transition-colors duration-150"
                  >
                    +91 {BRAND_INFO.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <InstagramIcon className="w-4 h-4 text-[#8A847A] shrink-0" />
                  <span className="text-[#AAA398]">
                    {BRAND_INFO.handle} · Founder {BRAND_INFO.founder}
                  </span>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap gap-3">
                <a
                  href={BRAND_INFO.storeMapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#EFE9DE] hover:bg-[#FFFFFF] text-[#12110F] text-xs font-medium transition-colors duration-150 cursor-pointer"
                >
                  <span>Open store location</span>
                  <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                </a>
                <a
                  href={BRAND_INFO.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-[#EFE9DE]/12 bg-[#262421] hover:bg-[#2F2C28] text-[#EFE9DE] text-xs font-medium transition-colors duration-150 cursor-pointer"
                >
                  <InstagramIcon className="w-4 h-4 text-[#AAA398]" />
                  <span>DM @cl_othico</span>
                </a>
              </div>
            </div>

            {/* Right: Expandable Brand Profile & Pricing Reference */}
            <div className="lg:col-span-5 space-y-4">
              <ExpandableProfileCard />
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Cotton blend', price: '₹900', tag: 'Sizes S–XXL' },
                  { label: 'German cotton', price: '₹999 – ₹1,000', tag: '400–450 GSM' },
                  { label: 'Double zipper', price: '₹1,200', tag: '450 GSM boxy' },
                  { label: 'Tees & waffle', price: '₹599 – ₹699', tag: 'Custom ready' },
                ].map((tile) => (
                  <div
                    key={tile.label}
                    className="p-4 rounded-[12px] bg-[#161513] border border-[#EFE9DE]/8 flex flex-col justify-between"
                  >
                    <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8A847A]">
                      {tile.tag}
                    </div>
                    <div className="font-[family-name:var(--font-display)] font-medium text-sm text-[#EFE9DE] mt-3">
                      {tile.label}
                    </div>
                    <div className="font-[family-name:var(--font-mono)] tabular-nums text-xs text-[#AAA398] mt-1">
                      {tile.price}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Ranibagh Store Try-On & Pickup Slot Booker */}
          <div className="mt-8 rounded-[16px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2">
              <div className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                <Calendar className="w-3.5 h-3.5" />
                <span>RANIBAGH STORE SLOT</span>
              </div>
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-medium text-[#EFE9DE]">
                Book a Try-On or Pickup Slot
              </h3>
              <p className="text-xs text-[#AAA398] leading-relaxed">
                Skip the wait at our Ranibagh, Airport Road studio. Reserve a 15-minute slot to try 450 GSM sizes, pick up an order, or plan a custom print.
              </p>
            </div>

            <form onSubmit={handleBookSlot} className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#8A847A] mb-1">Date</label>
                  <input
                    type="date"
                    min={todayStr}
                    value={slotDate}
                    onChange={(e) => {
                      setSlotDate(e.target.value);
                      setBookingDone(false);
                    }}
                    className="w-full h-9 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#8A847A] mb-1">Visit Purpose</label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] outline-none"
                  >
                    <option value="Try-On & Sizing">Try-On &amp; Sizing</option>
                    <option value="Same-Day Order Pickup">Same-Day Order Pickup</option>
                    <option value="Custom Print Consult">Custom Print Consult</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#8A847A] mb-1.5">
                  <Clock className="w-3 h-3" />
                  <span>Select time slot</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SLOTS.map((s) => {
                    const taken = bookedSlots.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={taken}
                        onClick={() => setSelectedSlot(s)}
                        className={`px-3 py-1.5 rounded-lg font-[family-name:var(--font-mono)] text-xs border transition-colors ${
                          taken
                            ? 'bg-[#12110F] border-[#EFE9DE]/6 text-[#8A847A] line-through cursor-not-allowed'
                            : selectedSlot === s
                            ? 'bg-[#FF4D1C] border-[#FF4D1C] text-[#12110F] font-medium cursor-pointer'
                            : 'bg-[#12110F] border-[#EFE9DE]/12 text-[#EFE9DE] hover:border-[#EFE9DE]/30 cursor-pointer'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={bookName}
                  onChange={(e) => setBookName(e.target.value)}
                  placeholder="Your name"
                  className="h-9 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] outline-none"
                />
                <input
                  type="tel"
                  required
                  value={bookPhone}
                  onChange={(e) => setBookPhone(e.target.value)}
                  placeholder="WhatsApp mobile"
                  className="h-9 px-3 rounded-lg bg-[#12110F] border border-[#EFE9DE]/10 text-xs text-[#EFE9DE] outline-none"
                />
              </div>

              {bookingDone ? (
                <div className="p-3 rounded-xl bg-[#4CC38A]/10 border border-[#4CC38A]/30 flex items-center gap-2 text-xs text-[#4CC38A]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Slot reserved for {slotDate} at {selectedSlot} ({purpose}). See you at Ranibagh!
                  </span>
                </div>
              ) : (
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium cursor-pointer"
                >
                  Reserve Store Slot
                </button>
              )}
            </form>
          </div>
        </div>
      </section>
      )}
    </>
  );
};
