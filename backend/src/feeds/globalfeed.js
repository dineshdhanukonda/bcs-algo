// Global market data: XAUUSD, forex, US indices, crypto via Twelve Data (free tier).
// Free API key: https://twelvedata.com/register (800 credits/day, no card needed).
const BASE = 'https://api.twelvedata.com';
let apiKey = process.env.TWELVEDATA_KEY || null;
const cache = {}; // symbol -> { data, ts }

const SYMAP = {
  'GOLD': 'XAU/USD', 'XAUUSD': 'XAU/USD', 'CRUDE': 'WTI/USD', 'BTC-USD': 'BTC/USD',
  'S&P 500': 'SPX', 'NASDAQ': 'IXIC', 'DAX': 'DAX', 'NIKKEI': 'N225',
  'AAPL': 'AAPL', 'NVDA': 'NVDA', 'TSLA': 'TSLA'
};

async function connect(credentials) {
  if (!credentials?.api_key) return { ok: false, message: 'Twelve Data needs a free api_key from twelvedata.com/register' };
  apiKey = credentials.api_key;
  try {
    const r = await fetch(BASE + '/api_usage?apikey=' + apiKey);
    const j = await r.json();
    if (j.code === 401) return { ok: false, message: 'Twelve Data auth failed — check the api_key' };
    return { ok: true, message: 'Global feed connected — XAUUSD, forex, US indices, crypto live' };
  } catch (e) { return { ok: false, message: 'Twelve Data error: ' + e.message }; }
}

async function quote(symbol) {
  if (!apiKey || !SYMAP[symbol]) return null;
  const c = cache[symbol];
  if (c && Date.now() - c.ts < 30000) return c.data; // 30s cache protects free quota
  try {
    const r = await fetch(BASE + '/quote?symbol=' + encodeURIComponent(SYMAP[symbol]) + '&apikey=' + apiKey);
    const j = await r.json();
    if (j.code || !j.close) return null;
    const price = parseFloat(j.close);
    const prev = parseFloat(j.previous_close || j.close);
    const data = { price, chg: +(((price - prev) / prev) * 100).toFixed(2), dayHigh: parseFloat(j.high), dayLow: parseFloat(j.low), prevClose: prev, global: true };
    cache[symbol] = { data, ts: Date.now() };
    return data;
  } catch { return null; }
}

const IV = { '1m': '1min', '5m': '5min', '15m': '15min', '1h': '1h', '1D': '1day' };

async function candles(symbol, tf, n) {
  if (!apiKey || !SYMAP[symbol]) return [];
  const ck = symbol + tf;
  const c = cache[ck];
  if (c && Date.now() - c.ts < 60000) return c.data;
  try {
    const r = await fetch(BASE + '/time_series?symbol=' + encodeURIComponent(SYMAP[symbol]) + '&interval=' + (IV[tf] || '5min') + '&outputsize=' + Math.min(n, 200) + '&apikey=' + apiKey);
    const j = await r.json();
    if (!j.values) return [];
    const data = j.values.map(v => ({
      t: new Date(v.datetime).getTime(),
      o: parseFloat(v.open), h: parseFloat(v.high), l: parseFloat(v.low), c: parseFloat(v.close),
      v: parseFloat(v.volume || 0)
    })).reverse();
    cache[ck] = { data, ts: Date.now() };
    return data;
  } catch { return []; }
}

module.exports = { name: 'twelvedata', connect, quote, candles, SYMAP, live: true };