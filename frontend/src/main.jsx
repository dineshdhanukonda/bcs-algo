import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, NavLink } from 'react-router-dom';
import { C, mono, num, inr, pct } from './theme';
import Logo from './components/Logo';
import TerminalPro from './pages/TerminalPro';
import Agents from './pages/Agents';
import Scalping from './pages/Scalping';
import Orderflow from './pages/Orderflow';
import AutoTrader from './pages/AutoTrader';
import Journal from './pages/Journal';
import BrokerConnect from './pages/BrokerConnect';

const NAV = [
  ['/', 'Terminal'], ['/agents', '8 Agents'], ['/scalping', 'Nifty Scalping'],
  ['/orderflow', 'Orderflow'], ['/auto', 'Auto Trader'], ['/journal', 'Journal'], ['/brokers', 'Brokers']
];

function Ticker() {
  const [q, setQ] = useState({});
  useEffect(() => {
    const load = () => ['NIFTY 50', 'BANKNIFTY', 'SENSEX', 'INDIA VIX'].forEach(s =>
      fetch('/api/quote/' + encodeURIComponent(s)).then(r => r.json()).then(d => setQ(p => ({ ...p, [s]: d }))).catch(() => {}));
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);
  return (
    <div style={{ display: 'flex', gap: 18, ...num }}>
      {Object.entries(q).map(([s, d]) => (
        <span key={s} style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'baseline' }}>
          <span style={{ color: C.muted, fontWeight: 600 }}>{s}</span>
          <span style={{ color: (d.chg || 0) >= 0 ? C.green : C.red, fontWeight: 700 }}>{d.price ? Number(d.price).toLocaleString('en-IN') : '—'}</span>
          <span style={{ color: (d.chg || 0) >= 0 ? C.green : C.red, fontSize: 11 }}>{d.chg !== undefined ? pct(d.chg) : ''}</span>
        </span>
      ))}
    </div>
  );
}

function App() {
  return (
    <div style={{ background: C.bg, color: C.text, minHeight: '100vh', fontFamily: mono }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 18px', borderBottom: `1px solid ${C.border}`, background: C.panel, gap: 14, flexWrap: 'wrap', position: 'sticky', top: 0, zIndex: 50 }}>
        <Logo />
        <div style={{ display: 'flex', gap: 2, background: C.bg, borderRadius: 8, padding: 3, border: `1px solid ${C.border}` }}>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              style={({ isActive }) => ({
                color: isActive ? '#fff' : C.muted, background: isActive ? C.blue : 'transparent',
                borderRadius: 6, padding: '7px 13px', textDecoration: 'none', fontSize: 12.5, fontWeight: 600,
                transition: 'all .15s ease'
              })}>{label}</NavLink>
          ))}
        </div>
        <Ticker />
      </div>
      <div style={{ padding: 14 }}>
        <Routes>
          <Route path="/" element={<TerminalPro />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/scalping" element={<Scalping />} />
          <Route path="/orderflow" element={<Orderflow />} />
          <Route path="/auto" element={<AutoTrader />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/brokers" element={<BrokerConnect />} />
        </Routes>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<HashRouter><App /></HashRouter>);