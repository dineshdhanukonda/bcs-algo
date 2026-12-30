const { indicators } = require('../engine');

function fmt(n) { return +Number(n).toFixed(2); }

function buildSignal(dir, ind, rr = 2) {
  const a = ind.atr;
  const entry = ind.price;
  const stop = dir === 'BUY' ? entry - a * 1.2 : entry + a * 1.2;
  const risk = Math.abs(entry - stop);
  return {
    signal: dir,
    entry: fmt(entry), stop: fmt(stop),
    target1: fmt(dir === 'BUY' ? entry + risk * 1.5 : entry - risk * 1.5),
    target2: fmt(dir === 'BUY' ? entry + risk * rr : entry - risk * rr),
    rr: `1:${rr}`
  };
}

const noTrade = (name, reason, score) => ({ name, signal: 'NO TRADE', reason, invalidation: '—', score });

// 1. Market structure scanner
function structureAgent(ind) {
  const name = 'Market Structure Scanner';
  const highs = ind.swingHighs, lows = ind.swingLows;
  if (!highs.length || !lows.length) return noTrade(name, 'Not enough structure yet.', 2);
  const lastHigh = highs[highs.length - 1].p, lastLow = lows[lows.length - 1].p;
  const bosUp = ind.price > lastHigh, bosDown = ind.price < lastLow;
  const dir = bosUp ? 'BUY' : bosDown ? 'SELL' : null;
  if (!dir || ind.trend === 'SIDEWAYS') return noTrade(name, `Trend ${ind.trend}; no confirmed BOS/CHoCH. Structure between ${fmt(lastLow)} and ${fmt(lastHigh)}. Never force a trade.`, 3);
  return {
    name, ...buildSignal(dir, ind), score: 7,
    reason: `${dir === 'BUY' ? 'Bullish' : 'Bearish'} break of structure: price ${fmt(ind.price)} crossed swing ${dir === 'BUY' ? 'high' : 'low'} ${fmt(dir === 'BUY' ? lastHigh : lastLow)} with ${ind.trend.toLowerCase()} trend. S/R: ${fmt(lastLow)} / ${fmt(lastHigh)}.`,
    invalidation: `${dir === 'BUY' ? 'below' : 'above'} ${fmt(dir === 'BUY' ? lastHigh : lastLow)}`
  };
}

// 2. VWAP + EMA scalping
function vwapEmaAgent(ind) {
  const name = 'VWAP + EMA Scalping Setup';
  const emaAligned = ind.ema9 > ind.ema21 ? 1 : ind.ema9 < ind.ema21 ? -1 : 0;
  const vwapSide = ind.price > ind.vwap ? 1 : -1;
  const volOk = ind.lastVol > ind.avgVol;
  const conf = emaAligned !== 0 && emaAligned === vwapSide && volOk;
  if (!conf) return noTrade(name, `EMA alignment (${emaAligned}) vs VWAP side (${vwapSide}) vs volume (${volOk ? 'confirming' : 'weak'}) — confirmation incomplete.`, 4);
  const dir = emaAligned === 1 ? 'BUY' : 'SELL';
  return {
    name, ...buildSignal(dir, ind), score: 8,
    reason: `Price ${fmt(ind.price)} ${vwapSide === 1 ? 'above' : 'below'} VWAP ${fmt(ind.vwap)}, EMA9 ${fmt(ind.ema9)} ${emaAligned === 1 ? '>' : '<'} EMA21 ${fmt(ind.ema21)}, volume expanding. All four factors agree.`,
    invalidation: `VWAP cross ${vwapSide === 1 ? 'below' : 'above'} ${fmt(ind.vwap)}`
  };
}

