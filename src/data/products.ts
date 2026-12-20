import type { CSSProperties } from 'react';

export type GarmentType =
  | 'hoodie'
  | 'double-zipper'
  | 'acid-wash'
  | 'oversized-tee'
  | 'waffle-tee'
  | 'tote-bag';

export type PrintThemeId =
  | 'dogra'
  | 'mahakal'
  | 'vintage'
  | 'crest'
  | 'custom';

export interface ColorOption {
  id: string;
  name: string;
  hex: string;
  textContrast: 'light' | 'dark';
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: 'hoodies' | 'zippers' | 'acid-wash' | 'tees' | 'bags';
  garmentType: GarmentType;
  price: number;
  gsm: string;
  fabric: string;
  sizes: string[];
  colors: string[]; // ColorOption ids
  defaultTheme: PrintThemeId;
  badge?: string;
  image?: string;
  images?: string[];
  colorImages?: Record<string, string>; // Optional ColorOption id -> image URL
  description: string;
  hidden?: boolean;
  outOfStock?: boolean;
}

export function getProductImageForColor(
  product?: Pick<Product, 'image' | 'images' | 'colorImages'> | null,
  colorId?: string | null
): { url: string | undefined; isExactColorMatch: boolean } {
  if (!product) return { url: undefined, isExactColorMatch: false };
  if (colorId && product.colorImages?.[colorId]) {
    return { url: product.colorImages[colorId], isExactColorMatch: true };
  }
  const imgs = getProductImages(product);
  return { url: imgs[0] || product.image, isExactColorMatch: false };
}

export function getColorPreviewOverlay(
  color?: ColorOption | null,
  isDefaultColor?: boolean,
  isExactColorMatch?: boolean
): CSSProperties | null {
  if (!color || isDefaultColor || isExactColorMatch) return null;
  const hex = color.hex.toLowerCase();
  if (hex === '#111111' || hex === '#0a0a0a') {
    return {
      backgroundColor: '#000000',
      mixBlendMode: 'saturation',
      opacity: 0.72,
    };
  }
  if (color.textContrast === 'dark') {
    return {
      backgroundColor: color.hex,
      mixBlendMode: 'soft-light',
      opacity: 0.55,
    };
  }
  return {
    backgroundColor: color.hex,
    mixBlendMode: 'color',
    opacity: 0.52,
  };
}

export function getProductImages(product?: Pick<Product, 'image' | 'images'> | null): string[] {
  if (!product) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (url?: string) => {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    out.push(trimmed);
  };
  add(product.image);
  if (Array.isArray(product.images)) {
    for (const img of product.images) add(img);
  }
  return out;
}

export interface CartItem {
  cartId: string;
  productId: string;
  name: string;
  garmentType: GarmentType;
  price: number;
  size: string;
  color: ColorOption;
  quantity: number;
  isCustom?: boolean;
  customTheme?: PrintThemeId;
  customText?: string;
  placement?: 'Back Print' | 'Front Chest' | 'Front & Back';
  uploadedFileName?: string;
}

export const CLOTHICO_COLORS: ColorOption[] = [
  { id: 'obsidian', name: 'Obsidian Black', hex: '#111111', textContrast: 'light' },
  { id: 'cream', name: 'Off-White Cream', hex: '#F2EBD5', textContrast: 'dark' },
  { id: 'white', name: 'Crisp White', hex: '#F5F5F5', textContrast: 'dark' },
  { id: 'navy', name: 'Navy Blue', hex: '#041A36', textContrast: 'light' },
  { id: 'acid-slate', name: 'Acid Wash Slate', hex: '#4B5563', textContrast: 'light' },
  { id: 'red', name: 'Crimson Red', hex: '#991B1B', textContrast: 'light' },
  { id: 'dark-brown', name: 'Espresso Brown', hex: '#3E2723', textContrast: 'light' },
  { id: 'beige', name: 'Sand Beige', hex: '#D6C7B2', textContrast: 'dark' },
  { id: 'dark-grey', name: 'Charcoal Grey', hex: '#27272A', textContrast: 'light' },
  { id: 'melange', name: 'Light Melange', hex: '#A1A1AA', textContrast: 'dark' },
  { id: 'royal-blue', name: 'Royal Blue', hex: '#1D4ED8', textContrast: 'light' },
];

