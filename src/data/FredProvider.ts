import { Bar, Timeframe } from '@/types';
import { DataProvider } from './DataProvider';

export class FredProvider implements DataProvider {
  name = 'Central Bank Official API';

  supports(symbol: string): boolean {
    return symbol.startsWith('FRED:') || symbol.startsWith('ECB:');
  }

  async fetchHistory(symbol: string, _interval: Timeframe): Promise<Bar[]> {
    const url = `/api/history?symbol=${encodeURIComponent(symbol.trim())}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Official macro endpoint returned HTTP ${res.status}`);
    }

    const json = await res.json();
    if (!json || !Array.isArray(json.observations)) {
      throw new Error('Invalid macro observations payload');
    }

    const bars: Bar[] = [];
    for (const obs of json.observations) {
      const val = parseFloat(obs.value);
      if (isNaN(val)) continue;
      const t = Math.floor(new Date(obs.date).getTime() / 1000);
      bars.push({
        time: t,
        open: val,
        high: val,
        low: val,
        close: val,
        volume: 0
      });
    }

    bars.sort((a, b) => a.time - b.time);
    return bars;
  }
}
