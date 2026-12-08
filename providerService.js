const db = require('./database');
const { ensureProviderBalance } = require('./lib/jit');

const PROVIDER_PRESETS = {
  wholesale: { key: 'wholesale', name: 'Upstream Wholesale API', api_url: 'https://www.safollow.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'drop-in', notes: 'Upstream panel. Standard PerfectPanel v2 shape.' },
  ezkify: { key: 'ezkify', name: 'Ezkify Global API', api_url: 'https://ezkify.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 0, supports_refill_status: 1, batch_status: 100, rate_limit: '10 req/sec', verified: 'drop-in', notes: 'Cancel undocumented. Service IDs need mapping, see mapToEzkifyServiceId.' },
  jap: { key: 'jap', name: 'JustAnotherPanel', api_url: 'https://justanotherpanel.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 0, supports_refill_status: 1, batch_status: null, rate_limit: 'not published', verified: 'adapter', notes: 'Legacy endpoint is form-encoded. Official .live docs endpoint uses a JSON body, cancel is not listed there. Test legacy first, use body_format json only for the .live URL.' },
  peakerr: { key: 'peakerr', name: 'Peakerr SMM', api_url: 'https://peakerr.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 0, supports_cancel: 0, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'unverified-docs', notes: 'API docs page could not be retrieved. Refill and cancel are unconfirmed, treat as unsupported until live-verified.' },
  morethanpanel: { key: 'morethanpanel', name: 'MoreThanPanel', api_url: 'https://morethanpanel.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'no per-key limit published', verified: 'drop-in', notes: 'Full v2 action set confirmed in public docs.' },
  allsmm: { key: 'allsmm', name: 'ALLSMM', api_url: 'https://allsmm.net/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 0, supports_refill_status: 1, batch_status: null, rate_limit: 'not published', verified: 'drop-in', notes: 'Cancel unconfirmed in public docs.' },
  wetapanel: { key: 'wetapanel', name: 'WETAPANEL', api_url: 'https://wetapanel.site/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: null, rate_limit: 'not published', verified: 'unverified-docs', notes: 'No public docs page found, endpoint confirmed alive by probe only. Verify the action list from the provider account page before production use.' },
  ssmmpanel: { key: 'ssmmpanel', name: 'SSMMPanel', api_url: 'https://www.ssmmpanel.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: null, rate_limit: 'not published', verified: 'drop-in', notes: 'Full v2 action set confirmed in public docs.' },
  socix: { key: 'socix', name: 'Socix', api_url: 'https://socix.net/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: '60 req/min/key', verified: 'drop-in', notes: 'Use batch status for high order volumes.' },
  'smm-gate': { key: 'smm-gate', name: 'SMM-Gate', api_url: 'https://smm-gate.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 0, supports_cancel: 1, supports_refill_status: 0, batch_status: 100, rate_limit: 'add 20/min + 2000/day, cancel 30/min', verified: 'drop-in', notes: 'No refill by design. start_count is always 0. Cancel works only 10 minutes after the order was placed.' },
  indiansmmservices: { key: 'indiansmmservices', name: 'IndianSMMServices', api_url: 'https://indiansmmservices.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'drop-in', notes: 'No idempotency key. Blind retries can double-charge, never retry an add blindly.' },
  smmwiz: { key: 'smmwiz', name: 'SMMWiz', api_url: 'https://smmwiz.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 0, supports_refill_status: 1, batch_status: null, rate_limit: 'fair usage, no number', verified: 'likely', notes: 'Cancel unverified. bKash and Nagad accepted by this provider.' },
  bulkprovider: { key: 'bulkprovider', name: 'BulkProvider', api_url: 'https://bulkprovider.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 0, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'likely', notes: 'Cancel and refill_status unverified.' },
  socialpanel24: { key: 'socialpanel24', name: 'SocialPanel24', api_url: 'https://socialpanel24.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 0, supports_cancel: 0, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'unverified-docs', notes: 'No public docs page found, PerfectPanel engine inference only. Not the same panel as SocialPanel.pro.' },
  smmfollows: { key: 'smmfollows', name: 'SMMFollows', api_url: 'https://smmfollows.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'likely', notes: 'Batch and refill_status unverified. Use only smmfollows.com, lookalike domains are not this provider.' },
  bulkfollows: { key: 'bulkfollows', name: 'BulkFollows', api_url: 'https://bulkfollows.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'drop-in', notes: 'Full v2 action set confirmed in public docs.' },
  'socialpanel-pro': { key: 'socialpanel-pro', name: 'SocialPanel.pro', api_url: 'https://socialpanel.pro/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: null, rate_limit: '60/min', verified: 'drop-in', notes: 'bKash, Nagad and Rocket accepted by this provider.' },
  crescitaly: { key: 'crescitaly', name: 'Crescitaly', api_url: 'https://crescitaly.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'drop-in', notes: 'Full v2 action set confirmed in public docs.' },
  followiz: { key: 'followiz', name: 'Followiz', api_url: 'https://followiz.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'throttling admitted, no number', verified: 'drop-in', notes: 'Full v2 action set confirmed in public docs.' },
  caspersmm: { key: 'caspersmm', name: 'CasperSMM', api_url: 'https://caspersmm.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'likely', notes: 'Official docs page could not be retrieved.' },
  smmpwr: { key: 'smmpwr', name: 'SMMPWR', api_url: 'https://smmpwr.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 1, supports_cancel: 1, supports_refill_status: 1, batch_status: 100, rate_limit: 'not published', verified: 'drop-in', notes: 'Accepts key as key or api_key. Invalid key returns HTTP 401, other errors return HTTP 200 with an error field.' },
  neofollower: { key: 'neofollower', name: 'NeoFollower API', api_url: 'https://panel.neofollower.com/api/v1', body_format: 'form', key_param: 'key', supports_refill: 0, supports_cancel: 0, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'unverified-docs', notes: 'Pre-existing preset, not covered by the providers REA. Verify before production use.' },
  followersmore: { key: 'followersmore', name: 'FollowersMore Global', api_url: 'https://followersmore.com/api/v2', body_format: 'form', key_param: 'key', supports_refill: 0, supports_cancel: 0, supports_refill_status: 0, batch_status: null, rate_limit: 'not published', verified: 'unverified-docs', notes: 'Pre-existing preset, not covered by the providers REA. Verify before production use.' }
};

function getProviderPreset(key) {
  if (!key) return null;
  return PROVIDER_PRESETS[String(key).toLowerCase()] || null;
}

function listProviderPresets() {
  return Object.values(PROVIDER_PRESETS);
}

function presetForProvider(provider) {
  if (provider && provider.preset) {
    const p = getProviderPreset(provider.preset);
    if (p) return p;
  }
  if (provider && provider.api_url) {
    const url = provider.api_url.toLowerCase();
    for (const p of Object.values(PROVIDER_PRESETS)) {
      if (url.includes(p.api_url.replace('https://', '').replace('http://', '').split('/')[0])) return p;
    }
  }
  return null;
}

function cleanUrl(url) {
  if (!url) return '';
  let cleaned = url.trim();
  cleaned = cleaned.replace(/[)\]"'>]+$/, '').replace(/^[([<"']/, '').trim();
  return cleaned;
}

function mapToEzkifyServiceId(service) {
  if (!service) return 13058;
  const name = (service.name || '').toLowerCase();
  const cat = (service.category_name || '').toLowerCase();
  if (cat.includes('view') || name.includes('view')) return 13101;
  if (cat.includes('like') || name.includes('like')) return 13012;
  if (cat.includes('follower') || name.includes('follower')) return 13058;
  if (cat.includes('youtube') && (cat.includes('sub') || name.includes('sub'))) return 13150;
  if (cat.includes('youtube')) return 13101;
  return 13058;
}

function resolveProviderServiceId(provider, service) {
  const preset = presetForProvider(provider);
  if (preset && preset.key === 'ezkify') {
    return { id: mapToEzkifyServiceId(service), mapped: true, warning: null };
  }
  if (service && service.provider_service_id) {
    return { id: service.provider_service_id, mapped: true, warning: null };
  }
  return { id: null, mapped: false, warning: 'No verified service-ID mapping exists for this provider. Set provider_service_id from the provider services list before forwarding.' };
}

const lastCallAt = new Map();

function throttleFor(provider) {
  const preset = presetForProvider(provider);
  let minGapMs = 0;
  if (preset) {
    if (preset.key === 'ezkify') minGapMs = 100;
    else if (preset.key === 'socix' || preset.key === 'socialpanel-pro') minGapMs = 1000;
    else if (preset.key === 'smm-gate') minGapMs = 3000;
  }
  if (!minGapMs) return Promise.resolve();
  const last = lastCallAt.get(provider.id) || 0;
  const wait = minGapMs - (Date.now() - last);
  lastCallAt.set(provider.id, Date.now() + Math.max(0, wait));
  if (wait <= 0) return Promise.resolve();
  return new Promise(r => setTimeout(r, wait));
}

async function callProviderApi(apiUrl, data, opts) {
  try {
    const url = cleanUrl(apiUrl);
    const bodyFormat = (opts && opts.bodyFormat) || 'form';
    const keyParam = (opts && opts.keyParam) || 'key';
    const payload = { ...data };
    if (payload.key !== undefined && keyParam !== 'key') {
      payload[keyParam] = payload.key;
      delete payload.key;
    }
    let fetchOpts;
    if (bodyFormat === 'json') {
      fetchOpts = {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        body: JSON.stringify(payload)
      };
    } else {
      const params = new URLSearchParams(payload);
      fetchOpts = {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        body: params.toString()
      };
    }
    const response = await fetch(url, fetchOpts);
    const text = await response.text();
    try {
      const parsed = JSON.parse(text);
      if (response.status === 401) return { error: parsed.error || 'Unauthorized: invalid provider API key (HTTP 401)' };
      return parsed;
    } catch (parseErr) {
      console.error('Provider API returned non-JSON from ' + url + ':', text.substring(0, 200));
      return { error: 'Invalid response from provider (HTTP ' + response.status + ')' };
    }
  } catch (err) {
    console.error('Provider API call failed for ' + apiUrl + ':', err.message);
    return { error: 'Failed to communicate with provider: ' + err.message };
  }
}

async function callProviderApiFor(provider, data) {
  const preset = presetForProvider(provider);
  let bodyFormat = provider.body_format || (preset ? preset.body_format : 'form');
  const keyParam = provider.key_param || (preset ? preset.key_param : 'key');
  if (provider.api_url && provider.api_url.includes('justanotherpanel.live')) bodyFormat = 'json';
  await throttleFor(provider);
  return callProviderApi(provider.api_url, data, { bodyFormat, keyParam });
}

function providerSupports(provider, action) {
  const preset = presetForProvider(provider);
  const flag = action === 'refill' ? 'supports_refill' : action === 'cancel' ? 'supports_cancel' : 'supports_refill_status';
  if (provider && provider[flag] !== undefined && provider[flag] !== null) return provider[flag] === 1 || provider[flag] === true;
  if (preset) return preset[flag] === 1;
  return true;
}

async function getProviderBalance(provider) {
  if (!provider || !provider.api_key || provider.api_key.trim().length < 5) {
    return { error: 'Provider API key is missing' };
  }
  const result = await callProviderApiFor(provider, {
    key: provider.api_key.trim(),
    action: 'balance'
  });
  if (result && result.balance !== undefined && !result.error) {
    const balance = parseFloat(result.balance) || 0;
    const currency = result.currency || 'USD';
    db.prepare('UPDATE providers SET balance = ?, currency = ? WHERE id = ?').run(balance, currency, provider.id);
    return { balance, currency };
  }
  return { error: (result && result.error) ? result.error : 'Balance check failed' };
}

function holdOrder(orderId, reason, message) {
  db.prepare("UPDATE orders SET hold_reason = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(reason, message, orderId);
}

function releaseOrderHold(orderId) {
  db.prepare("UPDATE orders SET hold_reason = NULL, error_message = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
}

function recordProviderCost(orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) return null;
  const service = db.prepare('SELECT provider_rate FROM services WHERE id = ?').get(order.service_id);
  const rate = service ? service.provider_rate : null;
  if (rate === null || rate === undefined || isNaN(parseFloat(rate))) {
    db.prepare('UPDATE orders SET provider_cost = NULL, profit = NULL WHERE id = ?').run(orderId);
    return { provider_cost: null, profit: null };
  }
  const cost = parseFloat(((parseFloat(rate) / 1000) * order.quantity).toFixed(6));
  const profit = parseFloat((order.charge - cost).toFixed(6));
  db.prepare('UPDATE orders SET provider_cost = ?, profit = ? WHERE id = ?').run(cost, profit, orderId);
  return { provider_cost: cost, profit };
}

async function forwardOrderWithFailover(orderId, serviceId, link, quantity, preferredProviderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) return null;
  if (order.hold_reason) return null;

  const providers = db.prepare("SELECT * FROM providers WHERE status = 'active' AND length(api_key) > 5 ORDER BY priority ASC, id ASC").all();
  if (providers.length === 0) {
    console.warn('[Failover] Order #' + orderId + ' cannot be fulfilled: No active providers with valid API keys');
    return null;
  }

  let targetQueue = [...providers];
  if (preferredProviderId) {
    const preferred = providers.find(p => p.id === preferredProviderId);
    if (preferred) targetQueue = [preferred, ...providers.filter(p => p.id !== preferredProviderId)];
  }

  let lastError = 'No response';
  let heldForBalance = false;
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId);

  for (const provider of targetQueue) {
    const resolved = resolveProviderServiceId(provider, service);
    let provSvcId = resolved.id;
    if (!provSvcId) {
      provSvcId = serviceId;
      console.warn('[Failover] Provider #' + provider.id + ' (' + provider.name + '): ' + resolved.warning + ' Falling back to local service ID ' + serviceId + ', the provider will likely reject it.');
    } else if (presetForProvider(provider) && presetForProvider(provider).key === 'ezkify' && serviceId < 10000) {
      console.log('[Failover] Translated service #' + serviceId + ' to Ezkify service #' + provSvcId);
    }

    const estimatedCost = (service && service.provider_rate !== null && service.provider_rate !== undefined)
      ? parseFloat(((parseFloat(service.provider_rate) / 1000) * quantity).toFixed(6))
      : null;
    if (estimatedCost !== null && !isNaN(estimatedCost)) {
      const jit = await ensureProviderBalance(provider, estimatedCost, () => getProviderBalance(provider));
      if (!jit.ok && jit.shortfall !== null && jit.shortfall !== undefined) {
        heldForBalance = true;
        lastError = 'Provider balance $' + (jit.balance !== null && jit.balance !== undefined ? jit.balance.toFixed(4) : 'unknown') + ' is short by $' + jit.shortfall.toFixed(4) + ' for this order. Top-up: ' + (jit.topup ? jit.topup.reason : 'not attempted');
        console.warn('[Failover] Order #' + orderId + ' held, provider #' + provider.id + ' balance too low. ' + lastError);
        continue;
      }
      if (!jit.ok && jit.unknown) {
        console.warn('[Failover] Order #' + orderId + ': provider #' + provider.id + ' balance could not be checked (' + (jit.reason || 'unknown') + '). Forwarding anyway, cost will be recorded if the provider accepts the order.');
      }
    }

    console.log('[Failover] Attempting dispatch for Order #' + orderId + ' via Provider #' + provider.id + ' (' + provider.name + ') with service #' + provSvcId + '...');
    const result = await callProviderApiFor(provider, {
      key: provider.api_key.trim(),
      action: 'add',
      service: provSvcId,
      link: link.trim(),
      quantity: quantity
    });

    if (result && result.order) {
      db.prepare("UPDATE orders SET provider_id = ?, provider_order_id = ?, status = 'In progress', error_message = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(provider.id, result.order, orderId);
      recordProviderCost(orderId);
      console.log('[Failover] Order #' + orderId + ' accepted by Provider #' + provider.id + ' (' + provider.name + ') -> Upstream Order #' + result.order);
      return result.order;
    } else {
      lastError = (result && result.error) ? result.error : 'Rejected or connection error';
      console.warn('[Failover] Provider #' + provider.id + ' (' + provider.name + ') failed: ' + lastError + '. Trying next available provider...');
    }
  }

  console.warn('[Failover] All ' + targetQueue.length + ' providers failed for Order #' + orderId + '. Last error: ' + lastError);
  if (heldForBalance) {
    holdOrder(orderId, 'provider_balance', 'On hold: upstream provider balance is too low. ' + lastError + ' Top up the provider, then release this order from Admin -> Orders.');
    return null;
  }

  if (order.status !== 'Canceled') {
    const cancelTx = db.transaction(() => {
      db.prepare("UPDATE orders SET status = 'Canceled', error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run('All providers failed: ' + lastError, orderId);
      db.prepare('UPDATE users SET balance = balance + ?, spent = spent - ? WHERE id = ?').run(order.charge, order.charge, order.user_id);
    });
    cancelTx();
    console.log('[Failover] Order #' + orderId + ' canceled and $' + order.charge.toFixed(4) + ' refunded to user #' + order.user_id);
  }
  return null;
}

async function forwardOrder(orderId, providerId, providerServiceId, link, quantity) {
  const service = db.prepare('SELECT service_id FROM orders WHERE id = ?').get(orderId);
  const svcId = service ? service.service_id : providerServiceId;
  return forwardOrderWithFailover(orderId, svcId, link, quantity, providerId);
}

async function syncOrderStatus(orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order || !order.provider_id || !order.provider_order_id) return null;
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(order.provider_id);
  if (!provider) return null;
  const result = await callProviderApiFor(provider, {
    key: provider.api_key.trim(),
    action: 'status',
    order: order.provider_order_id
  });
  if (result && !result.error && result.status) {
    let newStatus = result.status;
    const lower = newStatus.toLowerCase();
    if (lower === 'in progress') newStatus = 'In progress';
    else if (lower === 'completed') newStatus = 'Completed';
    else if (lower === 'pending') newStatus = 'Pending';
    else if (lower === 'processing') newStatus = 'Processing';
    else if (lower === 'partial') newStatus = 'Partial';
    else if (lower === 'canceled') newStatus = 'Canceled';
    const startCount = parseInt(result.start_count, 10);
    const remains = parseInt(result.remains, 10);
    db.prepare("UPDATE orders SET status = ?, start_count = CASE WHEN ? IS NOT NULL AND ? >= 0 THEN ? ELSE start_count END, remains = CASE WHEN ? IS NOT NULL AND ? >= 0 THEN ? ELSE remains END, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(
      newStatus,
      isNaN(startCount) ? null : startCount,
      isNaN(startCount) ? null : startCount,
      isNaN(startCount) ? null : startCount,
      isNaN(remains) ? null : remains,
      isNaN(remains) ? null : remains,
      isNaN(remains) ? null : remains,
      orderId
    );
    if (newStatus === 'Completed' || newStatus === 'Partial') recordProviderCost(orderId);
    if (newStatus === 'Canceled' && order.status !== 'Canceled') {
      db.prepare('UPDATE users SET balance = balance + ?, spent = spent - ? WHERE id = ?').run(order.charge, order.charge, order.user_id);
      console.log('[Provider] Upstream canceled order #' + orderId + ', $' + order.charge.toFixed(4) + ' refunded.');
    }
    return result;
  }
  return null;
}

async function requestProviderRefill(orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) return { ok: false, error: 'Order not found' };
  if (!order.provider_id || !order.provider_order_id) return { ok: false, error: 'Order was never forwarded to a provider' };
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(order.provider_id);
  if (!provider) return { ok: false, error: 'Provider not found' };
  if (!providerSupports(provider, 'refill')) return { ok: false, supported: false, error: 'Refill is not supported by provider ' + provider.name };
  const result = await callProviderApiFor(provider, {
    key: provider.api_key.trim(),
    action: 'refill',
    order: order.provider_order_id
  });
  if (result && result.refill) {
    db.prepare("UPDATE orders SET refill_status = 'Refilling', refill_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(String(result.refill), orderId);
    return { ok: true, refill: String(result.refill) };
  }
  if (result && result.error) return { ok: false, error: result.error };
  return { ok: false, error: 'Provider refill request failed' };
}

async function requestProviderRefillStatus(orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order || !order.refill_id) return { ok: false, error: 'No provider refill id stored for this order' };
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(order.provider_id);
  if (!provider) return { ok: false, error: 'Provider not found' };
  if (!providerSupports(provider, 'refill_status')) return { ok: false, supported: false, error: 'Refill status is not supported by provider ' + provider.name };
  const result = await callProviderApiFor(provider, {
    key: provider.api_key.trim(),
    action: 'refill_status',
    refill: order.refill_id
  });
  if (result && result.status) {
    const s = String(result.status).toLowerCase();
    if (s === 'completed' || s === 'success') {
      db.prepare("UPDATE orders SET refill_status = 'Completed', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      return { ok: true, status: 'Completed' };
    }
    if (s === 'rejected' || s === 'failed' || s === 'canceled') {
      db.prepare("UPDATE orders SET refill_status = 'Failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      return { ok: true, status: 'Failed' };
    }
    return { ok: true, status: result.status };
  }
  if (result && result.error) return { ok: false, error: result.error };
  return { ok: false, error: 'Provider refill status check failed' };
}

async function cancelProviderOrder(orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) return { ok: false, error: 'Order not found' };
  if (!order.provider_id || !order.provider_order_id) return { ok: false, error: 'Order was never forwarded to a provider' };
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(order.provider_id);
  if (!provider) return { ok: false, error: 'Provider not found' };
  if (!providerSupports(provider, 'cancel')) return { ok: false, supported: false, error: 'Cancel is not supported by provider ' + provider.name };
  const preset = presetForProvider(provider);
  if (preset && preset.key === 'smm-gate' && order.created_at) {
    const ageMs = Date.now() - new Date(order.created_at.replace(' ', 'T') + 'Z').getTime();
    if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
      return { ok: false, error: 'SMM-Gate allows cancel only 10 minutes after the order was placed' };
    }
  }
  const result = await callProviderApiFor(provider, {
    key: provider.api_key.trim(),
    action: 'cancel',
    orders: String(order.provider_order_id)
  });
  if (result && result.error) return { ok: false, error: result.error };
  if (result && Array.isArray(result)) {
    const entry = result[0];
    if (entry && entry.cancel && entry.cancel.error) return { ok: false, error: entry.cancel.error };
    if (entry && entry.cancel) return { ok: true };
  }
  if (result && result.cancel) {
    if (result.cancel.error) return { ok: false, error: result.cancel.error };
    return { ok: true };
  }
  if (result && !result.error) return { ok: true };
  return { ok: false, error: 'Provider cancel request failed' };
}

module.exports = {
  PROVIDER_PRESETS,
  getProviderPreset,
  listProviderPresets,
  presetForProvider,
  cleanUrl,
  mapToEzkifyServiceId,
  resolveProviderServiceId,
  callProviderApi,
  callProviderApiFor,
  providerSupports,
  getProviderBalance,
  holdOrder,
  releaseOrderHold,
  recordProviderCost,
  forwardOrder,
  forwardOrderWithFailover,
  syncOrderStatus,
  requestProviderRefill,
  requestProviderRefillStatus,
  cancelProviderOrder
};
