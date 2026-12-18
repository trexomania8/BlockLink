import React, { useEffect, useState } from 'react';
import { PixelPlayerHead } from './config.js';

const h = React.createElement;

export const AVATAR_FRAMES = [
  { id: 'none', name: 'Без рамки' },
  { id: 'uroboros', name: '🐍 Уроборос (Змея, кусающая хвост)' },
  { id: 'molten_chain', name: '⛓️ Плавящаяся цепь (Аниме)' },
  { id: 'crescent_crystals', name: '🌙 Полумесяц с кристаллами' },
  { id: 'cute_dragon', name: '🐲 Милый дракончик' }
];

export function AnimatedAvatar({ profile, isOwner, size = 76, voiceLevel = 0 }) {
    const [smoothVol, setSmoothVol] = React.useState(0);
  const [wavePhase, setWavePhase] = React.useState(0);
  React.useEffect(() => {
    let raf;
    const tick = () => {
      setWavePhase(p => p + 0.09);
      setSmoothVol(prev => {
        const noiseGate = 0.14; const target = voiceLevel > noiseGate ? Math.min(1, (voiceLevel - noiseGate) / 0.42) : 0;
        const speed = target > prev ? 0.32 : 0.07;
        const next = prev + (target - prev) * speed;
        return next < 0.005 ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [voiceLevel]);
  const frame = profile?.avatarFrame || 'none';
  const zoom = profile?.avatarZoom || 1;
  const tilt = profile?.avatarTilt || 0;

  return h('div', {
    style: { width: size + 'px', height: size + 'px' },
    className: 'relative flex items-center justify-center select-none shrink-0'
  },
    h('style', null, `
      @keyframes dripFall {
        0% { transform: translateY(0) scale(1); opacity: 1; }
        80% { transform: translateY(14px) scale(0.7); opacity: 0.85; }
        100% { transform: translateY(18px) scale(0.2); opacity: 0; }
      }
      @keyframes chainSway {
        0%, 100% { transform: rotate(-2deg); }
        50% { transform: rotate(2deg); }
      }
      @keyframes crystalTwinkle {
        0%, 100% { opacity: 0.45; transform: scale(0.92); }
        50% { opacity: 1; transform: scale(1.12); }
      }
      @keyframes dragonFloat {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-2.5px) rotate(1.5deg); }
      }
    `),

    smoothVol > 0.005 && h('svg', {
      viewBox: '0 0 120 120',
      style: {
        transform: `scale(${0.68 + smoothVol * 0.34})`,
        opacity: Math.min(0.95, smoothVol * 1.4)
      },
      className: 'absolute -inset-5 w-[calc(100%+40px)] h-[calc(100%+40px)] z-0 pointer-events-none transition-transform duration-75'
    },
      h('defs', null,
        h('linearGradient', { id: 'smoothWaveGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          h('stop', { offset: '0%', stopColor: '#38bdf8' }),
          h('stop', { offset: '50%', stopColor: '#818cf8' }),
          h('stop', { offset: '100%', stopColor: '#a855f7' })
        )
      ),
      (() => {
        const t = wavePhase;
        const baseR = 47;
        const maxAmp = 12 * smoothVol;
        const pts = [];
        for (let i = 0; i < 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const w1 = Math.sin(a * 3 + t) * 0.55;
          const w2 = Math.cos(a * 5 - t * 1.3) * 0.45;
          const r = baseR + (w1 + w2) * maxAmp;
          const x = 60 + Math.cos(a) * r;
          const y = 60 + Math.sin(a) * r;
          pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
        }
        return h('path', {
          d: pts.join(' ') + ' Z',
          fill: 'url(#smoothWaveGrad)',
          opacity: 0.92
        });
      })()
    ),
    h('div', {
      style: { borderRadius: '50%', overflow: 'hidden' }, className: 'relative w-full h-full rounded-full overflow-hidden bg-zinc-900 border-2 border-zinc-800 z-10 flex items-center justify-center'
    },
      h('div', {
        style: { transform: `scale(${zoom}) rotate(${tilt}deg)` },
        className: 'w-full h-full transition-transform duration-150 flex items-center justify-center'
      },
        h(PixelPlayerHead, { isOwner, avatarUrl: profile?.avatarUrl, eyeColor: profile?.eyeColor })
      )
    ),

    frame === 'uroboros' && h('svg', {
      viewBox: '0 0 120 120',
      style: { animationDuration: '24s' },
      className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-20 pointer-events-none animate-spin'
    },
      h('defs', null,
        h('linearGradient', { id: 'uroBody', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          h('stop', { offset: '0%', stopColor: '#134e4a' }),
          h('stop', { offset: '45%', stopColor: '#065f46' }),
          h('stop', { offset: '85%', stopColor: '#1e293b' }),
          h('stop', { offset: '100%', stopColor: '#b45309' })
        )
      ),
      h('circle', { cx: 60, cy: 60, r: 50, fill: 'none', stroke: 'url(#uroBody)', strokeWidth: 9.5 }),
      h('circle', { cx: 60, cy: 60, r: 50, fill: 'none', stroke: '#34d399', strokeWidth: 2, strokeDasharray: '3 5', opacity: 0.65 }),
      h('circle', { cx: 60, cy: 60, r: 46.5, fill: 'none', stroke: '#fbbf24', strokeWidth: 1.2, strokeDasharray: '6 4', opacity: 0.4 }),
      h('path', { d: 'M 42 13 Q 50 9 58 10', fill: 'none', stroke: '#d97706', strokeWidth: 4.5, strokeLinecap: 'round' }),
      h('path', { d: 'M 73 13 C 68 6, 58 6, 55 10 C 58 14, 68 15, 73 13 Z', fill: '#064e3b', stroke: '#10b981', strokeWidth: 1 }),
      h('circle', { cx: 65, cy: 9.2, r: 1.6, fill: '#facc15' })
    ),

    frame === 'molten_chain' && h('svg', {
      viewBox: '0 0 120 132',
      style: { animation: 'chainSway 3.2s ease-in-out infinite' },
      className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+40px)] z-20 pointer-events-none'
    },
      h('defs', null,
        h('linearGradient', { id: 'lavaTip', x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
          h('stop', { offset: '0%', stopColor: '#3f3f46' }),
          h('stop', { offset: '55%', stopColor: '#ea580c' }),
          h('stop', { offset: '100%', stopColor: '#fde047' })
        )
      ),
      h('circle', { cx: 60, cy: 56, r: 49, fill: 'none', stroke: '#27272a', strokeWidth: 7, strokeDasharray: '11 4', strokeLinecap: 'round' }),
      h('circle', { cx: 60, cy: 56, r: 49, fill: 'none', stroke: '#a1a1aa', strokeWidth: 2.2, strokeDasharray: '7 8', strokeLinecap: 'round' }),
      h('path', { d: 'M 26 94 L 22 114', stroke: 'url(#lavaTip)', strokeWidth: 5.5, strokeDasharray: '7 3', strokeLinecap: 'round' }),
      h('path', { d: 'M 94 94 L 98 117', stroke: 'url(#lavaTip)', strokeWidth: 5.5, strokeDasharray: '7 3', strokeLinecap: 'round' }),
      h('circle', { cx: 22, cy: 115, r: 2.6, fill: '#fb923c', style: { animation: 'dripFall 1.9s infinite ease-in' } }),
      h('circle', { cx: 98, cy: 118, r: 2.8, fill: '#facc15', style: { animation: 'dripFall 2.4s infinite ease-in 0.8s' } })
    ),
    frame === 'crescent_crystals' && h('svg', {
      viewBox: '0 0 120 130',
      className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+38px)] z-20 pointer-events-none'
    },
      h('defs', null,
        h('linearGradient', { id: 'moonGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          h('stop', { offset: '0%', stopColor: '#e0f2fe' }),
          h('stop', { offset: '50%', stopColor: '#7dd3fc' }),
          h('stop', { offset: '100%', stopColor: '#818cf8' })
        )
      ),
      h('path', { d: 'M 42 12 A 48 48 0 1 0 104 78 A 40 40 0 1 1 42 12 Z', fill: 'url(#moonGrad)', opacity: 0.92 }),
      h('line', { x1: 36, y1: 98, x2: 36, y2: 114, stroke: '#bae6fd', strokeWidth: 1 }),
      h('polygon', { points: '36,112 31,119 36,126 41,119', fill: '#38bdf8', style: { animation: 'crystalTwinkle 2.1s infinite' } }),
      h('line', { x1: 60, y1: 104, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 1 }),
      h('polygon', { points: '60,116 55,122 60,129 65,122', fill: '#c084fc', style: { animation: 'crystalTwinkle 1.7s infinite 0.6s' } }),
      h('line', { x1: 86, y1: 93, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 1 }),
      h('polygon', { points: '86,107 82,113 86,119 90,113', fill: '#60a5fa', style: { animation: 'crystalTwinkle 2.5s infinite 1.1s' } })
    ),

    frame === 'cute_dragon' && h('svg', {
      viewBox: '0 0 120 120',
      style: { animation: 'dragonFloat 3s ease-in-out infinite' },
      className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-20 pointer-events-none'
    },
      h('circle', { cx: 60, cy: 62, r: 48, fill: 'none', stroke: '#a855f7', strokeWidth: 7.5, strokeLinecap: 'round', strokeDasharray: '250 45' }),
      h('circle', { cx: 60, cy: 62, r: 52, fill: 'none', stroke: '#f472b6', strokeWidth: 3, strokeDasharray: '2 9' }),
      h('path', { d: 'M 104 54 C 116 44, 118 60, 106 66 Z', fill: '#c084fc', stroke: '#f472b6', strokeWidth: 1 }),
      h('ellipse', { cx: 44, cy: 16, rx: 12, ry: 9, fill: '#9333ea', stroke: '#e879f9', strokeWidth: 1.2 }),
      h('polygon', { points: '35,10 31,2 39,8', fill: '#fde047' }),
      h('polygon', { points: '51,9 54,1 47,8', fill: '#fde047' }),
      h('circle', { cx: 40, cy: 15, r: 2.3, fill: '#09090b' }),
      h('circle', { cx: 39.3, cy: 14.2, r: 0.9, fill: '#fff' }),
      h('circle', { cx: 49, cy: 15, r: 2.3, fill: '#09090b' }),
      h('circle', { cx: 48.3, cy: 14.2, r: 0.9, fill: '#fff' }),
      h('circle', { cx: 36, cy: 18, r: 1.4, fill: '#f472b6', opacity: 0.8 }),
      h('circle', { cx: 52, cy: 18, r: 1.4, fill: '#f472b6', opacity: 0.8 }),
      h('circle', { cx: 32, cy: 23, r: 3.2, fill: '#a855f7', stroke: '#f472b6', strokeWidth: 1 }),
      h('circle', { cx: 56, cy: 22, r: 3.2, fill: '#a855f7', stroke: '#f472b6', strokeWidth: 1 })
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
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const voiceBins = data.slice(0, 8);
        const avg = voiceBins.reduce((a, b) => a + b, 0) / voiceBins.length;
        setLevel(Math.min(1, (avg / 255) * 2.8));
        raf = requestAnimationFrame(tick);
      };
      tick();
    } catch {}
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (ctx) ctx.close().catch(() => {});
    };
  }, [stream, active]);

  return level;
}









