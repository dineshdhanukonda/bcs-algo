const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const { UNIVERSE } = require('./src/markets');
const engine = require('./src/engine');
const broker = require('./src/broker/paperBroker');
const { runPipeline } = require('./src/agents/researchAgents');
const { runScalping } = require('./src/agents/scalpingAgents');
const autoTrader = require('./autoTrader');
const feeds = require('./src/feeds/provider');

const app = express();
const PORT = process.env.PORT || 5000;
const START = Date.now();
let mongo = null, redis = null, journal = [];

async function connect() {
  try {
    const mc = new MongoClient(process.env.MONGO_URL || 'mongodb://mongo:27017');
    await mc.connect(); mongo = mc.db('bcsalgo'); console.log('mongo connected');
  } catch (e) { console.log('mongo unavailable:', e.message); }
  try {
    redis = createClient({ url: process.env.REDIS_URL || 'redis://redis:6379' });
    redis.on('error', () => {}); await redis.connect(); console.log('redis connected');
  } catch (e) { console.log('redis unavailable:', e.message); }
}

app.use(express.json());

app.get('/health', (req, res) => res.json({
  status: 'ok', service: 'bcs-algo-backend', version: '3.0.0',
  uptime: (Date.now() - START) / 1000, mongo: !!mongo, redis: !!redis,
  feed: feeds.status(), paperTrading: !feeds.status().liveTrading, time: new Date().toISOString()
}));

app.get('/api/universe', (req, res) => res.json(UNIVERSE));

app.get('/api/feed/status', (req, res) => res.json(feeds.status()));

app.post('/api/broker/connect', async (req, res) => {
  const { broker: b, credentials } = req.body;
  const r = await feeds.connect(b, credentials || {});
  res.json(r);
});

app.get('/api/broker/upstox/login-url', (req, res) => {
  const upstox = require('./src/feeds/upstox');
  const { api_key, redirect_uri } = req.query;
  res.json({ url: upstox.loginUrl(api_key, redirect_uri || 'https://bcs-algo.34-131-84-148.sslip.io/#/brokers') });
});

app.get('/api/quote/:symbol', async (req, res) => {
  const f = feeds.getFeed();
  if (f.live) { try { const q = await f.quote(req.params.symbol); if (q) return res.json(q); } catch {} }
  res.json(engine.quote(req.params.symbol));
});

app.get('/api/candles/:symbol', async (req, res) => {
  const tf = req.query.tf || '5m';
  const n = Math.min(400, parseInt(req.query.n) || 200);
  const f = feeds.getFeed();
  if (f.live && f.candles) { try { const c = await f.candles(req.params.symbol, tf, n); if (c?.length) return res.json({ candles: c }); } catch {} }
  const st = engine.state[req.params.symbol];
  res.json({ symbol: req.params.symbol, tf, candles: st && st.candles[tf] ? st.candles[tf].slice(-n) : [] });
});

app.get('/api/orderflow/:symbol', (req, res) => res.json(engine.orderflow(req.params.symbol)));

app.post('/api/agents/research/:ticker', (req, res) => res.json(runPipeline(req.params.ticker)));
app.get('/api/agents/scalping', (req, res) => res.json(runScalping()));

app.get('/api/portfolio', (req, res) => res.json(broker.portfolio()));
app.get('/api/orders', (req, res) => res.json(broker.account.orders.slice(0, 50)));

app.post('/api/orders', async (req, res) => {
  const f = feeds.getFeed();
  if (feeds.status().liveTrading && f.placeOrder) {
    try {
      const r = await f.placeOrder(req.body);
      autoTrader.log(`LIVE ${req.body.side} ${req.body.qty} ${req.body.symbol} via ${feeds.status().provider}`);
      return res.status(r.error ? 400 : 201).json(r);
    } catch (e) { return res.status(500).json({ error: 'live order failed: ' + e.message }); }
  }
  const r = broker.place(req.body);
  if (r.error) return res.status(400).json(r);
  autoTrader.log(`MANUAL ${r.order.side} ${r.order.qty} ${r.order.symbol} @ ${r.order.price}`);
  res.status(201).json(r);
});

app.get('/api/autotrader', (req, res) => res.json(autoTrader.status()));
app.post('/api/autotrader', (req, res) => {
  autoTrader.state.enabled = !!req.body.enabled;
  autoTrader.log(autoTrader.state.enabled ? 'ENGINE STARTED' : 'ENGINE STOPPED');
  res.json(autoTrader.status());
});

app.get('/api/journal', async (req, res) => {
  try { if (mongo) return res.json(await mongo.collection('journal').find().sort({ ts: -1 }).limit(50).toArray()); } catch {}
  res.json(journal);
});
app.post('/api/journal', async (req, res) => {
  const e = { ...req.body, ts: new Date() };
  try { if (mongo) await mongo.collection('journal').insertOne(e); } catch {}
  journal = [e, ...journal].slice(0, 50); res.json(journal);
});
app.get('/broker/callback', (req, res) => {
  const code = req.query.code || '';
  const err = req.query.error || '';
  res.send(`<!doctype html><html><body style="background:#0b0f14;color:#e6edf3;font-family:monospace;padding:40px">
  <h2>Broker Authorization</h2>
  ${err ? `<p style="color:#ff5c6c">Error: ${err}</p>` : `
  <p>Copy this code and paste it into the Brokers tab - code field:</p>
  <div style="background:#121821;border:1px solid #2ee6a8;padding:16px;font-size:18px;word-break:break-all;user-select:all">${code}</div>
  <p style="color:#8b98a9">Then enter api_key + api_secret and click Connect &amp; validate.</p>`}
  <p><a style="color:#4da3ff" href="https://bcs-algo.34-131-84-148.sslip.io/#/brokers">&lt;- back to BCS·ALGO</a></p>
  </body></html>`);
});

connect().then(() => app.listen(PORT, () => console.log('bcs-algo v3 backend on :' + PORT)));