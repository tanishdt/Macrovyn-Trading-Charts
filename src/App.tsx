import React, { useEffect, useRef, useCallback } from 'react';
import { TopBar } from '@/components/TopBar';
import { DrawingToolbar } from '@/components/DrawingToolbar';
import { ChartContainer } from '@/components/ChartContainer';
import { RangeBar } from '@/components/RangeBar';
import { WatchlistPanel } from '@/components/WatchlistPanel';
import { SymbolSearchModal } from '@/components/SymbolSearchModal';
import { ChangeIntervalModal } from '@/components/ChangeIntervalModal';
import { IndicatorModal } from '@/components/IndicatorModal';
import { IndicatorSettingsModal } from '@/components/IndicatorSettingsModal';
import { DrawingSettingsModal } from '@/components/DrawingSettingsModal';
import { GoToDateModal } from '@/components/GoToDateModal';
import { ShortcutsModal } from '@/components/ShortcutsModal';
import { LayoutsModal } from '@/components/LayoutsModal';
import { AboutModal } from '@/components/AboutModal';
import { ReplayControlBar } from '@/components/ReplayControlBar';
import { useChartStore } from '@/store/useChartStore';
import { LwcChartEngine } from '@/engine/LwcChartEngine';
import { LayoutGridMode } from '@/types';
import { formatPrice } from '@/data/universe';
import { parseIntervalInput } from '@/utils/intervalParser';

function getGridClass(mode: LayoutGridMode): string {
  switch (mode) {
    case '2v':
      return 'grid-cols-2 grid-rows-1';
    case '2h':
      return 'grid-cols-1 grid-rows-2';
    case '3h':
      return 'grid-cols-3 grid-rows-1';
    case '4':
      return 'grid-cols-2 grid-rows-2';
    case '6':
      return 'grid-cols-3 grid-rows-2';
    default:
      return 'grid-cols-1 grid-rows-1';
  }
}

