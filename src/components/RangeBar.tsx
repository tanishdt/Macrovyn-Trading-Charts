import React from 'react';
import { Calendar } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { RangePreset } from '@/types';

const RANGES: RangePreset[] = ['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'];

export const RangeBar: React.FC<{
  onFitContent: () => void;
  onZoomRange: (range: RangePreset) => void;
}> = ({ onFitContent, onZoomRange }) => {
  const {
    range,
    scaleMode,
    invertScale,
    setRange,
    setScaleMode,
    toggleInvertScale,
    setGoToDateOpen,
    setAboutOpen
  } = useChartStore();

  const handleRangeClick = async (r: RangePreset) => {
    await setRange(r);
    onZoomRange(r);
  };

  return (
    <div className="h-7 border-t border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] px-3 flex items-center justify-between text-[11px] font-mono z-10 select-none shrink-0">
      {/* Left: Range Presets + Go to Date */}
      <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar">
        {RANGES.map((r) => (
          <button
            key={r}
            onClick={() => handleRangeClick(r)}
            className={`px-1.5 py-0.5 rounded transition-colors ${
              range === r
                ? 'bg-[var(--accent-green)] text-[#080b11] font-bold'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {r}
          </button>
        ))}

        <button
          onClick={() => setGoToDateOpen(true)}
          className="flex items-center space-x-1 px-1.5 py-0.5 rounded border-l border-[var(--border-subtle)] ml-1 pl-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors"
          title="Go to Date & Time (Alt+G)"
        >
          <Calendar className="w-3 h-3" />
          <span className="hidden sm:inline text-[10px]">Go to</span>
        </button>
      </div>

      {/* Middle: Data Disclaimer & Open Source Link */}
      <div className="hidden lg:flex items-center space-x-2 text-[10px] text-[var(--text-muted)] tracking-tight">
        <span>Data sourced from public exchange APIs. For research only, not investment advice.</span>
        <button
          onClick={() => setAboutOpen(true)}
          className="underline text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          Licenses
        </button>
      </div>

      {/* Right: Scale Toggles & Timezone */}
      <div className="flex items-center space-x-1.5 text-[10px] shrink-0">
        <button
          onClick={() => setScaleMode(scaleMode === 'percentage' ? 'normal' : 'percentage')}
          className={`px-1.5 py-0.5 rounded border transition-colors ${
            scaleMode === 'percentage'
              ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)] font-bold'
              : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title="Percentage Scale (Alt+Shift+P)"
        >
          %
        </button>

        <button
          onClick={() => setScaleMode(scaleMode === 'indexedTo100' ? 'normal' : 'indexedTo100')}
          className={`px-1.5 py-0.5 rounded border transition-colors ${
            scaleMode === 'indexedTo100'
              ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)] font-bold'
              : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title="Indexed to 100 Scale"
        >
          100
        </button>

        <button
          onClick={() => setScaleMode(scaleMode === 'logarithmic' ? 'normal' : 'logarithmic')}
          className={`px-1.5 py-0.5 rounded border transition-colors ${
            scaleMode === 'logarithmic'
              ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)] font-bold'
              : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title="Logarithmic Scale (Alt+L)"
        >
          log
        </button>

        <button
          onClick={toggleInvertScale}
          className={`px-1.5 py-0.5 rounded border transition-colors ${
            invertScale
              ? 'bg-[var(--accent-gold)] text-[#080b11] border-[var(--accent-gold)] font-bold'
              : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title="Invert Scale (Alt+I)"
        >
          inv
        </button>

        <button
          onClick={onFitContent}
          className="px-1.5 py-0.5 rounded border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          title="Reset Scale & Auto Fit (Alt+R)"
        >
          auto
        </button>

        <span className="text-[var(--text-muted)] border-l border-[var(--border-color)] pl-1.5">
          UTC
        </span>
      </div>
    </div>
  );
};
