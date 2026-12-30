import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr, pct } from '../theme';
import TVChart from '../chart/TVChart';
import { INDICATOR_LIST } from '../chart/indicators';
import Watchlist from '../components/Watchlist';

const TFS = ['1m', '5m', '15m', '1h', '1D'];

export default function TerminalPro() {
  const [universe, setUniverse] = useState({});
  const [quotes, setQuotes] = useState({});
  const [symbol, setSymbol] = useState('NIFTY 50');
  const [tf, setTf] = useState('5m');
  const [candles, setCandles] = useState([]);
  const [active, setActive] = useState(['ema9', 'ema21', 'vwap', 'volume']);
  const [showInd, setShowInd] = useState(false);
  const [side, setSide] = useState('BUY');
  const [qty, setQty] = useState(50);
  const [msg, setMsg] = useState(null);
  const [feed, setFeed] = useState(null);

  useEffect(() => { api.universe().then(setUniverse); fetch('/api/feed/status').then(r => r.json()).then(setFeed).catch(() => {}); }, []);
  useEffect(() => {
    const syms = Object.values(universe).flat().map(s => s.symbol);
    if (!syms.length) return;
    const load = () => syms.forEach(sy => api.quote(sy).then(q => setQuotes(p => ({ ...p, [sy]: q }))));
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, [universe]);
  useEffect(() => {
    const load = () => api.candles(symbol, tf, 200).then(d => setCandles(d.candles || []));
    load(); const t = setInterval(load, 4000); return () => clearInterval(t);
  }, [symbol, tf]);

  const q = quotes[symbol] || {};
  const up = (q.chg || 0) >= 0;
  const toggleInd = id => setActive(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);

  const place = async () => {
    const r = await api.placeOrder({ symbol, side, qty: Number(qty), type: 'MARKET' });
    setMsg(r.error ? { err: true, text: r.error } : { err: false, text: `${side} ${qty} ${symbol} @ ${inr(r.order.price)} — ${r.live ? 'LIVE ORDER SENT TO BROKER' : 'paper order filled'}` });
    setTimeout(() => setMsg(null), 5000);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr 280px', gap: 14 }}>
      <Watchlist universe={universe} quotes={quotes} selected={symbol} onSelect={setSymbol} />

      <div style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span style={{ fontSize: 20, fontWeight: 800 }}>{symbol}</span>{' '}
            <span style={{ color: up ? C.green : C.red, fontSize: 18, fontWeight: 700 }}>{q.price ? inr(q.price) : '—'}</span>{' '}
            <span style={{ color: up ? C.green : C.red }}>{q.chg !== undefined ? pct(q.chg) : ''}</span>
            {feed && <span style={{ marginLeft: 10, ...S.badge(feed.live ? C.green : C.amber) }}>{feed.live ? 'LIVE FEED · ' + feed.provider : 'SIMULATED FEED'}</span>}
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {TFS.map(t => <button key={t} style={S.btn(tf === t)} onClick={() => setTf(t)}>{t}</button>)}
            <button style={S.btn(showInd)} onClick={() => setShowInd(!showInd)}>Indicators</button>
          </div>
        </div>

        {showInd && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, padding: 10, background: C.panel2, borderRadius: 8, border: `1px solid ${C.border}` }}>
            {INDICATOR_LIST.map(ind => (
              <button key={ind.id} style={{ ...S.btn(active.includes(ind.id)), fontSize: 11, padding: '5px 10px' }} onClick={() => toggleInd(ind.id)}>
                {ind.name}
              </button>
            ))}
          </div>
        )}

        <TVChart candles={candles} active={active} height={500} showPatterns />
      </div>

      <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
        <div style={S.card}>
          <div style={S.label}>Trade ticket</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button style={{ ...S.btn(side === 'BUY'), flex: 1, ...(side === 'BUY' ? { background: C.green, borderColor: C.green } : {}) }} onClick={() => setSide('BUY')}>BUY</button>
            <button style={{ ...S.btn(side === 'SELL'), flex: 1, ...(side === 'SELL' ? { background: C.red, borderColor: C.red } : {}) }} onClick={() => setSide('SELL')}>SELL</button>
          </div>
          <input value={qty} onChange={e => setQty(e.target.value)} type="number" min="1"
            style={{ width: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginBottom: 10, boxSizing: 'border-box' }} />
          <button style={{ ...S.btn(true), width: '100%', padding: 12, fontSize: 14 }} onClick={place}>{side} {symbol}</button>
          {msg && <div style={{ marginTop: 10, fontSize: 12, color: msg.err ? C.red : C.green }}>{msg.text}</div>}
          <div style={{ color: C.muted, fontSize: 11, marginTop: 10 }}>
            Orders are paper unless a live broker is connected in the Broker tab and LIVE_TRADING is enabled on the server.
          </div>
        </div>
        <div style={S.card}>
          <div style={S.label}>Market depth</div>
          <DepthMini symbol={symbol} />
        </div>
      </div>
    </div>
  );
}

function DepthMini({ symbol }) {
  const [of, setOf] = useState(null);
  useEffect(() => {
    const load = () => api.orderflow(symbol).then(setOf);
    load(); const t = setInterval(load, 3000); return () => clearInterval(t);
  }, [symbol]);
  if (!of) return <div style={{ color: C.muted, fontSize: 12 }}>loading…</div>;
  return (
    <div style={{ fontSize: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ color: C.green }}>Δ {of.delta >= 0 ? '+' : ''}{of.delta}</span>
        <span style={{ color: C.muted }}>{of.imbalance}</span>
      </div>
      {of.bids.slice(0, 4).map((b, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', color: C.green }}>
          <span>{b.price}</span><span style={{ color: C.muted }}>{b.qty}</span>
        </div>
      ))}
      {of.asks.slice(0, 4).map((a, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', color: C.red }}>
          <span>{a.price}</span><span style={{ color: C.muted }}>{a.qty}</span>
        </div>
      ))}
    </div>
  );
}