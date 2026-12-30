const engine = require('../engine');

module.exports = {
  name: 'simulated',
  async connect() { return { ok: true, message: 'simulated feed active' }; },
  quote: (symbol) => engine.quote(symbol),
  candles: (symbol, tf, n) => {
    const st = engine.state[symbol];
    return st && st.candles[tf] ? st.candles[tf].slice(-n) : [];
  },
  orderflow: (symbol) => engine.orderflow(symbol),
  placeOrder: null, // paper broker handles execution in simulated mode
  live: false
};