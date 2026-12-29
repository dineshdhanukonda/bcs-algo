import React from 'react';

export default function Logo({ size = 34 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width={size} height={size}>
        <rect width="64" height="64" rx="14" fill="#0b0f14" stroke="#1e2733"/>
        <path d="M12 44 L22 30 L30 36 L42 18 L52 24" stroke="#2ee6a8" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="42" cy="18" r="4" fill="#4da3ff"/>
      </svg>
      <div style={{ lineHeight: 1 }}>
        <div style={{ fontWeight: 800, letterSpacing: 3, fontSize: 18, color: '#e6edf3' }}>
          BCS<span style={{ color: '#2ee6a8' }}>·</span>ALGO
        </div>
        <div style={{ fontSize: 10, color: '#8b98a9', letterSpacing: 2 }}>TRADING TERMINAL</div>
      </div>
    </div>
  );
}