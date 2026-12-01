# Macrovyn Charts: Architecture & Technical Decisions

Documenting all key decisions, trade-offs, and defaults chosen during the development of Macrovyn Charts.

---

### Decision 1: Chart Engine Selection
- **Context:** Section 1 mandates an open-source audit before writing custom canvas code.
- **Decision:** Selected **TradingView Lightweight Charts v5.3.0** combined with **`lightweight-charts-drawing` v0.11.1**.
- **Rationale:** Candidate 1 achieved a 9.75/10 weighted score, providing 86 drawing tools with anchor handles and magnet mode, native multi-pane stacking (`addPane()`), logarithmic/percentage/indexed/inverted scales, and 60 fps canvas performance over 50,000+ bars.
- **Safeguard:** Encapsulated entirely behind the `ChartEngine` interface so implementations can be swapped without touching application state.

### Decision 2: Monorepo Project Structure
- **Context:** Need a clean structure for the charts application with frontend, proxy functions, tests, and documentation, ready for Cloudflare Pages deployment to `charts.macrovyn.tanish.digital`.
- **Decision:** Place the standalone Macrovyn Charts app in `charts/` directory with:
  - `charts/src/`: React 18/19 SPA with TypeScript (strict mode) and Zustand.
  - `charts/functions/`: Cloudflare Pages Functions (`/api/history`, `/api/quote`, `/api/search`) acting as CORS proxy and data normalizer.
  - `charts/docs/`: Architecture guides and audit reports.
  - `charts/tests/`: Vitest test suites for indicator math, formula expressions, and data adapters.
- **Rationale:** Keeps Macrovyn Charts clean, isolated from existing Macrovyn assets while sharing the overarching brand identity and design language.

### Decision 3: Always-Free Direct Exchange & Official Public Data Policy
- **Context:** Live market data should prioritize always-free official exchange APIs and real authorities rather than brittle scraping.
- **Decision:** 
  - Primary landing & default asset class: Direct **Binance Public API** (`data-api.binance.vision` + `api.binance.com`) REST klines, `/ticker/24hr`, and live WebSocket streams (`wss://data-stream.binance.vision`), with Coinbase Exchange public failover.
  - Official macro authorities: Direct **St. Louis Fed (FRED)** and **European Central Bank (ECB)** public endpoints via Cloudflare Pages Functions.
  - Optional delayed proxy for equities/commodities when explicitly searched, while defaulting to verified free exchange crypto pairs (`BTCUSDT`, `ETHUSDT`, `SOLUSDT`, etc.).
  - Fallback: If all fail, display **"Live Data Unavailable"**. Never synthesize or invent price values.

### Decision 4: Web Worker Indicator Calculation Pipeline (74 Pure Indicators)
- **Context:** Computing 70+ technical indicators (including Ichimoku, Bollinger Bands, Parabolic SAR, Keltner, Alligator, ADX/DMI, Connors RSI, KST, Fisher Transform, Anchored VWAP, Pivot Points, and Volume Profile) on large histories can induce UI jank if computed on the main browser thread.
- **Decision:** Offload indicator calculations to dedicated Web Workers (`src/workers/indicatorWorker.ts` + `indicatorWorkerClient.ts`) when bar counts exceed 800 bars, streaming computed multi-pane series back cleanly.

### Decision 5: Drawing, Alerts, and Multi-Chart Layout Persistence
- **Context:** User drawings, multi-chart grid configurations, price alerts, and custom indicator templates must survive page reloads without external login walls.
- **Decision:**
  - Persist drawings per `(symbol, interval)` in `localStorage` using normalized UTC timestamps and prices; support instant cursor-based hotkeys (`Alt+H`, `Alt+J`, `Alt+V`, `Alt+C`, `Ctrl+D`, `Ctrl+C`/`V`).
  - Persist named multi-chart layouts (`1`, `2`, `3`, `4`, `6` grids with Crosshair/Symbol/Timeframe/Time sync), indicator templates, and price alerts in **IndexedDB** (`src/utils/storage.ts`) with JSON export/import portability.

### Decision 6: Attribution, Zero Canvas Watermarks, and Theme UX
- **Context:** Apache-2.0 open-source license permits disabling the on-chart `attributionLogo` watermark when the attribution link and copyright notice are clearly available in the About & Open-Source Licenses dialog (`AboutModal.tsx`) and `THIRD_PARTY_LICENSES.md`.
- **Decision:** Set `attributionLogo: false` on the chart canvas so zero third-party logos appear on the workspace while fulfilling Apache-2.0 attribution cleanly in `AboutModal` and `THIRD_PARTY_LICENSES.md`. Replaced the 3-way theme dropdown with a single-click Dark / Light toggle (`Theme = 'dark' | 'light'`).
