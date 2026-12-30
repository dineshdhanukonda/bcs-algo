import React, { useEffect, useRef, useState } from 'react';
import { createChart, CrosshairMode, LineStyle } from 'lightweight-charts';
import { C, num } from '../theme';
import * as I from './indicators';
import { detectPatterns } from './candlePatterns';

const DRAW_TOOLS = [
  { id: 'crosshair', icon: '＋', title: 'Crosshair' },
  { id: 'trend', icon: '╱', title: 'Trendline' },
  { id: 'hline', icon: '─', title: 'Horizontal line' },
  { id: 'fib', icon: '≡', title: 'Fib retracement' },
  { id: 'ray', icon: '╲', title: 'Ray' }
];

export default function TVChart({ candles, active, setActive, settings, setSettings, height = 560, showPatterns, setShowPatterns, candleStyle, setCandleStyle }) {
  const mainRef = useRef(null);
  const subRef = useRef(null);
  const wrapRef = useRef(null);
  const [patterns, setPatterns] = useState([]);
  const [tool, setTool] = useState('crosshair');
  const [drawings, setDrawings] = useState([]);
  const [pending, setPending] = useState(null);
  const [settingsFor, setSettingsFor] = useState(null);
  const [ctxMenu, setCtxMenu] = useState(null);
  const [full, setFull] = useState(false);

  const cfg = (id) => ({ ...I.INDICATORS[id], ...(settings[id] || {}) });

  useEffect(() => {
    if (!mainRef.current || !candles?.length) return;
    const common = {
      layout: { background: { color: C.panel }, textColor: C.muted, fontFamily: "'Inter', sans-serif", fontSize: 11 },
      grid: { vertLines: { color: '#161b26' }, horzLines: { color: '#161b26' } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#758696', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#2a2e39' },
        horzLine: { color: '#758696', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#2a2e39' }
      },
      rightPriceScale: { borderColor: C.border },
      timeScale: { borderColor: C.border, timeVisible: true, secondsVisible: false }
    };

    const chart = createChart(mainRef.current, { ...common, height: full ? window.innerHeight - 190 : height, width: mainRef.current.clientWidth });
    const times = candles.map(c => Math.floor(c.t / 1000));

    let mainSeries;
    if (candleStyle === 'line') {
      mainSeries = chart.addLineSeries({ color: C.blue, lineWidth: 2 });
      mainSeries.setData(candles.map((c, i) => ({ time: times[i], value: c.c })));
    } else if (candleStyle === 'area') {
      mainSeries = chart.addAreaSeries({ lineColor: C.blue, topColor: 'rgba(41,98,255,0.25)', bottomColor: 'rgba(41,98,255,0.02)', lineWidth: 2 });
      mainSeries.setData(candles.map((c, i) => ({ time: times[i], value: c.c })));
    } else if (candleStyle === 'bars') {
      mainSeries = chart.addBarSeries({ upColor: C.green, downColor: C.red });
      mainSeries.setData(candles.map((c, i) => ({ time: times[i], open: c.o, high: c.h, low: c.l, close: c.c })));
    } else {
      mainSeries = chart.addCandlestickSeries({
        upColor: C.green, downColor: C.red, borderUpColor: C.green, borderDownColor: C.red, wickUpColor: C.green, wickDownColor: C.red
      });
      mainSeries.setData(candles.map((c, i) => ({ time: times[i], open: c.o, high: c.h, low: c.l, close: c.c })));
    }

    const closes = candles.map(c => c.c);
    const line = (vals, color, width = 1.5, style) => {
      const s = chart.addLineSeries({ color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      s.setData(vals.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
      return s;
    };

    active.forEach(id => {
      const def = cfg(id);
      if (!def) return;
      const col = def.color;
      const p = def.params || {};
      if (id === 'ema9' || id === 'ema21') line(I.ema(closes, p.length || (id === 'ema9' ? 9 : 21)), col);
      if (id === 'sma50') line(I.sma(closes, p.length || 50), col);
      if (id === 'vwap') line(I.vwap(candles), col, 1.5, LineStyle.Dashed);
      if (id === 'bb') {
        const bb = I.bollinger(closes, p.length || 20, p.mult || 2);
        line(bb.up, col, 1); line(bb.mid, col, 1, LineStyle.Dotted); line(bb.lo, col, 1);
      }
      if (id === 'supertrend') {
        const st = I.supertrend(candles, p.period || 10, p.mult || 3);
        const s = chart.addLineSeries({ color: col, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
        s.setData(st.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
      }
      if (id === 'ichimoku') {
        const ic = I.ichimoku(candles);
        line(ic.conv, '#81c784', 1); line(ic.base, '#e57373', 1);
        line(ic.spanA, '#4db6ac', 1, LineStyle.Dotted); line(ic.spanB, '#9575cd', 1, LineStyle.Dotted);
      }
    });

    if (showPatterns && candleStyle === 'candles') {
      const pats = detectPatterns(candles).slice(-8);
      setPatterns(pats);
      mainSeries.setMarkers(pats.map(p => ({
        time: times[p.i],
        position: p.dir === 'bear' ? 'aboveBar' : 'belowBar',
        color: p.dir === 'bull' ? C.green : p.dir === 'bear' ? C.red : C.amber,
        shape: p.dir === 'bear' ? 'arrowDown' : 'arrowUp',
        text: p.name
      })));
    } else setPatterns([]);

    drawings.forEach(d => {
      if (d.type === 'hline') {
        mainSeries.createPriceLine({ price: d.price, color: C.amber, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: '' });
      } else if (d.type === 'trend' && d.p1 && d.p2) {
        const s = chart.addLineSeries({ color: C.blue, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
        s.setData([{ time: d.p1.time, value: d.p1.price }, { time: d.p2.time, value: d.p2.price }]);
      } else if (d.type === 'fib' && d.p1 && d.p2) {
        const hi = Math.max(d.p1.price, d.p2.price), lo = Math.min(d.p1.price, d.p2.price);
        [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(l => {
          mainSeries.createPriceLine({ price: hi - (hi - lo) * l, color: 'rgba(171,71,188,0.6)', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: (l * 100).toFixed(1) + '%' });
        });
      }
    });

    const clickHandler = (param) => {
      if (!param.point || !param.time || tool === 'crosshair') return;
      const price = mainSeries.coordinateToPrice(param.point.y);
      if (price == null) return;
      if (tool === 'hline') {
        setDrawings(ds => [...ds, { type: 'hline', price }]);
        setTool('crosshair');
      } else if (tool === 'trend' || tool === 'fib') {
        if (!pending) setPending({ time: param.time, price });
        else { setDrawings(ds => [...ds, { type: tool, p1: pending, p2: { time: param.time, price } }]); setPending(null); setTool('crosshair'); }
      }
    };
    chart.subscribeClick(clickHandler);

    let subChart = null;
    const subIndicators = active.filter(a => ['rsi', 'macd', 'stoch', 'adx', 'atr', 'volume'].includes(a));
    if (subIndicators.length && subRef.current) {
      subChart = createChart(subRef.current, { ...common, height: 150, width: subRef.current.clientWidth });
      const paneSeries = (vals, color, pane) => {
        const s = subChart.addLineSeries({ color, lineWidth: 1.4, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceScaleId: 'p' + pane });
        s.setData(vals.map((v, i) => v == null ? null : ({ time: times[i], value: v })).filter(Boolean));
      };
      let pane = 0;
      if (active.includes('volume')) {
        const vs = subChart.addHistogramSeries({ priceScaleId: 'vol', priceLineVisible: false, lastValueVisible: false });
        vs.setData(candles.map((c, i) => ({ time: times[i], value: c.v, color: c.c >= c.o ? 'rgba(38,166,154,0.5)' : 'rgba(239,83,80,0.5)' })));
        subChart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.7, bottom: 0 } });
        pane++;
      }
      if (active.includes('rsi')) { paneSeries(I.rsi(closes, cfg('rsi').params.length || 14), cfg('rsi').color, pane); pane++; }
      if (active.includes('macd')) {
        const p = cfg('macd').params;
        const m = I.macd(closes, p.fast || 12, p.slow || 26, p.signal || 9);
        paneSeries(m.line, cfg('macd').color, pane); paneSeries(m.signal, C.amber, pane);
        const h = subChart.addHistogramSeries({ priceScaleId: 'p' + pane, priceLineVisible: false, lastValueVisible: false });
        h.setData(m.hist.map((v, i) => ({ time: times[i], value: v, color: v >= 0 ? 'rgba(38,166,154,0.6)' : 'rgba(239,83,80,0.6)' })));
        pane++;
      }
      if (active.includes('stoch')) { const s = I.stochastic(candles, cfg('stoch').params.k || 14, cfg('stoch').params.d || 3); paneSeries(s.k, C.blue, pane); paneSeries(s.d, C.amber, pane); pane++; }
      if (active.includes('adx')) { paneSeries(I.adx(candles, cfg('adx').params.length || 14), cfg('adx').color, pane); pane++; }
      if (active.includes('atr')) { paneSeries(I.atr(candles, cfg('atr').params.length || 14), cfg('atr').color, pane); pane++; }
      chart.timeScale().subscribeVisibleLogicalRangeChange(r => { if (r && subChart) subChart.timeScale().setVisibleLogicalRange(r); });
    }

    const onResize = () => {
      chart.applyOptions({ width: mainRef.current.clientWidth });
      if (subChart) subChart.applyOptions({ width: subRef.current.clientWidth });
    };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chart.remove(); if (subChart) subChart.remove(); };
  }, [candles, active.join(','), JSON.stringify(settings), height, showPatterns, candleStyle, drawings, tool, pending, full]);

  const toggleInd = id => setActive(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);

  const onCtx = (e) => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY }); };

  return (
    <div ref={wrapRef} style={{ position: 'relative', ...(full ? { position: 'fixed', inset: 0, zIndex: 100, background: C.bg, padding: 12 } : {}) }} onContextMenu={onCtx}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {DRAW_TOOLS.map(t => (
          <button key={t.id} title={t.title}
            style={{ background: tool === t.id ? C.hover : 'transparent', color: tool === t.id ? C.textBright : C.muted, border: 'none', borderRadius: 6, width: 30, height: 30, cursor: 'pointer', fontSize: 15 }}
            onClick={() => { setTool(t.id); setPending(null); }}>
            {t.icon}
          </button>
        ))}
        <span style={{ width: 1, height: 18, background: C.border, margin: '0 4px' }} />
        {['candles', 'bars', 'line', 'area'].map(s => (
          <button key={s} style={{ background: candleStyle === s ? C.hover : 'transparent', color: candleStyle === s ? C.textBright : C.muted, border: 'none', borderRadius: 6, padding: '5px 9px', cursor: 'pointer', fontSize: 11.5, fontWeight: 600, textTransform: 'capitalize' }}
            onClick={() => setCandleStyle(s)}>{s}</button>
        ))}
        <span style={{ width: 1, height: 18, background: C.border, margin: '0 4px' }} />
        <label style={{ color: C.muted, fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
          <input type="checkbox" checked={showPatterns} onChange={e => setShowPatterns(e.target.checked)} /> Patterns
        </label>
        {drawings.length > 0 && <button style={{ background: 'transparent', color: C.red, border: 'none', cursor: 'pointer', fontSize: 11.5 }} onClick={() => setDrawings([])}>Clear drawings</button>}
        <div style={{ flex: 1 }} />
        <button title="Fullscreen" style={{ background: 'transparent', color: C.muted, border: 'none', cursor: 'pointer', fontSize: 15 }} onClick={() => setFull(f => !f)}>⛶</button>
      </div>

      {active.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
          {active.map(id => (
            <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: C.panel2, border: `1px solid ${C.borderLight}`, borderRadius: 6, padding: '3px 8px', fontSize: 11, color: C.text }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: cfg(id).color, display: 'inline-block' }} />
              {cfg(id).name}{cfg(id).params?.length ? ' ' + cfg(id).params.length : ''}
              <button style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 11, padding: 0 }} onClick={() => setSettingsFor(id)} title="Settings">⚙</button>
              <button style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 12, padding: 0 }} onClick={() => toggleInd(id)} title="Remove">×</button>
            </span>
          ))}
        </div>
      )}

      <div ref={mainRef} style={{ width: '100%' }} />
      <div ref={subRef} style={{ width: '100%', marginTop: 2 }} />

      {tool !== 'crosshair' && (
        <div style={{ position: 'absolute', top: 8, left: 40, background: C.panel2, border: `1px solid ${C.blue}`, color: C.text, borderRadius: 6, padding: '6px 12px', fontSize: 11.5 }}>
          {tool === 'hline' ? 'Click on the chart to place the line' : pending ? 'Click the second point' : 'Click the first point'}
        </div>
      )}

      {settingsFor && (
        <IndSettings id={settingsFor} def={cfg(settingsFor)} onClose={() => setSettingsFor(null)}
          onSave={(s) => { setSettings(prev => ({ ...prev, [settingsFor]: s })); setSettingsFor(null); }} />
      )}

      {ctxMenu && (
        <div style={{ position: 'fixed', left: ctxMenu.x, top: ctxMenu.y, background: C.panel2, border: `1px solid ${C.borderLight}`, borderRadius: 8, padding: 6, zIndex: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}
          onMouseLeave={() => setCtxMenu(null)}>
          {[
            ['Reset chart view', () => { setDrawings([]); setCtxMenu(null); }],
            [showPatterns ? 'Hide patterns' : 'Show patterns', () => { setShowPatterns(p => !p); setCtxMenu(null); }],
            ['Toggle fullscreen', () => { setFull(f => !f); setCtxMenu(null); }]
          ].map(([label, fn]) => (
            <div key={label} style={{ padding: '7px 14px', fontSize: 12, color: C.text, cursor: 'pointer', borderRadius: 5 }}
              onMouseEnter={e => e.currentTarget.style.background = C.hover}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              onClick={fn}>{label}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function IndSettings({ id, def, onClose, onSave }) {
  const [color, setColor] = useState(def.color);
  const [params, setParams] = useState(def.params || {});
  return (
    <div style={{ position: 'absolute', top: 60, right: 60, background: C.panel2, border: `1px solid ${C.borderLight}`, borderRadius: 10, padding: 18, zIndex: 150, width: 260, boxShadow: '0 12px 32px rgba(0,0,0,0.6)' }}>
      <div style={{ color: C.textBright, fontWeight: 700, fontSize: 13, marginBottom: 14 }}>{def.name} settings</div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, color: C.muted, fontSize: 12, marginBottom: 12 }}>
        Color <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: 36, height: 24, border: 'none', background: 'none', cursor: 'pointer' }} />
      </label>
      {Object.keys(params).map(k => (
        <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, color: C.muted, fontSize: 12, marginBottom: 10 }}>
          <span style={{ textTransform: 'capitalize', width: 60 }}>{k}</span>
          <input type="number" value={params[k]} onChange={e => setParams({ ...params, [k]: Number(e.target.value) })}
            style={{ background: C.panel, color: C.text, border: `1px solid ${C.borderLight}`, borderRadius: 6, padding: '6px 10px', width: 90, fontFamily: 'inherit' }} />
        </label>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button style={{ background: C.blue, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 12 }}
          onClick={() => onSave({ color, params })}>Save</button>
        <button style={{ background: 'transparent', color: C.muted, border: `1px solid ${C.borderLight}`, borderRadius: 6, padding: '8px 16px', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12 }}
          onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}