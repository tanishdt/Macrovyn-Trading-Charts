import { Bar } from '@/types';
import { calculateSMA, calculateEMA, calculateRMA } from './math';

// Relative Strength Index (RSI)
export function calculateRSI(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);
  if (n <= period) return result;

  const gains: number[] = new Array(n).fill(0);
  const losses: number[] = new Array(n).fill(0);

  for (let i = 1; i < n; i++) {
    const diff = bars[i].close - bars[i - 1].close;
    if (diff > 0) gains[i] = diff;
    else losses[i] = -diff;
  }

  const avgGain = calculateRMA(gains, period);
  const avgLoss = calculateRMA(losses, period);

  for (let i = period; i < n; i++) {
    const ag = avgGain[i];
    const al = avgLoss[i];
    if (ag !== null && al !== null) {
      if (al === 0) result[i] = 100;
      else {
        const rs = ag / al;
        result[i] = 100 - 100 / (1 + rs);
      }
    }
  }

  return result;
}

// MACD (Moving Average Convergence Divergence)
export function calculateMACD(bars: Bar[], fast = 12, slow = 26, signal = 9) {
  const closes = bars.map(b => b.close);
  const fastEMA = calculateEMA(closes, fast);
  const slowEMA = calculateEMA(closes, slow);

  const macdLine: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = 0; i < bars.length; i++) {
    const f = fastEMA[i];
    const s = slowEMA[i];
    if (f !== null && s !== null) {
      macdLine[i] = f - s;
    }
  }

  const cleanMacd = macdLine.map(v => v ?? 0);
  const signalLine = calculateEMA(cleanMacd, signal);
  const histogram: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = 0; i < bars.length; i++) {
    const m = macdLine[i];
    const sig = signalLine[i];
    if (m !== null && sig !== null && i >= slow + signal - 2) {
      histogram[i] = m - sig;
    }
  }

  return { macd: macdLine, signal: signalLine, histogram };
}

// Stochastic Oscillator
export function calculateStochastic(bars: Bar[], kPeriod = 14, kSmooth = 3, dPeriod = 3) {
  const n = bars.length;
  const rawK: (number | null)[] = new Array(n).fill(null);

  for (let i = kPeriod - 1; i < n; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = 0; j < kPeriod; j++) {
      const b = bars[i - j];
      if (b.high > highest) highest = b.high;
      if (b.low < lowest) lowest = b.low;
    }
    const denom = highest - lowest;
    rawK[i] = denom === 0 ? 50 : ((bars[i].close - lowest) / denom) * 100;
  }

  const cleanRawK = rawK.map(v => v ?? 50);
  const k = calculateSMA(cleanRawK, kSmooth);
  const cleanK = k.map(v => v ?? 50);
  const d = calculateSMA(cleanK, dPeriod);

  return { k, d };
}

// Stochastic RSI
export function calculateStochRSI(bars: Bar[], rsiPeriod = 14, stochPeriod = 14, kPeriod = 3, dPeriod = 3) {
  const rsi = calculateRSI(bars, rsiPeriod);
  const n = bars.length;
  const rawK: (number | null)[] = new Array(n).fill(null);

  for (let i = rsiPeriod + stochPeriod - 1; i < n; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = 0; j < stochPeriod; j++) {
      const val = rsi[i - j];
      if (val !== null) {
        if (val > highest) highest = val;
        if (val < lowest) lowest = val;
      }
    }
    const current = rsi[i];
    if (current !== null && highest !== -Infinity && lowest !== Infinity) {
      const denom = highest - lowest;
      rawK[i] = denom === 0 ? 50 : ((current - lowest) / denom) * 100;
    }
  }

  const cleanRawK = rawK.map(v => v ?? 50);
  const k = calculateSMA(cleanRawK, kPeriod);
  const cleanK = k.map(v => v ?? 50);
  const d = calculateSMA(cleanK, dPeriod);

  return { k, d };
}

// Commodity Channel Index (CCI)
export function calculateCCI(bars: Bar[], period = 20): (number | null)[] {
  const n = bars.length;
  const tp = bars.map(b => (b.high + b.low + b.close) / 3);
  const smaTP = calculateSMA(tp, period);
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = period - 1; i < n; i++) {
    const mean = smaTP[i];
    if (mean === null) continue;
    let meanDev = 0;
    for (let j = 0; j < period; j++) {
      meanDev += Math.abs(tp[i - j] - mean);
    }
    meanDev /= period;
    result[i] = meanDev === 0 ? 0 : (tp[i] - mean) / (0.015 * meanDev);
  }

  return result;
}

