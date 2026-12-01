import { Bar, Timeframe, RangePreset, SymbolInfo } from '@/types';

export interface DataProvider {
  name: string;
  supports(symbol: string): boolean;
  fetchHistory(symbol: string, interval: Timeframe, range?: RangePreset): Promise<Bar[]>;
  subscribeLive?(symbol: string, interval: Timeframe, onTick: (bar: Bar) => void): () => void;
}