export const PRINT_THEMES: {
  id: PrintThemeId;
  label: string;
  tagline: string;
  defaultText: string;
  accent: string;
}[] = [
  {
    id: 'dogra',
    label: 'Jammu De Dogre',
    tagline: 'जम्मू • Khand Mithe Lok Dogre',
    defaultText: 'जम्मू • DOGRA PRIDE',
    accent: '#FF4D1C',
  },
  {
    id: 'mahakal',
    label: 'Mahakal • रुद्र',
    tagline: 'हर हर महाकाल • Trishul Edition',
    defaultText: 'हर हर महाकाल • रुद्र',
    accent: '#F59E0B',
  },
  {
    id: 'vintage',
    label: 'Keep Classic Alive',
    tagline: '90s Streetwear Typography',
    defaultText: 'KEEP CLASSIC ALIVE',
    accent: '#F2EBD5',
  },
  {
    id: 'crest',
    label: 'CLOTHICO Crest',
    tagline: 'Wear The Change • Minimalist',
    defaultText: 'WEAR THE CHANGE',
    accent: '#FF4D1C',
  },
  {
    id: 'custom',
    label: 'Your Own Art / Gift',
    tagline: 'Custom Text, Photo or Logo',
    defaultText: 'CUSTOM EDITION',
    accent: '#FF4D1C',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'jammu-heritage-mocha-450',
    name: 'Jammu Heritage Mocha 450 GSM Hoodie',
    subtitle: 'जम्मू Front Crest • Dogra Heritage Back',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1099,
    gsm: '450 GSM',
    fabric: '100% German Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['dark-brown', 'cream', 'obsidian', 'beige'],
    defaultTheme: 'dogra',
    badge: 'New IG Drop',
    image: '/images/hoodie-ig-dg9frab.jpg',
    description:
      'Espresso mocha 450 GSM heavyweight boxy hoodie featuring gold "जम्मू" front chest print and a full Dogra Heritage artwork collage on the back.',
  },
  {
    id: 'dogra-450-hoodie',
    name: 'Jammu De Dogre 450 GSM Hoodie',
    subtitle: 'German Cotton Heavyweight Drop',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 999,
    gsm: '450 GSM',
    fabric: '100% German Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['cream', 'obsidian', 'navy', 'red', 'dark-brown', 'beige'],
    defaultTheme: 'dogra',
    badge: 'Dogra Edition',
    image: '/images/hoodie-dogra.jpg',
    description:
      'Jammu De Dogre edition crafted on dense 450 GSM German cotton blanks. Boxy drop-shoulder silhouette with high-density back print.',
  },
  {
    id: 'double-zipper-450',
    name: 'Double Zipper Boxy Hoodie',
    subtitle: 'Two-Way Metallic Zip • Heavyweight',
    category: 'zippers',
    garmentType: 'double-zipper',
    price: 1200,
    gsm: '450 GSM',
    fabric: 'Heavyweight Loopback & Fleece',
    sizes: ['M', 'L', 'XL'],
    colors: ['obsidian', 'dark-grey', 'melange', 'navy', 'cream'],
    defaultTheme: 'crest',
    badge: 'Bestseller',
    image: '/images/hoodie-zipper.jpg',
    description:
      'Engineered with a smooth two-way metallic zipper, double-layered structured hood, and cropped boxy fit. Available blank or custom printed.',
  },
  {
    id: 'acid-wash-450',
    name: 'Boxy Fit Acid Wash Hoodie',
    subtitle: 'Mineral Washed • Customisable Blank',
    category: 'acid-wash',
    garmentType: 'acid-wash',
    price: 1149,
    gsm: '450 GSM',
    fabric: 'Enzyme Acid-Washed Heavy Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['acid-slate', 'obsidian', 'dark-brown', 'dark-grey'],
    defaultTheme: 'vintage',
    badge: 'Limited wash',
    image: '/images/hoodie-acidwash.jpg',
    description:
      'Vintage mineral acid-wash finish with zero-shrinkage pre-washed 450 GSM cotton. Wear it raw or slap your own custom back graphic on it.',
  },
  {
    id: 'german-cotton-400',
    name: 'German Cotton Custom Hoodie',
    subtitle: 'Mahakal / Vintage / Personalized Gift',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1000,
    gsm: '400 GSM',
    fabric: '400 GSM German Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['obsidian', 'cream', 'white', 'navy', 'dark-grey', 'red'],
    defaultTheme: 'mahakal',
    badge: 'Custom pick',
    image: '/images/hoodie-mahakal.jpg',
    description:
      'Built for crisp custom prints — from Mahakal Rudra editions to personalized birthday & family photo hoodies.',
  },
  {
    id: 'cotton-blend-900',
    name: 'Cotton Blend Essential Hoodie',
    subtitle: 'Everyday Streetwear Fleece',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 900,
    gsm: '340 GSM',
    fabric: 'Combed Cotton Poly-Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['white', 'cream', 'obsidian', 'navy', 'beige', 'red', 'melange'],
    defaultTheme: 'crest',
    image: '/images/hoodie-essential.jpg',
    description:
      'Clean everyday streetwear hoodie at an accessible price point. Soft brushed interior, kangaroo pocket, ready for custom prints.',
  },
  {
    id: 'waffle-tees-drop-700',
    name: 'Full-Sleeve Waffle Knit Tee',
    subtitle: '3 Graphic Editions · Push Your Limits & Love Rage',
    category: 'tees',
    garmentType: 'waffle-tee',
    price: 700,
    gsm: '280 GSM',
    fabric: 'Textured Waffle Weave Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['royal-blue', 'obsidian'],
    defaultTheme: 'crest',
    badge: '3 Designs',
    image: '/images/waffle-push-limits-blue.jpg',
    images: [
      '/images/waffle-push-limits-blue.jpg',
      '/images/waffle-love-rage-black.jpg',
      '/images/waffle-push-limits-black.jpg',
    ],
    colorImages: {
      'royal-blue': '/images/waffle-push-limits-blue.jpg',
      obsidian: '/images/waffle-love-rage-black.jpg',
    },
    description:
      'Heavyweight ribbed waffle-knit full-sleeve tees featuring 3 bold streetwear graphics: Push Your Limits (Royal Blue), Love Rage 3021 (Black), and Push Your Limits Horses & Stars (Black).',
  },
  {
    id: 'waffle-knit-tee',
    name: 'Heavyweight Waffle Knit Tee',
    subtitle: 'Textured Drop-Shoulder Fit',
    category: 'tees',
    garmentType: 'waffle-tee',
    price: 699,
    gsm: '280 GSM',
    fabric: 'Textured Waffle Weave Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['royal-blue', 'cream', 'obsidian', 'white', 'beige'],
    defaultTheme: 'crest',
    badge: 'Waffle knit',
    image: '/images/tee-waffle.jpg',
    description:
      'Breathable yet structured waffle-knit oversized tee. Stands out on its own or with subtle front chest embroidery/print.',
  },
  {
    id: 'oversized-custom-tee',
    name: 'Customised Oversized Street Tee',
    subtitle: '240 GSM French Terry • Any Print',
    category: 'tees',
    garmentType: 'oversized-tee',
    price: 599,
    gsm: '240 GSM',
    fabric: '100% Super Combed French Terry',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['obsidian', 'white', 'cream', 'navy', 'royal-blue', 'red'],
    defaultTheme: 'dogra',
    image: '/images/tee-oversized.jpg',
    description:
      'Relaxed drop-shoulder tee built for bold back prints — Jammu pride, pop-culture, college merch, or your own artwork.',
  },
  {
    id: 'couple-somebodys-problem-tee',
    name: "Somebody's Problem Couple Combo Tee",
    subtitle: 'Couple Edition · Price TBA on Restock',
    category: 'tees',
    garmentType: 'oversized-tee',
    price: 0,
    gsm: '240 GSM',
    fabric: '100% Super Combed Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['red', 'cream'],
    defaultTheme: 'crest',
    badge: 'Out of Stock',
    image: '/images/couple-somebodys-problem-red.jpg',
    images: [
      '/images/couple-somebodys-problem-red.jpg',
      '/images/couple-combo-somebody-pair.jpg',
    ],
    description:
      'Couple combo streetwear T-shirts featuring "Somebody\'s PROBLEM" (Crimson Red) and matching "SOMEBODY" (Off-White). Currently out of stock — final price will be updated after restock.',
    outOfStock: true,
  },
  {
    id: 'la-32-quarter-zip-cream',
    name: 'LA 32 Quarter-Zip Sweatshirt (Cream)',
    subtitle: 'Featured on Abhimanyu · Racing Piping Edition',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1099,
    gsm: '400 GSM',
    fabric: '100% Heavyweight Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['cream'],
    defaultTheme: 'crest',
    badge: 'Featured',
    image: '/images/featured-abhimanyu.jpg',
    description:
      'Cream heavyweight quarter-zip sweatshirt with black contrast piping, S Sports crest, and bold "CALIFORNIA / Los Angeles / 32" front graphic — as worn by Abhimanyu Sharma.',
  },
  {
    id: 'custom-female-tote',
    name: 'Customised Female Tote Bag',
    subtitle: '380 GSM Heavy Canvas • Custom Name / Art',
    category: 'bags',
    garmentType: 'tote-bag',
    price: 599,
    gsm: '380 GSM',
    fabric: '100% Heavyweight Cotton Canvas',
    sizes: ['One Size'],
    colors: ['cream', 'dark-brown', 'obsidian', 'beige'],
    defaultTheme: 'crest',
    badge: 'Custom Bag',
    image: '/images/bag-custom-tote.jpg',
    description:
      'Structured everyday female tote bag crafted from 380 GSM cotton canvas with reinforced shoulder straps and custom monogram, portrait, or streetwear print.',
  },
  {
    id: 'clothico-archive-01-hoodie',
    name: 'CLOTHICO 01 Archive Hoodie (Black)',
    subtitle: 'Streetwear Archive 01 · Front & Back Print',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1199,
    gsm: '450 GSM',
    fabric: '100% Heavyweight German Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['obsidian'],
    defaultTheme: 'crest',
    badge: 'Out of Stock',
    image: '/images/hoodie-archive-01-black-front.jpg',
    images: [
      '/images/hoodie-archive-01-black-front.jpg',
      '/images/hoodie-archive-01-black-back.jpg',
    ],
    description:
      'Heavyweight 450 GSM Obsidian Black drop-shoulder hoodie from the CLOTHICO 01 Streetwear Archive. Features chest wordmark & pocket mandala emblem on the front, and arched CLOTHICO 01 Streetwear Archive graphic on the back.',
    outOfStock: true,
  },
  {
    id: 'push-your-limits-blue-hoodie',
    name: 'Push Your Limits Hoodie (Royal Blue)',
    subtitle: 'Athletic Dept. / 01 · Front & Back Print',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1199,
    gsm: '450 GSM',
    fabric: '100% Heavyweight German Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['royal-blue'],
    defaultTheme: 'vintage',
    badge: 'Out of Stock',
    image: '/images/hoodie-push-limits-blue-front.jpg',
    images: [
      '/images/hoodie-push-limits-blue-front.jpg',
      '/images/hoodie-push-limits-blue-back.jpg',
    ],
    description:
      'Royal Blue 450 GSM heavyweight hoodie with arched collegiate "PUSH YOUR LIMITS" front print and twin-horses Athletic Dept. / 01 Rage & Limits back artwork.',
    outOfStock: true,
  },
  {
    id: 'edition-03-charcoal-hoodie',
    name: 'Edition 03 Lab Hoodie (Charcoal)',
    subtitle: 'The Streetwear Lab · Acid Wash Charcoal',
    category: 'hoodies',
    garmentType: 'hoodie',
    price: 1249,
    gsm: '450 GSM',
    fabric: '100% Heavyweight Acid-Wash Cotton Fleece',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['acid-slate', 'dark-grey'],
    defaultTheme: 'custom',
    badge: 'Out of Stock',
    image: '/images/hoodie-edition-03-charcoal-front.jpg',
    images: [
      '/images/hoodie-edition-03-charcoal-front.jpg',
      '/images/hoodie-edition-03-charcoal-back.jpg',
    ],
    description:
      'Washed charcoal 450 GSM boxy hoodie from Edition 03 — The Streetwear Lab. Minimal orange geometric emblem on the front paired with bold technical wireframe, barcode, and Edition 03 typography on the back.',
    outOfStock: true,
  },
];

