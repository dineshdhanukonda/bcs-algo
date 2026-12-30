// Upstox API v2 adapter with full OAuth flow.
// Flow: 1) /api/broker/upstox/login-url -> open in browser -> login
//       2) Upstox redirects to redirect_uri with ?code=...
//       3) /api/broker/upstox/session {code} -> exchanges for access_token
const BASE = 'https://api.upstox.com/v2';
let creds = null;
let accessToken = null;

async function connect(credentials) {
  creds = credentials || {};
  // Accept access_token directly, OR api_key+api_secret for the OAuth flow
  if (credentials?.access_token) {
    accessToken = credentials.access_token;
  } else if (credentials?.code && credentials?.api_key && credentials?.api_secret) {
    try {
      const r = await fetch(`${BASE}/login/authorization/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          code: credentials.code,
          client_id: credentials.api_key,
          client_secret: credentials.api_secret,
          redirect_uri: credentials.redirect_uri || 'https://bcs-algo.34-131-84-148.sslip.io/#/brokers',
          grant_type: 'authorization_code'
        })
      });
      const j = await r.json();
      if (!j.access_token) return { ok: false, message: 'token exchange failed: ' + (j.errors?.[0]?.message || JSON.stringify(j)).slice(0, 120) };
      accessToken = j.access_token;
    } catch (e) { return { ok: false, message: 'token exchange error: ' + e.message }; }
  } else {
    return { ok: false, message: 'Provide access_token directly, or api_key + api_secret + code from the login flow.' };
  }
  try {
    const r = await fetch(`${BASE}/user/profile`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!r.ok) return { ok: false, message: 'Upstox auth failed (' + r.status + ') — token expired or invalid. Access tokens expire daily; regenerate via login flow.' };
    return { ok: true, message: 'Upstox connected — LIVE NSE data active' };
  } catch (e) { return { ok: false, message: 'Upstox connection error: ' + e.message }; }
}

function loginUrl(apiKey, redirectUri) {
  return `https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=${encodeURIComponent(apiKey)}&redirect_uri=${encodeURIComponent(redirectUri)}`;
}

const KEYMAP = {
  'NIFTY 50': 'NSE_INDEX|Nifty 50', 'BANKNIFTY': 'NSE_INDEX|Nifty Bank',
  'SENSEX': 'BSE_INDEX|SENSEX', 'INDIA VIX': 'NSE_INDEX|India VIX'
};

async function quote(symbol) {
  if (!accessToken) return null;
  const key = KEYMAP[symbol] || 'NSE_EQ|' + symbol;
  try {
    const r = await fetch(`${BASE}/market-quote/quotes?instrument_key=${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${accessToken}` } });
    const j = await r.json();
    const q = j.data && Object.values(j.data)[0];
    return q ? { price: q.last_price, chg: q.net_change ?? ((q.last_price - q.ohlc.close) / q.ohlc.close * 100), dayHigh: q.ohlc.high, dayLow: q.ohlc.low } : null;
  } catch { return null; }
}

const INTERVAL = { '1m': '1minute', '5m': '5minute', '15m': '15minute', '1h': '30minute', '1D': 'day' };

async function candles(symbol, tf, n) {
  if (!accessToken) return [];
  const key = KEYMAP[symbol] || 'NSE_EQ|' + symbol;
  const iv = INTERVAL[tf] || '5minute';
  const to = new Date(); const from = new Date(Date.now() - 5 * 86400e3);
  const fmt = d => d.toISOString().slice(0, 10);
  try {
    const r = await fetch(`${BASE}/historical-candle/${encodeURIComponent(key)}/${iv}/${fmt(to)}/${fmt(from)}`, { headers: { Authorization: `Bearer ${accessToken}` } });
    const j = await r.json();
    const c = j.data?.candles || [];
    return c.slice(0, n).reverse().map(x => ({ t: new Date(x[0]).getTime(), o: x[1], h: x[2], l: x[3], c: x[4], v: x[5] }));
  } catch { return []; }
}

async function placeOrder({ symbol, side, qty }) {
  if (!accessToken) return { error: 'upstox not connected' };
  const key = KEYMAP[symbol] || 'NSE_EQ|' + symbol;
  const r = await fetch(`${BASE}/order/place`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: qty, product: 'I', validity: 'DAY', price: 0, instrument_token: key, order_type: 'MARKET', transaction_type: side === 'BUY' ? 'BUY' : 'SELL', disclosed_quantity: 0, trigger_price: 0, is_amo: false })
  });
  const j = await r.json();
  return j.data ? { order: { id: j.data.order_id, price: 0, live: true } } : { error: j.errors?.[0]?.message || 'order failed' };
}

module.exports = { name: 'upstox', connect, loginUrl, quote, candles, placeOrder, live: true, orderflow: null };