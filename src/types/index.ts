export interface Bar {
  time: number; // Unix timestamp in seconds (UTC)
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export type Timeframe = '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '2h' | '4h' | '1D' | '1W' | '1M';

export type RangePreset = '1D' | '5D' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | '5Y' | 'ALL';

export type ChartType =
  | 'candlestick'
  | 'hollow'
  | 'bar'
  | 'line'
  | 'line-markers'
  | 'step'
  | 'area'
  | 'baseline'
  | 'heikin-ashi'
  | 'volume-candles';

export type ScaleMode = 'normal' | 'logarithmic' | 'percentage' | 'indexedTo100';

export type CompareLayerMode = 'percentage' | 'overlay';

export interface CompareOverlay {
  symbol: string;
  mode: CompareLayerMode;
  chartType?: ChartType;
  visible?: boolean;
  color: string;
}

export interface SymbolInfo {
  symbol: string;
  name: string;
  category: 'crypto' | 'equity-in' | 'equity-us' | 'index' | 'commodity' | 'forex' | 'macro' | 'expression';
  exchange?: string;
  currency?: string;
  description?: string;
  precision?: number;
  minMove?: number;
}

export interface IndicatorConfig {
  id: string;
  type: string;
  name: string;
  pane: 'main' | 'subpane' | string;
  visible: boolean;
  params: Record<string, any>;
  styles: Record<string, any>;
}

export interface DrawingItem {
  id: string;
  kind: string;
  symbol: string;
  interval: string;
  data: any;
  locked?: boolean;
  hidden?: boolean;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  price?: number;
  change?: number;
  changePercent?: number;
  flagColor?: string;
}

export interface Watchlist {
  id: string;
  title: string;
  items: WatchlistItem[];
}

export type LayoutGridMode = '1' | '2h' | '2v' | '3h' | '4' | '6';

export interface ChartPaneConfig {
  id: string;
  symbol: string;
  interval: Timeframe;
  range?: RangePreset;
  chartType: ChartType;
  scaleMode: ScaleMode;
  invertScale: boolean;
  indicators: IndicatorConfig[];
  compareOverlays: CompareOverlay[];
}

export interface ChartConfig {
  id: string;
  symbol: string;
  interval: Timeframe;
  chartType: ChartType;
  scaleMode: ScaleMode;
  invertScale: boolean;
  indicators: IndicatorConfig[];
  compareSymbols: string[];
}

export interface SavedWorkspaceLayout {
  id: string;
  name: string;
  updatedAt: number;
  grid: LayoutGridMode;
  panes: ChartPaneConfig[];
  syncCrosshair: boolean;
  syncSymbol: boolean;
  syncInterval: boolean;
  syncTime: boolean;
}

export interface IndicatorTemplate {
  id: string;
  name: string;
  updatedAt: number;
  indicators: IndicatorConfig[];
}

export interface PriceAlert {
  id: string;
  symbol: string;
  targetPrice: number;
  condition: 'crossing' | 'cross_up' | 'cross_down';
  createdPrice: number;
  createdAt: number;
  triggered: boolean;
  triggeredAt?: number;
  note?: string;
}

export interface AppToast {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'alert';
}

export type Theme = 'dark' | 'light';
