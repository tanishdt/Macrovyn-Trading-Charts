import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Hash, Layers, TrendingUp, Star, ArrowRight } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { findSymbols } from '@/data/universe';
import { dataService } from '@/data/DataService';
import { SymbolInfo, ChartType } from '@/types';
import { CHART_TYPE_OPTIONS } from '@/utils/chartTypes';
import { isExpression, extractSymbolsFromExpression } from '@/utils/expressionParser';

type CategoryFilter = 'all' | 'crypto' | 'macro' | 'expression' | 'forex' | 'equity-in' | 'equity-us' | 'index' | 'commodity';

export const SymbolSearchModal: React.FC = () => {
  const {
    isSymbolSearchOpen,
    symbolSearchMode,
    symbolSearchInitialQuery,
    setSymbolSearchOpen,
    setSymbol,
    addCompareLayer,
    addSymbolToWatchlist,
    pushToast
  } = useChartStore();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [layerChartType, setLayerChartType] = useState<ChartType>('line');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [asyncResults, setAsyncResults] = useState<SymbolInfo[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSymbolSearchOpen) {
      const seed = symbolSearchInitialQuery || '';
      setQuery(seed);
      setSelectedIndex(0);
      setAsyncResults(null);
      requestAnimationFrame(() => {
        if (inputRef.current && document.activeElement !== inputRef.current) {
          inputRef.current.focus();
          const len = inputRef.current.value.length;
          inputRef.current.setSelectionRange(len, len);
        }
      });
    }
  }, [isSymbolSearchOpen, symbolSearchInitialQuery]);

  // Debounced live remote lookup (Binance 1400+ pairs + equity/index fallback)
  useEffect(() => {
    if (!isSymbolSearchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setAsyncResults(null);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await dataService.searchSymbols(trimmed, true);
        if (!cancelled) {
          setAsyncResults(res);
          setIsSearching(false);
        }
      } catch {
        if (!cancelled) setIsSearching(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isSymbolSearchOpen]);

  if (!isSymbolSearchOpen) return null;

  let results = asyncResults ?? findSymbols(query);
  if (filter !== 'all') {
    results = results.filter(s => s.category === filter);
  }

  const trimmedUpper = query.trim().toUpperCase();
  const isCustomQuery =
    trimmedUpper.length > 0 && !results.some(r => r.symbol.toUpperCase() === trimmedUpper);

  const handleSwitchChart = (sym: string) => {
    if (symbolSearchMode === 'compare') {
      addCompareLayer(sym, 'percentage', layerChartType);
    } else {
      setSymbol(sym);
      pushToast(`Switched chart to ${sym}`, 'info');
    }
    setSymbolSearchOpen(false);
  };

  const handleAddLayer = (sym: string, mode: 'percentage' | 'overlay') => {
    addCompareLayer(sym, mode, layerChartType);
    setSymbolSearchOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length + (isCustomQuery ? 0 : -1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      let targetSym = '';
      if (isCustomQuery && selectedIndex === 0) {
        targetSym = trimmedUpper;
      } else {
        const item = results[isCustomQuery ? selectedIndex - 1 : selectedIndex];
        targetSym = item ? item.symbol : trimmedUpper;
      }
      if (!targetSym) return;

      if (e.shiftKey) {
        handleAddLayer(targetSym, 'percentage');
      } else if (e.altKey) {
        handleAddLayer(targetSym, 'overlay');
      } else {
        handleSwitchChart(targetSym);
      }
    } else if (e.key === 'Escape') {
      setSymbolSearchOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center pt-12 px-4"
      onClick={() => setSymbolSearchOpen(false)}
    >
      <div
        className="w-full max-w-3xl bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Header Hint Bar & Layer Style Selector */}
        <div className="px-4 pt-3 pb-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            {symbolSearchMode === 'compare'
              ? 'Add Symbol Layer (% or Left Axis)'
              : 'Quick Symbol Launcher (Switch Chart, Layer Compare %, or Pin)'}
          </span>
          <div className="flex items-center space-x-3">
            <label className="flex items-center space-x-1.5 normal-case tracking-normal text-[11px] text-[var(--text-secondary)]">
              <span>Layer style:</span>
              <select
                value={layerChartType}
                onChange={(e) => setLayerChartType(e.target.value as ChartType)}
                data-testid="search-layer-chart-type"
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded px-1.5 py-0.5 text-[11px] font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-green)]"
              >
                {CHART_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden md:inline">
              Enter: Switch | Shift+Enter: +Compare % | Alt+Enter: +Left Axis
            </span>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-2.5 border-b border-[var(--border-color)]">
          <Search className="w-5 h-5 text-[var(--accent-green)] mr-3 shrink-0" />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Start typing any ticker (BTCUSDT, NVDA, RELIANCE.NS), FRED series, or spread (ETHUSDT / BTCUSDT)..."
            className="w-full bg-transparent text-[var(--text-primary)] placeholder-[var(--text-muted)] text-sm focus:outline-none font-mono"
          />
          {isSearching && (
            <span className="text-[10px] font-mono text-[var(--accent-green)] mr-2 animate-pulse">
              Searching...
            </span>
          )}
          <button
            onClick={() => setSymbolSearchOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center space-x-1 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] overflow-x-auto no-scrollbar text-[11px] font-medium">
          {[
            { id: 'all', label: 'All' },
            { id: 'crypto', label: 'Crypto (Binance Live)' },
            { id: 'macro', label: 'Central Banks (FRED)' },
            { id: 'expression', label: 'Spreads' },
            { id: 'forex', label: 'FX' },
            { id: 'equity-in', label: 'India (Proxy)' },
            { id: 'equity-us', label: 'US (Proxy)' },
            { id: 'index', label: 'Indices (Proxy)' },
            { id: 'commodity', label: 'Commodities (Proxy)' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setFilter(tab.id as CategoryFilter);
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Symbol Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isCustomQuery && (
            <div
              onClick={() => handleSwitchChart(trimmedUpper)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                selectedIndex === 0
                  ? 'bg-[var(--bg-tertiary)] border border-[var(--accent-green)]'
                  : 'hover:bg-[var(--bg-tertiary)] border border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <Hash className="w-4 h-4 text-[var(--accent-green)] shrink-0" />
                <div className="truncate flex items-center space-x-2">
                  <span className="font-mono font-bold text-sm text-[var(--text-primary)]">{trimmedUpper}</span>
                  {isExpression(trimmedUpper) ? (
                    <>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--accent-green)]/15 text-[var(--accent-green)] border border-[var(--accent-green)]/30">
                        FORMULA
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Compute Live Spread ({extractSymbolsFromExpression(trimmedUpper).join(', ')})
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Load Custom Ticker or Math Spread
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-1.5 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => handleSwitchChart(trimmedUpper)}
                  className="px-2 py-1 rounded bg-[var(--accent-green)] text-[#080b11] text-[10px] font-bold hover:brightness-110"
                >
                  Open Chart
                </button>
                <button
                  onClick={() => handleAddLayer(trimmedUpper, 'percentage')}
                  className="px-2 py-1 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[var(--accent-gold)] text-[var(--text-primary)] text-[10px] font-medium"
                >
                  + Compare %
                </button>
                <button
                  onClick={() => handleAddLayer(trimmedUpper, 'overlay')}
                  className="px-2 py-1 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[var(--accent-blue)] text-[var(--text-primary)] text-[10px] font-medium"
                >
                  + Left Axis
                </button>
              </div>
            </div>
          )}

          {results.map((item, idx) => {
            const actualIdx = isCustomQuery ? idx + 1 : idx;
            const isSelected = selectedIndex === actualIdx;

            return (
              <div
                key={item.symbol}
                onClick={() => handleSwitchChart(item.symbol)}
                onMouseEnter={() => setSelectedIndex(actualIdx)}
                className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors group ${
                  isSelected
                    ? 'bg-[var(--bg-tertiary)] border border-[var(--border-color)]'
                    : 'hover:bg-[var(--bg-tertiary)] border border-transparent'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-8 h-8 rounded bg-[var(--bg-primary)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--accent-green)] shrink-0">
                    {item.symbol.slice(0, 2)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-sm text-[var(--text-primary)]">
                        {item.symbol}
                      </span>
                      {item.exchange && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-primary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {item.exchange}
                        </span>
                      )}
                      {item.currency && (
                        <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">
                          {item.currency}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[var(--text-secondary)] truncate">
                      {item.name} {item.description ? `· ${item.description}` : ''}
                    </span>
                  </div>
                </div>

                {/* Inline Direct Actions: Switch, Compare %, Overlay Left Axis, Pin */}
                <div
                  className="flex items-center space-x-1 shrink-0 ml-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => handleSwitchChart(item.symbol)}
                    className="flex items-center space-x-1 px-2 py-1 rounded bg-[var(--accent-green)]/15 hover:bg-[var(--accent-green)] text-[var(--accent-green)] hover:text-[#080b11] font-semibold text-[10px] transition-colors"
                    title="Switch active chart to this ticker"
                  >
                    <span>Switch</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleAddLayer(item.symbol, 'percentage')}
                    className="flex items-center space-x-1 px-2 py-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--accent-gold)] hover:text-[#080b11] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-[10px] font-medium transition-colors"
                    title="Layer as % Comparison on current chart (Shift+Enter)"
                  >
                    <TrendingUp className="w-3 h-3" />
                    <span>+ Compare %</span>
                  </button>
                  <button
                    onClick={() => handleAddLayer(item.symbol, 'overlay')}
                    className="hidden sm:flex items-center space-x-1 px-2 py-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--accent-blue)] hover:text-white border border-[var(--border-subtle)] text-[var(--text-secondary)] text-[10px] font-medium transition-colors"
                    title="Layer on independent Left Price Axis (Alt+Enter)"
                  >
                    <Layers className="w-3 h-3" />
                    <span>+ Left Axis</span>
                  </button>
                  <button
                    onClick={() => addSymbolToWatchlist(item.symbol, item.name)}
                    className="p-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors"
                    title="Pin to Watchlist"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {results.length === 0 && !isCustomQuery && (
            <div className="p-8 text-center text-[var(--text-muted)] text-xs font-mono">
              No matching instruments found. Type any Binance spot pair (e.g. WIFUSDT, ONDOUSDT) or math spread and press Enter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
