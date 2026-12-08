// SECURITY: JWT_SECRET has NO fallback. If it is unset (or too short) the
// process throws at require-time and the server will not boot (fail-closed,
// same pattern as PippoChat's MONGODB_URI). Set a long random value in the
// Render dashboard: JWT_SECRET=<at least 32 random characters>.
// Rotating it invalidates every existing login token (users must log in again).
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.trim().length < 32) {
  throw new Error(
    'FATAL: JWT_SECRET env var is not set (or shorter than 32 characters). ' +
    'Set JWT_SECRET in the environment (Render dashboard > Environment) to a long random string, then restart. ' +
    'The server refuses to boot without it: a hardcoded/default secret would let anyone forge admin JWTs.'
  );
}

module.exports = {
  PORT: process.env.PORT || 3001,
  JWT_SECRET: JWT_SECRET.trim(),
  DEFAULT_BDT_RATE: 120.0,
  SITE_NAME: 'BoostPanel',
  SITE_TAGLINE: 'Bangladesh SMM Panel | Affordable SMM Services for Resellers'
};
