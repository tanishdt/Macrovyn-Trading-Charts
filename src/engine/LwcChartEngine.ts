import {
  createChart,
  IChartApi,
  ISeriesApi,
  IPaneApi,
  IPriceLine,
  Time,
  CandlestickSeries,
  BarSeries,
  LineSeries,
  AreaSeries,
  BaselineSeries,
  HistogramSeries,
  PriceScaleMode,
  LineType,
  ColorType,
  CrosshairMode,
  SeriesType
} from 'lightweight-charts';
import { DrawingManager, DrawingKind } from 'lightweight-charts-drawing';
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
import { getPricePrecision } from '@/data/universe';
import { hexToRgba } from '@/utils/chartTypes';
import { ChartEngine, InstantDrawingKind } from './ChartEngine';

const THEME_OPTIONS: Record<Theme, {
  background: string;
  textColor: string;
  gridColor: string;
  borderColor: string;
  axisBorderColor: string;
  crosshairColor: string;
  labelBg: string;
}> = {
  dark: {
    background: '#0d1117',
    textColor: '#e2e8f0',
    gridColor: 'rgba(148, 163, 184, 0.08)',
    borderColor: '#243042',
    axisBorderColor: '#3b4a62',
    crosshairColor: '#60a5fa',
    labelBg: '#1e293b'
  },
  light: {
    background: '#ffffff',
    textColor: '#1e293b',
    gridColor: 'rgba(15, 23, 42, 0.07)',
    borderColor: '#cbd5e1',
    axisBorderColor: '#94a3b8',
    crosshairColor: '#2563eb',
    labelBg: '#0f172a'
  }
};

/** Builds consistent time-scale and price-scale axis options with visible border and ticks. */
export function buildChartAxisOptions(theme: Theme) {
  const palette = THEME_OPTIONS[theme];
  return {
    timeScale: {
      visible: true,
      borderVisible: true,
      ticksVisible: true,
      minimumHeight: 28,
      borderColor: palette.axisBorderColor,
      timeVisible: true,
      secondsVisible: false,
      minBarSpacing: 0.05
    },
    rightPriceScale: {
      borderColor: palette.axisBorderColor
    },
    leftPriceScale: {
      borderColor: palette.axisBorderColor
    }
  };
}

export class LwcChartEngine implements ChartEngine {
  private chart: IChartApi | null = null;
  private container: HTMLElement | null = null;
  private mainSeries: ISeriesApi<SeriesType> | null = null;
  private drawingManager: DrawingManager | null = null;

  private currentTheme: Theme = 'dark';
  private currentChartType: ChartType = 'candlestick';
  private rawBars: Bar[] = [];
  private currentScaleMode: ScaleMode = 'normal';
  private isInverted = false;
  private currentSymbol = '';
  private currentInterval = '1D';
  private magnetMode: 'off' | 'weak' | 'strong' = 'off';
  private stayInDrawingMode = false;
  private drawingsHidden = false;
  private drawingsLocked = false;

  // Live cursor coordinate tracker for Alt+H, Alt+V, Alt+J, Alt+C, Alt+A
  private lastCursorPoint: { time: number; price: number } | null = null;
  private clipboardDrawingJson: string | null = null;
  private isSyncingRange = false;

  // Multi-pane indicator tracking
  private indicatorPanes = new Map<string, IPaneApi<Time>>();
  private indicatorSeries = new Map<string, ISeriesApi<SeriesType>[]>();

  // Compare / Layer overlays & Alerts
  private compareSeriesMap = new Map<
    string,
    { series: ISeriesApi<SeriesType>; mode: CompareLayerMode; scaleId: string }
  >();
  private alertPriceLines: IPriceLine[] = [];

  // Drawing undo/redo stack & listeners
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private isApplyingHistory = false;
  private drawingChangeListeners = new Set<(count: number) => void>();
  private selectionChangeListeners = new Set<(ids: readonly string[]) => void>();
  private boundMouseMove: ((e: MouseEvent) => void) | null = null;

