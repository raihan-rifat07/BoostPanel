// Phase 1 Security Pack — tiny in-memory per-IP rate limiter (no new dependency).
// Fixed window. 429 + Retry-After when exceeded. `trust proxy` must be enabled
// in server.js so req.ip is the real client IP behind Render's proxy.
'use strict';

function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map(); // ip -> { count, resetAt }
  // Sweep stale entries so the map cannot grow forever. unref() so it never
  // keeps the process (or the test runner) alive on its own.
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (now >= entry.resetAt) hits.delete(ip);
    }
  }, Math.max(windowMs, 60000));
  if (typeof sweep.unref === 'function') sweep.unref();

  return function rateLimiter(req, res, next) {
    const ip = req.ip || (req.socket && req.socket.remoteAddress) || 'unknown';
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;
    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    res.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));
    if (entry.count > max) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      return res.status(429).json({ error: message || 'Too many requests. Please slow down and try again later.' });
    }
    next();
  };
}

// General API: 120 req/min/IP.
const generalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Too many requests. Please slow down and try again later.'
});

// Heavy/costly endpoints (login, register, order placement, deposits):
// 30 req/min/IP.
const heavyLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many requests. Please wait a minute and try again.'
});

// /api/v2 (and /api/v1, /api) is one route with an `action` param. Money and
// provider calls (add / refill / cancel) get the heavy limit; reads stay on
// the general limit.
function apiV2ActionLimiter(req, res, next) {
  const action = String((req.body && req.body.action) || req.query.action || '').toLowerCase();
  if (action === 'add' || action === 'refill' || action === 'cancel') {
    return heavyLimiter(req, res, next);
  }
  next();
}

module.exports = { createRateLimiter, generalLimiter, heavyLimiter, apiV2ActionLimiter };
