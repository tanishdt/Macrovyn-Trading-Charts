import { describe, it, expect } from 'vitest';
import { buildChartAxisOptions } from '@/engine/LwcChartEngine';

describe('Chart Bottom Period/Time Axis Configuration', () => {
  it('enforces visible timeScale, horizontal border line, ticks, and minimum height in dark and light themes', () => {
    for (const theme of ['dark', 'light'] as const) {
      const opts = buildChartAxisOptions(theme);
      expect(opts.timeScale.visible).toBe(true);
      expect(opts.timeScale.borderVisible).toBe(true);
      expect(opts.timeScale.ticksVisible).toBe(true);
      expect(opts.timeScale.minimumHeight).toBeGreaterThanOrEqual(28);
      expect(opts.timeScale.timeVisible).toBe(true);
      expect(opts.timeScale.borderColor).toBeTruthy();
      expect(opts.rightPriceScale.borderColor).toBe(opts.timeScale.borderColor);
    }
  });

  it('uses distinct higher-contrast axis border colors than chart background', () => {
    const darkOpts = buildChartAxisOptions('dark');
    const lightOpts = buildChartAxisOptions('light');
    expect(darkOpts.timeScale.borderColor).not.toBe('#0d1117');
    expect(lightOpts.timeScale.borderColor).not.toBe('#ffffff');
  });
});
