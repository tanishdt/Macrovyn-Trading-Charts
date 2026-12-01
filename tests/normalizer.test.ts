import { describe, it, expect } from 'vitest';
import { BinanceProvider } from '../src/data/BinanceProvider';
import { FredProvider } from '../src/data/FredProvider';
import { getSymbolInfo, getPricePrecision, formatPrice } from '../src/data/universe';

describe('Data Normalizers & Provider Routing', () => {
  it('correctly maps Binance symbols and intervals', () => {
    const bp = new BinanceProvider();
    expect(bp.supports('BTCUSDT')).toBe(true);
    expect(bp.supports('ETHBTC')).toBe(true);
    expect(bp.supports('PAXGUSDT')).toBe(true);
    expect(bp.supports('ETHUSDT / BTCUSDT')).toBe(false);
    expect(bp.supports('RELIANCE.NS')).toBe(false);
    expect(bp.supports('FRED:DGS10')).toBe(false);
  });

  it('correctly identifies official central bank feeds', () => {
    const fp = new FredProvider();
    expect(fp.supports('FRED:DGS10')).toBe(true);
    expect(fp.supports('ECB:EURUSD')).toBe(true);
    expect(fp.supports('BTCUSDT')).toBe(false);
  });

  it('correctly recognizes symbol universe metadata', () => {
    const btc = getSymbolInfo('BTCUSDT');
    expect(btc.category).toBe('crypto');
    expect(btc.exchange).toBe('Binance');

    const reliance = getSymbolInfo('RELIANCE.NS');
    expect(reliance.category).toBe('equity-in');
    expect(reliance.exchange).toBe('NSE (Proxy)');

    const dxy = getSymbolInfo('DX-Y.NYB');
    expect(dxy.category).toBe('forex');

    const spread = getSymbolInfo('GC=F / SI=F');
    expect(spread.category).toBe('expression');
  });

  it('chooses accurate price precision across magnitudes', () => {
    expect(getPricePrecision(65000)).toBe(2);
    expect(getPricePrecision(0.1452)).toBe(4);
    expect(getPricePrecision(0.00001234)).toBe(8);
    expect(formatPrice(0.1452)).toContain('0.1452');
  });
});
