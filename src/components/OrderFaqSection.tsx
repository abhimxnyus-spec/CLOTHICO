import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { BRAND_INFO } from '../data/products';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'How long does delivery take in Jammu and across India?',
    answer:
      'Orders inside Jammu can be picked up at our Ranibagh, Airport Road store or delivered within 1–2 days. Pan-India shipping takes 4–7 business days. Custom-printed pieces take an additional 2–3 days for printing and curing before dispatch.',
  },
  {
    question: 'What is the return and exchange policy?',
    answer:
      'Unprinted ready blanks are eligible for a 7-day size exchange if unworn with original tags intact. Custom-printed hoodies and tees (including custom text, names, or uploaded photos) cannot be returned or exchanged unless damaged or misprinted on our end.',
  },
  {
    question: 'How do I send my custom image or photo for printing?',
    answer: `Preview your artwork in the Custom Studio above, then place your order to generate your Order ID. When the confirmation opens, tap Confirm on WhatsApp (+91 ${BRAND_INFO.phone}) or DM ${BRAND_INFO.handle} on Instagram and attach your high-resolution image file.`,
  },
  {
    question: 'Is Cash on Delivery (COD) available?',
    answer:
      'COD is available on unprinted blanks and standard drops. For custom-printed orders, we require UPI or advance payment confirmation before starting the print.',
  },
  {
    question: 'How should I wash 400–450 GSM German cotton hoodies?',
    answer:
      'Wash cold inside-out with mild detergent on a gentle cycle. Dry flat or in shade without wringing, and never iron directly over the printed graphic.',
  },
];

export const OrderFaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="py-20 sm:py-24 bg-[#161513] border-t border-[#EFE9DE]/8"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
            Policies &amp; help
          </p>
          <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
            Shipping, returns &amp; custom orders
          </h2>
          <p className="mt-3 text-sm text-[#AAA398] leading-relaxed max-w-md">
            Everything you need to know before placing a custom or ready-to-ship order with CLOTHICO.
          </p>
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="rounded-[12px] bg-[#1C1A18] border border-[#EFE9DE]/8 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#262421]/60 transition-colors duration-150"
                >
                  <span className="text-sm font-medium text-[#EFE9DE]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8A847A] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#EFE9DE]' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-[#AAA398] leading-relaxed border-t border-[#EFE9DE]/6 pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
