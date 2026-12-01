import { create } from 'zustand';
import {
  Bar,
  ChartType,
  Timeframe,
  ScaleMode,
  IndicatorConfig,
  Watchlist,
  Theme,
  RangePreset,
  CompareOverlay,
  CompareLayerMode,
  LayoutGridMode,
  ChartPaneConfig,
  PriceAlert,
  SavedWorkspaceLayout,
  IndicatorTemplate,
  AppToast
} from '@/types';
import { dataService, LiveTickerQuote } from '@/data/DataService';
import { INDICATOR_REGISTRY } from '@/indicators/registry';
import { computeIndicatorAsync } from '@/workers/indicatorWorkerClient';
import { idbGet, idbSet } from '@/utils/storage';
import { normalizeAndDedupeBars } from '@/utils/barResampler';

const OVERLAY_PALETTE = ['#fbbf24', '#60a5fa', '#c084fc', '#fb7185', '#34d399', '#f97316'];
const activeFetchTokens = new Map<string, number>();

interface ReplayState {
  active: boolean;
  playing: boolean;
  index: number;
  total: number;
  speed: number;
}

export interface PaneRuntimeData {
  bars: Bar[];
  historyVersion: number;
  prependCounter: number;
  lastPrependCount: number;
  hasMoreOlderHistory: boolean;
  isLoadingOlderHistory: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  wsConnected: boolean;
  lastTick: Bar | null;
  computedIndicatorPlots: Record<string, Record<string, any[]>>;
}

interface ChartStoreState {
  // Multi-Chart Workspace Grid
  gridLayout: LayoutGridMode;
  panes: ChartPaneConfig[];
  activePaneId: string;
  paneData: Record<string, PaneRuntimeData>;
  syncCrosshair: boolean;
  syncInterval: boolean;
  syncSymbol: boolean;
  syncTime: boolean;

  // Backward-compatible active-pane mirrors (kept automatically in sync with activePane)
  symbol: string;
  interval: Timeframe;
  range?: RangePreset;
  chartType: ChartType;
  scaleMode: ScaleMode;
  invertScale: boolean;
  theme: Theme;
  wsConnected: boolean;
  bars: Bar[];
  isLoading: boolean;
  errorMessage: string | null;
  lastTick: Bar | null;
  indicators: IndicatorConfig[];
  computedIndicatorPlots: Record<string, Record<string, any[]>>;
  compareSymbols: string[];
  compareOverlays: CompareOverlay[];

  // Drawings & Tools
  activeDrawingTool: string | null;
  magnetMode: 'off' | 'weak' | 'strong';
  stayInDrawingMode: boolean;
  drawingsHidden: boolean;
  drawingsLocked: boolean;
  drawingsCount: number;
  selectedDrawingIds: string[];

  // Replay
  replay: ReplayState;

  // Alerts
  alerts: PriceAlert[];

  // Saved Layouts & Templates (IndexedDB)
  savedLayouts: SavedWorkspaceLayout[];
  indicatorTemplates: IndicatorTemplate[];

  // Watchlists & Live Quotes
  watchlists: Watchlist[];
  activeWatchlistId: string;
  watchlistQuotes: Record<string, LiveTickerQuote>;

  // Modals & Popups
  activeRightPanel: 'watchlist' | 'objectTree' | 'alerts' | null;
  isIndicatorModalOpen: boolean;
  isSymbolSearchOpen: boolean;
  symbolSearchMode: 'switch' | 'compare';
  symbolSearchInitialQuery: string;
  isIntervalModalOpen: boolean;
  intervalInitialQuery: string;
  isAboutOpen: boolean;
  isShortcutsOpen: boolean;
  isGoToDateOpen: boolean;
  isLayoutsModalOpen: boolean;
  editingIndicatorId: string | null;
  editingDrawingId: string | null;

  // Notifications
  toasts: AppToast[];

  // Actions
  setGridLayout: (mode: LayoutGridMode) => void;
  setActivePaneId: (paneId: string) => void;
  toggleSyncOption: (key: 'syncCrosshair' | 'syncInterval' | 'syncSymbol' | 'syncTime') => void;

  setSymbol: (symbol: string, targetPaneId?: string) => Promise<void>;
  setInterval: (interval: Timeframe, targetPaneId?: string) => Promise<void>;
  setRange: (range: RangePreset) => Promise<void>;
  setChartType: (type: ChartType) => void;
  setScaleMode: (mode: ScaleMode) => void;
  toggleInvertScale: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setWsConnected: (connected: boolean, paneId?: string) => void;
  applyLiveTick: (tick: Bar, paneId?: string) => void;

  loadChartData: (paneId?: string) => Promise<void>;
  loadOlderHistory: (paneId?: string) => Promise<void>;
  refreshWatchlistQuotes: () => Promise<void>;
  setActiveWatchlistId: (id: string) => void;
  addSymbolToWatchlist: (symbol: string, name?: string) => void;

  addIndicator: (indicatorId: string) => Promise<void>;
  removeIndicator: (instanceId: string) => void;
  updateIndicatorParams: (instanceId: string, params: Record<string, any>, styles?: Record<string, any>) => Promise<void>;
  toggleIndicatorVisibility: (instanceId: string) => Promise<void>;

  addCompareLayer: (symbol: string, mode?: CompareLayerMode, chartType?: ChartType) => void;
  updateCompareOverlay: (
    symbol: string,
    patch: Partial<Pick<CompareOverlay, 'chartType' | 'mode' | 'color' | 'visible'>>
  ) => void;
  addCompareSymbol: (symbol: string) => void;
  removeCompareSymbol: (symbol: string) => void;

