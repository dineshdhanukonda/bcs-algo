const { indicators } = require('./src/engine');
const { runScalping } = require('./src/agents/scalpingAgents');
const broker = require('./src/broker/paperBroker');

const state = {
  enabled: false,
  log: [],
  ticks: 0,
  strategies: [
    { name: 'Nifty 50 scalp confluence (≥3 agents)', on: true },
    { name: 'VWAP mean-reversion (paper)', on: true },
    { name: 'Momentum continuation (paper)', on: false },
    { name: 'F&O options scalp (paper, simulated premium)', on: false }
  ],
  note: 'Paper execution only. The engine runs real logic on a simulated feed. Swap the feed adapter for live broker data (Kite/Upstox/Dhan) to go live — and always validate with SEBI-compliant risk limits first.'
};

function log(line) {
  state.log.unshift(`[${new Date().toLocaleTimeString('en-IN')}] ${line}`);
  if (state.log.length > 60) state.log.pop();
}

function loop() {
  if (!state.enabled) return;
  state.ticks++;
  try {
    const scalp = runScalping();
    const votes = scalp.agents.filter(a => a.signal !== 'NO TRADE');
    const buys = votes.filter(v => v.signal === 'BUY').length;
    const sells = votes.filter(v => v.signal === 'SELL').length;

    if (buys >= 3) {
      const r = broker.place({ symbol: 'NIFTY 50', side: 'BUY', qty: 50, strategy: 'auto: scalp confluence' });
      if (!r.error) log(`AUTO BUY 50 NIFTY 50 @ ${r.order.price} — ${buys} agents confirm`);
    } else if (sells >= 3) {
      const r = broker.place({ symbol: 'NIFTY 50', side: 'SELL', qty: 50, strategy: 'auto: scalp confluence' });
      if (!r.error) log(`AUTO SELL 50 NIFTY 50 @ ${r.order.price} — ${sells} agents confirm`);
    } else if (state.ticks % 10 === 0) {
      log(`scan ${state.ticks}: no confluence (B${buys}/S${sells}) — NO TRADE, capital protected`);
    }

    // exit rule: flatten if paper P&L on position exceeds ±0.6%
    const pf = broker.portfolio();
    pf.positions.forEach(p => {
      const move = (p.ltp - p.avg) / p.avg;
      if ((p.qty > 0 && Math.abs(move) > 0.006) || (p.qty < 0 && Math.abs(move) > 0.006)) {
        const side = p.qty > 0 ? 'SELL' : 'BUY';
        const r = broker.place({ symbol: p.symbol, side, qty: Math.abs(p.qty), strategy: 'auto: exit' });
        if (!r.error) log(`AUTO ${side} ${Math.abs(p.qty)} ${p.symbol} @ ${r.order.price} — exit rule (${(move * 100).toFixed(2)}%)`);
      }
    });
  } catch (e) { log('engine error: ' + e.message); }
}
setInterval(loop, 8000);

function status() {
  return { ...state, portfolio: broker.portfolio() };
}

module.exports = { state, status, log };