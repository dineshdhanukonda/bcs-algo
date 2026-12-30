export function sma(v, len) {
  const out = [];
  for (let i = 0; i < v.length; i++) {
    if (i < len - 1) { out.push(null); continue; }
    out.push(v.slice(i - len + 1, i + 1).reduce((a, b) => a + b, 0) / len);
  }
  return out;
}
export function ema(v, len) {
  const k = 2 / (len + 1); const out = [];
  v.forEach((x, i) => out.push(i === 0 ? x : x * k + out[i - 1] * (1 - k)));
  return out;
}
export function rsi(v, len = 14) {
  const out = new Array(v.length).fill(null);
  let g = 0, l = 0;
  for (let i = 1; i < v.length; i++) {
    const d = v[i] - v[i - 1];
    if (i <= len) { d >= 0 ? g += d : l -= d; if (i === len) { g /= len; l /= len; out[i] = 100 - 100 / (1 + g / (l || 1e-9)); } }
    else { g = (g * (len - 1) + Math.max(d, 0)) / len; l = (l * (len - 1) + Math.max(-d, 0)) / len; out[i] = 100 - 100 / (1 + g / (l || 1e-9)); }
  }
  return out;
}
export function macd(v, fast = 12, slow = 26, sig = 9) {
  const f = ema(v, fast), s = ema(v, slow);
  const line = f.map((x, i) => x - s[i]);
  const signal = ema(line, sig);
  return { line, signal, hist: line.map((x, i) => x - signal[i]) };
}
export function bollinger(v, len = 20, mult = 2) {
  const mid = sma(v, len); const up = [], lo = [];
  for (let i = 0; i < v.length; i++) {
    if (mid[i] == null) { up.push(null); lo.push(null); continue; }
    const win = v.slice(Math.max(0, i - len + 1), i + 1);
    const m = mid[i];
    const sd = Math.sqrt(win.reduce((a, x) => a + (x - m) ** 2, 0) / win.length);
    up.push(m + mult * sd); lo.push(m - mult * sd);
  }
  return { mid, up, lo };
}
export function vwap(candles) {
  let pv = 0, vv = 0;
  return candles.map(c => { const tp = (c.h + c.l + c.c) / 3; pv += tp * c.v; vv += c.v; return vv ? pv / vv : tp; });
}
export function atr(candles, len = 14) {
  const out = new Array(candles.length).fill(null); let prev = null;
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    const tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c));
    prev = prev == null ? tr : (prev * (len - 1) + tr) / len;
    out[i] = prev;
  }
  return out;
}
export function supertrend(candles, period = 10, mult = 3) {
  const a = atr(candles, period);
  const out = []; let dir = 1, prevUp = null, prevDn = null;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    if (a[i] == null) { out.push(null); continue; }
    const hl2 = (c.h + c.l) / 2;
    let up = hl2 - mult * a[i], dn = hl2 + mult * a[i];
    if (prevUp != null) up = (prevUp > up && candles[i - 1].c > prevUp) ? prevUp : up;
    if (prevDn != null) dn = (prevDn < dn && candles[i - 1].c < prevDn) ? prevDn : dn;
    if (dir === 1 && c.c < prevUp) dir = -1;
    else if (dir === -1 && c.c > prevDn) dir = 1;
    prevUp = up; prevDn = dn;
    out.push(dir === 1 ? up : dn);
  }
  return out;
}
export function stochastic(candles, kLen = 14, dLen = 3) {
  const k = candles.map((c, i) => {
    if (i < kLen - 1) return null;
    const w = candles.slice(i - kLen + 1, i + 1);
    const hh = Math.max(...w.map(x => x.h)), ll = Math.min(...w.map(x => x.l));
    return hh === ll ? 50 : ((c.c - ll) / (hh - ll)) * 100;
  });
  return { k, d: sma(k.map(x => x ?? 50), dLen) };
}
export function adx(candles, len = 14) {
  const plusDM = [0], minusDM = [0], tr = [0];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    const up = c.h - p.h, dn = p.l - c.l;
    plusDM.push(up > dn && up > 0 ? up : 0);
    minusDM.push(dn > up && dn > 0 ? dn : 0);
    tr.push(Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)));
  }
  const smooth = (arr) => {
    let s = arr.slice(1, len + 1).reduce((a, b) => a + b, 0);
    const out = new Array(len).fill(null); out[len] = s;
    for (let i = len + 1; i < arr.length; i++) { s = s - s / len + arr[i]; out.push(s); }
    return out;
  };
  const trS = smooth(tr), pS = smooth(plusDM), mS = smooth(minusDM);
  const dx = trS.map((t, i) => {
    if (t == null || t === 0) return null;
    const p = 100 * pS[i] / t, m = 100 * mS[i] / t;
    return 100 * Math.abs(p - m) / ((p + m) || 1e-9);
  });
  return sma(dx.map(x => x ?? 0), len);
}
export function ichimoku(candles) {
  const hh = (s, e) => Math.max(...candles.slice(s, e).map(c => c.h));
  const ll = (s, e) => Math.min(...candles.slice(s, e).map(c => c.l));
  const conv = [], base = [], spanA = [], spanB = [];
  for (let i = 0; i < candles.length; i++) {
    conv.push(i >= 8 ? (hh(i - 8, i + 1) + ll(i - 8, i + 1)) / 2 : null);
    base.push(i >= 21 ? (hh(i - 21, i + 1) + ll(i - 21, i + 1)) / 2 : null);
    spanA.push(conv[i] != null && base[i] != null ? (conv[i] + base[i]) / 2 : null);
    spanB.push(i >= 51 ? (hh(i - 51, i + 1) + ll(i - 51, i + 1)) / 2 : null);
  }
  return { conv, base, spanA, spanB };
}
export function pivotPoints(c) {
  const p = (c.h + c.l + c.c) / 3;
  return { p, r1: 2 * p - c.l, s1: 2 * p - c.h, r2: p + (c.h - c.l), s2: p - (c.h - c.l) };
}

