const simulated = require('./simulated');
const marketHours = require('../markethours');

let activeProvider = simulated;
let activeName = 'simulated';
let globalProvider = null;
let globalName = null;
let liveTrading = process.env.LIVE_TRADING === 'true';

const ADAPTERS = {
  kite: require('./kite'),
  upstox: require('./upstox'),
  dhan: require('./dhan'),
  twelvedata: require('./globalfeed')
};

const GLOBAL_SYMBOLS = ['GOLD', 'XAUUSD', 'CRUDE', 'BTC-USD', 'S&P 500', 'NASDAQ', 'DAX', 'NIKKEI', 'AAPL', 'NVDA', 'TSLA'];

function getFeed() { return activeProvider; }

function isGlobal(symbol) { return GLOBAL_SYMBOLS.includes(symbol); }

function status() {
  return {
    provider: activeName,
    live: activeName !== 'simulated',
    globalProvider: globalName,
    globalLive: !!globalName,
    liveTrading: liveTrading && activeName !== 'simulated',
    market: marketHours.status(),
    time: new Date().toISOString()
  };
}

async function connect(broker, credentials) {
  const adapter = ADAPTERS[broker];
  if (!adapter) return { ok: false, message: 'unknown broker' };
  const result = await adapter.connect(credentials);
  if (result.ok) {
    if (broker === 'twelvedata') { globalProvider = adapter; globalName = broker; }
    else { activeProvider = adapter; activeName = broker; }
  }
  return result;
}

// Smart routing: global symbols -> global feed, Indian symbols -> broker feed, fallback -> simulated
async function quote(symbol) {
  if (isGlobal(symbol) && globalProvider) {
    const q = await globalProvider.quote(symbol);
    if (q) return q;
  }
  if (!isGlobal(symbol) && activeProvider.live) {
    const q = await activeProvider.quote(symbol);
    if (q) return q;
  }
  return simulated.quote(symbol);
}

async function candles(symbol, tf, n) {
  if (isGlobal(symbol) && globalProvider) {
    const c = await globalProvider.candles(symbol, tf, n);
    if (c && c.length) return c;
  }
  if (!isGlobal(symbol) && activeProvider.live) {
    const c = await activeProvider.candles(symbol, tf, n);
    if (c && c.length) return c;
  }
  return simulated.candles(symbol, tf, n);
}

module.exports = { getFeed, status, connect, quote, candles, isGlobal };