  setActiveDrawingTool: (tool: string | null) => void;
  setMagnetMode: (mode: 'off' | 'weak' | 'strong') => void;
  setStayInDrawingMode: (stay: boolean) => void;
  setDrawingsHidden: (hidden: boolean) => void;
  setDrawingsLocked: (locked: boolean) => void;
  setDrawingsCount: (count: number) => void;
  setSelectedDrawingIds: (ids: string[]) => void;

  // Replay
  startReplay: () => void;
  stopReplay: () => void;
  stepReplayForward: () => void;
  togglePlayReplay: () => void;
  setReplaySpeed: (speed: number) => void;

  // Alerts
  initPersistence: () => Promise<void>;
  addAlert: (symbol: string, targetPrice: number, condition?: PriceAlert['condition'], note?: string) => void;
  removeAlert: (id: string) => void;
  clearTriggeredAlerts: () => void;

  // Named Layouts & Templates
  saveNamedLayout: (name: string) => Promise<void>;
  loadNamedLayout: (id: string) => Promise<void>;
  deleteNamedLayout: (id: string) => Promise<void>;
  saveIndicatorTemplate: (name: string) => Promise<void>;
  applyIndicatorTemplate: (id: string) => Promise<void>;
  deleteIndicatorTemplate: (id: string) => Promise<void>;

  // UI & Modal Controls
  setActiveRightPanel: (panel: 'watchlist' | 'objectTree' | 'alerts' | null) => void;
  setIndicatorModalOpen: (open: boolean) => void;
  openSymbolSearch: (mode?: 'switch' | 'compare', initialQuery?: string) => void;
  appendSymbolSearchQuery: (char: string) => void;
  setSymbolSearchOpen: (open: boolean) => void;
  openIntervalModal: (initialQuery?: string) => void;
  appendIntervalQuery: (char: string) => void;
  setIntervalModalOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setGoToDateOpen: (open: boolean) => void;
  setLayoutsModalOpen: (open: boolean) => void;
  setEditingIndicatorId: (id: string | null) => void;
  setEditingDrawingId: (id: string | null) => void;
  pushToast: (message: string, variant?: AppToast['variant']) => void;
  dismissToast: (id: string) => void;

  // JSON Export / Import
  saveLayoutToJSON: () => string;
  loadLayoutFromJSON: (jsonStr: string) => boolean;
}

