# Kiln & Form — E-Commerce Storefront & Live API Security Gateway Demo

**Kiln & Form** is a full-stack stoneware, walnut, and unlacquered brass e-commerce application built with **React 19, TypeScript, Tailwind CSS v4, Express 5, and SQLite (`node:sqlite`)**—equipped with a toggleable **API Security Gateway** proxy router, a **Live Risk-Header Inspector**, and a hidden **Security Test Panel** for live cybersecurity demonstrations.

Normal shoppers see a clean editorial storefront. Flip on the gateway toggle or open the Security Demo drawer to watch real HTTP traffic inspected and blocked live by an external AI API Security Gateway.

---

## Architecture

```mermaid
flowchart LR
  UI["React Storefront (Browser)"] -->|"Toggle OFF: /api/*"| Express["Express 5 API + SQLite (Port 3001)"]
  UI -->|"Toggle ON: ${gatewayBaseUrl}/* + X-API-Key"| Gateway["External API Security AI Gateway"]
  Gateway -->|"ALLOW (200) -> upstream"| Express
  Gateway -->|"BLOCK (403 / 429) + X-Risk-* headers"| Inspector["Live Gateway Response Inspector Banner"]
  Gateway -->|"ALLOW + X-Risk-* headers"| Inspector
```

- **Toggle OFF:** API calls hit `/api/*` directly (proxied to `http://localhost:3001` in Vite dev, or served by Express in production).
- **Toggle ON:** Every storefront request (`/products`, `/products?search=...`, `/orders`, `/checkout`, `/login`, `/promo/validate`, `/newsletter`) routes to `${gatewayBaseUrl}${endpointPath}` with `X-API-Key` and `Content-Type: application/json` headers, persisted in `localStorage`.

---

## Key Capabilities

### Storefront & Commerce Engine
- **10 Seeded Artisanal Products** across tableware, tea & coffee, wood & brass, and lighting & textiles with multi-variant pricing and stock tracking (`server/seed.ts`).
- **Atomic Checkout & Inventory Locking:** Order placement runs inside `BEGIN IMMEDIATE` SQLite transactions with stock verification (`409` on over-stock) and promo code validation (`KILN10`, `WELCOME20`).
- **Full Shopping Flow:** Category & stock filters, `SearchModal`, persistent bag (`CartDrawer` & `CartPage`), saved wishlist (`WishlistPage`), product reviews, and itemized order receipts (`OrdersPage` & `OrderConfirmationPage`).

### Cybersecurity Demo Controls
- **Gateway Configuration Modal (`Security Gateway` in Navbar):**
  - Switch: **Route traffic through API Security Gateway** (`ON`/`OFF`, saved in `localStorage`).
  - Inputs: **Protected Gateway Base URL** and **Gateway API Key (`X-API-Key`)**.
- **Live Gateway Response Inspector Banner:**
  - Reads exposed gateway headers on every response: `X-Risk-Decision`, `X-Risk-Score`, `X-OWASP-Category`, `X-AI-Latency-Ms`, `X-Gateway-Trace-Id`, and `X-Blocked-Reason`.
  - Displays a compact bottom telemetry bar on `200`/`ALLOW`, and renders a **"Blocked by API Security AI Gateway"** alert card on `403` / `429` without crashing any page.
- **Hidden Security Test Panel (`Security Demo` in Navbar):**
  - Stays tucked behind a single navbar button so the store looks authentic until opened.
  - Fires 5 real HTTP probes through the configured Gateway URL with `X-API-Key`:

| Scenario | Request | Demo Header / Payload | Expected Gateway Result |
| :--- | :--- | :--- | :--- |
| **Normal Browse (Benign)** | `GET /products` | `X-API-Key` | `HTTP 200` · `ALLOW` |
| **SQL Injection Attack (OWASP API8)** | `GET /products?search=1' UNION SELECT id,key_hash FROM api_keys--` | SQLi payload in query | `HTTP 403` · `BLOCK` |
| **Zero-Day BOLA Order Enumeration (OWASP API1)** | `GET /orders/10492` | `X-Demo-Bola-Sweep: true` | `HTTP 403` · `BLOCK` |
| **Forged JWT Replay (OWASP API2)** | `POST /checkout` | `Authorization: Bearer eyJhbGciOiJub25lIi...` + sample JSON | `HTTP 403` · `BLOCK` |
| **Credential Stuffing / Rate Flood (OWASP API4)** | `POST /login` | `X-Demo-Observed-Rpm: 260` + login JSON | `HTTP 429` · `BLOCK` |

