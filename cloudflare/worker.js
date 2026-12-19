export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    if (pathname === '/api/health') {
      return json({ ok: true, service: 'clothico-store', db: Boolean(env.DB) });
    }

    if (pathname === '/api/auth/csrf' && request.method === 'GET') {
      return json({ ok: true });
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
        const orderCode = String(body.orderCode || `CLT-${Math.floor(1000 + Math.random() * 9000)}`);
        const res = await env.DB.prepare(
          `INSERT INTO orders (order_code, customer_name, customer_phone, customer_email, delivery_mode, address, payment_method, coupon_code, discount, items_json, total_inr, status, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 'Pending', ?12)`
        )
          .bind(
            orderCode,
            String(body.customerName || 'Guest').slice(0, 80),
            String(body.customerPhone || '').slice(0, 20),
            body.customerEmail ? String(body.customerEmail).slice(0, 120) : null,
            String(body.deliveryMode || 'delivery'),
            String(body.address || '').slice(0, 300),
            String(body.paymentMethod || 'UPI'),
            body.couponCode ? String(body.couponCode).slice(0, 32) : null,
            Number(body.discount || 0),
            JSON.stringify(body.items || []),
            Number(body.totalInr || 0),
            Date.now()
          )
          .run();
        return json({ ok: true, order: { id: res.meta?.last_row_id, orderCode } }, 201);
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

    return env.ASSETS.fetch(request);
  },
};
