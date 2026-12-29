export const C = {
  bg: '#0b0f14', panel: '#121821', panel2: '#0f151d', border: '#1e2733',
  green: '#2ee6a8', red: '#ff5c6c', amber: '#ffb454', blue: '#4da3ff',
  text: '#e6edf3', muted: '#8b98a9'
};

export const mono = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

export const S = {
  card: { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 18 },
  label: { color: C.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 },
  h1: { fontSize: 22, fontWeight: 800, letterSpacing: 1, margin: 0 },
  btn: (active) => ({
    background: active ? C.blue : 'transparent', color: active ? '#06101c' : C.text,
    border: `1px solid ${active ? C.blue : C.border}`, borderRadius: 8,
    padding: '8px 14px', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600
  }),
  badge: (color) => ({ color, border: `1px solid ${color}`, borderRadius: 999, padding: '2px 10px', fontSize: 11, fontWeight: 600 })
};

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const pct = (n) => (n >= 0 ? '+' : '') + Number(n || 0).toFixed(2) + '%';