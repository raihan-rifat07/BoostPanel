const db = require('../database');

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function getGatewayStatus() {
  return {
    sslcommerz: { enabled: getSetting('sslcommerz_enabled') === '1', configured: Boolean((getSetting('sslcommerz_store_id') || '').trim()) },
    bkash_pgw: { enabled: getSetting('bkash_pgw_enabled') === '1', configured: Boolean((getSetting('bkash_pgw_app_key') || '').trim()) },
    usdt: { configured: Boolean((getSetting('usdt_wallet_trc20') || '').trim()), network: getSetting('usdt_network') || 'TRC20', wallet: (getSetting('usdt_wallet_trc20') || '').trim() }
  };
}

function initiateSslCommerz(amountUsd, tranId) {
  const status = getGatewayStatus().sslcommerz;
  if (!status.enabled) return { ok: false, reason: 'sslcommerz_disabled', detail: 'SSLCommerz is disabled. Enable it in Admin settings first.' };
  if (!status.configured) return { ok: false, reason: 'sslcommerz_not_configured', detail: 'SSLCommerz store ID is not set. Enter the store ID and store password in Admin settings. No merchant credential is bundled with this panel.' };
  return { ok: false, reason: 'sslcommerz_not_implemented', detail: 'SSLCommerz credentials are set, but the hosted-checkout redirect flow is not implemented yet. See docs/payments.md for the exact init call to wire in.' };
}

function initiateBkashPgw(amountBdt, invoiceNo) {
  const status = getGatewayStatus().bkash_pgw;
  if (!status.enabled) return { ok: false, reason: 'bkash_pgw_disabled', detail: 'bKash PGW is disabled. Enable it in Admin settings first.' };
  if (!status.configured) return { ok: false, reason: 'bkash_pgw_not_configured', detail: 'bKash PGW app key is not set. Enter the app key, app secret, username and password in Admin settings. No merchant credential is bundled with this panel.' };
  return { ok: false, reason: 'bkash_pgw_not_implemented', detail: 'bKash PGW credentials are set, but the tokenized-checkout flow is not implemented yet. See docs/payments.md for the exact grant-token and create-payment calls to wire in.' };
}

const B58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58ToHex(str) {
  let num = 0n;
  for (const ch of str) {
    const idx = B58_ALPHABET.indexOf(ch);
    if (idx < 0) return null;
    num = num * 58n + BigInt(idx);
  }
  let hex = num.toString(16);
  if (hex.length % 2 === 1) hex = '0' + hex;
  let leading = 0;
  for (const ch of str) {
    if (ch === '1') leading++;
    else break;
  }
  return '00'.repeat(leading) + hex;
}

function tronAddressToHex(address) {
  if (!address) return null;
  if (/^[0-9a-fA-F]{42}$/.test(address)) return address.toLowerCase();
  if (!address.startsWith('T') || address.length !== 34) return null;
  const hex = base58ToHex(address);
  if (!hex) return null;
  return hex.slice(0, -8).toLowerCase();
}

// USDT (TRC20) contract on Tron mainnet. Only transfers calling THIS contract
// count as USDT deposits — any other TRC20 token is rejected.
const USDT_CONTRACT_ADDRESS = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const USDT_CONTRACT_HEX = tronAddressToHex(USDT_CONTRACT_ADDRESS);
// transfer(address,uint256) function selector.
const TRANSFER_SELECTOR = 'a9059cbb';

