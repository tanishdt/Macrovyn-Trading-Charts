import { Bar, Timeframe, RangePreset, SymbolInfo } from '@/types';
import { DataProvider } from './DataProvider';
import { BinanceProvider, LiveTickerQuote } from './BinanceProvider';
import { YahooProxyProvider } from './YahooProxyProvider';
import { FredProvider } from './FredProvider';
import { MACROVYN_UNIVERSE, findSymbols } from './universe';
import { isExpression, extractSymbolsFromExpression, evaluateExpressionBars } from '@/utils/expressionParser';
import { normalizeAndDedupeBars } from '@/utils/barResampler';

export type { LiveTickerQuote };

class DataService {
  private binance = new BinanceProvider();
  private yahoo = new YahooProxyProvider();
  private fred = new FredProvider();

  private cache = new Map<string, { timestamp: number; bars: Bar[]; source: string }>();
  private readonly CACHE_TTL_MS = 12000;

  getDataSourceLabel(symbol: string): string {
    const norm = symbol.trim().toUpperCase();
    if (isExpression(norm)) {
      const subs = extractSymbolsFromExpression(norm);
      if (subs.length > 0 && subs.every(s => this.binance.supports(s))) {
        return 'Binance / Futures Spread';
      }
      return 'Computed Multi-Source Spread';
    }
    if (this.binance.supports(norm)) return 'Binance Public API (Direct)';
    if (norm.startsWith('FRED:')) return 'St. Louis Fed (FRED)';
    if (norm.startsWith('ECB:')) return 'European Central Bank (ECB)';
    return 'Delayed Market Proxy';
  }

