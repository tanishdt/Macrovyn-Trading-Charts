import { Bar } from '@/types';
import { calculateEMA, calculateSMA } from './math';
import { calculateROC } from './momentum';

// Pivot Points (Classic, Fibonacci, Camarilla)
export type PivotType = 'classic' | 'fibonacci' | 'camarilla';

export interface PivotLevels {
  p: number;
  r1: number;
  s1: number;
  r2: number;
  s2: number;
  r3: number;
  s3: number;
}

export function calculatePivotPoints(high: number, low: number, close: number, type: PivotType = 'classic'): PivotLevels {
  const p = (high + low + close) / 3;
  const range = high - low;

  if (type === 'fibonacci') {
    return {
      p,
      r1: p + 0.382 * range,
      s1: p - 0.382 * range,
      r2: p + 0.618 * range,
      s2: p - 0.618 * range,
      r3: p + 1.0 * range,
      s3: p - 1.0 * range
    };
  }

  if (type === 'camarilla') {
    return {
      p,
      r1: close + (range * 1.1) / 12,
      s1: close - (range * 1.1) / 12,
      r2: close + (range * 1.1) / 6,
      s2: close - (range * 1.1) / 6,
      r3: close + (range * 1.1) / 4,
      s3: close - (range * 1.1) / 4
    };
  }

  // Classic
  return {
    p,
    r1: 2 * p - low,
    s1: 2 * p - high,
    r2: p + range,
    s2: p - range,
    r3: high + 2 * (p - low),
    s3: low - 2 * (high - p)
  };
}

// Zig Zag
export interface ZigZagPoint {
  index: number;
  time: number;
  price: number;
  type: 'high' | 'low';
}

export function calculateZigZag(bars: Bar[], deviationPct = 5): ZigZagPoint[] {
  const points: ZigZagPoint[] = [];
  if (bars.length < 2) return points;

  let lastPivotPrice = bars[0].close;
  let lastPivotType: 'high' | 'low' = 'low';
  points.push({ index: 0, time: bars[0].time, price: lastPivotPrice, type: 'low' });

  for (let i = 1; i < bars.length; i++) {
    const b = bars[i];
    const diffPct = ((b.close - lastPivotPrice) / lastPivotPrice) * 100;

    if (lastPivotType === 'low') {
      if (diffPct >= deviationPct) {
        lastPivotType = 'high';
        lastPivotPrice = b.high;
        points.push({ index: i, time: b.time, price: b.high, type: 'high' });
      } else if (b.low < lastPivotPrice) {
        // Extend low
        lastPivotPrice = b.low;
        points[points.length - 1] = { index: i, time: b.time, price: b.low, type: 'low' };
      }
    } else {
      if (-diffPct >= deviationPct) {
        lastPivotType = 'low';
        lastPivotPrice = b.low;
        points.push({ index: i, time: b.time, price: b.low, type: 'low' });
      } else if (b.high > lastPivotPrice) {
        // Extend high
        lastPivotPrice = b.high;
        points[points.length - 1] = { index: i, time: b.time, price: b.high, type: 'high' };
      }
    }
  }

  return points;
}

// Williams Fractals
export function calculateFractals(bars: Bar[]) {
  const n = bars.length;
  const upFractals: (number | null)[] = new Array(n).fill(null);
  const downFractals: (number | null)[] = new Array(n).fill(null);

  for (let i = 2; i < n - 2; i++) {
    const h = bars[i].high;
    const l = bars[i].low;

    // Bearish / Up Fractal: high is highest of 5 bars
    if (
      h > bars[i - 2].high &&
      h > bars[i - 1].high &&
      h > bars[i + 1].high &&
      h > bars[i + 2].high
    ) {
      upFractals[i] = h;
    }

    // Bullish / Down Fractal: low is lowest of 5 bars
    if (
      l < bars[i - 2].low &&
      l < bars[i - 1].low &&
      l < bars[i + 1].low &&
      l < bars[i + 2].low
    ) {
      downFractals[i] = l;
    }
  }

  return { upFractals, downFractals };
}

// Relative Strength vs Benchmark
export function calculateRelativeStrength(bars: Bar[], benchmarkBars: Bar[]): (number | null)[] {
  const n = bars.length;
  const rs: (number | null)[] = new Array(n).fill(null);
  const benchMap = new Map<number, number>();
  for (const b of benchmarkBars) benchMap.set(b.time, b.close);

  for (let i = 0; i < n; i++) {
    const bClose = benchMap.get(bars[i].time);
    if (bClose !== undefined && bClose !== 0) {
      rs[i] = bars[i].close / bClose;
    }
  }

  return rs;
}