// Williams %R
export function calculateWilliamsR(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = period - 1; i < n; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = 0; j < period; j++) {
      const b = bars[i - j];
      if (b.high > highest) highest = b.high;
      if (b.low < lowest) lowest = b.low;
    }
    const denom = highest - lowest;
    result[i] = denom === 0 ? -50 : ((highest - bars[i].close) / denom) * -100;
  }

  return result;
}

// Rate of Change (ROC)
export function calculateROC(bars: Bar[], period = 12): (number | null)[] {
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = period; i < n; i++) {
    const prev = bars[i - period].close;
    result[i] = prev === 0 ? 0 : ((bars[i].close - prev) / prev) * 100;
  }

  return result;
}

// Momentum
export function calculateMomentum(bars: Bar[], period = 10): (number | null)[] {
  const n = bars.length;
  const result: (number | null)[] = new Array(n).fill(null);

  for (let i = period; i < n; i++) {
    result[i] = bars[i].close - bars[i - period].close;
  }

  return result;
}

// Awesome Oscillator (AO)
export function calculateAwesomeOscillator(bars: Bar[]) {
  const n = bars.length;
  const hl2 = bars.map(b => (b.high + b.low) / 2);
  const fastSMA = calculateSMA(hl2, 5);
  const slowSMA = calculateSMA(hl2, 34);

  const ao: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const f = fastSMA[i];
    const s = slowSMA[i];
    if (f !== null && s !== null) {
      ao[i] = f - s;
    }
  }

  return { ao };
}

// True Strength Index (TSI)
export function calculateTSI(bars: Bar[], longPeriod = 25, shortPeriod = 13, signalPeriod = 13) {
  const n = bars.length;
  const diffs = new Array(n).fill(0);
  const absDiffs = new Array(n).fill(0);

  for (let i = 1; i < n; i++) {
    const d = bars[i].close - bars[i - 1].close;
    diffs[i] = d;
    absDiffs[i] = Math.abs(d);
  }

  const smooth1 = calculateEMA(diffs, longPeriod).map(v => v ?? 0);
  const smooth2 = calculateEMA(smooth1, shortPeriod);

  const absSmooth1 = calculateEMA(absDiffs, longPeriod).map(v => v ?? 0);
  const absSmooth2 = calculateEMA(absSmooth1, shortPeriod);

  const tsi: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const num = smooth2[i];
    const den = absSmooth2[i];
    if (num !== null && den !== null && den !== 0) {
      tsi[i] = 100 * (num / den);
    }
  }

  const cleanTsi = tsi.map(v => v ?? 0);
  const signal = calculateEMA(cleanTsi, signalPeriod);

  return { tsi, signal };
}

// TRIX (Triple Smoothed EMA Rate of Change)
export function calculateTRIX(bars: Bar[], period = 15, signalPeriod = 9) {
  const closes = bars.map(b => b.close);
  const ema1 = calculateEMA(closes, period).map(v => v ?? closes[0] ?? 0);
  const ema2 = calculateEMA(ema1, period).map(v => v ?? closes[0] ?? 0);
  const ema3 = calculateEMA(ema2, period);

  const trix: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = 1; i < bars.length; i++) {
    const cur = ema3[i];
    const prev = ema3[i - 1];
    if (cur !== null && prev !== null && prev !== 0) {
      trix[i] = ((cur - prev) / prev) * 100;
    }
  }
  const signal = calculateEMA(trix.map(v => v ?? 0), signalPeriod);
  return { trix, signal };
}

// Ultimate Oscillator
export function calculateUltimateOscillator(bars: Bar[], p1 = 7, p2 = 14, p3 = 28): (number | null)[] {
  const n = bars.length;
  const uo: (number | null)[] = new Array(n).fill(null);
  const bp = new Array(n).fill(0);
  const tr = new Array(n).fill(0);

  for (let i = 1; i < n; i++) {
    const trueLow = Math.min(bars[i].low, bars[i - 1].close);
    const trueHigh = Math.max(bars[i].high, bars[i - 1].close);
    bp[i] = bars[i].close - trueLow;
    tr[i] = trueHigh - trueLow;
  }

  const avg = (idx: number, period: number) => {
    let sBP = 0, sTR = 0;
    for (let j = 0; j < period; j++) {
      sBP += bp[idx - j];
      sTR += tr[idx - j];
    }
    return sTR === 0 ? 0 : sBP / sTR;
  };

  for (let i = p3; i < n; i++) {
    const a1 = avg(i, p1);
    const a2 = avg(i, p2);
    const a3 = avg(i, p3);
    uo[i] = 100 * ((4 * a1 + 2 * a2 + a3) / 7);
  }
  return uo;
}

