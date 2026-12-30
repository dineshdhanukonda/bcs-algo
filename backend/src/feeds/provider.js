// Feed + execution adapter. Simulated by default; broker adapters plug in here.
const simulated = require('./simulated');

let activeProvider = simulated;
let activeName = 'simulated';
let liveTrading = process.env.LIVE_TRADING === 'true';

const ADAPTERS = {
  kite: require('./kite'),
  upstox: require('./upstox'),
  dhan: require('./dhan')
};

function getFeed() { return activeProvider; }

function status() {
  return {
    provider: activeName,
    live: activeName !== 'simulated',
    liveTrading: liveTrading && activeName !== 'simulated',
    time: new Date().toISOString()
  };
}

async function connect(broker, credentials) {
  const adapter = ADAPTERS[broker];
  if (!adapter) return { ok: false, message: 'unknown broker' };
  const result = await adapter.connect(credentials);
  if (result.ok) {
    activeProvider = adapter;
    activeName = broker;
  }
  return result;
}

module.exports = { getFeed, status, connect };