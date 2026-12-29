import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const C = {
  bg: '#0b0f14', panel: '#121821', border: '#1e2733',
  green: '#2ee6a8', red: '#ff5c6c', text: '#e6edf3', muted: '#8b98a9', accent: '#4da3ff'
};

const s = {
  page: { background: C.bg, color: C.text, minHeight: '100vh', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', padding: '32px' },
  title: { fontSize: '28px', fontWeight: 700, letterSpacing: '2px' },
  sub: { color: C.muted, marginBottom: '24px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' },
  card: { background: C.panel, border: `1px solid ${C.border}`, borderRadius: '10px', padding: '18px' },
  label: { color: C.muted, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px' },
  big: { fontSize: '32px', fontWeight: 700, marginTop: '6px' },
  row: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${C.border}` },
  badge: (ok) => ({ color: ok ? C.green : C.red, border: `1px solid ${ok ? C.green : C.red}`, borderRadius: '999px', padding: '2px 10px', fontSize: '12px' })
};

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

function App() {
  const [health, setHealth] = useState(null);
  const [signals, setSignals] = useState([]);
  const [prices, setPrices] = useState({});
  const [bot, setBot] = useState(null);

  const load = async () => {
    try {
      const [h, sg, p, b] = await Promise.all([
        fetch('/health').then(r => r.json()),
        fetch('/api/signals').then(r => r.json()),
        fetch('/api/prices').then(r => r.json()),
        fetch('/api/bot').then(r => r.json())
      ]);
      setHealth(h); setSignals(sg); setPrices(p); setBot(b);
    } catch { setHealth({ status: 'unreachable' }); }
  };

  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);

  const ok = health && health.status === 'ok';

  return (
    <div style={s.page}>
      <div style={s.title}>BCS ALGO <span style={{ color: C.accent }}>TRADING</span></div>
      <div style={s.sub}>Automated signal platform · India Bot · paper trading</div>

      <div style={s.grid}>
        <div style={s.card}>
          <div style={s.label}>Platform status</div>
          <div style={s.big}><span style={s.badge(ok)}>{ok ? 'OPERATIONAL' : 'DEGRADED'}</span></div>
          <div style={{ color: C.muted, marginTop: 8 }}>uptime {health ? Math.floor(health.uptime) : 0}s</div>
        </div>

        <div style={s.card}>
          <div style={s.label}>India Bot</div>
          <div style={s.big}>{bot ? bot.mode : '—'}</div>
          <div style={{ color: C.muted, marginTop: 8 }}>
            ticks {bot ? bot.ticks : 0} · last {bot ? bot.lastTick : '—'}
          </div>
        </div>

        <div style={s.card}>
          <div style={s.label}>Portfolio value</div>
          <div style={s.big}>{inr(100000)}</div>
          <div style={{ color: C.green, marginTop: 8 }}>paper capital</div>
        </div>

        <div style={s.card}>
          <div style={s.label}>Watchlist prices</div>
          {Object.entries(prices).map(([sym, px]) => (
            <div key={sym} style={s.row}><span>{sym}</span><span>{inr(px)}</span></div>
          ))}
          {Object.keys(prices).length === 0 && <div style={{ color: C.muted, marginTop: 8 }}>waiting for India Bot…</div>}
        </div>

        <div style={{ ...s.card, gridColumn: '1 / -1' }}>
          <div style={s.label}>Latest signals</div>
          {signals.map((sig, i) => (
            <div key={i} style={s.row}>
              <span>{sig.symbol}</span>
              <span style={{ color: sig.side === 'BUY' ? C.green : C.red }}>{sig.side}</span>
              <span>{inr(sig.price)}</span>
              <span style={{ color: C.muted }}>{sig.reason}</span>
            </div>
          ))}
          {signals.length === 0 && <div style={{ color: C.muted, marginTop: 8 }}>no signals yet — bot is warming up</div>}
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);