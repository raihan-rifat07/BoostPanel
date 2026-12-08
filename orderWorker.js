const db = require('./database');
const { forwardOrderWithFailover, syncOrderStatus, requestProviderRefill, requestProviderRefillStatus } = require('./providerService');

let isRunning = false;

async function processOrders() {
  if (isRunning) return;
  isRunning = true;

  try {
    const activeOrders = db.prepare("SELECT * FROM orders WHERE status IN ('Pending', 'Processing', 'In progress') ORDER BY id ASC").all();
    const defaultProvider = db.prepare("SELECT * FROM providers WHERE status = 'active' AND length(api_key) > 5 ORDER BY id ASC LIMIT 1").get();

    for (const order of activeOrders) {
      if (order.hold_reason) continue;

      if (order.provider_id && order.provider_order_id) {
        try {
          await syncOrderStatus(order.id);
        } catch (e) {
          console.error('Sync provider error for order #' + order.id + ':', e.message);
        }
        continue;
      }

      if (order.provider_id && !order.provider_order_id) {
        let fwdId = null;
        try {
          fwdId = await forwardOrderWithFailover(order.id, order.service_id, order.link, order.quantity, order.provider_id);
        } catch (e) {
          console.error('Forward provider error for order #' + order.id + ':', e.message);
        }
        if (fwdId) continue;
        const held = db.prepare('SELECT hold_reason FROM orders WHERE id = ?').get(order.id);
        if (held && held.hold_reason) continue;
        continue;
      }

      if (!order.provider_id && defaultProvider) {
        let fwdId = null;
        try {
          fwdId = await forwardOrderWithFailover(order.id, order.service_id, order.link, order.quantity);
        } catch (e) {
          console.error('Failover auto-dispatch error for order #' + order.id + ':', e.message);
        }
        if (fwdId) continue;
        const held = db.prepare('SELECT hold_reason FROM orders WHERE id = ?').get(order.id);
        if (held && held.hold_reason) continue;
        continue;
      }

      if (!defaultProvider) {
        const notice = 'Awaiting fulfillment: connect an upstream provider API in Admin -> Providers. Orders are never marked Completed without a real provider delivery.';
        if (order.status === 'Pending' && order.error_message !== notice) {
          db.prepare('UPDATE orders SET error_message = ? WHERE id = ?').run(notice, order.id);
        }
        continue;
      }
    }

    const refillOrders = db.prepare("SELECT id, refill_status, refill_id, provider_id, provider_order_id FROM orders WHERE refill_status IN ('Requested', 'Refilling')").all();

    for (const ord of refillOrders) {
      try {
        if (!ord.provider_id || !ord.provider_order_id) {
          db.prepare("UPDATE orders SET refill_status = 'Failed', error_message = ? WHERE id = ?").run('Refill failed: this order was never forwarded to a provider.', ord.id);
          continue;
        }
        if (ord.refill_status === 'Requested') {
          const res = await requestProviderRefill(ord.id);
          if (!res.ok) {
            if (res.supported === false) {
              db.prepare("UPDATE orders SET refill_status = 'Failed', error_message = ? WHERE id = ?").run('Refill not supported by this provider: ' + (res.error || ''), ord.id);
            } else {
              db.prepare("UPDATE orders SET refill_status = 'Failed', error_message = ? WHERE id = ?").run('Provider refill failed: ' + (res.error || 'unknown error'), ord.id);
            }
          }
        } else if (ord.refill_status === 'Refilling') {
          const res = await requestProviderRefillStatus(ord.id);
          if (!res.ok && res.supported === false) {
            db.prepare("UPDATE orders SET refill_status = 'Failed', error_message = ? WHERE id = ?").run('Refill status is not supported by this provider.', ord.id);
          }
        }
      } catch (e) {
        console.error('Refill processing error for order #' + ord.id + ':', e.message);
      }
    }
  } catch (err) {
    console.error('OrderWorker loop error:', err.message);
  } finally {
    isRunning = false;
  }
}

function startOrderWorker() {
  console.log('Order Fulfillment Engine started (5s cycle, live provider dispatch only)');
  setInterval(processOrders, 5000);
}

module.exports = {
  processOrders,
  startOrderWorker
};
