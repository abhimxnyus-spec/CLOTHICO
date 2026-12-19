import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '../data/products';

interface LegalPageProps {
  type: 'privacy' | 'terms' | 'returns';
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ type, onBack }) => {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '1. Information We Collect',
          body: 'When you place an order, submit a Feature Yourself photo, or create an account on CLOTHICO, we collect your name, phone number, delivery address, and optional email or Instagram handle solely to fulfill your order and send status updates.',
        },
        {
          heading: '2. How We Use Your Data',
          body: 'Your contact details are used strictly for order confirmation via WhatsApp/SMS, delivery coordination from our Ranibagh, Jammu studio, and verifying Feature Yourself submissions. We never sell or rent customer data to third parties.',
        },
        {
          heading: '3. Uploaded Custom Artwork & Photos',
          body: 'Artwork uploaded in the Custom Studio is used only to print your garment. Approved Feature Yourself photos remain live on the CLOTHICO homepage for 3–7 days as selected and can be removed anytime upon request.',
        },
      ],
    },
    terms: {
      title: 'Terms of Service',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '1. Custom-Printed Orders',
          body: 'All custom-printed 400–450 GSM hoodies and tees are made to order. Please verify spelling, sizing (S–XXL), and placement before confirming your order on WhatsApp or checkout.',
        },
        {
          heading: '2. Pricing & Promo Codes',
          body: 'All prices are listed in Indian Rupees (INR). Promo codes such as JAMMU10, FIRSTDROP, and FREESHIP are subject to minimum order thresholds and cannot be combined unless stated otherwise.',
        },
        {
          heading: '3. Store Jurisdiction',
          body: `CLOTHICO operates out of ${BRAND_INFO.location}. For support, contact +91 ${BRAND_INFO.phone} or DM ${BRAND_INFO.handle} on Instagram.`,
        },
      ],
    },
    returns: {
      title: 'Shipping, Returns & Exchange Policy',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '1. Dispatch & Delivery Timelines',
          body: 'Jammu local orders dispatch in 24–48 hours (1–2 days delivery or same-day Ranibagh store pickup). Pan-India orders arrive within 4–7 business days. Custom prints require an additional 2–3 days for curing.',
        },
        {
          heading: '2. Size Exchanges on Unprinted Blanks',
          body: 'Ready-to-ship unprinted blanks are eligible for a 7-day size exchange if unworn, unwashed, and with original tags intact.',
        },
        {
          heading: '3. Custom Prints & Damaged Items',
          body: 'Custom-printed garments (names, Dogra/Mahakal custom text, or uploaded images) cannot be returned unless damaged or misprinted on our end. Report unboxing issues within 48 hours with a parcel video.',
        },
      ],
    },
  }[type];

  return (
    <section className="py-16 sm:py-20 bg-[#161513] text-[#EFE9DE] min-h-[70vh]">
      <div className="max-w-3xl mx-auto px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-[#AAA398] hover:text-[#EFE9DE] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to store</span>
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1C1A18] border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#FF4D1C] mb-4">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{content.updated}</span>
        </div>

        <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium">
          {content.title}
        </h1>

        <div className="mt-8 space-y-6">
          {content.sections.map((sec) => (
            <div
              key={sec.heading}
              className="p-6 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 space-y-2"
            >
              <h2 className="font-[family-name:var(--font-display)] text-lg font-medium text-[#EFE9DE]">
                {sec.heading}
              </h2>
              <p className="text-sm text-[#AAA398] leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
