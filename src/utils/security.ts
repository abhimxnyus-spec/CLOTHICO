/**
 * Security utilities for CLOTHICO storefront & admin:
 * - Input sanitization & validation
 * - Safe URL / image source checks
 * - Raster image magic-byte verification (JPEG, PNG, WebP)
 * - WebCrypto SHA-256 hashing for local testing auth
 */

export function isStrictAdmin(
  user: { role?: string; email?: string } | null | undefined
): boolean {
  if (!user) return false;
  // Real admin identity is strictly verified server-side in _worker.js
  return user.role === 'admin' && typeof user.email === 'string' && user.email.trim().length > 0;
}

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;

export function sanitizeText(input: string, maxLength = 200): string {
  return input
    .replace(CONTROL_CHARS_RE, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
}

export function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

export async function validateRasterImageFile(
  file: File,
  maxSizeMB = 5
): Promise<{ valid: boolean; reason?: string; safeName: string }> {
  const safeExt = file.name.match(ALLOWED_IMAGE_EXT)?.[0]?.toLowerCase() ?? '.png';
  const safeName = `${crypto.randomUUID()}${safeExt}`;

  if (file.type && !ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())) {
    return {
      valid: false,
      reason: 'Only JPG, PNG, and WebP images are allowed.',
      safeName,
    };
  }
  if (!file.type && !ALLOWED_IMAGE_EXT.test(file.name)) {
    return {
      valid: false,
      reason: 'Only JPG, PNG, and WebP images are allowed.',
      safeName,
    };
  }

  if (file.size <= 0 || file.size > maxSizeMB * 1024 * 1024) {
    return {
      valid: false,
      reason: `Image must be under ${maxSizeMB}MB.`,
      safeName,
    };
  }

  // Verify magic bytes
  const buffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isJpeg && !isPng && !isWebp) {
    return {
      valid: false,
      reason: 'Invalid image file signature (magic bytes mismatch).',
      safeName,
    };
  }

  return { valid: true, safeName };
}

/**
 * Compresses and resizes a validated raster image file to a Data URL
 * optimizing for maximum visual quality within a compact byte budget (~135 KB binary).
 */
export async function compressRasterImageToDataUrl(
  file: File,
  maxDimension = 1200,
  maxDataUrlBytes = 180_000
): Promise<string> {
  const readRaw = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Failed to read image file.'));
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image.'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return await readRaw();

    const encodeAtDimension = (dim: number, mime: 'image/webp' | 'image/jpeg'): string | null => {
      const scale = Math.min(1, dim / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      // Binary search highest quality within budget
      let low = 0.62;
      let high = 0.92;
      let best: string | null = null;

      for (let i = 0; i < 6; i++) {
        const mid = (low + high) / 2;
        const candidate = canvas.toDataURL(mime, mid);
        if (!candidate.startsWith(`data:${mime};base64,`)) return null;
        if (candidate.length <= maxDataUrlBytes) {
          best = candidate;
          low = mid;
        } else {
          high = mid;
        }
      }
      return best;
    };

    for (const dim of [maxDimension, 900, 720]) {
      const webp = encodeAtDimension(dim, 'image/webp');
      if (webp) return webp;
      const jpeg = encodeAtDimension(dim, 'image/jpeg');
      if (jpeg) return jpeg;
    }

    const fallbackCanvas = document.createElement('canvas');
    const fallbackScale = Math.min(1, 720 / Math.max(w, h));
    fallbackCanvas.width = Math.max(1, Math.round(w * fallbackScale));
    fallbackCanvas.height = Math.max(1, Math.round(h * fallbackScale));
    const fCtx = fallbackCanvas.getContext('2d');
    if (fCtx) {
      fCtx.imageSmoothingEnabled = true;
      fCtx.imageSmoothingQuality = 'high';
      fCtx.drawImage(img, 0, 0, fallbackCanvas.width, fallbackCanvas.height);
      const webpFallback = fallbackCanvas.toDataURL('image/webp', 0.6);
      if (webpFallback.startsWith('data:image/webp;base64,')) return webpFallback;
      return fallbackCanvas.toDataURL('image/jpeg', 0.65);
    }

    return await readRaw();
  } catch {
    return await readRaw();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
