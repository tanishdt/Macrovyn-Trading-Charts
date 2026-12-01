import { Bar, Timeframe, RangePreset, SymbolInfo } from '@/types';
import { DataProvider } from './DataProvider';

export interface LiveTickerQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume?: number;
}

const BINANCE_REST_ENDPOINTS = [
  'https://data-api.binance.vision',
  'https://api.binance.com'
];

const BINANCE_FUTURES_REST = 'https://fapi.binance.com';
const BINANCE_FUTURES_WS = 'wss://fstream.binance.com';

const BINANCE_WS_ENDPOINTS = [
  'wss://data-stream.binance.vision',
  'wss://stream.binance.com:9443'
];

export class BinanceProvider implements DataProvider {
  name = 'Binance Exchange';

  private spotDirectoryCache: SymbolInfo[] | null = null;
  private directoryFetchedAt = 0;
  private directoryPromise: Promise<SymbolInfo[]> | null = null;
  private symbolMarketMap = new Map<string, 'spot' | 'futures'>();

  supports(symbol: string): boolean {
    const s = symbol.toUpperCase().trim();
    if (!s || /[^A-Z0-9]/.test(s)) {
      return false;
    }
    return (
      s.endsWith('USDT') ||
      s.endsWith('USDC') ||
      s.endsWith('FDUSD') ||
      s.endsWith('BTC') ||
      s.endsWith('ETH')
    );
  }

  private mapInterval(interval: Timeframe): string {
    switch (interval) {
      case '1m': return '1m';
      case '3m': return '3m';
      case '5m': return '5m';
      case '15m': return '15m';
      case '30m': return '30m';
      case '1h': return '1h';
      case '2h': return '2h';
      case '4h': return '4h';
      case '1D': return '1d';
      case '1W': return '1w';
      case '1M': return '1M';
      default: return '1d';
    }
  }

  private mapCoinbaseGranularity(interval: Timeframe): number | null {
    switch (interval) {
      case '1m': return 60;
      case '5m': return 300;
      case '15m': return 900;
      case '1h': return 3600;
      case '1D': return 86400;
      default: return null;
    }
  }

  private getLimitForRange(range?: RangePreset): number {
    if (!range) return 1000;
    switch (range) {
      case '1D':
      case '5D':
      case '1M':
      case '3M':
      case '6M':
      case 'YTD':
      case '1Y':
      case '5Y':
      case 'ALL':
        return 1000;
    }
  }

  async fetchHistory(symbol: string, interval: Timeframe, range?: RangePreset): Promise<Bar[]> {
    const formattedSymbol = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const bi = this.mapInterval(interval);
    const limit = this.getLimitForRange(range);

    let lastError: Error | null = null;

    const mapKlines = (data: any[][]): Bar[] =>
      data.map(item => ({
        time: Math.floor(item[0] / 1000),
        open: parseFloat(item[1]),
        high: parseFloat(item[2]),
        low: parseFloat(item[3]),
        close: parseFloat(item[4]),
        volume: parseFloat(item[5])
      }));

    // If previously known to live on Binance USD-M Futures (e.g. XAUUSDT), query Futures directly first
    if (this.symbolMarketMap.get(formattedSymbol) === 'futures') {
      try {
        const res = await fetch(`${BINANCE_FUTURES_REST}/fapi/v1/klines?symbol=${formattedSymbol}&interval=${bi}&limit=${limit}`);
        if (res.ok) {
          const data: any[][] = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return mapKlines(data);
          }
        }
      } catch (err: any) {
        lastError = err;
      }
    }

