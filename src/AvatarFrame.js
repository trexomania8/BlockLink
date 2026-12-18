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
        const target = voiceLevel > 0.018 ? Math.min(1, (voiceLevel - 0.018) / 0.22) : 0;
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

    frame === 'uroboros' && h('svg', { viewBox: '0 0 120 120', className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]' },
      h('defs', null, h('linearGradient', { id: 'uroEngrave', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#ffffff' }), h('stop', { offset: '55%', stopColor: '#d4d4d8' }), h('stop', { offset: '100%', stopColor: '#71717a' }))),
      h('circle', { cx: 60, cy: 62, r: 48.5, fill: 'none', stroke: '#09090b', strokeWidth: 12 }),
      h('circle', { cx: 60, cy: 62, r: 48.5, fill: 'none', stroke: 'url(#uroEngrave)', strokeWidth: 9.2 }),
      h('circle', { cx: 60, cy: 62, r: 44.8, fill: 'none', stroke: '#09090b', strokeWidth: 2.3, strokeDasharray: '1.5 2.1' }),
      ...Array.from({ length: 54 }, (_, i) => {
        const deg = i * (360 / 54);
        if (deg > 248 && deg < 294) return null;
        const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 49.2; const y = 62 + Math.sin(rad) * 49.2;
        return h('g', { key: i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + 90})` },
          h('polygon', { points: '0,-4.2 3.6,0 0,4.2 -3.6,0', fill: '#18181b', stroke: '#ffffff', strokeWidth: 0.75 }),
          h('line', { x1: -1.6, y1: -1.6, x2: 1.6, y2: 1.6, stroke: '#a1a1aa', strokeWidth: 0.55 })
        );
      }),
      h('path', { d: 'M 63 14.5 Q 53 12 45 15.5', fill: 'none', stroke: '#09090b', strokeWidth: 6.5, strokeLinecap: 'round' }),
      h('path', { d: 'M 63 14.5 Q 53 12 45 15.5', fill: 'none', stroke: '#f4f4f5', strokeWidth: 4.3, strokeLinecap: 'round' }),
      h('g', { transform: 'translate(58, 13) rotate(-4)' },
        h('path', { d: 'M -14 2 C -11 -8, -1 -11, 6 -6 L 2 -1 C -3 -4, -8 -2, -12 3 Z', fill: '#ffffff', stroke: '#09090b', strokeWidth: 1.4 }),
        h('path', { d: 'M -13 4 C -9 11, 0 12, 6 7 L 2 4 C -3 6, -8 5, -11 2 Z', fill: '#e4e4e7', stroke: '#09090b', strokeWidth: 1.4 }),
        h('path', { d: 'M 4 -4 L -9 2 L 4 5 Z', fill: '#09090b' }),
        h('polygon', { points: '3.5,-4.5 5.2,0.5 1.8,-3', fill: '#ffffff' }),
        h('polygon', { points: '3,5 4.8,0.8 1.5,3.8', fill: '#ffffff' }),
        h('path', { d: 'M 3 2 Q 9 5 11 11.5 M 10 9 L 13.5 10.5', fill: 'none', stroke: '#f4f4f5', strokeWidth: 1.1, strokeLinecap: 'round' }),
        h('ellipse', { cx: -5.5, cy: -4.2, rx: 2.3, ry: 1.4, fill: '#ffffff', stroke: '#09090b', strokeWidth: 0.8 }),
        h('line', { x1: -5.5, y1: -5.4, x2: -5.5, y2: -3, stroke: '#09090b', strokeWidth: 1 })
      )
    ),
    frame === 'molten_chain' && h('svg', { viewBox: '0 0 120 142', style: { animation: 'chainSway 3.6s ease-in-out infinite' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+52px)] z-20 pointer-events-none' },
      h('defs', null,
        h('filter', { id: 'chainDropShadow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, h('feDropShadow', { dx: '0', dy: '2.2', stdDeviation: '1.6', floodColor: '#000000', floodOpacity: '0.95' })),
        h('linearGradient', { id: 'forgedSteel', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#f4f4f5' }), h('stop', { offset: '45%', stopColor: '#52525b' }), h('stop', { offset: '100%', stopColor: '#a1a1aa' })),
        h('linearGradient', { id: 'moltenBreakGrad', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#52525b' }), h('stop', { offset: '45%', stopColor: '#dc2626' }), h('stop', { offset: '100%', stopColor: '#fef08a' }))
      ),
      h('g', { filter: 'url(#chainDropShadow)' }, ...Array.from({ length: 24 }, (_, i) => {
        const deg = i * (360 / 24); const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 45.5; const y = 56 + Math.sin(rad) * 45.5;
        return h('g', { key: 'w1_' + i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + (i % 2 === 0 ? 86 : 94)})` },
          h('rect', { x: -5.8, y: -2.9, width: 11.6, height: 5.8, rx: 2.9, fill: 'none', stroke: '#09090b', strokeWidth: 3.6 }),
          h('rect', { x: -5.8, y: -2.9, width: 11.6, height: 5.8, rx: 2.9, fill: 'none', stroke: 'url(#forgedSteel)', strokeWidth: 2.2 }),
          i % 2 === 0 && h('line', { x1: -3.2, y1: -1.7, x2: 3.2, y2: -1.7, stroke: '#ffffff', strokeWidth: 0.85 })
        );
      })),
      h('g', { filter: 'url(#chainDropShadow)' }, ...Array.from({ length: 26 }, (_, i) => {
        const deg = i * (360 / 26) + 6; const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * (51 + Math.sin(rad * 2) * 1.5); const y = 56 + Math.sin(rad) * (51 + Math.cos(rad * 2) * 1.5);
        return h('g', { key: 'w2_' + i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + (i % 2 === 1 ? 98 : 82)})` },
          h('rect', { x: -6.2, y: -3.1, width: 12.4, height: 6.2, rx: 3.1, fill: 'none', stroke: '#09090b', strokeWidth: 4.0 }),
          h('rect', { x: -6.2, y: -3.1, width: 12.4, height: 6.2, rx: 3.1, fill: 'none', stroke: 'url(#forgedSteel)', strokeWidth: 2.4 }),
          i % 2 === 1 && h('line', { x1: -3.6, y1: -1.9, x2: 3.6, y2: -1.9, stroke: '#ffffff', strokeWidth: 0.95 })
        );
      })),
      h('g', { transform: 'translate(90, 92)', filter: 'url(#chainDropShadow)' },
        h('rect', { x: -3.1, y: 0, width: 6.2, height: 10.5, rx: 3.1, fill: 'none', stroke: '#09090b', strokeWidth: 3.8 }),
        h('rect', { x: -3.1, y: 0, width: 6.2, height: 10.5, rx: 3.1, fill: 'none', stroke: 'url(#forgedSteel)', strokeWidth: 2.3 }),
        h('rect', { x: -2.4, y: 8.5, width: 5.8, height: 11, rx: 2.9, transform: 'rotate(7 0 13)', fill: 'none', stroke: '#09090b', strokeWidth: 3.8 }),
        h('rect', { x: -2.4, y: 8.5, width: 5.8, height: 11, rx: 2.9, transform: 'rotate(7 0 13)', fill: 'none', stroke: 'url(#moltenBreakGrad)', strokeWidth: 2.4 }),
        h('path', { d: 'M -2.6 18 C -3.8 24, -2.2 28.5, 0.2 30.5 C 2.4 28.5, 3.6 23, 2.2 18', fill: 'none', stroke: '#f97316', strokeWidth: 2.6, strokeLinecap: 'round' }),
        h('path', { d: 'M -1.2 21.5 L 0.2 31 L 1.4 21.5 Z', fill: '#fef08a' }),
        h('circle', { cx: 0.2, cy: 32, r: 2.4, fill: '#fde047', style: { animation: 'dripFall 2.0s infinite ease-in' } })
      )
    ),
    frame === 'crescent_crystals' && h('svg', { viewBox: '0 0 120 130', className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+38px)] z-20 pointer-events-none' },
      h('defs', null, h('linearGradient', { id: 'moonGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#e0f2fe' }), h('stop', { offset: '50%', stopColor: '#7dd3fc' }), h('stop', { offset: '100%', stopColor: '#818cf8' }))),
      h('path', { d: 'M 42 12 A 48 48 0 1 0 104 78 A 40 40 0 1 1 42 12 Z', fill: 'url(#moonGrad)', opacity: 0.92 }),
      h('line', { x1: 36, y1: 98, x2: 36, y2: 114, stroke: '#bae6fd', strokeWidth: 1 }),
      h('polygon', { points: '36,112 31,119 36,126 41,119', fill: '#38bdf8', style: { animation: 'crystalTwinkle 2.1s infinite' } }),
      h('line', { x1: 60, y1: 104, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 1 }),
      h('polygon', { points: '60,116 55,122 60,129 65,122', fill: '#c084fc', style: { animation: 'crystalTwinkle 1.7s infinite 0.6s' } }),
      h('line', { x1: 86, y1: 93, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 1 }),
      h('polygon', { points: '86,107 82,113 86,119 90,113', fill: '#60a5fa', style: { animation: 'crystalTwinkle 2.5s infinite 1.1s' } })
    ),

    frame === 'cute_dragon' && h('svg', { viewBox: '0 0 120 120', style: { animation: 'dragonFloat 3s ease-in-out infinite' }, className: 'absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-20 pointer-events-none' },
      h('circle', { cx: 60, cy: 62, r: 48, fill: 'none', stroke: '#dc2626', strokeWidth: 7.5, strokeLinecap: 'round', strokeDasharray: '250 45' }),
      h('circle', { cx: 60, cy: 62, r: 52, fill: 'none', stroke: '#f87171', strokeWidth: 3, strokeDasharray: '2 9' }),
      h('path', { d: 'M 104 54 C 116 44, 118 60, 106 66 Z', fill: '#ef4444', stroke: '#fca5a5', strokeWidth: 1 }),
      h('ellipse', { cx: 44, cy: 16, rx: 12, ry: 9, fill: '#b91c1c', stroke: '#f87171', strokeWidth: 1.2 }),
      h('polygon', { points: '35,10 31,2 39,8', fill: '#fde047' }),
      h('polygon', { points: '51,9 54,1 47,8', fill: '#fde047' }),
      h('circle', { cx: 40, cy: 15, r: 2.3, fill: '#09090b' }), h('circle', { cx: 39.3, cy: 14.2, r: 0.9, fill: '#fff' }),
      h('circle', { cx: 49, cy: 15, r: 2.3, fill: '#09090b' }), h('circle', { cx: 48.3, cy: 14.2, r: 0.9, fill: '#fff' }),
      h('circle', { cx: 36, cy: 18, r: 1.4, fill: '#fca5a5', opacity: 0.85 }), h('circle', { cx: 52, cy: 18, r: 1.4, fill: '#fca5a5', opacity: 0.85 }),
      h('circle', { cx: 32, cy: 23, r: 3.2, fill: '#dc2626', stroke: '#fca5a5', strokeWidth: 1 }),
      h('circle', { cx: 56, cy: 22, r: 3.2, fill: '#dc2626', stroke: '#fca5a5', strokeWidth: 1 })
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
      analyser.fftSize = 256;
      src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setLevel(rms);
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
