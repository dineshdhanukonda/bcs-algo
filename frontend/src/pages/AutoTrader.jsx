import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S, inr } from '../theme';

export default function AutoTrader() {
  const [st, setSt] = useState(null);

  useEffect(() => {
    const load = () => api.autoTrader().then(setSt);
    load(); const t = setInterval(load, 3000); return () => clearInterval(t);
  }, []);

  const toggle = async () => { const r = await api.toggleAuto(!st?.enabled); setSt(r); };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
        <h1 style={S.h1}>Auto Trader — algo execution</h1>
        <button style={{ ...S.btn(true), background: st?.enabled ? C.green : C.red, borderColor: st?.enabled ? C.green : C.red }}
          onClick={toggle}>{st?.enabled ? 'ENGINE ON — click to stop' : 'ENGINE OFF — click to start'}</button>
        <span style={S.badge(C.amber)}>PAPER ONLY · NO REAL MONEY</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 14 }}>
        <div style={S.card}>
          <div style={S.label}>Strategy stack</div>
          {(st?.strategies || []).map((s2, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
              <span>{s2.name}</span>
              <span style={S.badge(s2.on ? C.green : C.muted)}>{s2.on ? 'ACTIVE' : 'OFF'}</span>
            </div>
          ))}
          <div style={{ color: C.muted, fontSize: 12, marginTop: 12 }}>{st?.note}</div>
        </div>
        <div style={S.card}>
          <div style={S.label}>Execution log</div>
          {(st?.log || []).map((l, i) => (
            <div key={i} style={{ fontSize: 12.5, padding: '6px 0', borderBottom: `1px solid ${C.border}`, color: l.includes('BUY') ? C.green : l.includes('SELL') ? C.red : C.muted }}>
              {l}
            </div>
          ))}
          {!st?.log?.length && <div style={{ color: C.muted, fontSize: 12 }}>engine idle — start it to see automatic paper executions</div>}
        </div>
      </div>
    </div>
  );
}