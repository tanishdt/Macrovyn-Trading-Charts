import React, { useEffect, useRef, useState } from 'react';
import { Clock, X, Search } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { parseIntervalInput, getMatchingTimeframes } from '@/utils/intervalParser';
import { Timeframe } from '@/types';

export const ChangeIntervalModal: React.FC = () => {
  const {
    isIntervalModalOpen,
    intervalInitialQuery,
    interval,
    setIntervalModalOpen,
    setInterval,
    openSymbolSearch,
    pushToast
  } = useChartStore();

  const [query, setQuery] = useState('');
  const [selectedChipIdx, setSelectedChipIdx] = useState(-1);
  const [invalidFlash, setInvalidFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isIntervalModalOpen) {
      setQuery(intervalInitialQuery || '');
      setSelectedChipIdx(-1);
      setInvalidFlash(false);
      requestAnimationFrame(() => {
        if (inputRef.current && document.activeElement !== inputRef.current) {
          inputRef.current.focus();
          const len = inputRef.current.value.length;
          inputRef.current.setSelectionRange(len, len);
        }
      });
    }
  }, [isIntervalModalOpen, intervalInitialQuery]);

  if (!isIntervalModalOpen) return null;

  const parsed = parseIntervalInput(query);
  const suggestions = getMatchingTimeframes(query);

  const commitTimeframe = (tf: Timeframe, label?: string) => {
    setInterval(tf);
    setIntervalModalOpen(false);
    pushToast(`Interval changed to ${label ? `${label} (${tf})` : tf}`, 'success');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (selectedChipIdx >= 0 && suggestions[selectedChipIdx]) {
      const picked = suggestions[selectedChipIdx];
      commitTimeframe(picked.timeframe, picked.label);
      return;
    }
    if (parsed.isSupported && parsed.timeframe) {
      commitTimeframe(parsed.timeframe, parsed.label);
      return;
    }
    setInvalidFlash(true);
    setTimeout(() => setInvalidFlash(false), 600);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIntervalModalOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedChipIdx((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedChipIdx((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => setIntervalModalOpen(false)}
      data-testid="change-interval-backdrop"
    >
      <div
        role="dialog"
        aria-label="Change interval"
        data-testid="change-interval-modal"
        className="w-[360px] max-w-[94vw] bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-green)]" />
            <span className="font-semibold text-xs text-[var(--text-primary)]">Change interval</span>
          </div>
          <button
            type="button"
            onClick={() => setIntervalModalOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Close Change interval"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Centered TradingView-style Numeric Input + Live Resolution Label */}
        <form onSubmit={handleSubmit} className="px-5 pt-4 pb-3 flex flex-col items-center">
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedChipIdx(-1);
            }}
            placeholder="e.g. 5, 15, 1h, 4h, 1d"
            data-testid="change-interval-input"
            className={`w-full text-center text-2xl font-mono font-bold tracking-wide px-3 py-2.5 rounded-lg bg-[var(--bg-primary)] border transition-colors focus:outline-none ${
              invalidFlash
                ? 'border-[var(--accent-red)] text-[var(--accent-red)]'
                : parsed.isSupported
                  ? 'border-[var(--accent-green)] text-[var(--text-primary)]'
                  : 'border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
          />

          <div
            data-testid="change-interval-preview"
            className={`mt-2.5 text-sm font-medium text-center ${
              parsed.isSupported
                ? 'text-[var(--accent-green)]'
                : query.trim()
                  ? 'text-[var(--accent-gold)]'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {selectedChipIdx >= 0 && suggestions[selectedChipIdx]
              ? `${suggestions[selectedChipIdx].label} (${suggestions[selectedChipIdx].timeframe})`
              : parsed.label}
          </div>

          {parsed.hint && (
            <div className="mt-1 text-[10px] text-[var(--text-muted)] text-center font-mono">
              {parsed.hint}
            </div>
          )}

          {/* Matching Supported Timeframe Chips */}
          <div className="mt-3.5 w-full flex flex-wrap items-center justify-center gap-1.5">
            {suggestions.map((item, idx) => {
              const isHighlighted = idx === selectedChipIdx;
              const isExactMatch = selectedChipIdx === -1 && item.timeframe === parsed.timeframe;
              const isCurrent = item.timeframe === interval;
              return (
                <button
                  key={item.timeframe}
                  type="button"
                  onClick={() => commitTimeframe(item.timeframe, item.label)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors border ${
                    isHighlighted || isExactMatch
                      ? 'bg-[var(--accent-green)] text-[#080b11] border-[var(--accent-green)] font-bold'
                      : isCurrent
                        ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--accent-blue)] font-semibold'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-color)]'
                  }`}
                  title={item.label}
                >
                  {item.timeframe}
                </button>
              );
            })}
          </div>
        </form>

        {/* Footer Hints + Switch to Symbol Search Option */}
        <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] flex items-center justify-between text-[10px] text-[var(--text-muted)]">
          <span className="font-mono">Enter: Switch | Esc: Cancel</span>
          <button
            type="button"
            onClick={() => {
              const q = query;
              setIntervalModalOpen(false);
              openSymbolSearch('switch', q);
            }}
            className="flex items-center space-x-1 text-[var(--text-secondary)] hover:text-[var(--accent-green)] transition-colors"
            title="Search ticker symbols starting with this number"
          >
            <Search className="w-3 h-3" />
            <span>Search symbol</span>
          </button>
        </div>
      </div>
    </div>
  );
};
