import React, { useEffect, useRef, useState } from 'react';
import { createChart, CrosshairMode, LineStyle } from 'lightweight-charts';
import { C, mono } from '../theme';
import * as I from './indicators';
import { detectPatterns } from './candlePatterns';

export default function TVChart({ candles, active = ['ema9', 'ema21', 'vwap', 'volume'], height = 520, showPatterns = true }) {
  const mainRef = useRef(null);
  const subRef = useRef(null);
  const chartRef = useRef(null);
  const subChartRef = useRef(null);
  const [patterns, setPatterns] = useState([]);

  useEffect(() => {
    if (!mainRef.current || !candles?.length) return;
    const common = {
      layout: { background: { color: C.panel2 }, textColor: C.muted, fontFamily: mono, fontSize: 11 },
      grid: { vertLines: { color: '#1a2330' }, horzLines: { color: '#1a2330' } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: C.border },
      timeScale: { borderColor: C.border, timeVisible: true, secondsVisible: false }
    };

    const chart = createChart(mainRef.current, { ...common, height, width: mainRef.current.clientWidth });
    chartRef.current = chart;

    const candleSeries = chart.addCandlestickSeries({
      upColor: C.green, downColor: C.red, borderUpColor: C.green, borderDownColor: C.red,
      wickUpColor: C.green, wickDownColor: C.red
    });
    const data = candles.map(c => ({ time: Math.floor(c.t / 1000), open: c.o, high: c.h, low: c.l, close: c.c }));
    candleSeries.setData(data);
    const times = data.map(d => d.time);
    const line = (vals, color, width = 1.5, style) => {
      const s = chart.addLineSeries({ color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: false });
      s.setData(vals.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
      return s;
    };
    const closes = candles.map(c => c.c);

    if (active.includes('ema9')) line(I.ema(closes, 9), C.blue);
    if (active.includes('ema21')) line(I.ema(closes, 21), C.amber);
    if (active.includes('sma50')) line(I.sma(closes, 50), '#f78c6c');
    if (active.includes('vwap')) line(I.vwap(candles), '#c792ea', 1.5, LineStyle.Dashed);
    if (active.includes('bb')) {
      const bb = I.bollinger(closes, 20, 2);
      line(bb.up, '#5fa8d3', 1); line(bb.mid, '#5fa8d3', 1, LineStyle.Dotted); line(bb.lo, '#5fa8d3', 1);
    }
    if (active.includes('supertrend')) {
      const st = I.supertrend(candles, 10, 3);
      const s = chart.addLineSeries({ color: C.green, lineWidth: 2, priceLineVisible: false, lastValueVisible: false });
      s.setData(st.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
    }
    if (active.includes('ichimoku')) {
      const ic = I.ichimoku(candles);
      line(ic.conv, '#81c784', 1); line(ic.base, '#e57373', 1);
      line(ic.spanA.map(v => v), '#4db6ac', 1, LineStyle.Dotted);
      line(ic.spanB.map(v => v), '#9575cd', 1, LineStyle.Dotted);
    }

    if (showPatterns) {
      const pats = detectPatterns(candles);
      setPatterns(pats);
      candleSeries.setMarkers(pats.map(p => ({
        time: times[p.i],
        position: p.dir === 'bear' ? 'aboveBar' : 'belowBar',
        color: p.dir === 'bull' ? C.green : p.dir === 'bear' ? C.red : C.amber,
        shape: p.dir === 'bear' ? 'arrowDown' : 'arrowUp',
        text: p.name
      })));
    }

    let subChart = null;
    const subIndicators = active.filter(a => ['rsi', 'macd', 'stoch', 'adx', 'atr', 'volume'].includes(a));
    if (subIndicators.length && subRef.current) {
      subChart = createChart(subRef.current, { ...common, height: 160, width: subRef.current.clientWidth });
      subChartRef.current = subChart;
      let pane = 0;
      const paneSeries = (vals, color) => {
        const s = subChart.addLineSeries({ color, lineWidth: 1.4, priceLineVisible: false, lastValueVisible: false, priceScaleId: 'pane' + pane });
        s.setData(vals.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
        return s;
      };
      if (active.includes('volume')) {
        const vs = subChart.addHistogramSeries({ priceScaleId: 'vol', priceLineVisible: false, lastValueVisible: false });
        vs.setData(candles.map((c, i) => ({ time: times[i], value: c.v, color: c.c >= c.o ? 'rgba(46,230,168,0.5)' : 'rgba(255,92,108,0.5)' })));
        subChart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.75, bottom: 0 } });
        pane++;
      }
      if (active.includes('rsi')) { paneSeries(I.rsi(closes, 14), '#c792ea'); pane++; }
      if (active.includes('macd')) {
        const m = I.macd(closes);
        paneSeries(m.line, C.blue); paneSeries(m.signal, C.amber);
        const h = subChart.addHistogramSeries({ priceScaleId: 'pane' + pane, priceLineVisible: false, lastValueVisible: false });
        h.setData(m.hist.map((v, i) => ({ time: times[i], value: v, color: v >= 0 ? 'rgba(46,230,168,0.6)' : 'rgba(255,92,108,0.6)' })));
        pane++;
      }
      if (active.includes('stoch')) { const s = I.stochastic(candles); paneSeries(s.k, C.blue); paneSeries(s.d, C.amber); pane++; }
      if (active.includes('adx')) { paneSeries(I.adx(candles, 14), C.green); pane++; }
      if (active.includes('atr')) { paneSeries(I.atr(candles, 14), C.amber); pane++; }
      chart.timeScale().subscribeVisibleLogicalRangeChange(r => {
        if (r && subChart) subChart.timeScale().setVisibleLogicalRange(r);
      });
    } else subChartRef.current = null;

    const onResize = () => {
      chart.applyOptions({ width: mainRef.current.clientWidth });
      if (subChart) subChart.applyOptions({ width: subRef.current.clientWidth });
    };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chart.remove(); if (subChart) subChart.remove(); };
  }, [candles, active.join(','), height, showPatterns]);

  return (
    <div>
      <div ref={mainRef} style={{ width: '100%' }} />
      <div ref={subRef} style={{ width: '100%', marginTop: 4 }} />
      {showPatterns && patterns.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {patterns.slice(-6).map((p, i) => (
            <span key={i} style={{
              fontSize: 11, padding: '3px 10px', borderRadius: 999, fontWeight: 600,
              color: p.dir === 'bull' ? C.green : p.dir === 'bear' ? C.red : C.amber,
              border: `1px solid ${p.dir === 'bull' ? C.green : p.dir === 'bear' ? C.red : C.amber}`
            }}>
              {p.name} @ {candles[p.i]?.c?.toFixed(2)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}