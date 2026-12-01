import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';

const SHORTCUT_GROUPS = [
  {
    title: 'Instant Drawings at Cursor',
    items: [
      { keys: 'Alt + H', desc: 'Place Horizontal Line at cursor' },
      { keys: 'Alt + J', desc: 'Place Horizontal Ray at cursor' },
      { keys: 'Alt + V', desc: 'Place Vertical Line at cursor' },
      { keys: 'Alt + C', desc: 'Place Cross Line at cursor' },
      { keys: 'Alt + T', desc: 'Arm Trend Line tool' },
      { keys: 'Alt + F', desc: 'Arm Fib Retracement tool' },
      { keys: 'Alt + P', desc: 'Arm Parallel Channel tool' }
    ]
  },
  {
    title: 'Search, Navigation & Scales',
    items: [
      { keys: 'Type A-Z / Ctrl+K', desc: 'Open Symbol Search & Layer Popup' },
      { keys: 'Type 0-9', desc: 'Change Timeframe Interval (e.g. 5, 15, 1h, 1d)' },
      { keys: '/', desc: 'Open Technical Indicators (70+)' },
      { keys: 'Alt + G', desc: 'Go to Date & Time' },
      { keys: 'Alt + R', desc: 'Reset Chart Scale & Auto Fit' },
      { keys: 'Alt + L', desc: 'Toggle Logarithmic Scale' },
      { keys: 'Alt + % (Shift+P)', desc: 'Toggle Percentage Scale' },
      { keys: 'Alt + I', desc: 'Invert Price Scale' },
      { keys: 'Alt + M', desc: 'Cycle Magnet Mode (Off / Weak / Strong)' }
    ]
  },
  {
    title: 'Editing, Alerts & Workspace',
    items: [
      { keys: 'Alt + A', desc: 'Create Price Alert at cursor' },
      { keys: 'Ctrl + C / Ctrl + V', desc: 'Copy & Paste selected drawing' },
      { keys: 'Ctrl + D', desc: 'Clone selected drawing' },
      { keys: 'Ctrl + Z / Ctrl + Y', desc: 'Undo / Redo drawing action' },
      { keys: 'Del / Backspace', desc: 'Delete selected drawing' },
      { keys: 'Alt + Shift + H', desc: 'Hide / Show all drawings' },
      { keys: 'Alt + Shift + L', desc: 'Lock / Unlock all drawings' },
      { keys: 'Alt + S', desc: 'Download PNG Screenshot' },
      { keys: 'Space', desc: 'Step 1 Bar forward (in Replay Mode)' },
      { keys: '?', desc: 'Open this Shortcuts Reference' }
    ]
  }
];

export const ShortcutsModal: React.FC = () => {
  const { isShortcutsOpen, setShortcutsOpen } = useChartStore();

  if (!isShortcutsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setShortcutsOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh] text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <Keyboard className="w-4 h-4 text-[var(--accent-green)]" />
            <span className="font-bold text-sm">Keyboard Shortcuts</span>
          </div>
          <button
            onClick={() => setShortcutsOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="font-bold text-[11px] uppercase tracking-wider text-[var(--accent-green)]">
                {group.title}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--border-subtle)]"
                  >
                    <span className="text-[var(--text-secondary)]">{item.desc}</span>
                    <kbd className="px-2 py-0.5 rounded bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-primary)] font-mono text-[10px] font-semibold shrink-0 ml-2">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
