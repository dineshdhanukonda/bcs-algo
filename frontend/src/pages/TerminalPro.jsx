import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr, pct, num } from '../theme';
import TVChart from '../chart/TVChart';
import { INDICATORS } from '../chart/indicators';

const TFS = ['1m', '5m', '15m', '1h', '1D'];

export default function TerminalPro() {
  const [universe, setUniverse] = useState({});
  const [quotes, setQuotes] = useState({});
  const [symbol, setSymbol] = useState('NIFTY 50');
  const [tf, setTf] = useState('5m');
  const [candles, setCandles] = useState([]);
  const [active, setActive] = useState(['ema9', 'ema21', 'vwap', 'volume']);
  const [indSettings, setIndSettings] = useState({});
  const [showPatterns, setShowPatterns] = useState(true);
  const [candleStyle, setCandleStyle] = useState('candles');
  const [showIndPicker, setShowIndPicker] = useState(false);
  const [side, setSide] = useState('BUY');
  const [qty, setQty] = useState(50);
  const [msg, setMsg] = useState(null);
  const [feed, setFeed] = useState(null);
  const [watchlistOpen, setWatchlistOpen] = useState(true);

  useEffect(() => {
    api.universe().then(setUniverse);
    const loadFeed = () => fetch('/api/feed/status').then(r => r.json()).then(setFeed).catch(() => {});
    loadFeed(); const t = setInterval(loadFeed, 15000); return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const syms = Object.values(universe).flat().map(s => s.symbol);
    if (!syms.length) return;
    const load = () => syms.forEach(sy => api.quote(sy).then(q => q && setQuotes(p => ({ ...p, [sy]: q }))).catch(() => {}));
    load(); const t = setInterval(load, 4000); return () => clearInterval(t);
  }, [universe]);

  useEffect(() => {
    const load = () => api.candles(symbol, tf, 220).then(d => setCandles(d.candles || [])).catch(() => {});
    load(); const t = setInterval(load, 3500); return () => clearInterval(t);
  }, [symbol, tf]);

  const q = quotes[symbol] || {};
  const up = (q.chg || 0) >= 0;

  const place = async () => {
    const r = await api.placeOrder({ symbol, side, qty: Number(qty), type: 'MARKET' });
    setMsg(r.error ? { err: true, text: r.error } : { err: false, text: `${side} ${qty} ${symbol} @ ${inr(r.order.price)} — ${r.live ? 'LIVE ORDER SENT' : 'paper order filled'}` });
    setTimeout(() => setMsg(null), 5000);
  };

  const toggleInd = id => setActive(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: watchlistOpen ? '230px 1fr 270px' : '1fr 270px', gap: 12 }}>
      {watchlistOpen && (
        <div style={{ ...S.card, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: C.textBright, fontWeight: 700, fontSize: 13 }}>Watchlist</span>
            <button style={S.iconBtn} onClick={() => setWatchlistOpen(false)}>«</button>
          </div>
          <div style={{ maxHeight: 640, overflowY: 'auto' }}>
            {Object.entries(universe).map(([group, syms]) => (
              <div key={group}>
                <div style={{ color: C.muted, fontSize: 10, fontWeight: 700, letterSpacing: 1, padding: '10px 14px 4px', textTransform: 'uppercase' }}>{group}</div>
                {syms.map(sy => {
                  const qq = quotes[sy.symbol] || {};
                  const u = (qq.chg || 0) >= 0;
                  const sel = symbol === sy.symbol;
                  return (
                    <div key={sy.symbol} onClick={() => setSymbol(sy.symbol)}
                      style={{ padding: '7px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: sel ? C.hover : 'transparent', borderLeft: sel ? `2px solid ${C.blue}` : '2px solid transparent' }}>
                      <span style={{ color: sel ? C.textBright : C.text, fontSize: 12, fontWeight: 600 }}>{sy.symbol}</span>
                      <span style={{ textAlign: 'right', ...num }}>
                        <div style={{ color: u ? C.green : C.red, fontSize: 12, fontWeight: 600 }}>{qq.price ? Number(qq.price).toLocaleString('en-IN') : '—'}</div>
                        <div style={{ color: u ? C.green : C.red, fontSize: 10.5 }}>{qq.chg !== undefined ? pct(qq.chg) : ''}</div>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ ...S.card, padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            {!watchlistOpen && <button style={S.iconBtn} onClick={() => setWatchlistOpen(true)} title="Show watchlist">»</button>}
            <span style={{ fontSize: 17, fontWeight: 800, color: C.textBright }}>{symbol}</span>
            <span style={{ fontSize: 17, fontWeight: 700, color: up ? C.green : C.red, ...num }}>{q.price ? inr(q.price) : '—'}</span>
            <span style={{ color: up ? C.green : C.red, fontSize: 13, fontWeight: 600, ...num }}>{q.chg !== undefined ? pct(q.chg) : ''}</span>
            {feed && feed.market && !feed.market.open && !['GOLD', 'CRUDE', 'BTC-USD', 'S&P 500', 'NASDAQ', 'DAX', 'NIKKEI', 'AAPL', 'NVDA', 'TSLA'].includes(symbol) && (
            <div style={{ background: 'rgba(247,185,36,0.08)', border: `1px solid ${C.amber}`, borderRadius: 8, padding: '8px 14px', marginBottom: 10, fontSize: 12, color: C.amber }}>
            NSE market is {feed.market.session.toLowerCase()} — {feed.market.reason}. Live Indian data resumes at 9:15 AM IST.
            Prices shown are the last available {feed.live ? 'broker' : 'simulated'} data. Global instruments (GOLD, BTC, US indices) trade nearly 24h and show live data when the global feed is connected.
            </div>
          )}
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            {TFS.map(t => <button key={t} style={S.btn(tf === t)} onClick={() => setTf(t)}>{t}</button>)}
            <button style={S.btn(showIndPicker)} onClick={() => setShowIndPicker(!showIndPicker)}>Indicators</button>
          </div>
        </div>

        {showIndPicker && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, padding: 10, background: C.panel2, borderRadius: 8, border: `1px solid ${C.border}` }}>
            {Object.entries(INDICATORS).map(([id, def]) => (
              <button key={id} style={{ ...S.btn(active.includes(id)), fontSize: 11 }}
                onClick={() => toggleInd(id)}>
                <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 2, background: def.color, marginRight: 6 }} />
                {def.name}{def.params?.length ? ' ' + def.params.length : ''}
              </button>
            ))}
          </div>
        )}

        <TVChart candles={candles} active={active} setActive={setActive}
          settings={indSettings} setSettings={setIndSettings}
          height={540} showPatterns={showPatterns} setShowPatterns={setShowPatterns}
          candleStyle={candleStyle} setCandleStyle={setCandleStyle} />
      </div>

      <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        <div style={S.card}>
          <div style={S.label}>Trade ticket</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button style={{ ...S.btn(side === 'BUY'), flex: 1, padding: 10, ...(side === 'BUY' ? { background: C.green, borderColor: C.green, color: '#fff' } : {}) }} onClick={() => setSide('BUY')}>BUY</button>
            <button style={{ ...S.btn(side === 'SELL'), flex: 1, padding: 10, ...(side === 'SELL' ? { background: C.red, borderColor: C.red, color: '#fff' } : {}) }} onClick={() => setSide('SELL')}>SELL</button>
          </div>
          <input value={qty} onChange={e => setQty(e.target.value)} type="number" min="1" style={{ ...S.input, marginBottom: 10 }} />
          <button style={{ ...S.btn(true), width: '100%', padding: 11, fontSize: 13, background: side === 'BUY' ? C.green : C.red, borderColor: side === 'BUY' ? C.green : C.red }} onClick={place}>
            {side} {symbol}
          </button>
          {msg && <div style={{ marginTop: 10, fontSize: 12, color: msg.err ? C.red : C.green }}>{msg.text}</div>}
          <div style={{ color: C.muted, fontSize: 10.5, marginTop: 10, lineHeight: 1.5 }}>
            Orders are paper unless a live broker is connected and LIVE_TRADING is enabled on the server.
          </div>
        </div>

        <div style={S.card}>
          <div style={S.label}>Market depth</div>
          <DepthMini symbol={symbol} />
        </div>

        <div style={S.card}>
          <div style={S.label}>Key stats</div>
          <div style={{ fontSize: 12, display: 'grid', gap: 7, ...num }}>
            {[['Day high', q.dayHigh], ['Day low', q.dayLow], ['Prev close', q.prevClose]].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: C.muted }}>{k}</span>
                <span style={{ color: C.text }}>{v ? inr(v) : '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DepthMini({ symbol }) {
  const [of, setOf] = useState(null);
  useEffect(() => {
    const load = () => api.orderflow(symbol).then(setOf).catch(() => {});
    load(); const t = setInterval(load, 3000); return () => clearInterval(t);
  }, [symbol]);
  if (!of) return <div style={{ color: C.muted, fontSize: 12 }}>loading…</div>;
  return (
    <div style={{ fontSize: 12, ...num }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ color: of.delta >= 0 ? C.green : C.red, fontWeight: 700 }}>Δ {of.delta >= 0 ? '+' : ''}{of.delta}</span>
        <span style={{ color: C.muted }}>{of.imbalance}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 4 }}>
        <span style={{ color: C.muted, fontSize: 10 }}>BID</span>
        <span style={{ color: C.muted, fontSize: 10, textAlign: 'right' }}>QTY</span>
      </div>
      {of.bids.slice(0, 5).map((b, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', color: C.green, padding: '2px 0' }}>
          <span>{b.price}</span><span style={{ color: C.muted }}>{b.qty}</span>
        </div>
      ))}
      <div style={{ borderTop: `1px solid ${C.border}`, margin: '6px 0' }} />
      {of.asks.slice(0, 5).map((a, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', color: C.red, padding: '2px 0' }}>
          <span>{a.price}</span><span style={{ color: C.muted }}>{a.qty}</span>
        </div>
      ))}
    </div>
  );
}