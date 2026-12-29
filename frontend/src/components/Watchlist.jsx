import React from 'react';
import { C, S, pct } from '../theme';

export default function Watchlist({ universe, quotes, selected, onSelect }) {
  return (
    <div style={{ ...S.card, padding: 12, maxHeight: 560, overflowY: 'auto' }}>
      {Object.entries(universe).map(([group, syms]) => (
        <div key={group} style={{ marginBottom: 14 }}>
          <div style={{ ...S.label, marginBottom: 6 }}>{group}</div>
          {syms.map(sy => {
            const q = quotes[sy.symbol] || {};
            const up = (q.chg || 0) >= 0;
            const active = selected === sy.symbol;
            return (
              <div key={sy.symbol} onClick={() => onSelect(sy.symbol)}
                style={{
                  display: 'flex', justifyContent: 'space-between', padding: '7px 10px',
                  borderRadius: 8, cursor: 'pointer', fontSize: 12.5,
                  background: active ? '#16202c' : 'transparent',
                  border: `1px solid ${active ? C.blue : 'transparent'}`
                }}>
                <span style={{ color: active ? C.text : C.muted, fontWeight: active ? 700 : 400 }}>{sy.symbol}</span>
                <span style={{ color: up ? C.green : C.red }}>{q.price ? q.price.toLocaleString('en-IN') : '—'} {q.chg !== undefined ? pct(q.chg) : ''}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}