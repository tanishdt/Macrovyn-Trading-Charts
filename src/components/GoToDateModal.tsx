import React, { useState } from 'react';
import { Calendar, X } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';

export const GoToDateModal: React.FC<{ onJumpToDate: (timestampSec: number) => void }> = ({
  onJumpToDate
}) => {
  const { isGoToDateOpen, setGoToDateOpen, pushToast } = useChartStore();
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeStr, setTimeStr] = useState('00:00');

  if (!isGoToDateOpen) return null;

  const jumpTo = (sec: number, label?: string) => {
    onJumpToDate(sec);
    setGoToDateOpen(false);
    pushToast(`Jumped chart view to ${label || new Date(sec * 1000).toISOString().slice(0, 10)}`, 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const iso = `${dateStr}T${timeStr || '00:00'}:00Z`;
    const ms = Date.parse(iso);
    if (!isNaN(ms)) {
      jumpTo(Math.floor(ms / 1000), `${dateStr} ${timeStr} UTC`);
    }
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const yearStart = Math.floor(Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setGoToDateOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-[var(--accent-green)]" />
            <span className="font-bold text-sm">Go to Date & Time (Alt+G)</span>
          </div>
          <button
            onClick={() => setGoToDateOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--text-muted)] mb-1">
                Date (UTC)
              </label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-green)]"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--text-muted)] mb-1">
                Time (UTC)
              </label>
              <input
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-green)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Quick Presets</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '7 Days Ago', sec: nowSec - 7 * 86400 },
                { label: '30 Days Ago', sec: nowSec - 30 * 86400 },
                { label: '3 Months Ago', sec: nowSec - 90 * 86400 },
                { label: '6 Months Ago', sec: nowSec - 180 * 86400 },
                { label: 'YTD Start', sec: yearStart },
                { label: '1 Year Ago', sec: nowSec - 365 * 86400 }
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => jumpTo(p.sec, p.label)}
                  className="px-2.5 py-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-mono text-[11px]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setGoToDateOpen(false)}
              className="px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded bg-[var(--accent-green)] text-[#080b11] font-bold hover:brightness-110"
            >
              Go to Date
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
