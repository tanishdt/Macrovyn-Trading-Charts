import { Bar, Timeframe, RangePreset } from '@/types';
import { DataProvider } from './DataProvider';
import { normalizeAndDedupeBars, resampleBars } from '@/utils/barResampler';

const YAHOO_CRYPTO_MAP: Record<string, string> = {
  BTCUSD: 'BTC-USD',
  BTCUSDT: 'BTC-USD',
  ETHUSD: 'ETH-USD',
  ETHUSDT: 'ETH-USD',
  SOLUSD: 'SOL-USD',
  SOLUSDT: 'SOL-USD',
  BNBUSD: 'BNB-USD',
  BNBUSDT: 'BNB-USD',
  XRPUSD: 'XRP-USD',
  XRPUSDT: 'XRP-USD',
  ADAUSD: 'ADA-USD',
  ADAUSDT: 'ADA-USD',
  DOGEUSD: 'DOGE-USD',
  DOGEUSDT: 'DOGE-USD',
  LTCUSD: 'LTC-USD',
  LTCUSDT: 'LTC-USD',
  BCHUSD: 'BCH-USD',
  BCHUSDT: 'BCH-USD',
  XAUUSD: 'GC=F',
  XAUUSDT: 'GC=F',
  XAGUSD: 'SI=F',
  XAGUSDT: 'SI=F'
};

export class YahooProxyProvider implements DataProvider {
  name = 'YahooProxy';

  supports(_symbol: string): boolean {
    // Universal fallback provider for non-crypto or crypto fallback
    return true;
  }

  private mapInterval(interval: Timeframe): { interval: string; defaultRange: string; useFullPeriod: boolean } {
    switch (interval) {
      case '1m': return { interval: '1m', defaultRange: '7d', useFullPeriod: false };
      case '3m': return { interval: '5m', defaultRange: '60d', useFullPeriod: false };
      case '5m': return { interval: '5m', defaultRange: '60d', useFullPeriod: false };
      case '15m': return { interval: '15m', defaultRange: '60d', useFullPeriod: false };
      case '30m': return { interval: '30m', defaultRange: '60d', useFullPeriod: false };
      case '1h': return { interval: '1h', defaultRange: '730d', useFullPeriod: false };
      case '2h': return { interval: '1h', defaultRange: '730d', useFullPeriod: false };
      case '4h': return { interval: '1h', defaultRange: '730d', useFullPeriod: false };
      case '1D': return { interval: '1d', defaultRange: 'max', useFullPeriod: true };
      case '1W': return { interval: '1wk', defaultRange: 'max', useFullPeriod: true };
      case '1M': return { interval: '1mo', defaultRange: 'max', useFullPeriod: true };
      default: return { interval: '1d', defaultRange: 'max', useFullPeriod: true };
    }
  }

  async fetchHistory(symbol: string, interval: Timeframe, _range?: RangePreset): Promise<Bar[]> {
    const { interval: yInterval, defaultRange, useFullPeriod } = this.mapInterval(interval);

    const upper = symbol.trim().toUpperCase();
    const ySymbol = YAHOO_CRYPTO_MAP[upper] || symbol.trim();

    const params = new URLSearchParams({
      symbol: ySymbol,
      interval: yInterval
    });

    if (useFullPeriod) {
      // period1=-2208988800 (1900-01-01) retrieves complete multi-decade daily/weekly/monthly history
      params.set('period1', '-2208988800');
      params.set('period2', String(Math.floor(Date.now() / 1000) + 86400));
    } else {
      params.set('range', defaultRange);
    }

    const apiUrl = `/api/history?${params.toString()}`;

    let res: Response;
    try {
      res = await fetch(apiUrl);
    } catch (err: any) {
      throw new Error(`Proxy connection error: ${err.message}`);
    }

    if (!res.ok) {
      throw new Error(`Proxy returned HTTP ${res.status}`);
    }

    const json = await res.json();
    if (!json || !json.chart || !json.chart.result || !json.chart.result[0]) {
      throw new Error('Malformed or empty chart response from proxy');
    }

    const result = json.chart.result[0];
    const timestamps: number[] = result.timestamp || [];
    const indicators = result.indicators?.quote?.[0] || {};
    const opens = indicators.open || [];
    const highs = indicators.high || [];
    const lows = indicators.low || [];
    const closes = indicators.close || [];
    const volumes = indicators.volume || [];

    const rawBars: Bar[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = opens[i];
      const h = highs[i];
      const l = lows[i];
      const c = closes[i];
      if (o === null || h === null || l === null || c === null || isNaN(o) || isNaN(c)) {
        continue;
      }
      rawBars.push({
        time: timestamps[i],
        open: Number(Number(o).toPrecision(10)),
        high: Number(Number(h).toPrecision(10)),
        low: Number(Number(l).toPrecision(10)),
        close: Number(Number(c).toPrecision(10)),
        volume: volumes[i] ? Number(volumes[i]) : 0
      });
    }

    const bars =
      interval === '2h' || interval === '4h'
        ? resampleBars(rawBars, interval)
        : normalizeAndDedupeBars(rawBars);

    if (bars.length === 0) {
      throw new Error('Zero valid bars returned');
    }

    return bars;
  }
}
