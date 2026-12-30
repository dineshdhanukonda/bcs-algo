// Upstox API v2 adapter — https://upstox.com/developer/api-documentation
const BASE = 'https://api.upstox.com/v2';
let creds = null;

async function connect(credentials) {
  creds = credentials;
  if (!credentials?.access_token) return { ok: false, message: 'Upstox needs an OAuth access_token (generate via Upstox login flow).' };
  try {
    const r = await fetch(`${BASE}/user/profile`, { headers: { Authorization: `Bearer ${credentials.access_token}` } });
    if (!r.ok) return { ok: false, message: 'Upstox auth failed: ' + r.status };
    return { ok: true, message: 'Upstox connected — live data available' };
  } catch (e) { return { ok: false, message: 'Upstox connection error: ' + e.message }; }
}

async function quote(symbol) {
  if (!creds) return null;
  const map = { 'NIFTY 50': 'NSE_INDEX|Nifty 50', 'BANKNIFTY': 'NSE_INDEX|Nifty Bank' };
  const key = map[symbol] || 'NSE_EQ|' + symbol;
  const r = await fetch(`${BASE}/market-quote/quotes?instrument_key=${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${creds.access_token}` } });
  const j = await r.json();
  const q = j.data && Object.values(j.data)[0];
  return q ? { price: q.last_price, chg: q.net_change, dayHigh: q.ohlc.high, dayLow: q.ohlc.low } : null;
}

async function placeOrder({ symbol, side, qty }) {
  if (!creds) return { error: 'upstox not connected' };
  const r = await fetch(`${BASE}/order/place`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${creds.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: qty, product: 'I', validity: 'DAY', price: 0, instrument_token: symbol, order_type: 'MARKET', transaction_type: side === 'BUY' ? 'BUY' : 'SELL', disclosed_quantity: 0, trigger_price: 0, is_amo: false })
  });
  const j = await r.json();
  return j.data ? { order: { id: j.data.order_id, price: 0, live: true } } : { error: j.message || 'order failed' };
}

module.exports = { name: 'upstox', connect, quote, placeOrder, live: true, candles: null, orderflow: null };