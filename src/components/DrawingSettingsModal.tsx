import React, { useState, useEffect } from 'react';
import { Sliders, X, Copy, Trash2 } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';
import { LwcChartEngine } from '@/engine/LwcChartEngine';

export const DrawingSettingsModal: React.FC<{
  engineRef: React.MutableRefObject<LwcChartEngine | null>;
}> = ({ engineRef }) => {
  const { editingDrawingId, setEditingDrawingId } = useChartStore();
  const [color, setColor] = useState('#2962FF');
  const [width, setWidth] = useState(2);
  const [lineStyle, setLineStyle] = useState<'solid' | 'dashed' | 'dotted'>('solid');
  const [text, setText] = useState('');
  const [extendLeft, setExtendLeft] = useState(false);
  const [extendRight, setExtendRight] = useState(false);
  const [locked, setLocked] = useState(false);
  const [fillBackground, setFillBackground] = useState(false);
  const [transparency, setTransparency] = useState(80);
  const [kindLabel, setKindLabel] = useState('');

  useEffect(() => {
    if (!editingDrawingId || !engineRef.current) return;
    const d = engineRef.current.getDrawings().find(x => x.id === editingDrawingId)?.data;
    if (!d) return;
    setKindLabel(d.kind.replace(/-/g, ' '));
    setColor(d.style?.color || '#2962FF');
    setWidth(d.style?.width || 2);
    setLineStyle(d.style?.lineStyle || 'solid');
    setText(d.text || d.style?.text || '');
    setExtendLeft(Boolean(d.style?.extendLeft));
    setExtendRight(Boolean(d.style?.extendRight));
    setLocked(Boolean(d.locked));
    setFillBackground(Boolean(d.style?.fillBackground));
    setTransparency(typeof d.style?.transparency === 'number' ? d.style.transparency : 80);
  }, [editingDrawingId]);

  if (!editingDrawingId) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    engineRef.current?.updateDrawingProps(editingDrawingId, {
      text,
      locked,
      style: {
        color,
        width,
        lineStyle,
        extendLeft,
        extendRight,
        fillBackground,
        backgroundColor: color,
        transparency,
        text
      }
    });
    setEditingDrawingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setEditingDrawingId(null)}
    >
      <div
        className="w-full max-w-md bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-[var(--accent-green)]" />
            <span className="font-bold text-sm capitalize">{kindLabel || 'Drawing'} Properties</span>
          </div>
          <button
            onClick={() => setEditingDrawingId(null)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center justify-between bg-[var(--bg-primary)] px-3 py-2 rounded border border-[var(--border-subtle)]">
              <span className="text-[var(--text-secondary)]">Stroke Color</span>
              <input
                type="color"
                value={color.slice(0, 7)}
                onChange={(e) => setColor(e.target.value)}
                className="w-7 h-6 bg-transparent border-0 p-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between bg-[var(--bg-primary)] px-3 py-2 rounded border border-[var(--border-subtle)]">
              <span className="text-[var(--text-secondary)]">Width</span>
              <select
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded px-2 py-0.5 font-mono"
              >
                {[1, 2, 3, 4].map(w => (
                  <option key={w} value={w}>{w}px</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--text-muted)] mb-1">
                Line Style
              </label>
              <select
                value={lineStyle}
                onChange={(e) => setLineStyle(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--text-muted)] mb-1">
                Fill Transparency ({transparency}%)
              </label>
              <input
                type="range"
                min={0}
                max={95}
                value={transparency}
                onChange={(e) => setTransparency(Number(e.target.value))}
                className="w-full mt-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[var(--text-muted)] mb-1">
              Label / Note Text
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Optional annotation label..."
              className="w-full px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" checked={extendLeft} onChange={(e) => setExtendLeft(e.target.checked)} />
              <span>Extend Left</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" checked={extendRight} onChange={(e) => setExtendRight(e.target.checked)} />
              <span>Extend Right</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" checked={fillBackground} onChange={(e) => setFillBackground(e.target.checked)} />
              <span>Fill Shape Interior</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />
              <span>Lock Position</span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.cloneSelectedDrawing();
                  setEditingDrawingId(null);
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-tertiary)]"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Clone</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.removeDrawingById(editingDrawingId);
                  setEditingDrawingId(null);
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--accent-red)] hover:bg-[var(--bg-tertiary)]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setEditingDrawingId(null)}
                className="px-3 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[var(--accent-green)] text-[#080b11] font-bold"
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
