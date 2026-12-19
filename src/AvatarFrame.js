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
      ctx.clearRect(0, 0, 240, 300); ctx.save(); ctx.translate(120, 108); ctx.rotate(Math.sin(t / 800) * 0.025);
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
    frame === 'uroboros' && h('svg', { viewBox: '0 0 120 120', style: { animationDuration: '26s' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none animate-spin drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]' },
      // Гравюрное тело змеи (утолщается снизу/по бокам и сужается к хвосту справа)
      h('path', { d: 'M 43 17 C 18 24, 9 50, 14 76 C 20 101, 44 112, 68 109 C 93 105, 109 83, 106 56 C 103 33, 86 20, 64 19', fill: 'none', stroke: '#09090b', strokeWidth: 13.5, strokeLinecap: 'butt' }),
      h('path', { d: 'M 43 17 C 18 24, 9 50, 14 76 C 20 101, 44 112, 68 109 C 93 105, 109 83, 106 56 C 103 33, 86 20, 64 19', fill: 'none', stroke: '#ffffff', strokeWidth: 10.2, strokeLinecap: 'butt' }),
      // Тёмная штриховка внутреннего брюшного края (woodcut shadow)
      h('path', { d: 'M 45 21 C 23 27, 15 51, 20 74 C 25 96, 46 106, 67 103 C 89 99, 103 80, 100 56 C 98 36, 83 24, 64 22', fill: 'none', stroke: '#09090b', strokeWidth: 3.2, strokeDasharray: '1.2 1.8' }),
      // Мелкая гравюрная перекрёстная чешуя по всей дуге тела
      ...Array.from({ length: 64 }, (_, i) => {
        const t = i / 64;
        const deg = 258 - t * 320;
        const rad = (deg * Math.PI) / 180;
        const r = 48.5 - t * 1.8;
        const x = 60 + Math.cos(rad) * r; const y = 62 + Math.sin(rad) * r;
        const sc = 1.15 - t * 0.42;
        return h('path', { key: i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + 90}) scale(${sc.toFixed(2)})`, d: 'M -3.5 0 L 0 -3.2 L 3.5 0 L 0 3.2 Z', fill: 'none', stroke: '#09090b', strokeWidth: 0.95 });
      }),
      // Единый плавный хвост без потери толщины, заходящий глубоко в пасть под клыки
      h('path', { d: 'M 88 29 C 76 18, 62 15, 47 16', fill: 'none', stroke: '#09090b', strokeWidth: 10.6, strokeLinecap: 'butt' }),
      h('path', { d: 'M 88 29 C 76 18, 62 15, 47 16', fill: 'none', stroke: '#ffffff', strokeWidth: 7.6, strokeLinecap: 'butt' }),
      h('path', { d: 'M 86 27 C 75 18, 62 15, 48 16', fill: 'none', stroke: '#09090b', strokeWidth: 2.2, strokeDasharray: '1.6 1.8' }),
      h('path', { d: 'M 87 30 C 75 20, 62 17, 48 18', fill: 'none', stroke: '#09090b', strokeWidth: 1.5, strokeDasharray: '1.4 1.8' }),
      // Анатомическая гравюрная голова гадюки с узкой пастью (не перекрывает аватарку)
      h('g', { transform: 'translate(51, 15.5) rotate(-36) scale(1.12)' },
        // Верхняя челюсть и надбровная дуга
        h('path', { d: 'M -13 2 C -10 -5, -2 -7.5, 6.5 -4.5 C 7.5 -3.5, 6.5 -2, 4.5 -2.2 C 0 -3.2, -5 -2, -9 2.5 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.25, strokeLinejoin: 'round' }),
        // Нижняя челюсть (узкое раскрытие пасти)
        h('path', { d: 'M -12 3.5 C -8 9.5, -1 10, 5.5 6 C 6.2 5, 5.2 3.8, 3.8 4.2 C 0 5.5, -5 5, -9 2.8 Z', fill: '#f4f4f5', stroke: '#09090b', strokeWidth: 1.25, strokeLinejoin: 'round' }),
        // Тёмная глотка внутри пасти (скрывает срез хвоста)
        h('path', { d: 'M 4.5 -2.2 L -8.5 2.5 L 4 4.3 Z', fill: '#09090b' }),
        // Гравюрная штриховка на морде и подбородке
        h('path', { d: 'M -8 -2 L -5 -4 M -4 -3 L -1 -5 M -7 5.5 L -4 7.5', stroke: '#09090b', strokeWidth: 0.75, strokeLinecap: 'round' }),
        // Два тонких изогнутых клыка, впившихся в хвост
        h('path', { d: 'M 4.2 -2.6 Q 4.8 0.2 3.5 1.6', fill: 'none', stroke: '#ffffff', strokeWidth: 1.1, strokeLinecap: 'round' }),
        h('path', { d: 'M 1.6 -2.4 Q 2.1 0.1 1.0 1.4', fill: 'none', stroke: '#ffffff', strokeWidth: 0.95, strokeLinecap: 'round' }),
        // Тонкий изящный раздвоенный язык вдоль внутреннего контура
        h('path', { d: 'M 3.5 4.2 C 7.5 6.2, 7.5 10, 10.5 12.5 M 9.5 11.2 L 12.2 11.8', fill: 'none', stroke: '#09090b', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('path', { d: 'M 3.5 4.2 C 7.5 6.2, 7.5 10, 10.5 12.5 M 9.5 11.2 L 12.2 11.8', fill: 'none', stroke: '#ffffff', strokeWidth: 0.7, strokeLinecap: 'round' }),
        // Узкий вертикальный змеиный глаз
        h('ellipse', { cx: -3.2, cy: -3.4, rx: 2.0, ry: 1.15, fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.8 }),
        h('line', { x1: -3.2, y1: -4.4, x2: -3.2, y2: -2.4, stroke: '#09090b', strokeWidth: 0.95 })
      )
    ),
    frame === 'molten_chain' && h(RealisticMoltenChain3D),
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