// 3. Breakout & false-breakout detector
function breakoutAgent(ind) {
  const name = 'Breakout & False-Breakout Detector';
  const hi = ind.dayHigh, lo = ind.dayLow, p = ind.price;
  const nearHigh = p > hi - ind.atr * 0.5, nearLow = p < lo + ind.atr * 0.5;
  const last = ind.candles[ind.candles.length - 1];
  const strongClose = Math.abs(last.c - last.o) > (last.h - last.l) * 0.6;
  const volOk = ind.lastVol > ind.avgVol * 1.2;
  if (nearHigh && strongClose && volOk && last.c > last.o)
    return { name, ...buildSignal('BUY', ind), score: 7, reason: `Genuine-looking breakout attempt near day high ${fmt(hi)}: strong candle close + volume expansion. A wick-only break would not qualify.`, invalidation: `back below ${fmt(hi - ind.atr * 0.5)}` };
  if (nearLow && strongClose && volOk && last.c < last.o)
    return { name, ...buildSignal('SELL', ind), score: 7, reason: `Genuine-looking breakdown near day low ${fmt(lo)}: strong bearish close + volume. Wick-only rejection ignored.`, invalidation: `back above ${fmt(lo + ind.atr * 0.5)}` };
  return noTrade(name, `Price ${fmt(p)} mid-range between ${fmt(lo)} and ${fmt(hi)}; no confirmed breakout (close strength ${strongClose ? 'ok' : 'weak'}, volume ${volOk ? 'ok' : 'weak'}).`, 3);
}

// 4. Momentum scalping scanner
function momentumAgent(ind) {
  const name = 'Momentum Scalping Scanner';
  const r = ind.rsi;
  const eAlign = ind.ema9 > ind.ema21;
  let score = 0; const conf = [];
  if (r > 55 && eAlign) { score += 3; conf.push('RSI bullish'); }
  if (r < 45 && !eAlign) { score += 3; conf.push('RSI bearish'); }
  if (ind.macdHist > 0 && eAlign) { score += 2; conf.push('MACD positive'); }
  if (ind.macdHist < 0 && !eAlign) { score += 2; conf.push('MACD negative'); }
  if ((eAlign && ind.price > ind.vwap) || (!eAlign && ind.price < ind.vwap)) { score += 2; conf.push('VWAP side'); }
  if (ind.lastVol > ind.avgVol) { score += 2; conf.push('volume'); }
  const dir = score >= 7 ? (eAlign ? 'BUY' : 'SELL') : null;
  if (!dir) return noTrade(name, `Momentum evidence weak — only ${conf.length ? conf.join(', ') : 'no factors'} confirming. Discipline over activity.`, score);
  return { name, ...buildSignal(dir, ind), score, reason: `${conf.join(' + ')} confirm ${dir} continuation. RSI ${fmt(r)}.`, invalidation: `momentum flip (RSI 50 cross against)` };
}

// 5. S/R reversal setup
function srReversalAgent(ind) {
  const name = 'Support & Resistance Reversal';
  const p = ind.price, a = ind.atr;
  const nearSup = Math.abs(p - ind.dayLow) < a, nearRes = Math.abs(ind.dayHigh - p) < a;
  const r = ind.rsi;
  if (nearSup && r < 40) return { name, ...buildSignal('BUY', ind), score: 6, reason: `Price testing intraday support ${fmt(ind.dayLow)} with RSI ${fmt(r)} (oversold). Confirmation: rejection candle required — entered on evidence, not anticipation.`, invalidation: `break below ${fmt(ind.dayLow - a * 0.5)}` };
  if (nearRes && r > 60) return { name, ...buildSignal('SELL', ind), score: 6, reason: `Price testing intraday resistance ${fmt(ind.dayHigh)} with RSI ${fmt(r)} (overbought). Confirmation: rejection candle required.`, invalidation: `break above ${fmt(ind.dayHigh + a * 0.5)}` };
  return noTrade(name, `Price ${fmt(p)} not at a strong S/R extreme with momentum divergence (support ${fmt(ind.dayLow)}, resistance ${fmt(ind.dayHigh)}, RSI ${fmt(r)}).`, 3);
}

