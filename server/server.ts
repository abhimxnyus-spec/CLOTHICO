import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import crypto from 'node:crypto';
import { Pool } from 'pg';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.warn('[SECURITY] JWT_SECRET should be set to a strong 32+ character secret.');
}

// 1. Database Pool (Parameterized queries only)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
});

// 2. Security Headers & Strict CORS
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'https://res.cloudinary.com', 'https:'],
        frameAncestors: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  })
);

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// 3. Rate Limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many orders from this IP. Please wait before trying again.' },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Admin rate limit exceeded.' },
});

// 4. Auth & RBAC Middleware
interface AuthPayload {
  sub: string;
  email: string;
  role: 'admin' | 'customer';
}

interface AuthedRequest extends Request {
  user?: AuthPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.clothico_token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!, {
      algorithms: ['HS256'],
    }) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  if (
    !req.user ||
    req.user.role !== 'admin' ||
    !adminEmail ||
    req.user.email.toLowerCase() !== adminEmail
  ) {
    return res.status(403).json({ error: 'Forbidden: Admin access only' });
  }
  next();
}

// 5. CSRF Double-Submit Verification
function verifyCsrf(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const cookieToken = req.cookies?.csrf_token;
  const headerToken = req.headers['x-csrf-token'];
  if (!cookieToken || typeof headerToken !== 'string' || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}

function issueSessionCookies(res: Response, payload: AuthPayload) {
  const token = jwt.sign(payload, process.env.JWT_SECRET!, {
    algorithm: 'HS256',
    expiresIn: '2h',
  });
  const isProd = process.env.NODE_ENV === 'production';

  res.cookie('clothico_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000,
  });

  res.cookie('csrf_token', crypto.randomUUID(), {
    httpOnly: false,
    secure: isProd,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000,
  });
}

// 6. Auth Routes (CSRF Bootstrap, Login, Signup, Logout)
app.get('/api/auth/csrf', (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  const existing = req.cookies?.csrf_token;
  const token =
    typeof existing === 'string' && existing.length > 0
      ? existing
      : crypto.randomUUID();

  res.cookie('csrf_token', token, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000,
  });

  return res.json({ ok: true });
});

const LoginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(8).max(128),
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const { rows } = await pool.query<{
    id: string;
    name: string;
    phone: string;
    email: string;
    password_hash: string;
    role: 'admin' | 'customer';
  }>(
    'SELECT id, name, phone, email, password_hash, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  );

  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await argon2.verify(user.password_hash, parsed.data.password);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const adminEmail = (process.env.ADMIN_EMAIL || 'abhimxnyus@yahoo.com').toLowerCase();
  const effectiveRole: 'admin' | 'customer' =
    user.role === 'admin' && user.email.toLowerCase() === adminEmail
      ? 'admin'
      : 'customer';

  issueSessionCookies(res, {
    sub: user.id,
    email: user.email.toLowerCase(),
    role: effectiveRole,
  });

  return res.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: effectiveRole,
    },
  });
});

const SignupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(20),
  email: z.string().email().max(120),
  password: z.string().min(8).max(128),
});

app.post('/api/auth/signup', authLimiter, async (req, res) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid signup fields' });

  const cleanEmail = parsed.data.email.trim().toLowerCase();
  if (cleanEmail === process.env.ADMIN_EMAIL?.toLowerCase()) {
    return res.status(403).json({ error: 'Reserved email address' });
  }

  const passwordHash = await argon2.hash(parsed.data.password, {
    type: argon2.argon2id,
  });

  const { rows } = await pool.query<{
    id: string;
    name: string;
    phone: string;
    email: string;
    role: 'customer';
  }>(
    `INSERT INTO users (name, phone, email, password_hash, role)
     VALUES ($1, $2, $3, $4, 'customer')
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, phone, email, role`,
    [parsed.data.name, parsed.data.phone, cleanEmail, passwordHash]
  );

  if (!rows[0]) {
    return res.status(409).json({ error: 'Account already exists' });
  }

  issueSessionCookies(res, {
    sub: rows[0].id,
    email: rows[0].email,
    role: 'customer',
  });

  return res.status(201).json({ ok: true, user: rows[0] });
});

app.post('/api/auth/logout', verifyCsrf, (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('clothico_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
  });
  res.clearCookie('csrf_token', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'strict',
  });
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  return res.json({ ok: true, user: req.user });
});

// 7. Public Catalog & Order Creation
app.get('/api/products', async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT id, title, subtitle, category, gsm, price_inr, stock, image_url FROM products WHERE hidden = FALSE ORDER BY id DESC'
  );
  return res.json({ products: rows });
});

const OrderItemSchema = z.object({
  productId: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(120),
  size: z.enum(['S', 'M', 'L', 'XL', 'XXL']),
  color: z.string().trim().min(1).max(40),
  quantity: z.number().int().min(1).max(20),
  price: z.number().int().min(199).max(50_000),
  isCustom: z.boolean().optional(),
  customText: z.string().trim().max(40).optional(),
  placement: z.enum(['Back Print', 'Front Chest', 'Front & Back']).optional(),
});

