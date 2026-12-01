import { describe, it, expect } from 'vitest';
import {
  isExpression,
  extractSymbolsFromExpression,
  tokenize,
  toPostfix,
  evaluatePostfix,
  evaluateExpressionBars
} from '../src/utils/expressionParser';
import { Bar } from '../src/types';

describe('Spread & Math Expression Parser', () => {
  it('identifies arithmetic expression strings', () => {
    expect(isExpression('GC=F / SI=F')).toBe(true);
    expect(isExpression('^TNX - ^IRX')).toBe(true);
    expect(isExpression('(AAPL + MSFT) / 2')).toBe(true);
    expect(isExpression('RELIANCE.NS')).toBe(false);
    expect(isExpression('BTCUSDT')).toBe(false);
  });

  it('extracts underlying tickers cleanly', () => {
    const syms = extractSymbolsFromExpression('GC=F / SI=F');
    expect(syms).toEqual(['GC=F', 'SI=F']);

    const spreadSyms = extractSymbolsFromExpression('(USDINR=X * DX-Y.NYB) - 50');
    expect(spreadSyms).toContain('USDINR=X');
    expect(spreadSyms).toContain('DX-Y.NYB');
  });

  it('tokenizes and converts infix to postfix properly', () => {
    const tokens = tokenize('A + B * C');
    const postfix = toPostfix(tokens);
    const postValues = postfix.map(t => t.value);
    expect(postValues).toEqual(['A', 'B', 'C', '*', '+']);
  });

  it('evaluates postfix math with operator precedence', () => {
    const tokens = tokenize('(A + B) / 2');
    const postfix = toPostfix(tokens);
    const result = evaluatePostfix(postfix, { A: 10, B: 20 });
    expect(result).toBe(15);
  });

  it('evaluates aligned multi-asset bars for Gold/Silver spread ratio', () => {
    const goldBars: Bar[] = [
      { time: 1000, open: 2000, high: 2010, low: 1990, close: 2000 },
      { time: 2000, open: 2050, high: 2060, low: 2040, close: 2050 }
    ];
    const silverBars: Bar[] = [
      { time: 1000, open: 25, high: 26, low: 24, close: 25 },
      { time: 2000, open: 25, high: 26, low: 24, close: 25 }
    ];

    const ratioBars = evaluateExpressionBars('GC=F / SI=F', {
      'GC=F': goldBars,
      'SI=F': silverBars
    });

    expect(ratioBars.length).toBe(2);
    expect(ratioBars[0].close).toBe(80); // 2000 / 25
    expect(ratioBars[1].close).toBe(82); // 2050 / 25
  });

  it('preserves high precision on low-ratio expressions like XAUUSDT/BTCUSDT and DOGEUSDT/BTCUSDT', () => {
    const xauBars: Bar[] = [
      { time: 1700000000, open: 3650, high: 3680, low: 3610, close: 3660 }
    ];
    const btcBars: Bar[] = [
      { time: 1700000000, open: 61000, high: 61500, low: 60500, close: 61000 }
    ];
    const dogeBars: Bar[] = [
      { time: 1700000000, open: 0.059, high: 0.061, low: 0.058, close: 0.0591 }
    ];

    const xauBtc = evaluateExpressionBars('XAUUSDT/BTCUSDT', {
      XAUUSDT: xauBars,
      BTCUSDT: btcBars
    });
    expect(xauBtc.length).toBe(1);
    expect(xauBtc[0].close).toBeCloseTo(3660 / 61000, 8);

    const dogeBtc = evaluateExpressionBars('DOGEUSDT/BTCUSDT', {
      DOGEUSDT: dogeBars,
      BTCUSDT: btcBars
    });
    expect(dogeBtc.length).toBe(1);
    expect(dogeBtc[0].close).toBeGreaterThan(0);
    expect(dogeBtc[0].close).toBeCloseTo(0.0591 / 61000, 10);
  });

  it('aligns cross-source daily bars by UTC date when exact timestamps differ', () => {
    // e.g. Crypto midnight UTC vs COMEX/Yahoo intraday daily anchor on the same calendar day
    const day1Midnight = Date.UTC(2026, 9, 1, 0, 0, 0) / 1000;
    const day1Comex = Date.UTC(2026, 9, 1, 4, 0, 0) / 1000;
    const day2Midnight = Date.UTC(2026, 9, 2, 0, 0, 0) / 1000;
    const day2Comex = Date.UTC(2026, 9, 2, 4, 0, 0) / 1000;

    const aligned = evaluateExpressionBars('GC=F / BTCUSDT', {
      'GC=F': [
        { time: day1Comex, open: 3600, high: 3650, low: 3580, close: 3620 },
        { time: day2Comex, open: 3620, high: 3660, low: 3600, close: 3640 }
      ],
      BTCUSDT: [
        { time: day1Midnight, open: 60000, high: 61000, low: 59000, close: 60000 },
        { time: day2Midnight, open: 60000, high: 61500, low: 59500, close: 60500 }
      ]
    });

    expect(aligned.length).toBe(2);
    expect(aligned[0].close).toBeCloseTo(3620 / 60000, 8);
    expect(aligned[1].close).toBeCloseTo(3640 / 60500, 8);
  });
});
