const express = require('express');
const router = express.Router();
const db = require('../database');
const { forwardOrderWithFailover, requestProviderRefill, requestProviderRefillStatus, cancelProviderOrder } = require('../providerService');
const { apiV2ActionLimiter } = require('../lib/rateLimit');

// Phase 1 Security Pack: add/refill/cancel (money + provider calls) get the
// heavy 30/min/IP limit; reads stay on the general 120/min/IP limit.
router.use(apiV2ActionLimiter);

router.all('/', async (req, res) => {
  const params = { ...req.query, ...req.body };
  const { key, action } = params;

  if (!key || typeof key !== 'string') {
    return res.status(400).json({ error: 'apiKey is not specified. action is not specified.' });
  }

  const user = db.prepare("SELECT * FROM users WHERE api_key = ? AND status = 'active'").get(key.trim());
  if (!user) {
    return res.status(400).json({ error: 'incorrect API key or user disabled' });
  }

  if (!action) {
    return res.status(400).json({ error: 'action is not specified' });
  }

  switch (action) {
    case 'services': {
      try {
        const services = db.prepare(`
          SELECT id as service, name, type, category_name as category, 
                 rate, min, max, refill, cancel
          FROM services 
          WHERE status = 'active'
          ORDER BY category_name, id
        `).all();

        const formatted = services.map(s => ({
          service: s.service,
          name: s.name,
          type: s.type || 'Default',
          category: s.category,
          rate: (s.rate || 0).toFixed(4),
          min: String(s.min),
          max: String(s.max),
          refill: Boolean(s.refill),
          cancel: Boolean(s.cancel)
        }));

        return res.json(formatted);
      } catch (err) {
        return res.status(500).json({ error: 'Failed to retrieve services' });
      }
    }

    case 'add': {
      const { service: serviceId, link, quantity, comments, runs, interval } = params;

      let qty = parseInt(quantity, 10);
      if ((isNaN(qty) || qty <= 0) && comments) {
        qty = String(comments).trim().split('\n').filter(Boolean).length;
      }

      if (!serviceId || !link || !qty) {
        return res.status(400).json({ error: 'Missing required parameters: service, link, quantity' });
      }
      let linkOk = false;
      try {
        const u = new URL(String(link).trim());
        linkOk = (u.protocol === 'http:' || u.protocol === 'https:') && String(link).length <= 2048;
      } catch { linkOk = false; }
      if (!linkOk) {
        return res.status(400).json({ error: 'Link must be a valid http(s) URL' });
      }

      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ error: 'Invalid quantity' });
      }

      const s = db.prepare("SELECT * FROM services WHERE id = ? AND status = 'active'").get(serviceId);
      if (!s) {
        return res.status(400).json({ error: 'Service not found or inactive' });
      }

      if (qty < s.min) {
        return res.status(400).json({ error: `Quantity must be at least ${s.min}` });
      }
      if (qty > s.max) {
        return res.status(400).json({ error: `Quantity cannot exceed ${s.max}` });
      }

      const charge = parseFloat(((s.rate / 1000) * qty).toFixed(6));

      if (user.balance < charge) {
        return res.status(400).json({ error: 'Not enough funds on balance' });
      }

      
      const placeTx = db.transaction(() => {
        db.prepare('UPDATE users SET balance = balance - ?, spent = spent + ? WHERE id = ?')
          .run(charge, charge, user.id);

        const orderResult = db.prepare(`
          INSERT INTO orders 
          (user_id, service_id, service_name, category_name, link, quantity, charge, remains, status, provider_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
        `).run(user.id, s.id, s.name, s.category_name, String(link).trim(), qty, charge, qty, s.provider_id);

        return orderResult.lastInsertRowid;
      });

      const orderId = placeTx();

      
      forwardOrderWithFailover(orderId, s.id, String(link).trim(), qty, s.provider_id).catch(err => {
        console.error('Async failover dispatch error:', err);
      });

      return res.json({ order: orderId });
    }

    case 'status': {
      const { order, orders } = params;

      
      if (orders) {
        const orderIds = String(orders).split(',').map(id => parseInt(id.trim(), 10)).filter(id => !isNaN(id));
        if (orderIds.length === 0) {
          return res.status(400).json({ error: 'Incorrect request: valid orders list required' });
        }

        const placeholders = orderIds.map(() => '?').join(',');
        const rows = db.prepare(`
          SELECT id, charge, start_count, status, remains 
          FROM orders 
          WHERE user_id = ? AND id IN (${placeholders})
        `).all(user.id, ...orderIds);

        const result = {};
        for (const r of rows) {
          result[r.id] = {
            charge: r.charge.toFixed(4),
            start_count: String(r.start_count),
            status: r.status,
            remains: String(r.remains),
            currency: 'USD'
          };
        }

        
        for (const id of orderIds) {
          if (!result[id]) {
            result[id] = { error: 'Incorrect order ID' };
          }
        }

        return res.json(result);
      }

      
      if (!order) {
        return res.status(400).json({ error: 'Missing parameter: order' });
      }

      const ord = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(order, user.id);
      if (!ord) {
        return res.status(400).json({ error: 'Incorrect order ID' });
      }

      return res.json({
        charge: ord.charge.toFixed(4),
        start_count: String(ord.start_count),
        status: ord.status,
        remains: String(ord.remains),
        currency: 'USD'
      });
    }

    case 'refill': {
      const { order, orders } = params;
      const targetOrders = orders ? String(orders).split(',').map(s => s.trim()) : [order];

      const results = [];
      for (const ordId of targetOrders) {
        if (!ordId) continue;
        const ord = db.prepare('SELECT id, refill_status, status, provider_id, provider_order_id FROM orders WHERE id = ? AND user_id = ?').get(ordId, user.id);
        if (ord && (ord.status === 'Completed' || ord.status === 'Partial')) {
          if (ord.provider_id && ord.provider_order_id) {
            const res = await requestProviderRefill(ord.id);
            if (res.ok) {
              results.push({ order: ord.id, refill: ord.id });
            } else {
              results.push({ order: ord.id, error: res.error || 'Provider refill failed' });
            }
          } else {
            db.prepare("UPDATE orders SET refill_status = 'Requested' WHERE id = ?").run(ord.id);
            results.push({ order: ord.id, refill: ord.id });
          }
        } else {
          results.push({ order: ordId, error: 'Cannot refill order in current state' });
        }
      }

      if (orders) {
        return res.json(results);
      }
      return res.json(results[0]?.refill ? { refill: results[0].refill } : { error: results[0]?.error || 'Failed to request refill' });
    }

    case 'refill_status': {
      const { refill, refills } = params;
      const targetRefills = refills ? String(refills).split(',').map(s => s.trim()) : [refill];

      const results = {};
      for (const rId of targetRefills) {
        if (!rId) continue;
        const ord = db.prepare('SELECT id, refill_status, refill_id, provider_id FROM orders WHERE id = ? AND user_id = ?').get(rId, user.id);
        if (ord && ord.refill_id && ord.provider_id && ord.refill_status === 'Refilling') {
          await requestProviderRefillStatus(ord.id);
          const updated = db.prepare('SELECT refill_status FROM orders WHERE id = ?').get(ord.id);
          results[rId] = { status: updated.refill_status || 'Completed' };
        } else {
          results[rId] = ord ? { status: ord.refill_status || 'Completed' } : { error: 'Incorrect refill ID' };
        }
      }

      if (refills) {
        return res.json(results);
      }
      return res.json(results[refill] || { error: 'Incorrect refill ID' });
    }

    case 'cancel': {
      const { order, orders } = params;
      const targetOrders = orders ? String(orders).split(',').map(s => s.trim()) : [order];

      const results = [];
      for (const ordId of targetOrders) {
        if (!ordId) continue;
        const ord = db.prepare('SELECT id, status, charge, provider_id, provider_order_id FROM orders WHERE id = ? AND user_id = ?').get(ordId, user.id);
        if (ord && (ord.status === 'Pending' || ord.status === 'Processing')) {
          if (ord.provider_id && ord.provider_order_id) {
            const res = await cancelProviderOrder(ord.id);
            if (!res.ok && res.supported === false) {
              results.push({ order: ord.id, cancel: { error: res.error || 'Cancel is not supported by this provider' } });
              continue;
            }
            if (!res.ok && res.error && !String(res.error).includes('Failed to communicate')) {
              results.push({ order: ord.id, cancel: { error: res.error } });
              continue;
            }
          }
          db.transaction(() => {
            db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(ord.charge, user.id);
            db.prepare("UPDATE orders SET status = 'Canceled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(ord.id);
          })();
          results.push({ order: ord.id, cancel: { status: 'Canceled' } });
        } else {
          results.push({ order: ordId, cancel: { error: 'Order cannot be canceled in current state' } });
        }
      }

      if (orders) {
        return res.json(results);
      }
      return res.json(results[0]?.cancel || { error: 'Cancel rejected' });
    }

    case 'balance': {
      return res.json({
        balance: user.balance.toFixed(4),
        currency: 'USD'
      });
    }

    default:
      return res.status(400).json({ error: 'Incorrect request' });
  }
});

module.exports = router;
