<!-- ==================== HEADER ==================== -->

<p align="center">
  <img src="docs/logo.svg" width="120" height="120" alt="BoostPanel logo">
</p>

<h1 align="center">⚡ BoostPanel</h1>

<p align="center">
  <strong>Enterprise SMM Panel Platform &amp; Universal API Hub</strong>
</p>

<p align="center">
  High-performance, self-hosted Social Media Marketing (SMM) reseller platform &amp; direct delivery engine.
  <br>
  Built with Node.js, Express, and SQLite. Web dashboard, universal SMM API v2, MCP server for AI agents, and a native Rust gateway.
</p>

<p align="center">
  <a href="https://github.com/raihan-rifat07/BoostPanel">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
  <a href="http://localhost:3001">
    <img src="https://img.shields.io/badge/Local-Demo-46A758?style=for-the-badge" alt="Local Demo">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/stars/raihan-rifat07/BoostPanel?style=for-the-badge&logo=github&label=Stars" alt="Stars">
  <img src="https://img.shields.io/github/forks/raihan-rifat07/BoostPanel?style=for-the-badge&logo=github&label=Forks" alt="Forks">
  <img src="https://img.shields.io/github/issues/raihan-rifat07/BoostPanel?style=for-the-badge&label=Issues" alt="Issues">
  <img src="https://img.shields.io/github/last-commit/raihan-rifat07/BoostPanel?style=for-the-badge&label=Last Commit" alt="Last Commit">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#deployment">Deployment</a>
</p>

---

## Screenshots

Home — desktop (glass rail + mono-ink hero) and mobile (floating glass
header + bottom tab bar, hamburger menu, real WhatsApp / Telegram buttons):

![BoostPanel home — desktop](docs/screenshots/desktop-home.png)

![BoostPanel home — desktop, scrolled](docs/screenshots/desktop-scrolled.png)

| Mobile home | Glass drawer | New order (mobile) |
| --- | --- | --- |
| ![BoostPanel home — mobile](docs/screenshots/mobile-home.png) | ![BoostPanel glass drawer — mobile](docs/screenshots/mobile-drawer.png) | ![BoostPanel new order — mobile](docs/screenshots/mobile-order.png) |

To see it live, run the panel locally and open the dashboard:

```text
http://localhost:3001/dashboard
```

## Overview

**BoostPanel V3.0** is an open-source, full-stack **Social Media Marketing (SMM) Reseller Platform and API Gateway**. Reconstructed using advanced **Reverse Engineering (REA)** principles, it delivers a turnkey solution to run your own wholesale SMM reseller business or private social growth agency.

Whether you want to connect to global wholesale SMM providers (Ezkify, JustAnotherPanel, Peakerr) or deliver orders directly via internal bot pools, this platform is production-ready out of the box.

### Project Highlights

| Component | Technology |
|---|---|
| Backend | Node.js + Express 5 |
| Frontend | HTML, CSS, Vanilla JavaScript (iOS-styled) |
| Database | SQLite (better-sqlite3, WAL) |
| Authentication | JWT (fail-closed, no default secret) |
| Session Management | Cookie + JWT, API keys per user |
| Order Engine | Background worker, 5s cycle, live provider dispatch only |
| Catalog Source | 1,034 pre-configured services, seeded from `boostpanel_services.json` |
| AI Agents | Native MCP server (OpenSMM protocol) |
| High-Performance Gateway | Native Rust gateway (Tokio + Axum) |
| Deployment | Docker, PM2, Nginx |

## What's New — smmrx.bond UI Rebuild (Dec 2026)

The public storefront was rebuilt from the author's own live panel at
`smmrx.bond` (public pages only — nothing behind the login wall was copied
or guessed). What changed:

- **New pages:** `/order` (platform tiles, live search, category pills with
  real service counts, BDT charge calculator, Bangla service-terms modal),
  `/login`, `/register`, `/forgot-password`, `/support`, `/privacy`.
  Home was rebuilt to the live structure: mono-ink hero, frosted stats bar
  fed by `GET /public-api/stats` (real DB counts — users, orders, active
  services — never invented numbers), platform cards, How It Works, FAQ.
- **Premium glass:** fixed glass rail (256px) + header (64px), liquid-glass
  cards with `backdrop-filter: blur(24px) saturate(180%)`, translucent
  borders, sheen and glow. Mobile header and bottom tab bar are floating
  glass pills (12px inset, radius 22px); the mobile drawer opens from a
  hamburger button in the header.
