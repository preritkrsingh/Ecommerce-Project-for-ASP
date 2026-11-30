# API Security Gateway Demo Integration Design

## Intent & Why
Add live API Security Gateway routing, response telemetry inspection, and one-click attack/benign demo triggers to the **Kiln & Form** e-commerce storefront (`kiln-and-form`) for a live cybersecurity demonstration, while preserving the existing shopping and cart experience.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Toggleable routing through an external API Security Gateway (`${gatewayBaseUrl}${endpointPath}` with `X-API-Key` and `Content-Type: application/json`), persisted in `localStorage`.
  - True direct backend routing (`/api/*` -> `http://localhost:3001`) when the gateway toggle is OFF.
  - Live Response Inspector Banner reading `X-Risk-Decision`, `X-Risk-Score`, `X-OWASP-Category`, `X-AI-Latency-Ms`, `X-Gateway-Trace-Id`, and `X-Blocked-Reason`, plus a clear **"Blocked by API Security AI Gateway"** alert card on HTTP `403`/`429`.
  - Hidden-by-default **Security Test Panel** with the 5 one-click demo attack/benign triggers and live SQLi testing from the storefront search inputs.
- **Non-Goals:** Full user account/authentication system or modifying existing product/cart data models.
- **Anti-Goals:** Cluttering the default storefront UI for normal shoppers, or crashing React pages when the gateway returns `403`/`429`.

## Constraints
- Bare resource paths (`/products`, `/products?search=...`, `/orders/10492`, `/checkout`, `/login`) must be used when gateway routing is ON (Option 1).
- Existing storefront UI, cart flow, and Vitest suite must keep working cleanly.

## Approach (Approved)
Direct browser `fetch` client (`src/lib/api.ts` + `src/lib/gateway.ts`) backed by a dedicated React context (`GatewayContext`) for `localStorage` config and live telemetry state, paired with updating `vite.config.ts` to proxy `/api` directly to `http://localhost:3001` and adding `?search=` + `/login` + `/checkout` support in `server/routes.ts` and `server/index.ts`.
- *Rejected alternatives:* Vite-only proxy switching (cannot read per-session `localStorage` config or work in built apps) and a local Express relay (hides direct browser-to-gateway calls and exposed headers).

## Design Details
1. **Gateway Configuration & Client (`src/lib/gateway.ts`, `src/lib/api.ts`, `src/context/GatewayContext.tsx`):**
   - Persist `{ enabled, baseUrl, apiKey }` in `localStorage` (initial defaults pre-populated from the current `vite.config.ts` local gateway URL/key so local demos work immediately, fully editable).
   - When `enabled` is `true`, strip leading `/api` from paths (`${baseUrl.replace(/\/+$/, '')}${barePath}`), send `?search=` for product queries, and attach `X-API-Key` + `Content-Type: application/json`.
   - When `enabled` is `false`, send requests to `/api/...` (`vite.config.ts` proxies `/api` to `http://localhost:3001`).
   - Capture status + the 6 `X-*` response headers on every gateway request (and `403`/`429` error responses) into `GatewayContext`, throwing a typed `GatewayBlockedError` so storefront pages show an inline/banner notice instead of crashing.
2. **UI Components (`src/components/Navbar.tsx`, `SecurityGatewayModal.tsx`, `SecurityTestDrawer.tsx`, `GatewayInspectorBanner.tsx`):**
   - **Navbar:** Subtle `Security Gateway` settings button (with ON/OFF status dot) and a compact `Security Demo` toggle button.
   - **Gateway Configuration Panel:** Drawer/modal with toggle (`Route traffic through API Security Gateway`), Protected Gateway Base URL input, and `X-API-Key` input.
   - **Live Gateway Response Inspector Banner:** Fixed compact bottom status bar showing HTTP status (`200`/`403`/`429`), AI Decision badge (`ALLOW`, `CHALLENGE`, `BLOCK`, `SHADOW_ALLOW`), Risk Score, OWASP Category, Latency, and Trace ID. On `403`/`429`, renders a prominent **"Blocked by API Security AI Gateway"** alert card with `X-Blocked-Reason` and Risk Score.
   - **Security Test Panel:** Collapsible drawer with the 5 one-click buttons (`Normal Browse`, `SQL Injection Attack`, `Zero-Day BOLA Order Enumeration`, `Forged JWT Replay`, `Credential Stuffing / Rate Flood`) firing real `fetch` calls to the configured gateway URL (with a warning prompt if gateway mode is OFF or one-click enable).
3. **Storefront Search & Backend Compatibility (`src/pages/HomePage.tsx`, `src/components/SearchModal.tsx`, `server/routes.ts`, `server/index.ts`):**
   - `HomePage` filter input and `SearchModal` send `?search=...` when gateway routing is ON so payloads like `' OR 1=1--` trigger live gateway inspection and render a clean blocked state without crashing.
   - `server/routes.ts` accepts `req.query.search` (falling back to `req.query.q`) and adds `POST /login` and `POST /checkout` handlers; `server/index.ts` mounts the router at both `/api` and `/` (for API routes) for seamless direct and proxied compatibility.

## Left to the Builder
- Exact Tailwind styling matching Kiln & Form's warm editorial palette (`#f7f4ee`, `#fdfbf7`, `#1f1b16`, `#b4532a`), plus unit/integration tests verifying gateway routing, header inspection, 403/429 handling, and existing cart behavior.