const INITIAL_WATCHLISTS: Watchlist[] = [
  {
    id: 'crypto-spot',
    title: 'Crypto Spot (Binance Direct)',
    items: [
      { symbol: 'BTCUSDT', name: 'Bitcoin / USDT' },
      { symbol: 'ETHUSDT', name: 'Ethereum / USDT' },
      { symbol: 'SOLUSDT', name: 'Solana / USDT' },
      { symbol: 'BNBUSDT', name: 'BNB / USDT' },
      { symbol: 'XRPUSDT', name: 'XRP / USDT' },
      { symbol: 'ADAUSDT', name: 'Cardano / USDT' },
      { symbol: 'DOGEUSDT', name: 'Dogecoin / USDT' },
      { symbol: 'AVAXUSDT', name: 'Avalanche / USDT' },
      { symbol: 'LINKUSDT', name: 'Chainlink / USDT' },
      { symbol: 'SUIUSDT', name: 'Sui / USDT' },
      { symbol: 'PAXGUSDT', name: 'Paxos Gold (Spot Gold)' },
      { symbol: 'ETHUSDT / BTCUSDT', name: 'ETH / BTC Ratio Spread' }
    ]
  },
  {
    id: 'macro-official',
    title: 'Macro (Central Banks)',
    items: [
      { symbol: 'FRED:DGS10', name: 'US 10Y Treasury Yield' },
      { symbol: 'FRED:T10Y2Y', name: 'US 10Y-2Y Yield Spread' },
      { symbol: 'FRED:FEDFUNDS', name: 'Fed Funds Policy Rate' },
      { symbol: 'FRED:CPIAUCSL', name: 'US CPI Inflation Index' },
      { symbol: 'FRED:WALCL', name: 'Fed Balance Sheet' },
      { symbol: 'FRED:DEXINUS', name: 'USD / INR (Fed H.10)' },
      { symbol: 'ECB:EURUSD', name: 'EUR / USD (ECB Ref)' },
      { symbol: 'ECB:EURINR', name: 'EUR / INR (ECB Ref)' }
    ]
  },
  {
    id: 'equities-proxy',
    title: 'Equities & Gold (Proxy)',
    items: [
      { symbol: '^NSEI', name: 'Nifty 50' },
      { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
      { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
      { symbol: '^GSPC', name: 'S&P 500' },
      { symbol: 'GC=F', name: 'Gold Futures' },
      { symbol: 'USDINR=X', name: 'USD / INR' },
      { symbol: 'GC=F / SI=F', name: 'Gold / Silver Ratio' }
    ]
  }
];

function createDefaultVolumeIndicator(): IndicatorConfig {
  return {
    id: `vol_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'volume',
    name: 'Volume with Moving Average',
    pane: 'main',
    visible: true,
    params: { period: 20 },
    styles: { upColor: '#00dc8270', downColor: '#f8717170', maColor: '#fbbf24' }
  };
}

function getInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem('macrovyn_charts_theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore
  }
  return 'dark';
}

function applyThemeToDocument(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
  } else {
    document.documentElement.classList.add('light');
    document.documentElement.classList.remove('dark');
  }
  try {
    localStorage.setItem('macrovyn_charts_theme', theme);
  } catch {
    // ignore
  }
}

function gridPaneCount(mode: LayoutGridMode): number {
  switch (mode) {
    case '2h':
    case '2v':
      return 2;
    case '3h':
      return 3;
    case '4':
      return 4;
    case '6':
      return 6;
    default:
      return 1;
  }
}

const DEFAULT_MULTI_SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'PAXGUSDT', 'BNBUSDT', 'XRPUSDT'];

function syncActivePaneMirrors(
  state: Pick<ChartStoreState, 'panes' | 'activePaneId' | 'paneData'>
): Partial<ChartStoreState> {
  const active = state.panes.find(p => p.id === state.activePaneId) || state.panes[0];
  const runtime = state.paneData[active.id] || {
    bars: [],
    historyVersion: 0,
    prependCounter: 0,
    lastPrependCount: 0,
    hasMoreOlderHistory: true,
    isLoadingOlderHistory: false,
    isLoading: false,
    errorMessage: null,
    wsConnected: false,
    lastTick: null,
    computedIndicatorPlots: {}
  };

  return {
    symbol: active.symbol,
    interval: active.interval,
    range: active.range,
    chartType: active.chartType,
    scaleMode: active.scaleMode,
    invertScale: active.invertScale,
    indicators: active.indicators,
    compareSymbols: active.compareOverlays.map(o => o.symbol),
    compareOverlays: active.compareOverlays,
    bars: runtime.bars,
    isLoading: runtime.isLoading,
    errorMessage: runtime.errorMessage,
    wsConnected: runtime.wsConnected,
    lastTick: runtime.lastTick,
    computedIndicatorPlots: runtime.computedIndicatorPlots
  };
}

export const useChartStore = create<ChartStoreState>((set, get) => {
  const searchParams = new URLSearchParams(window.location.search);
  const initialSymbol = (searchParams.get('symbol') || 'BTCUSDT').trim().toUpperCase();
  const initialInterval = (searchParams.get('interval') as Timeframe) || '1D';
  const initialChartType = (searchParams.get('chartType') as ChartType) || 'candlestick';
  const initialTheme = getInitialTheme();
  applyThemeToDocument(initialTheme);

  const defaultPane: ChartPaneConfig = {
    id: 'pane-1',
    symbol: initialSymbol,
    interval: initialInterval,
    chartType: initialChartType,
    scaleMode: 'normal',
    invertScale: false,
    indicators: [createDefaultVolumeIndicator()],
    compareOverlays: []
  };

  const defaultRuntime: PaneRuntimeData = {
    bars: [],
    historyVersion: 0,
    prependCounter: 0,
    lastPrependCount: 0,
    hasMoreOlderHistory: true,
    isLoadingOlderHistory: false,
    isLoading: false,
    errorMessage: null,
    wsConnected: false,
    lastTick: null,
    computedIndicatorPlots: {}
  };

  const defaultRightPanel = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'watchlist' : null;

  const updateActivePane = (updater: (pane: ChartPaneConfig) => ChartPaneConfig) => {
    set(state => {
      const nextPanes = state.panes.map(p => (p.id === state.activePaneId ? updater(p) : p));
      return {
        panes: nextPanes,
        ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: state.paneData })
      };
    });
  };

  return {
    gridLayout: '1',
    panes: [defaultPane],
    activePaneId: 'pane-1',
    paneData: { 'pane-1': defaultRuntime },
    syncCrosshair: true,
    syncInterval: false,
    syncSymbol: false,
    syncTime: false,

    symbol: initialSymbol,
    interval: initialInterval,
    chartType: initialChartType,
    scaleMode: 'normal',
    invertScale: false,
    theme: initialTheme,
    wsConnected: false,
    bars: [],
    isLoading: false,
    errorMessage: null,
    lastTick: null,
    indicators: defaultPane.indicators,
    computedIndicatorPlots: {},
    compareSymbols: [],
    compareOverlays: [],

    activeDrawingTool: null,
    magnetMode: 'off',
    stayInDrawingMode: false,
    drawingsHidden: false,
    drawingsLocked: false,
    drawingsCount: 0,
    selectedDrawingIds: [],

    replay: {
      active: false,
      playing: false,
      index: 0,
      total: 0,
      speed: 1
    },

    alerts: [],
    savedLayouts: [],
    indicatorTemplates: [],

    watchlists: INITIAL_WATCHLISTS,
    activeWatchlistId: 'crypto-spot',
    watchlistQuotes: {},

    activeRightPanel: defaultRightPanel,
    isIndicatorModalOpen: false,
    isSymbolSearchOpen: false,
    symbolSearchMode: 'switch',
    symbolSearchInitialQuery: '',
    isIntervalModalOpen: false,
    intervalInitialQuery: '',
    isAboutOpen: false,
    isShortcutsOpen: false,
    isGoToDateOpen: false,
    isLayoutsModalOpen: false,
    editingIndicatorId: null,
    editingDrawingId: null,
    toasts: [],

    pushToast: (message: string, variant: AppToast['variant'] = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      set(state => ({ toasts: [...state.toasts.slice(-3), { id, message, variant }] }));
      setTimeout(() => {
        set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
      }, 4500);
    },

    dismissToast: (id: string) => {
      set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
    },

    setGridLayout: (mode: LayoutGridMode) => {
      const count = gridPaneCount(mode);
      const currentPanes = [...get().panes];
      const nextPaneData = { ...get().paneData };
      const addedIds: string[] = [];

      while (currentPanes.length < count) {
        const idx = currentPanes.length;
        const paneId = `pane-${idx + 1}`;
        const template = currentPanes[0];
        const sym = get().syncSymbol
          ? template.symbol
          : DEFAULT_MULTI_SYMBOLS[idx % DEFAULT_MULTI_SYMBOLS.length];
        currentPanes.push({
          id: paneId,
          symbol: sym,
          interval: template.interval,
          chartType: template.chartType,
          scaleMode: 'normal',
          invertScale: false,
          indicators: [createDefaultVolumeIndicator()],
          compareOverlays: []
        });
        nextPaneData[paneId] = { ...defaultRuntime };
        addedIds.push(paneId);
      }

      const trimmed = currentPanes.slice(0, count);
      const nextActive = trimmed.some(p => p.id === get().activePaneId) ? get().activePaneId : trimmed[0].id;

      set({
        gridLayout: mode,
        panes: trimmed,
        paneData: nextPaneData,
        activePaneId: nextActive,
        ...syncActivePaneMirrors({ panes: trimmed, activePaneId: nextActive, paneData: nextPaneData })
      });

      addedIds.forEach(pid => {
        get().loadChartData(pid);
      });
    },

    setActivePaneId: (paneId: string) => {
      set(state => ({
        activePaneId: paneId,
        ...syncActivePaneMirrors({ panes: state.panes, activePaneId: paneId, paneData: state.paneData })
      }));
    },

    toggleSyncOption: (key) => {
      set(state => ({ [key]: !state[key] } as any));
    },

    setSymbol: async (rawSymbol: string, targetPaneId?: string) => {
      const symbol = rawSymbol.trim().toUpperCase();
      const { syncSymbol, panes, activePaneId } = get();
      const targetId = targetPaneId || activePaneId;

      if (syncSymbol) {
        const nextPanes = panes.map(p => ({ ...p, symbol }));
        set(state => ({
          panes: nextPanes,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: state.paneData })
        }));
        await Promise.all(nextPanes.map(p => get().loadChartData(p.id)));
      } else {
        const nextPanes = panes.map(p => (p.id === targetId ? { ...p, symbol } : p));
        set(state => ({
          panes: nextPanes,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: state.paneData })
        }));
        await get().loadChartData(targetId);
      }

      if (targetId === activePaneId) {
        const url = new URL(window.location.href);
        url.searchParams.set('symbol', symbol);
        window.history.replaceState({}, '', url.toString());
      }
    },

    setInterval: async (interval: Timeframe, targetPaneId?: string) => {
      const { syncInterval, panes, activePaneId } = get();
      const targetId = targetPaneId || activePaneId;

      if (syncInterval) {
        const nextPanes = panes.map(p => ({ ...p, interval }));
        set(state => ({
          panes: nextPanes,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: state.paneData })
        }));
        await Promise.all(nextPanes.map(p => get().loadChartData(p.id)));
      } else {
        const nextPanes = panes.map(p => (p.id === targetId ? { ...p, interval } : p));
        set(state => ({
          panes: nextPanes,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: state.paneData })
        }));
        await get().loadChartData(targetId);
      }

      if (targetId === activePaneId) {
        const url = new URL(window.location.href);
        url.searchParams.set('interval', interval);
        window.history.replaceState({}, '', url.toString());
      }
    },

    setRange: async (range: RangePreset) => {
      updateActivePane(p => ({ ...p, range }));
    },

    setChartType: (chartType: ChartType) => {
      updateActivePane(p => ({ ...p, chartType }));
      const url = new URL(window.location.href);
      url.searchParams.set('chartType', chartType);
      window.history.replaceState({}, '', url.toString());
    },

    setScaleMode: (scaleMode: ScaleMode) => updateActivePane(p => ({ ...p, scaleMode })),
    toggleInvertScale: () => updateActivePane(p => ({ ...p, invertScale: !p.invertScale })),

    setTheme: (theme: Theme) => {
      applyThemeToDocument(theme);
      set({ theme });
    },

    toggleTheme: () => {
      const next: Theme = get().theme === 'dark' ? 'light' : 'dark';
      applyThemeToDocument(next);
      set({ theme: next });
    },

    setWsConnected: (wsConnected: boolean, paneId?: string) => {
      const targetId = paneId || get().activePaneId;
      set(state => {
        const cur = state.paneData[targetId] || defaultRuntime;
        const nextPaneData = { ...state.paneData, [targetId]: { ...cur, wsConnected } };
        return {
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    applyLiveTick: (tick: Bar, paneId?: string) => {
      const targetId = paneId || get().activePaneId;
      const pane = get().panes.find(p => p.id === targetId);
      const sym = pane?.symbol;

      // Monitor price alerts when live ticks arrive
      if (sym) {
        const { alerts } = get();
        let triggeredAny = false;
        const nextAlerts = alerts.map(a => {
          if (a.triggered || a.symbol.toUpperCase() !== sym.toUpperCase()) return a;
          const prevPrice = a.createdPrice;
          const hit =
            a.condition === 'cross_up'
              ? tick.close >= a.targetPrice
              : a.condition === 'cross_down'
                ? tick.close <= a.targetPrice
                : (prevPrice < a.targetPrice && tick.close >= a.targetPrice) ||
                  (prevPrice > a.targetPrice && tick.close <= a.targetPrice) ||
                  tick.close === a.targetPrice;
          if (hit) {
            triggeredAny = true;
            get().pushToast(`Alert Triggered: ${sym} reached ${tick.close}`, 'alert');
            return { ...a, triggered: true, triggeredAt: Date.now() };
          }
          return a;
        });

        if (triggeredAny) {
          set({ alerts: nextAlerts });
          idbSet('alerts', nextAlerts);
        }
      }

      set(state => {
        const cur = state.paneData[targetId] || defaultRuntime;
        if (cur.bars.length === 0) {
          const nextPaneData = { ...state.paneData, [targetId]: { ...cur, lastTick: tick } };
          return {
            paneData: nextPaneData,
            ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
          };
        }
        const updatedBars = [...cur.bars];
        const last = updatedBars[updatedBars.length - 1];
        if (last.time === tick.time) {
          updatedBars[updatedBars.length - 1] = tick;
        } else if (tick.time > last.time) {
          updatedBars.push(tick);
        }
        const nextPaneData = { ...state.paneData, [targetId]: { ...cur, lastTick: tick, bars: updatedBars } };
        return {
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    loadChartData: async (paneId?: string) => {
      const targetId = paneId || get().activePaneId;
      const pane = get().panes.find(p => p.id === targetId);
      if (!pane) return;

      const token = (activeFetchTokens.get(targetId) || 0) + 1;
      activeFetchTokens.set(targetId, token);

      set(state => {
        const cur = state.paneData[targetId] || defaultRuntime;
        const nextPaneData = {
          ...state.paneData,
          [targetId]: {
            ...cur,
            bars: [],
            prependCounter: 0,
            lastPrependCount: 0,
            hasMoreOlderHistory: true,
            isLoadingOlderHistory: false,
            lastTick: null,
            computedIndicatorPlots: {},
            isLoading: true,
            errorMessage: null
          }
        };
        return {
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });

      try {
        const bars = await dataService.fetchHistory(pane.symbol, pane.interval, pane.range);
        if (activeFetchTokens.get(targetId) !== token) return;
        if (!bars || bars.length === 0) {
          throw new Error('Live Data Unavailable: No bars returned');
        }

        const latestPane = get().panes.find(p => p.id === targetId) || pane;
        const computedPlots: Record<string, Record<string, any[]>> = {};
        await Promise.all(
          latestPane.indicators.map(async (ind) => {
            if (ind.visible) {
              computedPlots[ind.id] = await computeIndicatorAsync(ind.type, bars, ind.params);
            }
          })
        );

        if (activeFetchTokens.get(targetId) !== token) return;

        set(state => {
          const cur = state.paneData[targetId] || defaultRuntime;
          const nextPaneData = {
            ...state.paneData,
            [targetId]: {
              ...cur,
              bars,
              historyVersion: (cur.historyVersion || 0) + 1,
              lastTick: bars[bars.length - 1],
              isLoading: false,
              errorMessage: null,
              computedIndicatorPlots: computedPlots
            }
          };

          const replayUpdate =
            targetId === state.activePaneId
              ? {
                  replay: {
                    ...state.replay,
                    active: false,
                    playing: false,
                    total: bars.length,
                    index: bars.length
                  }
                }
              : {};

          return {
            paneData: nextPaneData,
            ...replayUpdate,
            ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
          };
        });
      } catch (err: any) {
        if (activeFetchTokens.get(targetId) !== token) return;
        console.error('Data loading error:', err);
        set(state => {
          const cur = state.paneData[targetId] || defaultRuntime;
          const nextPaneData = {
            ...state.paneData,
            [targetId]: {
              ...cur,
              isLoading: false,
              errorMessage: err.message || 'Live Data Unavailable'
            }
          };
          return {
            paneData: nextPaneData,
            ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
          };
        });
      }
    },

    loadOlderHistory: async (paneId?: string) => {
      const targetId = paneId || get().activePaneId;
      const pane = get().panes.find(p => p.id === targetId);
      const curRuntime = get().paneData[targetId];
      if (!pane || !curRuntime || curRuntime.isLoading || curRuntime.isLoadingOlderHistory || !curRuntime.hasMoreOlderHistory) {
        return;
      }
      if (curRuntime.bars.length === 0) return;

      const oldestTime = curRuntime.bars[0].time;
      const expectedToken = activeFetchTokens.get(targetId);

      set(state => ({
        paneData: {
          ...state.paneData,
          [targetId]: { ...state.paneData[targetId], isLoadingOlderHistory: true }
        }
      }));

      try {
        const olderBars = await dataService.fetchOlderHistory(pane.symbol, pane.interval, oldestTime);
        if (activeFetchTokens.get(targetId) !== expectedToken) return;

        const latestRuntime = get().paneData[targetId];
        if (!latestRuntime) return;

        if (!olderBars || olderBars.length === 0) {
          set(state => ({
            paneData: {
              ...state.paneData,
              [targetId]: {
                ...state.paneData[targetId],
                hasMoreOlderHistory: false,
                isLoadingOlderHistory: false
              }
            }
          }));
          return;
        }

        const merged = normalizeAndDedupeBars([...olderBars, ...latestRuntime.bars]);
        const addedCount = merged.length - latestRuntime.bars.length;
        if (addedCount <= 0) {
          set(state => ({
            paneData: {
              ...state.paneData,
              [targetId]: {
                ...state.paneData[targetId],
                hasMoreOlderHistory: false,
                isLoadingOlderHistory: false
              }
            }
          }));
          return;
        }

        const latestPane = get().panes.find(p => p.id === targetId) || pane;
        const computedPlots: Record<string, Record<string, any[]>> = {};
        await Promise.all(
          latestPane.indicators.map(async (ind) => {
            if (ind.visible) {
              computedPlots[ind.id] = await computeIndicatorAsync(ind.type, merged, ind.params);
            }
          })
        );

        if (activeFetchTokens.get(targetId) !== expectedToken) return;

        set(state => {
          const cur = state.paneData[targetId] || defaultRuntime;
          const nextPaneData = {
            ...state.paneData,
            [targetId]: {
              ...cur,
              bars: merged,
              prependCounter: (cur.prependCounter || 0) + 1,
              lastPrependCount: addedCount,
              isLoadingOlderHistory: false,
              computedIndicatorPlots: computedPlots
            }
          };
          return {
            paneData: nextPaneData,
            ...syncActivePaneMirrors({ panes: state.panes, activePaneId: state.activePaneId, paneData: nextPaneData })
          };
        });
      } catch {
        set(state => ({
          paneData: {
            ...state.paneData,
            [targetId]: { ...state.paneData[targetId], isLoadingOlderHistory: false }
          }
        }));
      }
    },

    refreshWatchlistQuotes: async () => {
      const active = get().watchlists.find(w => w.id === get().activeWatchlistId);
      if (!active) return;
      const syms = active.items.map(i => i.symbol);
      const quotes = await dataService.fetchWatchlistQuotes(syms);
      if (Object.keys(quotes).length > 0) {
        set(state => ({ watchlistQuotes: { ...state.watchlistQuotes, ...quotes } }));
      }
    },

    setActiveWatchlistId: (id: string) => set({ activeWatchlistId: id }),

    addSymbolToWatchlist: (symbol: string, name?: string) => {
      const clean = symbol.trim().toUpperCase();
      if (!clean) return;
      set(state => ({
        watchlists: state.watchlists.map(wl => {
          if (wl.id !== state.activeWatchlistId) return wl;
          if (wl.items.some(i => i.symbol.toUpperCase() === clean)) return wl;
          return {
            ...wl,
            items: [{ symbol: clean, name: name || clean }, ...wl.items]
          };
        })
      }));
      get().pushToast(`Added ${clean} to watchlist`, 'success');
    },

    addIndicator: async (indicatorId: string) => {
      const def = INDICATOR_REGISTRY[indicatorId];
      if (!def) return;

      const activeId = get().activePaneId;
      const activeBars = get().paneData[activeId]?.bars || [];
      const instanceId = `${indicatorId}_${Date.now()}`;
      const newConfig: IndicatorConfig = {
        id: instanceId,
        type: indicatorId,
        name: def.name,
        pane: def.pane,
        visible: true,
        params: { ...def.defaultParams },
        styles: { ...def.defaultStyles }
      };

      const plotData = activeBars.length > 0
        ? await computeIndicatorAsync(indicatorId, activeBars, newConfig.params)
        : {};

      set(state => {
        const nextPanes = state.panes.map(p =>
          p.id === activeId ? { ...p, indicators: [...p.indicators, newConfig] } : p
        );
        const curRuntime = state.paneData[activeId] || defaultRuntime;
        const nextPaneData = {
          ...state.paneData,
          [activeId]: {
            ...curRuntime,
            computedIndicatorPlots: {
              ...curRuntime.computedIndicatorPlots,
              [instanceId]: plotData
            }
          }
        };
        return {
          panes: nextPanes,
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    removeIndicator: (instanceId: string) => {
      const activeId = get().activePaneId;
      set(state => {
        const nextPanes = state.panes.map(p =>
          p.id === activeId ? { ...p, indicators: p.indicators.filter(i => i.id !== instanceId) } : p
        );
        const curRuntime = state.paneData[activeId] || defaultRuntime;
        const nextPlots = { ...curRuntime.computedIndicatorPlots };
        delete nextPlots[instanceId];
        const nextPaneData = {
          ...state.paneData,
          [activeId]: { ...curRuntime, computedIndicatorPlots: nextPlots }
        };
        return {
          panes: nextPanes,
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    updateIndicatorParams: async (
      instanceId: string,
      params: Record<string, any>,
      styles?: Record<string, any>
    ) => {
      const activeId = get().activePaneId;
      const pane = get().panes.find(p => p.id === activeId);
      const curTarget = pane?.indicators.find(i => i.id === instanceId);
      if (!curTarget) return;

      const updatedInd: IndicatorConfig = {
        ...curTarget,
        params: { ...curTarget.params, ...params },
        ...(styles ? { styles: { ...curTarget.styles, ...styles } } : {})
      };

      const activeBars = get().paneData[activeId]?.bars || [];
      const plotData = activeBars.length > 0
        ? await computeIndicatorAsync(updatedInd.type, activeBars, updatedInd.params)
        : {};

      set(state => {
        const nextPanes = state.panes.map(p =>
          p.id === activeId
            ? { ...p, indicators: p.indicators.map(i => (i.id === instanceId ? updatedInd : i)) }
            : p
        );
        const curRuntime = state.paneData[activeId] || defaultRuntime;
        const nextPaneData = {
          ...state.paneData,
          [activeId]: {
            ...curRuntime,
            computedIndicatorPlots: {
              ...curRuntime.computedIndicatorPlots,
              [instanceId]: plotData
            }
          }
        };
        return {
          panes: nextPanes,
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    toggleIndicatorVisibility: async (instanceId: string) => {
      const activeId = get().activePaneId;
      const pane = get().panes.find(p => p.id === activeId);
      const ind = pane?.indicators.find(i => i.id === instanceId);
      if (!ind) return;

      const nextVisible = !ind.visible;
      const curRuntime = get().paneData[activeId] || defaultRuntime;
      let nextPlot = curRuntime.computedIndicatorPlots[instanceId];
      if (nextVisible && !nextPlot && curRuntime.bars.length > 0) {
        nextPlot = await computeIndicatorAsync(ind.type, curRuntime.bars, ind.params);
      }

      set(state => {
        const nextPanes = state.panes.map(p =>
          p.id === activeId
            ? {
                ...p,
                indicators: p.indicators.map(i => (i.id === instanceId ? { ...i, visible: nextVisible } : i))
              }
            : p
        );
        const runtime = state.paneData[activeId] || defaultRuntime;
        const nextPaneData = {
          ...state.paneData,
          [activeId]: {
            ...runtime,
            computedIndicatorPlots: {
              ...runtime.computedIndicatorPlots,
              ...(nextPlot ? { [instanceId]: nextPlot } : {})
            }
          }
        };
        return {
          panes: nextPanes,
          paneData: nextPaneData,
          ...syncActivePaneMirrors({ panes: nextPanes, activePaneId: state.activePaneId, paneData: nextPaneData })
        };
      });
    },

    addCompareLayer: (symbol: string, mode: CompareLayerMode = 'percentage', chartType: ChartType = 'line') => {
      const clean = symbol.trim().toUpperCase();
      updateActivePane(p => {
        if (clean === p.symbol.toUpperCase()) return p;
        const filtered = p.compareOverlays.filter(o => o.symbol !== clean);
        const color = OVERLAY_PALETTE[filtered.length % OVERLAY_PALETTE.length];
        const nextOverlay: CompareOverlay = { symbol: clean, mode, chartType, visible: true, color };
        return { ...p, compareOverlays: [...filtered, nextOverlay] };
      });
      get().pushToast(
        `Added ${clean} as ${mode === 'overlay' ? 'Left Axis' : 'Compare %'} (${chartType})`,
        'success'
      );
    },

    updateCompareOverlay: (symbol, patch) => {
      const clean = symbol.trim().toUpperCase();
      updateActivePane(p => ({
        ...p,
        compareOverlays: p.compareOverlays.map(o =>
          o.symbol.toUpperCase() === clean ? { ...o, ...patch } : o
        )
      }));
    },

    addCompareSymbol: (symbol: string) => {
      get().addCompareLayer(symbol, 'percentage');
    },

    removeCompareSymbol: (symbol: string) => {
      updateActivePane(p => ({
        ...p,
        compareOverlays: p.compareOverlays.filter(o => o.symbol !== symbol)
      }));
    },

    setActiveDrawingTool: (tool: string | null) => set({ activeDrawingTool: tool }),
    setMagnetMode: (mode: 'off' | 'weak' | 'strong') => set({ magnetMode: mode }),
    setStayInDrawingMode: (stay: boolean) => set({ stayInDrawingMode: stay }),
    setDrawingsHidden: (drawingsHidden: boolean) => set({ drawingsHidden }),
    setDrawingsLocked: (drawingsLocked: boolean) => set({ drawingsLocked }),
    setDrawingsCount: (count: number) => set({ drawingsCount: count }),
    setSelectedDrawingIds: (selectedDrawingIds: string[]) => set({ selectedDrawingIds }),

    // Replay
    startReplay: () => {
      const activeBars = get().paneData[get().activePaneId]?.bars || [];
      const startIndex = Math.max(0, activeBars.length - 100);
      set({
        replay: {
          active: true,
          playing: false,
          index: startIndex,
          total: activeBars.length,
          speed: 1
        }
      });
    },

    stopReplay: () => {
      const len = (get().paneData[get().activePaneId]?.bars || []).length;
      set({
        replay: {
          active: false,
          playing: false,
          index: len,
          total: len,
          speed: 1
        }
      });
    },

    stepReplayForward: () => {
      const { index, total } = get().replay;
      if (index < total) {
        set({ replay: { ...get().replay, index: index + 1 } });
      }
    },

    togglePlayReplay: () => {
      set(state => ({
        replay: { ...state.replay, playing: !state.replay.playing }
      }));
    },

    setReplaySpeed: (speed: number) => {
      set(state => ({
        replay: { ...state.replay, speed }
      }));
    },

    // Persistence & Alerts
    initPersistence: async () => {
      const [alerts, savedLayouts, indicatorTemplates] = await Promise.all([
        idbGet<PriceAlert[]>('alerts', []),
        idbGet<SavedWorkspaceLayout[]>('saved_layouts', []),
        idbGet<IndicatorTemplate[]>('indicator_templates', [])
      ]);
      set({ alerts, savedLayouts, indicatorTemplates });
    },

    addAlert: (sym: string, targetPrice: number, condition: PriceAlert['condition'] = 'crossing', note?: string) => {
      const currentBars = get().paneData[get().activePaneId]?.bars || [];
      const currentClose = currentBars.length > 0 ? currentBars[currentBars.length - 1].close : targetPrice;
      const alert: PriceAlert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        symbol: sym,
        targetPrice,
        condition,
        createdPrice: currentClose,
        createdAt: Date.now(),
        triggered: false,
        note
      };
      const next = [alert, ...get().alerts];
      set({ alerts: next });
      idbSet('alerts', next);
      get().pushToast(`Alert set for ${sym} @ ${targetPrice}`, 'success');
    },

    removeAlert: (id: string) => {
      const next = get().alerts.filter(a => a.id !== id);
      set({ alerts: next });
      idbSet('alerts', next);
    },

    clearTriggeredAlerts: () => {
      const next = get().alerts.filter(a => !a.triggered);
      set({ alerts: next });
      idbSet('alerts', next);
    },

    saveNamedLayout: async (name: string) => {
      const cleanName = name.trim() || `Layout ${new Date().toLocaleTimeString()}`;
      const { gridLayout, panes, syncCrosshair, syncSymbol, syncInterval, syncTime, savedLayouts } = get();
      const layout: SavedWorkspaceLayout = {
        id: `layout_${Date.now()}`,
        name: cleanName,
        updatedAt: Date.now(),
        grid: gridLayout,
        panes,
        syncCrosshair,
        syncSymbol,
        syncInterval,
        syncTime
      };
      const next = [layout, ...savedLayouts.filter(l => l.name !== cleanName)];
      set({ savedLayouts: next });
      await idbSet('saved_layouts', next);
      get().pushToast(`Saved layout "${cleanName}"`, 'success');
    },

    loadNamedLayout: async (id: string) => {
      const layout = get().savedLayouts.find(l => l.id === id);
      if (!layout) return;
      const nextPaneData: Record<string, PaneRuntimeData> = {};
      layout.panes.forEach(p => {
        nextPaneData[p.id] = { ...defaultRuntime };
      });
      const activeId = layout.panes[0]?.id || 'pane-1';
      set({
        gridLayout: layout.grid,
        panes: layout.panes,
        paneData: nextPaneData,
        activePaneId: activeId,
        syncCrosshair: layout.syncCrosshair,
        syncSymbol: layout.syncSymbol,
        syncInterval: layout.syncInterval,
        syncTime: layout.syncTime,
        ...syncActivePaneMirrors({ panes: layout.panes, activePaneId: activeId, paneData: nextPaneData })
      });
      await Promise.all(layout.panes.map(p => get().loadChartData(p.id)));
      get().pushToast(`Loaded layout "${layout.name}"`, 'success');
    },

    deleteNamedLayout: async (id: string) => {
      const next = get().savedLayouts.filter(l => l.id !== id);
      set({ savedLayouts: next });
      await idbSet('saved_layouts', next);
    },

    saveIndicatorTemplate: async (name: string) => {
      const cleanName = name.trim() || `Template ${new Date().toLocaleTimeString()}`;
      const tpl: IndicatorTemplate = {
        id: `tpl_${Date.now()}`,
        name: cleanName,
        updatedAt: Date.now(),
        indicators: get().indicators
      };
      const next = [tpl, ...get().indicatorTemplates.filter(t => t.name !== cleanName)];
      set({ indicatorTemplates: next });
      await idbSet('indicator_templates', next);
      get().pushToast(`Saved indicator template "${cleanName}"`, 'success');
    },

    applyIndicatorTemplate: async (id: string) => {
      const tpl = get().indicatorTemplates.find(t => t.id === id);
      if (!tpl) return;
      const cloned = tpl.indicators.map(i => ({ ...i, id: `${i.type}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}` }));
      updateActivePane(p => ({ ...p, indicators: cloned }));
      await get().loadChartData(get().activePaneId);
      get().pushToast(`Applied indicator template "${tpl.name}"`, 'success');
    },

    deleteIndicatorTemplate: async (id: string) => {
      const next = get().indicatorTemplates.filter(t => t.id !== id);
      set({ indicatorTemplates: next });
      await idbSet('indicator_templates', next);
    },

    setActiveRightPanel: (panel) => set({ activeRightPanel: panel }),
    setIndicatorModalOpen: (open) => set({ isIndicatorModalOpen: open }),
    openSymbolSearch: (mode: 'switch' | 'compare' = 'switch', initialQuery = '') =>
      set({ isSymbolSearchOpen: true, symbolSearchMode: mode, symbolSearchInitialQuery: initialQuery }),
    appendSymbolSearchQuery: (char: string) =>
      set(state => ({ symbolSearchInitialQuery: `${state.symbolSearchInitialQuery || ''}${char}` })),
    setSymbolSearchOpen: (open) => set({ isSymbolSearchOpen: open, ...(open ? {} : { symbolSearchInitialQuery: '' }) }),
    openIntervalModal: (initialQuery = '') =>
      set({ isIntervalModalOpen: true, intervalInitialQuery: initialQuery }),
    appendIntervalQuery: (char: string) =>
      set(state => ({ intervalInitialQuery: `${state.intervalInitialQuery || ''}${char}` })),
    setIntervalModalOpen: (open) => set({ isIntervalModalOpen: open, ...(open ? {} : { intervalInitialQuery: '' }) }),
    setAboutOpen: (open) => set({ isAboutOpen: open }),
    setShortcutsOpen: (open) => set({ isShortcutsOpen: open }),
    setGoToDateOpen: (open) => set({ isGoToDateOpen: open }),
    setLayoutsModalOpen: (open) => set({ isLayoutsModalOpen: open }),
    setEditingIndicatorId: (id) => set({ editingIndicatorId: id }),
    setEditingDrawingId: (id) => set({ editingDrawingId: id }),

    saveLayoutToJSON: () => {
      const { gridLayout, panes, theme, syncCrosshair, syncInterval, syncSymbol, syncTime } = get();
      const active = panes.find(p => p.id === get().activePaneId) || panes[0];
      return JSON.stringify(
        {
          version: 2,
          theme,
          gridLayout,
          panes,
          syncCrosshair,
          syncInterval,
          syncSymbol,
          syncTime,
          symbol: active.symbol,
          interval: active.interval,
          chartType: active.chartType,
          scaleMode: active.scaleMode,
          indicators: active.indicators,
          compareOverlays: active.compareOverlays,
          exportedAt: new Date().toISOString()
        },
        null,
        2
      );
    },

    loadLayoutFromJSON: (jsonStr: string) => {
      try {
        const layout = JSON.parse(jsonStr);
        if (layout.theme === 'dark' || layout.theme === 'light') {
          get().setTheme(layout.theme);
        }
        if (Array.isArray(layout.panes) && layout.panes.length > 0) {
          const nextPaneData: Record<string, PaneRuntimeData> = {};
          layout.panes.forEach((p: ChartPaneConfig) => {
            nextPaneData[p.id] = { ...defaultRuntime };
          });
          const activeId = layout.panes[0].id;
          set({
            gridLayout: layout.gridLayout || '1',
            panes: layout.panes,
            paneData: nextPaneData,
            activePaneId: activeId,
            ...syncActivePaneMirrors({ panes: layout.panes, activePaneId: activeId, paneData: nextPaneData })
          });
          layout.panes.forEach((p: ChartPaneConfig) => get().loadChartData(p.id));
          return true;
        }
        if (layout.symbol) {
          updateActivePane(p => ({
            ...p,
            symbol: layout.symbol || p.symbol,
            interval: layout.interval || p.interval,
            chartType: layout.chartType || p.chartType,
            scaleMode: layout.scaleMode || p.scaleMode,
            indicators: Array.isArray(layout.indicators) ? layout.indicators : p.indicators
          }));
          get().loadChartData(get().activePaneId);
          return true;
        }
        return false;
      } catch (e) {
        console.error('Failed to parse layout JSON:', e);
        return false;
      }
    }
  };
});
