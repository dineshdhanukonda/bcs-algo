import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, NavLink } from 'react-router-dom';
import { C, mono } from './theme';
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

function App() {
  return (
    <div style={{ background: C.bg, color: C.text, minHeight: '100vh', fontFamily: mono }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 22px', borderBottom: `1px solid ${C.border}`, background: C.panel, flexWrap: 'wrap', gap: 10 }}>
        <Logo />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              style={({ isActive }) => ({
                color: isActive ? '#06101c' : C.muted, background: isActive ? C.green : 'transparent',
                border: `1px solid ${isActive ? C.green : C.border}`, borderRadius: 8,
                padding: '8px 14px', textDecoration: 'none', fontSize: 12.5, fontWeight: 700
              })}>{label}</NavLink>
          ))}
        </div>
        <span style={{ color: C.muted, fontSize: 11 }}>BCS·ALGO v3 · paper by default</span>
      </div>
      <div style={{ padding: 18 }}>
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