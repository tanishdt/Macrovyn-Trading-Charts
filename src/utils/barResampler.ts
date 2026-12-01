import { Bar } from '@/types';

/**
 * Ensures bars are finite, sorted in strictly ascending timestamp order,
 * and deduplicated (later entry wins on identical timestamps).
 */
export function normalizeAndDedupeBars(bars: Bar[]): Bar[] {
  if (bars.length === 0) return [];
  const byTime = new Map<number, Bar>();

  for (const b of bars) {
    if (
      !isFinite(b.time) ||
      !isFinite(b.open) ||
      !isFinite(b.high) ||
      !isFinite(b.low) ||
      !isFinite(b.close)
    ) {
      continue;
    }
    const t = Math.floor(b.time);
    byTime.set(t, {
      time: t,
      open: b.open,
      high: Math.max(b.open, b.high, b.low, b.close),
      low: Math.min(b.open, b.high, b.low, b.close),
      close: b.close,
      volume: b.volume && isFinite(b.volume) ? b.volume : 0
    });
  }

  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

/**
 * Resamples lower-timeframe OHLCV bars into '2h', '4h', '1W', or '1M' UTC buckets.
 */
export function resampleBars(bars: Bar[], targetInterval: '2h' | '4h' | '1W' | '1M'): Bar[] {
  const clean = normalizeAndDedupeBars(bars);
  if (clean.length === 0) return [];

  const getBucketStart = (ts: number): number => {
    if (targetInterval === '2h') return Math.floor(ts / 7200) * 7200;
    if (targetInterval === '4h') return Math.floor(ts / 14400) * 14400;

    const d = new Date(ts * 1000);
    if (targetInterval === '1M') {
      return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000);
    }

    // Weekly bucket anchored to Monday 00:00 UTC
    const day = d.getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = day === 0 ? -6 : 1 - day;
    return Math.floor(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diffToMonday) / 1000
    );
  };

  const buckets = new Map<number, Bar>();
  for (const b of clean) {
    const key = getBucketStart(b.time);
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        time: key,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume || 0
      });
    } else {
      existing.high = Math.max(existing.high, b.high);
      existing.low = Math.min(existing.low, b.low);
      existing.close = b.close;
      existing.volume = (existing.volume || 0) + (b.volume || 0);
    }
  }

  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}
