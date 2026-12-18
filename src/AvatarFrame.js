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
        0%, 100% { opacity: 0.55; transform-box: fill-box; transform-origin: center; transform: scale(0.92); }
        50% { opacity: 1; transform-box: fill-box; transform-origin: center; transform: scale(1.12); }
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
    frame === 'molten_chain' && h('svg', { viewBox: '0 0 120 144', style: { animation: 'chainSway 3.6s ease-in-out infinite' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+54px)] z-20 pointer-events-none' },
      h('defs', null,
        h('filter', { id: 'chain3DShadow', x: '-25%', y: '-25%', width: '150%', height: '150%' }, h('feDropShadow', { dx: '0', dy: '2.8', stdDeviation: '1.8', floodColor: '#000000', floodOpacity: '0.98' })),
        h('filter', { id: 'moltenBloom', x: '-60%', y: '-60%', width: '220%', height: '220%' }, h('feGaussianBlur', { stdDeviation: '2.6', result: 'blur' }), h('feMerge', null, h('feMergeNode', { in: 'blur' }), h('feMergeNode', { in: 'SourceGraphic' }))),
        h('linearGradient', { id: 'steel3DBody', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#e4e4e7' }), h('stop', { offset: '30%', stopColor: '#71717a' }), h('stop', { offset: '65%', stopColor: '#18181b' }), h('stop', { offset: '100%', stopColor: '#a1a1aa' })),
        h('linearGradient', { id: 'lavaRedOrange', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, h('stop', { offset: '0%', stopColor: '#3f3f46' }), h('stop', { offset: '30%', stopColor: '#991b1b' }), h('stop', { offset: '65%', stopColor: '#dc2626' }), h('stop', { offset: '100%', stopColor: '#f97316' }))
      ),
      h('g', { filter: 'url(#chain3DShadow)' }, ...Array.from({ length: 24 }, (_, i) => {
        const deg = i * (360 / 24); const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 45.5; const y = 56 + Math.sin(rad) * 45.5;
        return h('g', { key: 'w1_' + i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + (i % 2 === 0 ? 86 : 94)})` },
          h('rect', { x: -6, y: -3.1, width: 12, height: 6.2, rx: 3.1, fill: 'none', stroke: '#050507', strokeWidth: 4.2 }),
          h('rect', { x: -6, y: -3.1, width: 12, height: 6.2, rx: 3.1, fill: 'none', stroke: 'url(#steel3DBody)', strokeWidth: 2.7 }),
          h('line', { x1: -3.4, y1: -1.9, x2: 3.4, y2: -1.9, stroke: '#ffffff', strokeWidth: 0.9, opacity: 0.85 })
        );
      })),
      h('g', { filter: 'url(#chain3DShadow)' }, ...Array.from({ length: 26 }, (_, i) => {
        const deg = i * (360 / 26) + 6; const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * (51.2 + Math.sin(rad * 2) * 1.6); const y = 56 + Math.sin(rad) * (51.2 + Math.cos(rad * 2) * 1.6);
        return h('g', { key: 'w2_' + i, transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg + (i % 2 === 1 ? 98 : 82)})` },
          h('rect', { x: -6.4, y: -3.3, width: 12.8, height: 6.6, rx: 3.3, fill: 'none', stroke: '#050507', strokeWidth: 4.5 }),
          h('rect', { x: -6.4, y: -3.3, width: 12.8, height: 6.6, rx: 3.3, fill: 'none', stroke: 'url(#steel3DBody)', strokeWidth: 2.9 }),
          h('line', { x1: -3.8, y1: -2.0, x2: 3.8, y2: -2.0, stroke: '#ffffff', strokeWidth: 1.0, opacity: 0.92 })
        );
      })),
      h('g', { transform: 'translate(90, 92)' },
        h('rect', { x: -3.3, y: 0, width: 6.6, height: 11, rx: 3.3, fill: 'none', stroke: '#050507', strokeWidth: 4.3 }),
        h('rect', { x: -3.3, y: 0, width: 6.6, height: 11, rx: 3.3, fill: 'none', stroke: 'url(#steel3DBody)', strokeWidth: 2.7 }),
        h('g', { filter: 'url(#moltenBloom)' },
          h('rect', { x: -2.6, y: 9, width: 6.2, height: 11.5, rx: 3.1, transform: 'rotate(6 0 14)', fill: 'none', stroke: 'url(#lavaRedOrange)', strokeWidth: 2.9 }),
          h('path', { d: 'M -2.8 19 C -4.0 25, -2.2 29.5, 0.2 31.5 C 2.4 29.5, 3.8 24, 2.2 19', fill: 'none', stroke: '#ea580c', strokeWidth: 2.8, strokeLinecap: 'round' }),
          h('path', { d: 'M -1.5 22 L 0.2 32 L 1.6 22 Z', fill: '#f97316' }),
          h('circle', { cx: 0.2, cy: 33, r: 2.6, fill: '#ea580c', style: { animation: 'dripFall 1.9s infinite ease-in' } })
        )
      )
    ),
    frame === 'crescent_crystals' && h('svg', { viewBox: '0 0 120 132', className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+44px)] z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(56,189,248,0.45)]' },
      h('defs', null,
        h('radialGradient', { id: 'lunarSurf', cx: '35%', cy: '35%', r: '70%' },
          h('stop', { offset: '0%', stopColor: '#f8fafc' }),
          h('stop', { offset: '45%', stopColor: '#bae6fd' }),
          h('stop', { offset: '85%', stopColor: '#60a5fa' }),
          h('stop', { offset: '100%', stopColor: '#3730a3' })
        )
      ),
      h('path', { d: 'M 44 10 A 50 50 0 1 0 106 78 A 41 41 0 1 1 44 10 Z', fill: 'url(#lunarSurf)' }),
      h('circle', { cx: 24, cy: 52, r: 3.5, fill: '#93c5fd', opacity: 0.35 }),
      h('circle', { cx: 31, cy: 76, r: 4.8, fill: '#60a5fa', opacity: 0.3 }),
      h('circle', { cx: 52, cy: 96, r: 3.2, fill: '#818cf8', opacity: 0.35 }),
      h('line', { x1: 36, y1: 99, x2: 36, y2: 113, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('g', { style: { animation: 'crystalTwinkle 2.1s infinite' } },
        h('polygon', { points: '36,112 31.5,119 36,127 40.5,119', fill: '#38bdf8' }),
        h('polygon', { points: '36,112 33.8,119 36,127', fill: '#e0f2fe', opacity: 0.7 })
      ),
      h('line', { x1: 60, y1: 105, x2: 60, y2: 118, stroke: '#ddd6fe', strokeWidth: 0.9 }),
      h('g', { style: { animation: 'crystalTwinkle 1.8s infinite 0.5s' } },
        h('polygon', { points: '60,117 55.5,123.5 60,131 64.5,123.5', fill: '#a855f7' }),
        h('polygon', { points: '60,117 57.8,123.5 60,131', fill: '#f3e8ff', opacity: 0.7 })
      ),
      h('line', { x1: 86, y1: 94, x2: 86, y2: 109, stroke: '#bae6fd', strokeWidth: 0.9 }),
      h('g', { style: { animation: 'crystalTwinkle 2.4s infinite 1.0s' } },
        h('polygon', { points: '86,108 82,114.5 86,121 90,114.5', fill: '#60a5fa' }),
        h('polygon', { points: '86,108 84,114.5 86,121', fill: '#dbeafe', opacity: 0.7 })
      )
    ),

    frame === 'cute_dragon' && h('svg', { viewBox: '0 0 120 120', style: { animation: 'dragonFloat 3.2s ease-in-out infinite' }, className: 'absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-20 pointer-events-none drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]' },
      h('defs', null,
        h('linearGradient', { id: 'rubyDragon', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          h('stop', { offset: '0%', stopColor: '#f87171' }),
          h('stop', { offset: '50%', stopColor: '#dc2626' }),
          h('stop', { offset: '100%', stopColor: '#7f1d1d' })
        )
      ),
      h('path', { d: 'M 14 54 C 2 40, 2 62, 13 66 C 8 60, 10 55, 14 54 Z', fill: '#b91c1c', stroke: '#fca5a5', strokeWidth: 0.8 }),
      h('path', { d: 'M 106 54 C 118 40, 118 62, 107 66 C 112 60, 110 55, 106 54 Z', fill: '#b91c1c', stroke: '#fca5a5', strokeWidth: 0.8 }),
      h('path', { d: 'M 42 15 A 48 48 0 1 0 98 88', fill: 'none', stroke: 'url(#rubyDragon)', strokeWidth: 7.2, strokeLinecap: 'round' }),
      h('path', { d: 'M 42 15 A 48 48 0 1 0 98 88', fill: 'none', stroke: '#fca5a5', strokeWidth: 1.4, strokeDasharray: '1 7', opacity: 0.7 }),
      h('polygon', { points: '98,88 107,84 103,95', fill: '#ef4444', stroke: '#fecaca', strokeWidth: 0.7 }),
      h('g', { transform: 'translate(46, 15) rotate(-8)' },
        h('path', { d: 'M -12 0 C -12 -8, 4 -9, 13 -3 C 16 -1, 15 5, 10 6 L -8 6 C -12 5, -13 2, -12 0 Z', fill: '#b91c1c', stroke: '#fca5a5', strokeWidth: 1 }),
        h('polygon', { points: '-8,-6 -13,-15 -3,-7', fill: '#fde047' }),
        h('polygon', { points: '1,-6 -2,-15 6,-6', fill: '#fde047' }),
        h('circle', { cx: 3, cy: -1, r: 2.3, fill: '#09090b' }),
        h('circle', { cx: 3.7, cy: -1.7, r: 0.9, fill: '#ffffff' }),
        h('circle', { cx: 11.5, cy: 1.2, r: 0.9, fill: '#450a0a' }),
        h('path', { d: 'M -11 2 L -16 -2 L -13 5 Z', fill: '#ef4444' })
      )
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
