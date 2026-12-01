import { Bar } from '@/types';
import { calculateSMA, calculateEMA } from './math';

// Volume with MA
export function calculateVolumeMA(bars: Bar[], period = 20) {
  const volumes = bars.map(b => b.volume || 0);
  const ma = calculateSMA(volumes, period);
  return { volumes, ma };
}

// On-Balance Volume (OBV)
export function calculateOBV(bars: Bar[]): number[] {
  const n = bars.length;
  const obv = new Array(n).fill(0);
  if (n === 0) return obv;

  obv[0] = bars[0].volume || 0;
  for (let i = 1; i < n; i++) {
    const vol = bars[i].volume || 0;
    if (bars[i].close > bars[i - 1].close) {
      obv[i] = obv[i - 1] + vol;
    } else if (bars[i].close < bars[i - 1].close) {
      obv[i] = obv[i - 1] - vol;
    } else {
      obv[i] = obv[i - 1];
    }
  }

  return obv;
}

// VWAP (Volume Weighted Average Price)
export function calculateVWAP(bars: Bar[]): (number | null)[] {
  const n = bars.length;
  const vwap: (number | null)[] = new Array(n).fill(null);
  let cumPV = 0;
  let cumVol = 0;

  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const vol = b.volume || 1;
    cumPV += tp * vol;
    cumVol += vol;
    vwap[i] = cumVol !== 0 ? cumPV / cumVol : tp;
  }

  return vwap;
}

// Money Flow Index (MFI)
export function calculateMFI(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const mfi: (number | null)[] = new Array(n).fill(null);
  if (n <= period) return mfi;

  const typicalPrices = bars.map(b => (b.high + b.low + b.close) / 3);
  const rawMoneyFlow = bars.map((b, i) => typicalPrices[i] * (b.volume || 1));

  for (let i = period; i < n; i++) {
    let posFlow = 0;
    let negFlow = 0;
    for (let j = 0; j < period; j++) {
      const idx = i - j;
      if (typicalPrices[idx] > typicalPrices[idx - 1]) {
        posFlow += rawMoneyFlow[idx];
      } else if (typicalPrices[idx] < typicalPrices[idx - 1]) {
        negFlow += rawMoneyFlow[idx];
      }
    }
    if (negFlow === 0) mfi[i] = 100;
    else {
      const mr = posFlow / negFlow;
      mfi[i] = 100 - 100 / (1 + mr);
    }
  }

  return mfi;
}

// Chaikin Money Flow (CMF)
export function calculateCMF(bars: Bar[], period = 20): (number | null)[] {
  const n = bars.length;
  const cmf: (number | null)[] = new Array(n).fill(null);

  const mfv = bars.map(b => {
    const range = b.high - b.low;
    const vol = b.volume || 1;
    if (range === 0) return 0;
    const clv = ((b.close - b.low) - (b.high - b.close)) / range;
    return clv * vol;
  });

  for (let i = period - 1; i < n; i++) {
    let sumMFV = 0;
    let sumVol = 0;
    for (let j = 0; j < period; j++) {
      const idx = i - j;
      sumMFV += mfv[idx];
      sumVol += bars[idx].volume || 1;
    }
    cmf[i] = sumVol !== 0 ? sumMFV / sumVol : 0;
  }

  return cmf;
}

// Accumulation / Distribution (A/D)
export function calculateAccumulationDistribution(bars: Bar[]): number[] {
  const n = bars.length;
  const ad = new Array(n).fill(0);
  let cumAD = 0;

  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const range = b.high - b.low;
    const vol = b.volume || 0;
    let clv = 0;
    if (range !== 0) {
      clv = ((b.close - b.low) - (b.high - b.close)) / range;
    }
    cumAD += clv * vol;
    ad[i] = cumAD;
  }

  return ad;
}

// Chaikin Oscillator
export function calculateChaikinOscillator(bars: Bar[], fast = 3, slow = 10) {
  const ad = calculateAccumulationDistribution(bars);
  const fastEMA = calculateEMA(ad, fast);
  const slowEMA = calculateEMA(ad, slow);

  const osc: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = 0; i < bars.length; i++) {
    const f = fastEMA[i];
    const s = slowEMA[i];
    if (f !== null && s !== null) {
      osc[i] = f - s;
    }
  }

  return { chaikinOsc: osc };
}

