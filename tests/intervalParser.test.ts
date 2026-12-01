import { describe, it, expect } from 'vitest';
import { parseIntervalInput, getMatchingTimeframes } from '../src/utils/intervalParser';

describe('TradingView Interval Input Parser', () => {
  it('parses bare numbers as minutes using TradingView conventions', () => {
    expect(parseIntervalInput('1')).toMatchObject({ timeframe: '1m', label: '1 minute', isSupported: true });
    expect(parseIntervalInput('3')).toMatchObject({ timeframe: '3m', label: '3 minutes', isSupported: true });
    expect(parseIntervalInput('5')).toMatchObject({ timeframe: '5m', label: '5 minutes', isSupported: true });
    expect(parseIntervalInput('15')).toMatchObject({ timeframe: '15m', label: '15 minutes', isSupported: true });
    expect(parseIntervalInput('30')).toMatchObject({ timeframe: '30m', label: '30 minutes', isSupported: true });
    expect(parseIntervalInput('60')).toMatchObject({ timeframe: '1h', label: '1 hour', isSupported: true });
    expect(parseIntervalInput('120')).toMatchObject({ timeframe: '2h', label: '2 hours', isSupported: true });
    expect(parseIntervalInput('240')).toMatchObject({ timeframe: '4h', label: '4 hours', isSupported: true });
    expect(parseIntervalInput('1440')).toMatchObject({ timeframe: '1D', label: '1 day', isSupported: true });
    expect(parseIntervalInput('10080')).toMatchObject({ timeframe: '1W', label: '1 week', isSupported: true });
  });

  it('distinguishes lowercase 1m (minutes) from uppercase 1M or 1mo (months)', () => {
    expect(parseIntervalInput('1m')).toMatchObject({ timeframe: '1m', label: '1 minute', isSupported: true });
    expect(parseIntervalInput('15min')).toMatchObject({ timeframe: '15m', label: '15 minutes', isSupported: true });
    expect(parseIntervalInput('1M')).toMatchObject({ timeframe: '1M', label: '1 month', isSupported: true });
    expect(parseIntervalInput('1mo')).toMatchObject({ timeframe: '1M', label: '1 month', isSupported: true });
    expect(parseIntervalInput('1month')).toMatchObject({ timeframe: '1M', label: '1 month', isSupported: true });
  });

  it('parses hours, days, and weeks case-insensitively', () => {
    expect(parseIntervalInput('1h')).toMatchObject({ timeframe: '1h', label: '1 hour', isSupported: true });
    expect(parseIntervalInput('2hr')).toMatchObject({ timeframe: '2h', label: '2 hours', isSupported: true });
    expect(parseIntervalInput('4H')).toMatchObject({ timeframe: '4h', label: '4 hours', isSupported: true });
    expect(parseIntervalInput('24h')).toMatchObject({ timeframe: '1D', label: '1 day', isSupported: true });
    expect(parseIntervalInput('1d')).toMatchObject({ timeframe: '1D', label: '1 day', isSupported: true });
    expect(parseIntervalInput('7d')).toMatchObject({ timeframe: '1W', label: '1 week', isSupported: true });
    expect(parseIntervalInput('30d')).toMatchObject({ timeframe: '1M', label: '1 month', isSupported: true });
    expect(parseIntervalInput('1w')).toMatchObject({ timeframe: '1W', label: '1 week', isSupported: true });
  });

  it('handles zero, unknown units, and unsupported numbers gracefully', () => {
    expect(parseIntervalInput('0')).toMatchObject({ timeframe: null, isSupported: false });
    expect(parseIntervalInput('5x')).toMatchObject({ timeframe: null, isSupported: false });

    const res = parseIntervalInput('7');
    expect(res.isSupported).toBe(false);
    expect(res.timeframe).toBeNull();
    expect(res.label).toContain('7 minutes');

    const chips = getMatchingTimeframes('2');
    expect(chips.some((c) => c.timeframe === '2h')).toBe(true);
    expect(chips.some((c) => c.timeframe === '4h')).toBe(true);
  });
});
