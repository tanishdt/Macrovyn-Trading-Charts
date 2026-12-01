import { ChartType } from '@/types';

export interface ChartTypeMeta {
  id: ChartType;
  label: string;
  shortLabel: string;
  iconKey: 'candles' | 'bars' | 'line';
}

export const CHART_TYPE_OPTIONS: ChartTypeMeta[] = [
  { id: 'candlestick', label: 'Candles', shortLabel: 'Candles', iconKey: 'candles' },
  { id: 'hollow', label: 'Hollow Candles', shortLabel: 'Hollow', iconKey: 'candles' },
  { id: 'volume-candles', label: 'Volume Candles', shortLabel: 'Vol Candles', iconKey: 'candles' },
  { id: 'bar', label: 'OHLC Bars', shortLabel: 'Bars', iconKey: 'bars' },
  { id: 'line', label: 'Line', shortLabel: 'Line', iconKey: 'line' },
  { id: 'line-markers', label: 'Line with Markers', shortLabel: 'Markers', iconKey: 'line' },
  { id: 'step', label: 'Step Line', shortLabel: 'Step', iconKey: 'line' },
  { id: 'area', label: 'Area', shortLabel: 'Area', iconKey: 'line' },
  { id: 'baseline', label: 'Baseline', shortLabel: 'Baseline', iconKey: 'line' },
  { id: 'heikin-ashi', label: 'Heikin Ashi', shortLabel: 'Heikin', iconKey: 'candles' }
];

export function getChartTypeLabel(type?: ChartType): string {
  return CHART_TYPE_OPTIONS.find((o) => o.id === type)?.label || 'Line';
}

export function getChartTypeShortLabel(type?: ChartType): string {
  return CHART_TYPE_OPTIONS.find((o) => o.id === type)?.shortLabel || 'Line';
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(251, 191, 36, ${alpha})`;
}