// Percentage Price Oscillator (PPO)
export function calculatePPO(bars: Bar[], fast = 12, slow = 26, signalPeriod = 9) {
  const closes = bars.map(b => b.close);
  const fEma = calculateEMA(closes, fast);
  const sEma = calculateEMA(closes, slow);
  const ppo: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = 0; i < bars.length; i++) {
    const f = fEma[i];
    const s = sEma[i];
    if (f !== null && s !== null && s !== 0) {
      ppo[i] = ((f - s) / s) * 100;
    }
  }
  const signal = calculateEMA(ppo.map(v => v ?? 0), signalPeriod);
  const histogram = ppo.map((v, i) => (v !== null && signal[i] !== null ? v - signal[i]! : null));
  return { ppo, signal, histogram };
}

// Know Sure Thing (KST)
export function calculateKST(bars: Bar[]) {
  const roc1 = calculateROC(bars, 10).map(v => v ?? 0);
  const roc2 = calculateROC(bars, 15).map(v => v ?? 0);
  const roc3 = calculateROC(bars, 20).map(v => v ?? 0);
  const roc4 = calculateROC(bars, 30).map(v => v ?? 0);

  const s1 = calculateSMA(roc1, 10);
  const s2 = calculateSMA(roc2, 10);
  const s3 = calculateSMA(roc3, 10);
  const s4 = calculateSMA(roc4, 15);

  const kst: (number | null)[] = new Array(bars.length).fill(null);
  for (let i = 44; i < bars.length; i++) {
    if (s1[i] !== null && s2[i] !== null && s3[i] !== null && s4[i] !== null) {
      kst[i] = s1[i]! + 2 * s2[i]! + 3 * s3[i]! + 4 * s4[i]!;
    }
  }
  const signal = calculateSMA(kst.map(v => v ?? 0), 9);
  return { kst, signal };
}

// Connors RSI (CRSI)
export function calculateConnorsRSI(bars: Bar[], rsiLen = 3, streakLen = 2, rankLen = 100): (number | null)[] {
  const n = bars.length;
  const rsiPrice = calculateRSI(bars, rsiLen);
  const streaks = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    if (bars[i].close > bars[i - 1].close) streaks[i] = streaks[i - 1] > 0 ? streaks[i - 1] + 1 : 1;
    else if (bars[i].close < bars[i - 1].close) streaks[i] = streaks[i - 1] < 0 ? streaks[i - 1] - 1 : -1;
    else streaks[i] = 0;
  }

  const streakBars: Bar[] = bars.map((b, i) => ({ ...b, close: streaks[i] }));
  const rsiStreak = calculateRSI(streakBars, streakLen);
  const roc1 = calculateROC(bars, 1);

  const crsi: (number | null)[] = new Array(n).fill(null);
  for (let i = Math.max(rankLen, rsiLen, streakLen); i < n; i++) {
    const rP = rsiPrice[i];
    const rS = rsiStreak[i];
    const curRoc = roc1[i];
    if (rP === null || rS === null || curRoc === null) continue;
    let countLess = 0;
    for (let j = 1; j <= rankLen; j++) {
      if ((roc1[i - j] ?? 0) < curRoc) countLess++;
    }
    const pctRank = (countLess / rankLen) * 100;
    crsi[i] = (rP + rS + pctRank) / 3;
  }
  return crsi;
}

// Chande Momentum Oscillator (CMO)
export function calculateCMO(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const cmo: (number | null)[] = new Array(n).fill(null);
  for (let i = period; i < n; i++) {
    let up = 0, down = 0;
    for (let j = 0; j < period; j++) {
      const diff = bars[i - j].close - bars[i - j - 1].close;
      if (diff > 0) up += diff;
      else down += -diff;
    }
    const sum = up + down;
    cmo[i] = sum === 0 ? 0 : ((up - down) / sum) * 100;
  }
  return cmo;
}

// Elder-Ray Bull & Bear Power
export function calculateElderRay(bars: Bar[], period = 13) {
  const ema = calculateEMA(bars.map(b => b.close), period);
  const bull = bars.map((b, i) => (ema[i] !== null ? b.high - ema[i]! : null));
  const bear = bars.map((b, i) => (ema[i] !== null ? b.low - ema[i]! : null));
  return { bull, bear };
}

// Detrended Price Oscillator (DPO)
export function calculateDPO(bars: Bar[], period = 20): (number | null)[] {
  const sma = calculateSMA(bars.map(b => b.close), period);
  const shift = Math.floor(period / 2) + 1;
  return bars.map((b, i) => {
    const m = i >= shift ? sma[i] : null;
    return m !== null ? b.close - m : null;
  });
}
