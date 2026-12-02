import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Layers,
  PenTool,
  Settings,
  Sliders,
  Bell,
  Copy
} from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { LwcChartEngine } from '@/engine/LwcChartEngine';
import { formatPrice } from '@/data/universe';
import { ChartType } from '@/types';
import { CHART_TYPE_OPTIONS } from '@/utils/chartTypes';

export const WatchlistPanel: React.FC<{
  getActiveEngine?: () => LwcChartEngine | null;
}> = ({ getActiveEngine }) => {
  const {
    activeRightPanel,
    setActiveRightPanel,
    watchlists,
    activeWatchlistId,
    setActiveWatchlistId,
    addSymbolToWatchlist,
    watchlistQuotes,
    refreshWatchlistQuotes,
    symbol: currentSymbol,
    setSymbol,
    indicators,
    compareOverlays,
    drawingsCount,
    alerts,
    bars,
    addAlert,
    removeAlert,
    clearTriggeredAlerts,
    toggleIndicatorVisibility,
    removeIndicator,
    updateCompareOverlay,
    removeCompareSymbol,
    setEditingIndicatorId,
    setEditingDrawingId
  } = useChartStore();

  const [newSymbolInput, setNewSymbolInput] = useState('');
  const [alertPriceInput, setAlertPriceInput] = useState('');
  const [alertCond, setAlertCond] = useState<'crossing' | 'cross_up' | 'cross_down'>('crossing');

  useEffect(() => {
    if (activeRightPanel !== 'watchlist') return;
    refreshWatchlistQuotes();
    const timer = window.setInterval(refreshWatchlistQuotes, 10000);
    return () => window.clearInterval(timer);
  }, [activeRightPanel, activeWatchlistId]);

  useEffect(() => {
    if (activeRightPanel === 'alerts' && bars.length > 0 && !alertPriceInput) {
      setAlertPriceInput(String(bars[bars.length - 1].close));
    }
  }, [activeRightPanel, currentSymbol]);

  if (!activeRightPanel) return null;

  const currentWatchlist = watchlists.find(w => w.id === activeWatchlistId) || watchlists[0];
  const engine = getActiveEngine ? getActiveEngine() : null;
  const drawingsList = engine ? engine.getDrawings() : [];
  const lastBar = bars.length > 0 ? bars[bars.length - 1] : null;

  const handleAddSymbol = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbolInput.trim()) return;
    addSymbolToWatchlist(newSymbolInput.trim().toUpperCase());
    setNewSymbolInput('');
    refreshWatchlistQuotes();
  };

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(alertPriceInput);
    if (!isFinite(price)) return;
    addAlert(currentSymbol, price, alertCond);
    setAlertPriceInput('');
  };

  return (
    <aside className="w-72 border-l border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col h-full z-30 text-xs select-none shrink-0 md:relative max-md:fixed max-md:right-0 max-md:top-12 max-md:bottom-7 max-md:h-auto max-md:shadow-2xl">
      {/* Header Tabs */}
      <div className="h-10 border-b border-[var(--border-color)] flex items-center justify-between px-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveRightPanel('watchlist')}
            className={`px-2 py-1 rounded font-medium transition-colors ${
              activeRightPanel === 'watchlist'
                ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Watchlist
          </button>
          <button
            onClick={() => setActiveRightPanel('alerts')}
            className={`px-2 py-1 rounded font-medium transition-colors ${
              activeRightPanel === 'alerts'
                ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Alerts ({alerts.filter(a => !a.triggered).length})
          </button>
          <button
            onClick={() => setActiveRightPanel('objectTree')}
            className={`px-2 py-1 rounded font-medium transition-colors ${
              activeRightPanel === 'objectTree'
                ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tree ({compareOverlays.length + indicators.length + drawingsCount})
          </button>
        </div>

        <button
          onClick={() => setActiveRightPanel(null)}
          className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
          title="Collapse Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto p-2">
        {activeRightPanel === 'watchlist' && (
          <div className="flex flex-col space-y-2">
            {/* Watchlist Selector */}
            <div className="flex items-center space-x-1 bg-[var(--bg-secondary)] p-1 rounded-md border border-[var(--border-subtle)]">
              {watchlists.map((wl) => (
                <button
                  key={wl.id}
                  onClick={() => setActiveWatchlistId(wl.id)}
                  className={`flex-1 py-1 px-1.5 rounded text-[10px] font-medium truncate transition-colors ${
                    activeWatchlistId === wl.id
                      ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title={wl.title}
                >
                  {wl.id === 'crypto-spot' ? 'Crypto' : wl.id === 'macro-official' ? 'Macro' : 'Proxy'}
                </button>
              ))}
            </div>

            {/* Quick Add Pair */}
            <form onSubmit={handleAddSymbol} className="flex items-center space-x-1">
              <input
                type="text"
                value={newSymbolInput}
                onChange={(e) => setNewSymbolInput(e.target.value)}
                placeholder="Add symbol (e.g. PEPEUSDT)..."
                className="flex-1 px-2 py-1.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] text-[11px] font-mono focus:outline-none focus:border-[var(--accent-green)]"
              />
              <button
                type="submit"
                className="p-1.5 rounded bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] text-[var(--accent-green)]"
                title="Add to Watchlist"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="px-1.5 pt-1 font-bold text-[10px] text-[var(--text-muted)] tracking-wider uppercase flex justify-between">
              <span>{currentWatchlist.title}</span>
              <span>{currentWatchlist.items.length}</span>
            </div>

            {/* Watchlist Rows */}
            <div className="flex flex-col space-y-0.5">
              {currentWatchlist.items.map((item) => {
                const isSelected = item.symbol === currentSymbol;
                const quote = watchlistQuotes[item.symbol.toUpperCase()];
                const isUp = quote ? quote.changePercent >= 0 : true;

                return (
                  <div
                    key={item.symbol}
                    onClick={() => setSymbol(item.symbol)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-md cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--bg-tertiary)] border border-[var(--border-color)]'
                        : 'hover:bg-[var(--bg-secondary)] border border-transparent'
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                        {item.symbol}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] truncate">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex flex-col items-end shrink-0 font-mono">
                      {quote ? (
                        <>
                          <span className="font-semibold text-[var(--text-primary)] text-[11px]">
                            ${formatPrice(quote.price)}
                          </span>
                          <span
                            className={`text-[10px] font-medium ${
                              isUp ? 'text-[var(--accent-green)]' : 'text-[var(--accent-red)]'
                            }`}
                          >
                            {isUp ? '+' : ''}{quote.changePercent.toFixed(2)}%
                          </span>
                        </>
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)]">Open</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeRightPanel === 'alerts' && (
          <div className="flex flex-col space-y-3">
            <form
              onSubmit={handleCreateAlert}
              className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2"
            >
              <div className="flex items-center justify-between font-bold text-[10px] uppercase tracking-wider text-[var(--accent-gold)]">
                <span>New Alert · {currentSymbol}</span>
                <Bell className="w-3.5 h-3.5" />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  step="any"
                  value={alertPriceInput}
                  onChange={(e) => setAlertPriceInput(e.target.value)}
                  placeholder="Target price..."
                  className="px-2 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-mono text-[11px]"
                  required
                />
                <select
                  value={alertCond}
                  onChange={(e) => setAlertCond(e.target.value as any)}
                  className="px-2 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] text-[11px]"
                >
                  <option value="crossing">Crossing</option>
                  <option value="cross_up">Cross Above</option>
                  <option value="cross_down">Cross Below</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-1.5 rounded bg-[var(--accent-gold)] text-[#080b11] font-bold text-[11px] hover:brightness-110"
              >
                Create Alert (Alt+A)
              </button>
            </form>

            <div className="flex items-center justify-between px-1">
              <span className="font-bold text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Alerts Log ({alerts.length})
              </span>
              {alerts.some(a => a.triggered) && (
                <button
                  onClick={clearTriggeredAlerts}
                  className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
                >
                  Clear Triggered
                </button>
              )}
            </div>

            {alerts.length === 0 ? (
              <div className="p-4 text-center text-[var(--text-muted)] text-[11px]">
                No alerts yet. Hover the chart and press Alt+A or right-click to set a level.
              </div>
            ) : (
              <div className="space-y-1.5">
                {alerts.map((a) => (
                  <div
                    key={a.id}
                    className={`flex items-center justify-between px-2.5 py-2 rounded border ${
                      a.triggered
                        ? 'bg-[var(--bg-secondary)]/50 border-[var(--border-subtle)] opacity-60'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center space-x-1.5 font-mono font-semibold text-[11px]">
                        <span>{a.symbol}</span>
                        <span className={a.triggered ? 'text-[var(--accent-green)]' : 'text-[var(--accent-gold)]'}>
                          {formatPrice(a.targetPrice)}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {a.condition.replace('_', ' ')} · {a.triggered ? 'Triggered' : 'Active'}
                      </div>
                    </div>
                    <button
                      onClick={() => removeAlert(a.id)}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-red)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeRightPanel === 'objectTree' && (
          <div className="flex flex-col space-y-4">
            {/* Data Window OHLCV Summary */}
            {lastBar && (
              <div className="p-2.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-1 font-mono text-[10px]">
                <div className="font-bold text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1">
                  Data Window ({currentSymbol})
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Open</span>
                  <span>{formatPrice(lastBar.open)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">High</span>
                  <span className="text-[var(--accent-green)]">{formatPrice(lastBar.high)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Low</span>
                  <span className="text-[var(--accent-red)]">{formatPrice(lastBar.low)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Close</span>
                  <span className="font-bold">{formatPrice(lastBar.close)}</span>
                </div>
                {lastBar.volume !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Volume</span>
                    <span>{Math.round(lastBar.volume).toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}

            {/* Comparison / Overlay Layers List */}
            {compareOverlays.length > 0 && (
              <div className="space-y-1.5">
                <div className="px-2 py-1 font-bold text-[10px] text-[var(--text-muted)] tracking-wider uppercase">
                  Comparison Layers ({compareOverlays.length})
                </div>

                {compareOverlays.map((ov) => {
                  const isVisible = ov.visible !== false;
                  return (
                    <div
                      key={ov.symbol}
                      className="flex flex-col space-y-1.5 px-2.5 py-2 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 min-w-0">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ov.color }} />
                          <span className={`font-mono font-bold text-[var(--text-primary)] truncate ${isVisible ? '' : 'line-through opacity-50'}`}>
                            {ov.symbol}
                          </span>
                        </div>
                        <div className="flex items-center space-x-0.5 shrink-0">
                          <button
                            onClick={() => updateCompareOverlay(ov.symbol, { visible: !isVisible })}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            title={isVisible ? 'Hide Layer' : 'Show Layer'}
                          >
                            {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => {
                              engine?.removeCompareSymbol(ov.symbol);
                              removeCompareSymbol(ov.symbol);
                            }}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-red)]"
                            title="Remove Layer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between space-x-1.5">
                        <select
                          value={ov.chartType || 'line'}
                          onChange={(e) => updateCompareOverlay(ov.symbol, { chartType: e.target.value as ChartType })}
                          aria-label={`${ov.symbol} Chart Type`}
                          className="flex-1 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded px-1.5 py-1 text-[10px] font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-green)]"
                        >
                          {CHART_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            updateCompareOverlay(ov.symbol, {
                              mode: ov.mode === 'overlay' ? 'percentage' : 'overlay'
                            })
                          }
                          className="px-2 py-1 rounded bg-[var(--bg-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-blue)] text-[10px] font-mono text-[var(--text-secondary)]"
                          title="Toggle Scale (% vs Left Axis)"
                        >
                          {ov.mode === 'overlay' ? 'Left Axis' : 'Compare %'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Indicators List */}
            <div className="space-y-1.5">
              <div className="px-2 py-1 font-bold text-[10px] text-[var(--text-muted)] tracking-wider uppercase">
                Indicators ({indicators.length})
              </div>

              {indicators.length === 0 ? (
                <div className="p-3 text-center text-[var(--text-muted)] text-[11px]">
                  No indicators active.
                </div>
              ) : (
                indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center space-x-2 min-w-0">
                      <Layers className="w-3.5 h-3.5 text-[var(--accent-blue)] shrink-0" />
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {ind.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-0.5 shrink-0">
                      <button
                        onClick={() => setEditingIndicatorId(ind.id)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
                        title="Settings"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleIndicatorVisibility(ind.id)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        title={ind.visible ? 'Hide' : 'Show'}
                      >
                        {ind.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => removeIndicator(ind.id)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-red)]"
                        title="Delete Indicator"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drawings List */}
            <div className="space-y-1.5">
              <div className="px-2 py-1 font-bold text-[10px] text-[var(--text-muted)] tracking-wider uppercase">
                Drawings ({drawingsList.length})
              </div>

              {drawingsList.length === 0 ? (
                <div className="p-3 text-center text-[var(--text-muted)] text-[11px]">
                  No drawings on this chart.
                </div>
              ) : (
                drawingsList.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center space-x-2 min-w-0">
                      <PenTool className="w-3.5 h-3.5 text-[var(--accent-green)] shrink-0" />
                      <span className="font-medium text-[var(--text-primary)] capitalize truncate">
                        {d.kind.replace(/-/g, ' ')}
                      </span>
                    </div>

                    <div className="flex items-center space-x-0.5 shrink-0">
                      <button
                        onClick={() => setEditingDrawingId(d.id)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-green)]"
                        title="Properties"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (engine) {
                            const raw = JSON.stringify(d.data);
                            engine.pasteDrawing(raw);
                          }
                        }}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
                        title="Clone Drawing"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => engine?.removeDrawingById(d.id)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-red)]"
                        title="Delete Drawing"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
