import { Bar } from '@/types';
import { INDICATOR_REGISTRY } from '@/indicators/registry';

self.onmessage = (event: MessageEvent) => {
  const { id, type, bars, params } = event.data;

  try {
    const indicatorDef = INDICATOR_REGISTRY[type];
    if (!indicatorDef) {
      throw new Error(`Unknown indicator type: ${type}`);
    }

    const result = indicatorDef.calculate(bars, params || indicatorDef.defaultParams);
    self.postMessage({ id, status: 'success', result });
  } catch (err: any) {
    self.postMessage({ id, status: 'error', error: err.message });
  }
};