export const App: React.FC = () => {
  const enginesMapRef = useRef<Map<string, LwcChartEngine>>(new Map());
  const activeEngineProxyRef = useRef<LwcChartEngine | null>(null);
  const copiedDrawingRef = useRef<string | null>(null);

  const {
    panes,
    activePaneId,
    symbol,
    interval,
    lastTick,
    gridLayout,
    theme,
    toasts,
    loadChartData,
    initPersistence,
    openSymbolSearch,
    openIntervalModal,
    setIndicatorModalOpen,
    setActiveDrawingTool,
    setGoToDateOpen,
    setShortcutsOpen,
    setScaleMode,
    toggleInvertScale,
    setMagnetMode,
    setDrawingsHidden,
    setDrawingsLocked,
    addAlert,
    stepReplayForward,
    pushToast,
    dismissToast
  } = useChartStore();

  const getActiveEngine = useCallback((): LwcChartEngine | null => {
    const id = useChartStore.getState().activePaneId;
    const eng = enginesMapRef.current.get(id) || null;
    activeEngineProxyRef.current = eng;
    return eng;
  }, []);

  const registerEngine = useCallback((paneId: string, engine: LwcChartEngine) => {
    enginesMapRef.current.set(paneId, engine);
    if (paneId === useChartStore.getState().activePaneId) {
      activeEngineProxyRef.current = engine;
    }
  }, []);

  const unregisterEngine = useCallback((paneId: string) => {
    enginesMapRef.current.delete(paneId);
  }, []);

  const handleCrosshairBroadcast = useCallback(
    (sourcePaneId: string, price: number | null, time: number | null) => {
      if (!useChartStore.getState().syncCrosshair) return;
      for (const [pid, eng] of enginesMapRef.current.entries()) {
        if (pid === sourcePaneId) continue;
        if (price !== null && time !== null) {
          eng.setCrosshairPosition(price, time);
        } else {
          eng.clearCrosshairPosition();
        }
      }
    },
    []
  );

  const handleVisibleRangeBroadcast = useCallback(
    (sourcePaneId: string, range: { from: number; to: number } | null) => {
      if (!range || !useChartStore.getState().syncTime) return;
      for (const [pid, eng] of enginesMapRef.current.entries()) {
        if (pid === sourcePaneId) continue;
        eng.setVisibleLogicalRange(range);
      }
    },
    []
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    initPersistence();
    loadChartData('pane-1');
  }, []);

  useEffect(() => {
    activeEngineProxyRef.current = enginesMapRef.current.get(activePaneId) || null;
  }, [activePaneId]);

  // Dynamic TradingView-style browser tab title synced to active ticker, price & timeframe
  useEffect(() => {
    const pricePart = lastTick && isFinite(lastTick.close) ? ` ${formatPrice(lastTick.close)}` : '';
    document.title = `${symbol}${pricePart} · ${interval} | Macrovyn Charts`;
  }, [symbol, interval, lastTick?.close]);

  const handleScreenshot = useCallback(async () => {
    const engine = getActiveEngine();
    if (!engine) return;
    try {
      const dataUrl = await engine.takeScreenshot();
      if (!dataUrl) return;
      const sym = useChartStore.getState().symbol;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `macrovyn-chart-${sym}-${Date.now()}.png`;
      a.click();
      pushToast('Chart PNG snapshot saved', 'success');
    } catch (e) {
      console.error('Screenshot failed:', e);
    }
  }, [getActiveEngine, pushToast]);

  // Global TradingView Shortcuts & Type-Anywhere Symbol Search
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useChartStore.getState();
      const anyModalOpen =
        state.isSymbolSearchOpen ||
        state.isIntervalModalOpen ||
        state.isIndicatorModalOpen ||
        state.isAboutOpen ||
        state.isShortcutsOpen ||
        state.isGoToDateOpen ||
        state.isLayoutsModalOpen ||
        Boolean(state.editingIndicatorId) ||
        Boolean(state.editingDrawingId);

      const engine = getActiveEngine();
      const keyLower = e.key.toLowerCase();

      // Escape cancels active tool or closes popups cleanly
      if (e.key === 'Escape') {
        if (state.isIntervalModalOpen) state.setIntervalModalOpen(false);
        else if (state.isSymbolSearchOpen) state.setSymbolSearchOpen(false);
        else if (state.isIndicatorModalOpen) state.setIndicatorModalOpen(false);
        else if (state.isGoToDateOpen) setGoToDateOpen(false);
        else if (state.isShortcutsOpen) setShortcutsOpen(false);
        else if (state.isLayoutsModalOpen) state.setLayoutsModalOpen(false);
        else if (state.isAboutOpen) state.setAboutOpen(false);
        else {
          setActiveDrawingTool(null);
          engine?.setDrawingTool(null);
        }
        return;
      }

      if (state.isIntervalModalOpen && !isTypingTarget(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (/^[a-zA-Z0-9]$/.test(e.key)) {
          e.preventDefault();
          state.appendIntervalQuery(e.key);
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          const parsed = parseIntervalInput(state.intervalInitialQuery);
          if (parsed.isSupported && parsed.timeframe) {
            state.setInterval(parsed.timeframe);
            state.setIntervalModalOpen(false);
            pushToast(`Interval changed to ${parsed.label} (${parsed.timeframe})`, 'success');
          }
          return;
        }
      }

      if (
        state.isSymbolSearchOpen &&
        !isTypingTarget(e.target) &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        /^[a-zA-Z0-9./=:-]$/.test(e.key)
      ) {
        e.preventDefault();
        state.appendSymbolSearchQuery(e.key);
        return;
      }

      if (isTypingTarget(e.target) || anyModalOpen) {
        return;
      }

      // Instant Drawing Placements at Cursor (Alt + H / J / V / C)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (keyLower === 'h') {
          e.preventDefault();
          if (e.shiftKey) {
            setDrawingsHidden(!state.drawingsHidden);
            pushToast(!state.drawingsHidden ? 'Drawings Hidden' : 'Drawings Visible', 'info');
          } else {
            const pt = engine?.placeDrawingAtCursor('horizontal-line');
            if (pt) pushToast(`Horizontal Line @ ${formatPrice(pt.price)}`, 'success');
          }
          return;
        }
        if (keyLower === 'j') {
          e.preventDefault();
          const pt = engine?.placeDrawingAtCursor('horizontal-ray');
          if (pt) pushToast(`Horizontal Ray @ ${formatPrice(pt.price)}`, 'success');
          return;
        }
        if (keyLower === 'v') {
          e.preventDefault();
          const pt = engine?.placeDrawingAtCursor('vertical-line');
          if (pt) pushToast('Vertical Line placed at cursor', 'success');
          return;
        }
        if (keyLower === 'c') {
          e.preventDefault();
          const pt = engine?.placeDrawingAtCursor('cross-line');
          if (pt) pushToast(`Cross Line @ ${formatPrice(pt.price)}`, 'success');
          return;
        }
        if (keyLower === 't') {
          e.preventDefault();
          setActiveDrawingTool('trend-line');
          pushToast('Trend Line Tool armed', 'info');
          return;
        }
        if (keyLower === 'f') {
          e.preventDefault();
          setActiveDrawingTool('fib-retracement');
          pushToast('Fib Retracement Tool armed', 'info');
          return;
        }
        if (keyLower === 'p') {
          e.preventDefault();
          if (e.shiftKey) {
            const nextScale = state.scaleMode === 'percentage' ? 'normal' : 'percentage';
            setScaleMode(nextScale);
            pushToast(`Scale: ${nextScale}`, 'info');
          } else {
            setActiveDrawingTool('parallel-channel');
            pushToast('Parallel Channel Tool armed', 'info');
          }
          return;
        }
        if (keyLower === 'a') {
          e.preventDefault();
          const p = engine?.getCursorPrice();
          if (p !== null && p !== undefined) {
            addAlert(state.symbol, Number(p.toPrecision(6)), 'crossing');
          }
          return;
        }
        if (keyLower === 'g') {
          e.preventDefault();
          setGoToDateOpen(true);
          return;
        }
        if (keyLower === 'r') {
          e.preventDefault();
          engine?.fitContent();
          pushToast('Chart scale reset', 'info');
          return;
        }
        if (keyLower === 'i') {
          e.preventDefault();
          toggleInvertScale();
          pushToast('Toggled Inverted Scale', 'info');
          return;
        }
        if (keyLower === 'l') {
          e.preventDefault();
          if (e.shiftKey) {
            setDrawingsLocked(!state.drawingsLocked);
            pushToast(!state.drawingsLocked ? 'All Drawings Locked' : 'Drawings Unlocked', 'info');
          } else {
            const nextScale = state.scaleMode === 'logarithmic' ? 'normal' : 'logarithmic';
            setScaleMode(nextScale);
            pushToast(`Logarithmic Scale: ${nextScale === 'logarithmic' ? 'ON' : 'OFF'}`, 'info');
          }
          return;
        }
        if (keyLower === 'm') {
          e.preventDefault();
          const next = state.magnetMode === 'off' ? 'weak' : state.magnetMode === 'weak' ? 'strong' : 'off';
          setMagnetMode(next);
          pushToast(`Magnet Mode: ${next.toUpperCase()}`, 'info');
          return;
        }
        if (keyLower === 's') {
          e.preventDefault();
          handleScreenshot();
          return;
        }
      }

      // Ctrl / Cmd Editing, Clone, Copy, Paste & Search
      if (e.ctrlKey || e.metaKey) {
        if (keyLower === 'k') {
          e.preventDefault();
          openSymbolSearch('switch', '');
          return;
        }
        if (keyLower === 'z' && !e.shiftKey) {
          e.preventDefault();
          engine?.undo();
          return;
        }
        if (keyLower === 'y' || (e.shiftKey && keyLower === 'z')) {
          e.preventDefault();
          engine?.redo();
          return;
        }
        if (keyLower === 'd') {
          e.preventDefault();
          if (engine?.cloneSelectedDrawing()) {
            pushToast('Cloned selected drawing', 'info');
          }
          return;
        }
        if (keyLower === 'c') {
          const textSel = window.getSelection()?.toString();
          if (!textSel) {
            const json = engine?.copySelectedDrawing();
            if (json) {
              copiedDrawingRef.current = json;
              pushToast('Drawing copied', 'info');
            }
          }
          return;
        }
        if (keyLower === 'v') {
          if (copiedDrawingRef.current && engine?.pasteDrawing(copiedDrawingRef.current)) {
            e.preventDefault();
            pushToast('Drawing pasted', 'info');
          }
          return;
        }
      }

      // Delete / Backspace deletes selected drawing
      if (e.key === 'Delete' || e.key === 'Backspace') {
        engine?.deleteSelectedDrawing();
        return;
      }

      // '/' Opens Indicators
      if (e.key === '/') {
        e.preventDefault();
        setIndicatorModalOpen(true);
        return;
      }

      // '?' Opens Shortcuts Reference
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      // Space steps Bar Replay when active
      if (e.key === ' ' && state.replay.active) {
        e.preventDefault();
        stepReplayForward();
        return;
      }

      // Type-Anywhere: Digits 0-9 -> TradingView Change Interval popup; Letters A-Z -> Symbol Search popup
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          openIntervalModal(e.key);
          return;
        }
        if (/^[a-zA-Z]$/.test(e.key)) {
          e.preventDefault();
          openSymbolSearch('switch', e.key);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [getActiveEngine, handleScreenshot, pushToast]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <TopBar
        onScreenshot={handleScreenshot}
        onUndo={() => getActiveEngine()?.undo()}
        onRedo={() => getActiveEngine()?.redo()}
      />

      {/* Main Chart Workspace Area */}
      <div className="flex flex-1 w-full overflow-hidden relative min-h-0">
        {/* Left Drawing Toolbar */}
        <DrawingToolbar
          onClearDrawings={() => getActiveEngine()?.clearDrawings()}
          onUndo={() => getActiveEngine()?.undo()}
          onRedo={() => getActiveEngine()?.redo()}
        />

        {/* Single or Multi-Chart Grid Canvas */}
        <div className={`flex-1 grid ${getGridClass(gridLayout)} gap-0.5 bg-[var(--bg-app)] h-full min-w-0 min-h-0 overflow-hidden`}>
          {panes.map((pane) => (
            <ChartContainer
              key={pane.id}
              pane={pane}
              isActive={pane.id === activePaneId}
              isMultiPane={panes.length > 1}
              registerEngine={registerEngine}
              unregisterEngine={unregisterEngine}
              onCrosshairBroadcast={handleCrosshairBroadcast}
              onVisibleRangeBroadcast={handleVisibleRangeBroadcast}
            />
          ))}
        </div>

        {/* Right Watchlist / Alerts / Object Tree Panel */}
        <WatchlistPanel getActiveEngine={getActiveEngine} />

        {/* Floating Bar Replay Controller */}
        <ReplayControlBar />
      </div>

      {/* Bottom Range Bar */}
      <RangeBar
        onFitContent={() => getActiveEngine()?.fitContent()}
        onZoomRange={(r) => getActiveEngine()?.zoomToRangePreset(r)}
      />

      {/* Toast Feedback Stack */}
      {toasts.length > 0 && (
        <div
          role="status"
          data-testid="app-toast-stack"
          className="fixed bottom-10 right-5 z-[60] flex flex-col space-y-1.5 pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`pointer-events-auto cursor-pointer px-3 py-2 rounded-lg shadow-2xl border text-xs font-mono flex items-center space-x-2 ${
                t.variant === 'alert'
                  ? 'bg-[var(--accent-gold)] text-[#080b11] border-[var(--accent-gold)] font-bold'
                  : t.variant === 'success'
                    ? 'bg-[var(--bg-secondary)] text-[var(--accent-green)] border-[var(--accent-green)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-color)]'
              }`}
            >
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* All Modals */}
      <SymbolSearchModal />
      <ChangeIntervalModal />
      <IndicatorModal />
      <IndicatorSettingsModal />
      <DrawingSettingsModal engineRef={activeEngineProxyRef} />
      <GoToDateModal onJumpToDate={(ts) => getActiveEngine()?.jumpToDate(ts)} />
      <ShortcutsModal />
      <LayoutsModal />
      <AboutModal />
    </div>
  );
};
