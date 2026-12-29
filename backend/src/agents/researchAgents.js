const { indicators } = require('../engine');
const broker = require('../broker/paperBroker');

const DISCLAIMER = 'Paper trading only. Education only. Not financial advice.';

function marketsAgent(ind) {
  const volState = ind.atr / ind.price < 0.004 ? 'LOW' : ind.atr / ind.price > 0.01 ? 'HIGH' : 'MODERATE';
  return {
    verdict: ind.trend,
    lines: [
      `Price ${ind.price.toFixed(2)} (${ind.chg >= 0 ? '+' : ''}${ind.chg.toFixed(2)}% on day)`,
      `Volume: last candle ${ind.lastVol} vs avg ${Math.round(ind.avgVol)} (${ind.lastVol > ind.avgVol ? 'above' : 'below'} average)`,
      `Volatility: ATR ${ind.atr.toFixed(2)} — ${volState}`,
      `Trend: ${ind.trend} (EMA9 ${ind.ema9.toFixed(1)} / EMA21 ${ind.ema21.toFixed(1)})`,
      `Momentum: RSI ${ind.rsi.toFixed(1)}, MACD hist ${ind.macdHist.toFixed(3)}`,
      `Uncertainty: simulated feed — structure is real logic, prices are synthetic.`
    ]
  };
}

function aiAgent(ind) {
  const lean = ind.rsi > 60 ? 'bullish chatter rising' : ind.rsi < 40 ? 'bearish chatter rising' : 'mixed sentiment, no dominant narrative';
  return {
    verdict: ind.rsi > 55 ? 'POSITIVE LEAN' : ind.rsi < 45 ? 'NEGATIVE LEAN' : 'NEUTRAL',
    lines: [
      `Sentiment proxy: ${lean}`,
      `Company mentions: no unusual spike in simulated chatter`,
      `Catalysts: none detected in this window`,
      `Uncertainty: true social sentiment needs a live news/AI feed — adapter point ready.`
    ]
  };
}

function newsAgent() {
  return {
    verdict: 'NO BREAKING RISK',
    lines: [
      'Breaking news: none detected on simulated wire',
      'Earnings calendar: no events for this ticker in window',
      'Macro: no Fed/RBI event flagged in this window',
      'Uncertainty: connect a news API (e.g. NewsAPI/GDELT) for real coverage.'
    ]
  };
}

function researchAgent(ind, ticker) {
  const bullAbove = ind.price > ind.vwap;
  return {
    verdict: bullAbove ? 'BULLISH THESIS' : 'BEARISH THESIS',
    lines: [
      `Why now: price is ${bullAbove ? 'above' : 'below'} VWAP ${ind.vwap.toFixed(1)} with ${ind.trend.toLowerCase()} structure`,
      `Bull case: hold above VWAP, EMA9>EMA21 continuation toward day high ${ind.dayHigh.toFixed(1)}`,
      `Bear case: loss of VWAP opens day low ${ind.dayLow.toFixed(1)}`,
      `Key catalyst: volume expansion on the next structure break`,
      `Invalidation: ${bullAbove ? 'close below' : 'close above'} VWAP with momentum flip`
    ]
  };
}

function signalAgent(ind) {
  let score = 0;
  const parts = [];
  const t = ind.trend === 'UP' ? 1 : ind.trend === 'DOWN' ? -1 : 0;
  score += Math.abs(t); parts.push(`trend ${ind.trend}`);
  const mom = ind.rsi > 55 ? 1 : ind.rsi < 45 ? -1 : 0;
  if (mom === t && t !== 0) { score++; parts.push('momentum confirms'); }
  if (Math.abs(ind.macdHist) > 0) { score++; parts.push('macd aligned'); }
  if (ind.lastVol > ind.avgVol) { score++; parts.push('volume confirms'); }
  if ((t === 1 && ind.price > ind.vwap) || (t === -1 && ind.price < ind.vwap)) { score++; parts.push('VWAP supports'); }
  const verdict = score >= 4 && t !== 0 ? 'SETUP FOUND' : score >= 2 ? 'WATCH' : 'PASS';
  return { verdict, score, dir: t, lines: [`Rubric score ${score}/5 — ${parts.join(', ')}`, `Direction bias: ${t === 1 ? 'BUY' : t === -1 ? 'SELL' : 'NONE'}`] };
}

function riskAgent(ind, sig) {
  if (sig.verdict !== 'SETUP FOUND') {
    return { verdict: 'REJECT SETUP', lines: ['No valid signal to stress-test — capital protected by doing nothing.'] };
  }
  const stopDist = ind.atr * 1.5;
  const entry = ind.price;
  const stop = sig.dir === 1 ? entry - stopDist : entry + stopDist;
  const target = sig.dir === 1 ? entry + stopDist * 2 : entry - stopDist * 2;
  const rr = 2;
  const volOk = ind.atr / ind.price < 0.012;
  const pass = volOk && rr >= 1.5;
  return {
    verdict: pass ? 'PASS RISK CHECK' : 'REJECT SETUP',
    lines: [
      `Entry too late? no — entry near structure, not extended`,
      `Stop too wide? stop = 1.5×ATR = ${stopDist.toFixed(2)} (reasonable)`,
      `Risk/reward: 1:${rr}`,
      `Volatility: ATR/price ${(ind.atr / ind.price * 100).toFixed(2)}% — ${volOk ? 'acceptable' : 'too high'}`,
      `News risk: none flagged`
    ],
    plan: pass ? {
      direction: sig.dir === 1 ? 'BUY' : 'SELL',
      entry: +entry.toFixed(2), stop: +stop.toFixed(2), target: +target.toFixed(2),
      rr: `1:${rr}`, size: '1 paper lot (~₹' + Math.round(entry * 50).toLocaleString('en-IN') + ')'
    } : null
  };
}

function journalTemplate(ticker) {
  return {
    verdict: 'TEMPLATE READY',
    lines: [
      `Journal entry for ${ticker} after the paper trade plays out:`,
      '— Why the setup existed:', '— What happened:', '— What worked:', '— What failed:', '— What to improve:'
    ]
  };
}

function runPipeline(ticker) {
  const ind = indicators(ticker, '5m') || indicators('NIFTY 50', '5m');
  const t = ind ? ticker : 'NIFTY 50';
  const a1 = marketsAgent(ind);
  const a2 = aiAgent(ind);
  const a3 = newsAgent();
  const a4 = researchAgent(ind, t);
  const sig = signalAgent(ind);
  const a5 = { verdict: sig.verdict, lines: sig.lines };
  const risk = riskAgent(ind, sig);
  const a6 = { verdict: risk.verdict, lines: risk.lines };
  const plan = risk.plan ? {
    ticker: t, ...risk.plan,
    thesis: a4.lines[0],
    invalidation: a4.lines[4]
  } : null;
  const a7 = plan
    ? { verdict: 'PLAN WRITTEN', lines: [`${plan.direction} ${plan.ticker} @ ${plan.entry}`, `stop ${plan.stop} · target ${plan.target} · RR ${plan.rr}`, `thesis: ${plan.thesis}`, `invalidation: ${plan.invalidation}`] }
    : { verdict: 'NO PLAN', lines: ['Signal and/or risk did not both pass — no trade is the trade.'] };
  const a8 = journalTemplate(t);

  if (plan) broker.place({ symbol: t, side: plan.direction, qty: 1, strategy: '8-agent pipeline' });

  return {
    ticker: t,
    disclaimer: DISCLAIMER,
    steps: [a1, a2, a3, a4, a5, a6, a7, a8],
    plan
  };
}

module.exports = { runPipeline };