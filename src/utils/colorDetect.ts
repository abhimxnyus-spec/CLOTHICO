import { CLOTHICO_COLORS, type ColorOption } from '../data/products';

export interface DetectedColorResult {
  color: ColorOption;
  sampledHex: string;
  distance: number;
  confidence: number; // 0..1
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToLab([r, g, b]: [number, number, number]): [number, number, number] {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const rl = toLinear(r);
  const gl = toLinear(g);
  const bl = toLinear(b);
  const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
  const y = 0.2126729 * rl + 0.7151522 * gl + 0.072175 * bl;
  const z = (0.0193339 * rl + 0.119192 * gl + 0.9503041 * bl) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/**
 * Perceptual CIELAB Delta-E distance with a stronger chroma (a/b) weight so
 * warm fabrics like Sand Beige / Mocha never get misclassified as neutral grey.
 */
function colorDistance(
  c1: [number, number, number],
  c2: [number, number, number]
): number {
  const [l1, a1, b1] = rgbToLab(c1);
  const [l2, a2, b2] = rgbToLab(c2);
  const dL = l1 - l2;
  const da = (a1 - a2) * 1.45;
  const db = (b1 - b2) * 1.45;
  return Math.sqrt(dL * dL + da * da + db * db);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for color detection'));
    img.src = src;
  });
}

/**
 * Detects the dominant garment fabric color from an image URL or data URL
 * using offscreen canvas sampling (center crop + corner-background filtering
 * + median-of-dominant-bucket to resist graphic prints/logos).
 */
export async function detectDominantGarmentColor(
  imageSrc: string,
  candidates: ColorOption[] = CLOTHICO_COLORS
): Promise<DetectedColorResult | null> {
  if (!imageSrc || typeof document === 'undefined' || candidates.length === 0) {
    return null;
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(imageSrc);
  } catch {
    return null;
  }

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    return null;
  }

  const pixelAt = (x: number, y: number): [number, number, number, number] => {
    const i = (y * size + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };

  // Sample the 4 corners to detect the studio background color.
  const corners: [number, number, number][] = [];
  for (const [cx, cy] of [
    [2, 2],
    [size - 3, 2],
    [2, size - 3],
    [size - 3, size - 3],
  ]) {
    const [r, g, b, a] = pixelAt(cx, cy);
    if (a >= 180) corners.push([r, g, b]);
  }
  const hasBg = corners.length >= 2;
  const bgColor: [number, number, number] = hasBg
    ? [
        median(corners.map((c) => c[0])),
        median(corners.map((c) => c[1])),
        median(corners.map((c) => c[2])),
      ]
    : [255, 255, 255];

  // Sample the central garment zone (22%..78% X, 22%..78% Y) to avoid backdrop.
  const xStart = Math.floor(size * 0.22);
  const xEnd = Math.floor(size * 0.78);
  const yStart = Math.floor(size * 0.22);
  const yEnd = Math.floor(size * 0.78);

  const fgPixels: [number, number, number][] = [];
  const allCenterPixels: [number, number, number][] = [];

  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      const [r, g, b, a] = pixelAt(x, y);
      if (a < 180) continue;
      const rgb: [number, number, number] = [r, g, b];
      allCenterPixels.push(rgb);
      if (!hasBg || colorDistance(rgb, bgColor) > 12) {
        fgPixels.push(rgb);
      }
    }
  }

  // Fallback to all center pixels if the garment itself blends closely with the background
  // (e.g. a crisp white / cream hoodie on a light studio backdrop).
  const pool = fgPixels.length >= 40 ? fgPixels : allCenterPixels;
  if (pool.length === 0) return null;

  // Quantize into coarse RGB buckets so a large solid fabric dominates over small prints.
  const buckets = new Map<string, [number, number, number][]>();
  for (const rgb of pool) {
    const key = `${Math.round(rgb[0] / 24)},${Math.round(rgb[1] / 24)},${Math.round(
      rgb[2] / 24
    )}`;
    const list = buckets.get(key);
    if (list) list.push(rgb);
    else buckets.set(key, [rgb]);
  }

  let bestBucket: [number, number, number][] = pool;
  for (const list of buckets.values()) {
    if (list.length > bestBucket.length || bestBucket === pool) {
      bestBucket = list;
    }
  }

  const sampledRgb: [number, number, number] = [
    median(bestBucket.map((c) => c[0])),
    median(bestBucket.map((c) => c[1])),
    median(bestBucket.map((c) => c[2])),
  ];

  // Match to the closest CLOTHICO_COLORS option.
  let bestColor = candidates[0];
  let bestDist = Infinity;
  for (const option of candidates) {
    const d = colorDistance(sampledRgb, hexToRgb(option.hex));
    if (d < bestDist) {
      bestDist = d;
      bestColor = option;
    }
  }

  // CIELAB Delta-E practical range: 0 = identical, ~60+ = completely different color.
  const confidence = Math.max(0.15, Math.min(1, 1 - bestDist / 65));

  return {
    color: bestColor,
    sampledHex: rgbToHex(sampledRgb[0], sampledRgb[1], sampledRgb[2]),
    distance: Math.round(bestDist),
    confidence: Math.round(confidence * 100) / 100,
  };
}
