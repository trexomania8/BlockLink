import React, { useState, useEffect, useRef } from 'react';
import { PixelPlayerHead } from './config.js';

const h = React.createElement;

export const AVATAR_FRAMES = [
  { id: 'none', name: 'Без рамки' },
  { id: 'uroboros', name: '🐍 Уроборос' },
  { id: 'molten_chain', name: '⛓️ Плавящаяся цепь' },
  { id: 'crescent_crystals', name: '🌙 Полумесяц с кристаллами' },
  { id: 'cute_dragon', name: '⚡ Живая молния (3D)' }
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
    const drops = [{ y: 0, v: 0.55, r: 3.8 }, { y: 20, v: 0.75, r: 2.4 }];

    const drawFlatLink = (x, y, ang, rx, ry, heat) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = heat > 0.3 ? 'rgba(234,88,12,0.95)' : 'rgba(0,0,0,0.98)';
      ctx.shadowBlur = heat > 0.3 ? 14 : 7; ctx.shadowOffsetY = heat > 0.3 ? 0 : 4;
      const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
      if (heat > 0.5) { g.addColorStop(0, '#991b1b'); g.addColorStop(0.5, '#ea580c'); g.addColorStop(1, '#fb923c'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.32, '#71717a'); g.addColorStop(0.7, '#18181b'); g.addColorStop(1, heat > 0 ? '#ea580c' : '#d4d4d8'); }
      ctx.strokeStyle = '#050507'; ctx.lineWidth = 8.5; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      ctx.strokeStyle = g; ctx.lineWidth = 5.2; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = heat > 0.5 ? 'rgba(253,186,116,0.9)' : 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-rx * 0.55, -ry * 0.62); ctx.lineTo(rx * 0.55, -ry * 0.62); ctx.stroke();
      ctx.restore();
    };

    const drawEdgeLink = (x, y, ang, len, heat) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = 'rgba(0,0,0,0.98)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
      const g = ctx.createLinearGradient(-len, -3, len, 3);
      if (heat > 0.5) { g.addColorStop(0, '#dc2626'); g.addColorStop(0.5, '#f97316'); g.addColorStop(1, '#991b1b'); }
      else { g.addColorStop(0, '#52525b'); g.addColorStop(0.45, '#f4f4f5'); g.addColorStop(1, '#18181b'); }
      ctx.strokeStyle = '#050507'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.strokeStyle = g; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.restore();
    };

    const render = (t) => {
      ctx.clearRect(0, 0, 240, 300); ctx.save(); ctx.translate(120, 108); ctx.rotate(Math.sin(t / 800) * 0.025);
      // Первый хаотичный моток с чередованием плоских и торцевых звеньев
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const r = 93 + Math.sin(i * 2.3) * 6;
        const x = Math.cos(a) * r; const y = Math.sin(a) * (r * 0.92);
        const tilt = a + Math.PI / 2 + Math.sin(i * 1.7) * 0.25;
        if (i % 2 === 0) drawFlatLink(x, y, tilt, 14, 7.2, i === 3 ? 0.25 : 0);
        else drawEdgeLink(x, y, tilt, 11, i === 4 ? 0.25 : 0);
      }
      // Второй перехлёстывающийся моток под другим углом ("в разнобой")
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + 0.4;
        const r = 87 + Math.cos(i * 1.9) * 7;
        const x = Math.cos(a) * (r * 0.94); const y = Math.sin(a) * (r * 1.05);
        const tilt = a + Math.PI / 2 + Math.cos(i * 2.1) * 0.28;
        if (i % 2 === 1) drawFlatLink(x, y, tilt, 14.5, 7.4, i === 3 ? 0.35 : 0);
        else drawEdgeLink(x, y, tilt, 11.5, i === 4 ? 0.35 : 0);
      }
      // Длинная свисающая оборванная секция цепи (4 переплетённых звена вниз)
      drawFlatLink(62, 78, 1.42, 13.5, 6.8, 0.2);
      drawEdgeLink(64, 93, 1.48, 10.5, 0.45);
      drawFlatLink(66, 109, 1.52, 13.5, 6.8, 0.8);
      drawEdgeLink(67, 125, 1.55, 10, 0.95);

      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(67, 130, 1, 67, 130, 26);
      glow.addColorStop(0, 'rgba(249,115,22,0.98)'); glow.addColorStop(0.5, 'rgba(220,38,38,0.65)'); glow.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(67, 130, 26, 0, Math.PI * 2); ctx.fill();
      drops.forEach(d => {
        d.y += d.v; if (d.y > 46) d.y = 0; const alpha = 1 - d.y / 46;
        ctx.fillStyle = `rgba(249,115,22,${alpha})`; ctx.beginPath(); ctx.ellipse(67, 131 + d.y, d.r * alpha, (d.r + 3) * alpha, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore(); raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render); return () => cancelAnimationFrame(raf);
  }, []);
  return h('canvas', { ref: canvasRef, width: 240, height: 300, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+64px)] z-20 pointer-events-none' });
}
function RealisticLightning3D() {
  const cvsRef = useRef(null);
  useEffect(() => {
    const cvs = cvsRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); let raf;
    const drawArc = (startA, endA, rBase, jitter, width, alpha) => {
      const steps = 22; ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const p = i / steps; const a = startA + (endA - startA) * p; const env = Math.sin(p * Math.PI);
        const r = rBase + (Math.random() - 0.5) * jitter * env;
        const x = 120 + Math.cos(a) * r; const y = 120 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        if (i > 4 && i < 18 && Math.random() < 0.14) {
          ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
          const ba = a + (Math.random() - 0.5) * 0.45; const br = r + (Math.random() > 0.5 ? 16 : -14);
          ctx.lineTo(120 + Math.cos(ba) * br, 120 + Math.sin(ba) * br); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(99,102,241,${alpha * 0.45})`; ctx.lineWidth = width * 3.4; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16; ctx.stroke();
      ctx.strokeStyle = `rgba(56,189,248,${alpha * 0.85})`; ctx.lineWidth = width * 1.8; ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = width * 0.75; ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over';
    };
    const render = (t) => {
      ctx.clearRect(0, 0, 240, 240); const base = t * 0.0032;
      drawArc(base, base + 2.3, 94, 15, 2.2, 0.95);
      drawArc(base + 2.1, base + 4.5, 96, 17, 2.0, 0.9);
      drawArc(base + 4.2, base + 6.1, 92, 13, 1.6, 0.8);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render); return () => cancelAnimationFrame(raf);
  }, []);
  return h('canvas', { ref: cvsRef, width: 240, height: 240, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none' });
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
    `),
    voiceLevel > 0.03 && h('div', {
      style: { transform: `scale(${waveScale})`, opacity: Math.min(0.9, 0.35 + voiceLevel * 2) },
      className: 'absolute -inset-1.5 rounded-full bg-gradient-to-tr from-sky-400 via-indigo-400 to-purple-500 blur-[3px] transition-transform duration-75 pointer-events-none z-0'
    }),
    h('div', { className: 'relative z-10 w-full h-full rounded-full overflow-hidden bg-[#141419] border-2 border-zinc-700/90 flex items-center justify-center shadow-lg' },
      h(PixelPlayerHead, { isOwner, avatarUrl: profile?.avatarUrl, eyeColor: profile?.eyeColor })
    ),
    frame === 'uroboros' && h('svg', { viewBox: '0 0 120 120', style: { animationDuration: '24s' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none animate-spin drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]' },
      h('circle', { cx: 60, cy: 61, r: 48, fill: 'none', stroke: '#09090b', strokeWidth: 14.5 }),
      h('circle', { cx: 60, cy: 61, r: 48, fill: 'none', stroke: '#ffffff', strokeWidth: 11.2 }),
      h('circle', { cx: 60, cy: 61, r: 43.5, fill: 'none', stroke: '#09090b', strokeWidth: 2.8, strokeDasharray: '1.8 2.4' }),
      ...Array.from({ length: 38 }, (_, i) => {
        const deg = i * (360 / 38); if (deg > 225 && deg < 292) return null;
        const rad = (deg * Math.PI) / 180; const x = 60 + Math.cos(rad) * 48.6; const y = 61 + Math.sin(rad) * 48.6;
        return h('ellipse', { key: i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + 60})`, rx: 4.5, ry: 2.8, fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.25 });
      }),
      h('path', { d: 'M 78 17 Q 65 12 52 16', fill: 'none', stroke: '#09090b', strokeWidth: 8.5, strokeLinecap: 'round' }),
      h('path', { d: 'M 78 17 Q 65 12 52 16', fill: 'none', stroke: '#ffffff', strokeWidth: 5.5, strokeLinecap: 'round' }),
      h('g', { transform: 'translate(50, 17) rotate(-24) scale(1.38)' },
        h('path', { d: 'M -13 3 C -10 -7, 1 -11, 8 -6 L 3 -1 C -2 -4, -7 -2, -11 4 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.5 }),
        h('path', { d: 'M -12 5 C -8 12, 1 13, 7 8 L 3 4 C -2 7, -7 6, -10 3 Z', fill: '#f4f4f5', stroke: '#09090b', strokeWidth: 1.5 }),
        h('path', { d: 'M 5 -4 L -8 3 L 5 6 Z', fill: '#09090b' }),
        h('polygon', { points: '4.5,-4.5 6.4,0.9 2.6,-3', fill: '#ffffff' }), h('polygon', { points: '4,6 6,1.2 2.4,4.5', fill: '#ffffff' }),
        h('path', { d: 'M 3 3 Q 8 8 6 16 M 6 13 L 9.5 15.5', fill: 'none', stroke: '#09090b', strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { d: 'M 3 3 Q 8 8 6 16 M 6 13 L 9.5 15.5', fill: 'none', stroke: '#ffffff', strokeWidth: 1.0, strokeLinecap: 'round' }),
        h('ellipse', { cx: -4.5, cy: -4.2, rx: 2.5, ry: 1.5, fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.9 })
      )
    ),    frame === 'molten_chain' && h(RealisticMoltenChain3D),
    frame === 'crescent_crystals' && h('svg', { viewBox: '0 0 120 132', className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+44px)] z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(56,189,248,0.45)]' },
      h('defs', null, h('radialGradient', { id: 'lunarSurf', cx: '35%', cy: '35%', r: '70%' }, h('stop', { offset: '0%', stopColor: '#f8fafc' }), h('stop', { offset: '45%', stopColor: '#bae6fd' }), h('stop', { offset: '85%', stopColor: '#60a5fa' }), h('stop', { offset: '100%', stopColor: '#3730a3' }))),
      h('path', { d: 'M 44 10 A 50 50 0 1 0 106 78 A 41 41 0 1 1 44 10 Z', fill: 'url(#lunarSurf)' }),
      h('line', { x1: 36, y1: 99, x2: 36, y2: 113, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '36,112 31.5,119 36,127 40.5,119', fill: '#38bdf8', style: { animation: 'crystalTwinkle 2.1s infinite' } }),
      h('line', { x1: 60, y1: 105, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 0.9 }),
      h('polygon', { points: '60,117 55.5,123.5 60,131 64.5,123.5', fill: '#a855f7', style: { animation: 'crystalTwinkle 1.8s infinite 0.5s' } }),
      h('line', { x1: 86, y1: 94, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '86,108 82,114.5 86,121 90,114.5', fill: '#60a5fa', style: { animation: 'crystalTwinkle 2.4s infinite 1.0s' } })
    ),
    frame === 'cute_dragon' && h(RealisticLightning3D)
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