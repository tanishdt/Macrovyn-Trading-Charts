import { Bar } from '@/types';
import { INDICATOR_REGISTRY } from '@/indicators/registry';

let workerInstance: Worker | null = null;
let jobCounter = 0;

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./indicatorWorker.ts', import.meta.url), { type: 'module' });
    } catch {
      return null;
    }
  }
  return workerInstance;
}

export function computeIndicatorAsync(
  type: string,
  bars: Bar[],
  params: Record<string, any>
): Promise<Record<string, any[]>> {
  const def = INDICATOR_REGISTRY[type];
  if (!def) {
    return Promise.reject(new Error(`Unknown indicator: ${type}`));
  }

  // Fast path for small datasets (< 800 bars) or when Worker is unavailable (tests)
  const worker = bars.length >= 800 ? getWorker() : null;
  if (!worker) {
    return Promise.resolve(def.calculate(bars, params));
  }

  return new Promise((resolve) => {
    const id = ++jobCounter;
    const handleMessage = (ev: MessageEvent) => {
      if (ev.data?.id !== id) return;
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      if (ev.data.status === 'success') {
        resolve(ev.data.result);
      } else {
        resolve(def.calculate(bars, params));
      }
    };

    const handleError = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      resolve(def.calculate(bars, params));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ id, type, bars, params });
  });
}