export const BRAND_INFO = {
  name: 'CLOTHICO',
  handle: '@cl_othico',
  founder: '@t_anishkkaa',
  tagline: 'WEAR THE CHANGE',
  phone: '6005569744',
  whatsappNumber: '916005569744',
  location: 'Ranibagh, Airport Road (Near Amantran Hotel, Satwari), Jammu',
  instagramUrl: 'https://www.instagram.com/CL_OTHICO',
  storeMapUrl: 'https://maps.app.goo.gl/goWDiqQRABPR4MzPA',
};

export const PRODUCTS_STORAGE_KEY = 'clothico_products_v1';
export const PRODUCTS_DELETED_STORAGE_KEY = 'clothico_products_deleted_v1';

export function getDeletedProductIds(): Set<string> {
  try {
    const raw = localStorage.getItem(PRODUCTS_DELETED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markProductDeleted(id: string): void {
  try {
    const set = getDeletedProductIds();
    set.add(String(id));
    localStorage.setItem(PRODUCTS_DELETED_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredProducts(includeHidden = false): Product[] {
  const deletedIds = getDeletedProductIds();
  const serverSynced =
    typeof localStorage !== 'undefined' &&
    localStorage.getItem('clothico_products_synced_v1') === '1';
  let list: Product[] = serverSynced ? [] : PRODUCTS.filter((p) => !deletedIds.has(p.id));
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const deprecatedIds = new Set([
          'waffle-push-limits-blue',
          'waffle-love-rage-black',
          'waffle-push-limits-black',
        ]);
        const cleaned = parsed.filter(
          (p: Product) => !deprecatedIds.has(p.id) && !deletedIds.has(p.id)
        );
        if (serverSynced) {
          list = cleaned;
        } else {
          const existingIds = new Set(cleaned.map((p: Product) => p.id));
          const newSeeded = PRODUCTS.filter(
            (p) =>
              (p.id === 'jammu-heritage-mocha-450' ||
                p.id === 'custom-female-tote' ||
                p.id === 'waffle-tees-drop-700' ||
                p.id === 'couple-somebodys-problem-tee' ||
                p.id === 'la-32-quarter-zip-cream' ||
                p.id === 'clothico-archive-01-hoodie' ||
                p.id === 'push-your-limits-blue-hoodie' ||
                p.id === 'edition-03-charcoal-hoodie') &&
              !existingIds.has(p.id) &&
              !deletedIds.has(p.id)
          );
          list = newSeeded.length > 0 ? [...newSeeded, ...cleaned] : cleaned;
        }
      }
    }
  } catch {
    list = serverSynced ? [] : PRODUCTS.filter((p) => !deletedIds.has(p.id));
  }
  return includeHidden ? list : list.filter((p) => !p.hidden);
}

export function saveStoredProducts(products: Product[]): void {
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    window.dispatchEvent(new Event('clothico-products-updated'));
  } catch {
    // ignore storage quota errors
  }
}
