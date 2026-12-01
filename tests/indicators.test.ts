import { describe, it, expect } from 'vitest';
import { calculateSMA, calculateEMA, calculateStdDev, calculateTrueRange } from '../src/indicators/math';
import { calculateRSI } from '../src/indicators/momentum';
import { calculateBollingerBands } from '../src/indicators/trend';
import { ALL_INDICATORS } from '../src/indicators/registry';
import { Bar } from '../src/types';

describe('Technical Indicator Calculations', () => {
  it('calculates Simple Moving Average (SMA) correctly', () => {
    const data = [10, 20, 30, 40, 50];
    const sma = calculateSMA(data, 3);
    expect(sma[0]).toBeNull();
    expect(sma[1]).toBeNull();
    expect(sma[2]).toBe(20); // (10+20+30)/3
    expect(sma[3]).toBe(30); // (20+30+40)/3
    expect(sma[4]).toBe(40); // (30+40+50)/3
  });

  it('calculates Exponential Moving Average (EMA) correctly', () => {
    const data = [10, 11, 12, 13, 14, 15];
    const ema = calculateEMA(data, 3);
    expect(ema[0]).toBeNull();
    expect(ema[1]).toBeNull();
    expect(ema[2]).toBe(11); // Initial SMA of first 3
    // k = 2/(3+1) = 0.5; next = 13*0.5 + 11*0.5 = 12
    expect(ema[3]).toBe(12);
  });

  it('calculates Standard Deviation correctly', () => {
    const data = [10, 10, 10, 10];
    const std = calculateStdDev(data, 3);
    expect(std[2]).toBe(0);
    expect(std[3]).toBe(0);
  });

  it('calculates True Range (TR) across gap bars', () => {
    const bars: Bar[] = [
      { time: 1, open: 10, high: 15, low: 8, close: 12 },
      { time: 2, open: 16, high: 20, low: 14, close: 18 } // Gap up
    ];
    const tr = calculateTrueRange(bars);
    expect(tr[0]).toBe(7); // 15 - 8
    // Bar 1: max(20-14=6, |20-12|=8, |14-12|=2) = 8
    expect(tr[1]).toBe(8);
  });

  it('calculates RSI values within 0 to 100 range', () => {
    const bars: Bar[] = [];
    let price = 100;
    for (let i = 0; i < 30; i++) {
      price += (i % 2 === 0 ? 2 : -1);
      bars.push({
        time: i * 60,
        open: price - 1,
        high: price + 1,
        low: price - 2,
        close: price
      });
    }
    const rsi = calculateRSI(bars, 14);
    for (let i = 14; i < bars.length; i++) {
      expect(rsi[i]).toBeGreaterThanOrEqual(0);
      expect(rsi[i]).toBeLessThanOrEqual(100);
    }
  });

  it('calculates Bollinger Bands with upper >= basis >= lower', () => {
    const bars: Bar[] = [];
    for (let i = 0; i < 30; i++) {
      bars.push({
        time: i * 60,
        open: 100,
        high: 105,
        low: 95,
        close: 100 + Math.sin(i) * 5
      });
    }
    const { basis, upper, lower } = calculateBollingerBands(bars, 20, 2);
    for (let i = 20; i < bars.length; i++) {
      expect(upper[i]!).toBeGreaterThanOrEqual(basis[i]!);
      expect(basis[i]!).toBeGreaterThanOrEqual(lower[i]!);
    }
  });

  it('registers at least 60 indicators and executes all cleanly without NaN', () => {
    expect(ALL_INDICATORS.length).toBeGreaterThanOrEqual(60);

    const bars: Bar[] = [];
    for (let i = 0; i < 260; i++) {
      const base = 100 + Math.sin(i / 8) * 10 + i * 0.1;
      bars.push({
        time: 1700000000 + i * 3600,
        open: base - 0.5,
        high: base + 2,
        low: base - 2,
        close: base + 0.5,
        volume: 1000 + (i % 7) * 200
      });
    }

    for (const def of ALL_INDICATORS) {
      const plots = def.calculate(bars, def.defaultParams);
      const keys = Object.keys(plots);
      expect(keys.length).toBeGreaterThan(0);
      const totalPts = keys.reduce((sum, k) => sum + plots[k].length, 0);
      expect(totalPts).toBeGreaterThan(0);
      for (const k of keys) {
        for (const pt of plots[k]) {
          expect(Number.isFinite(pt.value)).toBe(true);
        }
      }
    }
  });
});
