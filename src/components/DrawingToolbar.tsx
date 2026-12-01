import React, { useState, useRef, useEffect } from 'react';
import {
  Crosshair,
  TrendingUp,
  SlidersHorizontal,
  GitFork,
  Shapes,
  Target,
  PenTool,
  Type,
  Magnet,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  ChevronRight,
  Pin,
  Undo2,
  Redo2
} from 'lucide-react';
import { DRAWING_CATEGORIES, DrawingToolItem } from '@/drawings/catalog';
import { useChartStore } from '@/store/useChartStore';

const CATEGORY_ICONS: Record<string, any> = {
  cursor: Crosshair,
  lines: TrendingUp,
  fibonacci: SlidersHorizontal,
  gann: GitFork,
  patterns: Shapes,
  projection: Target,
  shapes: PenTool,
  annotation: Type
};

export const DrawingToolbar: React.FC<{
  onClearDrawings: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}> = ({ onClearDrawings, onUndo, onRedo }) => {
  const {
    activeDrawingTool,
    magnetMode,
    stayInDrawingMode,
    drawingsHidden,
    drawingsLocked,
    setActiveDrawingTool,
    setMagnetMode,
    setStayInDrawingMode,
    setDrawingsHidden,
    setDrawingsLocked
  } = useChartStore();

  const [activeFlyout, setActiveFlyout] = useState<string | null>(null);
  const [selectedTools, setSelectedTools] = useState<Record<string, DrawingToolItem>>({
    cursor: DRAWING_CATEGORIES[0].tools[0],
    lines: DRAWING_CATEGORIES[1].tools[0],
    fibonacci: DRAWING_CATEGORIES[2].tools[0],
    gann: DRAWING_CATEGORIES[3].tools[0],
    patterns: DRAWING_CATEGORIES[4].tools[0],
    projection: DRAWING_CATEGORIES[5].tools[0],
    shapes: DRAWING_CATEGORIES[6].tools[0],
    annotation: DRAWING_CATEGORIES[7].tools[0]
  });

  const toolbarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setActiveFlyout(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToolSelect = (catId: string, tool: DrawingToolItem) => {
    setSelectedTools(prev => ({ ...prev, [catId]: tool }));
    setActiveDrawingTool(tool.kind);
    setActiveFlyout(null);
  };

  const toggleMagnet = () => {
    if (magnetMode === 'off') setMagnetMode('weak');
    else if (magnetMode === 'weak') setMagnetMode('strong');
    else setMagnetMode('off');
  };

  return (
    <aside
      ref={toolbarRef}
      className="w-11 border-r border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col items-center justify-between py-2 z-20 select-none shrink-0"
    >
      {/* Top: Drawing Categories */}
      <div className="flex flex-col items-center space-y-1 w-full relative">
        {DRAWING_CATEGORIES.map((cat) => {
          const selectedTool = selectedTools[cat.id];
          const Icon = CATEGORY_ICONS[cat.id] || Crosshair;
          const isCursorCategory = cat.id === 'cursor';
          const isActive = isCursorCategory
            ? activeDrawingTool === null
            : activeDrawingTool !== null && cat.tools.some(t => t.kind === activeDrawingTool);
          const isFlyoutOpen = activeFlyout === cat.id;

          return (
            <div key={cat.id} className="relative group w-full flex justify-center">
              <button
                onClick={() => {
                  setActiveFlyout(isFlyoutOpen ? null : cat.id);
                  setActiveDrawingTool(selectedTool.kind);
                }}
                className={`w-8 h-8 rounded flex items-center justify-center transition-colors relative ${
                  isActive
                    ? 'bg-[var(--accent-green)] text-[#080b11]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                }`}
                title={`${cat.name}: ${selectedTool.name}`}
              >
                <Icon className="w-4 h-4" />
                <span className="absolute bottom-0.5 right-0.5 w-1 h-1 bg-current opacity-50 rounded-full" />
              </button>

              {/* Flyout Submenu */}
              {isFlyoutOpen && (
                <div className="absolute left-11 top-0 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-2xl py-1 z-50 w-56 max-h-[70vh] overflow-y-auto">
                  <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] font-bold text-[11px] text-[var(--text-muted)] tracking-wider uppercase">
                    {cat.name}
                  </div>
                  {cat.tools.map((tool) => (
                    <button
                      key={tool.id}
                      onClick={() => handleToolSelect(cat.id, tool)}
                      className={`w-full flex items-center space-x-2 px-3 py-2 text-left hover:bg-[var(--bg-tertiary)] transition-colors text-xs ${
                        selectedTool.id === tool.id && activeDrawingTool === tool.kind
                          ? 'text-[var(--accent-green)] font-semibold'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
                      <span>{tool.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom: Undo/Redo, Magnet, Stay-in-Drawing, Lock, Hide, Clear */}
      <div className="flex flex-col items-center space-y-1 w-full border-t border-[var(--border-subtle)] pt-2">
        <button
          onClick={onUndo}
          className="lg:hidden w-8 h-8 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          title="Undo"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          className="lg:hidden w-8 h-8 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          title="Redo"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        {/* Magnet Mode */}
        <button
          onClick={toggleMagnet}
          className={`w-8 h-8 rounded flex items-center justify-center transition-colors relative ${
            magnetMode !== 'off'
              ? 'bg-[var(--accent-blue)] text-white'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title={`Magnet Mode: ${magnetMode.toUpperCase()}`}
        >
          <Magnet className="w-4 h-4" />
          {magnetMode !== 'off' && (
            <span className="absolute bottom-0.5 right-0.5 text-[8px] font-bold">
              {magnetMode === 'weak' ? 'W' : 'S'}
            </span>
          )}
        </button>

        {/* Stay in Drawing Mode */}
        <button
          onClick={() => setStayInDrawingMode(!stayInDrawingMode)}
          className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
            stayInDrawingMode
              ? 'bg-[var(--accent-gold)] text-[#080b11]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title="Keep Drawing Mode Active"
        >
          <Pin className="w-4 h-4" />
        </button>

        {/* Lock All Drawings */}
        <button
          onClick={() => setDrawingsLocked(!drawingsLocked)}
          className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
            drawingsLocked
              ? 'bg-[var(--accent-gold)] text-[#080b11]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title={drawingsLocked ? 'Unlock All Drawings' : 'Lock All Drawings'}
        >
          <Lock className="w-4 h-4" />
        </button>

        {/* Hide All Drawings */}
        <button
          onClick={() => setDrawingsHidden(!drawingsHidden)}
          className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
            drawingsHidden
              ? 'bg-[var(--accent-red)] text-white'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          }`}
          title={drawingsHidden ? 'Show All Drawings' : 'Hide All Drawings'}
        >
          {drawingsHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>

        {/* Clear All Drawings */}
        <button
          onClick={onClearDrawings}
          className="w-8 h-8 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-red)] hover:bg-[var(--bg-tertiary)] transition-colors"
          title="Remove All Drawings"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
