# Macrovyn Charts

> Professional, high-density financial and macroeconomic charting platform live at **[charts.macrovyn.tanish.digital](https://charts.macrovyn.tanish.digital)**.

Part of the **Macrovyn** ecosystem (global sovereign tracker at [macrovyn.tanish.digital](https://macrovyn.tanish.digital)), engineered by **Tanish Vijayvargiya** (Founder, The DT Innovations, Jaipur) for macro researchers, equity analysts, and crypto traders with an emphasis on India and global sovereign debt markets.

---

## 1. Architecture Overview

Macrovyn Charts is built as a modular, high-performance Single Page Application (SPA) with Cloudflare Pages Functions edge proxying:

```
[ Web Browser Client ]
         |
  +------+------------------------------------------------+
  |                                                       |
  v                                                       v
[ Binance Public REST/WS ]                      [ Cloudflare Pages Edge ]
  (Crypto real-time ticks)                                |
                                                 +--------+--------+
                                                 |                 |
                                                 v                 v
                                        [ /api/history ]   [ /api/search ]
                                                 |                 |
                                        +--------+--------+        |
                                        |                 |        |
                                        v                 v        v
                                  [ Yahoo Finance ]    [ FRED ] [ Yahoo Search ]
```

### Core Architecture Layers:
1. **Frontend**: Vite + React 18 + TypeScript (strict mode) + Zustand + CSS custom variable theming.
2. **Chart Engine Adapter (`ChartEngine`)**: Encapsulates TradingView Lightweight Charts v5 and `lightweight-charts-drawing`, decoupling UI state from rendering details.
3. **Data Cascade (`DataProvider`)**: Failover cascade across primary and secondary sources. Strict policy: Never fallback to fake or hardcoded prices; if all sources fail, shows **"Live Data Unavailable"**.
4. **Calculations**: Pure, modular technical indicator formulas executed with Web Worker support for 50,000+ bars at 60 fps.

---

## 2. Data Sources & Limitations

| Asset Class | Primary Provider | Fallback Provider | Real-time Mechanism | Known Limits / Window |
| :--- | :--- | :--- | :--- | :--- |
| **Crypto (Default)** | Binance Public REST (`data-api.binance.vision` & `api.binance.com`) | Coinbase Exchange Public REST | WebSocket (`wss://data-stream.binance.vision`) | 1,000 bars per REST request; live millisecond tick stream |
| **Official Macro Series** | St. Louis FRED & ECB Edge Proxy | None | Daily / Weekly official releases | Non-trading day gaps handled automatically |
| **Indian & Global Equities (Proxy)** | Yahoo Finance Edge Proxy | None | 30-second polling | Intraday 1m limited to 7 days, 5m to 60 days; delayed |
| **Math Spreads / Expressions** | Aligned Series Evaluator | None | Calculated on aligned UTC timestamps | `ETHUSDT / BTCUSDT`, `BTCUSDT / PAXGUSDT`, `GC=F / SI=F` |

---

## 3. How to Add a New Technical Indicator

Indicators are defined in `src/indicators/`:

1. **Implement the formula** in `src/indicators/math.ts`, `trend.ts`, `momentum.ts`, `volume.ts`, or `volatility.ts`:
```typescript
export function calculateMyIndicator(bars: Bar[], period = 14): (number | null)[] {
  // Pure math calculation returning (number | null)[]
  return ...;
}
```

2. **Register the indicator** in `src/indicators/registry.ts`:
```typescript
my_indicator: {
  id: 'my_indicator',
  name: 'My Custom Indicator',
  shortName: 'MCI',
  group: 'momentum', // 'trend' | 'momentum' | 'volume' | 'volatility' | 'other'
  pane: 'subpane',    // 'main' (price overlay) or 'subpane' (separate oscillator)
  defaultParams: { period: 14 },
  defaultStyles: { color: '#00dc82', lineWidth: 2 },
  calculate: (bars, params) => {
    const vals = calculateMyIndicator(bars, params.period);
    const points: IndicatorPlotPoint[] = [];
    for (let i = 0; i < bars.length; i++) {
      if (vals[i] !== null) points.push({ time: bars[i].time, value: vals[i]! });
    }
    return { main: points };
  }
}
```

The indicator will automatically appear in the searchable Indicators modal with parameter settings.

---

## 4. How to Add a New Drawing Tool

Drawing tools are powered by `lightweight-charts-drawing`. To expose a new tool in the toolbar:

1. Add the tool entry to `src/drawings/catalog.ts` under the desired `DrawingCategory`:
```typescript
{
  id: 'my-drawing-tool',
  name: 'My Drawing Tool',
  icon: 'TrendingUp', // Lucide icon name
  kind: 'trend-line'  // Corresponding DrawingKind supported by DrawingManager
}
```

2. The tool will automatically register in the left toolbar flyout menu with handle manipulation, magnet snapping, and JSON persistence.

---

## 5. How to Add a New Data Provider

Data providers implement the `DataProvider` interface in `src/data/DataProvider.ts`:

```typescript
export interface DataProvider {
  name: string;
  supports(symbol: string): boolean;
  fetchHistory(symbol: string, interval: Timeframe, range?: RangePreset): Promise<Bar[]>;
  subscribeLive?(symbol: string, interval: Timeframe, onTick: (bar: Bar) => void): () => void;
}
```

Register the new provider inside `src/data/DataService.ts` in the provider cascade list.

---

## 6. Development & Testing

```bash
# Install dependencies
npm install

# Run unit tests (Vitest)
npm run test

# Run local development server
npm run dev

# Build production bundle
npm run build
```

---

## 7. Open-Source Licenses & Attributions

- **TradingView Lightweight Charts**: Apache License 2.0. Copyright (c) 2026 TradingView, Inc.
- **lightweight-charts-drawing**: MIT License. Copyright (c) 2026 deepentropy.
- **Lucide Icons**: ISC License. Copyright (c) Lucide Contributors.
- See `THIRD_PARTY_LICENSES.md` for full license texts.
