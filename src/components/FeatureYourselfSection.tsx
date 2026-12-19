import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Clock,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { FileUpload, type FileItem } from './FileUpload';
import { InstagramIcon } from './ClothicoLogo';
import { sanitizeText, validateRasterImageFile } from '../utils/security';

export const FEATURE_PROCESS_STEPS = [
  {
    step: '01',
    title: 'Order a drop',
    desc: 'Buy any CLOTHICO piece and keep your Order ID (CLT-xxxx).',
    icon: ShoppingBag,
  },
  {
    step: '02',
    title: 'Upload your fit',
    desc: 'Share a fit-check photo with your name & IG handle.',
    icon: Camera,
  },
  {
    step: '03',
    title: 'Quick verification',
    desc: 'Admin checks your Order ID & approves the submission.',
    icon: CheckCircle2,
  },
  {
    step: '04',
    title: 'Go live 3–7 days',
    desc: 'Get featured on the homepage spotlight & @cl_othico.',
    icon: Sparkles,
  },
];

function FeatureProcessStrip({ onStart }: { onStart?: () => void }) {
  return (
    <div className="mb-8 rounded-2xl bg-[#1C1A18] border border-[#EFE9DE]/8 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-[#FF4D1C]">
          How to get featured · 4 quick steps
        </p>
        {onStart && (
          <button
            type="button"
            onClick={onStart}
            className="text-[11px] font-medium text-[#EFE9DE] hover:text-[#FF4D1C] transition-colors cursor-pointer shrink-0"
          >
            Submit photo →
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FEATURE_PROCESS_STEPS.map(({ step, title, desc, icon: Icon }) => (
          <div
            key={step}
            className="rounded-xl bg-[#161513] border border-[#EFE9DE]/6 p-3.5 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FF4D1C]/12 border border-[#FF4D1C]/25 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-[#FF4D1C]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#8A847A]">
                Step {step}
              </p>
              <h3 className="text-xs font-semibold text-[#EFE9DE] mt-0.5">{title}</h3>
              <p className="text-[11px] text-[#AAA398] leading-snug mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;
const FEATURED_KEY = 'clothico_featured_v1';

export interface FeatureSubmission {
  id: string;
  orderId: string;
  name: string;
  handle: string;
  productId?: string;
  productName: string;
  caption?: string;
  photoDataUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  durationDays: 0 | 3 | 5 | 7;
  submittedAt: number;
  approvedAt?: number;
  expiresAt?: number;
}

const DEFAULT_SUBMISSIONS: FeatureSubmission[] = [
  {
    id: 'seed-influencer-bag',
    orderId: 'CLT-4889',
    name: 'Aanya Verma',
    handle: '@cl_othico',
    productName: '450 GSM Hoodie + Custom Tote Bag',
    caption: 'Oversized cream hoodie paired with the Customised Female Tote Bag.',
    photoDataUrl: '/images/featured-influencer-bag.jpg',
    status: 'approved',
    durationDays: 0,
    submittedAt: Date.now() - 3600000,
    approvedAt: Date.now() - 3600000,
  },
  {
    id: 'seed-abhimanyu',
    orderId: 'CLT-4821',
    name: 'Abhimanyu Sharma',
    handle: '@repsbeforememes',
    productId: 'la-32-quarter-zip-cream',
    productName: 'LA 32 Quarter-Zip Sweatshirt (Cream)',
    caption: 'Cream heavyweight fit check — Built in Jammu.',
    photoDataUrl: '/images/featured-abhimanyu.jpg',
    status: 'approved',
    durationDays: 7,
    submittedAt: Date.now() - 86400000,
    approvedAt: Date.now() - 86400000,
    expiresAt: Date.now() + 6 * 86400000,
  },
  {
    id: 'seed-jkjatt',
    orderId: 'CLT-4834',
    name: 'J&K Jat Youth Club',
    handle: '@jk_jatt_youth_club',
    productName: 'Custom Club Fleece Hoodie',
    caption: 'Featured collab reel with @cl_othico in Jammu.',
    photoDataUrl: '/images/ig-feat-jkjatt.jpg',
    status: 'approved',
    durationDays: 7,
    submittedAt: Date.now() - 2 * 86400000,
    approvedAt: Date.now() - 2 * 86400000,
    expiresAt: Date.now() + 5 * 86400000,
  },
  {
    id: 'seed-arush',
    orderId: 'CLT-4819',
    name: 'Arush Sharma',
    handle: '@arushexplorer_',
    productName: 'Customised Streetwear Print',
    caption: 'Satwari Jammu custom print studio visit.',
    photoDataUrl: '/images/ig-feat-arush.jpg',
    status: 'approved',
    durationDays: 7,
    submittedAt: Date.now() - 3 * 86400000,
    approvedAt: Date.now() - 3 * 86400000,
    expiresAt: Date.now() + 4 * 86400000,
  },
  {
    id: 'seed-dogre',
    orderId: 'CLT-4850',
    name: 'Dogre Heritage Drop',
    handle: '@cl_othico',
    productName: 'Jammu De Dogre 450 GSM',
    caption: 'DOGRE ❤️ · Spotted on @cl_othico reels.',
    photoDataUrl: '/images/ig-feat-dogre.jpg',
    status: 'approved',
    durationDays: 7,
    submittedAt: Date.now() - 86400000,
    approvedAt: Date.now() - 86400000,
    expiresAt: Date.now() + 6 * 86400000,
  },
  {
    id: 'seed-mahakal',
    orderId: 'CLT-4862',
    name: 'Mahakal Rudra Edition',
    handle: '@cl_othico',
    productName: '400 GSM German Cotton Hoodie',
    caption: 'महाकाल custom print edition from Ranibagh, Jammu.',
    photoDataUrl: '/images/ig-feat-mahakal.jpg',
    status: 'approved',
    durationDays: 7,
    submittedAt: Date.now() - 86400000,
    approvedAt: Date.now() - 86400000,
    expiresAt: Date.now() + 6 * 86400000,
  },
];

const FEATURED_DELETED_KEY = 'clothico_featured_deleted_v1';

function getDeletedFeaturedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(FEATURED_DELETED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function saveFeaturedSubmissions(next: FeatureSubmission[], deletedId?: string): void {
  try {
    localStorage.setItem(FEATURED_KEY, JSON.stringify(next));
    if (deletedId) {
      const deleted = getDeletedFeaturedIds();
      deleted.add(deletedId);
      localStorage.setItem(FEATURED_DELETED_KEY, JSON.stringify(Array.from(deleted)));
    }
    window.dispatchEvent(new Event('clothico-featured-updated'));
  } catch {
    // ignore storage errors
  }
}

function normalizeSubmissions(list: FeatureSubmission[]): FeatureSubmission[] {
  const deletedIds = getDeletedFeaturedIds();
  const serverSynced = localStorage.getItem('clothico_featured_synced_v1') === '1';
  const withoutOldSeed = list
    .filter((item) => item && item.id !== 'seed-1' && !deletedIds.has(item.id))
    .map((item) =>
      item.id === 'seed-abhimanyu' ? { ...item, handle: '@repsbeforememes' } : item
    );
  // Once we have received the authoritative list from Cloudflare D1, NEVER re-add deleted defaults!
  if (serverSynced) {
    return withoutOldSeed;
  }
  const existingIds = new Set(withoutOldSeed.map((i) => i.id));
  const missingDefaults = DEFAULT_SUBMISSIONS.filter(
    (d) => !existingIds.has(d.id) && !deletedIds.has(d.id)
  );
  return [...withoutOldSeed, ...missingDefaults];
}

export function getAllFeaturedSubmissions(): FeatureSubmission[] {
  try {
    const raw = localStorage.getItem(FEATURED_KEY);
    const parsed: FeatureSubmission[] = raw ? JSON.parse(raw) : DEFAULT_SUBMISSIONS;
    return Array.isArray(parsed) ? normalizeSubmissions(parsed) : DEFAULT_SUBMISSIONS;
  } catch {
    return DEFAULT_SUBMISSIONS;
  }
}

export function getLiveFeaturedSubmissions(): FeatureSubmission[] {
  const now = Date.now();
  return getAllFeaturedSubmissions().filter(
    (item) =>
      item &&
      item.status === 'approved' &&
      (!item.expiresAt || item.expiresAt > now) &&
      Boolean(item.photoDataUrl)
  );
}

interface FeatureYourselfSectionProps {
  compact?: boolean;
  onNavigateFeature?: () => void;
  onBuyProduct?: (productId: string) => void;
}

function resolveFeaturedProductId(item: FeatureSubmission): string | null {
  if (item.productId) return item.productId;
  if (item.id === 'seed-abhimanyu') return 'la-32-quarter-zip-cream';
  if (item.id === 'seed-influencer-bag') return 'custom-female-tote';
  if (item.id === 'seed-dogre') return 'jammu-dogre-450';
  if (item.id === 'seed-mahakal') return 'german-custom-400';
  const match = PRODUCTS.find(
    (p) => p.name.toLowerCase() === item.productName.toLowerCase()
  );
  return match ? match.id : null;
}

export const FeatureYourselfSection: React.FC<FeatureYourselfSectionProps> = ({
  compact = false,
  onNavigateFeature,
  onBuyProduct,
}) => {
  const [tab, setTab] = useState<'spotlight' | 'submit'>('spotlight');
  const [submissions, setSubmissions] = useState<FeatureSubmission[]>(() => {
    try {
      const raw = localStorage.getItem(FEATURED_KEY);
      const parsed = raw ? JSON.parse(raw) : DEFAULT_SUBMISSIONS;
      return Array.isArray(parsed) ? normalizeSubmissions(parsed) : DEFAULT_SUBMISSIONS;
    } catch {
      return DEFAULT_SUBMISSIONS;
    }
  });

  // Form state
  const [orderId, setOrderId] = useState('');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [productName, setProductName] = useState(PRODUCTS[0].name);
  const [caption, setCaption] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(FEATURED_KEY, JSON.stringify(submissions));
    } catch {
      // ignore storage quota errors
    }
  }, [submissions]);

  const now = Date.now();
  const liveFeatured = submissions.filter(
    (s) => s.status === 'approved' && (!s.expiresAt || s.expiresAt > now)
  );

  const getDaysRemaining = (expiresAt?: number) => {
    if (!expiresAt) return 0;
    const diff = Math.ceil((expiresAt - Date.now()) / 86400000);
    return Math.max(1, diff);
  };

  const handleFilesAdded = async (incoming: File[]) => {
    const file = incoming[0];
    if (!file) return;
    const id = `fit-${Date.now()}`;
    const check = await validateRasterImageFile(file, 5);
    if (!check.valid) {
      setUploadedFiles([
        { id, file, progress: 0, status: 'error', errorMessage: check.reason },
      ]);
      return;
    }

    const renamedFile = new File([file], check.safeName, { type: file.type });
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setUploadedFiles([{ id, file: renamedFile, progress: 100, status: 'success' }]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitFit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);

    const cleanOrderId = sanitizeText(orderId, 20).toUpperCase();
    const cleanName = sanitizeText(name, 60);
    const cleanHandle = sanitizeText(handle, 40);
    const cleanCaption = sanitizeText(caption, 120);

    if (!cleanOrderId || !cleanName || !photoDataUrl) {
      setFormMsg({
        type: 'err',
        text: 'Enter your CLOTHICO Order ID, your name, and upload your photo.',
      });
      return;
    }

    const newItem: FeatureSubmission = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      orderId: cleanOrderId,
      name: cleanName,
      handle: cleanHandle || '@clothico_fam',
      productName,
      caption: cleanCaption || undefined,
      photoDataUrl,
      status: 'pending',
      durationDays: 5,
      submittedAt: Date.now(),
    };

    setSubmissions((prev) => [newItem, ...prev]);
    void fetch('/api/features', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submission: newItem }),
    }).catch(() => {});
    setOrderId('');
    setName('');
    setHandle('');
    setCaption('');
    setPhotoDataUrl(null);
    setUploadedFiles([]);
    setFormMsg({
      type: 'ok',
      text: `Request sent! Once Admin verifies Order ${newItem.orderId}, your photo will be featured live for 3–7 days.`,
    });
  };

  if (compact) {
    return (
      <section className="py-20 sm:py-24 bg-[#161513] border-t border-[#EFE9DE]/8">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C] mb-2">
                Feature yourself · 3–7 days live
              </p>
              <h2 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
                Customer spotlight
              </h2>
            </div>

            {onNavigateFeature && (
              <button
                type="button"
                onClick={onNavigateFeature}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium transition-colors self-start sm:self-auto cursor-pointer"
              >
                <Camera className="w-4 h-4" strokeWidth={1.5} />
                <span>Feature yourself with Order ID</span>
              </button>
            )}
          </div>

          <FeatureProcessStrip onStart={onNavigateFeature} />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveFeatured.slice(0, 3).map((item) => (
              <article
                key={item.id}
                className="rounded-[14px] bg-[#1C1A18] border border-[#EFE9DE]/8 overflow-hidden"
              >
                <div className="relative h-64 bg-[#12110F]">
                  <img
                    src={item.photoDataUrl}
                    alt={`${item.name} wearing ${item.productName}`}
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#12110F]/85 border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A]">
                    {getDaysRemaining(item.expiresAt)}d left
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#EFE9DE]">
                      {item.name}
                    </span>
                    <a
                      href={`https://www.instagram.com/${item.handle.replace(/^@/, '')}/`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Instagram ${item.handle}`}
                      title={item.handle}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#12110F] border border-[#EFE9DE]/12 text-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#12110F] transition-colors"
                    >
                      <InstagramIcon className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#AAA398] mt-1">
                    {item.productName}
                  </div>
                  {item.caption && (
                    <p className="text-xs text-[#8A847A] mt-2 line-clamp-2">
                      &ldquo;{item.caption}&rdquo;
                    </p>
                  )}
                  {onBuyProduct && resolveFeaturedProductId(item) && (
                    <button
                      type="button"
                      onClick={() => onBuyProduct(resolveFeaturedProductId(item)!)}
                      className="mt-3 w-full h-9 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Buy Now</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="feature"
      className="py-20 sm:py-24 bg-[#161513] min-h-screen"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Header & Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C] mb-2">
              Verified buyers · 3–7 days on website
            </p>
            <h1 className="font-[family-name:var(--font-display)] font-medium text-3xl sm:text-4xl text-[#EFE9DE] tracking-[-0.02em]">
              Feature yourself
            </h1>
            <p className="mt-2 text-sm text-[#AAA398]">
              Bought a CLOTHICO hoodie or tee? Enter your Order ID and upload your fit-check photo. Once Admin verifies your order, your photo goes live for 3–7 days.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 bg-[#12110F] p-1 rounded-[10px] border border-[#EFE9DE]/8 self-start">
            <button
              type="button"
              onClick={() => setTab('spotlight')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'spotlight'
                  ? 'bg-[#EFE9DE] text-[#12110F]'
                  : 'text-[#AAA398] hover:text-[#EFE9DE]'
              }`}
            >
              Live Spotlight ({liveFeatured.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('submit')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'submit'
                  ? 'bg-[#FF4D1C] text-[#12110F]'
                  : 'text-[#AAA398] hover:text-[#EFE9DE]'
              }`}
            >
              Submit Your Photo
            </button>
          </div>
        </div>

        {/* TAB 1: LIVE SPOTLIGHT */}
        <FeatureProcessStrip onStart={tab === 'spotlight' ? () => setTab('submit') : undefined} />

        {tab === 'spotlight' && (
          <div className="space-y-8">
            {liveFeatured.length === 0 ? (
              <div className="rounded-[16px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-12 text-center">
                <p className="font-[family-name:var(--font-display)] text-lg text-[#EFE9DE]">
                  No active featured photos right now
                </p>
                <p className="text-xs text-[#8A847A] mt-1">
                  Be the first verified buyer to submit your hoodie photo.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('submit')}
                  className="mt-4 h-10 px-5 rounded-lg bg-[#FF4D1C] text-[#12110F] text-xs font-medium cursor-pointer"
                >
                  Submit your photo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {liveFeatured.map((item) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="rounded-[16px] bg-[#1C1A18] border border-[#EFE9DE]/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div className="relative h-72 bg-[#12110F]">
                      <img
                        src={item.photoDataUrl}
                        alt={`${item.name} fit check`}
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#12110F]/85 border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#EFE9DE]">
                          <CheckCircle2 className="w-3 h-3 text-[#4CC38A]" strokeWidth={1.5} />
                          Verified Buyer
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#12110F]/85 border border-[#EFE9DE]/10 font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A]">
                          <Clock className="w-3 h-3" strokeWidth={1.5} />
                          {getDaysRemaining(item.expiresAt)}d left
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-[family-name:var(--font-display)] text-base font-medium text-[#EFE9DE]">
                          {item.name}
                        </h3>
                        <a
                          href={`https://www.instagram.com/${item.handle.replace(/^@/, '')}/`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Instagram ${item.handle}`}
                          title={item.handle}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#12110F] border border-[#EFE9DE]/12 text-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#12110F] transition-colors"
                        >
                          <InstagramIcon className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <div className="font-[family-name:var(--font-mono)] text-xs text-[#8A847A]">
                        {item.productName} · {item.orderId}
                      </div>
                      {item.caption && (
                        <p className="text-xs text-[#AAA398] leading-relaxed pt-1">
                          &ldquo;{item.caption}&rdquo;
                        </p>
                      )}
                      {onBuyProduct && resolveFeaturedProductId(item) && (
                        <button
                          type="button"
                          onClick={() => onBuyProduct(resolveFeaturedProductId(item)!)}
                          className="mt-3 w-full h-9 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Buy Now</span>
                        </button>
                      )}
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SUBMIT YOUR PHOTO */}
        {tab === 'submit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSubmitFit}
              className="lg:col-span-7 rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    CLOTHICO Order ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. CLT-4821"
                    className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none font-[family-name:var(--font-mono)] text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    Instagram Handle (optional)
                  </label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@yourusername"
                    className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                    Hoodie / Tee Purchased
                  </label>
                  <select
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE]"
                  >
                    {PRODUCTS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#AAA398] mb-1.5">
                  Short Caption (optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="How's the fit and GSM quality?"
                  className="w-full h-10 px-3 rounded-lg bg-[#161513] border border-[#EFE9DE]/12 focus:border-[#FF4D1C] outline-none text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                />
              </div>

              <FileUpload
                files={uploadedFiles}
                onFilesAdded={handleFilesAdded}
                onFileRemove={() => {
                  setUploadedFiles([]);
                  setPhotoDataUrl(null);
                }}
                maxFiles={1}
                maxSizeMB={5}
                accept="image/*"
                title="Upload your fit-check photo *"
                subtitle="Wearing your CLOTHICO hoodie or tee"
              />

              {formMsg && (
                <div
                  className={`p-3.5 rounded-lg text-xs border ${
                    formMsg.type === 'ok'
                      ? 'bg-[#4CC38A]/10 border-[#4CC38A]/30 text-[#4CC38A]'
                      : 'bg-[#E5484D]/10 border-[#E5484D]/30 text-[#E5484D]'
                  }`}
                >
                  {formMsg.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] font-medium text-sm transition-colors cursor-pointer"
              >
                Send for Admin Approval
              </button>
            </form>

            {/* Right: How it works */}
            <div className="lg:col-span-5 rounded-[18px] bg-[#1C1A18] border border-[#EFE9DE]/8 p-6 sm:p-8 space-y-5">
              <div className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-xs text-[#FF4D1C]">
                <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                <span>How Feature Yourself works</span>
              </div>
              <ol className="space-y-4 text-xs sm:text-sm text-[#AAA398]">
                <li className="flex gap-3">
                  <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">01</span>
                  <span>Place an order on CLOTHICO to get your Order ID (e.g. <code className="text-[#EFE9DE]">CLT-XXXX</code>).</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">02</span>
                  <span>Submit your Order ID, Instagram handle, and fit-check photo here.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-[family-name:var(--font-mono)] text-[#EFE9DE]">03</span>
                  <span>Admin verifies your Order ID and approves your post for <strong>3 to 7 days</strong> live on the website.</span>
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
