import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  PlusCircle,
  PlayCircle,
  Camera,
  Bookmark,
  HelpCircle,
  Keyboard,
  Sun,
  Moon,
  CandlestickChart,
  LineChart,
  BarChart2,
  ChevronDown,
  Layers,
  List,
  Bell,
  LayoutGrid,
  Undo2,
  Redo2
} from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { Timeframe, ChartType, LayoutGridMode } from '@/types';

const PRIMARY_TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1D', '1W'];
const EXTRA_TIMEFRAMES: Timeframe[] = ['3m', '30m', '2h', '1M'];

const CHART_TYPES: { id: ChartType; label: string; icon: any }[] = [
  { id: 'candlestick', label: 'Candles', icon: CandlestickChart },
  { id: 'hollow', label: 'Hollow Candles', icon: CandlestickChart },
  { id: 'volume-candles', label: 'Volume Candles', icon: CandlestickChart },
  { id: 'bar', label: 'OHLC Bars', icon: BarChart2 },
  { id: 'line', label: 'Line', icon: LineChart },
  { id: 'line-markers', label: 'Line with Markers', icon: LineChart },
  { id: 'step', label: 'Step Line', icon: LineChart },
  { id: 'area', label: 'Area', icon: LineChart },
  { id: 'baseline', label: 'Baseline', icon: LineChart },
  { id: 'heikin-ashi', label: 'Heikin Ashi', icon: CandlestickChart }
];

const LAYOUT_OPTIONS: { id: LayoutGridMode; label: string }[] = [
  { id: '1', label: '1 Chart (Single)' },
  { id: '2v', label: '2 Charts (Vertical)' },
  { id: '2h', label: '2 Charts (Stacked)' },
  { id: '3h', label: '3 Charts (Split)' },
  { id: '4', label: '4 Charts (2x2 Grid)' },
  { id: '6', label: '6 Charts (3x2 Grid)' }
];

