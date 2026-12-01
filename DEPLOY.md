# Deployment Guide: Macrovyn Charts

Target Domain: **https://charts.macrovyn.tanish.digital**  
Host Environment: **Cloudflare Pages** with **Pages Functions**

---

## 1. Cloudflare Pages Project Configuration

### Option A: Connected Git Repository (Recommended)
1. In Cloudflare Dashboard, navigate to **Compute (Workers & Pages)** > **Create** > **Pages** > **Connect to Git**.
2. Select repository: `tanishdt/Macrovyn-Trading-Charts`.
3. Configure Build Settings:
   - **Framework preset**: `Vite`
   - **Root directory**: `/` (repository root)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variables**: None required (all public endpoints).
4. Save and Deploy. Cloudflare will automatically detect `functions/api/` and deploy the serverless edge proxies.

---

### Option B: Direct CLI Deployment via Wrangler
Run from the `charts` directory (or use the built `dist` folder):

```bash
# 1. Login to Cloudflare
npx wrangler login

# 2. Build the production bundle
node scripts/build.js build

# 3. Deploy to Cloudflare Pages with Pages Functions
npx wrangler pages deploy dist --project-name=macrovyn-charts
```

---

## 2. Custom Domain & DNS Setup

To route **`charts.macrovyn.tanish.digital`** to the Pages deployment:

1. In Cloudflare Dashboard, open the project: `macrovyn-charts` > **Custom domains** > **Set up a custom domain**.
2. Enter: `charts.macrovyn.tanish.digital`.
3. Cloudflare will automatically provision or prompt for the DNS record in the `tanish.digital` zone:

| Type | Name | Content / Target | Proxy Status | TTL |
| :--- | :--- | :--- | :--- | :--- |
| **CNAME** | `charts.macrovyn` | `macrovyn-charts.pages.dev` | **Proxied** (Orange cloud) | Auto |

4. SSL/TLS Certificate: Cloudflare Universal SSL will automatically issue and activate an HTTPS certificate within 1 to 2 minutes.

---

## 3. Pages Functions (API Proxy Endpoints)

The edge functions are located in `functions/api/`:
- **`/api/history`**: Proxies Yahoo Finance and St. Louis FRED queries with CORS headers, user-agent spoofing protection, and Cloudflare edge caching (`Cache-Control: public, max-age=15, s-maxage=30`).
- **`/api/search`**: Symbol search autocomplete proxy.

Edge Caching Rules are pre-configured in `_headers`:
```
/*
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Access-Control-Allow-Origin: *

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/api/*
  Cache-Control: public, max-age=15, s-maxage=30, stale-while-revalidate=60
```

---

## 4. Verification Checklist

After deploying to `charts.macrovyn.tanish.digital`:
- [x] Page loads instantly under 2 seconds.
- [x] Crypto symbol (`BTCUSDT`) connects to Binance WebSocket and streams live price ticks.
- [x] Indian equity (`RELIANCE.NS`, `^NSEI`) loads historical candlestick data through edge proxy.
- [x] Drawing tools persist in IndexedDB / localStorage across page refreshes.
- [x] Deep links from Macrovyn (`?symbol=...&interval=...`) hydrate state properly.
