import React, { useState } from 'react';
import { api } from '../api';
import { C, S, inr } from '../theme';

const STEPS = ['MARKETS', 'AI', 'NEWS', 'RESEARCH', 'SIGNAL', 'RISK', 'TRADE PLAN', 'JOURNAL'];

const decisionColor = (v) => {
  if (!v) return C.muted;
  const t = String(v).toUpperCase();
  if (t.includes('SETUP FOUND') || t.includes('PASS RISK') || t.includes('APPROVE')) return C.green;
  if (t.includes('REJECT') || t.includes('NO TRADE') || t.includes('REJECT SETUP')) return C.red;
  return C.amber;
};

export default function Agents() {
  const [ticker, setTicker] = useState('NIFTY 50');
  const [report, setReport] = useState(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true); setReport(null);
    const r = await api.runResearch(ticker);
    setReport(r); setRunning(false);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <h1 style={S.h1}>8-Agent Research Pipeline</h1>
        <input value={ticker} onChange={e => setTicker(e.target.value)}
          style={{ background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: '9px 12px', fontFamily: 'inherit', width: 180 }} />
        <button style={S.btn(true)} onClick={run} disabled={running}>{running ? 'agents working…' : 'Run all 8 agents'}</button>
        <span style={S.badge(C.amber)}>PAPER TRADING · EDUCATION ONLY · NOT FINANCIAL ADVICE</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
        {STEPS.map((step, i) => {
          const d = report?.steps?.[i];
          return (
            <div key={step} style={{ ...S.card, opacity: d ? 1 : 0.45 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={S.label}>{i + 1} · {step}</div>
                {d?.verdict && <span style={S.badge(decisionColor(d.verdict))}>{d.verdict}</span>}
              </div>
              {d ? (
                <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                  {d.lines?.map((l, j) => <div key={j} style={{ color: j === 0 ? C.text : C.muted, marginBottom: 4 }}>{l}</div>)}
                </div>
              ) : <div style={{ color: C.muted, fontSize: 12 }}>{running ? 'queued…' : 'run the pipeline to fill this agent'}</div>}
            </div>
          );
        })}
      </div>

      {report?.plan && (
        <div style={{ ...S.card, marginTop: 14, borderColor: C.green }}>
          <div style={S.label}>Final paper trade plan</div>
          <div style={{ display: 'flex', gap: 26, flexWrap: 'wrap', fontSize: 14 }}>
            <span>Ticker <b>{report.plan.ticker}</b></span>
            <span>Direction <b style={{ color: report.plan.direction === 'BUY' ? C.green : C.red }}>{report.plan.direction}</b></span>
            <span>Entry <b>{inr(report.plan.entry)}</b></span>
            <span>Stop <b style={{ color: C.red }}>{inr(report.plan.stop)}</b></span>
            <span>Target <b style={{ color: C.green }}>{inr(report.plan.target)}</b></span>
            <span>R:R <b>{report.plan.rr}</b></span>
            <span>Size <b>{report.plan.size}</b></span>
          </div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>{report.plan.thesis} · Invalidation: {report.plan.invalidation}</div>
        </div>
      )}
    </div>
  );
}