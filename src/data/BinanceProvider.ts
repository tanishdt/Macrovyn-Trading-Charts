import { Bar, Timeframe, RangePreset, SymbolInfo } from '@/types';
import { DataProvider } from './DataProvider';
import { normalizeAndDedupeBars, resampleBars } from '@/utils/barResampler';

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

// Direct *USD crypto tickers that map seamlessly to Binance USDT streams + pre-2017 history
const CRYPTO_USD_ALIASES = new Set([
  'BTCUSD',
  'ETHUSD',
  'SOLUSD',
  'BNBUSD',
  'XRPUSD',
  'ADAUSD',
  'DOGEUSD',
  'AVAXUSD',
  'LINKUSD',
  'SUIUSD',
  'TONUSD',
  'DOTUSD',
  'NEARUSD',
  'LTCUSD',
  'BCHUSD',
  'PEPEUSD',
  'PAXGUSD',
  'XAUUSD',
  'XAGUSD'
]);

const BITSTAMP_BTC_CHUNKS = [
  { start: 1313625600, limit: 1000 }, // 2011-08-18 .. 2014-05-13
  { start: 1400025600, limit: 1000 }, // 2014-05-14 .. 2017-02-06
  { start: 1486425600, limit: 250 }   // 2017-02-07 .. 2017-10-14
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
    if (CRYPTO_USD_ALIASES.has(s)) {
      return true;
    }
    return (
      s.endsWith('USDT') ||
      s.endsWith('USDC') ||
      s.endsWith('FDUSD') ||
      s.endsWith('BTC') ||
      s.endsWith('ETH')
    );
  }

  private toBinanceSymbol(symbol: string): string {
    const upper = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (CRYPTO_USD_ALIASES.has(upper)) {
      return `${upper}T`;
    }
    return upper;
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

  private getInitialPageBudget(interval: Timeframe): number {
    switch (interval) {
      case '1M':
      case '1W':
        return 2; // Covers ~19-38+ years
      case '1D':
        return 6; // 6,000 days (~16.4 years) -> reaches Binance Spot inception (Aug 2017) cleanly
      case '4h':
        return 5; // 5,000 bars (~833 days) upfront + lazy pan-left backfill beyond that
      case '2h':
      case '1h':
        return 4;
      default:
        return 4; // 4,000 bars upfront on sub-hourly intervals + pan-left backfill
    }
  }

  private mapKlines(data: any[][]): Bar[] {
    return data.map(item => ({
      time: Math.floor(item[0] / 1000),
      open: parseFloat(item[1]),
      high: parseFloat(item[2]),
      low: parseFloat(item[3]),
      close: parseFloat(item[4]),
      volume: parseFloat(item[5])
    }));
  }

  private async fetchPagedBinance(
    buildUrl: (endTimeMs?: number) => string,
    maxPages: number,
    beforeTimeSec?: number
  ): Promise<Bar[]> {
    const collected: Bar[] = [];
    let endTimeMs: number | undefined = beforeTimeSec ? Math.floor(beforeTimeSec * 1000) - 1 : undefined;

    for (let page = 0; page < maxPages; page++) {
      const res = await fetch(buildUrl(endTimeMs));
      if (!res.ok) {
        if (page === 0) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        break;
      }
      const data: any[][] = await res.json();
      if (!Array.isArray(data) || data.length === 0) break;

      const chunk = this.mapKlines(data);
      collected.unshift(...chunk);

      if (chunk.length < 1000) break; // Reached earliest bar listed on Binance
      const nextEnd = Math.floor(data[0][0]) - 1;
      if (endTimeMs !== undefined && nextEnd >= endTimeMs) break;
      endTimeMs = nextEnd;
    }

    return normalizeAndDedupeBars(collected);
  }

  /**
   * Fetches pre-2017 real Bitcoin history cleanly:
   * - 2011-08-18 .. 2017-08-16 from Bitstamp public OHLC API
   * - 2010-08-18 .. 2011-08-17 (priced market trades) from Blockchain.info public API
   */
  private async fetchPreBinanceBtcHistory(interval: Timeframe, beforeTsSec: number): Promise<Bar[]> {
    if (interval !== '1D' && interval !== '1W' && interval !== '1M') {
      return [];
    }

    const dailyBars: Bar[] = [];

    const bitstampPromise = Promise.all(
      BITSTAMP_BTC_CHUNKS.map(async ({ start, limit }) => {
        if (start >= beforeTsSec) return [] as Bar[];
        try {
          const url = `https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=${limit}&start=${start}`;
          const res = await fetch(url);
          if (!res.ok) return [] as Bar[];
          const payload = await res.json();
          const rows: any[] = payload?.data?.ohlc || [];
          return rows
            .map((r) => ({
              time: parseInt(r.timestamp, 10),
              open: parseFloat(r.open),
              high: parseFloat(r.high),
              low: parseFloat(r.low),
              close: parseFloat(r.close),
              volume: parseFloat(r.volume) || 0
            }))
            .filter((b) => isFinite(b.time) && b.time < beforeTsSec && b.close > 0);
        } catch {
          return [] as Bar[];
        }
      })
    );

    const blockchainPromise = (async (): Promise<Bar[]> => {
      try {
        const res = await fetch(
          'https://api.blockchain.info/charts/market-price?timespan=all&format=json&cors=true'
        );
        if (!res.ok) return [];
        const payload = await res.json();
        const values: Array<{ x: number; y: number }> = payload?.values || [];
        const out: Bar[] = [];
        for (const pt of values) {
          const dayTs = Math.floor(pt.x / 86400) * 86400;
          if (dayTs >= 1313625600 || dayTs >= beforeTsSec) continue; // Strictly before Bitstamp start (2011-08-18)
          if (!isFinite(pt.y) || pt.y <= 0) continue; // Only priced trades (starts 2010-08-18 at $0.07)
          out.push({
            time: dayTs,
            open: pt.y,
            high: pt.y,
            low: pt.y,
            close: pt.y,
            volume: 0
          });
        }
        return out;
      } catch {
        return [];
      }
    })();

    const [bsChunks, bcBars] = await Promise.all([bitstampPromise, blockchainPromise]);
    dailyBars.push(...bcBars);
    for (const chunk of bsChunks) {
      dailyBars.push(...chunk);
    }

    const dedupedDaily = normalizeAndDedupeBars(dailyBars);
    if (dedupedDaily.length === 0) return [];

    if (interval === '1W' || interval === '1M') {
      return resampleBars(dedupedDaily, interval);
    }
    return dedupedDaily;
  }

  private async fetchBinanceCore(
    formattedSymbol: string,
    interval: Timeframe,
    maxPages: number,
    beforeTimeSec?: number
  ): Promise<Bar[]> {
    const bi = this.mapInterval(interval);
    let lastErrorMessage = '';

    const trySpot = async () => {
      for (const base of BINANCE_REST_ENDPOINTS) {
        try {
          const bars = await this.fetchPagedBinance(
            (endMs) =>
              `${base}/api/v3/klines?symbol=${formattedSymbol}&interval=${bi}&limit=1000${endMs ? `&endTime=${endMs}` : ''}`,
            maxPages,
            beforeTimeSec
          );
          if (bars.length > 0) {
            this.symbolMarketMap.set(formattedSymbol, 'spot');
            return bars;
          }
        } catch (err: any) {
          lastErrorMessage = err?.message || String(err);
        }
      }
      return [] as Bar[];
    };

    const tryFutures = async () => {
      try {
        const bars = await this.fetchPagedBinance(
          (endMs) =>
            `${BINANCE_FUTURES_REST}/fapi/v1/klines?symbol=${formattedSymbol}&interval=${bi}&limit=1000${endMs ? `&endTime=${endMs}` : ''}`,
          maxPages,
          beforeTimeSec
        );
        if (bars.length > 0) {
          this.symbolMarketMap.set(formattedSymbol, 'futures');
          return bars;
        }
      } catch (err: any) {
        lastErrorMessage = err?.message || String(err);
      }
      return [] as Bar[];
    };

    if (this.symbolMarketMap.get(formattedSymbol) === 'futures') {
      const fBars = await tryFutures();
      if (fBars.length > 0) return fBars;
    }

    const spotBars = await trySpot();
    if (spotBars.length > 0) return spotBars;

    const futuresBars = await tryFutures();
    if (futuresBars.length > 0) return futuresBars;

    if (beforeTimeSec !== undefined) {
      return [];
    }

    // Failover: Coinbase Exchange public candles for standard USD-pegged pairs
    const gran = this.mapCoinbaseGranularity(interval);
    if (gran && (formattedSymbol.endsWith('USDT') || formattedSymbol.endsWith('USDC'))) {
      try {
        const baseAsset = formattedSymbol.replace(/(USDT|USDC)$/, '');
        const cbUrl = `https://api.exchange.coinbase.com/products/${baseAsset}-USD/candles?granularity=${gran}`;
        const res = await fetch(cbUrl);
        if (res.ok) {
          const rows: number[][] = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            return normalizeAndDedupeBars(
              rows.map(r => ({
                time: r[0],
                low: r[1],
                high: r[2],
                open: r[3],
                close: r[4],
                volume: r[5]
              }))
            );
          }
        }
      } catch {
        // Ignore Coinbase failover error
      }
    }

    throw new Error(`Binance exchange query failed (${lastErrorMessage || 'unavailable'})`);
  }

  async fetchHistory(symbol: string, interval: Timeframe, _range?: RangePreset): Promise<Bar[]> {
    const formattedSymbol = this.toBinanceSymbol(symbol);
    const maxPages = this.getInitialPageBudget(interval);

    const isBtc = formattedSymbol === 'BTCUSDT' || formattedSymbol === 'BTCUSDC' || formattedSymbol === 'BTCFDUSD';
    const preHistoryPromise =
      isBtc && (interval === '1D' || interval === '1W' || interval === '1M')
        ? this.fetchPreBinanceBtcHistory(interval, 1502928000) // Strictly before Binance BTC launch (2017-08-17)
        : Promise.resolve([] as Bar[]);

    const [binanceBars, preBtcBars] = await Promise.all([
      this.fetchBinanceCore(formattedSymbol, interval, maxPages),
      preHistoryPromise
    ]);

    if (preBtcBars.length > 0 && binanceBars.length > 0) {
      const binanceFirst = binanceBars[0].time;
      const olderOnly = preBtcBars.filter(b => b.time < binanceFirst);
      return normalizeAndDedupeBars([...olderOnly, ...binanceBars]);
    }

    return binanceBars;
  }

  async fetchOlderHistory(symbol: string, interval: Timeframe, beforeTimeSec: number): Promise<Bar[]> {
    const formattedSymbol = this.toBinanceSymbol(symbol);
    const binanceOlder = await this.fetchBinanceCore(formattedSymbol, interval, 4, beforeTimeSec);
    if (binanceOlder.length > 0) return binanceOlder;

    const isBtc = formattedSymbol === 'BTCUSDT' || formattedSymbol === 'BTCUSDC' || formattedSymbol === 'BTCFDUSD';
    if (isBtc && beforeTimeSec > 1282089600 && (interval === '1D' || interval === '1W' || interval === '1M')) {
      const preBtc = await this.fetchPreBinanceBtcHistory(interval, beforeTimeSec);
      return preBtc.filter(b => b.time < beforeTimeSec);
    }

    return [];
  }

  /** Fetch full live spot & USD-M futures pairs directory from Binance exchangeInfo (cached 15m) */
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
    const aliasMap = new Map<string, string[]>();
    const supported = symbols
      .map(s => s.trim().toUpperCase())
      .filter(s => this.supports(s));

    if (supported.length === 0) return {};

    for (const orig of supported) {
      const mapped = this.toBinanceSymbol(orig);
      const list = aliasMap.get(mapped) || [];
      list.push(orig);
      aliasMap.set(mapped, list);
    }

    const uniqueMapped = Array.from(aliasMap.keys());
    const spotCandidates = uniqueMapped.filter(s => this.symbolMarketMap.get(s) !== 'futures');
    const out: Record<string, LiveTickerQuote> = {};

    const recordQuote = (binanceSym: string, row: any) => {
      const price = parseFloat(row.lastPrice);
      const change = parseFloat(row.priceChange);
      const changePercent = parseFloat(row.priceChangePercent);
      const volume = parseFloat(row.quoteVolume);
      if (!isNaN(price)) {
        const qBase = {
          price,
          change: isNaN(change) ? 0 : change,
          changePercent: isNaN(changePercent) ? 0 : changePercent,
          volume: isNaN(volume) ? 0 : volume
        };
        const originals = aliasMap.get(binanceSym) || [binanceSym];
        for (const orig of originals) {
          out[orig] = { symbol: orig, ...qBase };
        }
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
          rows.forEach(row => recordQuote(row.symbol, row));
          spotBatchOk = true;
          break;
        } catch {
          // Try next Binance endpoint
        }
      }

      if (!spotBatchOk) {
        await Promise.all(
          spotCandidates.map(async (sym) => {
            try {
              const res = await fetch(`${BINANCE_REST_ENDPOINTS[0]}/api/v3/ticker/24hr?symbol=${sym}`);
              if (res.ok) {
                const row = await res.json();
                recordQuote(sym, row);
              }
            } catch {
              // Fall through to futures check below
            }
          })
        );
      }
    }

    const missing = uniqueMapped.filter(mapped => {
      const originals = aliasMap.get(mapped) || [mapped];
      return !out[originals[0]];
    });
    if (missing.length > 0) {
      await Promise.all(
        missing.map(async (sym) => {
          try {
            const res = await fetch(`${BINANCE_FUTURES_REST}/fapi/v1/ticker/24hr?symbol=${sym}`);
            if (res.ok) {
              recordQuote(sym, await res.json());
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
    const upperSym = this.toBinanceSymbol(symbol);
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
