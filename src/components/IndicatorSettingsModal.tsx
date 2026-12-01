import React, { useState, useEffect } from 'react';
import { Settings, X } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { INDICATOR_REGISTRY } from '@/indicators/registry';

export const IndicatorSettingsModal: React.FC = () => {
  const {
    editingIndicatorId,
    setEditingIndicatorId,
    indicators,
    updateIndicatorParams
  } = useChartStore();

  const indicator = indicators.find(i => i.id === editingIndicatorId);
  const [params, setParams] = useState<Record<string, any>>({});
  const [styles, setStyles] = useState<Record<string, any>>({});

  useEffect(() => {
    if (indicator) {
      setParams({ ...indicator.params });
      setStyles({ ...indicator.styles });
    }
  }, [indicator?.id]);

  if (!editingIndicatorId || !indicator) return null;
  const def = INDICATOR_REGISTRY[indicator.type];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateIndicatorParams(indicator.id, params, styles);
    setEditingIndicatorId(null);
  };

  const handleReset = () => {
    if (!def) return;
    setParams({ ...def.defaultParams });
    setStyles({ ...def.defaultStyles });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setEditingIndicatorId(null)}
    >
      <div
        className="w-full max-w-md bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <Settings className="w-4 h-4 text-[var(--accent-blue)]" />
            <span className="font-bold text-sm">{indicator.name} Settings</span>
          </div>
          <button
            onClick={() => setEditingIndicatorId(null)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
          {Object.keys(params).length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Inputs & Periods
              </span>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(params).map(([key, val]) => (
                  <div key={key}>
                    <label className="block text-[11px] capitalize text-[var(--text-secondary)] mb-1">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </label>
                    <input
                      type="number"
                      step={typeof val === 'number' && !Number.isInteger(val) ? '0.01' : '1'}
                      value={val}
                      onChange={(e) => setParams(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 1 }))}
                      className="w-full px-2.5 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-green)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {Object.keys(styles).length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Style & Colors
              </span>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(styles).map(([key, val]) => {
                  const isColor = typeof val === 'string' && val.startsWith('#');
                  if (!isColor && key !== 'lineWidth') return null;
                  return (
                    <div key={key} className="flex items-center justify-between bg-[var(--bg-primary)] px-2.5 py-1.5 rounded border border-[var(--border-subtle)]">
                      <span className="capitalize text-[11px] text-[var(--text-secondary)]">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </span>
                      {isColor ? (
                        <input
                          type="color"
                          value={val.slice(0, 7)}
                          onChange={(e) => setStyles(prev => ({ ...prev, [key]: e.target.value }))}
                          className="w-7 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                        />
                      ) : (
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={val}
                          onChange={(e) => setStyles(prev => ({ ...prev, [key]: parseInt(e.target.value, 10) || 1 }))}
                          className="w-12 px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)] font-mono text-right"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Defaults
            </button>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setEditingIndicatorId(null)}
                className="px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[var(--accent-green)] text-[#080b11] font-bold hover:brightness-110"
              >
                Apply
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