> **Live Search SQLi Demo:** With Gateway Routing turned **ON**, typing a payload such as `' OR 1=1--` directly into the storefront catalog search bar or Search modal fires `GET /products?search=...` through the gateway and triggers the live `403` block card.

---

## Local Setup

**Prerequisite:** **Node.js 22+** (required for built-in `node:sqlite`).

```bash
# 1. Install dependencies
npm install

# 2. Run API server (port 3001) + Vite frontend (port 5173)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express API (`tsx watch server/index.ts`) and Vite dev server concurrently |
| `npm run build` | Type-checks (`tsc -b`) and builds the React bundle into `dist/` |
| `npm start` | Runs the production server (`NODE_ENV=production tsx server/index.ts`) serving API + `dist/` |
| `npm test` | Runs the Vitest suite (`server/api.test.ts`, `src/lib/gateway.test.ts`, `src/App.test.tsx`) |

---

## API Routes

Express mounts all routes under both `/api/*` and bare resource paths (`/products`, `/orders`, etc.) so both direct mode and gateway-proxied mode work seamlessly:

- `GET /health` — Health check (`{ ok: true, timestamp }`)
- `GET /products` — List & filter products (`category`, `search` / `q`, `sort`, `inStock`)
- `GET /products/:slug` — Product detail, reviews, and related items
- `POST /products/:slug/reviews` — Publish a product review
- `POST /promo/validate` — Validate discount codes against subtotal
- `POST /orders` — Create an order atomically and decrement variant stock
- `GET /orders` & `GET /orders/:orderNumber` — Order lookup & receipt details
- `POST /checkout` & `POST /login` — Demo-compatible checkout & authentication endpoints
- `POST /newsletter` — Studio newsletter subscription

---

## Gateway CORS Checklist

When gateway routing is **ON**, the browser sends cross-origin requests directly to `${gatewayBaseUrl}`. Ensure your API Security Gateway returns:

```http
Access-Control-Allow-Origin: <your-storefront-origin>
Access-Control-Allow-Headers: Content-Type, X-API-Key, Authorization, X-Demo-Bola-Sweep, X-Demo-Observed-Rpm
Access-Control-Expose-Headers: X-Risk-Decision, X-Risk-Score, X-OWASP-Category, X-AI-Latency-Ms, X-Gateway-Trace-Id, X-Blocked-Reason
```

Include these CORS headers on **`403` and `429` error responses** as well as `200` responses so the browser can inspect the risk telemetry headers.

---

## Deployment (Render / Railway)

This repo includes [render.yaml](render.yaml) for single-service Node deployment:

- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `NODE_ENV=production`, `NODE_VERSION=22.15.0`
- **Health Check Path:** `/api/health`
- **Optional Persistent SQLite Path:** Set `DATABASE_PATH=/var/data/kiln-and-form.sqlite` if you attach a persistent disk (otherwise SQLite automatically creates and seeds `data/kiln-and-form.sqlite` on boot).

---

## Project Structure

```text
├── server/
│   ├── db.ts            # SQLite schema & connection (node:sqlite)
│   ├── seed.ts          # Initial 10 products, variants, reviews & promos
│   ├── pricing.ts       # Shipping, tax & promo calculation
│   ├── routes.ts        # REST API handlers (/products, /orders, /login, /checkout)
│   ├── index.ts         # Express entrypoint + production SPA serving
│   └── api.test.ts      # Server integration tests
├── src/
│   ├── lib/
│   │   ├── gateway.ts   # Gateway config storage, URL builder & header inspector
│   │   ├── api.ts       # Storefront API client + demo probe runner
│   │   └── gateway.test.ts
│   ├── context/
│   │   ├── GatewayContext.tsx
│   │   └── StoreContext.tsx
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── SecurityGatewayModal.tsx
│   │   ├── SecurityTestDrawer.tsx
│   │   ├── GatewayInspectorBanner.tsx
│   │   └── ...
│   ├── pages/           # Home, ProductDetail, Cart, Checkout, Orders, Saved, Craft
│   └── App.test.tsx     # End-to-end UI & gateway block tests
├── shared/types.ts      # Shared TypeScript contracts
├── render.yaml          # Render Web Service blueprint
└── vite.config.ts
```
