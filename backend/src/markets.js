const UNIVERSE = {
  'INDIA INDICES': [
    { symbol: 'NIFTY 50', name: 'Nifty 50', global: false },
    { symbol: 'BANKNIFTY', name: 'Bank Nifty', global: false },
    { symbol: 'SENSEX', name: 'Sensex', global: false },
    { symbol: 'INDIA VIX', name: 'India VIX', global: false }
  ],
  'INDIA STOCKS': [
    { symbol: 'RELIANCE', name: 'Reliance Industries', global: false },
    { symbol: 'TCS', name: 'Tata Consultancy Services', global: false },
    { symbol: 'INFY', name: 'Infosys', global: false },
    { symbol: 'HDFCBANK', name: 'HDFC Bank', global: false },
    { symbol: 'ICICIBANK', name: 'ICICI Bank', global: false },
    { symbol: 'SBIN', name: 'State Bank of India', global: false }
  ],
  'INDIA F&O ': [
    { symbol: 'NIFTY FUT', name: 'Nifty Futures ', global: false },
    { symbol: 'BANKNIFTY FUT', name: 'BankNifty Futures ', global: false },
    { symbol: 'NIFTY 24500 CE', name: 'Nifty CE (paper, simulated premium)', global: false },
    { symbol: 'NIFTY 24500 PE', name: 'Nifty PE (paper, simulated premium)', global: false }
  ],
  'GLOBAL (24H, live with global feed)': [
    { symbol: 'GOLD', name: 'Gold / XAUUSD', global: true },
    { symbol: 'CRUDE', name: 'Crude Oil WTI', global: true },
    { symbol: 'BTC-USD', name: 'Bitcoin / USD', global: true },
    { symbol: 'S&P 500', name: 'S&P 500', global: true },
    { symbol: 'NASDAQ', name: 'NASDAQ Composite', global: true },
    { symbol: 'AAPL', name: 'Apple Inc', global: true },
    { symbol: 'NVDA', name: 'NVIDIA', global: true },
    { symbol: 'TSLA', name: 'Tesla', global: true }
  ]
};
module.exports = { UNIVERSE };