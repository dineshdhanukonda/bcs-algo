export function detectPatterns(candles) {
  const found = [];
  const body = c => Math.abs(c.c - c.o);
  const range = c => c.h - c.l || 1e-9;
  const upper = c => c.h - Math.max(c.o, c.c);
  const lower = c => Math.min(c.o, c.c) - c.l;
  const bull = c => c.c > c.o;
  const bear = c => c.c < c.o;

  for (let i = 2; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1], pp = candles[i - 2];
    const push = (name, dir) => found.push({ i, name, dir });

    if (body(c) / range(c) < 0.1) push('Doji', 'neutral');
    if (lower(c) > body(c) * 2 && upper(c) < body(c) * 0.5 && bull(p) === false) push('Hammer', 'bull');
    if (upper(c) > body(c) * 2 && lower(c) < body(c) * 0.5 && bull(p) === true) push('Shooting Star', 'bear');
    if (bull(c) && bear(p) && c.o <= p.c && c.c >= p.o) push('Bullish Engulfing', 'bull');
    if (bear(c) && bull(p) && c.o >= p.c && c.c <= p.o) push('Bearish Engulfing', 'bear');
    if (bear(pp) && body(p) / range(p) < 0.3 && bull(c) && c.c > (pp.o + pp.c) / 2) push('Morning Star', 'bull');
    if (bull(pp) && body(p) / range(p) < 0.3 && bear(c) && c.c < (pp.o + pp.c) / 2) push('Evening Star', 'bear');
    if (bull(c) && bull(p) && bull(pp) && c.c > p.c && p.c > pp.c) push('Three White Soldiers', 'bull');
    if (bear(c) && bear(p) && bear(pp) && c.c < p.c && p.c < pp.c) push('Three Black Crows', 'bear');
    if (body(c) / range(c) > 0.9 && bull(c)) push('Strong Bull Candle', 'bull');
    if (body(c) / range(c) > 0.9 && bear(c)) push('Strong Bear Candle', 'bear');
    if (lower(c) / range(c) > 0.6 && bull(c)) push('Bullish Pin Bar', 'bull');
    if (upper(c) / range(c) > 0.6 && bear(c)) push('Bearish Pin Bar', 'bear');
  }
  return found.slice(-12);
}