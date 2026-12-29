import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr, pct } from '../theme';
import Chart from '../components/Chart';
import Watchlist from '../components/Watchlist';

const TFS = ['1m', '5m', '15m', '1h', '1D'];

export default function Terminal() {
  const [universe, setUniverse] = useState({});
  const [quotes, setQuotes] = useState({});
  const [symbol, setSymbol] = useState('NIFTY 50');
  const [tf, setTf] = useState('5m');
  const [candles, setCandles] = useState([]);
  const [side, setSide] = useState('BUY');
  const [qty, setQty] = useState(50);
  const [msg, setMsg] = useState(null);
  const [portfolio, setPortfolio] = useState(null);

  useEffect(() => { api.universe().then(setUniverse); api.portfolio().then(setPortfolio); }, []);
  useEffect(() => {
    const load = () => {
      const syms = Object.values(universe).flat().map(s => s.symbol);
      syms.forEach(sy => api.quote(sy).then(q => setQuotes(prev => ({ ...prev, [sy]: q }))));
    };
    if (Object.keys(universe).length) { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }
  }, [universe]);
  useEffect(() => {
    const load = () => api.candles(symbol, tf, 150).then(d => setCandles(d.candles || []));
    load(); const t = setInterval(load, 4000); return () => clearInterval(t);
  }, [symbol, tf]);

  const q = quotes[symbol] || {};
  const up = (q.chg || 0) >= 0;

  const place = async () => {
    const r = await api.placeOrder({ symbol, side, qty: Number(qty), type: 'MARKET' });
    setMsg(r.error ? { err: true, text: r.error } : { err: false, text: `${side} ${qty} ${symbol} @ ${inr(r.order.price)} — paper order filled` });
    api.portfolio().then(setPortfolio);
    setTimeout(() => setMsg(null), 4000);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr 290px', gap: 14 }}>
      <Watchlist universe={universe} quotes={quotes} selected={symbol} onSelect={setSymbol} />

      <div style={S.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <span style={{ fontSize: 20, fontWeight: 800 }}>{symbol}</span>{' '}
            <span style={{ color: up ? C.green : C.red, fontSize: 18, fontWeight: 700 }}>{q.price ? inr(q.price) : '—'}</span>{' '}
            <span style={{ color: up ? C.green : C.red }}>{q.chg !== undefined ? pct(q.chg) : ''}</span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {TFS.map(t => <button key={t} style={S.btn(tf === t)} onClick={() => setTf(t)}>{t}</button>)}
          </div>
        </div>
        <Chart candles={candles} />
      </div>

      <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
        <div style={S.card}>
          <div style={S.label}>Paper trade ticket</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button style={{ ...S.btn(side === 'BUY'), flex: 1, ...(side === 'BUY' ? { background: C.green, borderColor: C.green } : {}) }} onClick={() => setSide('BUY')}>BUY</button>
            <button style={{ ...S.btn(side === 'SELL'), flex: 1, ...(side === 'SELL' ? { background: C.red, borderColor: C.red } : {}) }} onClick={() => setSide('SELL')}>SELL</button>
          </div>
          <input value={qty} onChange={e => setQty(e.target.value)} type="number" min="1"
            style={{ width: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginBottom: 10, boxSizing: 'border-box' }} />
          <button style={{ ...S.btn(true), width: '100%', padding: 12, fontSize: 14 }} onClick={place}>
            {side} {symbol} · PAPER
          </button>
          {msg && <div style={{ marginTop: 10, fontSize: 12, color: msg.err ? C.red : C.green }}>{msg.text}</div>}
          <div style={{ color: C.muted, fontSize: 11, marginTop: 10 }}>Paper trading only — no real orders, no financial advice.</div>
        </div>

        <div style={S.card}>
          <div style={S.label}>Portfolio (paper)</div>
          {portfolio ? (
            <>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{inr(portfolio.equity)}</div>
              <div style={{ color: portfolio.pnl >= 0 ? C.green : C.red, marginTop: 4 }}>P&L {inr(portfolio.pnl)}</div>
              <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>cash {inr(portfolio.cash)} · {portfolio.positions?.length || 0} positions</div>
              {(portfolio.positions || []).map(p => (
                <div key={p.symbol} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '5px 0', borderBottom: `1px solid ${C.border}` }}>
                  <span>{p.symbol}</span><span style={{ color: p.qty > 0 ? C.green : C.red }}>{p.qty}</span>
                </div>
              ))}
            </>
          ) : '—'}
        </div>
      </div>
    </div>
  );
}