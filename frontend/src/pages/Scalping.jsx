import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr } from '../theme';
import Chart from '../components/Chart';

export default function Scalping() {
  const [data, setData] = useState(null);
  const [candles, setCandles] = useState([]);

  useEffect(() => {
    const load = () => {
      api.scalping().then(setData);
      api.candles('NIFTY 50', '5m', 120).then(d => setCandles(d.candles || []));
    };
    load(); const t = setInterval(load, 10000); return () => clearInterval(t);
  }, []);

  const sigColor = (s) => s === 'BUY' ? C.green : s === 'SELL' ? C.red : C.amber;

  return (
    <div>
      <h1 style={{ ...S.h1, marginBottom: 14 }}>Nifty 50 Scalping Desk — 7 agents</h1>
      <div style={{ ...S.card, marginBottom: 14 }}><Chart candles={candles} height={320} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 14 }}>
        {(data?.agents || []).map((a, i) => (
          <div key={i} style={{ ...S.card, borderColor: a.signal === 'NO TRADE' ? C.border : sigColor(a.signal) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{i + 1}. {a.name}</div>
              <span style={S.badge(sigColor(a.signal))}>{a.signal}</span>
            </div>
            <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>{a.reason}</div>
            {a.signal !== 'NO TRADE' && (
              <div style={{ display: 'flex', gap: 14, marginTop: 10, fontSize: 12 }}>
                <span>entry <b>{inr(a.entry)}</b></span>
                <span>SL <b style={{ color: C.red }}>{inr(a.stop)}</b></span>
                <span>T1 <b style={{ color: C.green }}>{inr(a.target1)}</b></span>
                <span>T2 <b style={{ color: C.green }}>{inr(a.target2)}</b></span>
                <span>RR <b>{a.rr}</b></span>
              {data && <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <span style={S.badge(C.blue)}>5m trend: {data.trend5m}</span>
                <span style={S.badge(C.amber)}>15m trend: {data.trend15m}</span>
                <span style={S.badge(data.price ? C.green : C.red)}>NIFTY {data.price}</span>
              </div>}
              </div>
            )}
            <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>invalidation: {a.invalidation} · confidence {a.score}/10</div>
          </div>
        ))}
      </div>
      <div style={{ color: C.muted, fontSize: 12, marginTop: 12 }}>{data?.disclaimer}</div>
    </div>
    
  );
}