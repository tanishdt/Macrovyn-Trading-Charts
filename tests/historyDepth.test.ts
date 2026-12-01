import { describe, it, expect } from 'vitest';
import { normalizeAndDedupeBars, resampleBars } from '../src/utils/barResampler';
import { BinanceProvider } from '../src/data/BinanceProvider';
import { Bar } from '../src/types';

describe('Full History Resampling, Normalization & Crypto Routing', () => {
  it('sorts ascending, deduplicates identical timestamps, and drops non-finite bars', () => {
    const dirty: Bar[] = [
      { time: 1700000000, open: 100, high: 110, low: 95, close: 105 },
      { time: 1699900000, open: 90, high: 98, low: 88, close: 96 },
      { time: 1700000000, open: 101, high: 112, low: 99, close: 108 },
      { time: NaN, open: 1, high: 2, low: 1, close: 1.5 }
    ];

    const clean = normalizeAndDedupeBars(dirty);
    expect(clean.length).toBe(2);
    expect(clean[0].time).toBe(1699900000);
    expect(clean[1].time).toBe(1700000000);
    expect(clean[1].close).toBe(108);
  });

  it('resamples daily bars into 1W (Monday UTC) and 1M (Month start UTC) buckets', () => {
    // Mon 2024-01-01 .. Wed 2024-01-03 + Mon 2024-02-05
    const daily: Bar[] = [
      { time: Date.UTC(2024, 0, 1) / 1000, open: 10, high: 15, low: 9, close: 12, volume: 100 },
      { time: Date.UTC(2024, 0, 2) / 1000, open: 12, high: 18, low: 11, close: 16, volume: 150 },
      { time: Date.UTC(2024, 0, 3) / 1000, open: 16, high: 20, low: 14, close: 17, volume: 200 },
      { time: Date.UTC(2024, 1, 5) / 1000, open: 20, high: 25, low: 19, close: 22, volume: 300 }
    ];

    const weekly = resampleBars(daily, '1W');
    expect(weekly.length).toBe(2);
    expect(weekly[0]).toMatchObject({ open: 10, high: 20, low: 9, close: 17, volume: 450 });

    const monthly = resampleBars(daily, '1M');
    expect(monthly.length).toBe(2);
    expect(monthly[0].time).toBe(Date.UTC(2024, 0, 1) / 1000);
    expect(monthly[1].time).toBe(Date.UTC(2024, 1, 1) / 1000);
    expect(monthly[0].close).toBe(17);
  });

  it('supports BTCUSD, BTCUSDT, ETHUSD, XAUUSD cleanly without hijacking Forex', () => {
    const provider = new BinanceProvider();
    expect(provider.supports('BTCUSD')).toBe(true);
    expect(provider.supports('BTCUSDT')).toBe(true);
    expect(provider.supports('ETHUSD')).toBe(true);
    expect(provider.supports('XAUUSD')).toBe(true);
    expect(provider.supports('XAUUSDT')).toBe(true);
    expect(provider.supports('EURUSD')).toBe(false);
    expect(provider.supports('USDINR=X')).toBe(false);
  });
});
