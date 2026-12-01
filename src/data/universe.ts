import { SymbolInfo } from '@/types';

export const MACROVYN_UNIVERSE: SymbolInfo[] = [
  // --- Major Crypto Assets (Direct Free Exchange: Binance Public REST & WebSocket + Pre-2017 BTC Backfill) ---
  { symbol: 'BTCUSDT', name: 'Bitcoin / USDT', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Complete BTC History (2010-Present) + Live WebSocket' },
  { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', category: 'crypto', exchange: 'Bitstamp / Binance', currency: 'USD', description: 'Complete BTC History (2010-Present) + Live Stream' },
  { symbol: 'ETHUSDT', name: 'Ethereum / USDT', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'ETHUSD', name: 'Ethereum / US Dollar', category: 'crypto', exchange: 'Binance / Yahoo', currency: 'USD', description: 'Ethereum Dollar Pair & Live Stream' },
  { symbol: 'SOLUSDT', name: 'Solana', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'SOLUSD', name: 'Solana / US Dollar', category: 'crypto', exchange: 'Binance / Yahoo', currency: 'USD', description: 'Solana Dollar Pair & Live Stream' },
  { symbol: 'BNBUSDT', name: 'BNB', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'XRPUSDT', name: 'XRP', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'ADAUSDT', name: 'Cardano', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'AVAXUSDT', name: 'Avalanche', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'LINKUSDT', name: 'Chainlink', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'SUIUSDT', name: 'Sui', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'TONUSDT', name: 'Toncoin', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'DOTUSDT', name: 'Polkadot', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'NEARUSDT', name: 'NEAR Protocol', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'ARBUSDT', name: 'Arbitrum', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'OPUSDT', name: 'Optimism', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'UNIUSDT', name: 'Uniswap', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'AAVEUSDT', name: 'Aave', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'LTCUSDT', name: 'Litecoin', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'BCHUSDT', name: 'Bitcoin Cash', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'PEPEUSDT', name: 'Pepe', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Direct Binance Spot & Live WebSocket Stream' },
  { symbol: 'PAXGUSDT', name: 'Paxos Gold (Spot Gold)', category: 'crypto', exchange: 'Binance', currency: 'USDT', description: 'Tokenized 1 oz Physical Gold on Binance' },
  { symbol: 'XAUUSDT', name: 'Gold Perpetual (Binance Futures)', category: 'crypto', exchange: 'Binance Futures', currency: 'USDT', description: 'Live Gold/USDT Perpetual Futures on Binance' },
  { symbol: 'XAGUSDT', name: 'Silver Perpetual (Binance Futures)', category: 'crypto', exchange: 'Binance Futures', currency: 'USDT', description: 'Live Silver/USDT Perpetual Futures on Binance' },
  { symbol: 'ETHBTC', name: 'Ethereum / Bitcoin', category: 'crypto', exchange: 'Binance', currency: 'BTC', description: 'Direct Binance ETH/BTC Exchange Pair' },
  { symbol: 'SOLBTC', name: 'Solana / Bitcoin', category: 'crypto', exchange: 'Binance', currency: 'BTC', description: 'Direct Binance SOL/BTC Exchange Pair' },

  // --- Crypto & Exchange Ratio Spreads ---
  { symbol: 'ETHUSDT / BTCUSDT', name: 'ETH / BTC Synthetic Ratio', category: 'expression', exchange: 'Binance Spread', currency: 'Ratio', description: 'Ethereum to Bitcoin Live Ratio' },
  { symbol: 'XAUUSDT / BTCUSDT', name: 'Gold / Bitcoin Ratio', category: 'expression', exchange: 'Binance Spread', currency: 'BTC', description: 'Gold Perpetual Divided by Bitcoin Live Ratio' },
  { symbol: 'SOLUSDT / ETHUSDT', name: 'SOL / ETH Synthetic Ratio', category: 'expression', exchange: 'Binance Spread', currency: 'Ratio', description: 'Solana to Ethereum Live Ratio' },
  { symbol: 'BTCUSDT / PAXGUSDT', name: 'BTC / Gold Ratio', category: 'expression', exchange: 'Binance Spread', currency: 'Oz Gold', description: 'Bitcoin Priced in Ounces of Gold' },

  // --- Official Central Bank & Macro Series (FRED & ECB) ---
  { symbol: 'FRED:DGS10', name: 'US 10Y Treasury Yield (Official FRED)', category: 'macro', exchange: 'FRED', currency: '%', description: 'Federal Reserve Bank of St. Louis Official Daily Yield' },
  { symbol: 'FRED:DGS2', name: 'US 2Y Treasury Yield (Official FRED)', category: 'macro', exchange: 'FRED', currency: '%', description: 'Federal Reserve Bank of St. Louis Daily 2Y Yield' },
  { symbol: 'FRED:FEDFUNDS', name: 'Fed Funds Effective Rate (Official FRED)', category: 'macro', exchange: 'FRED', currency: '%', description: 'Federal Reserve Overnight Policy Rate' },
  { symbol: 'FRED:CPIAUCSL', name: 'US CPI Inflation Index (Official FRED)', category: 'macro', exchange: 'FRED', currency: 'Index', description: 'US Headline CPI Urban Consumers' },
  { symbol: 'FRED:WALCL', name: 'Fed Balance Sheet Assets (Official FRED)', category: 'macro', exchange: 'FRED', currency: 'M$', description: 'Federal Reserve Total Assets' },
  { symbol: 'FRED:T10Y2Y', name: 'US 10Y-2Y Yield Curve Spread (FRED)', category: 'macro', exchange: 'FRED', currency: '%', description: 'Official 10-Year minus 2-Year Treasury Spread' },
  { symbol: 'FRED:M2SL', name: 'US M2 Money Supply (Official FRED)', category: 'macro', exchange: 'FRED', currency: 'B$', description: 'US M2 Broad Monetary Aggregate' },
  { symbol: 'FRED:DEXINUS', name: 'USD / INR Official Fed H.10 Rate', category: 'macro', exchange: 'FRED', currency: 'INR', description: 'Federal Reserve Official Daily INR Exchange Rate' },
  { symbol: 'ECB:EURUSD', name: 'EUR / USD Official ECB Reference', category: 'forex', exchange: 'ECB', currency: 'USD', description: 'European Central Bank Daily Official FX Rate' },
  { symbol: 'ECB:EURINR', name: 'EUR / INR Official ECB Reference', category: 'forex', exchange: 'ECB', currency: 'INR', description: 'European Central Bank Official INR Reference Rate' },

  // --- Experimental Market Proxy Feeds (Indian & Global Equities / Indices / Commodities) ---
  { symbol: '^NSEI', name: 'Nifty 50', category: 'index', exchange: 'NSE (Proxy)', currency: 'INR', description: 'National Stock Exchange Benchmark (Delayed Proxy)' },
  { symbol: '^BSESN', name: 'BSE Sensex', category: 'index', exchange: 'BSE (Proxy)', currency: 'INR', description: 'Bombay Stock Exchange Index (Delayed Proxy)' },
  { symbol: '^NSEBANK', name: 'Nifty Bank', category: 'index', exchange: 'NSE (Proxy)', currency: 'INR', description: 'Indian Banking Sector Index (Delayed Proxy)' },
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR', description: 'Energy, Retail & Digital (Delayed Proxy)' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR', description: 'Global IT Services (Delayed Proxy)' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR', description: 'Indian Private Bank (Delayed Proxy)' },
  { symbol: 'INFY.NS', name: 'Infosys', category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR', description: 'IT Consulting & Services (Delayed Proxy)' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR', description: 'Public Sector Bank (Delayed Proxy)' },
  { symbol: '^GSPC', name: 'S&P 500', category: 'index', exchange: 'CBOE (Proxy)', currency: 'USD', description: 'US Large-Cap Equity Index (Delayed Proxy)' },
  { symbol: '^IXIC', name: 'Nasdaq Composite', category: 'index', exchange: 'NASDAQ (Proxy)', currency: 'USD', description: 'US Tech Index (Delayed Proxy)' },
  { symbol: 'AAPL', name: 'Apple Inc.', category: 'equity-us', exchange: 'NASDAQ (Proxy)', currency: 'USD', description: 'Consumer Technology (Delayed Proxy)' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', category: 'equity-us', exchange: 'NASDAQ (Proxy)', currency: 'USD', description: 'Enterprise Cloud & AI (Delayed Proxy)' },
  { symbol: 'NVDA', name: 'Nvidia Corp.', category: 'equity-us', exchange: 'NASDAQ (Proxy)', currency: 'USD', description: 'AI & Compute Hardware (Delayed Proxy)' },
  { symbol: 'GC=F', name: 'Gold Futures', category: 'commodity', exchange: 'COMEX (Proxy)', currency: 'USD', description: 'Gold Continuous Contract (Delayed Proxy)' },
  { symbol: 'SI=F', name: 'Silver Futures', category: 'commodity', exchange: 'COMEX (Proxy)', currency: 'USD', description: 'Silver Continuous Contract (Delayed Proxy)' },
  { symbol: 'CL=F', name: 'Crude Oil WTI', category: 'commodity', exchange: 'NYMEX (Proxy)', currency: 'USD', description: 'WTI Crude Oil (Delayed Proxy)' },
  { symbol: 'USDINR=X', name: 'USD / INR', category: 'forex', exchange: 'CCY (Proxy)', currency: 'INR', description: 'US Dollar to INR (Delayed Proxy)' },
  { symbol: 'DX-Y.NYB', name: 'US Dollar Index (DXY)', category: 'forex', exchange: 'ICE (Proxy)', currency: 'USD', description: 'Trade-Weighted Dollar Index (Delayed Proxy)' },
  { symbol: 'GC=F / SI=F', name: 'Gold / Silver Ratio', category: 'expression', exchange: 'Spread (Proxy)', currency: 'Ratio', description: 'Gold to Silver Price Ratio' }
];

export function findSymbols(query: string): SymbolInfo[] {
  const q = query.trim().toUpperCase();
  if (!q) return MACROVYN_UNIVERSE;
  return MACROVYN_UNIVERSE.filter(item => {
    return (
      item.symbol.toUpperCase().includes(q) ||
      item.name.toUpperCase().includes(q) ||
      (item.exchange && item.exchange.toUpperCase().includes(q)) ||
      (item.description && item.description.toUpperCase().includes(q))
    );
  });
}

export function getSymbolInfo(symbol: string): SymbolInfo {
  const found = MACROVYN_UNIVERSE.find(s => s.symbol.toUpperCase() === symbol.toUpperCase());
  if (found) return found;

  if (symbol.includes('/') || symbol.includes('+') || symbol.includes('-') || symbol.includes('*')) {
    return { symbol, name: symbol, category: 'expression', exchange: 'Spread', currency: 'Ratio' };
  }
  const upper = symbol.toUpperCase();
  if (
    upper.endsWith('USDT') ||
    upper.endsWith('USDC') ||
    upper.endsWith('FDUSD') ||
    upper.endsWith('BTC') ||
    upper === 'BTCUSD' ||
    upper === 'ETHUSD' ||
    upper === 'SOLUSD' ||
    upper === 'XAUUSD' ||
    upper === 'XAGUSD' ||
    upper === 'PAXGUSD'
  ) {
    return {
      symbol: upper,
      name: upper,
      category: 'crypto',
      exchange: upper.endsWith('USD') ? 'Exchange / Backfill' : 'Binance',
      currency: upper.endsWith('BTC') ? 'BTC' : upper.endsWith('USD') ? 'USD' : 'USDT'
    };
  }
  if (upper.startsWith('FRED:')) {
    return { symbol: upper, name: upper, category: 'macro', exchange: 'FRED', currency: 'Value' };
  }
  if (upper.startsWith('ECB:')) {
    return { symbol: upper, name: upper, category: 'forex', exchange: 'ECB', currency: 'Rate' };
  }
  if (upper.endsWith('.NS') || upper.endsWith('.BO')) {
    return { symbol: upper, name: upper.replace(/\.(NS|BO)$/, ''), category: 'equity-in', exchange: 'NSE (Proxy)', currency: 'INR' };
  }
  return { symbol: upper, name: upper, category: 'equity-us', exchange: 'Proxy', currency: 'USD' };
}

export function getPricePrecision(price: number): number {
  if (!isFinite(price) || price === 0) return 2;
  const abs = Math.abs(price);
  if (abs < 0.0001) return 8;
  if (abs < 0.01) return 6;
  if (abs < 0.1) return 5;
  if (abs < 1) return 4;
  if (abs < 100) return 3;
  return 2;
}

export function formatPrice(price: number): string {
  const digits = getPricePrecision(price);
  return price.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}