// Correlation Coefficient
export function calculateCorrelation(bars1: Bar[], bars2: Bar[], period = 20): (number | null)[] {
  const n = bars1.length;
  const corr: (number | null)[] = new Array(n).fill(null);
  const map2 = new Map<number, number>();
  for (const b of bars2) map2.set(b.time, b.close);

  const matchedX: number[] = [];
  const matchedY: number[] = [];
  const validIndices: number[] = [];

  for (let i = 0; i < n; i++) {
    const yVal = map2.get(bars1[i].time);
    if (yVal !== undefined) {
      matchedX.push(bars1[i].close);
      matchedY.push(yVal);
      validIndices.push(i);
    }
  }

  for (let k = period - 1; k < matchedX.length; k++) {
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
    for (let j = 0; j < period; j++) {
      const x = matchedX[k - j];
      const y = matchedY[k - j];
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
      sumY2 += y * y;
    }

    const num = period * sumXY - sumX * sumY;
    const den = Math.sqrt((period * sumX2 - sumX * sumX) * (period * sumY2 - sumY * sumY));
    const targetIdx = validIndices[k];
    corr[targetIdx] = den === 0 ? 0 : num / den;
  }

  return corr;
}

// Coppock Curve
export function calculateCoppockCurve(bars: Bar[], wmaLen = 10, rocLong = 14, rocShort = 11): (number | null)[] {
  const r1 = calculateROC(bars, rocLong);
  const r2 = calculateROC(bars, rocShort);
  const sum = bars.map((_, i) => (r1[i] ?? 0) + (r2[i] ?? 0));
  return calculateSMA(sum, wmaLen);
}

// Fisher Transform
export function calculateFisherTransform(bars: Bar[], period = 9) {
  const n = bars.length;
  const fisher: (number | null)[] = new Array(n).fill(null);
  const trigger: (number | null)[] = new Array(n).fill(null);
  let val1 = 0;
  let prevFish = 0;

  for (let i = period - 1; i < n; i++) {
    let hi = -Infinity, lo = Infinity;
    for (let j = 0; j < period; j++) {
      const hl2 = (bars[i - j].high + bars[i - j].low) / 2;
      if (hl2 > hi) hi = hl2;
      if (hl2 < lo) lo = hl2;
    }
    const curHl2 = (bars[i].high + bars[i].low) / 2;
    const raw = hi !== lo ? 0.66 * ((curHl2 - lo) / (hi - lo) - 0.5) + 0.67 * val1 : 0;
    val1 = Math.max(-0.999, Math.min(0.999, raw));
    const fish = 0.5 * Math.log((1 + val1) / (1 - val1)) + 0.5 * prevFish;
    fisher[i] = fish;
    trigger[i] = prevFish;
    prevFish = fish;
  }
  return { fisher, trigger };
}

// Rolling Session Pivot Lines Series
export function calculateRollingPivots(bars: Bar[], lookback = 24, type: PivotType = 'classic') {
  const n = bars.length;
  const pArr: (number | null)[] = new Array(n).fill(null);
  const r1Arr: (number | null)[] = new Array(n).fill(null);
  const s1Arr: (number | null)[] = new Array(n).fill(null);
  const r2Arr: (number | null)[] = new Array(n).fill(null);
  const s2Arr: (number | null)[] = new Array(n).fill(null);

  for (let i = lookback; i < n; i++) {
    const blockIdx = Math.floor(i / lookback);
    const prevStart = Math.max(0, (blockIdx - 1) * lookback);
    const prevEnd = Math.max(prevStart + 1, blockIdx * lookback);
    let hi = -Infinity, lo = Infinity;
    for (let j = prevStart; j < prevEnd; j++) {
      if (bars[j].high > hi) hi = bars[j].high;
      if (bars[j].low < lo) lo = bars[j].low;
    }
    const close = bars[prevEnd - 1].close;
    const lvls = calculatePivotPoints(hi, lo, close, type);
    pArr[i] = lvls.p;
    r1Arr[i] = lvls.r1;
    s1Arr[i] = lvls.s1;
    r2Arr[i] = lvls.r2;
    s2Arr[i] = lvls.s2;
  }

  return { p: pArr, r1: r1Arr, s1: s1Arr, r2: r2Arr, s2: s2Arr };
}

// ZigZag Continuous Line Series
export function calculateZigZagSeries(bars: Bar[], deviationPct = 5): (number | null)[] {
  const pivots = calculateZigZag(bars, deviationPct);
  const res: (number | null)[] = new Array(bars.length).fill(null);
  for (let k = 0; k < pivots.length - 1; k++) {
    const a = pivots[k];
    const b = pivots[k + 1];
    const span = b.index - a.index;
    for (let idx = a.index; idx <= b.index; idx++) {
      const ratio = span === 0 ? 0 : (idx - a.index) / span;
      res[idx] = a.price + ratio * (b.price - a.price);
    }
  }
  return res;
}

export function calculateEMAOverlayNote(bars: Bar[], period = 20) {
  return calculateEMA(bars.map(b => b.close), period);
}