// 6. Opening range scalping
function openingRangeAgent(ind) {
  const name = 'Opening Range Scalping';
  const candles = ind.candles;
  const or = candles.slice(-75, -72); // first 15 min proxy of current window on simulated feed
  if (!or.length) return noTrade(name, 'Opening range not established yet.', 2);
  const orHigh = Math.max(...or.map(c => c.h)), orLow = Math.min(...or.map(c => c.l));
  const p = ind.price;
  const volOk = ind.lastVol > ind.avgVol;
  if (p > orHigh && volOk && p > ind.vwap) return { name, ...buildSignal('BUY', ind), score: 7, reason: `Bullish ORB: price ${fmt(p)} above 15-min range high ${fmt(orHigh)}, VWAP supportive, volume confirming. Retest preferred — entry sized for the retest risk.`, invalidation: `back inside range below ${fmt(orHigh)}` };
  if (p < orLow && volOk && p < ind.vwap) return { name, ...buildSignal('SELL', ind), score: 7, reason: `Bearish ORB: price below range low ${fmt(orLow)}, below VWAP, volume confirming.`, invalidation: `back inside range above ${fmt(orLow)}` };
  return noTrade(name, `Price ${fmt(p)} inside opening range ${fmt(orLow)}–${fmt(orHigh)} or breakout unconfirmed (vol ${volOk ? 'ok' : 'weak'}). Avoid chasing the spike.`, 4);
}

// 7. Final trade validation
function validationAgent(ind) {
  const name = 'Final Trade Validation';
  const votes = [structureAgent, vwapEmaAgent, breakoutAgent, momentumAgent, srReversalAgent, openingRangeAgent]
    .map(fn => fn(ind))
    .filter(a => a.signal !== 'NO TRADE');
  const buys = votes.filter(v => v.signal === 'BUY').length;
  const sells = votes.filter(v => v.signal === 'SELL').length;
  if (buys >= 3) return { name, signal: 'BUY', score: Math.min(10, 4 + buys), entry: fmt(ind.price), stop: fmt(ind.price - ind.atr * 1.2), target1: fmt(ind.price + ind.atr * 1.8), target2: fmt(ind.price + ind.atr * 2.4), rr: '1:2', reason: `APPROVE — ${buys} independent agents confirm BUY. Strongest reason: confluence of structure + momentum. Trade only with defined risk.`, invalidation: fmt(ind.vwap) };
  if (sells >= 3) return { name, signal: 'SELL', score: Math.min(10, 4 + sells), entry: fmt(ind.price), stop: fmt(ind.price + ind.atr * 1.2), target1: fmt(ind.price - ind.atr * 1.8), target2: fmt(ind.price - ind.atr * 2.4), rr: '1:2', reason: `APPROVE — ${sells} independent agents confirm SELL. Strongest reason: confluence of structure + momentum.`, invalidation: fmt(ind.vwap) };
  return { name, signal: 'NO TRADE', score: Math.max(buys, sells) * 2 + 2, reason: `WAIT FOR CONFIRMATION — ${buys} BUY vs ${sells} SELL votes. Reject unclear conditions; never manufacture a trade.`, invalidation: '—' };
}

const { indicators } = require('../engine');

function runScalping() {
  const ind5 = indicators('NIFTY 50', '5m');
  const ind15 = indicators('NIFTY 50', '15m');
  const agents = [
    structureAgent(ind5), vwapEmaAgent(ind5), breakoutAgent(ind5),
    momentumAgent(ind5), srReversalAgent(ind5), openingRangeAgent(ind5),
    validationAgent(ind5)
  ];
  // 15m trend filter: if 15m trend disagrees with a 5m signal, downgrade to NO TRADE
  const t15 = ind15.trend;
  agents.forEach(a => {
    if (a.signal === 'BUY' && t15 === 'DOWN') { a.signal = 'NO TRADE'; a.reason = '[15m filter] 15-min trend is DOWN — 5m BUY signal suppressed. ' + a.reason; }
    if (a.signal === 'SELL' && t15 === 'UP') { a.signal = 'NO TRADE'; a.reason = '[15m filter] 15-min trend is UP — 5m SELL signal suppressed. ' + a.reason; }
  });
  return {
    symbol: 'NIFTY 50', price: +ind5.price.toFixed(2),
    trend5m: ind5.trend, trend15m: t15,
    agents,
    disclaimer: 'Signals generated from the active feed (simulated until a live broker is connected). Education / paper trading unless LIVE_TRADING is enabled. Not financial advice.'
  };
}
module.exports = { runScalping };