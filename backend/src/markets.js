const UNIVERSE = {
  'India Indices': [
    { symbol: 'NIFTY 50', base: 24500, vol: 0.004 },
    { symbol: 'BANKNIFTY', base: 52200, vol: 0.005 },
    { symbol: 'SENSEX', base: 80800, vol: 0.004 },
    { symbol: 'INDIA VIX', base: 14.2, vol: 0.02 }
  ],
  'India Stocks': [
    { symbol: 'RELIANCE', base: 2950, vol: 0.006 },
    { symbol: 'TCS', base: 4100, vol: 0.005 },
    { symbol: 'INFY', base: 1880, vol: 0.006 },
    { symbol: 'HDFCBANK', base: 1640, vol: 0.005 },
    { symbol: 'ICICIBANK', base: 1240, vol: 0.005 },
    { symbol: 'SBIN', base: 830, vol: 0.007 }
  ],
  'India F&O (paper)': [
    { symbol: 'NIFTY FUT', base: 24580, vol: 0.004 },
    { symbol: 'BANKNIFTY FUT', base: 52350, vol: 0.005 },
    { symbol: 'NIFTY 24500 CE', base: 180, vol: 0.05 },
    { symbol: 'NIFTY 24500 PE', base: 165, vol: 0.05 }
  ],
  'US Markets': [
    { symbol: 'S&P 500', base: 5900, vol: 0.003 },
    { symbol: 'NASDAQ', base: 19400, vol: 0.004 },
    { symbol: 'AAPL', base: 245, vol: 0.006 },
    { symbol: 'NVDA', base: 140, vol: 0.012 },
    { symbol: 'TSLA', base: 420, vol: 0.011 }
  ],
  'Global': [
    { symbol: 'DAX', base: 19500, vol: 0.004 },
    { symbol: 'NIKKEI', base: 39000, vol: 0.005 },
    { symbol: 'BTC-USD', base: 97000, vol: 0.012 },
    { symbol: 'GOLD', base: 2650, vol: 0.004 },
    { symbol: 'CRUDE', base: 73, vol: 0.009 }
  ]
};

const FLAT = Object.values(UNIVERSE).flat();
const bySymbol = Object.fromEntries(FLAT.map(s => [s.symbol, s]));

module.exports = { UNIVERSE, FLAT, bySymbol };