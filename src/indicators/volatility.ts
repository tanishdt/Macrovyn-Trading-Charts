import { Bar } from '@/types';
import { calculateRMA, calculateTrueRange, calculateSMA, calculateEMA, calculateStdDev } from './math';
import { calculateBollingerBands } from './trend';

// Average True Range (ATR)
export function calculateATR(bars: Bar[], period = 14): (number | null)[] {
  const tr = calculateTrueRange(bars);
  return calculateRMA(tr, period);
}

// Bollinger %B
export function calculateBollingerPctB(bars: Bar[], period = 20, multiplier = 2): (number | null)[] {
  const { upper, lower } = calculateBollingerBands(bars, period, multiplier);
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const u = upper[i];
    const l = lower[i];
    if (u !== null && l !== null && u !== l) {
      result[i] = (bars[i].close - l) / (u - l);
    }
  }

  return result;
}

// Bollinger Bandwidth
export function calculateBollingerBandwidth(bars: Bar[], period = 20, multiplier = 2): (number | null)[] {
  const { basis, upper, lower } = calculateBollingerBands(bars, period, multiplier);
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const b = basis[i];
    const u = upper[i];
    const l = lower[i];
    if (b !== null && u !== null && l !== null && b !== 0) {
      result[i] = ((u - l) / b) * 100;
    }
  }

  return result;
}

// Historical Volatility (Annualized standard deviation of log returns)
export function calculateHistoricalVolatility(bars: Bar[], period = 20, annualMultiplier = 252): (number | null)[] {
  const n = bars.length;
  const logReturns = new Array(n).fill(0);

  for (let i = 1; i < n; i++) {
    if (bars[i - 1].close > 0 && bars[i].close > 0) {
      logReturns[i] = Math.log(bars[i].close / bars[i - 1].close);
    }
  }

  const stdDev = calculateStdDev(logReturns, period);
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const s = stdDev[i];
    if (s !== null) {
      result[i] = s * Math.sqrt(annualMultiplier) * 100;
    }
  }

  return result;
}

// Chandelier Exit
export function calculateChandelierExit(bars: Bar[], period = 22, multiplier = 3) {
  const atr = calculateATR(bars, period);
  const n = bars.length;
  const longStop: (number | null)[] = new Array(n).fill(null);
  const shortStop: (number | null)[] = new Array(n).fill(null);

  for (let i = period - 1; i < n; i++) {
    const a = atr[i];
    if (a === null) continue;

    let highestHigh = -Infinity;
    let lowestLow = Infinity;
    for (let j = 0; j < period; j++) {
      const b = bars[i - j];
      if (b.high > highestHigh) highestHigh = b.high;
      if (b.low < lowestLow) lowestLow = b.low;
    }

    longStop[i] = highestHigh - multiplier * a;
    shortStop[i] = lowestLow + multiplier * a;
  }

  return { longStop, shortStop };
}

// Normalized ATR (NATR %)
export function calculateNATR(bars: Bar[], period = 14): (number | null)[] {
  const atr = calculateATR(bars, period);
  return atr.map((a, i) => (a !== null && bars[i].close !== 0 ? (a / bars[i].close) * 100 : null));
}

// Mass Index
export function calculateMassIndex(bars: Bar[], emaLength = 9, sumLength = 25): (number | null)[] {
  const ranges = bars.map(b => Math.max(0.000001, b.high - b.low));
  const ema1 = calculateEMA(ranges, emaLength).map(v => v ?? 0);
  const ema2 = calculateEMA(ema1, emaLength);
  const ratios = ema1.map((v, i) => (ema2[i] && ema2[i] !== 0 ? v / ema2[i]! : 1));
  const res: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = sumLength + emaLength * 2; i < bars.length; i++) {
    let sum = 0;
    for (let j = 0; j < sumLength; j++) sum += ratios[i - j];
    res[i] = sum;
  }
  return res;
}

// Relative Volatility Index (RVI)
export function calculateRelativeVolatilityIndex(bars: Bar[], period = 10, smooth = 14): (number | null)[] {
  const closes = bars.map(b => b.close);
  const std = calculateStdDev(closes, period);
  const up = new Array(bars.length).fill(0);
  const down = new Array(bars.length).fill(0);
  for (let i = 1; i < bars.length; i++) {
    const s = std[i] ?? 0;
    if (closes[i] > closes[i - 1]) up[i] = s;
    else if (closes[i] < closes[i - 1]) down[i] = s;
  }
  const avgUp = calculateRMA(up, smooth);
  const avgDown = calculateRMA(down, smooth);
  return bars.map((_, i) => {
    const u = avgUp[i];
    const d = avgDown[i];
    if (u === null || d === null) return null;
    const sum = u + d;
    return sum === 0 ? 50 : (u / sum) * 100;
  });
}
