const { quote } = require('../engine');

const account = { cash: 100000, start: 100000, positions: {}, orders: [] };

function place({ symbol, side, qty, strategy = 'manual' }) {
  const q = quote(symbol);
  if (!q.price || !qty || qty <= 0) return { error: 'invalid order' };
  const value = q.price * qty;
  if (side === 'BUY' && value > account.cash) return { error: 'insufficient paper cash' };

  const pos = account.positions[symbol] || { symbol, qty: 0, avg: 0 };
  if (side === 'BUY') {
    pos.avg = (pos.avg * pos.qty + q.price * qty) / (pos.qty + qty);
    pos.qty += qty; account.cash -= value;
  } else {
    pos.qty -= qty; account.cash += value;
    if (pos.qty === 0) pos.avg = 0;
  }
  if (pos.qty === 0) delete account.positions[symbol];
  else account.positions[symbol] = pos;

  const order = { id: account.orders.length + 1, symbol, side, qty, price: q.price, strategy, ts: Date.now() };
  account.orders.unshift(order);
  if (account.orders.length > 200) account.orders.pop();
  return { order };
}

function portfolio() {
  let equity = account.cash;
  const positions = Object.values(account.positions).map(p => {
    const q = quote(p.symbol);
    equity += q.price * p.qty;
    return { symbol: p.symbol, qty: p.qty, avg: +p.avg.toFixed(2), ltp: q.price, pnl: +((q.price - p.avg) * p.qty).toFixed(2) };
  });
  return { cash: +account.cash.toFixed(2), equity: +equity.toFixed(2), pnl: +(equity - account.start).toFixed(2), positions };
}

module.exports = { place, portfolio, account };