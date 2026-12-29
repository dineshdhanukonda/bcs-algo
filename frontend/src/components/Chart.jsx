import React, { useEffect, useRef, useState } from 'react';
import { C, mono } from '../theme';

function ema(vals, len) {
  const k = 2 / (len + 1); const out = [];
  vals.forEach((v, i) => out.push(i === 0 ? v : v * k + out[i - 1] * (1 - k)));
  return out;
}
function vwap(candles) {
  let cumPV = 0, cumV = 0; const out = [];
  candles.forEach(c => { const tp = (c.h + c.l + c.c) / 3; cumPV += tp * c.v; cumV += c.v; out.push(cumV ? cumPV / cumV : tp); });
  return out;
}

export default function Chart({ candles, height = 460, showVWAP = true, showEMA = true }) {
  const ref = useRef(null);
  const [cross, setCross] = useState(null);

  useEffect(() => {
    const cv = ref.current; if (!cv || !candles?.length) return;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = height;
    cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext('2d'); x.scale(dpr, dpr);

    const padR = 64, padB = 64, padT = 12;
    const plotW = W - padR, plotH = H - padB - padT;
    const n = candles.length;
    const hi = Math.max(...candles.map(c => c.h)), lo = Math.min(...candles.map(c => c.l));
    const range = (hi - lo) || 1; const pad = range * 0.08;
    const max = hi + pad, min = lo - pad;
    const cw = plotW / n, bw = Math.max(1.5, cw * 0.62);
    const yP = p => padT + plotH - ((p - min) / (max - min)) * plotH;

    x.fillStyle = C.panel2; x.fillRect(0, 0, W, H);

    x.strokeStyle = '#1a2330'; x.lineWidth = 1; x.font = `10px ${mono}`; x.fillStyle = C.muted;
    for (let i = 0; i <= 5; i++) {
      const p = min + ((max - min) * i) / 5, yy = yP(p);
      x.beginPath(); x.moveTo(0, yy); x.lineTo(plotW, yy); x.stroke();
      x.fillText(p.toFixed(2), plotW + 6, yy + 3);
    }

    const closes = candles.map(c => c.c);
    if (showEMA) {
      [[9, C.blue], [21, C.amber]].forEach(([len, color]) => {
        const e = ema(closes, len);
        x.strokeStyle = color; x.lineWidth = 1.4; x.beginPath();
        e.forEach((v, i) => { const px = i * cw + cw / 2; i ? x.lineTo(px, yP(v)) : x.moveTo(px, yP(v)); });
        x.stroke();
      });
    }
    if (showVWAP) {
      const vw = vwap(candles);
      x.strokeStyle = '#c792ea'; x.lineWidth = 1.6; x.setLineDash([4, 3]); x.beginPath();
      vw.forEach((v, i) => { const px = i * cw + cw / 2; i ? x.lineTo(px, yP(v)) : x.moveTo(px, yP(v)); });
      x.stroke(); x.setLineDash([]);
    }

    const maxV = Math.max(...candles.map(c => c.v)) || 1;
    candles.forEach((c, i) => {
      const cx = i * cw + cw / 2, up = c.c >= c.o;
      const col = up ? C.green : C.red;
      x.strokeStyle = col; x.beginPath(); x.moveTo(cx, yP(c.h)); x.lineTo(cx, yP(c.l)); x.stroke();
      x.fillStyle = col;
      const yo = yP(c.o), yc = yP(c.c);
      x.fillRect(cx - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yc - yo)));
      x.globalAlpha = 0.45;
      const vh = (c.v / maxV) * 48;
      x.fillRect(cx - bw / 2, H - 18 - vh, bw, vh);
      x.globalAlpha = 1;
    });

    const last = candles[n - 1];
    x.strokeStyle = last.c >= last.o ? C.green : C.red; x.setLineDash([2, 2]);
    x.beginPath(); x.moveTo(0, yP(last.c)); x.lineTo(plotW, yP(last.c)); x.stroke(); x.setLineDash([]);
    x.fillStyle = last.c >= last.o ? C.green : C.red;
    x.fillRect(plotW, yP(last.c) - 9, padR, 18);
    x.fillStyle = '#06101c'; x.font = `bold 10px ${mono}`;
    x.fillText(last.c.toFixed(2), plotW + 6, yP(last.c) + 3);

    if (cross) {
      x.strokeStyle = '#3a4a5f'; x.setLineDash([3, 3]);
      x.beginPath(); x.moveTo(cross.x, 0); x.lineTo(cross.x, H - 18); x.stroke();
      x.beginPath(); x.moveTo(0, cross.y); x.lineTo(plotW, cross.y); x.stroke();
      x.setLineDash([]);
      const idx = Math.min(n - 1, Math.max(0, Math.floor(cross.x / cw)));
      const c = candles[idx];
      x.fillStyle = C.text; x.font = `11px ${mono}`;
      x.fillText(`O ${c.o.toFixed(2)}  H ${c.h.toFixed(2)}  L ${c.l.toFixed(2)}  C ${c.c.toFixed(2)}  V ${c.v}`, 8, H - 4);
    } else {
      x.fillStyle = C.muted; x.font = `11px ${mono}`;
      x.fillText('EMA9 · EMA21 · VWAP(—) · volume', 8, H - 4);
    }
  }, [candles, height, cross, showVWAP, showEMA]);

  return (
    <canvas
      ref={ref}
      style={{ width: '100%', height, display: 'block', borderRadius: 8, cursor: 'crosshair' }}
      onMouseMove={e => {
        const r = ref.current.getBoundingClientRect();
        setCross({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setCross(null)}
    />
  );
}