// Indicator definitions WITH customizable settings (defaults users can edit in the UI)
export const INDICATORS = {
  ema9:       { name: 'EMA',        pane: 'main', color: '#2962ff', params: { length: 9 },    kind: 'ema' },
  ema21:      { name: 'EMA',        pane: 'main', color: '#f7b924', params: { length: 21 },   kind: 'ema' },
  sma50:      { name: 'SMA',        pane: 'main', color: '#ab47bc', params: { length: 50 },   kind: 'sma' },
  vwap:       { name: 'VWAP',       pane: 'main', color: '#26a69a', params: {},               kind: 'vwap' },
  bb:         { name: 'Bollinger',  pane: 'main', color: '#5fa8d3', params: { length: 20, mult: 2 }, kind: 'bb' },
  supertrend: { name: 'Supertrend', pane: 'main', color: '#26a69a', params: { period: 10, mult: 3 }, kind: 'supertrend' },
  ichimoku:   { name: 'Ichimoku',   pane: 'main', color: '#81c784', params: {},               kind: 'ichimoku' },
  rsi:        { name: 'RSI',        pane: 'sub',  color: '#ab47bc', params: { length: 14 },   kind: 'rsi' },
  macd:       { name: 'MACD',       pane: 'sub',  color: '#2962ff', params: { fast: 12, slow: 26, signal: 9 }, kind: 'macd' },
  stoch:      { name: 'Stochastic', pane: 'sub',  color: '#2962ff', params: { k: 14, d: 3 },  kind: 'stoch' },
  adx:        { name: 'ADX',        pane: 'sub',  color: '#26a69a', params: { length: 14 },   kind: 'adx' },
  atr:        { name: 'ATR',        pane: 'sub',  color: '#f7b924', params: { length: 14 },   kind: 'atr' },
  volume:     { name: 'Volume',     pane: 'sub',  color: '#787b86', params: {},               kind: 'volume' }
};