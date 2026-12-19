const ADMIN_EMAIL = 'abhimxnyus@yahoo.com';
const loginAttempts = new Map();

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}

async function getHmacKey(env) {
  const secret = env.JWT_SECRET || env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET configuration');
  }
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function signSessionToken(payload, env) {
  const data = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey(env);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifyUserSession(request, env) {
  const token = getCookie(request, 'clothico_token');
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  try {
    const key = await getHmacKey(env);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sig),
      new TextEncoder().encode(data)
    );
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(data)));
    if (!payload || !payload.email || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

async function verifyAdminSession(request, env) {
  const payload = await verifyUserSession(request, env);
  if (
    !payload ||
    payload.role !== 'admin' ||
    String(payload.email || '').toLowerCase() !== ADMIN_EMAIL
  ) {
    return null;
  }
  return payload;
}

function verifyCsrf(request) {
  const cookieToken = getCookie(request, 'csrf_token');
  const headerToken = request.headers.get('x-csrf-token') || '';
  return Boolean(cookieToken && headerToken && cookieToken === headerToken);
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(byteLen = 20) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLen));
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(secret) {
  const clean = String(secret || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function generateTotpAtStep(secret, step) {
  const keyBytes = decodeBase32(secret);
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const msg = new ArrayBuffer(8);
  const view = new DataView(msg);
  const high = Math.floor(step / 0x100000000);
  const low = step >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1_000_000;
  return String(code).padStart(6, '0');
}

async function verifyTotpCode(secret, code) {
  const clean = String(code || '').replace(/\D/g, '');
  if (clean.length !== 6) return false;
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (const delta of [-1, 0, 1]) {
    const expected = await generateTotpAtStep(secret, currentStep + delta);
    if (expected === clean) return true;
  }
  return false;
}

async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

async function sendWhatsAppNotification(env, toPhone, message) {
  const phone = normalizeIndianPhone(toPhone);
  const waLink = `https://wa.me/${phone || '916005569744'}?text=${encodeURIComponent(message)}`;
  if (!env.WHATSAPP_PHONE_NUMBER_ID || !env.WHATSAPP_ACCESS_TOKEN || !phone) {
    return { sent: false, reason: 'not_configured', waLink };
  }
  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phone,
          type: 'text',
          text: { preview_url: false, body: message },
        }),
      }
    );
    return { sent: res.ok, status: res.status, waLink };
  } catch {
    return { sent: false, reason: 'network_error', waLink };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    const json = (data, status = 200, extraHeaders = {}) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json', ...extraHeaders },
      });

    try {
      if (pathname === '/api/health') {
        return json({ ok: true, service: 'clothico-store-pages', db: Boolean(env.DB) });
      }

      if (pathname === '/api/payments/config' && request.method === 'GET') {
        const enabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
        return json({
          razorpayEnabled: enabled,
          keyId: enabled ? env.RAZORPAY_KEY_ID : null,
          mode: enabled ? 'razorpay' : 'upi-fallback',
        });
      }

      if (pathname === '/api/payments/razorpay/create-order' && request.method === 'POST') {
        if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
          return json({ error: 'Razorpay API keys not configured on server.' }, 503);
        }
        const body = await request.json();
        const amountInr = Math.max(1, Math.round(Number(body.amountInr || 0)));
        const receipt = String(body.receipt || `CLT-${Date.now()}`).slice(0, 40);
        const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
        const rpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountInr * 100,
            currency: 'INR',
            receipt,
          }),
        });
        const rpData = await rpRes.json();
        if (!rpRes.ok) {
          return json({ error: rpData?.error?.description || 'Razorpay order creation failed.' }, 502);
        }
        return json({
          id: rpData.id,
          amount: rpData.amount,
          currency: rpData.currency,
          keyId: env.RAZORPAY_KEY_ID,
        });
      }

      if (pathname === '/api/payments/razorpay/verify' && request.method === 'POST') {
        if (!env.RAZORPAY_KEY_SECRET) {
          return json({ error: 'Razorpay secret not configured.' }, 503);
        }
        const body = await request.json();
        const rpOrderId = String(body.razorpay_order_id || '');
        const rpPaymentId = String(body.razorpay_payment_id || '');
        const rpSignature = String(body.razorpay_signature || '');
        const orderCode = String(body.orderCode || '');
        if (!rpOrderId || !rpPaymentId || !rpSignature) {
          return json({ error: 'Missing payment verification fields.' }, 400);
        }
        const expected = await hmacSha256Hex(
          env.RAZORPAY_KEY_SECRET,
          `${rpOrderId}|${rpPaymentId}`
        );
        if (expected !== rpSignature) {
          return json({ error: 'Payment signature mismatch.' }, 400);
        }
        if (orderCode) {
          await env.DB.prepare(
            'UPDATE orders SET payment_method = ?1 WHERE UPPER(order_code) = ?2'
          )
            .bind(`Razorpay (${rpPaymentId})`, orderCode.toUpperCase())
            .run();
        }
        return json({ ok: true, verified: true, paymentId: rpPaymentId });
      }

      if (pathname === '/api/admin/integrations' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        return json({
          razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
          whatsappConfigured: Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN),
          r2Configured: Boolean(env.MEDIA),
        });
      }

      if (pathname === '/api/restock-alerts' && request.method === 'POST') {
        const body = await request.json();
        const id = String(body.id || `rst-${Date.now()}`).slice(0, 60);
        const productId = String(body.productId || '').slice(0, 80);
        const productName = String(body.productName || '').slice(0, 120);
        const size = String(body.size || 'L').slice(0, 16);
        const contact = String(body.contact || '').slice(0, 120);
        if (!productId || !contact) {
          return json({ error: 'Product and contact are required.' }, 400);
        }
        await env.DB.prepare(
          'INSERT OR REPLACE INTO restock_alerts (id, product_id, product_name, size, contact, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
        )
          .bind(id, productId, productName, size, contact, Number(body.createdAt || Date.now()))
          .run();
        return json({ ok: true, id }, 201);
      }

      if (pathname === '/api/admin/restock-alerts' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        const { results } = await env.DB.prepare(
          'SELECT id, product_id as productId, product_name as productName, size, contact, created_at as createdAt FROM restock_alerts ORDER BY created_at DESC LIMIT 100'
        ).all();
        return json({ alerts: results || [] });
      }

      if (pathname.startsWith('/api/admin/restock-alerts/') && request.method === 'DELETE') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const id = pathname.replace('/api/admin/restock-alerts/', '');
        await env.DB.prepare('DELETE FROM restock_alerts WHERE id = ?1').bind(id).run();
        return json({ ok: true });
      }

      if (pathname === '/api/admin/restock/broadcast' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const body = await request.json();
        const productId = body.productId ? String(body.productId) : null;
        const { results } = productId
          ? await env.DB.prepare(
              'SELECT id, product_id as productId, product_name as productName, size, contact FROM restock_alerts WHERE product_id = ?1'
            )
              .bind(productId)
              .all()
          : await env.DB.prepare(
              'SELECT id, product_id as productId, product_name as productName, size, contact FROM restock_alerts'
            ).all();

        const alerts = results || [];
        let sentCount = 0;
        const waLinks = [];
        for (const al of alerts) {
          const msg = `Good news from CLOTHICO! ${al.productName} (Size ${al.size}) is back in stock now. Order before it sells out: https://clothico-store.pages.dev/drops`;
          const res = await sendWhatsAppNotification(env, al.contact, msg);
          if (res.sent) sentCount++;
          waLinks.push({ id: al.id, contact: al.contact, waLink: res.waLink });
        }
        return json({ ok: true, total: alerts.length, sentCount, waLinks });
      }

      if (pathname === '/api/admin/whatsapp/notify' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const body = await request.json();
        const phone = String(body.phone || '');
        const message = String(body.message || '').slice(0, 1000);
        if (!phone || !message) {
          return json({ error: 'Phone and message are required.' }, 400);
        }
        const result = await sendWhatsAppNotification(env, phone, message);
        return json(result);
      }

      if (pathname === '/api/auth/csrf' && request.method === 'GET') {
        const csrf = crypto.randomUUID();
        return json(
          { ok: true },
          200,
          { 'Set-Cookie': `csrf_token=${csrf}; Path=/; SameSite=Strict; Secure; Max-Age=7200` }
        );
      }

      if (pathname === '/api/auth/me' && request.method === 'GET') {
        const session = await verifyUserSession(request, env);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const role =
          session.role === 'admin' && String(session.email || '').toLowerCase() === ADMIN_EMAIL
            ? 'admin'
            : 'customer';
        return json({
          ok: true,
          user: {
            id: session.sub || session.id || null,
            name: session.name || '',
            email: session.email,
            phone: session.phone || '',
            role,
          },
        });
      }

      if (pathname === '/api/auth/logout' && request.method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: [
            ['Content-Type', 'application/json'],
            ['Set-Cookie', 'clothico_token=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0'],
            ['Set-Cookie', 'csrf_token=; Path=/; SameSite=Strict; Secure; Max-Age=0'],
          ],
        });
      }

      if (pathname === '/api/auth/login' && request.method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const now = Date.now();
        const entry = loginAttempts.get(ip);
        if (entry && entry.resetAt > now && entry.count >= 12) {
          return json({ error: 'Too many login attempts. Try again in 15 minutes.' }, 429);
        }

        const body = await request.json();
        const identifier = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!identifier || !password) {
          return json({ error: 'Email and password are required.' }, 400);
        }

        const user = await env.DB.prepare(
          'SELECT id, name, email, phone, salt, password_hash, role, totp_secret, totp_enabled FROM users WHERE LOWER(email) = ?1 OR phone = ?1 LIMIT 1'
        )
          .bind(identifier)
          .first();

        const candidateHash = user ? await sha256Hex(`${user.salt}:${password}`) : '';
        if (!user || candidateHash !== user.password_hash) {
          const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
          loginAttempts.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
          return json({ error: 'Invalid credentials.' }, 401);
        }

        if (user.totp_enabled === 1 && user.totp_secret) {
          const totpCode = String(body.totpCode || '').trim();
          if (!totpCode) {
            return json({
              ok: false,
              requires2fa: true,
              message: 'Enter your 6-digit authenticator code.',
            });
          }
          const valid2fa = await verifyTotpCode(user.totp_secret, totpCode);
          if (!valid2fa) {
            const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
            loginAttempts.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
            return json({ error: 'Invalid 2FA authenticator code.' }, 401);
          }
        }
        loginAttempts.delete(ip);

        const effectiveRole =
          user.role === 'admin' && user.email.toLowerCase() === ADMIN_EMAIL
            ? 'admin'
            : 'customer';

        const sessionToken = await signSessionToken(
          {
            sub: user.id,
            email: user.email.toLowerCase(),
            phone: user.phone || '',
            role: effectiveRole,
            exp: now + 2 * 60 * 60 * 1000,
          },
          env
        );
        const csrf = crypto.randomUUID();
        const headers = new Headers({ 'Content-Type': 'application/json' });
        headers.append(
          'Set-Cookie',
          `clothico_token=${sessionToken}; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=7200`
        );
        headers.append(
          'Set-Cookie',
          `csrf_token=${csrf}; Path=/; SameSite=Strict; Secure; Max-Age=7200`
        );

        return new Response(
          JSON.stringify({
            ok: true,
            role: effectiveRole,
            user: {
              id: `usr-${user.id}`,
              name: user.name,
              phone: user.phone,
              email: user.email,
              role: effectiveRole,
            },
          }),
          { status: 200, headers }
        );
      }

      if (pathname === '/api/auth/forgot-password' && request.method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const now = Date.now();
        const entry = loginAttempts.get(ip);
        if (entry && entry.resetAt > now && entry.count >= 12) {
          return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
        }

        const body = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        const phoneDigits = String(body.phone || '').replace(/\D/g, '').slice(-10);
        const newPassword = String(body.newPassword || '');
        if (!email || phoneDigits.length < 10 || newPassword.length < 8 || newPassword.length > 128) {
          return json({ error: 'Enter your registered email, 10-digit phone, and an 8+ char password.' }, 400);
        }

        const user = await env.DB.prepare(
          'SELECT id, phone, totp_secret, totp_enabled FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(email)
          .first();

        const storedDigits = String(user?.phone || '').replace(/\D/g, '').slice(-10);
        if (!user || !storedDigits || storedDigits !== phoneDigits) {
          const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
          loginAttempts.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
          return json({ error: 'Email and registered phone number do not match.' }, 401);
        }

        if (user.totp_enabled === 1 && user.totp_secret) {
          const totpCode = String(body.totpCode || '').trim();
          if (!totpCode) {
            return json({
              ok: false,
              requires2fa: true,
              message: 'Enter your 6-digit authenticator code to reset password.',
            });
          }
          const valid2fa = await verifyTotpCode(user.totp_secret, totpCode);
          if (!valid2fa) {
            const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
            loginAttempts.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
            return json({ error: 'Invalid 2FA authenticator code.' }, 401);
          }
        }
        loginAttempts.delete(ip);

        const newSalt = crypto.randomUUID();
        const newHash = await sha256Hex(`${newSalt}:${newPassword}`);
        await env.DB.prepare('UPDATE users SET salt = ?1, password_hash = ?2 WHERE id = ?3')
          .bind(newSalt, newHash, user.id)
          .run();

        return json({ ok: true, message: 'Password updated! You can now log in.' });
      }

      if (pathname === '/api/auth/signup' && request.method === 'POST') {
        const body = await request.json();
        const name = String(body.name || '').trim().slice(0, 80);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
        const phone = String(body.phone || '').trim().slice(0, 20);
        const password = String(body.password || '');

        if (!name || !email || !phone || password.length < 8) {
          return json({ error: 'Enter a valid name, email, phone, and 8+ char password.' }, 400);
        }
        if (email === ADMIN_EMAIL) {
          return json({ error: 'This email is reserved. Please log in.' }, 409);
        }

        const existing = await env.DB.prepare(
          'SELECT id FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(email)
          .first();
        if (existing) {
          return json({ error: 'An account with this email already exists. Log in instead.' }, 409);
        }

        const salt = crypto.randomUUID();
        const passwordHash = await sha256Hex(`${salt}:${password}`);
        const res = await env.DB.prepare(
          `INSERT INTO users (name, email, phone, salt, password_hash, role, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, 'customer', ?6)`
        )
          .bind(name, email, phone, salt, passwordHash, Date.now())
          .run();

        const sessionToken = await signSessionToken(
          {
            sub: res.meta?.last_row_id,
            email,
            phone,
            role: 'customer',
            exp: Date.now() + 2 * 60 * 60 * 1000,
          },
          env
        );
        const csrf = crypto.randomUUID();
        const headers = new Headers({ 'Content-Type': 'application/json' });
        headers.append(
          'Set-Cookie',
          `clothico_token=${sessionToken}; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=7200`
        );
        headers.append(
          'Set-Cookie',
          `csrf_token=${csrf}; Path=/; SameSite=Strict; Secure; Max-Age=7200`
        );

        return new Response(
          JSON.stringify({
            ok: true,
            user: {
              id: `usr-${res.meta?.last_row_id}`,
              name,
              phone,
              email,
              role: 'customer',
            },
          }),
          { status: 201, headers }
        );
      }

      if (pathname === '/api/products' && request.method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT data_json FROM products_catalog ORDER BY sort_order ASC'
        ).all();
        const products = (results || []).map((r) => JSON.parse(r.data_json));
        return json(
          { products },
          200,
          { 'Cache-Control': 'no-store' }
        );
      }

      if (pathname === '/api/products/sync' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const body = await request.json();
        const list = Array.isArray(body.products) ? body.products : [];
        const now = Date.now();
        const statements = [
          env.DB.prepare('DELETE FROM products_catalog'),
          ...list.map((p, i) =>
            env.DB.prepare(
              'INSERT INTO products_catalog (id, data_json, sort_order, updated_at) VALUES (?1, ?2, ?3, ?4)'
            ).bind(String(p.id), JSON.stringify(p), i, now)
          ),
        ];
        await env.DB.batch(statements);
        return json({ ok: true, count: list.length });
      }

      if (pathname.startsWith('/api/admin/products/') && request.method === 'DELETE') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const prodId = decodeURIComponent(pathname.replace('/api/admin/products/', '').trim());
        if (!prodId) return json({ error: 'Missing product id' }, 400);
        // Clean up any D1-hosted /api/media/:id images belonging to this product
        try {
          const row = await env.DB.prepare(
            'SELECT data_json FROM products_catalog WHERE id = ?1 LIMIT 1'
          )
            .bind(prodId)
            .first();
          if (row?.data_json) {
            const p = JSON.parse(row.data_json);
            const urls = [p.image, ...(Array.isArray(p.images) ? p.images : [])].filter(
              (u) => typeof u === 'string' && u.startsWith('/api/media/')
            );
            for (const u of urls) {
              const mediaId = u.replace('/api/media/', '').trim();
              if (mediaId) {
                await env.DB.prepare('DELETE FROM media_blobs WHERE id = ?1').bind(mediaId).run();
                if (env.MEDIA) {
                  await env.MEDIA.delete(mediaId).catch(() => {});
                }
              }
            }
          }
        } catch {
          // Proceed with product deletion even if media cleanup fails
        }
        await env.DB.prepare('DELETE FROM products_catalog WHERE id = ?1').bind(prodId).run();
        return json({ ok: true, id: prodId });
      }

      if (pathname.startsWith('/api/admin/media/') && request.method === 'DELETE') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const mediaId = decodeURIComponent(pathname.replace('/api/admin/media/', '').trim());
        if (!mediaId) return json({ error: 'Missing media id' }, 400);
        await env.DB.prepare('DELETE FROM media_blobs WHERE id = ?1').bind(mediaId).run();
        if (env.MEDIA) {
          await env.MEDIA.delete(mediaId).catch(() => {});
        }
        return json({ ok: true, id: mediaId });
      }

      if (pathname.startsWith('/api/admin/features/') && request.method === 'DELETE') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const featId = decodeURIComponent(pathname.replace('/api/admin/features/', '').trim());
        if (!featId) return json({ error: 'Missing feature id' }, 400);
        try {
          const row = await env.DB.prepare(
            'SELECT data_json FROM featured_posts WHERE id = ?1 LIMIT 1'
          )
            .bind(featId)
            .first();
          if (row?.data_json) {
            const f = JSON.parse(row.data_json);
            if (typeof f.photoDataUrl === 'string' && f.photoDataUrl.startsWith('/api/media/')) {
              const mediaId = f.photoDataUrl.replace('/api/media/', '').trim();
              if (mediaId) {
                await env.DB.prepare('DELETE FROM media_blobs WHERE id = ?1').bind(mediaId).run();
                if (env.MEDIA) {
                  await env.MEDIA.delete(mediaId).catch(() => {});
                }
              }
            }
          }
        } catch {
          // Proceed with deletion
        }
        await env.DB.prepare('DELETE FROM featured_posts WHERE id = ?1').bind(featId).run();
        return json({ ok: true, id: featId });
      }

      if (pathname === '/api/admin/security-status' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        const row = await env.DB.prepare(
          'SELECT email, totp_enabled FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(ADMIN_EMAIL)
          .first();
        return json({
          email: row?.email || ADMIN_EMAIL,
          twoFactorEnabled: row?.totp_enabled === 1,
        });
      }

      if (pathname === '/api/admin/change-password' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const body = await request.json();
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
          return json({ error: 'New password must be 8–128 characters.' }, 400);
        }

        const user = await env.DB.prepare(
          'SELECT id, salt, password_hash FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(ADMIN_EMAIL)
          .first();
        if (!user) return json({ error: 'Admin account not found.' }, 404);

        const currentHash = await sha256Hex(`${user.salt}:${currentPassword}`);
        if (currentHash !== user.password_hash) {
          return json({ error: 'Current password is incorrect.' }, 401);
        }

        const newSalt = crypto.randomUUID();
        const newHash = await sha256Hex(`${newSalt}:${newPassword}`);
        await env.DB.prepare('UPDATE users SET salt = ?1, password_hash = ?2 WHERE id = ?3')
          .bind(newSalt, newHash, user.id)
          .run();

        return json({ ok: true });
      }

      if (pathname === '/api/admin/2fa/setup' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const secret = generateBase32Secret(20);
        await env.DB.prepare(
          'UPDATE users SET totp_secret = ?1, totp_enabled = 0 WHERE LOWER(email) = ?2'
        )
          .bind(secret, ADMIN_EMAIL)
          .run();

        const label = encodeURIComponent(`CLOTHICO:${ADMIN_EMAIL}`);
        const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=CLOTHICO`;
        return json({ ok: true, secret, otpauthUrl });
      }

      if (pathname === '/api/admin/2fa/enable' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const body = await request.json();
        const code = String(body.code || '').trim();
        const user = await env.DB.prepare(
          'SELECT id, totp_secret FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(ADMIN_EMAIL)
          .first();
        if (!user?.totp_secret) {
          return json({ error: 'Start 2FA setup first.' }, 400);
        }

        const valid = await verifyTotpCode(user.totp_secret, code);
        if (!valid) {
          return json({ error: 'Invalid 6-digit code. Check your authenticator app.' }, 400);
        }

        await env.DB.prepare('UPDATE users SET totp_enabled = 1 WHERE id = ?1')
          .bind(user.id)
          .run();
        return json({ ok: true, twoFactorEnabled: true });
      }

      if (pathname === '/api/admin/2fa/disable' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const body = await request.json();
        const password = String(body.password || '');
        const user = await env.DB.prepare(
          'SELECT id, salt, password_hash FROM users WHERE LOWER(email) = ?1 LIMIT 1'
        )
          .bind(ADMIN_EMAIL)
          .first();
        if (!user) return json({ error: 'Admin account not found.' }, 404);

        const check = await sha256Hex(`${user.salt}:${password}`);
        if (check !== user.password_hash) {
          return json({ error: 'Incorrect password.' }, 401);
        }

        await env.DB.prepare(
          'UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?1'
        )
          .bind(user.id)
          .run();
        return json({ ok: true, twoFactorEnabled: false });
      }

      if (pathname === '/api/features' && request.method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT data_json FROM featured_posts ORDER BY sort_order ASC'
        ).all();
        const submissions = (results || []).map((r) => JSON.parse(r.data_json));
        return json(
          { submissions },
          200,
          { 'Cache-Control': 'no-store' }
        );
      }

      if (pathname === '/api/features' && request.method === 'POST') {
        const body = await request.json();
        const item = body.submission;
        if (!item || !item.id || !item.name) {
          return json({ error: 'Invalid submission' }, 400);
        }
        const safeItem = { ...item, status: 'pending', createdAt: item.createdAt || Date.now() };
        await env.DB.prepare(
          'INSERT OR REPLACE INTO featured_posts (id, data_json, sort_order, updated_at) VALUES (?1, ?2, ?3, ?4)'
        )
          .bind(String(safeItem.id), JSON.stringify(safeItem), -Date.now(), Date.now())
          .run();
        return json({ ok: true }, 201);
      }

      if (pathname === '/api/admin/features/sync' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const body = await request.json();
        const list = Array.isArray(body.submissions) ? body.submissions : [];
        const now = Date.now();
        const stmts = [
          env.DB.prepare('DELETE FROM featured_posts'),
          ...list.map((s, i) =>
            env.DB.prepare(
              'INSERT INTO featured_posts (id, data_json, sort_order, updated_at) VALUES (?1, ?2, ?3, ?4)'
            ).bind(String(s.id), JSON.stringify(s), i, now)
          ),
        ];
        await env.DB.batch(stmts);
        return json({ ok: true, count: list.length });
      }

      if (pathname === '/api/promos' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT data_json FROM promo_codes').all();
        const promos = (results || []).map((r) => JSON.parse(r.data_json));
        return json({ promos });
      }

      if (pathname === '/api/admin/promos/sync' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const body = await request.json();
        const list = Array.isArray(body.promos) ? body.promos : [];
        const now = Date.now();
        const stmts = [
          env.DB.prepare('DELETE FROM promo_codes'),
          ...list.map((c) =>
            env.DB.prepare(
              'INSERT INTO promo_codes (code, data_json, updated_at) VALUES (?1, ?2, ?3)'
            ).bind(String(c.code), JSON.stringify(c), now)
          ),
        ];
        await env.DB.batch(stmts);
        return json({ ok: true, count: list.length });
      }

      if (pathname === '/api/customer/profile') {
        const session = await verifyUserSession(request, env);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const email = String(session.email).toLowerCase();
        if (request.method === 'GET') {
          const row = await env.DB.prepare(
            'SELECT addresses_json, fit_json, tickets_json, wishlist_json, returns_json FROM customer_profiles WHERE email = ?1 LIMIT 1'
          )
            .bind(email)
            .first();
          return json({
            addresses: row?.addresses_json ? JSON.parse(row.addresses_json) : null,
            fit: row?.fit_json ? JSON.parse(row.fit_json) : null,
            tickets: row?.tickets_json ? JSON.parse(row.tickets_json) : null,
            wishlist: row?.wishlist_json ? JSON.parse(row.wishlist_json) : null,
            returns: row?.returns_json ? JSON.parse(row.returns_json) : null,
          });
        }
        if (request.method === 'POST') {
          if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
          const body = await request.json();
          const existing = await env.DB.prepare(
            'SELECT addresses_json, fit_json, tickets_json, wishlist_json, returns_json FROM customer_profiles WHERE email = ?1 LIMIT 1'
          )
            .bind(email)
            .first();
          const addrJson = body.addresses !== undefined ? JSON.stringify(body.addresses) : existing?.addresses_json || null;
          const fitJson = body.fit !== undefined ? JSON.stringify(body.fit) : existing?.fit_json || null;
          const tktJson = body.tickets !== undefined ? JSON.stringify(body.tickets) : existing?.tickets_json || null;
          const wishJson = body.wishlist !== undefined ? JSON.stringify(body.wishlist) : existing?.wishlist_json || null;
          const retJson = body.returns !== undefined ? JSON.stringify(body.returns) : existing?.returns_json || null;
          await env.DB.prepare(
            'INSERT OR REPLACE INTO customer_profiles (email, addresses_json, fit_json, tickets_json, wishlist_json, returns_json, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
          )
            .bind(email, addrJson, fitJson, tktJson, wishJson, retJson, Date.now())
            .run();
          return json({ ok: true });
        }
      }

      if (pathname === '/api/my-orders' && request.method === 'GET') {
        const session = await verifyUserSession(request, env);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const email = String(session.email || '').toLowerCase();
        const phone = String(session.phone || '');
        const { results } = await env.DB.prepare(
          'SELECT id, order_code, customer_name, customer_phone, customer_email, delivery_mode, address, payment_method, coupon_code, discount, items_json, total_inr, status, created_at FROM orders WHERE LOWER(customer_email) = ?1 OR (customer_phone != "" AND customer_phone = ?2) ORDER BY created_at DESC LIMIT 50'
        )
          .bind(email, phone)
          .all();
        const orders = (results || []).map((row) => ({
          dbId: row.id,
          orderId: row.order_code,
          customerName: row.customer_name,
          customerPhone: row.customer_phone,
          customerEmail: row.customer_email,
          deliveryMode: row.delivery_mode,
          address: row.address,
          paymentMethod: row.payment_method,
          couponCode: row.coupon_code,
          discount: row.discount,
          items: JSON.parse(row.items_json || '[]'),
          total: row.total_inr,
          status: row.status,
          createdAt: row.created_at,
        }));
        return json({ orders });
      }

      if (pathname === '/api/admin/orders' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        const { results } = await env.DB.prepare(
          'SELECT id, order_code, customer_name, customer_phone, customer_email, delivery_mode, address, payment_method, coupon_code, discount, items_json, total_inr, status, created_at FROM orders ORDER BY created_at DESC LIMIT 200'
        ).all();
        const orders = (results || []).map((row) => ({
          dbId: row.id,
          orderId: row.order_code,
          customerName: row.customer_name,
          customerPhone: row.customer_phone,
          customerEmail: row.customer_email,
          deliveryMode: row.delivery_mode,
          address: row.address,
          paymentMethod: row.payment_method,
          couponCode: row.coupon_code,
          discount: row.discount,
          items: JSON.parse(row.items_json || '[]'),
          total: row.total_inr,
          status: row.status,
          createdAt: row.created_at,
        }));
        return json({ orders });
      }

      if (pathname === '/api/admin/audit') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT id, action, detail, actor, created_at as at FROM admin_audit_logs ORDER BY created_at DESC LIMIT 60'
          ).all();
          return json({ auditLog: results || [] });
        }
        if (request.method === 'POST') {
          if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
          const body = await request.json();
          await env.DB.prepare(
            'INSERT OR REPLACE INTO admin_audit_logs (id, action, detail, actor, created_at) VALUES (?1, ?2, ?3, ?4, ?5)'
          )
            .bind(
              String(body.id || `aud-${Date.now()}`),
              String(body.action || '').slice(0, 80),
              String(body.detail || '').slice(0, 200),
              String(admin.email),
              Number(body.at || Date.now())
            )
            .run();
          return json({ ok: true }, 201);
        }
      }

      if (pathname === '/api/admin/upload' && request.method === 'POST') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const body = await request.json();
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) return json({ error: 'Invalid image data.' }, 400);
        const mime = match[1];
        const base64 = match[2];
        const ext = mime === 'image/webp' ? 'webp' : mime === 'image/png' ? 'png' : 'jpg';
        const id = `${crypto.randomUUID()}.${ext}`;

        if (env.MEDIA) {
          const binStr = atob(base64);
          const bytes = new Uint8Array(binStr.length);
          for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
          await env.MEDIA.put(id, bytes, { httpMetadata: { contentType: mime } });
        } else {
          await env.DB.prepare(
            'INSERT INTO media_blobs (id, mime, data_base64, created_at) VALUES (?1, ?2, ?3, ?4)'
          )
            .bind(id, mime, base64, Date.now())
            .run();
        }
        return json({ ok: true, url: `/api/media/${id}` }, 201);
      }

      if (pathname.startsWith('/api/media/') && request.method === 'GET') {
        const key = pathname.replace('/api/media/', '').replace(/[^a-zA-Z0-9._-]/g, '');
        if (!key) return json({ error: 'Not found' }, 404);
        if (env.MEDIA) {
          const obj = await env.MEDIA.get(key);
          if (obj) {
            return new Response(obj.body, {
              headers: {
                'Content-Type': obj.httpMetadata?.contentType || 'image/webp',
                'Cache-Control': 'public, max-age=31536000, immutable',
              },
            });
          }
        }
        const row = await env.DB.prepare(
          'SELECT mime, data_base64 FROM media_blobs WHERE id = ?1 LIMIT 1'
        )
          .bind(key)
          .first();
        if (!row) return json({ error: 'Not found' }, 404);
        const binStr = atob(row.data_base64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        return new Response(bytes, {
          headers: {
            'Content-Type': row.mime,
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      if (pathname === '/api/admin/inquiries' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);

        const [bulkRes, bookRes] = await Promise.all([
          env.DB.prepare(
            'SELECT id, group_name, contact_name, phone, garment, quantity, estimated_total, notes, created_at FROM bulk_inquiries ORDER BY created_at DESC LIMIT 100'
          ).all(),
          env.DB.prepare(
            'SELECT id, customer_name, phone, date_str, slot, purpose, created_at FROM store_bookings ORDER BY created_at DESC LIMIT 100'
          ).all(),
        ]);

        return json({
          bulkInquiries: bulkRes.results || [],
          bookings: bookRes.results || [],
        });
      }

      if (pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/status') && request.method === 'PATCH') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);

        const idPart = pathname.split('/')[4];
        const orderId = Number(idPart);
        if (!Number.isInteger(orderId) || orderId <= 0) {
          return json({ error: 'Invalid order ID' }, 400);
        }
        const body = await request.json();
        const status = String(body.status || '').trim();
        if (!['Pending', 'Printing', 'Dispatched', 'Delivered', 'Cancelled'].includes(status)) {
          return json({ error: 'Invalid status' }, 400);
        }
        await env.DB.prepare('UPDATE orders SET status = ?1 WHERE id = ?2')
          .bind(status, orderId)
          .run();
        const orderRow = await env.DB.prepare(
          'SELECT order_code, customer_name, customer_phone FROM orders WHERE id = ?1 LIMIT 1'
        )
          .bind(orderId)
          .first();
        let whatsapp = null;
        if (orderRow?.customer_phone) {
          const msg = `Hi ${orderRow.customer_name || 'there'}, your CLOTHICO order ${orderRow.order_code} status is now: ${status}. Track anytime at https://clothico-store.pages.dev/track-order`;
          whatsapp = await sendWhatsAppNotification(env, orderRow.customer_phone, msg);
        }
        return json({ ok: true, id: orderId, status, whatsapp });
      }

      if (pathname === '/api/reviews') {
        if (request.method === 'GET') {
          const productId = url.searchParams.get('productId')?.trim();
          const stmt = productId
            ? env.DB.prepare(
                'SELECT id, product_id as productId, author_name as authorName, rating, title, comment, verified_buyer as verifiedBuyer, created_at as createdAt FROM product_reviews WHERE product_id = ?1 AND status = "approved" ORDER BY created_at DESC LIMIT 50'
              ).bind(productId)
            : env.DB.prepare(
                'SELECT id, product_id as productId, author_name as authorName, rating, title, comment, verified_buyer as verifiedBuyer, created_at as createdAt FROM product_reviews WHERE status = "approved" ORDER BY created_at DESC LIMIT 50'
              );
          const { results } = await stmt.all();
          const reviews = (results || []).map((r) => ({
            ...r,
            verifiedBuyer: Boolean(r.verifiedBuyer),
          }));
          return json({ reviews });
        }
        if (request.method === 'POST') {
          const body = await request.json();
          const productId = String(body.productId || '').trim().slice(0, 64);
          const authorName = String(body.authorName || '').trim().slice(0, 80);
          const authorEmail = body.authorEmail ? String(body.authorEmail).trim().toLowerCase().slice(0, 120) : null;
          const rating = Math.round(Number(body.rating || 0));
          const title = String(body.title || '').trim().slice(0, 120);
          const comment = String(body.comment || '').trim().slice(0, 1000);
          if (!productId || authorName.length < 2 || comment.length < 5 || rating < 1 || rating > 5) {
            return json({ error: 'Invalid review fields.' }, 400);
          }
          let verifiedBuyer = 0;
          if (authorEmail) {
            const match = await env.DB.prepare(
              'SELECT id FROM orders WHERE LOWER(customer_email) = ?1 AND status != "Cancelled" LIMIT 1'
            )
              .bind(authorEmail)
              .first();
            if (match) verifiedBuyer = 1;
          }
          const id = `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          await env.DB.prepare(
            'INSERT INTO product_reviews (id, product_id, author_name, author_email, rating, title, comment, verified_buyer, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, "pending", ?9)'
          )
            .bind(id, productId, authorName, authorEmail, rating, title, comment, verifiedBuyer, Date.now())
            .run();
          return json({ ok: true, id, verifiedBuyer: Boolean(verifiedBuyer), status: 'pending' }, 201);
        }
      }

      if (pathname === '/api/admin/reviews' && request.method === 'GET') {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        const { results } = await env.DB.prepare(
          'SELECT id, product_id as productId, author_name as authorName, author_email as authorEmail, rating, title, comment, verified_buyer as verifiedBuyer, status, created_at as createdAt FROM product_reviews ORDER BY created_at DESC LIMIT 100'
        ).all();
        return json({ reviews: results || [] });
      }

      if (pathname.startsWith('/api/admin/reviews/') && (request.method === 'PATCH' || request.method === 'DELETE')) {
        const admin = await verifyAdminSession(request, env);
        if (!admin) return json({ error: 'Forbidden: Admin session required.' }, 403);
        if (!verifyCsrf(request)) return json({ error: 'Invalid CSRF token.' }, 403);
        const revId = pathname.replace('/api/admin/reviews/', '').trim();
        if (!revId) return json({ error: 'Missing review id' }, 400);
        if (request.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM product_reviews WHERE id = ?1').bind(revId).run();
          return json({ ok: true });
        }
        const body = await request.json();
        const status = String(body.status || '');
        if (!['pending', 'approved', 'rejected'].includes(status)) {
          return json({ error: 'Invalid review status' }, 400);
        }
        await env.DB.prepare('UPDATE product_reviews SET status = ?1 WHERE id = ?2')
          .bind(status, revId)
          .run();
        return json({ ok: true, id: revId, status });
      }

      if (pathname === '/api/orders/cancel' && request.method === 'POST') {
        const body = await request.json();
        const orderCode = String(body.orderCode || '').trim().toUpperCase();
        const phone = String(body.customerPhone || '').replace(/\D/g, '').slice(-10);
        const reason = String(body.reason || 'Customer requested cancellation').trim().slice(0, 200);
        if (!orderCode) return json({ error: 'Missing order code.' }, 400);

        const row = await env.DB.prepare(
          'SELECT id, order_code, customer_phone, customer_email, status FROM orders WHERE UPPER(order_code) = ?1 LIMIT 1'
        )
          .bind(orderCode)
          .first();
        if (!row) return json({ error: 'Order not found.' }, 404);

        const session = await verifyUserSession(request, env);
        const isOwnerByEmail =
          session &&
          row.customer_email &&
          String(session.email || '').toLowerCase() === String(row.customer_email).toLowerCase();
        const rowPhone = String(row.customer_phone || '').replace(/\D/g, '').slice(-10);
        const isOwnerByPhone = phone.length >= 10 && rowPhone.length >= 10 && phone === rowPhone;
        const isAdmin = await verifyAdminSession(request, env);
        if (!isOwnerByEmail && !isOwnerByPhone && !isAdmin) {
          return json({ error: 'Not authorized to cancel this order.' }, 403);
        }
        if (row.status !== 'Pending') {
          return json({ error: `Orders in "${row.status}" status cannot be cancelled self-serve.` }, 409);
        }
        await env.DB.prepare(
          'UPDATE orders SET status = "Cancelled", cancel_reason = ?1, cancelled_at = ?2 WHERE id = ?3'
        )
          .bind(reason, Date.now(), row.id)
          .run();
        return json({ ok: true, orderCode: row.order_code, status: 'Cancelled' });
      }

      if (pathname === '/api/orders') {
        if (request.method === 'GET') {
          const code = url.searchParams.get('code')?.trim().toUpperCase();
          if (!code) return json({ error: 'Missing order code' }, 400);
          const row = await env.DB.prepare(
            'SELECT id, order_code, customer_name, customer_phone, customer_email, delivery_mode, address, payment_method, coupon_code, discount, items_json, total_inr, status, created_at FROM orders WHERE UPPER(order_code) = ?1 LIMIT 1'
          )
            .bind(code)
            .first();
          if (!row) return json({ error: 'Order not found' }, 404);
          return json({
            order: {
              dbId: row.id,
              orderId: row.order_code,
              customerName: row.customer_name,
              customerPhone: row.customer_phone,
              customerEmail: row.customer_email,
              deliveryMode: row.delivery_mode,
              address: row.address,
              paymentMethod: row.payment_method,
              couponCode: row.coupon_code,
              discount: row.discount,
              items: JSON.parse(row.items_json || '[]'),
              total: row.total_inr,
              status: row.status,
              createdAt: row.created_at,
            },
          });
        }

        if (request.method === 'POST') {
          const body = await request.json();
          const items = Array.isArray(body.items) ? body.items : [];
          if (items.length === 0) {
            return json({ error: 'Order must contain at least one item.' }, 400);
          }

          // Recompute subtotal from supplied items safely
          const clientSubtotal = items.reduce(
            (sum, item) => sum + Math.max(0, Number(item?.price || 0)) * Math.max(1, Number(item?.quantity || 1)),
            0
          );

          // Server-side coupon enforcement against promo_codes table when present
          let cleanCouponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase().slice(0, 32) : null;
          let serverDiscount = Math.max(0, Math.round(Number(body.discount || 0)));
          let freeViaCoupon = false;

          if (cleanCouponCode) {
            const promoRow = await env.DB.prepare(
              'SELECT data_json FROM promo_codes WHERE UPPER(code) = ?1 LIMIT 1'
            )
              .bind(cleanCouponCode)
              .first();
            if (promoRow?.data_json) {
              try {
                const coupon = JSON.parse(promoRow.data_json);
                if (!coupon.active) {
                  return json({ error: `Coupon ${cleanCouponCode} is no longer active.` }, 400);
                }
                if (clientSubtotal < Number(coupon.minOrder || 0)) {
                  return json({ error: `Coupon ${cleanCouponCode} requires minimum order ₹${coupon.minOrder}.` }, 400);
                }
                if (coupon.type === 'percent') {
                  serverDiscount = Math.round((clientSubtotal * Number(coupon.value || 0)) / 100);
                } else if (coupon.type === 'flat') {
                  serverDiscount = Math.min(clientSubtotal, Math.round(Number(coupon.value || 0)));
                } else if (coupon.type === 'freeship') {
                  serverDiscount = 0;
                  freeViaCoupon = true;
                }
              } catch {
                // Keep fallback if stored JSON is malformed
              }
            }
          }

          const deliveryMode = String(body.deliveryMode || 'delivery');
          const shipping =
            deliveryMode === 'pickup' || clientSubtotal >= 1999 || freeViaCoupon ? 0 : 79;
          const serverTotal = Math.max(0, clientSubtotal - serverDiscount + shipping);

          const orderCode = String(
            body.orderCode || `CLT-${Math.floor(1000 + Math.random() * 9000)}`
          );
          const res = await env.DB.prepare(
            `INSERT INTO orders (order_code, customer_name, customer_phone, customer_email, delivery_mode, address, payment_method, coupon_code, discount, items_json, total_inr, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 'Pending', ?12)`
          )
            .bind(
              orderCode,
              String(body.customerName || 'Guest').slice(0, 80),
              String(body.customerPhone || '').slice(0, 20),
              body.customerEmail ? String(body.customerEmail).slice(0, 120) : null,
              deliveryMode,
              String(body.address || '').slice(0, 300),
              String(body.paymentMethod || 'UPI'),
              cleanCouponCode,
              serverDiscount,
              JSON.stringify(items),
              serverTotal,
              Date.now()
            )
            .run();

          // Best-effort atomic stock decrement per product in products_catalog
          try {
            const updates = [];
            for (const item of items) {
              const pid = String(item?.productId || '').trim();
              const qty = Math.max(1, Number(item?.quantity || 1));
              const sz = String(item?.size || '').trim();
              if (!pid) continue;
              const pRow = await env.DB.prepare(
                'SELECT data_json FROM products_catalog WHERE id = ?1 LIMIT 1'
              )
                .bind(pid)
                .first();
              if (!pRow?.data_json) continue;
              const prod = JSON.parse(pRow.data_json);
              if (prod.sizeStock && typeof prod.sizeStock === 'object' && sz in prod.sizeStock) {
                prod.sizeStock[sz] = Math.max(0, Number(prod.sizeStock[sz] || 0) - qty);
                const totalLeft = Object.values(prod.sizeStock).reduce((a, b) => a + Number(b || 0), 0);
                prod.outOfStock = totalLeft <= 0;
                updates.push(
                  env.DB.prepare('UPDATE products_catalog SET data_json = ?1, updated_at = ?2 WHERE id = ?3')
                    .bind(JSON.stringify(prod), Date.now(), pid)
                );
              }
            }
            if (updates.length > 0) await env.DB.batch(updates);
          } catch {
            // Non-blocking stock sync
          }

          const ownerPhone = env.WHATSAPP_ADMIN_PHONE || '916005569744';
          await Promise.allSettled([
            sendWhatsAppNotification(
              env,
              ownerPhone,
              `New CLOTHICO Order ${orderCode} from ${String(body.customerName || 'Guest')} (${String(body.customerPhone || '')}) — ₹${serverTotal} (${String(body.paymentMethod || 'UPI')})`
            ),
            body.customerPhone
              ? sendWhatsAppNotification(
                  env,
                  body.customerPhone,
                  `Thank you for ordering from CLOTHICO! Your order ${orderCode} (₹${serverTotal}) is confirmed. Track at https://clothico-store.pages.dev/track-order`
                )
              : Promise.resolve(),
          ]);
          return json({ ok: true, order: { id: res.meta?.last_row_id, orderCode, totalInr: serverTotal, discount: serverDiscount } }, 201);
        }
      }

      if (pathname === '/api/bulk' && request.method === 'POST') {
        const body = await request.json();
        const res = await env.DB.prepare(
          `INSERT INTO bulk_inquiries (group_name, contact_name, phone, garment, quantity, estimated_total, notes, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
        )
          .bind(
            String(body.groupName || '').slice(0, 100),
            String(body.contactName || '').slice(0, 80),
            String(body.phone || '').slice(0, 20),
            String(body.garment || '').slice(0, 100),
            Number(body.quantity || 10),
            Number(body.estimatedTotal || 0),
            String(body.notes || '').slice(0, 500),
            Date.now()
          )
          .run();
        return json({ ok: true, id: res.meta?.last_row_id }, 201);
      }

      if (pathname === '/api/bookings') {
        if (request.method === 'GET') {
          const dateStr = url.searchParams.get('date') || '';
          const { results } = await env.DB.prepare(
            'SELECT slot FROM store_bookings WHERE date_str = ?1'
          )
            .bind(dateStr)
            .all();
          return json({ slots: (results || []).map((r) => r.slot) });
        }
        if (request.method === 'POST') {
          const body = await request.json();
          const res = await env.DB.prepare(
            `INSERT INTO store_bookings (customer_name, phone, date_str, slot, purpose, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
          )
            .bind(
              String(body.customerName || '').slice(0, 80),
              String(body.phone || '').slice(0, 20),
              String(body.dateStr || '').slice(0, 20),
              String(body.slot || '').slice(0, 30),
              String(body.purpose || '').slice(0, 60),
              Date.now()
            )
            .run();
          return json({ ok: true, id: res.meta?.last_row_id }, 201);
        }
      }
    } catch (err) {
      return json({ error: 'Server error' }, 500);
    }

    // Edge SSR Open Graph / Meta / Canonical injection for /product/:id crawlers (WhatsApp, Instagram, Googlebot)
    if (request.method === 'GET' && pathname.startsWith('/product/')) {
      const prodId = decodeURIComponent(pathname.replace('/product/', '').trim());
      if (prodId && env.DB && typeof HTMLRewriter !== 'undefined') {
        try {
          const row = await env.DB.prepare(
            'SELECT data_json FROM products_catalog WHERE id = ?1 LIMIT 1'
          )
            .bind(prodId)
            .first();
          const assetRes = await env.ASSETS.fetch(request);
          if (row?.data_json && assetRes.headers.get('content-type')?.includes('text/html')) {
            const p = JSON.parse(row.data_json);
            const title = `${p.name} — ₹${p.price} | CLOTHICO`;
            const desc = `${p.name} (${p.gsm || ''} ${p.fabric || ''}) — ${p.description || ''}`
              .trim()
              .slice(0, 160);
            const pageUrl = `https://clothico.store/product/${p.id}`;
            const rawImg = p.image || (Array.isArray(p.images) ? p.images[0] : '') || '/images/hero-streetwear.jpg';
            const imgUrl = rawImg.startsWith('http') ? rawImg : `https://clothico.store${rawImg}`;

            return new HTMLRewriter()
              .on('title', {
                element(el) {
                  el.setInnerContent(title);
                },
              })
              .on('meta[name="description"]', {
                element(el) {
                  el.setAttribute('content', desc);
                },
              })
              .on('link[rel="canonical"]', {
                element(el) {
                  el.setAttribute('href', pageUrl);
                },
              })
              .on('meta[property="og:title"], meta[name="twitter:title"]', {
                element(el) {
                  el.setAttribute('content', title);
                },
              })
              .on('meta[property="og:description"], meta[name="twitter:description"]', {
                element(el) {
                  el.setAttribute('content', desc);
                },
              })
              .on('meta[property="og:url"]', {
                element(el) {
                  el.setAttribute('content', pageUrl);
                },
              })
              .on('meta[property="og:image"], meta[name="twitter:image"]', {
                element(el) {
                  el.setAttribute('content', imgUrl);
                },
              })
              .transform(assetRes);
          }
          return assetRes;
        } catch {
          // Fall through to standard asset fetch on error
        }
      }
    }

    return env.ASSETS.fetch(request);
  },
};
