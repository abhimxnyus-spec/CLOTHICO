import React from 'react';
import { motion } from 'framer-motion';
import { Star, MapPin, CheckCircle2 } from 'lucide-react';
import { BRAND_INFO } from '../data/products';
import { InstagramIcon } from './ClothicoLogo';

const EASE = [0.22, 1, 0.36, 1] as const;

interface ReviewItem {
  id: string;
  customer: string;
  city: string;
  item: string;
  quote: string;
  rating: number;
}

const REVIEWS: ReviewItem[] = [
  {
    id: 'r1',
    customer: 'Raghav S.',
    city: 'Gandhi Nagar, Jammu',
    item: 'Jammu De Dogre 450 GSM Hoodie',
    quote:
      'The 450 GSM German cotton feels super thick and boxy. Back print came out crisp even after multiple washes.',
    rating: 5,
  },
  {
    id: 'r2',
    customer: 'Simran K.',
    city: 'Trikuta Nagar, Jammu',
    item: 'Customised Dad Gift Hoodie',
    quote:
      'Ordered a custom photo & year print for my dad. Sent the photo on WhatsApp and picked it up from Ranibagh in 3 days.',
    rating: 5,
  },
  {
    id: 'r3',
    customer: 'Aditya M.',
    city: 'Chandigarh',
    item: 'Double Zipper Boxy Hoodie',
    quote:
      'Two-way metallic zipper and double-layered hood sit really clean. Best heavyweight streetwear under ₹1,200.',
    rating: 5,
  },
  {
    id: 'r4',
    customer: 'Karan V.',
    city: 'Satwari, Jammu',
    item: 'Boxy Fit Acid Wash Hoodie',
    quote:
      'Mineral acid wash shade looks better in person. Zero shrinkage and the drop-shoulder fit is spot on.',
    rating: 5,
  },
];

export const ReviewsSection: React.FC = () => {
  return (
    <section
      id="reviews"
      className="py-20 sm:py-24 bg-[#12110F] border-t border-[#EFE9DE]/8"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A] mb-2">
              Community &amp; fit checks
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Worn across Jammu &amp; India
            </h2>
          </div>

          <a
            href={BRAND_INFO.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] transition-colors self-start sm:self-auto"
          >
            <InstagramIcon className="w-3.5 h-3.5 text-[#FF4D1C]" />
            <span>See Reviews highlight on {BRAND_INFO.handle}</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {REVIEWS.map((review, i) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: i * 0.05, ease: EASE }}
              className="p-5 rounded-[14px] bg-[#1C1A18] border border-[#EFE9DE]/8 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-0.5 text-[#FF4D1C]">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5 fill-current"
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[10px] text-[#4CC38A]">
                    <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                    Verified
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#EFE9DE]/90 leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-[#EFE9DE]/8">
                <div className="text-xs font-medium text-[#EFE9DE]">
                  {review.customer}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#8A847A] mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                  <span>{review.city}</span>
                </div>
                <div className="font-[family-name:var(--font-mono)] text-[10px] text-[#AAA398] mt-1.5 truncate">
                  {review.item}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