  async searchSymbols(query: string, includeRemote = true): Promise<SymbolInfo[]> {
    const q = query.trim().toUpperCase();
    const localMatches = findSymbols(q);
    if (!q) return localMatches;

    const seen = new Set(localMatches.map(s => s.symbol.toUpperCase()));
    const combined: SymbolInfo[] = [...localMatches];

    if (!includeRemote) return combined;

    // 1. Live Binance Exchange Spot Directory (~1,400+ pairs)
    try {
      const binancePairs = await this.binance.fetchAllSpotSymbols();
      for (const item of binancePairs) {
        const upSym = item.symbol.toUpperCase();
        if (seen.has(upSym)) continue;
        if (upSym.includes(q) || item.name.toUpperCase().includes(q)) {
          seen.add(upSym);
          combined.push(item);
          if (combined.length >= 45) break;
        }
      }
    } catch {
      // Ignore network errors on directory enrichment
    }

    // 2. Fallback proxy search for equities/ETFs when query has >= 2 chars (skip on math formulas)
    if (q.length >= 2 && !isExpression(q) && combined.length < 30) {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          const quotes: any[] = data?.quotes || [];
          for (const item of quotes) {
            if (!item.symbol || item.quoteType === 'OPTION') continue;
            const upSym = String(item.symbol).toUpperCase();
            if (seen.has(upSym)) continue;
            seen.add(upSym);

            let cat: SymbolInfo['category'] = 'equity-us';
            if (upSym.endsWith('.NS') || upSym.endsWith('.BO')) cat = 'equity-in';
            else if (item.quoteType === 'INDEX' || upSym.startsWith('^')) cat = 'index';
            else if (item.quoteType === 'CURRENCY' || upSym.endsWith('=X')) cat = 'forex';
            else if (item.quoteType === 'FUTURE' || upSym.endsWith('=F')) cat = 'commodity';

            combined.push({
              symbol: upSym,
              name: item.shortname || item.longname || upSym,
              category: cat,
              exchange: `${item.exchDisp || item.exchange || 'Market'} (Proxy)`,
              description: `${item.quoteType || 'Instrument'} via Proxy`
            });
            if (combined.length >= 60) break;
          }
        }
      } catch {
        // Ignore remote search failure
      }
    }

    // Sort: Exact matches first, then Crypto (Binance) / Official Macro (FRED/ECB), then Proxy
    const rankScore = (s: SymbolInfo) => {
      const up = s.symbol.toUpperCase();
      if (up === q) return 0;
      if (up.startsWith(q)) return 1;
      if (s.category === 'crypto') return 2;
      if (s.category === 'macro' || s.exchange === 'ECB') return 3;
      if (MACROVYN_UNIVERSE.some(m => m.symbol.toUpperCase() === up)) return 4;
      return 5;
    };

    combined.sort((a, b) => rankScore(a) - rankScore(b));
    return combined.slice(0, 60);
  }

  async fetchHistory(
    symbol: string,
    interval: Timeframe,
    range?: RangePreset,
    bypassCache = false
  ): Promise<Bar[]> {
    const cleanSymbol = symbol.trim().toUpperCase();
    const cacheKey = `${cleanSymbol}_${interval}_${range || 'default'}`;
    const cached = this.cache.get(cacheKey);
    const now = Date.now();
    if (!bypassCache && cached && now - cached.timestamp < this.CACHE_TTL_MS) {
      return cached.bars;
    }

    if (isExpression(cleanSymbol)) {
      const subSymbols = extractSymbolsFromExpression(cleanSymbol);
      const seriesMap: Record<string, Bar[]> = {};

      await Promise.all(
        subSymbols.map(async (sub) => {
          seriesMap[sub] = await this.fetchHistory(sub, interval, range, bypassCache);
        })
      );

      const computed = evaluateExpressionBars(cleanSymbol, seriesMap);
      if (computed.length === 0) {
        throw new Error(`Live Data Unavailable: No aligned timestamps found for expression "${cleanSymbol}"`);
      }
      this.cache.set(cacheKey, { timestamp: now, bars: computed, source: 'Spread' });
      return computed;
    }

    const providers: DataProvider[] = [];
    if (this.fred.supports(cleanSymbol)) {
      providers.push(this.fred);
    } else if (this.binance.supports(cleanSymbol)) {
      providers.push(this.binance);
    } else {
      providers.push(this.yahoo);
    }

    let lastError: Error | null = null;
    for (const provider of providers) {
      try {
        const bars = await provider.fetchHistory(cleanSymbol, interval, range);
        if (bars && bars.length > 0) {
          this.cache.set(cacheKey, { timestamp: now, bars, source: provider.name });
          return bars;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`Provider [${provider.name}] failed for ${cleanSymbol}:`, err.message);
      }
    }

    throw new Error(`Live Data Unavailable: ${cleanSymbol} (${lastError ? lastError.message : 'All sources failed'})`);
  }

  /**
   * Fetches older historical candles strictly before `beforeTimeSec` for seamless pan-left backfill.
   */
  async fetchOlderHistory(symbol: string, interval: Timeframe, beforeTimeSec: number): Promise<Bar[]> {
    const cleanSymbol = symbol.trim().toUpperCase();

    if (isExpression(cleanSymbol)) {
      const subSymbols = extractSymbolsFromExpression(cleanSymbol);
      const seriesMap: Record<string, Bar[]> = {};
      await Promise.all(
        subSymbols.map(async (sub) => {
          const older = await this.fetchOlderHistory(sub, interval, beforeTimeSec);
          seriesMap[sub] = older;
        })
      );
      if (Object.values(seriesMap).some(arr => arr.length === 0)) {
        return [];
      }
      return evaluateExpressionBars(cleanSymbol, seriesMap);
    }

    if (this.binance.supports(cleanSymbol) && this.binance.fetchOlderHistory) {
      try {
        const older = await this.binance.fetchOlderHistory(cleanSymbol, interval, beforeTimeSec);
        return normalizeAndDedupeBars(older.filter(b => b.time < beforeTimeSec));
      } catch {
        return [];
      }
    }

    return [];
  }

  async fetchWatchlistQuotes(symbols: string[]): Promise<Record<string, LiveTickerQuote>> {
    return this.binance.fetchTickers24h(symbols);
  }

  subscribeLive(
    symbol: string,
    interval: Timeframe,
    onTick: (bar: Bar) => void,
    onStatusChange?: (connected: boolean) => void
  ): () => void {
    const cleanSymbol = symbol.trim().toUpperCase();
    if (isExpression(cleanSymbol)) {
      if (onStatusChange) onStatusChange(true);
      const timer = setInterval(async () => {
        try {
          const bars = await this.fetchHistory(cleanSymbol, interval, undefined, true);
          if (bars.length > 0) {
            onTick(bars[bars.length - 1]);
          }
        } catch {
          // ignore transient poll errors
        }
      }, 5000);
      return () => {
        if (onStatusChange) onStatusChange(false);
        clearInterval(timer);
      };
    }

    if (this.binance.supports(cleanSymbol) && this.binance.subscribeLive) {
      return this.binance.subscribeLive(cleanSymbol, interval, onTick, onStatusChange);
    }

    if (onStatusChange) onStatusChange(false);
    const pollTimer = setInterval(async () => {
      try {
        const bars = await this.fetchHistory(symbol, interval);
        if (bars.length > 0) {
          onTick(bars[bars.length - 1]);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 30000);

    return () => clearInterval(pollTimer);
  }
}

export const dataService = new DataService();
