const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');

const app = express();
const PORT = process.env.PORT || 5000;
const START = Date.now();

let mongo = null;
let redis = null;
let memorySignals = [];

async function connect() {
  try {
    const mc = new MongoClient(process.env.MONGO_URL || 'mongodb://mongo:27017');
    await mc.connect();
    mongo = mc.db('bcsalgo');
    console.log('mongo connected');
  } catch (e) { console.log('mongo unavailable:', e.message); }
  try {
    redis = createClient({ url: process.env.REDIS_URL || 'redis://redis:6379' });
    redis.on('error', () => {});
    await redis.connect();
    console.log('redis connected');
  } catch (e) { console.log('redis unavailable:', e.message); }
}

app.use(express.json());

app.get('/health', (req, res) => res.json({
  status: 'ok',
  service: 'bcs-algo-backend',
  uptime: (Date.now() - START) / 1000,
  mongo: !!mongo,
  redis: !!redis,
  time: new Date().toISOString()
}));

app.get('/api/signals', async (req, res) => {
  try {
    if (mongo) return res.json(await mongo.collection('signals').find().sort({ ts: -1 }).limit(20).toArray());
  } catch {}
  res.json(memorySignals);
});

app.post('/api/signals', async (req, res) => {
  const sig = { symbol: req.body.symbol, side: req.body.side, price: req.body.price, reason: req.body.reason || 'bot', ts: new Date() };
  try { if (mongo) await mongo.collection('signals').insertOne(sig); } catch {}
  memorySignals = [sig, ...memorySignals].slice(0, 20);
  res.status(201).json(sig);
});

app.get('/api/prices', async (req, res) => {
  try {
    if (redis) {
      const raw = await redis.get('prices');
      if (raw) return res.json(JSON.parse(raw));
    }
  } catch {}
  res.json({});
});

app.post('/api/prices', async (req, res) => {
  try { if (redis) await redis.set('prices', JSON.stringify(req.body)); } catch {}
  res.json({ ok: true });
});

app.get('/api/bot', async (req, res) => {
  try {
    if (redis) {
      const raw = await redis.get('bot_status');
      if (raw) return res.json(JSON.parse(raw));
    }
  } catch {}
  res.json({ mode: 'starting', ticks: 0, lastTick: null });
});

connect().then(() => app.listen(PORT, () => console.log('backend on :' + PORT)));