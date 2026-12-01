import { Bar } from '@/types';
import {
  calculateSMA,
  calculateEMA,
  calculateRMA,
  calculateStdDev,
  calculateTrueRange
} from './math';

// Bollinger Bands
export function calculateBollingerBands(bars: Bar[], period = 20, multiplier = 2) {
  const closes = bars.map(b => b.close);
  const basis = calculateSMA(closes, period);
  const stdDev = calculateStdDev(closes, period);

  const upper: (number | null)[] = new Array(bars.length).fill(null);
  const lower: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = 0; i < bars.length; i++) {
    const m = basis[i];
    const s = stdDev[i];
    if (m !== null && s !== null) {
      upper[i] = m + multiplier * s;
      lower[i] = m - multiplier * s;
    }
  }

  return { basis, upper, lower };
}

// SuperTrend
export function calculateSuperTrend(bars: Bar[], period = 10, multiplier = 3) {
  const tr = calculateTrueRange(bars);
  const atr = calculateRMA(tr, period);

  const supertrend: (number | null)[] = new Array(bars.length).fill(null);
  const direction: (1 | -1)[] = new Array(bars.length).fill(1); // 1 = up (green), -1 = down (red)

  let prevUpper = 0;
  let prevLower = 0;
  let prevDir: 1 | -1 = 1;

  for (let i = 0; i < bars.length; i++) {
    const a = atr[i];
    if (a === null) continue;

    const hl2 = (bars[i].high + bars[i].low) / 2;
    let basicUpper = hl2 + multiplier * a;
    let basicLower = hl2 - multiplier * a;

    let finalUpper = basicUpper;
    let finalLower = basicLower;

    if (i > 0) {
      if (bars[i - 1].close < prevUpper) {
        finalUpper = Math.min(basicUpper, prevUpper);
      }
      if (bars[i - 1].close > prevLower) {
        finalLower = Math.max(basicLower, prevLower);
      }
    }

    let dir: 1 | -1 = prevDir;
    if (prevDir === 1 && bars[i].close < finalLower) {
      dir = -1;
    } else if (prevDir === -1 && bars[i].close > finalUpper) {
      dir = 1;
    }

    direction[i] = dir;
    supertrend[i] = dir === 1 ? finalLower : finalUpper;

    prevUpper = finalUpper;
    prevLower = finalLower;
    prevDir = dir;
  }

  return { supertrend, direction };
}

// Parabolic SAR
export function calculateParabolicSAR(bars: Bar[], step = 0.02, maxStep = 0.2) {
  const sar: (number | null)[] = new Array(bars.length).fill(null);
  if (bars.length < 2) return { sar };

  let isBull = bars[1].close >= bars[0].close;
  let af = step;
  let ep = isBull ? bars[0].high : bars[0].low;
  let curSar = isBull ? bars[0].low : bars[0].high;

  sar[0] = curSar;

  for (let i = 1; i < bars.length; i++) {
    let nextSar = curSar + af * (ep - curSar);

    if (isBull) {
      if (i >= 2) nextSar = Math.min(nextSar, bars[i - 1].low, bars[i - 2].low);
      else nextSar = Math.min(nextSar, bars[i - 1].low);

      if (bars[i].low < nextSar) {
        isBull = false;
        nextSar = Math.max(ep, bars[i].high);
        af = step;
        ep = bars[i].low;
      } else {
        if (bars[i].high > ep) {
          ep = bars[i].high;
          af = Math.min(af + step, maxStep);
        }
      }
    } else {
      if (i >= 2) nextSar = Math.max(nextSar, bars[i - 1].high, bars[i - 2].high);
      else nextSar = Math.max(nextSar, bars[i - 1].high);

      if (bars[i].high > nextSar) {
        isBull = true;
        nextSar = Math.min(ep, bars[i].low);
        af = step;
        ep = bars[i].high;
      } else {
        if (bars[i].low < ep) {
          ep = bars[i].low;
          af = Math.min(af + step, maxStep);
        }
      }
    }

    sar[i] = nextSar;
    curSar = nextSar;
  }

  return { sar };
}

// Ichimoku Kinko Hyo
export function calculateIchimoku(bars: Bar[], conversion = 9, base = 26, spanB = 52, displacement = 26) {
  const n = bars.length;
  const tenkan: (number | null)[] = new Array(n).fill(null);
  const kijun: (number | null)[] = new Array(n).fill(null);
  const senkouA: (number | null)[] = new Array(n).fill(null);
  const senkouB: (number | null)[] = new Array(n).fill(null);
  const chikou: (number | null)[] = new Array(n).fill(null);

  const getHL = (start: number, end: number) => {
    let h = -Infinity;
    let l = Infinity;
    for (let k = start; k <= end; k++) {
      if (bars[k].high > h) h = bars[k].high;
      if (bars[k].low < l) l = bars[k].low;
    }
    return (h + l) / 2;
  };

  for (let i = 0; i < n; i++) {
    if (i >= conversion - 1) {
      tenkan[i] = getHL(i - conversion + 1, i);
    }
    if (i >= base - 1) {
      kijun[i] = getHL(i - base + 1, i);
    }
    if (tenkan[i] !== null && kijun[i] !== null) {
      const idxA = i + displacement;
      if (idxA < n) {
        senkouA[idxA] = (tenkan[i]! + kijun[i]!) / 2;
      }
    }
    if (i >= spanB - 1) {
      const bVal = getHL(i - spanB + 1, i);
      const idxB = i + displacement;
      if (idxB < n) {
        senkouB[idxB] = bVal;
      }
    }
    if (i >= displacement) {
      chikou[i - displacement] = bars[i].close;
    }
  }

  return { tenkan, kijun, senkouA, senkouB, chikou };
}

