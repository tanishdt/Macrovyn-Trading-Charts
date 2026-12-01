import { Timeframe } from '@/types';

export interface TimeframeDescriptor {
  timeframe: Timeframe;
  label: string;
  aliases: string[];
}

export const SUPPORTED_TIMEFRAMES: TimeframeDescriptor[] = [
  { timeframe: '1m', label: '1 minute', aliases: ['1', '1m', '1min'] },
  { timeframe: '3m', label: '3 minutes', aliases: ['3', '3m', '3min'] },
  { timeframe: '5m', label: '5 minutes', aliases: ['5', '5m', '5min'] },
  { timeframe: '15m', label: '15 minutes', aliases: ['15', '15m', '15min'] },
  { timeframe: '30m', label: '30 minutes', aliases: ['30', '30m', '30min'] },
  { timeframe: '1h', label: '1 hour', aliases: ['60', '1h', '1hr'] },
  { timeframe: '2h', label: '2 hours', aliases: ['120', '2h', '2hr'] },
  { timeframe: '4h', label: '4 hours', aliases: ['240', '4h', '4hr'] },
  { timeframe: '1D', label: '1 day', aliases: ['1d', '1day', '1440'] },
  { timeframe: '1W', label: '1 week', aliases: ['1w', '1wk', '1week', '10080'] },
  { timeframe: '1M', label: '1 month', aliases: ['1M', '1mo', '1mon', '1month'] }
];

const MINUTE_MAP: Record<number, { timeframe: Timeframe; label: string }> = {
  1: { timeframe: '1m', label: '1 minute' },
  3: { timeframe: '3m', label: '3 minutes' },
  5: { timeframe: '5m', label: '5 minutes' },
  15: { timeframe: '15m', label: '15 minutes' },
  30: { timeframe: '30m', label: '30 minutes' },
  60: { timeframe: '1h', label: '1 hour' },
  120: { timeframe: '2h', label: '2 hours' },
  240: { timeframe: '4h', label: '4 hours' },
  1440: { timeframe: '1D', label: '1 day' },
  10080: { timeframe: '1W', label: '1 week' }
};

export interface ParsedIntervalResult {
  timeframe: Timeframe | null;
  label: string;
  isSupported: boolean;
  hint?: string;
}

/**
 * Parses TradingView-style interval typing:
 * - Bare numbers ("1", "5", "15", "60", "240") represent minutes.
 * - Suffix "m" / "min" represents minutes; uppercase "M" or "mo" represents months.
 * - Suffix "h", "d", "w" represent hours, days, and weeks.
 */
export function parseIntervalInput(raw: string): ParsedIntervalResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { timeframe: null, label: 'Type a timeframe (e.g. 5, 15, 1h, 4h, 1d, 1w, 1M)', isSupported: false };
  }

  const match = /^(\d+)\s*([a-zA-Z]*)$/.exec(trimmed);
  if (!match) {
    return { timeframe: null, label: 'Invalid interval format', isSupported: false };
  }

  const num = parseInt(match[1], 10);
  const rawSuffix = match[2];
  const suf = rawSuffix.toLowerCase();

  if (num <= 0 || !isFinite(num)) {
    return { timeframe: null, label: 'Interval must be greater than 0', isSupported: false };
  }

  // Monthly: exact uppercase 'M' OR 'mo' / 'mon' / 'month' / 'months'
  if (rawSuffix === 'M' || suf === 'mo' || suf === 'mon' || suf === 'month' || suf === 'months') {
    if (num === 1) {
      return { timeframe: '1M', label: '1 month', isSupported: true };
    }
    return { timeframe: null, label: `${num} months (unsupported)`, isSupported: false };
  }

  // Weekly
  if (suf === 'w' || suf === 'wk' || suf === 'wks' || suf === 'week' || suf === 'weeks') {
    if (num === 1) {
      return { timeframe: '1W', label: '1 week', isSupported: true };
    }
    return { timeframe: null, label: `${num} weeks (unsupported)`, isSupported: false };
  }

  // Daily
  if (suf === 'd' || suf === 'day' || suf === 'days') {
    if (num === 1) {
      return { timeframe: '1D', label: '1 day', isSupported: true };
    }
    if (num === 7) {
      return { timeframe: '1W', label: '1 week', isSupported: true };
    }
    if (num === 30) {
      return { timeframe: '1M', label: '1 month', isSupported: true };
    }
    return { timeframe: null, label: `${num} days (unsupported)`, isSupported: false };
  }

  // Hourly
  if (suf === 'h' || suf === 'hr' || suf === 'hrs' || suf === 'hour' || suf === 'hours') {
    const mins = num * 60;
    const hit = MINUTE_MAP[mins];
    if (hit) {
      return { timeframe: hit.timeframe, label: hit.label, isSupported: true };
    }
    return {
      timeframe: null,
      label: `${num} hour${num === 1 ? '' : 's'} (unsupported)`,
      isSupported: false
    };
  }

  // Bare number or explicit minutes ('m', 'min', etc.)
  if (rawSuffix === '' || suf === 'm' || suf === 'min' || suf === 'mins' || suf === 'minute' || suf === 'minutes') {
    const hit = MINUTE_MAP[num];
    const hint = rawSuffix === 'm' ? 'Tip: use uppercase M or mo for months' : undefined;
    if (hit) {
      return { timeframe: hit.timeframe, label: hit.label, isSupported: true, hint };
    }
    return {
      timeframe: null,
      label: `${num} minute${num === 1 ? '' : 's'} (unsupported)`,
      isSupported: false,
      hint: 'Try 1, 3, 5, 15, 30, 60 (1h), 120 (2h), 240 (4h), 1d, 1w, or 1M'
    };
  }

  return { timeframe: null, label: `Unknown unit "${rawSuffix}"`, isSupported: false };
}

/**
 * Returns supported timeframe descriptors filtered/ranked for quick selection pills.
 */
export function getMatchingTimeframes(raw: string): TimeframeDescriptor[] {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return SUPPORTED_TIMEFRAMES;

  const exact = parseIntervalInput(raw.trim()).timeframe;
  const matches = SUPPORTED_TIMEFRAMES.filter((d) => {
    if (d.timeframe === exact) return true;
    return (
      d.timeframe.toLowerCase().startsWith(trimmed) ||
      d.label.toLowerCase().startsWith(trimmed) ||
      d.aliases.some((a) => a.toLowerCase().startsWith(trimmed))
    );
  });

  if (matches.length === 0) return SUPPORTED_TIMEFRAMES;
  return matches.sort((a, b) => {
    if (a.timeframe === exact) return -1;
    if (b.timeframe === exact) return 1;
    return 0;
  });
}
