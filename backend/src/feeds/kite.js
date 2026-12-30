// Zerodha Kite Connect v3 adapter.
// Docs: https://kite.trade/docs/connect/v3/
// Requires api_key + api_secret + a daily access_token (Kite's OAuth flow).
const BASE = 'https://api.kite.trade';
let creds = null;

async function connect(credentials) {
  creds = credentials;
  if (!credentials?.api_key || !credentials?.access_token) {
    return { ok: false, message: 'Kite needs api_key and access_token. Generate the access token daily via the Kite login flow, or use the request_token exchange endpoint.' };
  }
  try {
    const r = await fetch(`${BASE}/user/profile`, { headers: { 'X-Kite-Version': '3', Authorization: `token ${credentials.api_key}:${credentials.access_token}` } });
    if (!r.ok) return { ok: false, message: 'Kite auth failed: ' + r.status + ' — check api_key/access_token' };
    return { ok: true, message: 'Kite connected — live NSE/BSE data available' };
  } catch (e) { return { ok: false, message: 'Kite connection error: ' + e.message }; }
}

const IDX = { 'NIFTY 50': 'NSE:NIFTY 50', 'BANKNIFTY': 'NSE:NIFTY BANK' };

async function quote(symbol) {
  if (!creds) return null;
  const key = IDX[symbol] || 'NSE:' + symbol;
  const r = await fetch(`${BASE}/quote?i=${encodeURIComponent(key)}`, { headers: { 'X-Kite-Version': '3', Authorization: `token ${creds.api_key}:${creds.access_token}` } });
  const j = await r.json();
  const q = j.data && j.data[key];
  return q ? { price: q.last_price, chg: q.net_change, dayHigh: q.ohlc.high, dayLow: q.ohlc.low } : null;
}

async function placeOrder({ symbol, side, qty }) {
  if (!creds) return { error: 'kite not connected' };
  const key = IDX[symbol] || 'NSE:' + symbol;
  const r = await fetch(`${BASE}/orders/regular`, {
    method: 'POST',
    headers: { 'X-Kite-Version': '3', Authorization: `token ${creds.api_key}:${creds.access_token}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ tradingsymbol: key.split(':')[1], exchange: 'NSE', transaction_type: side, order_type: 'MARKET', quantity: String(qty), product: 'MIS' })
  });
  const j = await r.json();
  return j.data ? { order: { id: j.data.order_id, price: 0, live: true } } : { error: j.message || 'order failed' };
}

module.exports = { name: 'kite', connect, quote, placeOrder, live: true, candles: null, orderflow: null };