  mount(container: HTMLElement, initialTheme: Theme = 'dark'): void {
    this.container = container;
    this.currentTheme = initialTheme;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    const palette = THEME_OPTIONS[initialTheme];

    const axisOptions = buildChartAxisOptions(initialTheme);

    this.chart = createChart(container, {
      width,
      height,
      layout: {
        attributionLogo: false,
        background: { type: ColorType.Solid, color: palette.background },
        textColor: palette.textColor,
        fontSize: 12,
        fontFamily: "'JetBrains Mono', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        panes: {
          separatorColor: palette.borderColor,
          separatorHoverColor: '#00dc82',
          enableResize: true
        }
      },
      grid: {
        vertLines: { color: palette.gridColor },
        horzLines: { color: palette.gridColor }
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: palette.crosshairColor,
          width: 1,
          style: 3,
          labelBackgroundColor: palette.labelBg
        },
        horzLine: {
          color: palette.crosshairColor,
          width: 1,
          style: 3,
          labelBackgroundColor: palette.labelBg
        }
      },
      timeScale: {
        ...axisOptions.timeScale,
        rightOffset: 12,
        barSpacing: 8
      },
      rightPriceScale: {
        ...axisOptions.rightPriceScale,
        autoScale: true,
        scaleMargins: {
          top: 0.1,
          bottom: 0.18
        }
      },
      leftPriceScale: {
        visible: false,
        ...axisOptions.leftPriceScale,
        autoScale: true,
        scaleMargins: {
          top: 0.1,
          bottom: 0.18
        }
      }
    });

    // Track pointer price/time reliably across the entire pane, even in empty future space
    this.boundMouseMove = (e: MouseEvent) => {
      if (!this.chart || !this.mainSeries || !this.container) return;
      const rect = this.container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const price = this.mainSeries.coordinateToPrice(y);
      if (price === null || !isFinite(price)) return;

      let time = this.chart.timeScale().coordinateToTime(x) as number | null;
      if (time === null && this.rawBars.length >= 2) {
        const logical = this.chart.timeScale().coordinateToLogical(x);
        if (logical !== null) {
          const lastIdx = this.rawBars.length - 1;
          const step = this.rawBars[lastIdx].time - this.rawBars[lastIdx - 1].time;
          if (logical > lastIdx) {
            time = Math.round(this.rawBars[lastIdx].time + (logical - lastIdx) * step);
          } else if (logical < 0) {
            time = Math.round(this.rawBars[0].time + logical * step);
          } else {
            time = this.rawBars[Math.round(logical)]?.time ?? this.rawBars[lastIdx].time;
          }
        }
      }

      if (time !== null) {
        this.lastCursorPoint = { time: Number(time), price };
      } else if (this.rawBars.length > 0) {
        this.lastCursorPoint = { time: this.rawBars[this.rawBars.length - 1].time, price };
      }
    };
    container.addEventListener('mousemove', this.boundMouseMove);

    this.createMainSeries(this.currentChartType);
    this.initDrawingManager();
  }

  setTheme(theme: Theme): void {
    this.currentTheme = theme;
    if (!this.chart) return;
    const palette = THEME_OPTIONS[theme];
    const axisOptions = buildChartAxisOptions(theme);

    this.chart.applyOptions({
      layout: {
        attributionLogo: false,
        background: { type: ColorType.Solid, color: palette.background },
        textColor: palette.textColor,
        panes: {
          separatorColor: palette.borderColor,
          separatorHoverColor: '#00dc82'
        }
      },
      grid: {
        vertLines: { color: palette.gridColor },
        horzLines: { color: palette.gridColor }
      },
      crosshair: {
        vertLine: {
          color: palette.crosshairColor,
          labelBackgroundColor: palette.labelBg
        },
        horzLine: {
          color: palette.crosshairColor,
          labelBackgroundColor: palette.labelBg
        }
      },
      timeScale: axisOptions.timeScale,
      rightPriceScale: axisOptions.rightPriceScale,
      leftPriceScale: axisOptions.leftPriceScale
    });
  }

  private getPriceFormatOptions() {
    if (this.rawBars.length === 0) {
      return { type: 'price' as const, precision: 2, minMove: 0.01 };
    }
    const samplePrice = this.rawBars[this.rawBars.length - 1].close;
    const precision = getPricePrecision(samplePrice);
    const minMove = Number(Math.pow(10, -precision).toFixed(precision));
    return { type: 'price' as const, precision, minMove };
  }

  private buildSeriesByType(
    type: ChartType,
    opts: {
      priceScaleId: string;
      priceFormat: { type: 'price'; precision: number; minMove: number };
      upColor: string;
      downColor: string;
      lineColor: string;
      baseValue: number;
      title?: string;
    }
  ): ISeriesApi<SeriesType> {
    if (!this.chart) {
      throw new Error('Chart not mounted');
    }

    const common = {
      priceScaleId: opts.priceScaleId,
      priceFormat: opts.priceFormat,
      ...(opts.title ? { title: opts.title, priceLineVisible: false, lastValueVisible: true } : {})
    };

    switch (type) {
      case 'candlestick':
        return this.chart.addSeries(CandlestickSeries, {
          ...common,
          upColor: opts.upColor,
          downColor: opts.downColor,
          borderVisible: false,
          wickUpColor: opts.upColor,
          wickDownColor: opts.downColor
        }, 0);

      case 'volume-candles':
        return this.chart.addSeries(CandlestickSeries, {
          ...common,
          upColor: opts.upColor,
          downColor: opts.downColor,
          borderVisible: true,
          borderUpColor: opts.upColor,
          borderDownColor: opts.downColor,
          wickUpColor: opts.upColor,
          wickDownColor: opts.downColor
        }, 0);

      case 'hollow':
        return this.chart.addSeries(CandlestickSeries, {
          ...common,
          upColor: 'transparent',
          downColor: opts.downColor,
          borderUpColor: opts.upColor,
          borderDownColor: opts.downColor,
          wickUpColor: opts.upColor,
          wickDownColor: opts.downColor
        }, 0);

      case 'bar':
        return this.chart.addSeries(BarSeries, {
          ...common,
          upColor: opts.upColor,
          downColor: opts.downColor
        }, 0);

      case 'line':
        return this.chart.addSeries(LineSeries, {
          ...common,
          color: opts.lineColor,
          lineWidth: 2
        }, 0);

      case 'line-markers':
        return this.chart.addSeries(LineSeries, {
          ...common,
          color: opts.lineColor,
          lineWidth: 2,
          pointMarkersVisible: true
        }, 0);

      case 'step':
        return this.chart.addSeries(LineSeries, {
          ...common,
          color: opts.lineColor,
          lineWidth: 2,
          lineType: LineType.WithSteps
        }, 0);

      case 'area':
        return this.chart.addSeries(AreaSeries, {
          ...common,
          topColor: hexToRgba(opts.lineColor, 0.35),
          bottomColor: hexToRgba(opts.lineColor, 0.0),
          lineColor: opts.lineColor,
          lineWidth: 2
        }, 0);

      case 'baseline':
        return this.chart.addSeries(BaselineSeries, {
          ...common,
          baseValue: { type: 'price', price: opts.baseValue },
          topLineColor: opts.upColor,
          topFillColor1: hexToRgba(opts.upColor, 0.28),
          topFillColor2: hexToRgba(opts.upColor, 0.04),
          bottomLineColor: opts.downColor,
          bottomFillColor1: hexToRgba(opts.downColor, 0.04),
          bottomFillColor2: hexToRgba(opts.downColor, 0.28)
        }, 0);

      case 'heikin-ashi':
      default:
        return this.chart.addSeries(CandlestickSeries, {
          ...common,
          upColor: opts.upColor,
          downColor: opts.downColor,
          borderVisible: false,
          wickUpColor: opts.upColor,
          wickDownColor: opts.downColor
        }, 0);
    }
  }

  private createMainSeries(type: ChartType): void {
    if (!this.chart) return;

    if (this.mainSeries) {
      this.alertPriceLines = [];
      this.chart.removeSeries(this.mainSeries);
      this.mainSeries = null;
    }

    this.currentChartType = type;
    const priceFormat = this.getPriceFormatOptions();
    const baseValue = this.rawBars.length > 0 ? this.rawBars[0].close : 0;

    this.mainSeries = this.buildSeriesByType(type, {
      priceScaleId: 'right',
      priceFormat,
      upColor: '#00dc82',
      downColor: '#ff4d4d',
      lineColor: '#00dc82',
      baseValue
    });

    if (this.rawBars.length > 0) {
      this.feedDataToSeries();
    }
  }

  private initDrawingManager(restoreJson?: string): void {
    if (!this.chart || !this.mainSeries) return;

    if (this.drawingManager) {
      this.drawingManager.destroy();
      this.drawingManager = null;
    }

    try {
      this.drawingManager = new DrawingManager(this.chart, this.mainSeries, {
        keyboard: true,
        magnet: this.magnetMode,
        stayInDrawingMode: this.stayInDrawingMode,
        interactive: !this.drawingsLocked
      });

      this.drawingManager.setInterval(this.currentInterval);
      if (this.drawingsHidden) {
        this.drawingManager.setDrawingsVisible(false);
      }

      if (restoreJson) {
        this.isApplyingHistory = true;
        this.drawingManager.importJSON(restoreJson);
        this.isApplyingHistory = false;
      }

      this.drawingManager.on('change', () => {
        if (!this.isApplyingHistory && this.drawingManager) {
          const snapshot = this.drawingManager.exportJSON();
          this.undoStack.push(snapshot);
          if (this.undoStack.length > 50) this.undoStack.shift();
          this.redoStack = [];
          this.saveDrawingsToStorage(snapshot);
        }
        const count = this.drawingManager ? this.drawingManager.drawings().length : 0;
        this.drawingChangeListeners.forEach(cb => cb(count));
      });

      this.drawingManager.on('selection', (ids) => {
        this.selectionChangeListeners.forEach(cb => cb(ids));
      });
    } catch (e) {
      console.warn('DrawingManager initialization warning:', e);
    }
  }

  private getStorageKey(): string | null {
    if (!this.currentSymbol) return null;
    return `macrovyn_drawings:${this.currentSymbol}:${this.currentInterval}`;
  }

  private saveDrawingsToStorage(json: string): void {
    const key = this.getStorageKey();
    if (!key) return;
    try {
      localStorage.setItem(key, json);
    } catch {
      // Ignore storage quota errors
    }
  }

  loadDrawingsForSymbol(symbol: string, interval: string): void {
    this.currentSymbol = symbol;
    this.currentInterval = interval;
    if (!this.drawingManager) return;

    this.drawingManager.setInterval(interval);
    const key = this.getStorageKey();
    if (!key) return;

    try {
      const saved = localStorage.getItem(key);
      this.isApplyingHistory = true;
      if (saved) {
        this.drawingManager.importJSON(saved);
      } else {
        this.drawingManager.clear();
      }
      this.isApplyingHistory = false;
      const count = this.drawingManager.drawings().length;
      this.drawingChangeListeners.forEach(cb => cb(count));
    } catch {
      this.isApplyingHistory = false;
    }
  }

  private transformBarsForSeries(bars: Bar[], chartType: ChartType = this.currentChartType, upAccent = '#00dc82', downAccent = '#ff4d4d'): any[] {
    if (bars.length === 0) return [];

    if (chartType === 'heikin-ashi') {
      const haBars: any[] = [];
      let prevHAOpen = bars[0].open;
      let prevHAClose = bars[0].close;

      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const haClose = (b.open + b.high + b.low + b.close) / 4;
        const haOpen = i === 0 ? (b.open + b.close) / 2 : (prevHAOpen + prevHAClose) / 2;
        const haHigh = Math.max(b.high, haOpen, haClose);
        const haLow = Math.min(b.low, haOpen, haClose);

        haBars.push({
          time: b.time,
          open: haOpen,
          high: haHigh,
          low: haLow,
          close: haClose
        });

        prevHAOpen = haOpen;
        prevHAClose = haClose;
      }
      return haBars;
    }

    if (chartType === 'volume-candles') {
      const vols = bars.map(b => b.volume || 0).filter(v => v > 0);
      const avgVol = vols.length > 0 ? vols.reduce((a, b) => a + b, 0) / vols.length : 1;

      return bars.map(b => {
        const ratio = avgVol > 0 ? (b.volume || 0) / avgVol : 1;
        const isUp = b.close >= b.open;
        let color = isUp ? upAccent : downAccent;
        if (ratio >= 1.5) color = isUp ? upAccent : downAccent;
        else if (ratio <= 0.5) color = hexToRgba(isUp ? upAccent : downAccent, 0.35);

        return {
          time: b.time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
          color,
          wickColor: color,
          borderColor: color
        };
      });
    }

    if (
      chartType === 'line' ||
      chartType === 'line-markers' ||
      chartType === 'step' ||
      chartType === 'area' ||
      chartType === 'baseline'
    ) {
      return bars.map(b => ({ time: b.time, value: b.close }));
    }

    return bars.map(b => ({
      time: b.time,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close
    }));
  }

  private feedDataToSeries(resetAutoScale = true): void {
    if (!this.mainSeries) return;
    if (this.rawBars.length === 0) {
      this.mainSeries.setData([]);
      return;
    }
    this.mainSeries.applyOptions({ priceFormat: this.getPriceFormatOptions() });
    const formatted = this.transformBarsForSeries(this.rawBars, this.currentChartType);
    this.mainSeries.setData(formatted);
    if (this.chart && resetAutoScale) {
      this.chart.priceScale('right').applyOptions({ autoScale: true });
    }
  }

  setData(bars: Bar[]): void {
    this.rawBars = bars;
    this.feedDataToSeries(true);
  }

  prependHistoricalData(allBars: Bar[], addedCount: number): void {
    if (!this.chart || !this.mainSeries || addedCount <= 0) return;
    const prevRange = this.chart.timeScale().getVisibleLogicalRange();
    this.rawBars = allBars;
    this.isSyncingRange = true;
    try {
      this.feedDataToSeries(false);
      if (prevRange) {
        this.chart.timeScale().setVisibleLogicalRange({
          from: prevRange.from + addedCount,
          to: prevRange.to + addedCount
        });
      }
    } finally {
      this.isSyncingRange = false;
    }
  }

  zoomRecentBars(barCount = 320): void {
    if (!this.chart || this.rawBars.length === 0) return;
    if (this.rawBars.length <= barCount) {
      this.chart.timeScale().fitContent();
      return;
    }
    this.chart.timeScale().setVisibleLogicalRange({
      from: this.rawBars.length - barCount,
      to: this.rawBars.length + 10
    });
  }

  updateBar(bar: Bar): void {
    if (this.rawBars.length === 0) {
      this.setData([bar]);
      return;
    }

    const last = this.rawBars[this.rawBars.length - 1];
    if (last.time === bar.time) {
      this.rawBars[this.rawBars.length - 1] = bar;
    } else if (bar.time > last.time) {
      this.rawBars.push(bar);
    }

    if (!this.mainSeries) return;

    if (
      this.currentChartType === 'line' ||
      this.currentChartType === 'line-markers' ||
      this.currentChartType === 'step' ||
      this.currentChartType === 'area' ||
      this.currentChartType === 'baseline'
    ) {
      this.mainSeries.update({ time: bar.time as any, value: bar.close });
    } else {
      this.mainSeries.update({
        time: bar.time as any,
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close
      });
    }
  }

  setChartType(type: ChartType): void {
    if (this.currentChartType === type) return;
    const savedJson = this.drawingManager ? this.drawingManager.exportJSON() : undefined;
    this.createMainSeries(type);
    this.initDrawingManager(savedJson);
  }

  setScaleMode(mode: ScaleMode, invert = false): void {
    if (!this.chart) return;
    this.currentScaleMode = mode;
    this.isInverted = invert;

    let lwcMode = PriceScaleMode.Normal;
    switch (mode) {
      case 'logarithmic': lwcMode = PriceScaleMode.Logarithmic; break;
      case 'percentage': lwcMode = PriceScaleMode.Percentage; break;
      case 'indexedTo100': lwcMode = PriceScaleMode.IndexedTo100; break;
      default: lwcMode = PriceScaleMode.Normal; break;
    }

    this.chart.priceScale('right').applyOptions({
      mode: lwcMode,
      invertScale: invert
    });
  }

  setTimeframe(interval: string): void {
    this.currentInterval = interval;
    if (this.drawingManager) {
      this.drawingManager.setInterval(interval);
    }
  }

  fitContent(): void {
    if (this.chart) {
      this.chart.timeScale().fitContent();
    }
  }

  scrollToRealtime(): void {
    if (this.chart) {
      this.chart.timeScale().scrollToRealTime();
    }
  }

  zoomToRangePreset(range: RangePreset): void {
    if (!this.chart || this.rawBars.length === 0) return;
    if (range === 'ALL') {
      this.chart.timeScale().fitContent();
      return;
    }

    const first = this.rawBars[0].time;
    const last = this.rawBars[this.rawBars.length - 1].time;
    let deltaSec = 86400 * 30;
    const nowDate = new Date(last * 1000);

    switch (range) {
      case '1D': deltaSec = 86400; break;
      case '5D': deltaSec = 86400 * 5; break;
      case '1M': deltaSec = 86400 * 30; break;
      case '3M': deltaSec = 86400 * 90; break;
      case '6M': deltaSec = 86400 * 180; break;
      case 'YTD': {
        const jan1 = Date.UTC(nowDate.getUTCFullYear(), 0, 1) / 1000;
        deltaSec = Math.max(86400, last - jan1);
        break;
      }
      case '1Y': deltaSec = 86400 * 365; break;
      case '5Y': deltaSec = 86400 * 365 * 5; break;
    }

    const from = Math.max(first, last - deltaSec);
    try {
      this.chart.timeScale().setVisibleRange({
        from: from as any,
        to: last as any
      });
    } catch {
      this.chart.timeScale().fitContent();
    }
  }

  jumpToDate(timestampSec: number): boolean {
    if (!this.chart || this.rawBars.length === 0) return false;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.rawBars.length; i++) {
      const dist = Math.abs(this.rawBars[i].time - timestampSec);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    const from = Math.max(-5, bestIdx - 45);
    const to = Math.min(this.rawBars.length + 12, bestIdx + 45);
    this.chart.timeScale().setVisibleLogicalRange({ from, to });
    return true;
  }

  getCursorPrice(): number | null {
    if (this.lastCursorPoint) return this.lastCursorPoint.price;
    if (this.rawBars.length > 0) return this.rawBars[this.rawBars.length - 1].close;
    return null;
  }

  setCrosshairPosition(price: number, time: number): void {
    if (this.chart && this.mainSeries) {
      try {
        this.chart.setCrosshairPosition(price, time as any, this.mainSeries);
      } catch {
        // Ignore out-of-range sync errors
      }
    }
  }

  clearCrosshairPosition(): void {
    if (this.chart) {
      try {
        this.chart.clearCrosshairPosition();
      } catch {
        // Ignore
      }
    }
  }

  onVisibleRangeChange(cb: (range: { from: number; to: number } | null) => void): () => void {
    if (!this.chart) return () => {};
    const handler = (range: { from: number; to: number } | null) => {
      if (!this.isSyncingRange) cb(range);
    };
    this.chart.timeScale().subscribeVisibleLogicalRangeChange(handler);
    return () => {
      if (this.chart) {
        this.chart.timeScale().unsubscribeVisibleLogicalRangeChange(handler);
      }
    };
  }

  setVisibleLogicalRange(range: { from: number; to: number }): void {
    if (!this.chart) return;
    this.isSyncingRange = true;
    try {
      this.chart.timeScale().setVisibleLogicalRange(range);
    } finally {
      this.isSyncingRange = false;
    }
  }

  // Multi-pane and stacked Indicators
  addIndicator(config: IndicatorConfig, plotData: Record<string, any[]>): void {
    if (!this.chart) return;

    this.removeIndicator(config.id);

    const createdSeriesList: ISeriesApi<SeriesType>[] = [];

    if (config.type === 'volume') {
      for (const [key, pts] of Object.entries(plotData)) {
        if (!pts || pts.length === 0) continue;
        if (key === 'volume') {
          const hist = this.chart.addSeries(HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceScaleId: 'volume',
            lastValueVisible: false,
            priceLineVisible: false
          }, 0);
          this.chart.priceScale('volume').applyOptions({
            scaleMargins: { top: 0.82, bottom: 0.01 }
          });
          hist.setData(pts.map(p => ({ time: p.time as any, value: p.value, color: p.color || '#26a69a80' })));
          createdSeriesList.push(hist);
        } else {
          const ma = this.chart.addSeries(LineSeries, {
            color: config.styles.maColor || '#FF6D00',
            lineWidth: 1,
            priceScaleId: 'volume',
            lastValueVisible: false,
            priceLineVisible: false
          }, 0);
          ma.setData(pts.map(p => ({ time: p.time as any, value: p.value })));
          createdSeriesList.push(ma);
        }
      }
      this.indicatorSeries.set(config.id, createdSeriesList);
      return;
    }

    if (config.pane === 'main') {
      for (const [key, pts] of Object.entries(plotData)) {
        if (!pts || pts.length === 0) continue;
        const color = config.styles[`${key}Color`] || config.styles.color || '#2962FF';
        const s = this.chart.addSeries(LineSeries, {
          color,
          lineWidth: (config.styles.lineWidth || 2) as any,
          priceScaleId: 'right',
          lastValueVisible: true,
          priceLineVisible: false
        }, 0);
        s.setData(pts.map(p => ({ time: p.time as any, value: p.value, color: p.color })));
        createdSeriesList.push(s);
      }
      this.indicatorSeries.set(config.id, createdSeriesList);
      return;
    }

    // Dedicated stacked Sub-pane
    const pane = this.chart.addPane(false);
    pane.setHeight(125);
    const paneIndex = pane.paneIndex();
    this.indicatorPanes.set(config.id, pane);

    for (const [key, pts] of Object.entries(plotData)) {
      if (!pts || pts.length === 0) continue;
      const isHist = key === 'histogram' || config.type === 'ao';
      const color = config.styles[`${key}Color`] || config.styles.color || '#60a5fa';

      if (isHist) {
        const hs = this.chart.addSeries(HistogramSeries, {
          color,
          priceScaleId: 'right'
        }, paneIndex);
        hs.setData(pts.map(p => ({ time: p.time as any, value: p.value, color: p.color || color })));
        createdSeriesList.push(hs);
      } else {
        const ls = this.chart.addSeries(LineSeries, {
          color,
          lineWidth: 2,
          priceScaleId: 'right'
        }, paneIndex);
        ls.setData(pts.map(p => ({ time: p.time as any, value: p.value })));
        createdSeriesList.push(ls);
      }
    }

    this.indicatorSeries.set(config.id, createdSeriesList);
  }

  removeIndicator(id: string): void {
    const list = this.indicatorSeries.get(id);
    if (list && this.chart) {
      for (const s of list) {
        try {
          this.chart.removeSeries(s);
        } catch {
          // ignore
        }
      }
      this.indicatorSeries.delete(id);
    }

    const pane = this.indicatorPanes.get(id);
    if (pane && this.chart) {
      try {
        const idx = pane.paneIndex();
        if (idx > 0 && idx < this.chart.panes().length && pane.getSeries().length === 0) {
          this.chart.removePane(idx);
        }
      } catch {
        // ignore
      }
      this.indicatorPanes.delete(id);
    }
  }

  updateIndicator(id: string, plotData: Record<string, any[]>): void {
    const list = this.indicatorSeries.get(id);
    if (!list) return;

    let idx = 0;
    for (const [_key, pts] of Object.entries(plotData)) {
      if (idx < list.length && pts && pts.length > 0) {
        list[idx].setData(pts.map(p => ({ time: p.time as any, value: p.value })));
        idx++;
      }
    }
  }

  addCompareOverlay(
    symbol: string,
    bars: Bar[],
    mode: CompareLayerMode,
    color = '#fbbf24',
    chartType: ChartType = 'line'
  ): void {
    if (!this.chart || bars.length === 0) return;
    this.removeCompareSymbol(symbol);

    const precision = getPricePrecision(bars[bars.length - 1].close);
    const minMove = Number(Math.pow(10, -precision).toFixed(precision));
    const priceFormat = { type: 'price' as const, precision, minMove };

    let scaleId = 'right';
    if (mode === 'percentage') {
      this.chart.priceScale('right').applyOptions({ mode: PriceScaleMode.Percentage });
    } else {
      const leftTaken = Array.from(this.compareSeriesMap.values()).some(v => v.scaleId === 'left');
      scaleId = leftTaken ? `overlay_${symbol}` : 'left';
      if (scaleId === 'left') {
        this.chart.priceScale('left').applyOptions({ visible: true });
      }
    }

    const s = this.buildSeriesByType(chartType, {
      priceScaleId: scaleId,
      priceFormat,
      upColor: color,
      downColor: '#fb7185',
      lineColor: color,
      baseValue: bars[0].close,
      title: symbol
    });
    s.setData(this.transformBarsForSeries(bars, chartType, color, '#fb7185'));
    this.compareSeriesMap.set(symbol, { series: s, mode, scaleId });
  }

  removeCompareSymbol(symbol: string): void {
    const entry = this.compareSeriesMap.get(symbol);
    if (entry && this.chart) {
      try {
        this.chart.removeSeries(entry.series);
      } catch {
        // ignore
      }
      this.compareSeriesMap.delete(symbol);
      const hasPct = Array.from(this.compareSeriesMap.values()).some(v => v.mode === 'percentage');
      if (!hasPct && this.currentScaleMode !== 'percentage') {
        this.setScaleMode(this.currentScaleMode, this.isInverted);
      }
      const hasLeft = Array.from(this.compareSeriesMap.values()).some(v => v.scaleId === 'left');
      if (!hasLeft) {
        this.chart.priceScale('left').applyOptions({ visible: false });
      }
    }
  }

  syncAlertLines(alerts: PriceAlert[]): void {
    if (!this.mainSeries) return;
    for (const line of this.alertPriceLines) {
      try {
        this.mainSeries.removePriceLine(line);
      } catch {
        // ignore
      }
    }
    this.alertPriceLines = [];

    for (const alert of alerts) {
      const pl = this.mainSeries.createPriceLine({
        price: alert.targetPrice,
        color: alert.triggered ? '#94a3b8' : '#fbbf24',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: alert.triggered ? 'ALERT HIT' : `ALERT`
      });
      this.alertPriceLines.push(pl);
    }
  }

  // Drawing Tools & Shortcuts
  setDrawingTool(tool: string | null): void {
    if (!this.drawingManager) return;
    this.drawingManager.setTool(tool as DrawingKind | null);
  }

  setMagnetMode(mode: 'off' | 'weak' | 'strong'): void {
    this.magnetMode = mode;
    if (!this.drawingManager) return;
    this.drawingManager.setMagnet(mode);
  }

  setStayInDrawingMode(stay: boolean): void {
    this.stayInDrawingMode = stay;
    if (!this.drawingManager) return;
    this.drawingManager.setStayInDrawingMode(stay);
  }

  setDrawingsHidden(hidden: boolean): void {
    this.drawingsHidden = hidden;
    if (!this.drawingManager) return;
    this.drawingManager.setDrawingsVisible(!hidden);
  }

  setDrawingsLocked(locked: boolean): void {
    this.drawingsLocked = locked;
    if (!this.drawingManager) return;
    this.drawingManager.setInteractive(!locked);
  }

  placeDrawingAtCursor(kind: InstantDrawingKind): { price: number; time: number } | null {
    if (!this.drawingManager || this.rawBars.length === 0) return null;

    const fallbackBar = this.rawBars[Math.max(0, this.rawBars.length - 10)];
    const pt = this.lastCursorPoint || {
      time: fallbackBar.time,
      price: fallbackBar.close
    };

    const id = this.drawingManager.add({
      kind,
      points: [{ time: pt.time as any, price: pt.price }]
    } as any);
    this.drawingManager.select([id]);
    return pt;
  }

  cloneSelectedDrawing(): boolean {
    const serialized = this.copySelectedDrawing();
    if (!serialized) return false;
    return this.pasteDrawing(serialized);
  }

  copySelectedDrawing(): string | null {
    const sel = this.getSelectedDrawing();
    if (!sel) return null;
    this.clipboardDrawingJson = JSON.stringify(sel);
    return this.clipboardDrawingJson;
  }

  pasteDrawing(serialized?: string): boolean {
    if (!this.drawingManager) return false;
    const raw = serialized || this.clipboardDrawingJson;
    if (!raw) return false;

    try {
      const parsed = JSON.parse(raw);
      const { id: _oldId, ...rest } = parsed;
      const barStep =
        this.rawBars.length >= 2
          ? this.rawBars[this.rawBars.length - 1].time - this.rawBars[this.rawBars.length - 2].time
          : 3600;
      const lastClose = this.rawBars.length > 0 ? this.rawBars[this.rawBars.length - 1].close : 1;
      const priceOffset = Math.max(0.0001, Math.abs(lastClose) * 0.008);

      const shiftedPoints = Array.isArray(rest.points)
        ? rest.points.map((p: any) => ({
            time: (typeof p.time === 'number' ? p.time + barStep * 2 : p.time) as any,
            price: typeof p.price === 'number' ? p.price - priceOffset : p.price
          }))
        : rest.points;

      const newId = this.drawingManager.add({
        ...rest,
        points: shiftedPoints
      });
      this.drawingManager.select([newId]);
      return true;
    } catch {
      return false;
    }
  }

  getDrawings(): DrawingItem[] {
    if (!this.drawingManager) return [];
    return this.drawingManager.drawings().map(d => ({
      id: d.id,
      kind: d.kind,
      symbol: this.currentSymbol,
      interval: this.currentInterval,
      data: d,
      locked: d.locked,
      hidden: d.hidden
    }));
  }

  getSelectedDrawing(): any | null {
    if (!this.drawingManager) return null;
    const sel = this.drawingManager.selection();
    if (sel.length === 0) return null;
    return this.drawingManager.get(sel[0]) || null;
  }

  updateDrawingStyle(id: string, style: Record<string, any>): void {
    this.updateDrawingProps(id, { style });
  }

  updateDrawingProps(
    id: string,
    patch: { style?: Record<string, any>; text?: string; locked?: boolean; hidden?: boolean }
  ): void {
    if (!this.drawingManager) return;
    const existing = this.drawingManager.get(id);
    if (!existing) return;

    if (typeof patch.hidden === 'boolean') {
      this.drawingManager.setHidden(id, patch.hidden);
    }

    this.drawingManager.update({
      ...existing,
      ...(patch.text !== undefined ? { text: patch.text } : {}),
      ...(patch.locked !== undefined ? { locked: patch.locked } : {}),
      ...(patch.style
        ? {
            style: {
              ...(existing as any).style,
              ...patch.style
            }
          }
        : {})
    } as any);
  }

  removeDrawingById(id: string): void {
    if (!this.drawingManager) return;
    this.drawingManager.remove(id);
  }

  exportDrawings(): string {
    return this.drawingManager ? this.drawingManager.exportJSON() : '[]';
  }

  importDrawings(json: string): void {
    if (!this.drawingManager) return;
    try {
      this.isApplyingHistory = true;
      this.drawingManager.importJSON(json);
      this.saveDrawingsToStorage(this.drawingManager.exportJSON());
    } catch (e) {
      console.error('Error importing drawings:', e);
    } finally {
      this.isApplyingHistory = false;
    }
  }

  clearDrawings(): void {
    if (this.drawingManager) {
      this.drawingManager.clear();
    }
  }

  undo(): void {
    if (this.undoStack.length === 0 || !this.drawingManager) return;
    const current = this.drawingManager.exportJSON();
    this.redoStack.push(current);
    const prev = this.undoStack.pop();
    if (prev) {
      this.isApplyingHistory = true;
      this.drawingManager.importJSON(prev);
      this.saveDrawingsToStorage(prev);
      this.isApplyingHistory = false;
    }
  }

  redo(): void {
    if (this.redoStack.length === 0 || !this.drawingManager) return;
    const next = this.redoStack.pop();
    if (next) {
      const current = this.drawingManager.exportJSON();
      this.undoStack.push(current);
      this.isApplyingHistory = true;
      this.drawingManager.importJSON(next);
      this.saveDrawingsToStorage(next);
      this.isApplyingHistory = false;
    }
  }

  deleteSelectedDrawing(): void {
    if (!this.drawingManager) return;
    const selected = this.drawingManager.selection();
    for (const id of selected) {
      this.drawingManager.remove(id);
    }
  }

  setReplayIndex(index: number): void {
    if (index >= 0 && index <= this.rawBars.length) {
      const sliced = this.rawBars.slice(0, index);
      if (this.mainSeries) {
        this.mainSeries.setData(this.transformBarsForSeries(sliced));
      }
    }
  }

  async takeScreenshot(): Promise<string> {
    if (!this.chart) return '';
    try {
      const canvas = this.chart.takeScreenshot(true, false);
      return canvas.toDataURL('image/png');
    } catch {
      const fallbackCanvas = this.container?.querySelector('canvas');
      return fallbackCanvas ? fallbackCanvas.toDataURL('image/png') : '';
    }
  }

  onCrosshairMove(cb: (price: number | null, time: number | null, ohlc?: Bar) => void): () => void {
    if (!this.chart) return () => {};

    const handler = (param: any) => {
      if (!param.point || !param.time) {
        cb(null, null);
        return;
      }

      let price: number | null = null;
      let ohlc: Bar | undefined;

      if (this.mainSeries && param.seriesData) {
        const data = param.seriesData.get(this.mainSeries);
        if (data) {
          if ('close' in data) {
            price = data.close;
            ohlc = {
              time: Number(param.time),
              open: data.open,
              high: data.high,
              low: data.low,
              close: data.close
            };
          } else if ('value' in data) {
            price = data.value;
            ohlc = {
              time: Number(param.time),
              open: data.value,
              high: data.value,
              low: data.value,
              close: data.value
            };
          }
        }
      }

      const pointerPrice = this.mainSeries ? this.mainSeries.coordinateToPrice(param.point.y) : null;
      if (pointerPrice !== null && isFinite(pointerPrice)) {
        this.lastCursorPoint = { time: Number(param.time), price: pointerPrice };
      }

      cb(price, Number(param.time), ohlc);
    };

    this.chart.subscribeCrosshairMove(handler);
    return () => {
      if (this.chart) {
        this.chart.unsubscribeCrosshairMove(handler);
      }
    };
  }

  onDrawingChange(cb: (count: number) => void): () => void {
    this.drawingChangeListeners.add(cb);
    return () => {
      this.drawingChangeListeners.delete(cb);
    };
  }

  onSelectionChange(cb: (ids: readonly string[]) => void): () => void {
    this.selectionChangeListeners.add(cb);
    return () => {
      this.selectionChangeListeners.delete(cb);
    };
  }

  resize(width: number, height: number): void {
    const safeWidth = Math.floor(width);
    const safeHeight = Math.floor(height);
    if (this.chart && safeWidth > 0 && safeHeight > 0) {
      this.chart.resize(safeWidth, safeHeight);
    }
  }

  destroy(): void {
    if (this.container && this.boundMouseMove) {
      this.container.removeEventListener('mousemove', this.boundMouseMove);
    }
    this.drawingChangeListeners.clear();
    this.selectionChangeListeners.clear();
    if (this.drawingManager) {
      this.drawingManager.destroy();
      this.drawingManager = null;
    }
    if (this.chart) {
      this.chart.remove();
      this.chart = null;
    }
  }
}
