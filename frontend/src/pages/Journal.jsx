import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { C, S } from '../theme';

const FIELDS = ['setup', 'whatHappened', 'whatWorked', 'whatFailed', 'improve'];

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({ ticker: 'NIFTY 50', setup: '', whatHappened: '', whatWorked: '', whatFailed: '', improve: '' });

  useEffect(() => { api.journal().then(setEntries); }, []);

  const save = async () => {
    const r = await api.addJournal(form);
    setEntries(r);
    setForm({ ticker: 'NIFTY 50', setup: '', whatHappened: '', whatWorked: '', whatFailed: '', improve: '' });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
      <div style={S.card}>
        <h1 style={{ ...S.h1, marginBottom: 12 }}>Trade Journal</h1>
        <input value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value })} placeholder="Ticker"
          style={{ width: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 9, fontFamily: 'inherit', marginBottom: 8, boxSizing: 'border-box' }} />
        {FIELDS.map(f => (
          <textarea key={f} value={form[f]} onChange={e => setForm({ ...form, [f]: e.target.value })} placeholder={f}
            style={{ width: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 9, fontFamily: 'inherit', marginBottom: 8, minHeight: 54, boxSizing: 'border-box' }} />
        ))}
        <button style={S.btn(true)} onClick={save}>Log journal entry</button>
      </div>
      <div style={S.card}>
        <div style={S.label}>History</div>
        {entries.map((e, i) => (
          <div key={i} style={{ borderBottom: `1px solid ${C.border}`, padding: '10px 0', fontSize: 12.5 }}>
            <b>{e.ticker}</b> <span style={{ color: C.muted }}>{new Date(e.ts).toLocaleString()}</span>
            {FIELDS.map(f => e[f] && <div key={f} style={{ color: C.muted, marginTop: 4 }}><b style={{ color: C.text }}>{f}:</b> {e[f]}</div>)}
          </div>
        ))}
        {!entries.length && <div style={{ color: C.muted, fontSize: 12 }}>No entries yet — log your first paper trade.</div>}
      </div>
    </div>
  );
}