- **Real brand logos:** floating WhatsApp / Telegram buttons and footer
  icons now use the official brand glyphs (inline SVG, no CDN). The BDT /
  moon header controls no longer overlap on mobile.
- **Self-hosted fonts:** Plus Jakarta Sans + JetBrains Mono are vendored
  under `public/fonts/` — no Google Fonts request, no external font origin
  in the CSP.
- **Honest gaps:** OTP / forgot-password backend and Google OAuth do not
  exist yet — the pages say so instead of faking a flow. The login-wall
  interior (orders, funds, affiliate, API keys) was not visible publicly
  and was not guessed.
- **Round 8–9 polish:** desktop sidebar + header are floating glass
  pills too (12px inset), with a stronger ambient wash so the glass tint
  is visible; Moe-style shine sweep on the black hero card and the
  active sidebar pill; order platform pills use the real brand logos
  (12 platforms); the AI-looking coloured top line on platform cards
  was removed.

## Features

### Panel & Dashboard

- iOS-styled web dashboard with services catalog, orders, payments, and tickets.
- Admin panel: stats, orders, profit view, users, payments, providers, settings, bot accounts.
- Public storefront pages: home, order, services, API docs, terms, privacy, FAQ, login, register, forgot-password, support.
- Manual deposits with admin verification (bKash, Nagad, Rocket, USDT TRC20).
- Support tickets with admin replies.
- Mass-order placement and drip-feed orders (`runs` / `interval`).

### Orders & Fulfillment

