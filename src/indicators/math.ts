import { Bar } from '@/types';

// Simple Moving Average
export function calculateSMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(data.length).fill(null);
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i];
    if (i >= period) {
      sum -= data[i - period];
      result[i] = sum / period;
    } else if (i === period - 1) {
      result[i] = sum / period;
    }
  }
  return result;
}

// Exponential Moving Average
export function calculateEMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(data.length).fill(null);
  const k = 2 / (period + 1);
  let prevEma: number | null = null;

  for (let i = 0; i < data.length; i++) {
    const val = data[i];
    if (prevEma === null) {
      if (i === period - 1) {
        let sum = 0;
        for (let j = 0; j <= i; j++) sum += data[j];
        prevEma = sum / period;
        result[i] = prevEma;
      }
    } else {
      prevEma = val * k + prevEma * (1 - k);
      result[i] = prevEma;
    }
  }
  return result;
}

// Running Moving Average (Wilder's Smoothing)
export function calculateRMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(data.length).fill(null);
  const alpha = 1 / period;
  let prevRma: number | null = null;

  for (let i = 0; i < data.length; i++) {
    if (prevRma === null) {
      if (i === period - 1) {
        let sum = 0;
        for (let j = 0; j <= i; j++) sum += data[j];
        prevRma = sum / period;
        result[i] = prevRma;
      }
    } else {
      prevRma = alpha * data[i] + (1 - alpha) * prevRma;
      result[i] = prevRma;
    }
  }
  return result;
}

// Weighted Moving Average
export function calculateWMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(data.length).fill(null);
  const weightSum = (period * (period + 1)) / 2;

  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - (period - 1 - j)] * (j + 1);
    }
    result[i] = sum / weightSum;
  }
  return result;
}

// Hull Moving Average
export function calculateHMA(data: number[], period: number): (number | null)[] {
  const halfPeriod = Math.floor(period / 2);
  const sqrtPeriod = Math.floor(Math.sqrt(period));

  const wmaHalf = calculateWMA(data, halfPeriod);
  const wmaFull = calculateWMA(data, period);

  const diffSeries: number[] = new Array(data.length).fill(0);
  for (let i = 0; i < data.length; i++) {
    const h = wmaHalf[i];
    const f = wmaFull[i];
    if (h !== null && f !== null) {
      diffSeries[i] = 2 * h - f;
    }
  }

  return calculateWMA(diffSeries, sqrtPeriod);
}

// Double Exponential Moving Average (DEMA)
export function calculateDEMA(data: number[], period: number): (number | null)[] {
  const ema1 = calculateEMA(data, period);
  const cleanEma1 = ema1.map(v => v ?? 0);
  const ema2 = calculateEMA(cleanEma1, period);

  const result: (number | null)[] = new Array(data.length).fill(null);
  for (let i = 0; i < data.length; i++) {
    const e1 = ema1[i];
    const e2 = ema2[i];
    if (e1 !== null && e2 !== null && i >= period * 2 - 2) {
      result[i] = 2 * e1 - e2;
    }
  }
  return result;
}

// Triple Exponential Moving Average (TEMA)
export function calculateTEMA(data: number[], period: number): (number | null)[] {
  const ema1 = calculateEMA(data, period);
  const ema2 = calculateEMA(ema1.map(v => v ?? 0), period);
  const ema3 = calculateEMA(ema2.map(v => v ?? 0), period);

  const result: (number | null)[] = new Array(data.length).fill(null);
  for (let i = 0; i < data.length; i++) {
    const e1 = ema1[i];
    const e2 = ema2[i];
    const e3 = ema3[i];
    if (e1 !== null && e2 !== null && e3 !== null && i >= period * 3 - 3) {
      result[i] = 3 * e1 - 3 * e2 + e3;
    }
  }
  return result;
}

// Volume Weighted Moving Average (VWMA)
export function calculateVWMA(bars: Bar[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(bars.length).fill(null);
  let pvSum = 0;
  let vSum = 0;

  for (let i = 0; i < bars.length; i++) {
    const vol = bars[i].volume || 1;
    const pv = bars[i].close * vol;
    pvSum += pv;
    vSum += vol;

    if (i >= period) {
      const oldVol = bars[i - period].volume || 1;
      pvSum -= bars[i - period].close * oldVol;
      vSum -= oldVol;
      result[i] = vSum !== 0 ? pvSum / vSum : bars[i].close;
    } else if (i === period - 1) {
      result[i] = vSum !== 0 ? pvSum / vSum : bars[i].close;
    }
  }
  return result;
}

// Kaufman's Adaptive Moving Average (KAMA)
export function calculateKAMA(data: number[], period = 10, fast = 2, slow = 30): (number | null)[] {
  const result: (number | null)[] = new Array(data.length).fill(null);
  const fastSc = 2 / (fast + 1);
  const slowSc = 2 / (slow + 1);

  let kama = data[period - 1] ?? 0;
  result[period - 1] = kama;

  for (let i = period; i < data.length; i++) {
    const change = Math.abs(data[i] - data[i - period]);
    let volatility = 0;
    for (let j = 0; j < period; j++) {
      volatility += Math.abs(data[i - j] - data[i - j - 1]);
    }
    const er = volatility !== 0 ? change / volatility : 0;
    const sc = Math.pow(er * (fastSc - slowSc) + slowSc, 2);
    kama = kama + sc * (data[i] - kama);
    result[i] = kama;
  }
  return result;
}

// Standard Deviation
export function calculateStdDev(data: number[], period: number): (number | null)[] {
  const sma = calculateSMA(data, period);
  const result: (number | null)[] = new Array(data.length).fill(null);

  for (let i = period - 1; i < data.length; i++) {
    const mean = sma[i];
    if (mean === null) continue;
    let sumSq = 0;
    for (let j = 0; j < period; j++) {
      sumSq += Math.pow(data[i - j] - mean, 2);
    }
    result[i] = Math.sqrt(sumSq / period);
  }
  return result;
}

// True Range
export function calculateTrueRange(bars: Bar[]): number[] {
  const tr: number[] = new Array(bars.length).fill(0);
  if (bars.length === 0) return tr;
  tr[0] = bars[0].high - bars[0].low;

  for (let i = 1; i < bars.length; i++) {
    const high = bars[i].high;
    const low = bars[i].low;
    const prevClose = bars[i - 1].close;
    tr[i] = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
  }
  return tr;
}
