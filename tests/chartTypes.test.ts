import { describe, it, expect } from 'vitest';
import {
  CHART_TYPE_OPTIONS,
  getChartTypeLabel,
  getChartTypeShortLabel,
  hexToRgba
} from '../src/utils/chartTypes';

describe('Chart Type Helpers & Layer Styling', () => {
  it('exposes all 10 chart types with human-readable labels', () => {
    expect(CHART_TYPE_OPTIONS.length).toBe(10);
    expect(getChartTypeLabel('candlestick')).toBe('Candles');
    expect(getChartTypeShortLabel('line')).toBe('Line');
    expect(getChartTypeLabel(undefined)).toBe('Line');
  });

  it('converts 3-char and 6-char hex overlay colors cleanly into rgba', () => {
    expect(hexToRgba('#fbbf24', 0.35)).toBe('rgba(251, 191, 36, 0.35)');
    expect(hexToRgba('#0f8', 0.5)).toBe('rgba(0, 255, 136, 0.5)');
  });
});
