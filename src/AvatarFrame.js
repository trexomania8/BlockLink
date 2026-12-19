import React, { useState, useEffect, useRef } from 'react';
import { PixelPlayerHead } from './config.js';

const h = React.createElement;

export const AVATAR_FRAMES = [
  { id: 'none', name: 'Без рамки' },
  { id: 'uroboros', name: '🐍 Уроборос' },
  { id: 'molten_chain', name: '⛓️ Плавящаяся цепь' },
  { id: 'crescent_crystals', name: '🌙 Полумесяц с кристаллами' },
  { id: 'cute_dragon', name: '🐲 Красный дракон (Ancient)' }
];

function strokePill(ctx, x, y, w, hgt, r) {
  const rad = Math.min(r, w / 2, hgt / 2);
  ctx.beginPath(); ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + hgt, rad); ctx.arcTo(x + w, y + hgt, x, y + hgt, rad);
  ctx.arcTo(x, y + hgt, x, y, rad); ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath(); ctx.stroke();
}

function RealisticMoltenChain3D() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const cvs = canvasRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); let raf;
    const drops = [{ y: 0, v: 0.45, r: 3.4 }, { y: 15, v: 0.65, r: 2.2 }];
    const drawLink = (x, y, ang, rx, ry, heat) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = heat > 0.3 ? 'rgba(234,88,12,0.9)' : 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = heat > 0.3 ? 12 : 6; ctx.shadowOffsetY = heat > 0.3 ? 0 : 4;
      const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
      if (heat > 0.5) { g.addColorStop(0, '#7f1d1d'); g.addColorStop(0.5, '#dc2626'); g.addColorStop(1, '#f97316'); }
      else { g.addColorStop(0, '#f4f4f5'); g.addColorStop(0.3, '#71717a'); g.addColorStop(0.68, '#18181b'); g.addColorStop(1, heat > 0 ? '#ea580c' : '#a1a1aa'); }
      ctx.strokeStyle = '#09090b'; ctx.lineWidth = 7.5; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      ctx.strokeStyle = g; ctx.lineWidth = 4.8; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = heat > 0.5 ? 'rgba(251,146,60,0.9)' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-rx * 0.55, -ry * 0.62); ctx.lineTo(rx * 0.55, -ry * 0.62); ctx.stroke();
      ctx.restore();
    };
    const render = (t) => {
      ctx.clearRect(0, 0, 240, 288); ctx.save(); ctx.translate(120, 114); ctx.rotate(Math.sin(t / 700) * 0.03);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 - 0.25; drawLink(Math.cos(a) * 94, Math.sin(a) * 84, a + Math.PI / 2, 15, 7.5, (i === 2 || i === 3) ? 0.25 : 0); }
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.28; drawLink(Math.cos(a) * 85, Math.sin(a) * 99, a + Math.PI / 2, 16, 8, i === 2 ? 0.35 : 0); }
      drawLink(62, 82, 1.35, 14, 7, 0.25); drawLink(65, 102, 1.48, 13.5, 6.8, 0.9);
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(66, 114, 1, 66, 114, 22);
      glow.addColorStop(0, 'rgba(249,115,22,0.95)'); glow.addColorStop(0.5, 'rgba(220,38,38,0.55)'); glow.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(66, 114, 22, 0, Math.PI * 2); ctx.fill();
      drops.forEach(d => {
        d.y += d.v; if (d.y > 38) d.y = 0; const alpha = 1 - d.y / 38;
        ctx.fillStyle = `rgba(249,115,22,${alpha})`; ctx.beginPath(); ctx.ellipse(66, 115 + d.y, d.r * alpha, (d.r + 2) * alpha, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore(); raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render); return () => cancelAnimationFrame(raf);
  }, []);
  return h('canvas', { ref: canvasRef, width: 240, height: 288, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+56px)] z-20 pointer-events-none' });
}
export function AnimatedAvatar({ profile, isOwner, size = 48, voiceLevel = 0 }) {
  const frame = profile?.avatarFrame || 'none';
  const waveScale = voiceLevel > 0.03 ? 1 + Math.min(0.28, voiceLevel * 1.4) : 1;

  return h('div', { style: { width: size + 'px', height: size + 'px' }, className: 'relative flex items-center justify-center select-none shrink-0' },
    h('style', null, `
      @keyframes crystalTwinkle {
        0%, 100% { opacity: 0.55; transform-box: fill-box; transform-origin: center; transform: scale(0.92); }
        50% { opacity: 1; transform-box: fill-box; transform-origin: center; transform: scale(1.12); }
      }
      @keyframes ancientGlow {
        0%, 100% { filter: drop-shadow(0 0 3px rgba(220,38,38,0.65)); }
        50% { filter: drop-shadow(0 0 8px rgba(239,68,68,0.95)); }
      }
    `),
    voiceLevel > 0.03 && h('div', {
      style: { transform: `scale(${waveScale})`, opacity: Math.min(0.9, 0.35 + voiceLevel * 2) },
      className: 'absolute -inset-1.5 rounded-full bg-gradient-to-tr from-sky-400 via-indigo-400 to-purple-500 blur-[3px] transition-transform duration-75 pointer-events-none z-0'
    }),
    h('div', { className: 'relative z-10 w-full h-full rounded-full overflow-hidden bg-[#141419] border-2 border-zinc-700/90 flex items-center justify-center shadow-lg' },
      h(PixelPlayerHead, { isOwner, avatarUrl: profile?.avatarUrl, eyeColor: profile?.eyeColor })
    ),
    frame === 'uroboros' && h('svg', { viewBox: '0 0 120 120', style: { animationDuration: '22s' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none animate-spin drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]' },
      h('circle', { cx: 60, cy: 61, r: 48.5, fill: 'none', stroke: '#09090b', strokeWidth: 12 }),
      h('circle', { cx: 60, cy: 61, r: 48.5, fill: 'none', stroke: '#f4f4f5', strokeWidth: 9.2 }),
      h('circle', { cx: 60, cy: 61, r: 44.8, fill: 'none', stroke: '#09090b', strokeWidth: 2.3, strokeDasharray: '1.5 2.1' }),
      ...Array.from({ length: 54 }, (_, i) => {
        const deg = i * (360 / 54); if (deg > 248 && deg < 294) return null;
        const rad = (deg * Math.PI) / 180; const x = 60 + Math.cos(rad) * 49.2; const y = 61 + Math.sin(rad) * 49.2;
        return h('g', { key: i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + 90})` },
          h('polygon', { points: '0,-4.2 3.6,0 0,4.2 -3.6,0', fill: '#18181b', stroke: '#ffffff', strokeWidth: 0.75 }),
          h('line', { x1: -1.6, y1: -1.6, x2: 1.6, y2: 1.6, stroke: '#a1a1aa', strokeWidth: 0.55 })
        );
      }),
      h('path', { d: 'M 63 14.5 Q 53 12 45 15.5', fill: 'none', stroke: '#09090b', strokeWidth: 6.5, strokeLinecap: 'round' }),
      h('path', { d: 'M 63 14.5 Q 53 12 45 15.5', fill: 'none', stroke: '#f4f4f5', strokeWidth: 4.3, strokeLinecap: 'round' }),
      h('g', { transform: 'translate(58, 13.5) rotate(12)' },
        h('path', { d: 'M -14 2 C -11 -8, -1 -11, 6 -6 L 2 -1 C -3 -4, -8 -2, -12 3 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.4 }),
        h('path', { d: 'M -13 4 C -9 11, 0 12, 6 7 L 2 4 C -3 6, -8 5, -11 2 Z', fill: '#e4e4e7', stroke: '#09090b', strokeWidth: 1.4 }),
        h('path', { d: 'M 4 -4 L -9 2 L 4 5 Z', fill: '#09090b' }),
        h('polygon', { points: '3.5,-4.5 5.2,0.5 1.8,-3', fill: '#ffffff' }), h('polygon', { points: '3,5 4.8,0.8 1.5,3.8', fill: '#ffffff' }),
        h('path', { d: 'M 3 2 Q 9 5 11 11.5 M 10 9 L 13.5 10.5', fill: 'none', stroke: '#f4f4f5', strokeWidth: 1.1, strokeLinecap: 'round' }),
        h('ellipse', { cx: -5.5, cy: -4.2, rx: 2.3, ry: 1.4, fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.8 }),
        h('line', { x1: -5.5, y1: -5.4, x2: -5.5, y2: -3, stroke: '#09090b', strokeWidth: 1 })
      )
    ),
    frame === 'molten_chain' && h(RealisticMoltenChain3D),
    frame === 'crescent_crystals' && h('svg', { viewBox: '0 0 120 132', className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+44px)] z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(56,189,248,0.45)]' },
      h('defs', null, h('radialGradient', { id: 'lunarSurf', cx: '35%', cy: '35%', r: '70%' }, h('stop', { offset: '0%', stopColor: '#f8fafc' }), h('stop', { offset: '45%', stopColor: '#bae6fd' }), h('stop', { offset: '85%', stopColor: '#60a5fa' }), h('stop', { offset: '100%', stopColor: '#3730a3' }))),
      h('path', { d: 'M 44 10 A 50 50 0 1 0 106 78 A 41 41 0 1 1 44 10 Z', fill: 'url(#lunarSurf)' }),
      h('circle', { cx: 24, cy: 52, r: 3.5, fill: '#93c5fd', opacity: 0.35 }), h('circle', { cx: 31, cy: 76, r: 4.8, fill: '#60a5fa', opacity: 0.3 }),
      h('line', { x1: 36, y1: 99, x2: 36, y2: 113, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '36,112 31.5,119 36,127 40.5,119', fill: '#38bdf8', style: { animation: 'crystalTwinkle 2.1s infinite' } }),
      h('line', { x1: 60, y1: 105, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 0.9 }),
      h('polygon', { points: '60,117 55.5,123.5 60,131 64.5,123.5', fill: '#a855f7', style: { animation: 'crystalTwinkle 1.8s infinite 0.5s' } }),
      h('line', { x1: 86, y1: 94, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '86,108 82,114.5 86,121 90,114.5', fill: '#60a5fa', style: { animation: 'crystalTwinkle 2.4s infinite 1.0s' } })
    ),
    frame === 'cute_dragon' && h('svg', { viewBox: '0 0 120 120', style: { animation: 'ancientGlow 3s ease-in-out infinite' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none' },
      // Внешняя и внутренняя резная каменная плита (стиль фресок Ancient CS2)
      h('path', { d: 'M 22 10 L 98 10 L 110 22 L 110 98 L 98 110 L 22 110 L 10 98 L 10 22 Z', fill: 'none', stroke: '#09090b', strokeWidth: 6.5 }),
      h('path', { d: 'M 22 10 L 98 10 L 110 22 L 110 98 L 98 110 L 22 110 L 10 98 L 10 22 Z', fill: 'none', stroke: '#dc2626', strokeWidth: 2.8 }),
      h('path', { d: 'M 25 14 L 95 14 L 106 25 L 106 95 L 95 106 L 25 106 L 14 95 L 14 25 Z', fill: 'none', stroke: '#991b1b', strokeWidth: 1.2, strokeDasharray: '6 3' }),
      // Ступенчатые майянские крылья слева и справа
      h('polygon', { points: '10,42 1,35 1,45 5,45 5,54 1,54 1,64 10,68', fill: '#b91c1c', stroke: '#09090b', strokeWidth: 1.3 }),
      h('polygon', { points: '110,42 119,35 119,45 115,45 115,54 119,54 119,64 110,68', fill: '#b91c1c', stroke: '#09090b', strokeWidth: 1.3 }),
      // Высеченная угловатая голова дракона сверху по центру
      h('polygon', { points: '42,10 52,4 74,4 80,10 74,15 62,15 62,12 52,12 46,16', fill: '#dc2626', stroke: '#09090b', strokeWidth: 1.4 }),
      h('polygon', { points: '46,6 37,2 43,10', fill: '#991b1b', stroke: '#09090b', strokeWidth: 1.1 }),
      h('polygon', { points: '54,4 47,0 51,8', fill: '#ef4444', stroke: '#09090b', strokeWidth: 1.1 }),
      h('rect', { x: 64, y: 7, width: 4, height: 2.2, fill: '#09090b' }),
      // Высеченный угловатый хвост снизу
      h('polygon', { points: '52,110 60,119 68,110 63,110 60,114 57,110', fill: '#dc2626', stroke: '#09090b', strokeWidth: 1.2 })
    )
  );
}

export function useVoiceLevel(stream, active) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!active || !stream) { setLevel(0); return; }
    let ctx, analyser, src, raf;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ctx.createAnalyser(); analyser.fftSize = 256;
      src = ctx.createMediaStreamSource(stream); src.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        setLevel(Math.sqrt(sum / data.length));
        raf = requestAnimationFrame(tick);
      };
      tick();
    } catch {}
    return () => { if (raf) cancelAnimationFrame(raf); if (ctx) ctx.close().catch(() => {}); };
  }, [stream, active]);
  return level;
}