// Volume Profile (Visible Range)
export interface VolumeProfileBucket {
  price: number;
  volume: number;
  buyVolume: number;
  sellVolume: number;
}

export function calculateVolumeProfile(bars: Bar[], rows = 24) {
  if (bars.length === 0) return { buckets: [], poc: 0, vah: 0, val: 0 };

  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let totalVol = 0;

  for (const b of bars) {
    if (b.low < minPrice) minPrice = b.low;
    if (b.high > maxPrice) maxPrice = b.high;
    totalVol += b.volume || 1;
  }

  const step = (maxPrice - minPrice) / rows;
  const buckets: VolumeProfileBucket[] = [];

  for (let i = 0; i < rows; i++) {
    buckets.push({
      price: minPrice + (i + 0.5) * step,
      volume: 0,
      buyVolume: 0,
      sellVolume: 0
    });
  }

  for (const b of bars) {
    const vol = b.volume || 1;
    const isUp = b.close >= b.open;
    const bucketIdx = Math.min(Math.floor((b.close - minPrice) / step), rows - 1);
    if (bucketIdx >= 0) {
      buckets[bucketIdx].volume += vol;
      if (isUp) buckets[bucketIdx].buyVolume += vol;
      else buckets[bucketIdx].sellVolume += vol;
    }
  }

  // Find Point of Control (POC)
  let maxBucketVol = 0;
  let poc = minPrice;
  for (const bucket of buckets) {
    if (bucket.volume > maxBucketVol) {
      maxBucketVol = bucket.volume;
      poc = bucket.price;
    }
  }

  // Value Area (70% of total volume around POC)
  const targetAreaVol = totalVol * 0.7;
  let accumulatedVol = maxBucketVol;
  let vah = poc;
  let val = poc;

  return { buckets, poc, vah, val };
}

// Anchored VWAP (starts from configured percentage of bar history, default midpoint 50%)
export function calculateAnchoredVWAP(bars: Bar[], anchorPct = 50): (number | null)[] {
  const n = bars.length;
  const avwap: (number | null)[] = new Array(n).fill(null);
  if (n === 0) return avwap;
  const startIdx = Math.max(0, Math.min(n - 1, Math.floor((n * anchorPct) / 100)));
  let cumPV = 0;
  let cumVol = 0;
  for (let i = startIdx; i < n; i++) {
    const b = bars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const vol = b.volume || 1;
    cumPV += tp * vol;
    cumVol += vol;
    avwap[i] = cumVol !== 0 ? cumPV / cumVol : tp;
  }
  return avwap;
}

// Force Index
export function calculateForceIndex(bars: Bar[], period = 13): (number | null)[] {
  const raw = bars.map((b, i) => (i === 0 ? 0 : (b.close - bars[i - 1].close) * (b.volume || 1)));
  return calculateEMA(raw, period);
}

// Ease of Movement (EOM)
export function calculateEaseOfMovement(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const raw = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const midMove = ((bars[i].high + bars[i].low) / 2) - ((bars[i - 1].high + bars[i - 1].low) / 2);
    const vol = Math.max(1, (bars[i].volume || 1) / 10000);
    const hl = Math.max(0.000001, bars[i].high - bars[i].low);
    const boxRatio = vol / hl;
    raw[i] = midMove / boxRatio;
  }
  return calculateSMA(raw, period);
}

// Volume Oscillator (%)
export function calculateVolumeOscillator(bars: Bar[], shortPeriod = 5, longPeriod = 10): (number | null)[] {
  const vols = bars.map(b => b.volume || 0);
  const shortEma = calculateEMA(vols, shortPeriod);
  const longEma = calculateEMA(vols, longPeriod);
  return vols.map((_, i) => {
    const s = shortEma[i];
    const l = longEma[i];
    return s !== null && l !== null && l !== 0 ? ((s - l) / l) * 100 : null;
  });
}

// Price Volume Trend (PVT)
export function calculatePVT(bars: Bar[]): number[] {
  const n = bars.length;
  const pvt = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const prevClose = bars[i - 1].close;
    const pctChange = prevClose !== 0 ? (bars[i].close - prevClose) / prevClose : 0;
    pvt[i] = pvt[i - 1] + pctChange * (bars[i].volume || 0);
  }
  return pvt;
}
