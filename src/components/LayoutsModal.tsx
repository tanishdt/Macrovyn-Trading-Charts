import React, { useState } from 'react';
import { Bookmark, Trash2, Download, Upload, X, Layers } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';

export const LayoutsModal: React.FC = () => {
  const {
    isLayoutsModalOpen,
    setLayoutsModalOpen,
    savedLayouts,
    saveNamedLayout,
    loadNamedLayout,
    deleteNamedLayout,
    indicatorTemplates,
    saveIndicatorTemplate,
    applyIndicatorTemplate,
    deleteIndicatorTemplate,
    saveLayoutToJSON,
    loadLayoutFromJSON,
    symbol
  } = useChartStore();

  const [layoutName, setLayoutName] = useState('');
  const [tplName, setTplName] = useState('');

  if (!isLayoutsModalOpen) return null;

  const handleExport = () => {
    const json = saveLayoutToJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `macrovyn-layout-${symbol}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        loadLayoutFromJSON(ev.target?.result as string);
        setLayoutsModalOpen(false);
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setLayoutsModalOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh] text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <Bookmark className="w-4 h-4 text-[var(--accent-green)]" />
            <span className="font-bold text-sm">Layouts & Indicator Templates (IndexedDB)</span>
          </div>
          <button
            onClick={() => setLayoutsModalOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Save Named Layout */}
          <div className="space-y-2.5">
            <div className="font-bold text-[11px] uppercase tracking-wider text-[var(--accent-green)]">
              Workspace Layouts
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveNamedLayout(layoutName);
                setLayoutName('');
              }}
              className="flex items-center space-x-2"
            >
              <input
                type="text"
                value={layoutName}
                onChange={(e) => setLayoutName(e.target.value)}
                placeholder="Name current multi-chart layout (e.g. Crypto Scalping)..."
                className="flex-1 px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[var(--accent-green)] text-[#080b11] font-bold"
              >
                Save Layout
              </button>
            </form>

            {savedLayouts.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)]">No saved workspace layouts yet.</p>
            ) : (
              <div className="space-y-1.5">
                {savedLayouts.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--border-subtle)]"
                  >
                    <div>
                      <div className="font-semibold">{l.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)] font-mono">
                        Grid {l.grid} · {l.panes.map(p => p.symbol).join(', ')}
                      </div>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => {
                          loadNamedLayout(l.id);
                          setLayoutsModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent-green)] hover:text-[#080b11] font-semibold"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => deleteNamedLayout(l.id)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-red)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Indicator Templates */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <div className="font-bold text-[11px] uppercase tracking-wider text-[var(--accent-blue)]">
              Indicator Templates
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveIndicatorTemplate(tplName);
                setTplName('');
              }}
              className="flex items-center space-x-2"
            >
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Save current active indicators stack..."
                className="flex-1 px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[var(--accent-blue)] text-white font-bold"
              >
                Save Template
              </button>
            </form>

            {indicatorTemplates.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)]">No saved indicator templates yet.</p>
            ) : (
              <div className="space-y-1.5">
                {indicatorTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center space-x-2">
                      <Layers className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                      <span>{tpl.name}</span>
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">
                        ({tpl.indicators.length} indicators)
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => {
                          applyIndicatorTemplate(tpl.id);
                          setLayoutsModalOpen(false);
                        }}
                        className="px-2.5 py-1 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent-blue)] hover:text-white font-semibold"
                      >
                        Apply
                      </button>
                      <button
                        onClick={() => deleteIndicatorTemplate(tpl.id)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-red)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Portable JSON Backup */}
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <span className="text-[11px] text-[var(--text-muted)]">Portable Workspace Backup</span>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleExport}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-tertiary)]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                onClick={handleImport}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-tertiary)]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
