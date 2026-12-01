import { Bar } from '@/types';
import {
  calculateSMA,
  calculateEMA,
  calculateWMA,
  calculateHMA,
  calculateVWMA,
  calculateDEMA,
  calculateTEMA,
  calculateKAMA,
  calculateStdDev
} from './math';
import {
  calculateBollingerBands,
  calculateSuperTrend,
  calculateParabolicSAR,
  calculateIchimoku,
  calculateKeltnerChannels,
  calculateDonchianChannels,
  calculateADX,
  calculateAroon,
  calculateLinearRegression,
  calculateVortex,
  calculateAlligator,
  calculateEnvelope,
  calculateMARibbon,
  calculateMcGinley,
  calculateZLEMA
} from './trend';
import {
  calculateRSI,
  calculateMACD,
  calculateStochastic,
  calculateStochRSI,
  calculateCCI,
  calculateWilliamsR,
  calculateROC,
  calculateMomentum,
  calculateAwesomeOscillator,
  calculateTSI,
  calculateTRIX,
  calculateUltimateOscillator,
  calculatePPO,
  calculateKST,
  calculateConnorsRSI,
  calculateCMO,
  calculateElderRay,
  calculateDPO
} from './momentum';
import {
  calculateVolumeMA,
  calculateOBV,
  calculateVWAP,
  calculateMFI,
  calculateCMF,
  calculateAccumulationDistribution,
  calculateChaikinOscillator,
  calculateVolumeProfile,
  calculateAnchoredVWAP,
  calculateForceIndex,
  calculateEaseOfMovement,
  calculateVolumeOscillator,
  calculatePVT
} from './volume';
import {
  calculateATR,
  calculateBollingerPctB,
  calculateBollingerBandwidth,
  calculateHistoricalVolatility,
  calculateChandelierExit,
  calculateNATR,
  calculateMassIndex,
  calculateRelativeVolatilityIndex
} from './volatility';
import {
  calculateRollingPivots,
  calculateZigZagSeries,
  calculateFractals,
  calculateCoppockCurve,
  calculateFisherTransform
} from './other';

export interface IndicatorPlotPoint {
  time: number;
  value?: number;
  color?: string;
  [key: string]: any;
}

export interface IndicatorDefinition {
  id: string;
  name: string;
  shortName: string;
  group: 'trend' | 'momentum' | 'volume' | 'volatility' | 'other';
  pane: 'main' | 'subpane';
  defaultParams: Record<string, any>;
  defaultStyles: Record<string, any>;
  calculate: (bars: Bar[], params: Record<string, any>) => Record<string, IndicatorPlotPoint[]>;
}

// Compact helper to convert (number | null)[] into LWC plot points without duplicating loops
function toPoints(bars: Bar[], values: (number | null)[]): IndicatorPlotPoint[] {
  const pts: IndicatorPlotPoint[] = [];
  for (let i = 0; i < bars.length; i++) {
    const v = values[i];
    if (v !== null && v !== undefined && isFinite(v)) {
      pts.push({ time: bars[i].time, value: v });
    }
  }
  return pts;
}

function toMultiPoints(
  bars: Bar[],
  seriesMap: Record<string, (number | null)[]>
): Record<string, IndicatorPlotPoint[]> {
  const out: Record<string, IndicatorPlotPoint[]> = {};
  for (const [k, vals] of Object.entries(seriesMap)) {
    out[k] = toPoints(bars, vals);
  }
  return out;
}