async function verifyTronTransaction(txid, expectedWallet, expectedAmountUsd) {
  const apiKey = (getSetting('trongrid_api_key') || '').trim();
  if (!apiKey) {
    return { verified: false, reason: 'trongrid_not_configured', detail: 'No TronGrid API key is set. Admin must verify this deposit manually, or set trongrid_api_key in settings for automatic checks.' };
  }
  if (!txid || !/^[0-9a-fA-F]{64}$/.test(txid.trim())) {
    return { verified: false, reason: 'invalid_txid', detail: 'Transaction id must be a 64-character hex string.' };
  }
  // Fail closed when the panel deposit wallet is not configured: without it
  // the recipient check below would be skipped and ANY transfer would verify.
  const expectedHex = tronAddressToHex(expectedWallet);
  if (!expectedHex) {
    return { verified: false, reason: 'deposit_wallet_not_configured', detail: 'No USDT deposit wallet is configured in settings, so on-chain verification cannot check the recipient. Set usdt_wallet_trc20 first.' };
  }
  let res;
  try {
    res = await fetch('https://api.trongrid.io/v1/transactions/' + txid.trim(), {
      signal: AbortSignal.timeout(15000),
      headers: { 'TRON-PRO-API-KEY': apiKey, 'Accept': 'application/json' }
    });
  } catch (e) {
    return { verified: false, reason: 'trongrid_unreachable', detail: 'TronGrid could not be reached: ' + e.message };
  }
  if (!res.ok) {
    return { verified: false, reason: 'transaction_not_found', detail: 'TronGrid returned HTTP ' + res.status + ' for this transaction id.' };
  }
  let data;
  try {
    data = await res.json();
  } catch (e) {
    return { verified: false, reason: 'invalid_response', detail: 'TronGrid returned a response that could not be parsed.' };
  }
  const tx = data && data.data ? data.data[0] : null;
  if (!tx) return { verified: false, reason: 'transaction_not_found', detail: 'No transaction data returned for this id.' };
  const receipt = tx.ret && tx.ret[0] ? tx.ret[0] : {};
  if (receipt.contractRet !== 'SUCCESS') {
    return { verified: false, reason: 'transaction_failed', detail: 'On-chain status is ' + (receipt.contractRet || 'unknown') + ', not SUCCESS.' };
  }
  const contracts = (tx.raw_data && tx.raw_data.contract) || [];
  const transfer = contracts.find(c => c && c.type === 'TransferContract');
  if (transfer) {
    // SECURITY: deposits are USDT-only. A plain TRX transfer must NEVER verify
    // a USDT deposit — previously the recipient was checked but the AMOUNT was
    // not, so a $0.01 TRX transfer could credit a $100 USDT deposit.
    return { verified: false, reason: 'trx_not_accepted', detail: 'This is a plain TRX transfer. Deposits must be USDT (TRC20) sent to the panel USDT wallet.' };
  }
  const trigger = contracts.find(c => c && c.type === 'TriggerSmartContract');
  if (trigger) {
    const value = trigger.parameter && trigger.parameter.value ? trigger.parameter.value : {};
    // SECURITY: the called contract MUST be the real USDT contract. Without
    // this check any worthless TRC20 token transfer would verify as "USDT".
    const contractHex = (value.contract_address || '').toLowerCase();
    if (!contractHex || contractHex !== USDT_CONTRACT_HEX) {
      return { verified: false, reason: 'wrong_token_contract', detail: 'This transaction does not call the USDT (TRC20) contract.' };
    }
    const dataHex = value.data || '';
    // Must be a transfer(address,uint256) call with both args present.
    if (dataHex.length < 136 || dataHex.slice(0, 8).toLowerCase() !== TRANSFER_SELECTOR) {
      return { verified: false, reason: 'unsupported_contract', detail: 'This contract call is not a USDT transfer(address,uint256).' };
    }
    // Address arg: last 20 bytes of the first 32-byte word (hex chars 32..71).
    const toHex = ('41' + dataHex.slice(32, 72)).toLowerCase();
    if (toHex !== expectedHex) {
      return { verified: false, reason: 'wrong_recipient', detail: 'This token transfer was sent to a different wallet, not the panel deposit wallet.' };
    }
    // Amount arg: second 32-byte word (hex chars 72..135), 6 decimals.
    let amountUsdt = null;
    try { amountUsdt = Number(BigInt('0x' + dataHex.slice(72, 136))) / 1000000; } catch (e) { amountUsdt = null; }
    if (amountUsdt === null || !Number.isFinite(amountUsdt)) {
      return { verified: false, reason: 'amount_unparsable', detail: 'The on-chain USDT amount could not be read from this transaction.' };
    }
    if (expectedAmountUsd !== null && expectedAmountUsd !== undefined && amountUsdt + 0.000001 < parseFloat(expectedAmountUsd)) {
      return { verified: false, reason: 'amount_too_low', detail: 'On-chain USDT amount ' + amountUsdt + ' is less than the submitted ' + expectedAmountUsd + '.' };
    }
    return { verified: true, amount: amountUsdt, currency: 'USDT', detail: 'On-chain USDT (TRC20) transfer confirmed.' };
  }
  return { verified: false, reason: 'unsupported_contract', detail: 'This transaction is neither a TRX transfer nor a TRC20 token transfer.' };
}

module.exports = {
  getSetting,
  getGatewayStatus,
  initiateSslCommerz,
  initiateBkashPgw,
  tronAddressToHex,
  verifyTronTransaction
};