export const TopBar: React.FC<{
  onScreenshot: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}> = ({ onScreenshot, onUndo, onRedo }) => {
  const {
    symbol,
    interval,
    chartType,
    theme,
    wsConnected,
    indicators,
    alerts,
    gridLayout,
    syncCrosshair,
    syncSymbol,
    syncInterval,
    syncTime,
    activeRightPanel,
    setInterval,
    setChartType,
    setGridLayout,
    toggleSyncOption,
    toggleTheme,
    openSymbolSearch,
    setIndicatorModalOpen,
    setActiveRightPanel,
    setLayoutsModalOpen,
    setShortcutsOpen,
    setAboutOpen,
    startReplay,
    replay
  } = useChartStore();

  const [isChartTypeMenuOpen, setChartTypeMenuOpen] = useState(false);
  const [isMoreTfOpen, setMoreTfOpen] = useState(false);
  const [isLayoutMenuOpen, setLayoutMenuOpen] = useState(false);

  const chartMenuRef = useRef<HTMLDivElement>(null);
  const tfMenuRef = useRef<HTMLDivElement>(null);
  const layoutMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (chartMenuRef.current && !chartMenuRef.current.contains(e.target as Node)) {
        setChartTypeMenuOpen(false);
      }
      if (tfMenuRef.current && !tfMenuRef.current.contains(e.target as Node)) {
        setMoreTfOpen(false);
      }
      if (layoutMenuRef.current && !layoutMenuRef.current.contains(e.target as Node)) {
        setLayoutMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeAlertsCount = alerts.filter(a => !a.triggered).length;

  return (
    <header className="h-12 border-b border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-2 flex items-center justify-between gap-1 z-20 text-xs shrink-0">
      {/* Left: Brand, Search, Intervals, Chart Types, Indicators, Compare */}
      <div className="flex-1 min-w-0 flex items-center space-x-1 overflow-x-auto no-scrollbar py-1">
        <a
          href="https://macrovyn.tanish.digital"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1.5 mr-0.5 no-underline text-[var(--text-primary)] group shrink-0"
          title="Back to Macrovyn Global Economic Tracker"
        >
          <div className="w-7 h-7 rounded-lg bg-[#10141d] border border-[#2d3748] flex items-center justify-center group-hover:border-[var(--accent-green)] transition-colors">
            <span className="text-[#00dc82] font-bold text-sm tracking-tighter">M</span>
          </div>
          <span className="font-bold tracking-tight text-sm hidden 2xl:inline text-[var(--text-primary)]">
            Macrovyn <span className="text-[var(--accent-green)] font-semibold text-xs ml-0.5">Charts</span>
          </span>
        </a>

        {/* Symbol Search Button */}
        <button
          onClick={() => openSymbolSearch('switch')}
          className="flex items-center space-x-1.5 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-md px-2 py-1.5 transition-colors font-medium text-[var(--text-primary)] shrink-0"
          title="Search Symbol, Spread, or Layer (Start typing anywhere or Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-[var(--accent-green)]" />
          <span className="font-mono font-semibold">{symbol}</span>
          {wsConnected && (
            <span className="w-2 h-2 rounded-full bg-[var(--accent-green)]" title="Live Exchange WebSocket Connected" />
          )}
        </button>

        {/* Intervals */}
        <div className="flex items-center space-x-0.5 border-l border-[var(--border-color)] pl-1 shrink-0">
          {PRIMARY_TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setInterval(tf)}
              className={`px-1.5 py-1 rounded transition-colors font-mono text-[11px] ${
                interval === tf
                  ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tf}
            </button>
          ))}
          <div ref={tfMenuRef} className="relative">
            <button
              onClick={() => setMoreTfOpen(!isMoreTfOpen)}
              className={`flex items-center px-1.5 py-1 rounded transition-colors font-mono text-[11px] ${
                EXTRA_TIMEFRAMES.includes(interval)
                  ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
              }`}
              title="More Timeframes"
            >
              <span>{EXTRA_TIMEFRAMES.includes(interval) ? interval : ''}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {isMoreTfOpen && (
              <div className="fixed top-12 w-20 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl py-1 z-50">
                {EXTRA_TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => {
                      setInterval(tf);
                      setMoreTfOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left font-mono text-xs hover:bg-[var(--bg-tertiary)] ${
                      interval === tf ? 'text-[var(--accent-green)] font-bold' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chart Type Dropdown */}
        <div ref={chartMenuRef} className="relative border-l border-[var(--border-color)] pl-1 shrink-0">
          <button
            onClick={() => setChartTypeMenuOpen(!isChartTypeMenuOpen)}
            className="flex items-center space-x-1 px-2 py-1.5 rounded bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-color)] transition-colors"
            title="Change Chart Style (10 Types)"
          >
            <CandlestickChart className="w-3.5 h-3.5 text-[var(--accent-green)]" />
            <span className="capitalize hidden 2xl:inline font-medium">{chartType}</span>
            <ChevronDown className="w-3 h-3 text-[var(--text-secondary)]" />
          </button>

          {isChartTypeMenuOpen && (
            <div className="fixed top-12 ml-1 w-48 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl py-1 z-50">
              {CHART_TYPES.map((t) => {
                const IconComponent = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setChartType(t.id);
                      setChartTypeMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-2.5 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] transition-colors ${
                      chartType === t.id ? 'text-[var(--accent-green)] font-semibold' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Indicators Button */}
        <button
          onClick={() => setIndicatorModalOpen(true)}
          className="flex items-center space-x-1.5 px-2 py-1.5 rounded bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-color)] transition-colors shrink-0"
          title="Technical Indicators (/)"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
          <span className="font-medium hidden lg:inline">Indicators</span>
          {indicators.length > 0 && (
            <span className="bg-[var(--bg-tertiary)] text-[var(--accent-blue)] text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {indicators.length}
            </span>
          )}
        </button>

        {/* Compare Button */}
        <button
          onClick={() => openSymbolSearch('compare')}
          className="flex items-center space-x-1 px-2 py-1.5 rounded bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-color)] transition-colors shrink-0"
          title="Compare or Overlay Symbol Layer"
        >
          <PlusCircle className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
          <span className="font-medium hidden lg:inline">Compare</span>
        </button>
      </div>

      {/* Right: Undo/Redo, Layout Grid, Replay, Saved Layouts, Screenshot, Theme Toggle, Shortcuts, Panels */}
      <div className="flex items-center space-x-1 shrink-0 ml-1">
        {/* Undo / Redo (Wide screens; always available in left Drawing Toolbar) */}
        <div className="hidden 2xl:flex items-center space-x-0.5">
          <button
            onClick={onUndo}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            title="Undo Drawing (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            title="Redo Drawing (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-Chart Grid Switcher */}
        <div ref={layoutMenuRef} className="relative">
          <button
            onClick={() => setLayoutMenuOpen(!isLayoutMenuOpen)}
            className={`flex items-center space-x-1 px-2 py-1.5 rounded border transition-colors ${
              gridLayout !== '1'
                ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)] font-bold'
                : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
            title="Multi-Chart Split Layout & Sync"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {gridLayout !== '1' && <span className="text-[10px] font-mono">{gridLayout}</span>}
          </button>

          {isLayoutMenuOpen && (
            <div className="fixed right-24 top-12 w-56 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl py-2 z-50">
              <div className="px-3 pb-1 text-[10px] font-mono uppercase text-[var(--text-muted)]">
                Chart Grid Layout
              </div>
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    setGridLayout(opt.id);
                    setLayoutMenuOpen(false);
                  }}
                  className={`w-full px-3 py-1.5 text-left hover:bg-[var(--bg-tertiary)] ${
                    gridLayout === opt.id ? 'text-[var(--accent-green)] font-bold' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <div className="border-t border-[var(--border-subtle)] mt-1.5 pt-2 px-3 space-y-1.5 text-[11px]">
                <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                  Multi-Chart Sync
                </div>
                {[
                  { key: 'syncCrosshair' as const, label: 'Sync Crosshair', val: syncCrosshair },
                  { key: 'syncSymbol' as const, label: 'Sync Symbol', val: syncSymbol },
                  { key: 'syncInterval' as const, label: 'Sync Timeframe', val: syncInterval },
                  { key: 'syncTime' as const, label: 'Sync Time Range', val: syncTime }
                ].map((s) => (
                  <label key={s.key} className="flex items-center justify-between cursor-pointer text-[var(--text-secondary)]">
                    <span>{s.label}</span>
                    <input
                      type="checkbox"
                      checked={s.val}
                      onChange={() => toggleSyncOption(s.key)}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Replay */}
        <button
          onClick={startReplay}
          className={`flex items-center space-x-1 px-2 py-1.5 rounded border transition-colors ${
            replay.active
              ? 'bg-[var(--accent-gold)] text-[#080b11] border-[var(--accent-gold)] font-bold'
              : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-primary)]'
          }`}
          title="Historical Bar Replay Mode"
        >
          <PlayCircle className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline font-medium">Replay</span>
        </button>

        {/* Saved Layouts & Templates (IndexedDB + JSON) */}
        <button
          onClick={() => setLayoutsModalOpen(true)}
          className="hidden sm:flex p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title="Saved Layouts, Indicator Templates & JSON Backup"
        >
          <Bookmark className="w-4 h-4" />
        </button>

        {/* Screenshot */}
        <button
          onClick={onScreenshot}
          className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title="Download Chart PNG (Alt+S)"
        >
          <Camera className="w-4 h-4" />
        </button>

        {/* Single-Click Dark / Light Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center space-x-1 px-2 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
          )}
          <span className="hidden 2xl:inline text-[11px] font-medium">
            {theme === 'dark' ? 'Light' : 'Dark'}
          </span>
        </button>

        {/* Keyboard Shortcuts Cheat Sheet */}
        <button
          onClick={() => setShortcutsOpen(true)}
          className="hidden md:flex p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title="Keyboard Shortcuts (?)"
        >
          <Keyboard className="w-4 h-4" />
        </button>

        {/* About & Licenses Dialog */}
        <button
          onClick={() => setAboutOpen(true)}
          className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title="About & Open-Source Licenses"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Right Side Panel Toggles */}
        <div className="flex items-center space-x-1 border-l border-[var(--border-color)] pl-1">
          <button
            onClick={() => setActiveRightPanel(activeRightPanel === 'watchlist' ? null : 'watchlist')}
            className={`p-1.5 rounded transition-colors ${
              activeRightPanel === 'watchlist'
                ? 'bg-[var(--accent-green)] text-[#080b11]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
            }`}
            title="Watchlist"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveRightPanel(activeRightPanel === 'alerts' ? null : 'alerts')}
            className={`p-1.5 rounded transition-colors relative ${
              activeRightPanel === 'alerts'
                ? 'bg-[var(--accent-gold)] text-[#080b11]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
            }`}
            title="Price Alerts (Alt+A)"
          >
            <Bell className="w-4 h-4" />
            {activeAlertsCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)]" />
            )}
          </button>
          <button
            onClick={() => setActiveRightPanel(activeRightPanel === 'objectTree' ? null : 'objectTree')}
            className={`p-1.5 rounded transition-colors ${
              activeRightPanel === 'objectTree'
                ? 'bg-[var(--accent-green)] text-[#080b11]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
            }`}
            title="Object Tree (Indicators & Drawings)"
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