// Keltner Channels
export function calculateKeltnerChannels(bars: Bar[], length = 20, multiplier = 2, atrLength = 10) {
  const closes = bars.map(b => b.close);
  const middle = calculateEMA(closes, length);
  const tr = calculateTrueRange(bars);
  const atr = calculateEMA(tr, atrLength);

  const upper: (number | null)[] = new Array(bars.length).fill(null);
  const lower: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = 0; i < bars.length; i++) {
    const m = middle[i];
    const a = atr[i];
    if (m !== null && a !== null) {
      upper[i] = m + multiplier * a;
      lower[i] = m - multiplier * a;
    }
  }

  return { middle, upper, lower };
}

// Donchian Channels
export function calculateDonchianChannels(bars: Bar[], period = 20) {
  const upper: (number | null)[] = new Array(bars.length).fill(null);
  const lower: (number | null)[] = new Array(bars.length).fill(null);
  const middle: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = period - 1; i < bars.length; i++) {
    let maxHigh = -Infinity;
    let minLow = Infinity;
    for (let j = 0; j < period; j++) {
      const b = bars[i - j];
      if (b.high > maxHigh) maxHigh = b.high;
      if (b.low < minLow) minLow = b.low;
    }
    upper[i] = maxHigh;
    lower[i] = minLow;
    middle[i] = (maxHigh + minLow) / 2;
  }

  return { upper, lower, middle };
}

// ADX & DMI
export function calculateADX(bars: Bar[], period = 14) {
  const n = bars.length;
  const plusDM: number[] = new Array(n).fill(0);
  const minusDM: number[] = new Array(n).fill(0);
  const tr = calculateTrueRange(bars);

  for (let i = 1; i < n; i++) {
    const upMove = bars[i].high - bars[i - 1].high;
    const downMove = bars[i - 1].low - bars[i].low;

    if (upMove > downMove && upMove > 0) plusDM[i] = upMove;
    if (downMove > upMove && downMove > 0) minusDM[i] = downMove;
  }

  const smoothTR = calculateRMA(tr, period);
  const smoothPlusDM = calculateRMA(plusDM, period);
  const smoothMinusDM = calculateRMA(minusDM, period);

  const plusDI: (number | null)[] = new Array(n).fill(null);
  const minusDI: (number | null)[] = new Array(n).fill(null);
  const dx: number[] = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    const str = smoothTR[i];
    const sp = smoothPlusDM[i];
    const sm = smoothMinusDM[i];
    if (str && str !== 0 && sp !== null && sm !== null) {
      const pdi = (sp / str) * 100;
      const mdi = (sm / str) * 100;
      plusDI[i] = pdi;
      minusDI[i] = mdi;
      const sum = pdi + mdi;
      dx[i] = sum !== 0 ? (Math.abs(pdi - mdi) / sum) * 100 : 0;
    }
  }

  const adx = calculateRMA(dx, period);
  return { adx, plusDI, minusDI };
}

// Aroon
export function calculateAroon(bars: Bar[], period = 14) {
  const n = bars.length;
  const aroonUp: (number | null)[] = new Array(n).fill(null);
  const aroonDown: (number | null)[] = new Array(n).fill(null);
  const aroonOsc: (number | null)[] = new Array(n).fill(null);

  for (let i = period; i < n; i++) {
    let highIdx = 0;
    let lowIdx = 0;
    let maxHigh = -Infinity;
    let minLow = Infinity;

    for (let j = 0; j <= period; j++) {
      const idx = i - j;
      if (bars[idx].high > maxHigh) {
        maxHigh = bars[idx].high;
        highIdx = j;
      }
      if (bars[idx].low < minLow) {
        minLow = bars[idx].low;
        lowIdx = j;
      }
    }

    const up = ((period - highIdx) / period) * 100;
    const down = ((period - lowIdx) / period) * 100;
    aroonUp[i] = up;
    aroonDown[i] = down;
    aroonOsc[i] = up - down;
  }

  return { aroonUp, aroonDown, aroonOsc };
}

