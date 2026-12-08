// Phase 1 Security Pack — security headers on every response.
// CSP is permissive enough to never break the UI. The frontend is fully
// self-hosted — fonts are vendored woff2 files under /public/fonts (OFL),
// so no Google Fonts origin is allowlisted. If another external asset
// is ever added, its origin must be added to the matching directive here.
'use strict';

function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
  );
  next();
}

module.exports = { securityHeaders };
