const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const dbPath = path.join(__dirname, 'boostpanel.db');
const db = new Database(dbPath);


db.pragma('journal_mode = WAL');

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      balance REAL DEFAULT 0.0,
      spent REAL DEFAULT 0.0,
      api_key TEXT UNIQUE,
      custom_rates TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      icon TEXT DEFAULT 'fas fa-cubes',
      sort_order INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY,
      category_id INTEGER,
      category_name TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'Default',
      rate REAL NOT NULL,
      min INTEGER DEFAULT 100,
      max INTEGER DEFAULT 10000,
      avg_time TEXT,
      desc TEXT,
      refill INTEGER DEFAULT 0,
      cancel INTEGER DEFAULT 0,
      provider_id INTEGER DEFAULT NULL,
      provider_service_id INTEGER DEFAULT NULL,
      provider_rate REAL DEFAULT NULL,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      service_id INTEGER NOT NULL,
      service_name TEXT NOT NULL,
      category_name TEXT,
      link TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      charge REAL NOT NULL,
      start_count INTEGER DEFAULT 0,
      remains INTEGER DEFAULT 0,
      status TEXT DEFAULT 'Pending',
      refill_status TEXT DEFAULT 'None',
      provider_id INTEGER DEFAULT NULL,
      provider_order_id INTEGER DEFAULT NULL,
      error_message TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      method TEXT NOT NULL,
      amount_usd REAL NOT NULL,
      amount_bdt REAL,
      transaction_id TEXT,
      sender_number TEXT,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      reference_id TEXT,
      status TEXT DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ticket_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      sender_role TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS providers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      api_url TEXT NOT NULL,
      api_key TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      balance REAL DEFAULT 0.0,
      currency TEXT DEFAULT 'USD',
      priority INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bot_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT DEFAULT 'instagram',
      username TEXT UNIQUE NOT NULL,
      password TEXT,
      session_id TEXT,
      csrftoken TEXT,
      ds_user_id TEXT,
      proxy TEXT,
      status TEXT DEFAULT 'active',
      total_followed INTEGER DEFAULT 0,
      last_used_at DATETIME,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- One row per on-chain txid ever accepted by crypto verification.
    -- Prevents the same Tron transaction from crediting two deposits.
    CREATE TABLE IF NOT EXISTS verified_txids (
      txid TEXT PRIMARY KEY,
      payment_id INTEGER NOT NULL,
      verified_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  
  try {
    db.prepare('ALTER TABLE orders ADD COLUMN error_message TEXT DEFAULT NULL').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE providers ADD COLUMN priority INTEGER DEFAULT 1').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE orders ADD COLUMN provider_cost REAL DEFAULT NULL').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE orders ADD COLUMN profit REAL DEFAULT NULL').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE orders ADD COLUMN hold_reason TEXT DEFAULT NULL').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE orders ADD COLUMN refill_id TEXT DEFAULT NULL').run();
  } catch (e) {}
  try {
    db.prepare("ALTER TABLE providers ADD COLUMN preset TEXT DEFAULT NULL").run();
  } catch (e) {}
  try {
    db.prepare("ALTER TABLE providers ADD COLUMN body_format TEXT DEFAULT 'form'").run();
  } catch (e) {}
  try {
    db.prepare("ALTER TABLE providers ADD COLUMN key_param TEXT DEFAULT 'key'").run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE providers ADD COLUMN supports_refill INTEGER DEFAULT 1').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE providers ADD COLUMN supports_cancel INTEGER DEFAULT 1').run();
  } catch (e) {}

  
  const defaultSettings = {
    site_name: 'BoostPanel',
    site_tagline: 'Bangladesh SMM Panel | Affordable SMM Services for Resellers',
    bdt_rate: '120.0',
    fulfillment_mode: 'live',
    whatsapp_number: '+8801864614704',
    telegram_channel: 'https://t.me/boostpanel',
    bkash_number: '01864614704 (Personal / Send Money)',
    nagad_number: '01864614704 (Personal / Send Money)',
    rocket_number: '01864614704 (Personal / Send Money)',
    binance_pay_id: '84729104 (USDT BEP20 / TRC20)',
    announcement: 'Welcome to BoostPanel! Facebook followers and Post Reactions are running ultra-fast with 0% drop rate! Add funds via bKash, Nagad & Crypto instantly.',
    jit_enabled: '1',
    jit_min_float_usd: '5',
    jit_topup_method: 'none',
    usdt_wallet_trc20: '',
    usdt_network: 'TRC20',
    trongrid_api_key: '',
    sslcommerz_enabled: '0',
    sslcommerz_store_id: '',
    bkash_pgw_enabled: '0',
    bkash_pgw_app_key: ''
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  
  // SECURITY: no hardcoded default credentials. The admin account is only
  // seeded when ADMIN_PASSWORD is set in the environment (min 8 chars);
  // otherwise NO admin user is created and the panel has no login until the
  // owner creates one. The demo account is only seeded when DEMO_PASSWORD is
  // set, and always with a $0.00 balance. Never print credentials at boot.
  const userCount = db.prepare('SELECT count(*) as count FROM users').get().count;
  if (userCount === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (adminPassword && adminPassword.length >= 8) {
      const adminPassHash = bcrypt.hashSync(adminPassword, 10);
      const adminApiKey = 'bp_admin_' + crypto.randomBytes(16).toString('hex');
      db.prepare(`
        INSERT INTO users (username, email, password_hash, role, balance, api_key)
        VALUES (?, ?, ?, 'admin', 0.00, ?)
      `).run('admin', 'admin@boostpanel.local', adminPassHash, adminApiKey);
      console.log('Seeded default admin user (password from ADMIN_PASSWORD env). Change it after first login.');
    } else {
      console.warn('WARNING: ADMIN_PASSWORD is not set (or shorter than 8 characters) — no default admin user was created. Set ADMIN_PASSWORD and restart, or create an admin user directly in the database.');
    }

    const demoPassword = process.env.DEMO_PASSWORD;
    if (demoPassword && demoPassword.length >= 8) {
      const demoPassHash = bcrypt.hashSync(demoPassword, 10);
      const demoApiKey = 'bp_demo_' + crypto.randomBytes(16).toString('hex');
      db.prepare(`
        INSERT INTO users (username, email, password_hash, role, balance, api_key)
        VALUES (?, ?, ?, 'user', 0.00, ?)
      `).run('demo', 'demo@boostpanel.local', demoPassHash, demoApiKey);
    }
  }

  
  const serviceCount = db.prepare('SELECT count(*) as count FROM services').get().count;
  if (serviceCount === 0) {
    const jsonPath = path.join(__dirname, 'boostpanel_services.json');
    if (fs.existsSync(jsonPath)) {
      const rawData = fs.readFileSync(jsonPath, 'utf8');
      try {
        const services = JSON.parse(rawData);
        console.log(`Seeding ${services.length} services into database...`);

        
        const categoryMap = new Map();
        const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name, icon) VALUES (?, ?)');
        const getCategory = db.prepare('SELECT id FROM categories WHERE name = ?');

        
        function getIconForCat(name) {
          const l = name.toLowerCase();
          if (l.includes('facebook')) return 'fab fa-facebook text-primary';
          if (l.includes('instagram')) return 'fab fa-instagram text-danger';
          if (l.includes('youtube')) return 'fab fa-youtube text-danger';
          if (l.includes('tiktok')) return 'fab fa-tiktok text-dark';
          if (l.includes('telegram')) return 'fab fa-telegram text-info';
          if (l.includes('twitter') || l.includes('x-')) return 'fab fa-twitter text-info';
          if (l.includes('whatsapp')) return 'fab fa-whatsapp text-success';
          if (l.includes('linkedin')) return 'fab fa-linkedin text-primary';
          if (l.includes('spotify')) return 'fab fa-spotify text-success';
          return 'fas fa-rocket text-primary';
        }

        const insertService = db.prepare(`
          INSERT OR REPLACE INTO services 
          (id, category_id, category_name, name, type, rate, min, max, avg_time, desc, refill, cancel)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const seedTx = db.transaction((items) => {
          for (const s of items) {
            let catId = categoryMap.get(s.category);
            if (!catId) {
              insertCategory.run(s.category, getIconForCat(s.category));
              const row = getCategory.get(s.category);
              catId = row ? row.id : 1;
              categoryMap.set(s.category, catId);
            }

            insertService.run(
              s.service,
              catId,
              s.category,
              s.name,
              'Default',
              s.rate,
              s.min,
              s.max,
              s.avg_time || '',
              s.desc || '',
              s.refill ? 1 : 0,
              s.cancel ? 1 : 0
            );
          }
        });

        seedTx(services);
        console.log(`Successfully seeded ${services.length} services.`);
      } catch (err) {
        console.error('Error seeding services:', err);
      }
    }
  }
}

initDb();

module.exports = db;
