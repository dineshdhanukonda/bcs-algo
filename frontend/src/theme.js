export const C = {
  bg: '#0b0e11',
  panel: '#131722',
  panel2: '#1a1f2e',
  hover: '#232a3b',
  border: '#1e222d',
  borderLight: '#2a2e39',
  text: '#d1d4dc',
  textBright: '#f0f3fa',
  muted: '#787b86',
  green: '#26a69a',
  red: '#ef5350',
  blue: '#2962ff',
  amber: '#f7b924',
  purple: '#ab47bc'
};

export const mono = "'Inter', -apple-system, sans-serif";
export const num = { fontVariantNumeric: 'tabular-nums' };

export const inr = (n, d = 2) =>
  '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

export const pct = (n) => (n >= 0 ? '+' : '') + Number(n).toFixed(2) + '%';

export const S = {
  card: { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 },
  label: { color: C.muted, fontSize: 11, fontWeight: 600, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 },
  h1: { fontSize: 22, fontWeight: 800, color: C.textBright, margin: 0, letterSpacing: -0.3 },
  btn: (active) => ({
    background: active ? C.blue : 'transparent',
    color: active ? '#fff' : C.muted,
    border: `1px solid ${active ? C.blue : C.borderLight}`,
    borderRadius: 6, padding: '6px 12px', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 12, fontWeight: 600,
    transition: 'all .15s ease'
  }),
  iconBtn: {
    background: 'transparent', color: C.muted, border: 'none',
    borderRadius: 6, padding: 6, cursor: 'pointer', fontSize: 14,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
  },
  badge: (color) => ({
    color, border: `1px solid ${color}`, borderRadius: 4,
    padding: '2px 8px', fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4
  }),
  input: {
    background: C.panel2, color: C.text, border: `1px solid ${C.borderLight}`,
    borderRadius: 6, padding: '9px 12px', fontFamily: 'inherit', fontSize: 13,
    outline: 'none', width: '100%', boxSizing: 'border-box'
  }
};