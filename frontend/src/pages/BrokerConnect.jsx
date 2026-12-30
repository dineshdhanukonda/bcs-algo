import React, { useEffect, useState } from 'react';
import { C, S } from '../theme';

const BROKERS = [
  { id: 'kite', name: 'Zerodha Kite Connect', cost: '₹2,000/mo API', fields: ['access_token', 'api_key'], note: 'Daily access token from developers.kite.trade, or api_key + access_token pair.' },
  { id: 'upstox', name: 'Upstox API v2', cost: 'Free API', fields: ['access_token'], note: 'Easiest: paste a daily access token. Or use the Login button below for the full OAuth flow.', oauth: true },
  { id: 'dhan', name: 'Dhan HQ API', cost: 'Free API', fields: ['client_id', 'access_token'], note: 'Free with Dhan account. dhanhq.co → DhanHQ API' },
  { id: 'fyers', name: 'Fyers API v3', cost: 'Free API', fields: ['app_id', 'access_token'], note: 'Free with Fyers account. myapi.fyers.in' },
  { id: 'twelvedata', name: 'Twelve Data (Global)', cost: 'Free tier', fields: ['api_key'], note: 'XAUUSD/Gold, crude, BTC, US indices & stocks live. Free key at twelvedata.com/register' }
];

export default function BrokerConnect() {
  const [status, setStatus] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null);

  const refresh = () => fetch('/api/feed/status').then(r => r.json()).then(setStatus).catch(() => {});
  useEffect(() => { refresh(); }, []);

  const connect = async () => {
    const r = await fetch('/api/broker/connect', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broker: selected.id, credentials: form })
    }).then(r => r.json());
    setMsg(r);
    if (r.ok) refresh();
  };

  const oauthLogin = async () => {
    const uri = 'https://bcs-algo.34-131-84-148.sslip.io/broker/callback';
    const r = await fetch('/api/broker/upstox/login-url?api_key=' + encodeURIComponent(form.oauth_key || '') + '&redirect_uri=' + encodeURIComponent(uri)).then(x => x.json());
    if (r.url) window.open(r.url, '_blank');
    else setMsg({ ok: false, message: 'Could not build login URL — enter your api_key first.' });
  };

  return (
    <div>
      <h1 style={{ ...S.h1, marginBottom: 6 }}>Broker Connections — real data + real execution</h1>

      <div style={{ ...S.card, marginBottom: 14, borderColor: C.amber }}>
        <div style={{ color: C.amber, fontWeight: 700, fontSize: 13 }}>COMPLIANCE NOTICE</div>
        <div style={{ color: C.muted, fontSize: 12.5, marginTop: 6, lineHeight: 1.6 }}>
          Personal algo trading via broker APIs is permitted for your own account. Offering algo services, tips, or
          auto-execution to clients in India requires SEBI registration (Research Analyst / Investment Adviser) or
          empanelment as an authorised person of a broker. This platform defaults to paper trading. Live orders
          activate only with broker API keys configured AND LIVE_TRADING=true set on the server — use with your own
          capital, at your own risk. Nothing here is financial advice.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 14 }}>
        {BROKERS.map(b => (
          <div key={b.id}
            style={{ ...S.card, borderColor: selected?.id === b.id ? C.blue : C.border, cursor: 'pointer' }}
            onClick={() => { setSelected(b); setForm({}); setMsg(null); }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{b.name}</div>
            <div style={{ color: C.green, fontSize: 12, marginTop: 4 }}>{b.cost}</div>
            <div style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>{b.note}</div>
            {status?.provider === b.id && <span style={{ ...S.badge(C.green), marginTop: 8, display: 'inline-block' }}>CONNECTED</span>}
          </div>
        ))}
      </div>

      {selected && (
        <div style={S.card}>
          <div style={S.label}>{selected.name} credentials</div>

          {selected.fields.map(f => (
            <input key={f} placeholder={f} type={f.includes('secret') || f.includes('token') ? 'password' : 'text'}
              value={form[f] || ''} onChange={e => setForm({ ...form, [f]: e.target.value })}
              style={{ display: 'block', width: 380, maxWidth: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginBottom: 8 }} />
          ))}

          {selected.oauth && (
            <div style={{ marginTop: 6, marginBottom: 6 }}>
              <div style={{ ...S.label, marginTop: 10 }}>Or use the OAuth login flow</div>
              <input placeholder="your api_key (for OAuth login)" value={form.oauth_key || ''}
                onChange={e => setForm({ ...form, oauth_key: e.target.value })}
                style={{ display: 'block', width: 380, maxWidth: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginBottom: 8 }} />
              <button style={S.btn(false)} onClick={oauthLogin}>Login with Upstox (get fresh token)</button>
              <div style={{ color: C.muted, fontSize: 11.5, marginTop: 6, maxWidth: 520 }}>
                After login you land on a page showing a code — copy it, paste it into the field below together with your api_key and api_secret, then Connect.
              </div>
              <input placeholder="code from redirect page" value={form.code || ''}
                onChange={e => setForm({ ...form, code: e.target.value })}
                style={{ display: 'block', width: 380, maxWidth: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginTop: 8 }} />
              <input placeholder="api_secret (only for the code exchange)" type="password" value={form.api_secret || ''}
                onChange={e => setForm({ ...form, api_secret: e.target.value })}
                style={{ display: 'block', width: 380, maxWidth: '100%', background: C.panel2, color: C.text, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, fontFamily: 'inherit', marginTop: 8 }} />
            </div>
          )}

          <button style={{ ...S.btn(true), marginTop: 8 }} onClick={connect}>Connect & validate</button>
          {msg && <div style={{ marginTop: 10, fontSize: 12.5, color: msg.ok ? C.green : C.red }}>{msg.message}</div>}
          <div style={{ color: C.muted, fontSize: 11.5, marginTop: 10 }}>
            Credentials are sent to your own backend over HTTPS and stored server-side only. Never share API secrets in chat or repos.
          </div>
        </div>
      )}

      {status && (
        <div style={{ ...S.card, marginTop: 14 }}>
          <div style={S.label}>Current feed</div>
          <div style={{ fontSize: 13 }}>
            Provider <b>{status.provider}</b> · Mode <b style={{ color: status.live ? C.green : C.amber }}>{status.live ? 'LIVE MARKET DATA' : 'SIMULATED'}</b> ·
            Execution <b style={{ color: status.liveTrading ? C.red : C.green }}>{status.liveTrading ? 'LIVE ORDERS ARMED' : 'PAPER ONLY'}</b>
          </div>
        </div>
      )}
    </div>
  );
}