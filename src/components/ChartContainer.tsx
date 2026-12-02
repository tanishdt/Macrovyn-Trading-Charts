import React, { useEffect, useRef, useState } from 'react';
import { useChartStore } from '@/store/useChartStore';
import { LwcChartEngine } from '@/engine/LwcChartEngine';
import { dataService } from '@/data/DataService';
import { formatPrice } from '@/data/universe';
import { Bar, Timeframe, ChartPaneConfig, ChartType } from '@/types';
import { CHART_TYPE_OPTIONS, getChartTypeShortLabel } from '@/utils/chartTypes';
import {
  AlertCircle,
  RefreshCw,
  Copy,
  Plus,
  RotateCcw,
  Eye,
  EyeOff,
  X,
  Trash2,
  Settings,
  Sliders,
  Bell,
  ChevronDown,
  CandlestickChart
} from 'lucide-react';

const INTERVAL_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '3m': 180,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '2h': 7200,
  '4h': 14400,
  '1D': 86400,
  '1W': 604800,
  '1M': 2592000
};

const DRAWING_SWATCHES = ['#00dc82', '#60a5fa', '#fbbf24', '#f87171', '#ffffff', '#c084fc'];

function formatCountdown(interval: Timeframe, barTimeSec?: number): string {
  if (!barTimeSec) return '';
  const period = INTERVAL_SECONDS[interval];
  if (!period) return '';
  const nowSec = Math.floor(Date.now() / 1000);
  const closeSec = barTimeSec + period;
  const rem = Math.max(0, closeSec - nowSec);
  if (rem === 0) return '';
  const h = Math.floor(rem / 3600);
  const m = Math.floor((rem % 3600) / 60);
  const s = rem % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${String(h % 24).padStart(2, '0')}h`;
  }
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ChartContainer: React.FC<{
  pane: ChartPaneConfig;
  isActive: boolean;
  isMultiPane: boolean;
  registerEngine: (paneId: string, engine: LwcChartEngine) => void;
  unregisterEngine: (paneId: string) => void;
  onCrosshairBroadcast: (sourcePaneId: string, price: number | null, time: number | null) => void;
  onVisibleRangeBroadcast: (sourcePaneId: string, range: { from: number; to: number } | null) => void;
}> = ({
  pane,
  isActive,
  isMultiPane,
  registerEngine,
  unregisterEngine,
  onCrosshairBroadcast,
  onVisibleRangeBroadcast
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const localEngineRef = useRef<LwcChartEngine | null>(null);

  const {
    theme,
    paneData,
    alerts,
    activeDrawingTool,
    magnetMode,
    stayInDrawingMode,
    drawingsHidden,
    drawingsLocked,
    selectedDrawingIds,
    replay,
    setActivePaneId,
    loadChartData,
    loadOlderHistory,
    setWsConnected,
    applyLiveTick,
    toggleIndicatorVisibility,
    removeIndicator,
    updateCompareOverlay,
    removeCompareSymbol,
    setDrawingsCount,
    setSelectedDrawingIds,
    setEditingIndicatorId,
    setEditingDrawingId,
    addAlert
  } = useChartStore();

  const runtime = paneData[pane.id] || {
    bars: [],
    historyVersion: 0,
    prependCounter: 0,
    lastPrependCount: 0,
    hasMoreOlderHistory: true,
    isLoadingOlderHistory: false,
    isLoading: false,
    errorMessage: null,
    wsConnected: false,
    lastTick: null,
    computedIndicatorPlots: {}
  };

  const {
    bars,
    historyVersion,
    prependCounter,
    lastPrependCount,
    isLoading,
    errorMessage,
    computedIndicatorPlots,
    wsConnected
  } = runtime;

  const [hoveredOHLC, setHoveredOHLC] = useState<Bar | null>(null);
  const [countdown, setCountdown] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; price: number } | null>(null);
  const [openOverlayMenuSym, setOpenOverlayMenuSym] = useState<string | null>(null);

  const renderedIndicatorIdsRef = useRef<Set<string>>(new Set());
  const renderedCompareSymsRef = useRef<Set<string>>(new Set());
  const compareBarsCacheRef = useRef<Map<string, Bar[]>>(new Map());

  // Mount chart engine once per pane
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new LwcChartEngine();
    engine.mount(containerRef.current, theme);
    localEngineRef.current = engine;
    registerEngine(pane.id, engine);

    const unsubscribeCrosshair = engine.onCrosshairMove((price, time, ohlc) => {
      setHoveredOHLC(ohlc || null);
      onCrosshairBroadcast(pane.id, price, time);
    });

    const unsubscribeRange = engine.onVisibleRangeChange((range) => {
      onVisibleRangeBroadcast(pane.id, range);
      if (range && range.from < 25) {
        loadOlderHistory(pane.id);
      }
    });

    const unsubscribeDrawing = engine.onDrawingChange((count) => {
      if (useChartStore.getState().activePaneId === pane.id) {
        setDrawingsCount(count);
      }
    });

    const unsubscribeSelection = engine.onSelectionChange((ids) => {
      if (useChartStore.getState().activePaneId === pane.id) {
        setSelectedDrawingIds([...ids]);
      }
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = Math.floor(entry.contentRect.width);
        const height = Math.floor(entry.contentRect.height);
        if (width > 0 && height > 0) {
          engine.resize(width, height);
        }
      }
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      unsubscribeCrosshair();
      unsubscribeRange();
      unsubscribeDrawing();
      unsubscribeSelection();
      resizeObserver.disconnect();
      engine.destroy();
      localEngineRef.current = null;
      unregisterEngine(pane.id);
    };
  }, [pane.id]);

  // Live WebSocket / Feed Subscription per pane
  useEffect(() => {
    const unsubscribe = dataService.subscribeLive(
      pane.symbol,
      pane.interval,
      (tick) => {
        const currentBars = useChartStore.getState().paneData[pane.id]?.bars;
        if (localEngineRef.current && currentBars && currentBars.length > 0) {
          localEngineRef.current.updateBar(tick);
        }
        applyLiveTick(tick, pane.id);
      },
      (connected) => setWsConnected(connected, pane.id)
    );

    return () => unsubscribe();
  }, [pane.id, pane.symbol, pane.interval]);

  // Theme sync
  useEffect(() => {
    if (localEngineRef.current) {
      localEngineRef.current.setTheme(theme);
    }
  }, [theme]);

  // Data sync + restore per-symbol drawings
  useEffect(() => {
    setHoveredOHLC(null);
    if (!localEngineRef.current) return;
    if (bars.length > 0) {
      localEngineRef.current.setData(bars);
      localEngineRef.current.loadDrawingsForSymbol(pane.symbol, pane.interval);
      if (pane.range) {
        localEngineRef.current.zoomToRangePreset(pane.range);
      } else if (bars.length > 400) {
        localEngineRef.current.zoomRecentBars(320);
      } else {
        localEngineRef.current.fitContent();
      }
    } else {
      localEngineRef.current.setData([]);
    }
  }, [pane.symbol, pane.interval, historyVersion]);

  // Smoothly prepend older history loaded while panning left without losing viewport
  useEffect(() => {
    if (prependCounter > 0 && lastPrependCount > 0 && localEngineRef.current && bars.length > 0) {
      localEngineRef.current.prependHistoricalData(bars, lastPrependCount);
    }
  }, [prependCounter]);

  // Bar close countdown ticker
  useEffect(() => {
    const latest = bars.length > 0 ? bars[bars.length - 1] : null;
    const tick = () => {
      setCountdown(formatCountdown(pane.interval, latest?.time));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [pane.interval, bars.length > 0 ? bars[bars.length - 1]?.time : 0]);

  useEffect(() => {
    localEngineRef.current?.setTimeframe(pane.interval);
  }, [pane.interval]);

  useEffect(() => {
    localEngineRef.current?.setChartType(pane.chartType);
  }, [pane.chartType]);

  useEffect(() => {
    localEngineRef.current?.setScaleMode(pane.scaleMode, pane.invertScale);
  }, [pane.scaleMode, pane.invertScale]);

  useEffect(() => {
    if (isActive && localEngineRef.current) {
      localEngineRef.current.setDrawingTool(activeDrawingTool);
    } else if (!isActive && localEngineRef.current) {
      localEngineRef.current.setDrawingTool(null);
    }
  }, [activeDrawingTool, isActive]);

  useEffect(() => {
    localEngineRef.current?.setMagnetMode(magnetMode);
  }, [magnetMode]);

  useEffect(() => {
    localEngineRef.current?.setStayInDrawingMode(stayInDrawingMode);
  }, [stayInDrawingMode]);

  useEffect(() => {
    localEngineRef.current?.setDrawingsHidden(drawingsHidden);
  }, [drawingsHidden]);

  useEffect(() => {
    localEngineRef.current?.setDrawingsLocked(drawingsLocked);
  }, [drawingsLocked]);

  // Indicators sync
  useEffect(() => {
    const engine = localEngineRef.current;
    if (!engine) return;

    const currentIds = new Set(pane.indicators.map(i => i.id));
    for (const prevId of renderedIndicatorIdsRef.current) {
      if (!currentIds.has(prevId)) {
        engine.removeIndicator(prevId);
      }
    }

    for (const ind of pane.indicators) {
      const plot = computedIndicatorPlots[ind.id];
      if (plot && ind.visible) {
        engine.addIndicator(ind, plot);
      } else {
        engine.removeIndicator(ind.id);
      }
    }

    renderedIndicatorIdsRef.current = currentIds;
  }, [computedIndicatorPlots, pane.indicators]);

  // Comparison / Layer overlays sync (uses cached history so style/type toggles are instant)
  useEffect(() => {
    const engine = localEngineRef.current;
    if (!engine) return;

    let cancelled = false;
    const visibleSyms = new Set(
      pane.compareOverlays.filter(o => o.visible !== false).map(o => o.symbol)
    );

    for (const prevSym of renderedCompareSymsRef.current) {
      if (!visibleSyms.has(prevSym)) {
        engine.removeCompareSymbol(prevSym);
      }
    }

    (async () => {
      for (const overlay of pane.compareOverlays) {
        if (overlay.visible === false) {
          engine.removeCompareSymbol(overlay.symbol);
          continue;
        }
        try {
          const cacheKey = `${overlay.symbol}_${pane.interval}`;
          let cmpBars = compareBarsCacheRef.current.get(cacheKey);
          if (!cmpBars || cmpBars.length === 0) {
            cmpBars = await dataService.fetchHistory(overlay.symbol, pane.interval);
            if (cmpBars.length > 0) {
              compareBarsCacheRef.current.set(cacheKey, cmpBars);
            }
          }
          if (!cancelled && cmpBars.length > 0 && localEngineRef.current) {
            localEngineRef.current.addCompareOverlay(
              overlay.symbol,
              cmpBars,
              overlay.mode,
              overlay.color,
              overlay.chartType || 'line'
            );
          }
        } catch {
          // ignore
        }
      }
    })();

    renderedCompareSymsRef.current = visibleSyms;
    return () => {
      cancelled = true;
    };
  }, [pane.compareOverlays, pane.interval]);

  // Sync Price Alert horizontal lines on chart
  useEffect(() => {
    if (!localEngineRef.current) return;
    const symbolAlerts = alerts.filter(a => a.symbol.toUpperCase() === pane.symbol.toUpperCase());
    localEngineRef.current.syncAlertLines(symbolAlerts);
  }, [alerts, pane.symbol, bars.length > 0]);

  // Replay index sync (active pane)
  useEffect(() => {
    if (isActive && localEngineRef.current && replay.active) {
      localEngineRef.current.setReplayIndex(replay.index);
    }
  }, [replay.index, replay.active, isActive]);

  const displayBar = hoveredOHLC || (bars.length > 0 ? bars[bars.length - 1] : null);
  const priceChange = displayBar ? displayBar.close - displayBar.open : 0;
  const priceChangePct = displayBar && displayBar.open !== 0 ? (priceChange / displayBar.open) * 100 : 0;
  const isUp = priceChange >= 0;
  const sourceLabel = dataService.getDataSourceLabel(pane.symbol);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setActivePaneId(pane.id);
    const cursorPrice = localEngineRef.current?.getCursorPrice();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      price: cursorPrice ?? (displayBar ? displayBar.close : 0)
    });
  };

  const selectedDrawing =
    isActive && selectedDrawingIds.length > 0 ? localEngineRef.current?.getSelectedDrawing() : null;
  const hasLeftAxisOverlay = pane.compareOverlays.some(
    o => o.mode === 'overlay' && o.visible !== false
  );

  return (
    <div
      onMouseDown={() => {
        if (!isActive) setActivePaneId(pane.id);
      }}
      onContextMenu={handleContextMenu}
      onClick={() => {
        setContextMenu(null);
        setOpenOverlayMenuSym(null);
      }}
      className={`relative w-full h-full bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden min-w-0 min-h-0 ${
        isMultiPane
          ? isActive
            ? 'border-2 border-[var(--accent-green)]'
            : 'border border-[var(--border-color)]'
          : ''
      }`}
    >
      {/* Top Left OHLCV & Indicators Legend */}
      <div
        className={`absolute top-2 z-10 flex flex-col gap-1 pointer-events-none select-none transition-all ${
          hasLeftAxisOverlay ? 'left-[76px] max-w-[calc(100%-156px)]' : 'left-3 max-w-[calc(100%-84px)]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px]">
          <span className="font-bold text-[var(--text-primary)] text-xs tracking-tight">
            {pane.symbol} · {pane.interval}
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {sourceLabel}
          </span>
          {wsConnected && (
            <span className="flex items-center space-x-1 text-[10px] text-[var(--accent-green)] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)] animate-pulse" />
              <span>LIVE</span>
            </span>
          )}
          {displayBar && (
            <div className="flex flex-wrap items-center gap-x-2 text-[var(--text-secondary)]">
              <span>O <span className={isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'}>{formatPrice(displayBar.open)}</span></span>
              <span>H <span className={isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'}>{formatPrice(displayBar.high)}</span></span>
              <span>L <span className={isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'}>{formatPrice(displayBar.low)}</span></span>
              <span>C <span className={isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'}>{formatPrice(displayBar.close)}</span></span>
              <span className={`font-semibold ${isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'}`}>
                {isUp ? '+' : ''}{formatPrice(priceChange)} ({isUp ? '+' : ''}{priceChangePct.toFixed(2)}%)
              </span>
              {displayBar.volume !== undefined && displayBar.volume > 0 && (
                <span>Vol {Math.round(displayBar.volume).toLocaleString()}</span>
              )}
              {countdown && (
                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                  Close {countdown}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Active Indicators Legend Pills */}
        {pane.indicators.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {pane.indicators.map((ind) => (
              <div
                key={ind.id}
                className="flex items-center space-x-1 px-2 py-0.5 rounded bg-[var(--bg-secondary)]/90 border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]"
              >
                <span className={ind.visible ? 'text-[var(--text-primary)]' : 'line-through opacity-50'}>
                  {ind.name}
                </span>
                {isActive && (
                  <>
                    <button
                      onClick={() => setEditingIndicatorId(ind.id)}
                      className="hover:text-[var(--accent-blue)] text-[var(--text-muted)]"
                      title="Indicator Settings"
                    >
                      <Settings className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => toggleIndicatorVisibility(ind.id)}
                      className="hover:text-[var(--text-primary)] text-[var(--text-muted)]"
                      title={ind.visible ? 'Hide Indicator' : 'Show Indicator'}
                    >
                      {ind.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                    <button
                      onClick={() => removeIndicator(ind.id)}
                      className="hover:text-[var(--accent-red)] text-[var(--text-muted)]"
                      title="Remove Indicator"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Active Comparison / Overlay Layers */}
        {pane.compareOverlays.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {pane.compareOverlays.map((ov) => {
              const currentType = ov.chartType || 'line';
              const isVisible = ov.visible !== false;
              const isMenuOpen = openOverlayMenuSym === ov.symbol;
              return (
                <div
                  key={ov.symbol}
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex items-center space-x-1.5 px-2 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[10px] font-mono text-[var(--text-primary)]"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ov.color }} />
                  <span className={isVisible ? '' : 'line-through opacity-50'}>
                    {ov.symbol} ({ov.mode === 'overlay' ? 'Left Axis' : 'Compare %'})
                  </span>

                  {isActive && (
                    <>
                      <button
                        type="button"
                        onClick={() => setOpenOverlayMenuSym(isMenuOpen ? null : ov.symbol)}
                        data-testid={`overlay-style-btn-${ov.symbol}`}
                        className="flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-[var(--bg-primary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] text-[var(--accent-green)] transition-colors"
                        title="Change Comparison Chart Type, Axis & Color"
                      >
                        <CandlestickChart className="w-3 h-3" />
                        <span>{getChartTypeShortLabel(currentType)}</span>
                        <ChevronDown className="w-2.5 h-2.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => updateCompareOverlay(ov.symbol, { visible: !isVisible })}
                        className="hover:text-[var(--text-primary)] text-[var(--text-muted)]"
                        title={isVisible ? 'Hide Layer' : 'Show Layer'}
                      >
                        {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          localEngineRef.current?.removeCompareSymbol(ov.symbol);
                          removeCompareSymbol(ov.symbol);
                          setOpenOverlayMenuSym(null);
                        }}
                        className="hover:text-[var(--accent-red)] text-[var(--text-muted)]"
                        title="Remove Layer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  )}

                  {/* Per-Overlay Style & Chart Type Menu */}
                  {isMenuOpen && (
                    <div
                      data-testid={`overlay-style-menu-${ov.symbol}`}
                      className="absolute left-0 top-full mt-1 w-56 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl p-2 z-50 space-y-2"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold px-1">
                        {ov.symbol} Chart Type
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {CHART_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updateCompareOverlay(ov.symbol, { chartType: opt.id });
                              setOpenOverlayMenuSym(null);
                            }}
                            className={`px-2 py-1 rounded text-left text-[10px] transition-colors ${
                              currentType === opt.id
                                ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                                : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <div className="border-t border-[var(--border-subtle)] pt-1.5 flex items-center justify-between px-1">
                        <span className="text-[10px] text-[var(--text-muted)]">Scale Axis</span>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => updateCompareOverlay(ov.symbol, { mode: 'percentage' })}
                            className={`px-1.5 py-0.5 rounded text-[10px] ${
                              ov.mode === 'percentage'
                                ? 'bg-[var(--accent-gold)] text-[#080b11] font-bold'
                                : 'bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                            }`}
                          >
                            %
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCompareOverlay(ov.symbol, { mode: 'overlay' })}
                            className={`px-1.5 py-0.5 rounded text-[10px] ${
                              ov.mode === 'overlay'
                                ? 'bg-[var(--accent-blue)] text-white font-bold'
                                : 'bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                            }`}
                          >
                            Left Axis
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-[var(--border-subtle)] pt-1.5 flex items-center justify-between px-1">
                        <span className="text-[10px] text-[var(--text-muted)]">Color</span>
                        <div className="flex items-center space-x-1">
                          {['#fbbf24', '#60a5fa', '#c084fc', '#fb7185', '#34d399', '#f97316'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateCompareOverlay(ov.symbol, { color: col })}
                              className={`w-3.5 h-3.5 rounded-full border ${
                                ov.color === col ? 'border-white scale-110' : 'border-transparent'
                              }`}
                              style={{ backgroundColor: col }}
                              title={`Color ${col}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Style Bar for Selected Drawing */}
      {selectedDrawing && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 right-16 z-20 flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl text-xs"
        >
          <span className="text-[11px] font-mono text-[var(--text-secondary)] capitalize pr-1 border-r border-[var(--border-subtle)]">
            {selectedDrawing.kind.replace(/-/g, ' ')}
          </span>
          <div className="flex items-center space-x-1">
            {DRAWING_SWATCHES.map((col) => (
              <button
                key={col}
                onClick={() => localEngineRef.current?.updateDrawingStyle(selectedDrawing.id, { color: col })}
                className="w-4 h-4 rounded-full border border-[var(--border-color)] hover:scale-110 transition-transform"
                style={{ backgroundColor: col }}
                title={`Color ${col}`}
              />
            ))}
          </div>
          <div className="flex items-center space-x-0.5 border-l border-[var(--border-subtle)] pl-1.5 font-mono text-[10px]">
            {[1, 2, 3].map((w) => (
              <button
                key={w}
                onClick={() => localEngineRef.current?.updateDrawingStyle(selectedDrawing.id, { width: w })}
                className="px-1.5 py-0.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)]"
                title={`Width ${w}px`}
              >
                {w}px
              </button>
            ))}
          </div>
          <button
            onClick={() => setEditingDrawingId(selectedDrawing.id)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent-green)] hover:bg-[var(--bg-tertiary)] border-l border-[var(--border-subtle)] pl-1.5"
            title="Drawing Properties..."
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => localEngineRef.current?.cloneSelectedDrawing()}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent-blue)] hover:bg-[var(--bg-tertiary)]"
            title="Clone Drawing (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => localEngineRef.current?.deleteSelectedDrawing()}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent-red)] hover:bg-[var(--bg-tertiary)]"
            title="Delete Drawing (Del)"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-[var(--overlay-bg)] backdrop-blur-[2px] z-20 flex flex-col items-center justify-center space-y-2">
          <RefreshCw className="w-6 h-6 text-[var(--accent-green)] animate-spin" />
          <span className="font-mono text-xs text-[var(--text-secondary)]">Fetching live exchange data...</span>
        </div>
      )}

      {/* Error / "Live Data Unavailable" Banner */}
      {errorMessage && !isLoading && (
        <div className="absolute inset-0 bg-[var(--overlay-bg)] z-20 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[var(--accent-red)]/10 flex items-center justify-center text-[var(--accent-red)]">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-wide">
            Live Data Unavailable
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md font-mono">
            {errorMessage}
          </p>
          <button
            onClick={() => loadChartData(pane.id)}
            className="px-4 py-2 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-md text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          className="fixed bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl py-1 z-50 text-xs w-60 font-sans"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(formatPrice(contextMenu.price));
              }
              setContextMenu(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)]"
          >
            <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <span>Copy Price ({formatPrice(contextMenu.price)})</span>
          </button>
          <button
            onClick={() => {
              localEngineRef.current?.placeDrawingAtCursor('horizontal-line');
              setContextMenu(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)]"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent-green)]" />
            <span>Add Horizontal Line (Alt+H)</span>
          </button>
          <button
            onClick={() => {
              addAlert(pane.symbol, Number(contextMenu.price.toPrecision(6)), 'crossing');
              setContextMenu(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)]"
          >
            <Bell className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>Add Alert @ {formatPrice(contextMenu.price)} (Alt+A)</span>
          </button>
          <button
            onClick={() => {
              localEngineRef.current?.fitContent();
              setContextMenu(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-t border-[var(--border-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
            <span>Reset Chart Scale (Alt+R)</span>
          </button>
        </div>
      )}

      {/* Main Chart Canvas Mount Point */}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
