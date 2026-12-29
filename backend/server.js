const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const { UNIVERSE } = require('./src/markets');
const engine = require('./src/engine');
const broker = require('./src/broker/paperBroker');
const { runPipeline } = require('./src/agents/researchAgents');
const { runScalping } = require('./src/agents/scalpingAgents');
const autoTrader = require('./autoTrader');

const app = express();
const PORT = process.env.PORT || 5000;
const START = Date.now();

let mongo = null, redis = null;
let journal = [];

async function connect() {
  try {
    const mc = new MongoClient(process.env.MONGO_URL || 'mongodb://mongo:27017');
    await mc.connect(); mongo = mc.db('bcsalgo'); console.log('mongo connected');
  } catch (e) { console.log('mongo unavailable:', e.message); }
  try {
    redis = createClient({ url: process.env.REDIS_URL || 'redis://redis:6379' });
    redis.on('error', () => {});
    await redis.connect(); console.log('redis connected');
  } catch (e) { console.log('redis unavailable:', e.message); }
}

app.use(express.json());

app.get('/health', (req, res) => res.json({
  status: 'ok', service: 'bcs-algo-backend', version: '2.0.0',
  uptime: (Date.now() - START) / 1000, mongo: !!mongo, redis: !!redis,
  paperTrading: true, time: new Date().toISOString()
}));

app.get('/api/universe', (req, res) => res.json(UNIVERSE));

app.get('/api/quote/:symbol', (req, res) => res.json(engine.quote(req.params.symbol)));

app.get('/api/candles/:symbol', (req, res) => {
  const tf = req.query.tf || '5m';
  const n = Math.min(400, parseInt(req.query.n) || 150);
  const st = engine.state[req.params.symbol];
  if (!st || !st.candles[tf]) return res.json({ candles: [] });
  res.json({ symbol: req.params.symbol, tf, candles: st.candles[tf].slice(-n) });
});

app.get('/api/orderflow/:symbol', (req, res) => res.json(engine.orderflow(req.params.symbol)));

app.post('/api/agents/research/:ticker', (req, res) => res.json(runPipeline(req.params.ticker)));

app.get('/api/agents/scalping', (req, res) => res.json(runScalping()));

app.get('/api/portfolio', (req, res) => res.json(broker.portfolio()));

app.get('/api/orders', (req, res) => res.json(broker.account.orders.slice(0, 50)));

app.post('/api/orders', (req, res) => {
  const r = broker.place(req.body);
  if (r.error) return res.status(400).json(r);
  autoTrader.log(`MANUAL ${r.order.side} ${r.order.qty} ${r.order.symbol} @ ${r.order.price}`);
  res.status(201).json(r);
});

app.get('/api/autotrader', (req, res) => res.json(autoTrader.status()));

app.post('/api/autotrader', (req, res) => {
  autoTrader.state.enabled = !!req.body.enabled;
  autoTrader.log(autoTrader.state.enabled ? 'ENGINE STARTED (paper mode)' : 'ENGINE STOPPED');
  res.json(autoTrader.status());
});

app.get('/api/journal', async (req, res) => {
  try { if (mongo) return res.json(await mongo.collection('journal').find().sort({ ts: -1 }).limit(50).toArray()); } catch {}
  res.json(journal);
});

app.post('/api/journal', async (req, res) => {
  const e = { ...req.body, ts: new Date() };
  try { if (mongo) await mongo.collection('journal').insertOne(e); } catch {}
  journal = [e, ...journal].slice(0, 50);
  res.json(journal);
});

connect().then(() => app.listen(PORT, () => console.log('bcs-algo backend on :' + PORT)));