export const INDICATOR_REGISTRY: Record<string, IndicatorDefinition> = {
  // === TREND (21+) ===
  sma: {
    id: 'sma',
    name: 'Simple Moving Average (20)',
    shortName: 'SMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#2962FF', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateSMA(bars.map(b => b.close), p.period)) })
  },
  sma_50: {
    id: 'sma_50',
    name: 'SMA 50 (Medium Trend)',
    shortName: 'SMA 50',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 50 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateSMA(bars.map(b => b.close), p.period)) })
  },
  sma_200: {
    id: 'sma_200',
    name: 'SMA 200 (Long Trend)',
    shortName: 'SMA 200',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 200 },
    defaultStyles: { color: '#f87171', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateSMA(bars.map(b => b.close), p.period)) })
  },
  ema: {
    id: 'ema',
    name: 'Exponential Moving Average',
    shortName: 'EMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#FF6D00', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateEMA(bars.map(b => b.close), p.period)) })
  },
  ema_200: {
    id: 'ema_200',
    name: 'EMA 200 (Macro Trend)',
    shortName: 'EMA 200',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 200 },
    defaultStyles: { color: '#e879f9', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateEMA(bars.map(b => b.close), p.period)) })
  },
  wma: {
    id: 'wma',
    name: 'Weighted Moving Average',
    shortName: 'WMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#AB47BC', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateWMA(bars.map(b => b.close), p.period)) })
  },
  hma: {
    id: 'hma',
    name: 'Hull Moving Average',
    shortName: 'HMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 9 },
    defaultStyles: { color: '#00E676', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateHMA(bars.map(b => b.close), p.period)) })
  },
  vwma: {
    id: 'vwma',
    name: 'Volume Weighted Moving Average',
    shortName: 'VWMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#FFD600', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateVWMA(bars, p.period)) })
  },
  dema: {
    id: 'dema',
    name: 'Double Exponential Moving Average',
    shortName: 'DEMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#00B0FF', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateDEMA(bars.map(b => b.close), p.period)) })
  },
  tema: {
    id: 'tema',
    name: 'Triple Exponential Moving Average',
    shortName: 'TEMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#E040FB', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateTEMA(bars.map(b => b.close), p.period)) })
  },
  kama: {
    id: 'kama',
    name: 'Kaufman Adaptive Moving Average',
    shortName: 'KAMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 10, fast: 2, slow: 30 },
    defaultStyles: { color: '#FF5252', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateKAMA(bars.map(b => b.close), p.period, p.fast, p.slow)) })
  },
  zlema: {
    id: 'zlema',
    name: 'Zero-Lag Exponential Moving Average',
    shortName: 'ZLEMA',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 21 },
    defaultStyles: { color: '#38bdf8', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateZLEMA(bars, p.period)) })
  },
  mcginley: {
    id: 'mcginley',
    name: 'McGinley Dynamic',
    shortName: 'MD',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#34d399', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateMcGinley(bars, p.period)) })
  },
  bollinger: {
    id: 'bollinger',
    name: 'Bollinger Bands',
    shortName: 'BB',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20, multiplier: 2 },
    defaultStyles: { basisColor: '#FF6D00', upperColor: '#2962FF', lowerColor: '#2962FF', lineWidth: 1 },
    calculate: (bars, p) => toMultiPoints(bars, calculateBollingerBands(bars, p.period, p.multiplier))
  },
  envelope: {
    id: 'envelope',
    name: 'Moving Average Envelope',
    shortName: 'ENV',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20, percent: 2.5 },
    defaultStyles: { basisColor: '#fbbf24', upperColor: '#60a5fa', lowerColor: '#60a5fa', lineWidth: 1 },
    calculate: (bars, p) => toMultiPoints(bars, calculateEnvelope(bars, p.period, p.percent))
  },
  ma_ribbon: {
    id: 'ma_ribbon',
    name: 'Moving Average Ribbon',
    shortName: 'RIBBON',
    group: 'trend',
    pane: 'main',
    defaultParams: { basePeriod: 8 },
    defaultStyles: {
      ema1Color: '#00dc82',
      ema2Color: '#38bdf8',
      ema3Color: '#60a5fa',
      ema4Color: '#a78bfa',
      ema5Color: '#f472b6',
      lineWidth: 1
    },
    calculate: (bars, p) => toMultiPoints(bars, calculateMARibbon(bars, p.basePeriod))
  },
  supertrend: {
    id: 'supertrend',
    name: 'SuperTrend',
    shortName: 'ST',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 10, multiplier: 3 },
    defaultStyles: { color: '#00E676', lineWidth: 2 },
    calculate: (bars, p) => {
      const { supertrend, direction } = calculateSuperTrend(bars, p.period, p.multiplier);
      const points: IndicatorPlotPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        if (supertrend[i] !== null) {
          points.push({
            time: bars[i].time,
            value: supertrend[i]!,
            color: direction[i] === 1 ? '#00E676' : '#FF5252'
          });
        }
      }
      return { main: points };
    }
  },
  parabolic_sar: {
    id: 'parabolic_sar',
    name: 'Parabolic SAR',
    shortName: 'SAR',
    group: 'trend',
    pane: 'main',
    defaultParams: { step: 0.02, maxStep: 0.2 },
    defaultStyles: { color: '#00E5FF', lineWidth: 1 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateParabolicSAR(bars, p.step, p.maxStep).sar) })
  },
  ichimoku: {
    id: 'ichimoku',
    name: 'Ichimoku Cloud',
    shortName: 'Ichimoku',
    group: 'trend',
    pane: 'main',
    defaultParams: { conversion: 9, base: 26, spanB: 52, displacement: 26 },
    defaultStyles: { tenkanColor: '#2962FF', kijunColor: '#B71C1C', spanAColor: '#00E676', spanBColor: '#FF5252' },
    calculate: (bars, p) => {
      const { tenkan, kijun, senkouA, senkouB } = calculateIchimoku(bars, p.conversion, p.base, p.spanB, p.displacement);
      return toMultiPoints(bars, { tenkan, kijun, spanA: senkouA, spanB: senkouB });
    }
  },
  alligator: {
    id: 'alligator',
    name: 'Williams Alligator',
    shortName: 'ALLIG',
    group: 'trend',
    pane: 'main',
    defaultParams: { jawPeriod: 13, teethPeriod: 8, lipsPeriod: 5 },
    defaultStyles: { jawColor: '#2962FF', teethColor: '#EF5350', lipsColor: '#00dc82' },
    calculate: (bars, p) => toMultiPoints(bars, calculateAlligator(bars, p.jawPeriod, p.teethPeriod, p.lipsPeriod))
  },
  keltner: {
    id: 'keltner',
    name: 'Keltner Channels',
    shortName: 'KC',
    group: 'trend',
    pane: 'main',
    defaultParams: { length: 20, multiplier: 2, atrLength: 10 },
    defaultStyles: { middleColor: '#2962FF', upperColor: '#00B0FF', lowerColor: '#00B0FF' },
    calculate: (bars, p) => toMultiPoints(bars, calculateKeltnerChannels(bars, p.length, p.multiplier, p.atrLength))
  },
  donchian: {
    id: 'donchian',
    name: 'Donchian Channels',
    shortName: 'DC',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { middleColor: '#FF6D00', upperColor: '#2962FF', lowerColor: '#2962FF' },
    calculate: (bars, p) => toMultiPoints(bars, calculateDonchianChannels(bars, p.period))
  },
  linear_regression: {
    id: 'linear_regression',
    name: 'Linear Regression Channel',
    shortName: 'LRC',
    group: 'trend',
    pane: 'main',
    defaultParams: { period: 100, deviation: 2 },
    defaultStyles: { midlineColor: '#fbbf24', upperColor: '#60a5fa', lowerColor: '#60a5fa' },
    calculate: (bars, p) => toMultiPoints(bars, calculateLinearRegression(bars, p.period, p.deviation))
  },
  adx: {
    id: 'adx',
    name: 'Average Directional Index & DMI',
    shortName: 'ADX',
    group: 'trend',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { adxColor: '#fbbf24', plusDIColor: '#00dc82', minusDIColor: '#f87171' },
    calculate: (bars, p) => toMultiPoints(bars, calculateADX(bars, p.period))
  },
  aroon: {
    id: 'aroon',
    name: 'Aroon Up & Down',
    shortName: 'Aroon',
    group: 'trend',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { aroonUpColor: '#00dc82', aroonDownColor: '#f87171' },
    calculate: (bars, p) => {
      const { aroonUp, aroonDown } = calculateAroon(bars, p.period);
      return toMultiPoints(bars, { aroonUp, aroonDown });
    }
  },
  vortex: {
    id: 'vortex',
    name: 'Vortex Indicator',
    shortName: 'VI',
    group: 'trend',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { viPlusColor: '#00dc82', viMinusColor: '#f87171' },
    calculate: (bars, p) => toMultiPoints(bars, calculateVortex(bars, p.period))
  },

  // === MOMENTUM (18) ===
  rsi: {
    id: 'rsi',
    name: 'Relative Strength Index',
    shortName: 'RSI',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#a78bfa', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateRSI(bars, p.period)) })
  },
  macd: {
    id: 'macd',
    name: 'MACD (12, 26, 9)',
    shortName: 'MACD',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { fast: 12, slow: 26, signal: 9 },
    defaultStyles: { macdColor: '#2962FF', signalColor: '#FF6D00', histUp: '#00dc82', histDown: '#f87171' },
    calculate: (bars, p) => {
      const { macd, signal, histogram } = calculateMACD(bars, p.fast, p.slow, p.signal);
      const histPts: IndicatorPlotPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        const val = histogram[i];
        if (val !== null) {
          histPts.push({ time: bars[i].time, value: val, color: val >= 0 ? '#00dc82' : '#f87171' });
        }
      }
      return { macd: toPoints(bars, macd), signal: toPoints(bars, signal), histogram: histPts };
    }
  },
  stochastic: {
    id: 'stochastic',
    name: 'Stochastic Oscillator',
    shortName: 'Stoch',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { kPeriod: 14, kSmooth: 3, dPeriod: 3 },
    defaultStyles: { kColor: '#2962FF', dColor: '#FF6D00' },
    calculate: (bars, p) => toMultiPoints(bars, calculateStochastic(bars, p.kPeriod, p.kSmooth, p.dPeriod))
  },
  stoch_rsi: {
    id: 'stoch_rsi',
    name: 'Stochastic RSI',
    shortName: 'StochRSI',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { rsiPeriod: 14, stochPeriod: 14, kPeriod: 3, dPeriod: 3 },
    defaultStyles: { kColor: '#2962FF', dColor: '#FF6D00' },
    calculate: (bars, p) => toMultiPoints(bars, calculateStochRSI(bars, p.rsiPeriod, p.stochPeriod, p.kPeriod, p.dPeriod))
  },
  connors_rsi: {
    id: 'connors_rsi',
    name: 'Connors RSI',
    shortName: 'CRSI',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { rsiLen: 3, streakLen: 2, rankLen: 100 },
    defaultStyles: { color: '#38bdf8', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateConnorsRSI(bars, p.rsiLen, p.streakLen, p.rankLen)) })
  },
  cci: {
    id: 'cci',
    name: 'Commodity Channel Index',
    shortName: 'CCI',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#E040FB', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateCCI(bars, p.period)) })
  },
  williams_r: {
    id: 'williams_r',
    name: 'Williams %R',
    shortName: '%R',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#FF5252', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateWilliamsR(bars, p.period)) })
  },
  roc: {
    id: 'roc',
    name: 'Rate of Change',
    shortName: 'ROC',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 12 },
    defaultStyles: { color: '#00E5FF', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateROC(bars, p.period)) })
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum',
    shortName: 'MOM',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 10 },
    defaultStyles: { color: '#FFD600', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateMomentum(bars, p.period)) })
  },
  trix: {
    id: 'trix',
    name: 'TRIX Oscillator',
    shortName: 'TRIX',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 15, signalPeriod: 9 },
    defaultStyles: { trixColor: '#00dc82', signalColor: '#fbbf24' },
    calculate: (bars, p) => toMultiPoints(bars, calculateTRIX(bars, p.period, p.signalPeriod))
  },
  ao: {
    id: 'ao',
    name: 'Awesome Oscillator',
    shortName: 'AO',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: {},
    defaultStyles: { upColor: '#00dc82', downColor: '#f87171' },
    calculate: (bars) => {
      const { ao } = calculateAwesomeOscillator(bars);
      const pts: IndicatorPlotPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        if (ao[i] !== null) {
          const val = ao[i]!;
          const prev = i > 0 && ao[i - 1] !== null ? ao[i - 1]! : val;
          pts.push({ time: bars[i].time, value: val, color: val >= prev ? '#00dc82' : '#f87171' });
        }
      }
      return { main: pts };
    }
  },
  ultimate_osc: {
    id: 'ultimate_osc',
    name: 'Ultimate Oscillator',
    shortName: 'UO',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { p1: 7, p2: 14, p3: 28 },
    defaultStyles: { color: '#fb7185', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateUltimateOscillator(bars, p.p1, p.p2, p.p3)) })
  },
  ppo: {
    id: 'ppo',
    name: 'Percentage Price Oscillator',
    shortName: 'PPO',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { fast: 12, slow: 26, signalPeriod: 9 },
    defaultStyles: { ppoColor: '#60a5fa', signalColor: '#fbbf24', histogramColor: '#00dc82' },
    calculate: (bars, p) => {
      const { ppo, signal, histogram } = calculatePPO(bars, p.fast, p.slow, p.signalPeriod);
      const histPts: IndicatorPlotPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        const val = histogram[i];
        if (val !== null) histPts.push({ time: bars[i].time, value: val, color: val >= 0 ? '#00dc82' : '#f87171' });
      }
      return { ppo: toPoints(bars, ppo), signal: toPoints(bars, signal), histogram: histPts };
    }
  },
  tsi: {
    id: 'tsi',
    name: 'True Strength Index',
    shortName: 'TSI',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { longPeriod: 25, shortPeriod: 13, signalPeriod: 13 },
    defaultStyles: { tsiColor: '#2962FF', signalColor: '#FF6D00' },
    calculate: (bars, p) => toMultiPoints(bars, calculateTSI(bars, p.longPeriod, p.shortPeriod, p.signalPeriod))
  },
  kst: {
    id: 'kst',
    name: 'Know Sure Thing (KST)',
    shortName: 'KST',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: {},
    defaultStyles: { kstColor: '#00dc82', signalColor: '#f87171' },
    calculate: (bars) => toMultiPoints(bars, calculateKST(bars))
  },
  cmo: {
    id: 'cmo',
    name: 'Chande Momentum Oscillator',
    shortName: 'CMO',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#c084fc', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateCMO(bars, p.period)) })
  },
  elder_ray: {
    id: 'elder_ray',
    name: 'Elder-Ray Bull/Bear Power',
    shortName: 'ELDER',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 13 },
    defaultStyles: { bullColor: '#00dc82', bearColor: '#f87171' },
    calculate: (bars, p) => toMultiPoints(bars, calculateElderRay(bars, p.period))
  },
  dpo: {
    id: 'dpo',
    name: 'Detrended Price Oscillator',
    shortName: 'DPO',
    group: 'momentum',
    pane: 'subpane',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#38bdf8', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateDPO(bars, p.period)) })
  },

  // === VOLUME (13) ===
  volume: {
    id: 'volume',
    name: 'Volume with Moving Average',
    shortName: 'VOL',
    group: 'volume',
    pane: 'main',
    defaultParams: { period: 20 },
    defaultStyles: { upColor: '#00dc8280', downColor: '#f8717180', maColor: '#fbbf24' },
    calculate: (bars, p) => {
      const { volumes, ma } = calculateVolumeMA(bars, p.period);
      const volPts: IndicatorPlotPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        const isUp = bars[i].close >= bars[i].open;
        volPts.push({ time: bars[i].time, value: volumes[i], color: isUp ? '#00dc8270' : '#f8717170' });
      }
      return { volume: volPts, ma: toPoints(bars, ma) };
    }
  },
  obv: {
    id: 'obv',
    name: 'On-Balance Volume',
    shortName: 'OBV',
    group: 'volume',
    pane: 'subpane',
    defaultParams: {},
    defaultStyles: { color: '#00B0FF', lineWidth: 2 },
    calculate: (bars) => ({ main: toPoints(bars, calculateOBV(bars)) })
  },
  vwap: {
    id: 'vwap',
    name: 'VWAP (Cumulative Session)',
    shortName: 'VWAP',
    group: 'volume',
    pane: 'main',
    defaultParams: {},
    defaultStyles: { color: '#FF9800', lineWidth: 2 },
    calculate: (bars) => ({ main: toPoints(bars, calculateVWAP(bars)) })
  },
  anchored_vwap: {
    id: 'anchored_vwap',
    name: 'Anchored VWAP',
    shortName: 'AVWAP',
    group: 'volume',
    pane: 'main',
    defaultParams: { anchorPct: 50 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateAnchoredVWAP(bars, p.anchorPct)) })
  },
  mfi: {
    id: 'mfi',
    name: 'Money Flow Index',
    shortName: 'MFI',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#00E676', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateMFI(bars, p.period)) })
  },
  cmf: {
    id: 'cmf',
    name: 'Chaikin Money Flow',
    shortName: 'CMF',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#26A69A', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateCMF(bars, p.period)) })
  },
  ad_line: {
    id: 'ad_line',
    name: 'Accumulation / Distribution',
    shortName: 'A/D',
    group: 'volume',
    pane: 'subpane',
    defaultParams: {},
    defaultStyles: { color: '#60a5fa', lineWidth: 2 },
    calculate: (bars) => ({ main: toPoints(bars, calculateAccumulationDistribution(bars)) })
  },
  chaikin_osc: {
    id: 'chaikin_osc',
    name: 'Chaikin Oscillator',
    shortName: 'ADOSC',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { fast: 3, slow: 10 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateChaikinOscillator(bars, p.fast, p.slow).chaikinOsc) })
  },
  force_index: {
    id: 'force_index',
    name: 'Elder Force Index',
    shortName: 'FI',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { period: 13 },
    defaultStyles: { color: '#c084fc', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateForceIndex(bars, p.period)) })
  },
  eom: {
    id: 'eom',
    name: 'Ease of Movement',
    shortName: 'EOM',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#38bdf8', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateEaseOfMovement(bars, p.period)) })
  },
  volume_osc: {
    id: 'volume_osc',
    name: 'Volume Oscillator (%)',
    shortName: 'VO',
    group: 'volume',
    pane: 'subpane',
    defaultParams: { shortPeriod: 5, longPeriod: 10 },
    defaultStyles: { color: '#00dc82', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateVolumeOscillator(bars, p.shortPeriod, p.longPeriod)) })
  },
  pvt: {
    id: 'pvt',
    name: 'Price Volume Trend',
    shortName: 'PVT',
    group: 'volume',
    pane: 'subpane',
    defaultParams: {},
    defaultStyles: { color: '#f472b6', lineWidth: 2 },
    calculate: (bars) => ({ main: toPoints(bars, calculatePVT(bars)) })
  },
  vpvr: {
    id: 'vpvr',
    name: 'Volume Profile POC Level',
    shortName: 'VPVR POC',
    group: 'volume',
    pane: 'main',
    defaultParams: { rows: 24 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => {
      const { poc } = calculateVolumeProfile(bars, p.rows);
      return { main: bars.map(b => ({ time: b.time, value: poc })) };
    }
  },

  // === VOLATILITY (8) ===
  atr: {
    id: 'atr',
    name: 'Average True Range',
    shortName: 'ATR',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#AB47BC', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateATR(bars, p.period)) })
  },
  natr: {
    id: 'natr',
    name: 'Normalized ATR (%)',
    shortName: 'NATR',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 14 },
    defaultStyles: { color: '#38bdf8', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateNATR(bars, p.period)) })
  },
  bollinger_pct_b: {
    id: 'bollinger_pct_b',
    name: 'Bollinger %B',
    shortName: '%B',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 20, multiplier: 2 },
    defaultStyles: { color: '#00B0FF', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateBollingerPctB(bars, p.period, p.multiplier)) })
  },
  bollinger_bandwidth: {
    id: 'bollinger_bandwidth',
    name: 'Bollinger Bandwidth',
    shortName: 'BBW',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 20, multiplier: 2 },
    defaultStyles: { color: '#E040FB', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateBollingerBandwidth(bars, p.period, p.multiplier)) })
  },
  historical_volatility: {
    id: 'historical_volatility',
    name: 'Historical Volatility (%)',
    shortName: 'HV',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 20, annualMultiplier: 252 },
    defaultStyles: { color: '#FF7043', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateHistoricalVolatility(bars, p.period, p.annualMultiplier)) })
  },
  chandelier_exit: {
    id: 'chandelier_exit',
    name: 'Chandelier Exit',
    shortName: 'CE',
    group: 'volatility',
    pane: 'main',
    defaultParams: { period: 22, multiplier: 3 },
    defaultStyles: { longStopColor: '#00dc82', shortStopColor: '#f87171' },
    calculate: (bars, p) => toMultiPoints(bars, calculateChandelierExit(bars, p.period, p.multiplier))
  },
  std_dev: {
    id: 'std_dev',
    name: 'Standard Deviation',
    shortName: 'StdDev',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 20 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateStdDev(bars.map(b => b.close), p.period)) })
  },
  mass_index: {
    id: 'mass_index',
    name: 'Mass Index',
    shortName: 'MASS',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { emaLength: 9, sumLength: 25 },
    defaultStyles: { color: '#f472b6', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateMassIndex(bars, p.emaLength, p.sumLength)) })
  },
  rvi_vol: {
    id: 'rvi_vol',
    name: 'Relative Volatility Index',
    shortName: 'RVI',
    group: 'volatility',
    pane: 'subpane',
    defaultParams: { period: 10, smooth: 14 },
    defaultStyles: { color: '#60a5fa', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateRelativeVolatilityIndex(bars, p.period, p.smooth)) })
  },

  // === OTHER: PIVOTS, ZIGZAG, FRACTALS & QUANT (8) ===
  pivot_classic: {
    id: 'pivot_classic',
    name: 'Pivot Points Standard (Classic)',
    shortName: 'Pivots',
    group: 'other',
    pane: 'main',
    defaultParams: { lookback: 24 },
    defaultStyles: { pColor: '#fbbf24', r1Color: '#00dc82', s1Color: '#f87171', r2Color: '#34d399', s2Color: '#fb7185' },
    calculate: (bars, p) => toMultiPoints(bars, calculateRollingPivots(bars, p.lookback, 'classic'))
  },
  pivot_fibonacci: {
    id: 'pivot_fibonacci',
    name: 'Pivot Points Fibonacci',
    shortName: 'FibPivots',
    group: 'other',
    pane: 'main',
    defaultParams: { lookback: 24 },
    defaultStyles: { pColor: '#fbbf24', r1Color: '#38bdf8', s1Color: '#f472b6', r2Color: '#60a5fa', s2Color: '#fb7185' },
    calculate: (bars, p) => toMultiPoints(bars, calculateRollingPivots(bars, p.lookback, 'fibonacci'))
  },
  pivot_camarilla: {
    id: 'pivot_camarilla',
    name: 'Pivot Points Camarilla',
    shortName: 'CamPivots',
    group: 'other',
    pane: 'main',
    defaultParams: { lookback: 24 },
    defaultStyles: { pColor: '#fbbf24', r1Color: '#a78bfa', s1Color: '#c084fc', r2Color: '#60a5fa', s2Color: '#fb7185' },
    calculate: (bars, p) => toMultiPoints(bars, calculateRollingPivots(bars, p.lookback, 'camarilla'))
  },
  zigzag: {
    id: 'zigzag',
    name: 'Zig Zag Swing Line',
    shortName: 'ZZ',
    group: 'other',
    pane: 'main',
    defaultParams: { deviationPct: 5 },
    defaultStyles: { color: '#fbbf24', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateZigZagSeries(bars, p.deviationPct)) })
  },
  fractals: {
    id: 'fractals',
    name: 'Williams Fractals High/Low',
    shortName: 'Fractals',
    group: 'other',
    pane: 'main',
    defaultParams: {},
    defaultStyles: { upFractalsColor: '#00dc82', downFractalsColor: '#f87171' },
    calculate: (bars) => toMultiPoints(bars, calculateFractals(bars))
  },
  coppock: {
    id: 'coppock',
    name: 'Coppock Curve',
    shortName: 'COPP',
    group: 'other',
    pane: 'subpane',
    defaultParams: { wmaLen: 10, rocLong: 14, rocShort: 11 },
    defaultStyles: { color: '#00dc82', lineWidth: 2 },
    calculate: (bars, p) => ({ main: toPoints(bars, calculateCoppockCurve(bars, p.wmaLen, p.rocLong, p.rocShort)) })
  },
  fisher: {
    id: 'fisher',
    name: 'Fisher Transform',
    shortName: 'FISHER',
    group: 'other',
    pane: 'subpane',
    defaultParams: { period: 9 },
    defaultStyles: { fisherColor: '#38bdf8', triggerColor: '#f87171' },
    calculate: (bars, p) => toMultiPoints(bars, calculateFisherTransform(bars, p.period))
  },
  hlc3: {
    id: 'hlc3',
    name: 'Typical Price (HLC/3)',
    shortName: 'HLC3',
    group: 'other',
    pane: 'main',
    defaultParams: {},
    defaultStyles: { color: '#94a3b8', lineWidth: 1 },
    calculate: (bars) => ({ main: bars.map(b => ({ time: b.time, value: (b.high + b.low + b.close) / 3 })) })
  }
};

export const ALL_INDICATORS = Object.values(INDICATOR_REGISTRY);
