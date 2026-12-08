const db = require('../database');

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function jitEnabled() {
  return getSetting('jit_enabled') !== '0';
}

function minFloatUsd() {
  const v = parseFloat(getSetting('jit_min_float_usd') || '5');
  return isNaN(v) ? 5 : v;
}

function attemptTopUp(provider, shortfall) {
  const method = (getSetting('jit_topup_method') || 'none').trim().toLowerCase();
  const wallet = (getSetting('usdt_wallet_trc20') || '').trim();
  if (method === 'none' || !method) {
    return { ok: false, attempted: false, reason: 'topup_not_configured', detail: 'No JIT top-up method is configured. Set jit_topup_method in Admin settings, top up the provider manually, then release held orders.' };
  }
  if (method === 'usdt_trc20') {
    if (!wallet) {
      return { ok: false, attempted: false, reason: 'topup_wallet_missing', detail: 'JIT top-up method is usdt_trc20 but no USDT TRC20 wallet address is set in settings.' };
    }
    return { ok: false, attempted: false, reason: 'topup_manual_required', detail: 'Automatic on-chain USDT sends need a hot-wallet key, which this panel never stores. Send $' + shortfall.toFixed(4) + ' USDT (TRC20) to the provider top-up address from your own wallet, then release held orders from Admin -> Orders.' };
  }
  if (method === 'binance_pay') {
    return { ok: false, attempted: false, reason: 'topup_manual_required', detail: 'Binance Pay top-up needs a manual send from the Binance account. Send the shortfall to the provider, then release held orders from Admin -> Orders.' };
  }
  return { ok: false, attempted: false, reason: 'topup_unknown_method', detail: 'Unknown JIT top-up method "' + method + '". Supported values: none, usdt_trc20, binance_pay.' };
}

async function ensureProviderBalance(provider, neededCost, getBalance) {
  if (!neededCost || isNaN(neededCost) || neededCost <= 0) {
    return { ok: true, unknown: true, balance: null, shortfall: null, reason: 'Provider cost is unknown for this service, balance cannot be gated. Profit will be recorded as unknown.' };
  }
  if (!jitEnabled()) {
    return { ok: true, skipped: true, balance: null, shortfall: null, reason: 'JIT balance gate is disabled in settings.' };
  }
  let check;
  try {
    check = await getBalance();
  } catch (e) {
    return { ok: false, unknown: true, balance: null, shortfall: null, reason: 'Provider balance check failed: ' + e.message };
  }
  if (check.error || check.balance === undefined) {
    return { ok: false, unknown: true, balance: null, shortfall: null, reason: check.error || 'Provider balance check failed' };
  }
  const balance = parseFloat(check.balance);
  if (balance >= neededCost) {
    return { ok: true, balance, shortfall: 0, topup: null };
  }
  const shortfall = parseFloat((neededCost - balance).toFixed(6));
  const topup = attemptTopUp(provider, shortfall);
  if (topup.ok) {
    const recheck = await getBalance();
    if (!recheck.error && parseFloat(recheck.balance) >= neededCost) {
      return { ok: true, balance: parseFloat(recheck.balance), shortfall: 0, topup };
    }
    return { ok: false, balance: parseFloat(recheck.balance) || balance, shortfall, topup, reason: 'Top-up reported success but the provider balance is still short.' };
  }
  return { ok: false, balance, shortfall, topup, reason: 'Provider balance is short by $' + shortfall.toFixed(4) };
}

function jitStatus() {
  const providers = db.prepare("SELECT id, name, api_url, balance, currency, status, preset FROM providers ORDER BY id").all();
  return {
    enabled: jitEnabled(),
    min_float_usd: minFloatUsd(),
    topup_method: getSetting('jit_topup_method') || 'none',
    usdt_wallet_set: Boolean((getSetting('usdt_wallet_trc20') || '').trim()),
    usdt_network: getSetting('usdt_network') || 'TRC20',
    providers: providers.map(p => ({ id: p.id, name: p.name, balance: p.balance, currency: p.currency, status: p.status, preset: p.preset || null }))
  };
}

module.exports = {
  getSetting,
  jitEnabled,
  minFloatUsd,
  attemptTopUp,
  ensureProviderBalance,
  jitStatus
};
