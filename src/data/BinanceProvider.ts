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

const BINANCE_WS_ENDPOINTS = [
  'wss://data-stream.binance.vision',
  'wss://stream.binance.com:9443'
];

export class BinanceProvider implements DataProvider {
  name = 'Binance Exchange';

  private spotDirectoryCache: SymbolInfo[] | null = null;
  private directoryFetchedAt = 0;
  private directoryPromise: Promise<SymbolInfo[]> | null = null;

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

        return data.map(item => ({
          time: Math.floor(item[0] / 1000),
          open: parseFloat(item[1]),
          high: parseFloat(item[2]),
          low: parseFloat(item[3]),
          close: parseFloat(item[4]),
          volume: parseFloat(item[5])
        }));
      } catch (err: any) {
        lastError = err;
      }
    }

    // Failover to Coinbase Exchange public candles for standard USD-pegged pairs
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
      for (const base of BINANCE_REST_ENDPOINTS) {
        try {
          const res = await fetch(`${base}/api/v3/exchangeInfo?permissions=SPOT`);
          if (!res.ok) continue;
          const payload = await res.json();
          const list: any[] = payload?.symbols || [];
          const out: SymbolInfo[] = [];
          for (const s of list) {
            if (s.status !== 'TRADING') continue;
            if (!['USDT', 'USDC', 'FDUSD', 'BTC', 'ETH'].includes(s.quoteAsset)) continue;
            out.push({
              symbol: s.symbol,
              name: `${s.baseAsset} / ${s.quoteAsset}`,
              category: 'crypto',
              exchange: 'Binance',
              currency: s.quoteAsset,
              description: `Live ${s.baseAsset} Spot Pair on Binance`
            });
          }
          this.spotDirectoryCache = out;
          this.directoryFetchedAt = Date.now();
          this.directoryPromise = null;
          return out;
        } catch {
          // Try fallback endpoint
        }
      }
      this.directoryPromise = null;
      return this.spotDirectoryCache || [];
    })();

    return this.directoryPromise;
  }

  async fetchTickers24h(symbols: string[]): Promise<Record<string, LiveTickerQuote>> {
    const supported = symbols
      .map(s => s.trim().toUpperCase())
      .filter(s => this.supports(s));

    if (supported.length === 0) return {};

    const uniqueSymbols = Array.from(new Set(supported));
    const encodedParam = encodeURIComponent(JSON.stringify(uniqueSymbols));

    for (const base of BINANCE_REST_ENDPOINTS) {
      try {
        const res = await fetch(`${base}/api/v3/ticker/24hr?symbols=${encodedParam}`);
        if (!res.ok) continue;
        const rows: any[] = await res.json();
        if (!Array.isArray(rows)) continue;

        const out: Record<string, LiveTickerQuote> = {};
        for (const row of rows) {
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
        }
        return out;
      } catch {
        // Try next Binance endpoint
      }
    }

    return {};
  }

  subscribeLive(
    symbol: string,
    interval: Timeframe,
    onTick: (bar: Bar) => void,
    onStatusChange?: (connected: boolean) => void
  ): () => void {
    const formattedSymbol = symbol.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const bi = this.mapInterval(interval);

    let ws: WebSocket | null = null;
    let isClosed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let endpointIdx = 0;

    const connect = () => {
      if (isClosed) return;
      const baseWs = BINANCE_WS_ENDPOINTS[endpointIdx % BINANCE_WS_ENDPOINTS.length];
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
