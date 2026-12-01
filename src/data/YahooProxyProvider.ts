import { Bar, Timeframe, RangePreset } from '@/types';
import { DataProvider } from './DataProvider';

export class YahooProxyProvider implements DataProvider {
  name = 'YahooProxy';

  supports(_symbol: string): boolean {
    // Universal fallback provider for non-crypto or crypto fallback
    return true;
  }

  private mapInterval(interval: Timeframe): { interval: string; defaultRange: string } {
    switch (interval) {
      case '1m': return { interval: '1m', defaultRange: '5d' };
      case '3m': return { interval: '5m', defaultRange: '1mo' }; // Yahoo does not have 3m, 5m is closest
      case '5m': return { interval: '5m', defaultRange: '1mo' };
      case '15m': return { interval: '15m', defaultRange: '1mo' };
      case '30m': return { interval: '30m', defaultRange: '1mo' };
      case '1h': return { interval: '1h', defaultRange: '6mo' };
      case '2h': return { interval: '1h', defaultRange: '1y' };
      case '4h': return { interval: '1h', defaultRange: '2y' };
      case '1D': return { interval: '1d', defaultRange: '5y' };
      case '1W': return { interval: '1wk', defaultRange: '10y' };
      case '1M': return { interval: '1mo', defaultRange: 'max' };
      default: return { interval: '1d', defaultRange: '5y' };
    }
  }

  private mapRange(range?: RangePreset): string | null {
    if (!range) return null;
    switch (range) {
      case '1D': return '1d';
      case '5D': return '5d';
      case '1M': return '1mo';
      case '3M': return '3mo';
      case '6M': return '6mo';
      case 'YTD': return 'ytd';
      case '1Y': return '1y';
      case '5Y': return '5y';
      case 'ALL': return 'max';
      default: return null;
    }
  }

  async fetchHistory(symbol: string, interval: Timeframe, range?: RangePreset): Promise<Bar[]> {
    const { interval: yInterval, defaultRange } = this.mapInterval(interval);
    const yRange = this.mapRange(range) || defaultRange;

    // Normalizing symbol for Yahoo (e.g. BTCUSDT -> BTC-USD)
    let ySymbol = symbol;
    if (symbol === 'BTCUSDT') ySymbol = 'BTC-USD';
    else if (symbol === 'ETHUSDT') ySymbol = 'ETH-USD';
    else if (symbol === 'SOLUSDT') ySymbol = 'SOL-USD';
    else if (symbol === 'BNBUSDT') ySymbol = 'BNB-USD';

    const params = new URLSearchParams({
      symbol: ySymbol,
      interval: yInterval,
      range: yRange
    });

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

    const bars: Bar[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = opens[i];
      const h = highs[i];
      const l = lows[i];
      const c = closes[i];
      if (o === null || h === null || l === null || c === null || isNaN(o) || isNaN(c)) {
        continue;
      }
      bars.push({
        time: timestamps[i],
        open: Number(o.toFixed(4)),
        high: Number(h.toFixed(4)),
        low: Number(l.toFixed(4)),
        close: Number(c.toFixed(4)),
        volume: volumes[i] ? Number(volumes[i]) : 0
      });
    }

    if (bars.length === 0) {
      throw new Error('Zero valid bars returned');
    }

    return bars;
  }
}
