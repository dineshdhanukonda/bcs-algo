import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr } from '../theme';

export default function Orderflow() {
  const [sym, setSym] = useState('NIFTY 50');
  const [of, setOf] = useState(null);

  useEffect(() => {
    const load = () => api.orderflow(sym).then(setOf);
    load(); const t = setInterval(load, 4000); return () => clearInterval(t);
  }, [sym]);

  const maxQty = of ? Math.max(...of.bids.concat(of.asks).map(o => o.qty), 1) : 1;

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
        <h1 style={S.h1}>Orderflow</h1>
        {['NIFTY 50', 'BANKNIFTY', 'SENSEX', 'RELIANCE', 'TCS'].map(sy =>
          <button key={sy} style={S.btn(sym === sy)} onClick={() => setSym(sy)}>{sy}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
        <div style={S.card}>
          <div style={S.label}>Bids (buy pressure)</div>
          {(of?.bids || []).map((o, i) => (
            <div key={i} style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', padding: '6px 8px', fontSize: 12.5 }}>
              <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${(o.qty / maxQty) * 100}%`, background: 'rgba(46,230,168,0.12)' }} />
              <span style={{ color: C.green, position: 'relative' }}>{inr(o.price)}</span>
              <span style={{ position: 'relative' }}>{o.qty}</span>
            </div>
          ))}
        </div>
        <div style={{ ...S.card, textAlign: 'center' }}>
          <div style={S.label}>Flow summary</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: (of?.delta || 0) >= 0 ? C.green : C.red }}>{of?.delta >= 0 ? '+' : ''}{of?.delta}</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>delta (buy − sell volume)</div>
          <div style={{ marginTop: 16, fontSize: 13 }}>imbalance <b style={{ color: C.blue }}>{of?.imbalance}</b></div>
          <div style={{ marginTop: 6, fontSize: 13 }}>CVD <b>{of?.cvd}</b></div>
          <div style={{ marginTop: 6, fontSize: 13 }}>POC <b>{of?.poc ? inr(of.poc) : '—'}</b></div>
          <div style={{ color: C.muted, fontSize: 11, marginTop: 12 }}>Simulated feed · swap with live broker data via feed adapter</div>
        </div>
        <div style={S.card}>
          <div style={S.label}>Asks (sell pressure)</div>
          {(of?.asks || []).map((o, i) => (
            <div key={i} style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', padding: '6px 8px', fontSize: 12.5 }}>
              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(o.qty / maxQty) * 100}%`, background: 'rgba(255,92,108,0.12)' }} />
              <span style={{ color: C.red, position: 'relative' }}>{inr(o.price)}</span>
              <span style={{ position: 'relative' }}>{o.qty}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ ...S.card, marginTop: 14 }}>
        <div style={S.label}>Recent trades (tape)</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(of?.tape || []).map((t, i) => (
            <span key={i} style={{ fontSize: 12, color: t.side === 'BUY' ? C.green : C.red }}>{inr(t.price)}×{t.qty}</span>
          ))}
        </div>
      </div>
    </div>
  );
}