const j = (u, o) => fetch(u, o).then(r => r.json());

export const api = {
  health: () => j('/health'),
  universe: () => j('/api/universe'),
  candles: (sym, tf, n) => j(`/api/candles/${encodeURIComponent(sym)}?tf=${tf}&n=${n || 150}`),
  quote: (sym) => j(`/api/quote/${encodeURIComponent(sym)}`),
  orderflow: (sym) => j(`/api/orderflow/${encodeURIComponent(sym)}`),
  runResearch: (ticker) => j(`/api/agents/research/${encodeURIComponent(ticker)}`, { method: 'POST' }),
  scalping: () => j('/api/agents/scalping'),
  portfolio: () => j('/api/portfolio'),
  orders: () => j('/api/orders'),
  placeOrder: (o) => j('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }),
  autoTrader: () => j('/api/autotrader'),
  toggleAuto: (on) => j('/api/autotrader', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: on }) }),
  journal: () => j('/api/journal'),
  addJournal: (e) => j('/api/journal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e) })
};