    // 1. Primary: Binance Spot Public REST
    for (const base of BINANCE_REST_ENDPOINTS) {
      try {
        const url = `${base}/api/v3/klines?symbol=${formattedSymbol}&interval=${bi}&limit=${limit}`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const data: any[][] = await res.json();
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Empty Binance klines response');
        }

        this.symbolMarketMap.set(formattedSymbol, 'spot');
        return mapKlines(data);
      } catch (err: any) {
        lastError = err;
      }
    }

    // 2. Failover: Binance USD-M Futures REST (for perpetual-only contracts like XAUUSDT, XAGUSDT, 1000PEPEUSDT)
    try {
      const fUrl = `${BINANCE_FUTURES_REST}/fapi/v1/klines?symbol=${formattedSymbol}&interval=${bi}&limit=${limit}`;
      const res = await fetch(fUrl);
      if (res.ok) {
        const data: any[][] = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          this.symbolMarketMap.set(formattedSymbol, 'futures');
          return mapKlines(data);
        }
      }
    } catch (err: any) {
      lastError = err;
    }

    // 3. Failover: Coinbase Exchange public candles for standard USD-pegged pairs
    const gran = this.mapCoinbaseGranularity(interval);
    if (gran && (formattedSymbol.endsWith('USDT') || formattedSymbol.endsWith('USDC'))) {
      try {
        const baseAsset = formattedSymbol.replace(/(USDT|USDC)$/, '');
        const cbUrl = `https://api.exchange.coinbase.com/products/${baseAsset}-USD/candles?granularity=${gran}`;
        const res = await fetch(cbUrl);
        if (res.ok) {
          const rows: number[][] = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            return rows
              .map(r => ({
                time: r[0],
                low: r[1],
                high: r[2],
                open: r[3],
                close: r[4],
                volume: r[5]
              }))
              .sort((a, b) => a.time - b.time);
          }
        }
      } catch {
        // Ignore Coinbase failover error and report primary error
      }
    }

    throw new Error(`Binance exchange query failed (${lastError ? lastError.message : 'unavailable'})`);
  }

  /** Fetch full live spot market pairs directory from Binance exchangeInfo (cached 15m) */
  async fetchAllSpotSymbols(): Promise<SymbolInfo[]> {
    const now = Date.now();
    if (this.spotDirectoryCache && now - this.directoryFetchedAt < 900000) {
      return this.spotDirectoryCache;
    }
    if (this.directoryPromise) {
      return this.directoryPromise;
    }

    this.directoryPromise = (async () => {
      const seen = new Set<string>();
      const out: SymbolInfo[] = [];

      for (const base of BINANCE_REST_ENDPOINTS) {
        try {
          const res = await fetch(`${base}/api/v3/exchangeInfo?permissions=SPOT`);
          if (!res.ok) continue;
          const payload = await res.json();
          const list: any[] = payload?.symbols || [];
          for (const s of list) {
            if (s.status !== 'TRADING') continue;
            if (!['USDT', 'USDC', 'FDUSD', 'BTC', 'ETH'].includes(s.quoteAsset)) continue;
            seen.add(s.symbol);
            out.push({
              symbol: s.symbol,
              name: `${s.baseAsset} / ${s.quoteAsset}`,
              category: 'crypto',
              exchange: 'Binance',
              currency: s.quoteAsset,
              description: `Live ${s.baseAsset} Spot Pair on Binance`
            });
          }
          break;
        } catch {
          // Try fallback endpoint
        }
      }

      // Enrich with Binance USD-M Futures perpetual contracts (e.g. XAUUSDT, XAGUSDT) not present in Spot
      try {
        const resF = await fetch(`${BINANCE_FUTURES_REST}/fapi/v1/exchangeInfo`);
        if (resF.ok) {
          const payload = await resF.json();
          const list: any[] = payload?.symbols || [];
          for (const s of list) {
            if (s.status !== 'TRADING' || seen.has(s.symbol)) continue;
            if (!['USDT', 'USDC'].includes(s.quoteAsset)) continue;
            seen.add(s.symbol);
            out.push({
              symbol: s.symbol,
              name: `${s.baseAsset} / ${s.quoteAsset} Perp`,
              category: 'crypto',
              exchange: 'Binance Futures',
              currency: s.quoteAsset,
              description: `Live ${s.baseAsset} Futures Perpetual on Binance`
            });
          }
        }
      } catch {
        // Ignore Futures directory errors
      }

      if (out.length > 0) {
        this.spotDirectoryCache = out;
        this.directoryFetchedAt = Date.now();
      }
      this.directoryPromise = null;
      return out.length > 0 ? out : this.spotDirectoryCache || [];
    })();

    return this.directoryPromise;
  }

  async fetchTickers24h(symbols: string[]): Promise<Record<string, LiveTickerQuote>> {
    const supported = symbols
      .map(s => s.trim().toUpperCase())
      .filter(s => this.supports(s));

    if (supported.length === 0) return {};

    const uniqueSymbols = Array.from(new Set(supported));
    const spotCandidates = uniqueSymbols.filter(s => this.symbolMarketMap.get(s) !== 'futures');
    const out: Record<string, LiveTickerQuote> = {};

    const parseTickerRow = (row: any) => {
      const price = parseFloat(row.lastPrice);
      const change = parseFloat(row.priceChange);
      const changePercent = parseFloat(row.priceChangePercent);
      const volume = parseFloat(row.quoteVolume);
      if (!isNaN(price)) {
        out[row.symbol] = {
          symbol: row.symbol,
          price,
          change: isNaN(change) ? 0 : change,
          changePercent: isNaN(changePercent) ? 0 : changePercent,
          volume: isNaN(volume) ? 0 : volume
        };
      }
    };

    if (spotCandidates.length > 0) {
      let spotBatchOk = false;
      const encodedParam = encodeURIComponent(JSON.stringify(spotCandidates));

      for (const base of BINANCE_REST_ENDPOINTS) {
        try {
          const res = await fetch(`${base}/api/v3/ticker/24hr?symbols=${encodedParam}`);
          if (!res.ok) continue;
          const rows: any[] = await res.json();
          if (!Array.isArray(rows)) continue;
          rows.forEach(parseTickerRow);
          spotBatchOk = true;
          break;
        } catch {
          // Try next Binance endpoint
        }
      }

      // If batch rejected (e.g. contains a futures-only symbol like XAUUSDT), query individually cleanly
      if (!spotBatchOk) {
        await Promise.all(
          spotCandidates.map(async (sym) => {
            try {
              const res = await fetch(`${BINANCE_REST_ENDPOINTS[0]}/api/v3/ticker/24hr?symbol=${sym}`);
              if (res.ok) parseTickerRow(await res.json());
            } catch {
              // Fall through to futures check below
            }
          })
        );
      }
    }

    // Resolve any remaining symbols (e.g. XAUUSDT, XAGUSDT) from Binance USD-M Futures 24hr endpoint
    const missing = uniqueSymbols.filter(s => !out[s]);
    if (missing.length > 0) {
      await Promise.all(
        missing.map(async (sym) => {
          try {
            const res = await fetch(`${BINANCE_FUTURES_REST}/fapi/v1/ticker/24hr?symbol=${sym}`);
            if (res.ok) {
              parseTickerRow(await res.json());
              this.symbolMarketMap.set(sym, 'futures');
            }
          } catch {
            // Ignore unreachable quote
          }
        })
      );
    }

    return out;
  }

  subscribeLive(
    symbol: string,
    interval: Timeframe,
    onTick: (bar: Bar) => void,
    onStatusChange?: (connected: boolean) => void
  ): () => void {
    const upperSym = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const formattedSymbol = upperSym.toLowerCase();
    const bi = this.mapInterval(interval);

    let ws: WebSocket | null = null;
    let isClosed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let endpointIdx = 0;

    const connect = () => {
      if (isClosed) return;
      const wsEndpoints =
        this.symbolMarketMap.get(upperSym) === 'futures'
          ? [BINANCE_FUTURES_WS]
          : this.symbolMarketMap.get(upperSym) === 'spot'
            ? BINANCE_WS_ENDPOINTS
            : [...BINANCE_WS_ENDPOINTS, BINANCE_FUTURES_WS];
      const baseWs = wsEndpoints[endpointIdx % wsEndpoints.length];
      const wsUrl = `${baseWs}/ws/${formattedSymbol}@kline_${bi}`;

      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (!isClosed && onStatusChange) onStatusChange(true);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg && msg.k) {
              const k = msg.k;
              const bar: Bar = {
                time: Math.floor(k.t / 1000),
                open: parseFloat(k.o),
                high: parseFloat(k.h),
                low: parseFloat(k.l),
                close: parseFloat(k.c),
                volume: parseFloat(k.v)
              };
              onTick(bar);
            }
          } catch (e) {
            console.error('Binance WS parse error:', e);
          }
        };

        ws.onerror = () => {
          if (ws) ws.close();
        };

        ws.onclose = () => {
          if (!isClosed) {
            if (onStatusChange) onStatusChange(false);
            endpointIdx++;
            reconnectTimer = setTimeout(connect, 2500);
          }
        };
      } catch {
        if (!isClosed) {
          if (onStatusChange) onStatusChange(false);
          endpointIdx++;
          reconnectTimer = setTimeout(connect, 4000);
        }
      }
    };

    connect();

    return () => {
      isClosed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (onStatusChange) onStatusChange(false);
      if (ws) {
        ws.close();
        ws = null;
      }
    };
  }
}
