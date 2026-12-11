const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { PORT } = require('./config');
const db = require('./database');
const { securityHeaders } = require('./lib/securityHeaders');
const { generalLimiter } = require('./lib/rateLimit');

const app = express();

// Render terminates TLS and proxies; trust X-Forwarded-For so req.ip is the
// real client IP (rate limiting depends on it).
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(securityHeaders);

// CORS: allowlist for the panel itself (own origins + localhost dev).
// EXCEPTION: /api, /api/v1, /api/v2 stay allow-all — that is the public
// reseller API, key-authenticated and documented for third-party child
// panels/scripts; CORS does not protect it (non-browser callers ignore it)
// and the API key + rate limits are the real access control.
// Set CORS_ORIGINS (comma-separated) to the live Render URL when known.
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
allowedOrigins.push('http://localhost:3001', 'http://127.0.0.1:3001');

app.use(cors((req, callback) => {
  const p = req.path || '';
  if (p === '/api' || p.startsWith('/api/')) {
    return callback(null, { origin: true });
  }
  callback(null, { origin: allowedOrigins, credentials: true });
}));

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
// Express 5 leaves req.body undefined for non-JSON requests; route handlers
// destructure it, so normalise to {} to avoid 500s on malformed calls.
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== 'object') req.body = {};
  next();
});
app.use(cookieParser());


app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});


app.use(express.static(path.join(__dirname, 'public')));

// Phase 1 Security Pack: general rate limit, 120 req/min/IP. Mounted after
// static so static assets (and /robots.txt + /llms.txt) are not counted.
// No /health endpoint exists in this project, so there is nothing to exclude.
app.use(generalLimiter);


// SECURITY: allowlist only. Only keys the public frontend actually needs are
// returned. Secrets and owner payment details must NEVER come from this
// endpoint: *_api_key, *_app_key, *_store_id, *_secret, and the payment
// numbers/wallet are excluded. Payment numbers are served separately by
// /public-api/payment-methods (public by design — users need them to deposit).
// Admin reads/writes the full settings table via /admin/settings (admin-only).
const PUBLIC_SETTINGS_KEYS = [
  'site_name',
  'site_tagline',
  'bdt_rate',
  'announcement',
  'whatsapp_number',
  'telegram_channel',
  'fulfillment_mode',
  'usdt_network'
];

app.get('/public-api/settings', (req, res) => {
  try {
    const placeholders = PUBLIC_SETTINGS_KEYS.map(() => '?').join(',');
    const rows = db.prepare(`SELECT key, value FROM settings WHERE key IN (${placeholders})`).all(...PUBLIC_SETTINGS_KEYS);
    const settings = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load public settings' });
  }
});

app.get('/public-api/services', (req, res) => {
  try {
    const { category, search } = req.query;
    let query = "SELECT id, category_name, name, rate, min, max, avg_time, desc, refill FROM services WHERE status = 'active'";
    const params = [];

    if (typeof category === 'string' && category && category !== 'All') {
      query += ' AND category_name = ?';
      params.push(category);
    }

    if (typeof search === 'string' && search) {
      query += " AND (name LIKE ? ESCAPE '\\' OR id LIKE ? ESCAPE '\\' OR desc LIKE ? ESCAPE '\\')";
      const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      params.push(like, like, like);
    }

    query += ' ORDER BY category_name, id';
    const services = db.prepare(query).all(...params);

    const bdtRateSetting = db.prepare("SELECT value FROM settings WHERE key = 'bdt_rate'").get();
    const bdtRate = parseFloat(bdtRateSetting ? bdtRateSetting.value : '120.0');

    const formatted = services.map(s => ({
      ...s,
      rate_bdt: (s.rate * bdtRate).toFixed(3)
    }));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load public services' });
  }
});

app.get('/public-api/payment-methods', (req, res) => {
  try {
    const rows = db.prepare("SELECT key, value FROM settings WHERE key IN ('bkash_number', 'nagad_number', 'rocket_number', 'binance_pay_id', 'usdt_wallet_trc20', 'usdt_network')").all();
    const settings = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json({
      methods: [
        { id: 'bkash', label: 'bKash (Send Money)', number: settings.bkash_number || '' },
        { id: 'nagad', label: 'Nagad (Send Money)', number: settings.nagad_number || '' },
        { id: 'rocket', label: 'Rocket', number: settings.rocket_number || '' },
        { id: 'binance_pay', label: 'Binance Pay (USDT)', number: settings.binance_pay_id || '' },
        { id: 'usdt_trc20', label: 'USDT (TRC20)', wallet: settings.usdt_wallet_trc20 || '', network: settings.usdt_network || 'TRC20' }
      ]
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load payment methods' });
  }
});

app.get('/public-api/categories', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT DISTINCT category_name as name, COUNT(id) as count 
      FROM services 
      WHERE status = 'active' 
      GROUP BY category_name 
      ORDER BY count DESC
    `).all();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

// Public panel stats — real counts straight from the database, never from
// settings and never invented. The home page shows "—" until this loads.
app.get('/public-api/stats', (req, res) => {
  try {
    const users = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
    const orders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
    const services = db.prepare("SELECT COUNT(*) as c FROM services WHERE status = 'active'").get().c;
    res.json({ users, orders, services });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load stats' });
  }
});


const authRouter = require('./routes/auth').router;
const apiV2Router = require('./routes/api_v2');
const userRouter = require('./routes/user');
const adminRouter = require('./routes/admin');

app.use('/auth', authRouter);
app.use('/api/v2', apiV2Router);
app.use('/api/v1', apiV2Router); 
app.use('/api', apiV2Router); 
app.use('/user', userRouter);
app.use('/admin', adminRouter);


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/services', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'services.html'));
});

app.get('/api-docs', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'api-docs.html'));
});

app.get('/terms', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'terms.html'));
});

app.get('/faq', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'faq.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/order', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'order.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/forgot-password', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'forgot-password.html'));
});

app.get('/support', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'support.html'));
});

app.get('/privacy', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacy.html'));
});

// No standalone /funds page: deposits live in the dashboard's Add Funds view.
app.get('/funds', (req, res) => {
  res.redirect('/dashboard#add-funds');
});

app.get('/signup', (req, res) => {
  res.redirect('/register');
});

// JSON 404 + error handler: never leak Express' default HTML stack traces.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.use((err, req, res, next) => {
  const status = err && (err.status || err.statusCode);
  if (status === 400 || status === 413) {
    return res.status(status).json({ error: status === 413 ? 'Request body too large' : 'Invalid request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const { startOrderWorker } = require('./orderWorker');


if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  ✦ BoostPanel SMM Panel Platform V3.0`);
    console.log(`  ✦ Server running at http://localhost:${PORT}`);
    console.log(`  ✦ Standard SMM API v2: http://localhost:${PORT}/api/v2`);
    console.log(`=======================================================`);
    startOrderWorker();
  });
}

module.exports = app;