const OrderCreateSchema = z.object({
  orderCode: z.string().regex(/^CLT-\d{4,8}$/),
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().min(10).max(20),
  deliveryMode: z.enum(['delivery', 'pickup']),
  address: z.string().trim().min(3).max(300),
  paymentMethod: z.enum(['UPI', 'COD', 'Store Pay']),
  items: z.array(OrderItemSchema).min(1).max(30),
});

app.post('/api/orders', orderLimiter, verifyCsrf, async (req, res) => {
  const parsed = OrderCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid order payload' });

  const d = parsed.data;

  // Verify canonical prices from DB whenever numeric productId is supplied
  const productIds = d.items
    .map((i) => i.productId)
    .filter((id): id is number => typeof id === 'number');

  const dbPriceMap = new Map<number, number>();
  if (productIds.length > 0) {
    const { rows: prodRows } = await pool.query<{ id: number; price_inr: number }>(
      'SELECT id, price_inr FROM products WHERE id = ANY($1::int[]) AND hidden = FALSE',
      [productIds]
    );
    prodRows.forEach((r) => dbPriceMap.set(r.id, r.price_inr));
  }

  let computedSubtotal = 0;
  for (const item of d.items) {
    let unitPrice = item.price;
    if (typeof item.productId === 'number') {
      const dbPrice = dbPriceMap.get(item.productId);
      if (typeof dbPrice !== 'number') {
        return res.status(400).json({ error: 'Referenced product is unavailable' });
      }
      unitPrice = dbPrice + (item.placement === 'Front & Back' ? 150 : 0);
    }
    computedSubtotal += unitPrice * item.quantity;
  }

  const shipping = d.deliveryMode === 'pickup' || computedSubtotal >= 1999 ? 0 : 79;
  const serverTotalInr = computedSubtotal + shipping;

  const { rows } = await pool.query(
    `INSERT INTO orders (order_code, customer_name, customer_phone, delivery_mode, address, payment_method, items, total_inr)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
     RETURNING id, order_code, status, total_inr, created_at`,
    [
      d.orderCode,
      d.customerName,
      d.customerPhone,
      d.deliveryMode,
      d.address,
      d.paymentMethod,
      JSON.stringify(d.items),
      serverTotalInr,
    ]
  );

  return res.status(201).json({ order: rows[0] });
});

// 8. Admin Product Image Upload (Magic Bytes -> Cloudinary)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post(
  '/api/admin/upload',
  adminLimiter,
  requireAuth,
  requireAdmin,
  verifyCsrf,
  upload.single('image'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const detected = await fileTypeFromBuffer(req.file.buffer);
    if (!detected || !['image/jpeg', 'image/png', 'image/webp'].includes(detected.mime)) {
      return res.status(400).json({ error: 'Only JPG, PNG, and WebP images are allowed' });
    }

    const publicId = `clothico/${crypto.randomUUID()}`;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const timestamp = Math.floor(Date.now() / 1000);

    const signature = crypto
      .createHash('sha1')
      .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([new Uint8Array(req.file.buffer)], { type: detected.mime }),
      `upload.${detected.ext}`
    );
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('public_id', publicId);
    formData.append('signature', signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: formData }
    );

    if (!uploadRes.ok) {
      return res.status(502).json({ error: 'Image storage upload failed' });
    }

    const data = (await uploadRes.json()) as { secure_url: string };
    return res.json({ url: data.secure_url });
  }
);

// 9. Admin Products & Orders Routes
const ProductSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  priceInr: z.number().int().positive().max(1_000_000),
  stock: z.number().int().min(0).max(100_000),
  imageUrl: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://'), 'HTTPS URL required')
    .optional(),
});

app.post('/api/admin/products', adminLimiter, requireAuth, requireAdmin, verifyCsrf, async (req, res) => {
  const parsed = ProductSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid product data' });

  const { title, category, priceInr, stock, imageUrl } = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO products (title, category, price_inr, stock, image_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, category, price_inr, stock, image_url`,
    [title, category, priceInr, stock, imageUrl ?? null]
  );

  return res.status(201).json({ product: rows[0] });
});

app.delete('/api/admin/products/:id', adminLimiter, requireAuth, requireAdmin, verifyCsrf, async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }
  await pool.query('DELETE FROM products WHERE id = $1', [productId]);
  return res.json({ ok: true });
});

const OrderStatusSchema = z.object({
  status: z.enum(['Pending', 'Printing', 'Dispatched', 'Delivered']),
});

app.patch('/api/admin/orders/:id/status', adminLimiter, requireAuth, requireAdmin, verifyCsrf, async (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Invalid order ID' });
  }

  const parsed = OrderStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });

  const { rows } = await pool.query(
    'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status',
    [parsed.data.status, orderId]
  );

  if (!rows[0]) return res.status(404).json({ error: 'Order not found' });
  return res.json({ order: rows[0] });
});

// Global error handler — never leak stack traces to clients
app.use((_err: Error, _req: Request, res: Response, _next: NextFunction) => {
  return res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`clothico API running on port ${port}`);
});
