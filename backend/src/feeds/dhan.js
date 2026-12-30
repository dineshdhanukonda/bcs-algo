// Dhan HQ API v2 adapter — https://dhanhq.co/docs/v2
const BASE = 'https://api.dhan.co/v2';
let creds = null;

async function connect(credentials) {
  creds = credentials;
  if (!credentials?.access_token || !credentials?.client_id) return { ok: false, message: 'Dhan needs client_id and access_token from web.dhan.co → DhanHQ API.' };
  try {
    const r = await fetch(`${BASE}/fundlimit`, { headers: { 'access-token': credentials.access_token, 'client-id': credentials.client_id } });
    if (!r.ok) return { ok: false, message: 'Dhan auth failed: ' + r.status };
    return { ok: true, message: 'Dhan connected — live data available' };
  } catch (e) { return { ok: false, message: 'Dhan connection error: ' + e.message }; }
}

async function quote(symbol) {
  if (!creds) return null;
  const r = await fetch(`${BASE}/marketfeed/ltp`, {
    method: 'POST',
    headers: { 'access-token': creds.access_token, 'client-id': creds.client_id, 'Content-Type': 'application/json' },
    body: JSON.stringify({ NSE_EQ: [symbol] })
  });
  const j = await r.json();
  const q = j.data && j.data.NSE_EQ && j.data.NSE_EQ[symbol];
  return q ? { price: q.last_price, chg: 0 } : null;
}

async function placeOrder({ symbol, side, qty }) {
  if (!creds) return { error: 'dhan not connected' };
  const r = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { 'access-token': creds.access_token, 'client-id': creds.client_id, 'Content-Type': 'application/json' },
    body: JSON.stringify({ dhanClientId: creds.client_id, transactionType: side, exchangeSegment: 'NSE_EQ', productType: 'INTRA', orderType: 'MARKET', validity: 'DAY', tradingSymbol: symbol, securityId: symbol, quantity: qty })
  });
  const j = await r.json();
  return j.orderId ? { order: { id: j.orderId, price: 0, live: true } } : { error: j.remarks || 'order failed' };
}

module.exports = { name: 'dhan', connect, quote, placeOrder, live: true, candles: null, orderflow: null };