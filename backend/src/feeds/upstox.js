// Upstox API v2 adapter with full OAuth flow.
const BASE = 'https://api.upstox.com/v2';
const DEFAULT_REDIRECT = 'https://bcs-algo.34-131-84-148.sslip.io/broker/callback';
let creds = null;
let accessToken = null;

async function connect(credentials) {
  creds = credentials || {};
  if (credentials?.access_token) {
    accessToken = credentials.access_token;
  } else if (credentials?.code && credentials?.api_key && credentials?.api_secret) {
    try {
      const r = await fetch(BASE + '/login/authorization/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          code: credentials.code,
          client_id: credentials.api_key,
          client_secret: credentials.api_secret,
          redirect_uri: credentials.redirect_uri || DEFAULT_REDIRECT,
          grant_type: 'authorization_code'
        })
      });
      const j = await r.json();
      if (!j.access_token) return { ok: false, message: 'token exchange failed: ' + JSON.stringify(j).slice(0, 140) };
      accessToken = j.access_token;
    } catch (e) { return { ok: false, message: 'token exchange error: ' + e.message }; }
  } else {
    return { ok: false, message: 'Provide access_token directly, or api_key + api_secret + code from the login flow.' };
  }
  try {
    const r = await fetch(BASE + '/user/profile', { headers: { Authorization: 'Bearer ' + accessToken } });
    if (!r.ok) return { ok: false, message: 'Upstox auth failed (' + r.status + ') - token expired or invalid. Access tokens expire daily; regenerate via login flow.' };
    return { ok: true, message: 'Upstox connected - LIVE NSE data active' };
  } catch (e) { return { ok: false, message: 'Upstox connection error: ' + e.message }; }
}

function loginUrl(apiKey, redirectUri) {
  const uri = redirectUri || DEFAULT_REDIRECT;
  return 'https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=' + encodeURIComponent(apiKey) + '&redirect_uri=' + encodeURIComponent(uri);
}

const KEYMAP = {
  'NIFTY 50': 'NSE_INDEX|Nifty 50', 'BANKNIFTY': 'NSE_INDEX|Nifty Bank',
  'SENSEX': 'BSE_INDEX|SENSEX', 'INDIA VIX': 'NSE_INDEX|India VIX'
};

async function quote(symbol) {
  if (!accessToken) return null;
  const key = KEYMAP[symbol] || ('NSE_EQ|' + symbol);
  try {
    const r = await fetch(BASE + '/market-quote/quotes?instrument_key=' + encodeURIComponent(key), { headers: { Authorization: 'Bearer ' + accessToken } });
    const j = await r.json();
    const q = j.data && Object.values(j.data)[0];
    if (!q) return null;
    const prevClose = q.ohlc.close;
    const chgPct = prevClose ? ((q.last_price - prevClose) / prevClose * 100) : 0;
    return { price: q.last_price, chg: +chgPct.toFixed(2), absChange: +(q.last_price - prevClose).toFixed(2), dayHigh: q.ohlc.high, dayLow: q.ohlc.low, prevClose };
  } catch { return null; }
}

async function candles(symbol, tf, n) {
  if (!accessToken) return [];
  const key = KEYMAP[symbol] || ('NSE_EQ|' + symbol);
  const iv = INTERVAL[tf] || '5minute';
  const auth = { Authorization: 'Bearer ' + accessToken };
  try {
    let all = [];
    // 1) today's intraday candles (live session)
    const r1 = await fetch(BASE + '/historical-candle/intraday/' + encodeURIComponent(key) + '/' + iv, { headers: auth });
    const j1 = await r1.json();
    if (j1.data && j1.data.candles) {
      all = j1.data.candles.map(x => ({ t: new Date(x[0]).getTime(), o: x[1], h: x[2], l: x[3], c: x[4], v: x[5] }));
    }
    // 2) backfill previous days if we need more
    if (all.length < n) {
      const to = new Date(); const from = new Date(Date.now() - 5 * 86400e3);
      const fmt = d => d.toISOString().slice(0, 10);
      const r2 = await fetch(BASE + '/historical-candle/' + encodeURIComponent(key) + '/' + iv + '/' + fmt(to) + '/' + fmt(from), { headers: auth });
      const j2 = await r2.json();
      const hist = ((j2.data && j2.data.candles) || []).map(x => ({ t: new Date(x[0]).getTime(), o: x[1], h: x[2], l: x[3], c: x[4], v: x[5] }));
      const seen = new Set(all.map(c => c.t));
      all = all.concat(hist.filter(c => !seen.has(c.t)));
    }
    // 3) merge the live quote into the forming candle so the chart moves in real time
    const q = await quote(symbol);
    all.sort((a, b) => a.t - b.t);
    if (q && all.length) {
      const last = all[all.length - 1];
      const ivMs = { '1m': 60000, '5m': 300000, '15m': 900000, '1h': 1800000, '1D': 86400000 }[tf] || 300000;
      const nowBucket = Math.floor(Date.now() / ivMs) * ivMs;
      if (nowBucket > last.t) {
        all.push({ t: nowBucket, o: q.price, h: q.price, l: q.price, c: q.price, v: 0 });
      } else {
        last.c = q.price;
        last.h = Math.max(last.h, q.price);
        last.l = Math.min(last.l, q.price);
      }
    }
    return all.slice(-n);
  } catch { return []; }
}

async function placeOrder({ symbol, side, qty }) {
  if (!accessToken) return { error: 'upstox not connected' };
  const key = KEYMAP[symbol] || ('NSE_EQ|' + symbol);
  const r = await fetch(BASE + '/order/place', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: qty, product: 'I', validity: 'DAY', price: 0, instrument_token: key, order_type: 'MARKET', transaction_type: side === 'BUY' ? 'BUY' : 'SELL', disclosed_quantity: 0, trigger_price: 0, is_amo: false })
  });
  const j = await r.json();
  return j.data ? { order: { id: j.data.order_id, price: 0, live: true } } : { error: (j.errors && j.errors[0] && j.errors[0].message) || 'order failed' };
}

module.exports = { name: 'upstox', connect, loginUrl, quote, candles, placeOrder, live: true, orderflow: null };