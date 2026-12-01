import {
  Bar,
  ChartType,
  ScaleMode,
  IndicatorConfig,
  Theme,
  DrawingItem,
  CompareLayerMode,
  PriceAlert,
  RangePreset
} from '@/types';

export type InstantDrawingKind = 'horizontal-line' | 'horizontal-ray' | 'vertical-line' | 'cross-line';

export interface ChartEngine {
  mount(container: HTMLElement, initialTheme?: Theme): void;
  destroy(): void;
  resize(width: number, height: number): void;
  setTheme(theme: Theme): void;
  setData(bars: Bar[]): void;
  prependHistoricalData(allBars: Bar[], addedCount: number): void;
  updateBar(bar: Bar): void;
  setChartType(type: ChartType): void;
  setScaleMode(mode: ScaleMode, invert?: boolean): void;
  setTimeframe(interval: string): void;
  fitContent(): void;
  zoomRecentBars(barCount?: number): void;
  scrollToRealtime(): void;
  zoomToRangePreset(range: RangePreset): void;
  jumpToDate(timestampSec: number): boolean;

  // Crosshair & Range Sync
  getCursorPrice(): number | null;
  setCrosshairPosition(price: number, time: number): void;
  clearCrosshairPosition(): void;
  onVisibleRangeChange(cb: (range: { from: number; to: number } | null) => void): () => void;
  setVisibleLogicalRange(range: { from: number; to: number }): void;

  // Indicators
  addIndicator(config: IndicatorConfig, plotData: Record<string, any[]>): void;
  removeIndicator(id: string): void;
  updateIndicator(id: string, plotData: Record<string, any[]>): void;

  // Comparison / Layer Overlays
  addCompareOverlay(
    symbol: string,
    bars: Bar[],
    mode: CompareLayerMode,
    color?: string,
    chartType?: ChartType
  ): void;
  removeCompareSymbol(symbol: string): void;

  // Price Alert Lines
  syncAlertLines(alerts: PriceAlert[]): void;

  // Drawing Tools
  setDrawingTool(tool: string | null): void;
  setMagnetMode(mode: 'off' | 'weak' | 'strong'): void;
  setStayInDrawingMode(stay: boolean): void;
  setDrawingsHidden(hidden: boolean): void;
  setDrawingsLocked(locked: boolean): void;
  placeDrawingAtCursor(kind: InstantDrawingKind): { price: number; time: number } | null;
  cloneSelectedDrawing(): boolean;
  copySelectedDrawing(): string | null;
  pasteDrawing(serialized?: string): boolean;
  getDrawings(): DrawingItem[];
  getSelectedDrawing(): any | null;
  updateDrawingStyle(id: string, style: Record<string, any>): void;
  updateDrawingProps(id: string, patch: { style?: Record<string, any>; text?: string; locked?: boolean; hidden?: boolean }): void;
  removeDrawingById(id: string): void;
  exportDrawings(): string;
  importDrawings(json: string): void;
  clearDrawings(): void;
  undo(): void;
  redo(): void;
  deleteSelectedDrawing(): void;

  // Replay
  setReplayIndex(index: number): void;

  // Screenshot & Events
  takeScreenshot(): Promise<string>;
  onCrosshairMove(cb: (price: number | null, time: number | null, ohlc?: Bar) => void): () => void;
  onDrawingChange(cb: (drawingsCount: number) => void): () => void;
  onSelectionChange(cb: (selectedIds: readonly string[]) => void): () => void;
}
