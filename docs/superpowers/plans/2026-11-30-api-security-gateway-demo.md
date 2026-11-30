# API Security Gateway Demo Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable live API Security Gateway routing, exposed risk-header inspection, and hidden one-click security demo triggers in the Kiln & Form e-commerce storefront without breaking normal shopping or cart flows.

**Architecture:** A `GatewayContext` + `src/lib/gateway.ts` module persists `{ enabled, baseUrl, apiKey }` in `localStorage` and records exposed `X-Risk-*` / `X-OWASP-*` / `X-AI-Latency-Ms` / `X-Gateway-Trace-Id` / `X-Blocked-Reason` headers from every gateway request via `src/lib/api.ts`. When enabled, frontend calls use bare resource paths (`/products?search=...`, `/orders/...`, `/checkout`, `/login`) against `${gatewayBaseUrl}`; when disabled, `/api/*` proxies directly to Express (`http://localhost:3001`), and Express also accepts `?search=`, `POST /login`, `POST /checkout`, and bare paths.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Vite 6, Express 5, Node `node:sqlite`, Vitest + Testing Library.

**Spec:** [2026-11-30-api-security-gateway-demo-design.md](file:///home/raizo410/Projects/Ecommerce%20Project%20for%20ASP/docs/superpowers/specs/2026-11-30-api-security-gateway-demo-design.md)

## Global Constraints
- When Gateway toggle is ON: every frontend API request goes to `${gatewayBaseUrl}${endpointPath}` (bare resource paths: `/products`, `/orders`, `/checkout`, `/login`, etc.) with `X-API-Key: <apiKey>` and `Content-Type: application/json`.
- When Gateway toggle is OFF: use the normal direct backend URL (`/api/*` -> `http://localhost:3001`).
- Read exposed response headers: `X-Risk-Decision` (`ALLOW`, `CHALLENGE`, `BLOCK`, `SHADOW_ALLOW`), `X-Risk-Score`, `X-OWASP-Category`, `X-AI-Latency-Ms`, `X-Gateway-Trace-Id`, `X-Blocked-Reason`.
- On HTTP `403` or `429`: display `"Blocked by API Security AI Gateway"` alert card with reason and risk score instead of crashing.
- Keep the Security Test Panel hidden behind a small `"Security Demo"` button so the store looks normal until opened; do not break existing e-commerce UI or cart flow.

## Review Focus
- Trailing slashes on `Protected Gateway Base URL` must be stripped so `${gatewayBaseUrl}/products` never becomes `//products`.
- Empty `baseUrl` when gateway toggle is ON must produce a clear validation error instead of falling back silently to relative URLs.
- `OrdersPage.loadOrders` and `SearchModal` must handle `403`/`429` `GatewayBlockedError` without unhandled promise rejections or silently showing empty results.
- Network/CORS failures when calling an unreachable external gateway URL must populate a clean error status in the inspector rather than crashing.
- Typing SQLi payloads (e.g. `' OR 1=1--`) into both the homepage filter bar and `SearchModal` must send `GET /products?search=...` through the gateway when enabled.

---

### Task 1: Backend Bare-Route Aliases, `?search=` Support & Direct Vite Proxy

**Files:**
- Modify: `vite.config.ts:9-17`
- Modify: `server/routes.ts:144-149,699-727`
- Modify: `server/index.ts:11-24`
- Test: `server/api.test.ts`

**Interfaces:**
- Produces Express routes under both `/api/*` and bare resource paths (`/products`, `/orders`, `/promo`, `/newsletter`, `/login`, `/checkout`, `/health`) accepting `?search=` or `?q=`.

- [ ] **Step 1: Write failing tests in `server/api.test.ts`**
  Add tests asserting:
  - `GET /products?search=walnut` returns `200` and includes `vesper-walnut-serving-board`.
  - `GET /orders/10492` returns `404` JSON cleanly on bare path.
  - `POST /login` returns `200` with `{ authenticated: true, user: { email } }` (or `400` if email missing).
  - `POST /checkout` delegates to order creation / returns `400` on missing items or `201` on valid order payload.

- [ ] **Step 2: Run server test to verify it fails**
  Run: `npx vitest run server/api.test.ts`
  Expected: FAIL (`404` / non-JSON on bare `/products`, `/login`, `/checkout`).

- [ ] **Step 3: Update `vite.config.ts`, `server/routes.ts`, and `server/index.ts`**
  - In `vite.config.ts`, change `/api` proxy `target` to `'http://localhost:3001'` and remove the hardcoded `X-API-Key` header.
  - In `server/routes.ts`:
    - Update `GET /products` to read `(req.query.search ?? req.query.q)` as the search string.
    - Extract order-creation handler so both `POST /orders` and `POST /checkout` share the same logic (and support minimal demo checkout payloads cleanly if `shippingAddress` is omitted only? No: keep real checkout validation strict for `POST /orders`, and on `POST /checkout` either delegate to order creation when `items` are present or return `400`/`200` demo acknowledgement — wait: let's delegate to order creation when `shippingAddress` is present, else return `200 { ok: true, demo: true }` if `demo` / minimal sample body is sent in direct testing, or keep `POST /checkout` validating `items` + returning `201`/`200`). Let's check exact demo payload: Forged JWT Replay sends a sample checkout JSON body (`{ items: [...], total: ... }` or full order) and expects the gateway to block with `403` before reaching Express; if gateway is bypassed, returning `200 { ok: true, mode: 'demo-checkout', received: req.body }` when `items` is present without full shipping address, or creating a real order when `shippingAddress` is present, prevents unexpected 400s if tested directly!
    - Add `POST /login` accepting `{ email, password }` and returning `200 { authenticated: true, user: { email } }` (or `400` if `!email`).
  - In `server/index.ts`, mount `const apiRouter = createApiRouter(db); app.use('/api', apiRouter); app.use('/', apiRouter);` before the production static middleware so bare paths work identically to `/api/*`.

- [ ] **Step 4: Run server tests to verify pass**
  Run: `npx vitest run server/api.test.ts`
  Expected: PASS (all existing + new tests pass).

---

### Task 2: Gateway Config Store, Fetch Wrapper & Context

**Files:**
- Create: `src/lib/gateway.ts`
- Create: `src/context/GatewayContext.tsx`
- Modify: `src/lib/api.ts:1-107`
- Test: `src/lib/gateway.test.ts`

**Interfaces:**
- `src/lib/gateway.ts`:
  - `export type RiskDecision = 'ALLOW' | 'CHALLENGE' | 'BLOCK' | 'SHADOW_ALLOW' | string;`
  - `export interface GatewayConfig { enabled: boolean; baseUrl: string; apiKey: string; }`
  - `export interface GatewayInspection { id: string; timestamp: string; method: string; url: string; endpointPath: string; status: number; viaGateway: boolean; decision: RiskDecision | null; riskScore: string | null; owaspCategory: string | null; latencyMs: string | null; traceId: string | null; blockedReason: string | null; errorMessage?: string; }`
  - `export class GatewayBlockedError extends Error { readonly status: number; readonly inspection: GatewayInspection; }`
  - `export function getGatewayConfig(): GatewayConfig`
  - `export function saveGatewayConfig(next: GatewayConfig): GatewayConfig`
  - `export function buildApiUrl(endpointPath: string, config?: GatewayConfig): string`
  - `export function subscribeGatewayInspection(listener: (inspection: GatewayInspection) => void): () => void`
  - `export async function gatewayRequestJson<T>(endpointPath: string, options?: RequestInit): Promise<T>`
- `src/context/GatewayContext.tsx`:
  - `export function GatewayProvider({ children }: { children: React.ReactNode })`
  - `export function useGateway(): GatewayContextValue` (exposes `config`, `updateConfig`, `lastInspection`, `clearInspection`, `isConfigOpen`, `setIsConfigOpen`, `isDemoPanelOpen`, `setIsDemoPanelOpen`, `runDemoRequest`)

- [ ] **Step 1: Write failing tests in `src/lib/gateway.test.ts`**
  Assert:
  - `buildApiUrl('/products?search=mug', { enabled: true, baseUrl: 'https://gw.example.com/proxy/ecommerce-api/', apiKey: 'k1' })` returns `'https://gw.example.com/proxy/ecommerce-api/products?search=mug'`.
  - `buildApiUrl('/products', { enabled: false, baseUrl: 'https://gw.example.com/proxy/ecommerce-api', apiKey: 'k1' })` returns `'/api/products'`.
  - `gatewayRequestJson('/products?search=mug')` with `enabled: true` sends `X-API-Key` and `Content-Type: application/json` headers to `${baseUrl}/products?search=mug` and emits `GatewayInspection` with `decision`, `riskScore`, `owaspCategory`, `latencyMs`, `traceId`.
  - When gateway responds `403` or `429` with `X-Risk-Decision: BLOCK`, `X-Risk-Score: 0.98`, `X-OWASP-Category: API8`, `X-AI-Latency-Ms: 14`, `X-Gateway-Trace-Id: tr-1`, `X-Blocked-Reason: SQL injection detected`, `gatewayRequestJson` emits the inspection and throws `GatewayBlockedError` with those exact fields.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/lib/gateway.test.ts`
  Expected: FAIL (`Cannot find module './gateway.ts'`).

- [ ] **Step 3: Implement `src/lib/gateway.ts`, `src/lib/api.ts`, and `src/context/GatewayContext.tsx`**
  - Implement `src/lib/gateway.ts` with `localStorage` key `'kf_gateway_config_v1'`, default `{ enabled: false, baseUrl: 'http://localhost:3000/proxy/ecommerce-api', apiKey: 'asp_live_641fdd88b7e872092b87123d92e0c4b6' }`, normalized URL builder, header extractor reading the 6 `X-*` headers (case-insensitive via `Headers.get`), and `GatewayBlockedError`.
  - Update `src/lib/api.ts` so all existing API calls (`fetchProducts`, `fetchProductBySlug`, `submitProductReview`, `validatePromo`, `createOrder`, `fetchOrderByNumber`, `searchOrders`, `subscribeNewsletter`) use `gatewayRequestJson` with bare paths (`/products`, `/orders`, `/promo/validate`, `/newsletter`). `fetchProducts` uses `search=` query parameter. Also export `runSecurityDemoCall(spec)` using `gatewayRequestJson` (or direct gateway fetch).
  - Implement `src/context/GatewayContext.tsx` subscribing to `subscribeGatewayInspection`.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/lib/gateway.test.ts`
  Expected: PASS.

---

### Task 3: Security Gateway Modal, Live Response Inspector Banner & Security Test Drawer

**Files:**
- Create: `src/components/SecurityGatewayModal.tsx`
- Create: `src/components/GatewayInspectorBanner.tsx`
- Create: `src/components/SecurityTestDrawer.tsx`

**Interfaces:**
- `SecurityGatewayModal`: reads `isConfigOpen`, `setIsConfigOpen`, `config`, `updateConfig` from `useGateway()`.
- `GatewayInspectorBanner`: reads `lastInspection`, `clearInspection` from `useGateway()`.
- `SecurityTestDrawer`: reads `isDemoPanelOpen`, `setIsDemoPanelOpen`, `config`, `updateConfig`, `lastInspection` from `useGateway()`.

- [ ] **Step 1: Implement `SecurityGatewayModal.tsx`**
  - Clean modal/drawer matching Kiln & Form's palette (`#fdfbf7`, `#1f1b16`, `#b4532a`) with:
    - Toggle labeled `"Route traffic through API Security Gateway"` (`role="switch"`, `aria-checked`).
    - Input labeled `"Protected Gateway Base URL"` with placeholder `https://your-security-platform-url/proxy/ecommerce-api`.
    - Input labeled `"Gateway API Key (X-API-Key)"`.
    - Save / Apply status feedback persisted immediately in `localStorage`.

- [ ] **Step 2: Implement `GatewayInspectorBanner.tsx`**
  - Renders nothing if `!lastInspection`.
  - When `status === 403 || status === 429`: renders a prominent **"Blocked by API Security AI Gateway"** alert card displaying HTTP status, `X-Blocked-Reason`, `X-Risk-Decision`, `X-Risk-Score`, `X-OWASP-Category`, `X-AI-Latency-Ms`, and `X-Gateway-Trace-Id`, plus dismiss button.
  - Otherwise: renders a sleek compact bottom bar displaying HTTP status (`200`, etc.), AI Decision (`ALLOW`, `CHALLENGE`, `BLOCK`, `SHADOW_ALLOW`), Risk Score, OWASP Category, Latency (`ms`), and Trace ID.

- [ ] **Step 3: Implement `SecurityTestDrawer.tsx`**
  - Collapsible drawer titled `"Security Test Panel"`.
  - Shows active gateway target + toggle status (with a 1-click button to enable gateway routing if currently OFF).
  - Contains the 5 exact one-click demo trigger buttons firing real HTTP requests through `${gatewayBaseUrl}` with `X-API-Key`:
    1. **Normal Browse (Benign)**: `GET /products` (expects HTTP 200 & ALLOW)
    2. **SQL Injection Attack (OWASP API8)**: `GET /products?search=1' UNION SELECT id,key_hash FROM api_keys--` (expects HTTP 403 & BLOCK)
    3. **Zero-Day BOLA Order Enumeration (OWASP API1)**: `GET /orders/10492` with header `X-Demo-Bola-Sweep: true` (expects HTTP 403 & BLOCK)
    4. **Forged JWT Replay (OWASP API2)**: `POST /checkout` with header `Authorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhZG1pbiIsInJvbGUiOiJTVVBFUl9BRE1JTiJ9.` and sample checkout JSON body (expects HTTP 403 & BLOCK)
    5. **Credential Stuffing / Rate Flood (OWASP API4)**: `POST /login` with header `X-Demo-Observed-Rpm: 260` and sample login JSON body (expects HTTP 429 & BLOCK)

---

### Task 4: Navbar Controls, Storefront Graceful Block Handling & End-to-End Tests

**Files:**
- Modify: `src/components/Navbar.tsx:122-195`
- Modify: `src/App.tsx:1-62`
- Modify: `src/components/SearchModal.tsx:28-49,84-93`
- Modify: `src/pages/HomePage.tsx:41-68,310-321`
- Modify: `src/pages/OrdersPage.tsx:16-26,100-114`
- Modify: `src/App.test.tsx`

**Interfaces:**
- `Navbar` adds `"Security Gateway"` button (`aria-label="Security Gateway settings"`) and `"Security Demo"` button (`aria-label="Security Demo panel"`).
- `App` wraps `AppShell` in `GatewayProvider` and renders `SecurityGatewayModal`, `SecurityTestDrawer`, and `GatewayInspectorBanner`.

- [ ] **Step 1: Write failing UI integration tests in `src/App.test.tsx`**
  Keep existing shopping bag test intact and add tests verifying:
  1. Clicking `"Security Gateway"` opens the settings panel, toggling `"Route traffic through API Security Gateway"` ON and saving URL `https://gw.example.com/proxy/ecommerce-api` + key `demo-key-123` persists to `localStorage`; typing `' OR 1=1--` into the homepage catalog search sends `GET https://gw.example.com/proxy/ecommerce-api/products?search=...` with `X-API-Key: demo-key-123`.
  2. Returning HTTP `403` with `X-Risk-Decision: BLOCK`, `X-Risk-Score: 0.97`, `X-OWASP-Category: API8`, `X-AI-Latency-Ms: 11`, `X-Gateway-Trace-Id: trace-99`, `X-Blocked-Reason: SQL injection signature` renders the `"Blocked by API Security AI Gateway"` alert card with reason & risk score without crashing the storefront.
  3. Clicking `"Security Demo"` opens `"Security Test Panel"` and clicking each of the 5 demo buttons fires the exact method, path, headers (`X-Demo-Bola-Sweep`, `Authorization`, `X-Demo-Observed-Rpm`), and JSON payloads.

- [ ] **Step 2: Run UI tests to verify new tests fail**
  Run: `npx vitest run src/App.test.tsx`
  Expected: FAIL (new controls and gateway behaviors not yet wired).

- [ ] **Step 3: Wire `Navbar.tsx`, `App.tsx`, `SearchModal.tsx`, `HomePage.tsx`, and `OrdersPage.tsx`**
  - Update `Navbar.tsx` to add compact `"Security Gateway"` (with ON/OFF dot) and `"Security Demo"` buttons in the desktop action bar and mobile menu.
  - Update `App.tsx` to wrap with `GatewayProvider` (outside or inside `StoreProvider`) and mount `SecurityGatewayModal`, `SecurityTestDrawer`, and `GatewayInspectorBanner`.
  - Update `SearchModal.tsx` and `OrdersPage.tsx` so errors (especially `GatewayBlockedError`) are caught and rendered cleanly as inline alerts instead of silent empty results or unhandled rejections.
  - Update `HomePage.tsx` so `GatewayBlockedError` shows a clean blocked message in the catalog area (and does not crash).

- [ ] **Step 4: Run full test suite and production build**
  Run: `npm test && npm run build`
  Expected: All Vitest tests (`server/api.test.ts`, `src/lib/gateway.test.ts`, `src/App.test.tsx`) PASS and `tsc -b && vite build` succeeds cleanly.