// Linear Regression Channel
export function calculateLinearRegression(bars: Bar[], period = 100, deviation = 2) {
  const n = bars.length;
  const midline: (number | null)[] = new Array(n).fill(null);
  const upper: (number | null)[] = new Array(n).fill(null);
  const lower: (number | null)[] = new Array(n).fill(null);

  if (n < period) return { midline, upper, lower };

  const startIdx = n - period;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (let i = 0; i < period; i++) {
    const x = i;
    const y = bars[startIdx + i].close;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  }

  const slope = (period * sumXY - sumX * sumY) / (period * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / period;

  let sumResidualsSq = 0;
  for (let i = 0; i < period; i++) {
    const fitted = slope * i + intercept;
    const actual = bars[startIdx + i].close;
    sumResidualsSq += Math.pow(actual - fitted, 2);
  }
  const stdError = Math.sqrt(sumResidualsSq / period);

  for (let i = 0; i < period; i++) {
    const idx = startIdx + i;
    const fitted = slope * i + intercept;
    midline[idx] = fitted;
    upper[idx] = fitted + deviation * stdError;
    lower[idx] = fitted - deviation * stdError;
  }

  return { midline, upper, lower };
}

// Vortex Indicator (VI+, VI-)
export function calculateVortex(bars: Bar[], period = 14) {
  const n = bars.length;
  const viPlus: (number | null)[] = new Array(n).fill(null);
  const viMinus: (number | null)[] = new Array(n).fill(null);
  const tr = calculateTrueRange(bars);

  const vmPlus = new Array(n).fill(0);
  const vmMinus = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    vmPlus[i] = Math.abs(bars[i].high - bars[i - 1].low);
    vmMinus[i] = Math.abs(bars[i].low - bars[i - 1].high);
  }

  for (let i = period; i < n; i++) {
    let sumTr = 0, sumP = 0, sumM = 0;
    for (let j = 0; j < period; j++) {
      sumTr += tr[i - j];
      sumP += vmPlus[i - j];
      sumM += vmMinus[i - j];
    }
    if (sumTr !== 0) {
      viPlus[i] = sumP / sumTr;
      viMinus[i] = sumM / sumTr;
    }
  }
  return { viPlus, viMinus };
}

// Williams Alligator (Jaw 13/8, Teeth 8/5, Lips 5/3)
export function calculateAlligator(bars: Bar[], jawPeriod = 13, teethPeriod = 8, lipsPeriod = 5) {
  const n = bars.length;
  const hl2 = bars.map(b => (b.high + b.low) / 2);
  const jawRaw = calculateRMA(hl2, jawPeriod);
  const teethRaw = calculateRMA(hl2, teethPeriod);
  const lipsRaw = calculateRMA(hl2, lipsPeriod);

  const jaw: (number | null)[] = new Array(n).fill(null);
  const teeth: (number | null)[] = new Array(n).fill(null);
  const lips: (number | null)[] = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    if (i + 8 < n && jawRaw[i] !== null) jaw[i + 8] = jawRaw[i];
    if (i + 5 < n && teethRaw[i] !== null) teeth[i + 5] = teethRaw[i];
    if (i + 3 < n && lipsRaw[i] !== null) lips[i + 3] = lipsRaw[i];
  }
  return { jaw, teeth, lips };
}

// Moving Average Envelope
export function calculateEnvelope(bars: Bar[], period = 20, percent = 2.5) {
  const closes = bars.map(b => b.close);
  const basis = calculateSMA(closes, period);
  const mult = percent / 100;
  const upper = basis.map(v => (v !== null ? v * (1 + mult) : null));
  const lower = basis.map(v => (v !== null ? v * (1 - mult) : null));
  return { basis, upper, lower };
}

// Moving Average Ribbon (EMA 8, 13, 21, 34, 55, 89)
export function calculateMARibbon(bars: Bar[], basePeriod = 8) {
  const closes = bars.map(b => b.close);
  const p = Math.max(2, Math.round(basePeriod));
  return {
    ema1: calculateEMA(closes, p),
    ema2: calculateEMA(closes, Math.round(p * 1.6)),
    ema3: calculateEMA(closes, Math.round(p * 2.6)),
    ema4: calculateEMA(closes, Math.round(p * 4.2)),
    ema5: calculateEMA(closes, Math.round(p * 6.8))
  };
}

// McGinley Dynamic Indicator
export function calculateMcGinley(bars: Bar[], period = 14): (number | null)[] {
  const n = bars.length;
  const md: (number | null)[] = new Array(n).fill(null);
  if (n === 0) return md;
  let prev = bars[0].close;
  md[0] = prev;
  for (let i = 1; i < n; i++) {
    const c = bars[i].close;
    const ratio = prev !== 0 ? c / prev : 1;
    const denom = period * Math.pow(Math.max(0.1, ratio), 4);
    prev = prev + (c - prev) / Math.max(1, denom);
    md[i] = prev;
  }
  return md;
}

// Zero-Lag EMA (ZLEMA)
export function calculateZLEMA(bars: Bar[], period = 21): (number | null)[] {
  const lag = Math.floor((period - 1) / 2);
  const adjusted = bars.map((b, i) => {
    const lagged = i >= lag ? bars[i - lag].close : b.close;
    return b.close + (b.close - lagged);
  });
  return calculateEMA(adjusted, period);
}
