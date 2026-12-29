const { FLAT, bySymbol } = require('./markets');

// ---------- simulated feed (replace with broker adapter for live data) ----------
const state = {};
FLAT.forEach(s => {
  state[s.symbol] = { price: s.base, open: s.base, dayHigh: s.base, dayLow: s.base, vol: s.vol, candles: {} };
});

const TF_MS = { '1m': 60e3, '5m': 300e3, '15m': 900e3, '1h': 3600e3, '1D': 86400e3 };

function seedHistory(sym) {
  const st = state[sym];
  Object.keys(TF_MS).forEach(tf => {
    const arr = [];
    let p = st.price * (1 - st.vol * 6);
    const now = Date.now();
    for (let i = 150; i > 0; i--) {
      const o = p;
      const drift = (Math.random() - 0.5) * 2 * st.vol * (tf === '1D' ? 4 : 1);
      const c = o * (1 + drift);
      const h = Math.max(o, c) * (1 + Math.random() * st.vol * 0.6);
      const l = Math.min(o, c) * (1 - Math.random() * st.vol * 0.6);
      arr.push({ t: now - i * TF_MS[tf], o, h, l, c, v: Math.round(500 + Math.random() * 5000) });
      p = c;
    }
    st.candles[tf] = arr;
  });
}
FLAT.forEach(s => seedHistory(s.symbol));

function tick() {
  const now = Date.now();
  FLAT.forEach(s => {
    const st = state[s.symbol];
    const shock = (Math.random() - 0.5) * 2 * st.vol * 0.35;
    st.price = Math.max(0.05, st.price * (1 + shock));
    st.dayHigh = Math.max(st.dayHigh, st.price);
    st.dayLow = Math.min(st.dayLow, st.price);
    Object.entries(TF_MS).forEach(([tf, ms]) => {
      const arr = st.candles[tf];
      const bucket = Math.floor(now / ms) * ms;
      let last = arr[arr.length - 1];
      if (!last || last.t !== bucket) {
        last = { t: bucket, o: st.price, h: st.price, l: st.price, c: st.price, v: 0 };
        arr.push(last);
        if (arr.length > 400) arr.shift();
      }
      last.h = Math.max(last.h, st.price);
      last.l = Math.min(last.l, st.price);
      last.c = st.price;
      last.v += Math.round(5 + Math.random() * 60);
    });
  });
}
setInterval(tick, 1000);

// ---------- indicators ----------
function emaArr(vals, len) {
  const k = 2 / (len + 1); const out = [];
  vals.forEach((v, i) => out.push(i === 0 ? v : v * k + out[i - 1] * (1 - k)));
  return out;
}
function rsi(closes, len = 14) {
  if (closes.length < len + 1) return 50;
  let g = 0, l = 0;
  for (let i = closes.length - len; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) g += d; else l -= d;
  }
  if (l === 0) return 100;
  const rs = (g / len) / (l / len);
  return 100 - 100 / (1 + rs);
}
function vwapOf(candles) {
  let pv = 0, vv = 0;
  candles.forEach(c => { const tp = (c.h + c.l + c.c) / 3; pv += tp * c.v; vv += c.v; });
  return vv ? pv / vv : candles[candles.length - 1].c;
}
function atr(candles, len = 14) {
  const n = Math.min(len, candles.length - 1);
  if (n < 1) return candles[candles.length - 1].c * 0.005;
  let sum = 0;
  for (let i = candles.length - n; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    sum += Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c));
  }
  return sum / n;
}
function swings(candles, look = 3) {
  const highs = [], lows = [];
  for (let i = look; i < candles.length - look; i++) {
    const w = candles.slice(i - look, i + look + 1);
    if (candles[i].h === Math.max(...w.map(c => c.h))) highs.push({ i, p: candles[i].h });
    if (candles[i].l === Math.min(...w.map(c => c.l))) lows.push({ i, p: candles[i].l });
  }
  return { highs, lows };
}
function trendOf(candles) {
  const closes = candles.map(c => c.c);
  const e9 = emaArr(closes, 9), e21 = emaArr(closes, 21);
  const n = closes.length - 1;
  if (e9[n] > e21[n] && closes[n] > e9[n]) return 'UP';
  if (e9[n] < e21[n] && closes[n] < e9[n]) return 'DOWN';
  return 'SIDEWAYS';
}
function macdHist(closes) {
  const e12 = emaArr(closes, 12), e26 = emaArr(closes, 26);
  const macd = e12.map((v, i) => v - e26[i]);
  const sig = emaArr(macd, 9);
  return macd[macd.length - 1] - sig[sig.length - 1];
}

function indicators(symbol, tf = '5m') {
  const st = state[symbol]; if (!st) return null;
  const candles = st.candles[tf];
  const closes = candles.map(c => c.c);
  const n = closes.length - 1;
  const e9 = emaArr(closes, 9), e21 = emaArr(closes, 21), e50 = emaArr(closes, 50);
  const sw = swings(candles);
  return {
    price: st.price,
    candles, closes,
    ema9: e9[n], ema21: e21[n], ema50: e50[n],
    vwap: vwapOf(candles.slice(-60)),
    rsi: rsi(closes),
    atr: atr(candles),
    trend: trendOf(candles),
    macdHist: macdHist(closes),
    swingHighs: sw.highs.slice(-3),
    swingLows: sw.lows.slice(-3),
    dayHigh: st.dayHigh, dayLow: st.dayLow,
    avgVol: candles.slice(-20).reduce((a, c) => a + c.v, 0) / 20,
    lastVol: candles[candles.length - 1].v,
    chg: ((st.price - st.open) / st.open) * 100,
    vol: st.vol
  };
}

function quote(symbol) {
  const st = state[symbol]; if (!st) return { price: 0, chg: 0 };
  return { price: +st.price.toFixed(2), chg: +(((st.price - st.open) / st.open) * 100).toFixed(2), dayHigh: st.dayHigh, dayLow: st.dayLow };
}

function orderflow(symbol) {
  const st = state[symbol]; if (!st) return null;
  const p = st.price;
  const bids = [], asks = [];
  for (let i = 0; i < 6; i++) {
    bids.push({ price: +(p - (i + 1) * p * 0.0004).toFixed(2), qty: Math.round(50 + Math.random() * 900) });
    asks.push({ price: +(p + (i + 1) * p * 0.0004).toFixed(2), qty: Math.round(50 + Math.random() * 900) });
  }
  const buyV = bids.reduce((a, b) => a + b.qty, 0), sellV = asks.reduce((a, b) => a + b.qty, 0);
  const candles = st.candles['1m'].slice(-30);
  const tape = candles.slice(-12).map(c => ({ price: +c.c.toFixed(2), qty: c.v, side: c.c >= c.o ? 'BUY' : 'SELL' }));
  return {
    bids, asks,
    delta: buyV - sellV,
    imbalance: ((buyV / (buyV + sellV)) * 100).toFixed(1) + '% buy',
    cvd: buyV - sellV + Math.round((Math.random() - 0.5) * 2000),
    poc: +((st.dayHigh + st.dayLow + p) / 3).toFixed(2),
    tape
  };
}

module.exports = { state, quote, indicators, orderflow, emaArr, rsi, vwapOf, atr, swings, trendOf };