- Smart multi-provider failover: routes orders across priority wholesale APIs with automated retries and auto-refunds.
- Orders only become Completed when the upstream provider reports them Completed — there is no simulation mode.
- JIT middleman flow: customer payment triggers a provider balance check and, when needed, a JIT top-up before forwarding (see [JIT middleman flow & profit](#-jit-middleman-flow--profit)).
- Per-order `provider_cost` and `profit = customer_charge - provider_cost` tracking (profit is `NULL` / unknown when the provider cost is unknown — never a made-up number).
- 30-day refill support for eligible orders, with live refill-status queries.
- Cancel pending orders with automatic wallet refund.

### Universal SMM API v2

- 100% compatible with SmartPanel, PerfectPanel, and RentalPanel child panels (`/api/v2`, `/api/v1`, `/api`).
- Actions: `services`, `balance`, `add`, `status` (single + batch up to 100), `refill`, `refill_status`, `cancel`.
- API keys per user, regenerable from the account.

### AI Agents (MCP Server)

- Native Model Context Protocol (MCP) server built on the open [OpenSMM Protocol](https://github.com/opensmm-protocol/mcp-server).
- Lets LLM-based agents (Claude, Cursor, Antigravity, OpenAI Assistants, LangChain) discover, quote, order, and monitor SMM services programmatically.
- Combined REST (`/v0`) + MCP Streamable HTTP (`/mcp`) gateway on port 3100.

### Rust Gateway

- Native Rust gateway in `rust_engine/` (Tokio, Axum, Reqwest) serving `/api/v2` actions at native speed with negligible RAM overhead.
- Resilient async failover dispatch to upstream wholesale APIs.

### Payments

- Local Bangladeshi + global payments: bKash, Nagad, Rocket, and Binance Pay (USDT TRC20/BEP20).
- Automated transaction tracking; USDT verification via TronGrid API key when configured (otherwise reports "not configured" and never auto-approves).
- SSLCommerz / bKash PGW config hooks + setup docs in `docs/payments.md`. No merchant key is bundled — the gateway stays disabled until the admin enters real credentials.

### SDKs

- Tri-language official SDK suite in `sdk/`: PHP, Node.js (with TypeScript definitions), and Python — all zero-dependency.

## Architecture

```mermaid
flowchart TD
    U[Browser / Child Panel / AI Agent] --> F[Static Frontend]
    U --> API[Express Application]
    F --> API

    API --> AUTH[Auth / JWT]
    API --> DB[(SQLite)]
    API --> V2[SMM API v2]
    API --> WORKER[Order Worker - 5s cycle]

    V2 --> DB
    WORKER --> PROV[Multi-Provider Failover Router]
    PROV --> UP[Upstream Wholesale APIs]
    WORKER --> JIT[JIT Top-up]

    API --> MCP[OpenSMM MCP Server - Port 3100]
    API --> RUST[Rust Gateway - Port 3002]
    RUST --> UP
```

### Request Lifecycle

1. The frontend or a child panel calls the Express backend (dashboard routes, `/user`, `/admin`, or `/api/v2`).
2. Orders are stored in SQLite with status `Pending`.
3. The background order worker picks up pending orders every 5 seconds.
4. Before forwarding, the panel checks the upstream provider balance; if it does not cover the estimated cost, a JIT top-up is attempted.
5. If top-up is not configured or fails, the order is **held** (not completed, not faked) until the admin releases or refunds it.
6. Order status is synced from the provider; only the provider's report marks an order Completed.

## API Reference

**Base URL (local)**

```text
http://localhost:3001
```

### Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/public-api/settings` | Public site settings (allowlisted keys only) |
| `GET` | `/public-api/services` | Active services, with BDT rates |
| `GET` | `/public-api/categories` | Service categories with counts |
| `GET` | `/public-api/payment-methods` | Public deposit methods and numbers/wallets |

### Pages

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Storefront home |
| `GET` | `/order` | New order (platform tiles, live search, BDT calculator) |
| `GET` | `/services` | Public services catalog |
| `GET` | `/login` | Sign in |
| `GET` | `/register` | Create account |
| `GET` | `/forgot-password` | Password reset (contact support — no OTP backend yet) |
| `GET` | `/support` | Support channels |
| `GET` | `/privacy` | Privacy policy |
| `GET` | `/dashboard` | Customer / admin dashboard |
| `GET` | `/api-docs` | API documentation page |
| `GET` | `/terms` | Terms of Service |
| `GET` | `/faq` | FAQ |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Create account |
| `POST` | `/auth/login` | Sign in, returns JWT |
| `GET` | `/auth/me` | Current user |
| `POST` | `/auth/api-key/regenerate` | Regenerate personal API key |
| `POST` | `/auth/logout` | Sign out |

### Customer

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/user/stats` | Account stats |
| `GET` | `/user/services` | Services for ordering |
| `GET` | `/user/categories` | Service categories |
| `POST` | `/user/orders/new` | Place a single order |
| `POST` | `/user/orders/mass` | Place mass orders |
| `GET` | `/user/orders` | Order history |
| `POST` | `/user/orders/:id/refill` | Request a refill |
| `GET` | `/user/payments/methods` | Deposit methods |
| `POST` | `/user/payments/deposit` | Submit a manual deposit |
| `GET` | `/user/payments` | Payment history |
| `GET / POST` | `/user/tickets` | Support tickets |

### Admin

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/stats` | Dashboard stats |
| `GET` | `/admin/orders` | All orders |
| `GET` | `/admin/profit` | Profit view (`customer_charge - provider_cost`) |
| `GET` | `/admin/jit/status` | JIT top-up status |
| `GET` | `/admin/services` | Manage services |
| `GET` | `/admin/users` | Manage users |
| `GET` | `/admin/payments` | Verify deposits |
| `GET` | `/admin/tickets` | Support tickets |
| `GET` | `/admin/providers` | Upstream providers + presets |
| `GET` | `/admin/fulfillment-status` | Fulfillment overview |
| `GET` | `/admin/settings` | Panel settings |
| `GET` | `/admin/bot-accounts` | Direct-delivery bot accounts |

### Universal SMM Reseller API v2

The built-in API allows child panels, agencies, and scripts to place orders, check balances, and fetch live service lists.

- `POST /api/v2`
- `GET  /api/v2` (query strings supported)

Also available at `/api/v1` and `/api`.

| Action | Parameters | Description |
|---|---|---|
| `services` | `key` | Returns 1,034 services with IDs, rates, min/max limits, refill & cancel flags |
| `balance` | `key` | Returns user account balance and currency (`USD`) |
| `add` | `key`, `service`, `link`, `quantity` | Places single order, drip-feed (`runs`/`interval`), or custom comments |
| `status` | `key`, `order` | Returns status, start count, remains, and charge for 1 order |
| `status` | `key`, `orders=1,2,3` | Batch order status lookup for up to 100 orders |
| `refill` | `key`, `order` or `orders` | Triggers automated 30-day refill |
| `refill_status` | `key`, `refill` or `refills` | Queries live status of refill requests |
| `cancel` | `key`, `orders=1,2,3` | Cancels pending orders and refunds wallet balance automatically |

### MCP Tools (AI Agents)

| MCP Tool | Type | Description |
|---|---|---|
| `search_services` | Read | Search catalog by keyword, platform, or objective |
| `compare_offers` | Read | Compare multiple provider offers, unit prices, and gateway-measured quality |
| `get_service` | Read | Get detailed specs: rate, min/max limits, refill and cancellation flags |
| `get_quote` | Read | Generates a cryptographically idempotent quote with guaranteed pricing |
| `create_order` | Action | Executes an order from a valid quote with full idempotency protection |
| `get_order_status` | Read | Polls live order execution progress, start counts, and remaining amounts |
| `cancel_order` | Action | Cancels in-flight orders with automatic wallet/escrow refund |
| `request_refill` | Action | Triggers guaranteed 30-day refills for eligible completed orders |
| `list_providers` | Read | Lists active upstream providers with gateway-measured reliability metrics |

#### Connecting to Claude Desktop / Cursor

Add the following to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "boostpanel": {
      "command": "node",
      "args": ["/absolute/path/to/boostpanel/mcp_server/dist/adapters/inbound/mcp/server.js"],
      "env": {
        "OPENSMM_SMM_V2_BASE_URL": "http://localhost:3001/api/v2",
        "OPENSMM_SMM_V2_API_KEY": "YOUR_ADMIN_API_KEY",
        "OPENSMM_ALLOW_PRIVATE_ENDPOINTS": "1"
      }
    }
  }
}
```

#### Running the MCP Gateway

```bash
# 1. Run MCP server over stdio for LLMs:
npm run mcp

# 2. Run combined REST (/v0) + MCP Streamable HTTP (/mcp) Gateway on Port 3100:
npm run mcp:gateway
```

### Rust Gateway

```bash
# Build release binary
npm run rust:build

# Launch the Rust Gateway daemon on Port 3002
npm run rust:gateway
```

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js 20 | Backend runtime |
| Express 5 | HTTP framework |
| better-sqlite3 | SQLite database (WAL) |
| JWT + bcryptjs | Authentication |
| HTML5 / CSS3 | Frontend structure and styling |
| Vanilla JavaScript | Frontend logic |
| Rust (Tokio + Axum) | High-performance API gateway |
| TypeScript | MCP server |
| Docker / PM2 / Nginx | Production deployment |

## Installation

### Requirements

- Node.js v18+ or v20+
- Git

### 1. Clone & Install

```bash
git clone https://github.com/raihan-rifat07/BoostPanel.git
cd BoostPanel
npm install
```

### 2. Set the Required Secret

The server **will not boot** without a `JWT_SECRET` of at least 32 characters — there is no default or fallback value. Set it before starting:

```bash
# Linux / macOS
export JWT_SECRET="$(openssl rand -hex 32)"

# Windows PowerShell
$env:JWT_SECRET = -join ((48..57) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

### 3. Start the Server

```bash
npm start
```

The server will start listening at **`http://localhost:3001`**.

### 4. First Admin Account (no default password)

There is **no default admin/demo login**. On first boot with an empty
database, an `admin` account is created **only** when `ADMIN_PASSWORD`
is set (min 8 chars, balance $0.00); a `demo` account only when
`DEMO_PASSWORD` is set (also $0.00). Without those env vars, no admin
account exists at all — set `ADMIN_PASSWORD` and restart, or create an
admin user directly in the database.

> **Change the admin password after first login.** Old default passwords
> from earlier versions no longer work and must not be reused.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | *(none — required)* | JWT signing secret, at least 32 characters. The server refuses to boot without it. |
| `ADMIN_PASSWORD` | *(none)* | First-boot admin password (min 8 chars). No admin account is created without it. |
| `DEMO_PASSWORD` | *(none)* | First-boot demo account password. No demo account is created without it. |
| `PORT` | `3001` | Application port |
| `CORS_ORIGINS` | *(empty)* | Comma-separated extra allowed origins for the dashboard (localhost is always allowed) |
| `NODE_ENV` | — | Set to `production` in deployment |

### Example Configuration

```env
JWT_SECRET=replace-with-at-least-32-random-characters
PORT=3001
```

> **Production:** Always use a strong, randomly generated `JWT_SECRET`. Rotating it invalidates every existing login token (users must log in again).

## Project Structure

```text
BoostPanel/
├── server.js                  # Express entrypoint, public API + pages
├── config.js                  # PORT, JWT_SECRET (fail-closed), defaults
├── database.js                # SQLite setup + service catalog seeding
├── providerService.js         # Multi-provider failover router
├── orderWorker.js             # Background order worker (5s cycle)
├── boostpanel_services.json   # 1,034-service seed catalog
├── package.json
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── ecosystem.config.js        # PM2 cluster config
├── mcp_config.example.json
├── docs/
│   ├── logo.svg               # README header logo (brand rocket)
│   └── screenshots/           # README screenshots (desktop + mobile)
├── engine/
│   ├── accountManager.js      # Direct-delivery bot accounts
│   ├── directFulfillment.js
│   └── instagramEngine.js     # Reverse-engineered Instagram client
├── lib/
│   ├── jit.js
│   ├── payments.js
│   ├── rateLimit.js
│   └── securityHeaders.js
├── routes/
│   ├── admin.js
│   ├── api_v2.js
│   ├── auth.js
│   └── user.js
├── mcp_server/                # OpenSMM MCP server (TypeScript, src/ + test/)
├── rust_engine/               # Native Rust gateway (Tokio + Axum, src/)
├── sdk/
│   ├── node/                  # Node.js SDK + TypeScript definitions
│   ├── php/                   # PHP SDKs (Api + BoostPanelClient)
│   ├── python/                # Python SDK
│   └── examples/
├── public/
│   ├── index.html             # Storefront home
│   ├── order.html             # New order (platform tiles + logos)
│   ├── login.html / register.html / forgot-password.html
│   ├── support.html / privacy.html
│   ├── dashboard.html
│   ├── services.html
│   ├── api-docs.html
│   ├── terms.html
│   ├── faq.html
│   ├── css/style.css          # Glass UI (blur 24px, floating bars, Moe shine)
│   ├── fonts/                 # Self-hosted Plus Jakarta Sans + JetBrains Mono
│   ├── js/
│   │   ├── app.js             # Theme, currency, drawer, floating widget
│   │   ├── auth.js            # Login / register / forgot-password
│   │   ├── bp-dropdown.js
│   │   ├── dashboard.js
│   │   └── order.js           # Platform pills with real brand logos
│   └── img/payments/          # bKash / Nagad / Rocket / USDT / Binance / Payeer
└── test.js / test_extra.js / test_engine.js   # Test suite (npm test)
```

Only `README.md` is kept as documentation in this repo — all other
`.md` files were removed (see the cleanup commit).

## Deployment

### Docker Compose

```bash
docker-compose up -d --build
```

### PM2 Process Manager

```bash
npm install -g pm2
pm2 start ecosystem.config.js
```

### Nginx Reverse Proxy

A sample production configuration with Gzip compression and SSL rate limiting is provided in [`nginx.conf`](./nginx.conf). Adjust `server_name` and certificate paths to your own domain before use.

### Database Persistence

SQLite data lives in `boostpanel.db` in the project directory. Back it up privately and never commit it to a public repo (it is gitignored). On an ephemeral deployment filesystem, attach a persistent volume for it or the data is lost on redeploy. **Live migration note:** the database file was renamed from the old brand name — if you deploy over an existing live disk, rename the live database file to `boostpanel.db` first, otherwise the server will start with an empty database (services re-seed from the catalog, but users, orders and balances are lost).

## Testing

Run the test suite:

```bash
npm test
```

`npm test` runs `test.js` and `test_extra.js` (HTTP + API checks against the app). It needs `JWT_SECRET` (32+ chars) set, and a fresh database seeded with `ADMIN_PASSWORD=admin123 DEMO_PASSWORD=demo1234` (local test-only values; the tests log in as the admin/demo users — note the seed requires 8+ character passwords); delete `boostpanel.db*` first if you want a clean seed. `test_engine.js` is a separate manual check for the direct-fulfillment engine and the admin bot-accounts endpoints — it needs a running server on port 3001.

## 💰 JIT Middleman Flow & Profit

- Customer pays (bKash/Nagad TrxID manual deposit, or USDT TRC20 txid deposit) → admin verifies → balance credited → order placed (customer charge held as balance deduction).
- Before forwarding, the panel checks the upstream provider balance (`action=balance`). If balance covers the estimated provider cost, the order is forwarded. If not, the panel tries a JIT top-up (USDT TRC20 / Binance Pay — see `docs/jit-float.md`; the top-up hook needs a configured wallet/gateway key and never reports a fake success). If top-up is not configured or fails, the order is **held** (not completed, not faked) and the admin can release it after topping up the provider or refund it from Admin → Orders.
- Every forwarded order stores `provider_cost` and `profit = customer_charge - provider_cost` in the database. If the provider cost is unknown (no `provider_rate` on the service), profit is `NULL` and the admin Profit view shows it as unknown — never a made-up number. See Admin → Profit (`GET /admin/profit`).
- The old "smart engine" that marked orders Completed by shrinking `remains` in the local database is **removed**. Orders only become Completed when the upstream provider reports them Completed. There is no simulation mode anymore.
- Float: JIT still needs a small float for crypto-confirm time and provider minimum top-ups — see `docs/jit-float.md`.

## 💳 Payments

- Manual deposits: bKash / Nagad / Rocket (TrxID + sender number, admin verifies).
- USDT TRC20: customer submits wallet address + transaction id; admin verifies, or uses Admin → Verify Crypto (needs a TronGrid API key in settings, otherwise it reports "not configured" and never auto-approves).
- SSLCommerz / bKash PGW: config hooks + setup docs in `docs/payments.md`. No merchant key is bundled — the gateway stays disabled until the admin enters real credentials in settings.

## 🔐 Security — First Run Checklist

- **There is no default admin/demo login.** The admin account is only seeded on first boot when `ADMIN_PASSWORD` is set in the environment (demo user only when `DEMO_PASSWORD` is set, with $0.00 balance). Use a strong `ADMIN_PASSWORD`, and do not set `DEMO_PASSWORD` in production.
- **Set `JWT_SECRET` in your environment.** It is required (at least 32 characters) and the server will not boot without it — there is no fallback value in `config.js`.
- **Never put a provider API key, payment-gateway secret, or wallet private key in code or in chat.** Provider keys go in Admin → Providers, gateway credentials in Admin → Settings, and only the admin who owns the account enters them.
- **Provider API keys are stored in the local SQLite database.** Keep `boostpanel.db` out of any public repo and back it up privately.
- **Rate limiting is on by default:** general limit 120 req/min/IP, stricter limits on auth endpoints.

## Implementation Notes

### Real Data

Orders, balances, and statuses come from live upstream provider APIs and the local SQLite database. The service catalog is seeded from `boostpanel_services.json` into the database on first run.

### Application-Owned Data

Accounts, sessions, orders, payments, tickets, and bot accounts are managed by this application and stored in SQLite.

### Known Limitations

- No public live demo URL is recorded in this repository; the panel runs locally at `http://localhost:3001` unless you deploy it yourself.
- SQLite data on an ephemeral deployment filesystem is lost on redeploy — attach a persistent volume (see Deployment).
- The Rust gateway and MCP server are separate components: build/run them with `npm run rust:build` / `npm run rust:gateway` and `npm run mcp` / `npm run mcp:gateway`.
- The `nginx.conf` sample is written for a specific production domain — update `server_name` and certificate paths before use.
- The reverse-engineered Instagram client (`engine/instagramEngine.js`) depends on upstream web endpoints that can change without notice.

## SDKs

All official SDKs are located in the [`sdk/`](./sdk/) directory:

- **PHP** — [`sdk/php/Api.php`](./sdk/php/Api.php) (legacy `Api` class, `/api/v1`) & [`sdk/php/BoostPanel.php`](./sdk/php/BoostPanel.php) (`BoostPanel\BoostPanelClient`, `/api/v2`)
- **Node.js** — [`sdk/node/index.js`](./sdk/node/index.js) (`BoostPanelClient`, zero dependencies, native `fetch`) + TypeScript definitions
- **Python** — [`sdk/python/boostpanel.py`](./sdk/python/boostpanel.py) (`BoostPanelClient`, zero dependencies, native `urllib`)

```php
require_once 'sdk/php/BoostPanel.php';

use BoostPanel\BoostPanelClient;

$client = new BoostPanelClient('YOUR_API_KEY', 'http://localhost:3001/api/v2');
$balance = $client->getBalance();
```

```javascript
const BoostPanelClient = require('./sdk/node');

const client = new BoostPanelClient('YOUR_API_KEY', 'http://localhost:3001/api/v2');
const order = await client.createOrder({ service: 1925, link: 'https://www.instagram.com/', quantity: 100 });
```

```python
from boostpanel import BoostPanelClient

client = BoostPanelClient("YOUR_API_KEY", "http://localhost:3001/api/v2")
order = client.create_order(service=1925, link="https://www.instagram.com/", quantity=100)
```

## License
Copyright (C) 2026 Raihan A. (raihan-rifat07).
Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See LICENSE for the full text.

---

<div align="center">
  <sub>⭐ If you find this project useful, give it a star on GitHub! It helps more developers discover open-source tools.</sub>
</div>
