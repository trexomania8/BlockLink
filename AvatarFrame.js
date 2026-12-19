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

function RealisticMoltenChain3D({ pad = 16 }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const cvs = canvasRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); let raf;
    const drops = [{ y: 0, v: 0.55, r: 3.6 }, { y: 20, v: 0.75, r: 2.3 }];

    const drawChromeOval = (x, y, ang, rx, ry, heat) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = heat > 0.4 ? 'rgba(234,88,12,0.9)' : 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = heat > 0.4 ? 14 : 6; ctx.shadowOffsetY = heat > 0.4 ? 0 : 3;
      // Внешняя тёмная грань трубы
      ctx.strokeStyle = heat > 0.5 ? '#7f1d1d' : '#3f3f46';
      ctx.lineWidth = 5.6; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      // Основной хромированный градиент металла
      const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
      if (heat > 0.5) {
        g.addColorStop(0, '#991b1b'); g.addColorStop(0.5, '#ea580c'); g.addColorStop(1, '#fb923c');
      } else {
        g.addColorStop(0, '#f4f4f5'); g.addColorStop(0.35, '#a1a1aa'); g.addColorStop(0.7, '#52525b'); g.addColorStop(1, heat > 0 ? '#ea580c' : '#d4d4d8');
      }
      ctx.strokeStyle = g; ctx.lineWidth = 4.2; strokePill(ctx, -rx, -ry, rx * 2, ry * 2, ry);
      // Зеркальный хромовый блик по центру трубки (без чёрного контура!)
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = heat > 0.5 ? 'rgba(254,215,170,0.9)' : 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.4; strokePill(ctx, -rx + 0.5, -ry + 0.5, rx * 2 - 1, ry * 2 - 1, ry);
      ctx.restore();
    };

    const drawChromeBridge = (x, y, ang, len, heat) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = heat > 0.5 ? '#991b1b' : '#3f3f46'; ctx.lineWidth = 5.4;
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      const g = ctx.createLinearGradient(0, -2.5, 0, 2.5);
      if (heat > 0.5) { g.addColorStop(0, '#fb923c'); g.addColorStop(0.5, '#ea580c'); g.addColorStop(1, '#991b1b'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#d4d4d8'); g.addColorStop(1, '#52525b'); }
      ctx.strokeStyle = g; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.restore();
    };

    const render = (t) => {
      ctx.clearRect(0, 0, 240, 300); ctx.save(); ctx.translate(120, 120); ctx.rotate(Math.sin(t / 800) * 0.025);
      // 2 переплетённых мотка вразнобой: сначала плоские овалы, поверх них перемычки сквозь отверстия
      [
        { rxB: 102, ryB: 82, rot: -0.32, n: 12 },
        { rxB: 83, ryB: 104, rot: 0.35, n: 12 }
      ].forEach((coil, ci) => {
        for (let i = 0; i < coil.n; i++) {
          const a = (i / coil.n) * Math.PI * 2 + coil.rot;
          const x = Math.cos(a) * coil.rxB; const y = Math.sin(a) * coil.ryB;
          drawChromeOval(x, y, a + Math.PI / 2 + Math.sin(i + ci) * 0.18, 15, 7.5, i === 2 ? 0.25 : 0);
        }
        for (let i = 0; i < coil.n; i++) {
          const a = ((i + 0.5) / coil.n) * Math.PI * 2 + coil.rot;
          const x = Math.cos(a) * coil.rxB; const y = Math.sin(a) * coil.ryB;
          drawChromeBridge(x, y, a + Math.PI / 2, 11, i === 2 ? 0.25 : 0);
        }
      });
      // Длинная свисающая оборванная секция цепи с плавящимся концом
      drawChromeOval(63, 78, 1.42, 14, 7, 0.2);
      drawChromeBridge(64, 91, 1.46, 10, 0.45);
      drawChromeOval(66, 106, 1.52, 14, 7, 0.85);
      drawChromeBridge(67, 121, 1.55, 9.5, 0.95);

      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(67, 127, 1, 67, 127, 24);
      glow.addColorStop(0, 'rgba(249,115,22,0.98)'); glow.addColorStop(0.5, 'rgba(220,38,38,0.65)'); glow.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(67, 127, 24, 0, Math.PI * 2); ctx.fill();
      drops.forEach(d => {
        d.y += d.v; if (d.y > 44) d.y = 0; const alpha = 1 - d.y / 44;
        ctx.fillStyle = `rgba(249,115,22,${alpha})`; ctx.beginPath(); ctx.ellipse(67, 128 + d.y, d.r * alpha, (d.r + 3) * alpha, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore(); raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render); return () => cancelAnimationFrame(raf);
  }, []);
  return h('canvas', { ref: canvasRef, width: 240, height: 300, style: { left: -pad + 'px', top: -pad + 'px', width: 'calc(100% + ' + (pad * 2) + 'px)', height: 'calc(100% + ' + (pad * 4) + 'px)' }, className: 'absolute z-20 pointer-events-none' });
}
function RealisticLightning3D({ pad = 16 }) {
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
  return h('canvas', { ref: cvsRef, width: 240, height: 240, style: { inset: -pad + 'px', width: 'calc(100% + ' + (pad * 2) + 'px)', height: 'calc(100% + ' + (pad * 2) + 'px)' }, className: 'absolute z-20 pointer-events-none' });
}

export function AnimatedAvatar({ profile, isOwner, size = 48, voiceLevel = 0 }) {
  const frame = profile?.avatarFrame || 'none';
  const pad = Math.round(size * 0.22);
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
    frame === 'uroboros' && h('svg', { viewBox: '0 0 120 120', style: { animationDuration: '28s', inset: -pad + 'px', width: 'calc(100% + ' + (pad * 2) + 'px)', height: 'calc(100% + ' + (pad * 2) + 'px)' }, className: 'absolute z-20 pointer-events-none animate-spin drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]' },
      // Тело змеи идёт против часовой стрелки от шеи (43,15) и входит хвостом в пасть справа (64,13)
      h('path', { d: 'M 43 15.2 A 49 49 0 1 0 64 13.0', fill: 'none', stroke: '#09090b', strokeWidth: 11.4, strokeLinecap: 'round' }),
      h('path', { d: 'M 43 15.2 A 49 49 0 1 0 64 13.0', fill: 'none', stroke: '#ffffff', strokeWidth: 8.4, strokeLinecap: 'round' }),
      h('path', { d: 'M 44 18.6 A 45.2 45.2 0 1 0 63.2 16.5', fill: 'none', stroke: '#09090b', strokeWidth: 2.1, strokeDasharray: '1.3 1.8' }),
      ...Array.from({ length: 64 }, (_, i) => {
        const deg = 248 - (i / 64) * 342;
        const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 49.4; const y = 60 + Math.sin(rad) * 49.4;
        return h('path', { key: i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + 90})`, d: 'M -3.0 0 L 0 -2.7 L 3.0 0 L 0 2.7 Z', fill: 'none', stroke: '#09090b', strokeWidth: 0.9 });
      }),
      // Голова в стиле image_59hiw6.png: приподнята над кольцом, 3/4 разворот, глубокий V-образный чёрный зев
      h('g', { transform: 'translate(54, 14)' },
        // Нижняя челюсть (опускается V-образным клином вниз) и чёрная глотка внутри
        h('path', { d: 'M -11.5 1.5 C -9.5 8.5, -4.5 14.2, 2.2 14.8 C 4.5 14.8, 6.2 12.2, 5.2 9.5 C 3.8 6.0, 2.5 3.5, 3.5 0.5 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.35, strokeLinejoin: 'round' }),
        h('path', { d: 'M -7.5 0.8 C -6.2 6.8, -2.5 11.8, 2.2 12.4 C 3.2 9.5, 2.2 5.2, 3.2 0.6 Z', fill: '#09090b' }),
        // Гравюрная штриховка на шее и нижней челюсти
        h('path', { d: 'M -11.5 1.0 L -8.8 3.2 M -10.2 4.2 L -7.6 6.4 M -8.5 7.4 L -6.0 9.4 M -6.2 10.4 L -3.8 12.2', stroke: '#09090b', strokeWidth: 0.85, strokeLinecap: 'round' }),
        // Верхняя челюсть и череп (приподняты над кольцом: две надбровные дуги, ноздри, глаз)
        h('path', { d: 'M -13.5 -1.5 C -11.0 -6.2, -7.8 -10.4, -3.5 -10.6 C -1.6 -10.6, -0.5 -9.6, 0.8 -10.4 C 2.4 -11.4, 5.2 -11.0, 7.0 -9.0 C 8.6 -7.2, 9.2 -4.5, 8.2 -2.8 C 7.2 -1.4, 5.4 -2.2, 3.8 -3.4 C 1.2 -5.2, -2.4 -4.8, -6.2 -2.4 C -9.2 -0.6, -11.5 0.4, -13.5 1.2 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        // Выпуклый надбровный ободок и ноздри на кончике морды
        h('path', { d: 'M -6.8 -7.4 C -5.6 -11.4, -1.2 -11.4, 0.0 -7.6', fill: 'none', stroke: '#09090b', strokeWidth: 1.3, strokeLinecap: 'round' }),
        h('circle', { cx: 5.5, cy: -6.8, r: 0.65, fill: '#09090b' }),
        h('circle', { cx: 7.1, cy: -5.8, r: 0.55, fill: '#09090b' }),
        // Глаз с вертикальным зрачком
        h('ellipse', { cx: -3.4, cy: -7.0, rx: 2.2, ry: 1.55, transform: 'rotate(-10 -3.4 -7.0)', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.05 }),
        h('ellipse', { cx: -3.3, cy: -7.0, rx: 0.55, ry: 1.4, transform: 'rotate(-10 -3.3 -7.0)', fill: '#09090b' }),
        // Два узких длинных верхних клыка (4/7 высоты пасти)
        h('path', { d: 'M 6.8 -2.8 Q 7.2 2.2, 5.6 7.2 Q 5.1 2.2, 4.9 -3.0 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.85, strokeLinejoin: 'round' }),
        h('path', { d: 'M 1.4 -3.6 Q 1.6 1.0, 0.2 5.4 Q -0.2 1.0, -0.4 -3.7 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.8, strokeLinejoin: 'round' }),
        // Два коротких нижних клыка (2/7 высоты пасти)
        h('path', { d: 'M 3.2 13.4 Q 3.6 10.6, 2.5 8.2 Q 2.1 10.6, 1.8 13.2 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.8, strokeLinejoin: 'round' }),
        h('path', { d: 'M 0.2 13.0 Q 0.4 10.6, -0.5 8.6 Q -0.8 10.6, -1.0 12.8 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.75, strokeLinejoin: 'round' }),
        // Длинный изогнутый раздвоенный язык из кончика нижней челюсти
        h('path', { d: 'M 2.4 14.4 C 6.8 16.2, 9.6 19.6, 11.2 23.4 M 10.1 21.3 L 12.5 22.8', fill: 'none', stroke: '#09090b', strokeWidth: 1.45, strokeLinecap: 'round' }),
        h('path', { d: 'M 2.4 14.4 C 6.8 16.2, 9.6 19.6, 11.2 23.4 M 10.1 21.3 L 12.5 22.8', fill: 'none', stroke: '#ffffff', strokeWidth: 0.65, strokeLinecap: 'round' })
      )
    ),
    frame === 'molten_chain' && h(RealisticMoltenChain3D, { pad }),
    frame === 'crescent_crystals' && h('svg', { viewBox: '0 0 120 132', style: { inset: -pad + 'px', width: 'calc(100% + ' + (pad * 2) + 'px)', height: 'calc(100% + ' + (pad * 2) + 'px)' }, className: 'absolute z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(56,189,248,0.45)]' },
      h('defs', null, h('radialGradient', { id: 'lunarSurf', cx: '35%', cy: '35%', r: '70%' }, h('stop', { offset: '0%', stopColor: '#f8fafc' }), h('stop', { offset: '45%', stopColor: '#bae6fd' }), h('stop', { offset: '85%', stopColor: '#60a5fa' }), h('stop', { offset: '100%', stopColor: '#3730a3' }))),
      h('path', { d: 'M 44 10 A 50 50 0 1 0 106 78 A 41 41 0 1 1 44 10 Z', fill: 'url(#lunarSurf)' }),
      h('line', { x1: 36, y1: 99, x2: 36, y2: 113, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '36,112 31.5,119 36,127 40.5,119', fill: '#38bdf8', style: { animation: 'crystalTwinkle 2.1s infinite' } }),
      h('line', { x1: 60, y1: 105, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 0.9 }),
      h('polygon', { points: '60,117 55.5,123.5 60,131 64.5,123.5', fill: '#a855f7', style: { animation: 'crystalTwinkle 1.8s infinite 0.5s' } }),
      h('line', { x1: 86, y1: 94, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('polygon', { points: '86,108 82,114.5 86,121 90,114.5', fill: '#60a5fa', style: { animation: 'crystalTwinkle 2.4s infinite 1.0s' } })
    ),
    frame === 'cute_dragon' && h(RealisticLightning3D, { pad })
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