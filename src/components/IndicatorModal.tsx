import React, { useState } from 'react';
import { Search, X, SlidersHorizontal, Check, Plus } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { ALL_INDICATORS } from '@/indicators/registry';

type IndicatorGroup = 'all' | 'trend' | 'momentum' | 'volume' | 'volatility' | 'other';

export const IndicatorModal: React.FC = () => {
  const { isIndicatorModalOpen, setIndicatorModalOpen, addIndicator, indicators } = useChartStore();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<IndicatorGroup>('all');

  if (!isIndicatorModalOpen) return null;

  const filtered = ALL_INDICATORS.filter((ind) => {
    const matchesGroup = group === 'all' || ind.group === group;
    const matchesQuery =
      ind.name.toLowerCase().includes(query.toLowerCase()) ||
      ind.shortName.toLowerCase().includes(query.toLowerCase()) ||
      ind.id.toLowerCase().includes(query.toLowerCase());
    return matchesGroup && matchesQuery;
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center pt-16 px-4"
      onClick={() => setIndicatorModalOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <SlidersHorizontal className="w-5 h-5 text-[var(--accent-blue)]" />
            <span className="font-bold text-sm text-[var(--text-primary)]">
              Technical Indicators ({ALL_INDICATORS.length} Built-In)
            </span>
          </div>
          <button
            onClick={() => setIndicatorModalOpen(false)}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex items-center px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] mr-2.5 flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 70+ indicators (RSI, MACD, SuperTrend, Ichimoku, Pivot, VWAP, ADX, KST)..."
            className="w-full bg-transparent text-[var(--text-primary)] placeholder-[var(--text-muted)] text-xs focus:outline-none font-mono"
            autoFocus
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-1 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] overflow-x-auto no-scrollbar text-[11px] font-medium">
          {[
            { id: 'all', label: `All (${ALL_INDICATORS.length})` },
            { id: 'trend', label: 'Trend' },
            { id: 'momentum', label: 'Momentum' },
            { id: 'volume', label: 'Volume' },
            { id: 'volatility', label: 'Volatility' },
            { id: 'other', label: 'Pivots & Quant' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setGroup(tab.id as IndicatorGroup)}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                group === tab.id
                  ? 'bg-[var(--accent-blue)] text-white font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Indicator List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.map((ind) => {
            const isAdded = indicators.some((i) => i.type === ind.id);
            return (
              <div
                key={ind.id}
                onClick={() => addIndicator(ind.id)}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[var(--bg-tertiary)] cursor-pointer transition-colors group"
              >
                <div className="flex flex-col">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-xs text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] transition-colors">
                      {ind.name}
                    </span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-primary)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                      {ind.shortName}
                    </span>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] capitalize mt-0.5">
                    {ind.group} · {ind.pane === 'main' ? 'Price Overlay' : 'Stacked Sub-Pane'}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  {isAdded && (
                    <span className="text-[10px] text-[var(--accent-green)] font-semibold flex items-center space-x-0.5">
                      <Check className="w-3 h-3" />
                      <span>Added</span>
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addIndicator(ind.id);
                    }}
                    className="p-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--accent-blue)] hover:text-white border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors"
                    title="Add to chart"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-8 text-center text-[var(--text-muted)] text-xs font-mono">
              No matching indicators found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
