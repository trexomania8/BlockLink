import React, { useState, useEffect } from 'react';
import { Settings, X, Mic, MicOff, PhoneOff, Crosshair, Sparkles } from 'lucide-react';
import { AnimatedAvatar } from './AvatarFrame.js';

const h = React.createElement;

const SKY_TINTS = [
  { id: 'none', name: 'Обычное небо' },
  { id: 'purple', name: '🌌 Млечный Путь' },
  { id: 'cyber', name: '💠 Голубой неон' },
  { id: 'sunset', name: '🌅 Шейдерный закат' }
];

const CROSSHAIRS = [
  { id: 'none', name: 'Стандарт (Выкл)' },
  { id: 'dot', name: 'Неон-точка' },
  { id: 'cross', name: 'Кибер-крест' },
  { id: 'ring', name: 'Градиент-кольцо' }
];

function PhotorealisticSkyCanvas({ mode }) {
  const cvsRef = React.useRef(null);
  useEffect(() => {
    const cvs = cvsRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const W = 1280, H = 720;
    ctx.clearRect(0, 0, W, H);
    if (mode === 'purple') {
      ctx.fillStyle = 'rgba(5, 4, 16, 0.52)';
      ctx.fillRect(0, 0, W, H);
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.68);
      skyGrad.addColorStop(0, 'rgba(9, 6, 28, 0.92)');
      skyGrad.addColorStop(0.55, 'rgba(24, 14, 58, 0.68)');
      skyGrad.addColorStop(1, 'rgba(5, 4, 16, 0)');
      ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, H * 0.68);
      ctx.save(); ctx.translate(W * 0.52, H * 0.24); ctx.rotate(-0.34); ctx.globalCompositeOperation = 'screen';
      const mwCore = ctx.createRadialGradient(0, 0, 15, 0, 0, 520);
      mwCore.addColorStop(0, 'rgba(233, 213, 255, 0.42)');
      mwCore.addColorStop(0.28, 'rgba(168, 85, 247, 0.34)');
      mwCore.addColorStop(0.6, 'rgba(79, 70, 229, 0.22)');
      mwCore.addColorStop(1, 'rgba(15, 10, 40, 0)');
      ctx.fillStyle = mwCore; ctx.scale(1.8, 0.42); ctx.beginPath(); ctx.arc(0, 0, 520, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(W * 0.52, H * 0.24); ctx.rotate(-0.34);
      const dustRift = ctx.createLinearGradient(-450, 0, 450, 0);
      dustRift.addColorStop(0, 'rgba(4, 3, 12, 0)'); dustRift.addColorStop(0.5, 'rgba(4, 3, 12, 0.55)'); dustRift.addColorStop(1, 'rgba(4, 3, 12, 0)');
      ctx.fillStyle = dustRift; ctx.fillRect(-450, -14, 900, 28);
      ctx.restore();
      for (let i = 0; i < 360; i++) {
        const sx = ((i * 7919) % W); const sy = ((i * 6271) % Math.round(H * 0.56));
        const fade = 1 - sy / (H * 0.56); const r = (i % 9 === 0) ? 1.6 : (i % 3 === 0 ? 1.0 : 0.65);
        ctx.fillStyle = i % 5 === 0 ? `rgba(216, 180, 254, ${0.85 * fade})` : `rgba(255, 255, 255, ${0.9 * fade})`;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (mode === 'cyber') {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.65);
      g.addColorStop(0, 'rgba(2, 132, 199, 0.45)'); g.addColorStop(0.65, 'rgba(56, 189, 248, 0.38)'); g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.65);
    } else if (mode === 'sunset') {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.68);
      g.addColorStop(0, 'rgba(49, 16, 66, 0.42)'); g.addColorStop(0.45, 'rgba(190, 24, 93, 0.38)'); g.addColorStop(0.8, 'rgba(249, 115, 22, 0.45)'); g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.68);
    }
  }, [mode]);
  return h('canvas', { ref: cvsRef, width: 1280, height: 720, className: 'fixed inset-0 w-full h-full z-30 pointer-events-none' });
}
function SmoothVoiceWave60FPS({ inCall, voiceLevel }) {
  const cvsRef = React.useRef(null);
  const lvlRef = React.useRef(voiceLevel);
  const callRef = React.useRef(inCall);
  lvlRef.current = voiceLevel; callRef.current = inCall;
  useEffect(() => {
    const cvs = cvsRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); let raf;
    const draw = (t) => {
      ctx.clearRect(0, 0, 240, 100);
      const grad = ctx.createLinearGradient(0, 0, 240, 0);
      grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.5, '#818cf8'); grad.addColorStop(1, '#a855f7');
      [0, 1, 2].forEach(layer => {
        const amp = callRef.current ? Math.max(6, Math.min(40, (lvlRef.current || 0) * (110 - layer * 24))) : 4;
        const speed = 0.008 + layer * 0.003;
        ctx.beginPath(); ctx.strokeStyle = grad; ctx.lineWidth = layer === 0 ? 4.5 : 2.4;
        ctx.globalAlpha = 1 - layer * 0.28; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = layer === 0 ? 10 : 0;
        for (let x = 0; x <= 240; x += 4) {
          const env = Math.sin((x / 240) * Math.PI);
          const y = 50 + Math.sin(x * 0.045 + t * speed + layer * 1.4) * amp * env;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.shadowBlur = 0; raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, []);
  return h('canvas', { ref: cvsRef, width: 240, height: 100, className: 'w-full h-full' });
}

export default function GameOverlay({ visible, onClose, profile, isOwner, voiceLevel, inCall, muted, onToggleMute, onEndCall, friendName, roomId }) {
  const [showSettings, setShowSettings] = useState(false);
  const [opacity, setOpacity] = useState(0.94);
  const [skyTint, setSkyTint] = useState('none');
  const [crosshair, setCrosshair] = useState('cross');
  const [hitSparks, setHitSparks] = useState([]);
  const [trailEnabled, setTrailEnabled] = useState(true);
  const [trailDots, setTrailDots] = useState([]);
  const [mcItems, setMcItems] = useState([]);
  const [inGameActive, setInGameActive] = useState(false);
  const lastHitRef = React.useRef(null);

  useEffect(() => { const t = setInterval(() => { if (window.__lastMcInvTs && Date.now() - window.__lastMcInvTs > 1500) { window.__lastMcInvTs = 0; setMcItems([]); } }, 1000); return () => clearInterval(t); }, []);

  useEffect(() => {
    if (!window.electronAPI?.onMcInventory) return;
    return window.electronAPI.onMcInventory((data) => {
      if (typeof data?.inGameActive === 'boolean') setInGameActive(data.inGameActive);
      if (Array.isArray(data?.items)) { setMcItems(data.items); window.__lastMcInvTs = Date.now(); }
      if (typeof data?.hitId === 'number') {
        if (lastHitRef.current !== null && data.hitId > lastHitRef.current) {
          const id = Date.now() + Math.random();
          const angles = Array.from({ length: 12 }, (_, k) => k * 30);
          setHitSparks(prev => [...prev.slice(-14), { id, angles }]);
          setTimeout(() => setHitSparks(prev => prev.filter(s => s.id !== id)), 450);
        }
        lastHitRef.current = data.hitId;
      }
    });
  }, []);

  useEffect(() => {
    if (!visible || !trailEnabled || inGameActive) { setTrailDots([]); return; }
    const onMove = (e) => {
      const dot = { id: Date.now() + Math.random(), x: e.clientX, y: e.clientY };
      setTrailDots(prev => [...prev.slice(-12), dot]);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [visible, trailEnabled, inGameActive]);

  if (!visible) return null;

  return h(React.Fragment, null,
    h('style', null, `
      @keyframes sparkBurst {
        0% { transform: translate(0, 0) scale(1); opacity: 1; }
        100% { transform: translate(var(--dx), var(--dy)) scale(0.2); opacity: 0; }
      }
    `),
    skyTint !== 'none' && inGameActive && h(PhotorealisticSkyCanvas, { mode: skyTint }),
    trailEnabled && !inGameActive && trailDots.map((d, idx) => h('div', {
      key: d.id,
      style: { left: d.x - 4 + 'px', top: d.y - 4 + 'px', opacity: (idx + 1) / trailDots.length * 0.7, transform: `scale(${(idx + 1) / trailDots.length})` },
      className: 'fixed w-2.5 h-2.5 rounded-full bg-gradient-to-r from-sky-400 to-purple-500 pointer-events-none z-40'
    })),
    crosshair !== 'none' && inGameActive && h('div', {
      className: 'fixed inset-0 z-40 pointer-events-none flex items-center justify-center [transform:translate(-1px,1px)]'
    },
      crosshair === 'dot' && h('div', { className: 'w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-sky-400 to-purple-500 shadow-[0_0_10px_#38bdf8]' }),
      crosshair === 'cross' && h('div', { className: 'relative w-[42px] h-[42px] flex items-center justify-center' },
        h('div', { className: 'w-[42px] h-[3px] bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-500' }),
        h('div', { className: 'absolute h-[42px] w-[3px] bg-gradient-to-b from-sky-400 via-indigo-400 to-purple-500' })
      ),
      crosshair === 'ring' && h('div', { className: 'w-9 h-9 rounded-full border-[3px] border-purple-400 shadow-[0_0_12px_#a855f7]' }),
      hitSparks.map(burst => burst.angles.map(deg => {
        const rad = (deg * Math.PI) / 180;
        const dx = Math.round(Math.cos(rad) * 32) + 'px';
        const dy = Math.round(Math.sin(rad) * 32) + 'px';
        return h('div', {
          key: burst.id + '_' + deg,
          style: { '--dx': dx, '--dy': dy, animation: 'sparkBurst 0.45s ease-out forwards' },
          className: 'absolute w-2 h-2 rounded-full bg-gradient-to-tr from-sky-400 via-indigo-400 to-purple-500 shadow-[0_0_10px_#818cf8]'
        });
      }))
    ),
    h('div', {
      onMouseEnter: () => window.electronAPI?.setOverlayInteractive?.(true),
      onMouseLeave: () => window.electronAPI?.setOverlayInteractive?.(false),
      style: { opacity },
      className: 'fixed left-3 top-1/4 z-50 bg-[#09090D]/95 border border-zinc-700/80 rounded-2xl p-2.5 flex flex-col gap-2.5 shadow-[0_0_30px_rgba(0,0,0,0.85)] backdrop-blur-md select-none'
    },
      h('div', { className: 'flex items-center justify-between gap-2 border-b border-zinc-800 pb-1.5' },
        h('span', { className: 'text-[10px] font-bold text-zinc-400 truncate max-w-[110px]' }, inCall ? ('Звонок #' + (roomId || '1').slice(-4)) : (inGameActive ? 'В игре (Minecraft)' : 'Меню / Ожидание')),
        h('button', {
          onClick: onClose,
          title: 'Скрыть оверлей',
          className: 'w-6 h-6 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white'
        }, h(X, { size: 12 }))
      ),

      h('div', { className: 'flex items-center gap-3 py-1' },
        h('div', { className: 'flex flex-col items-center gap-2.5' },
          h(AnimatedAvatar, { profile, isOwner, size: 38, voiceLevel }),
          inCall && h(AnimatedAvatar, { profile: { nickname: friendName || 'Игрок', avatarFrame: 'uroboros' }, isOwner: false, size: 38, voiceLevel: voiceLevel > 0.05 ? 0 : 0.22 })
        ),

                h('div', { className: 'h-14 w-28 px-1.5 bg-zinc-950/90 border border-zinc-800/80 rounded-xl flex items-center overflow-hidden' },
          h(SmoothVoiceWave60FPS, { inCall, voiceLevel })
        ),
      ),

      profile?.showInventory !== false && mcItems.length > 0 && h('div', { className: 'grid grid-cols-3 gap-1 pt-1.5 border-t border-zinc-800 max-w-[210px]' },
        mcItems.slice(0, 9).map((it, idx) => h('div', { key: idx, className: 'bg-zinc-950/90 border border-zinc-800 rounded px-1.5 py-1 text-[9px] text-zinc-200 truncate text-center' }, it.name))
      ),

      h('div', { className: 'flex items-center justify-between gap-1.5 border-t border-zinc-800 pt-1.5' },
        inCall ? h('div', { className: 'flex gap-1' },
          h('button', { onClick: onToggleMute, className: 'p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800' }, h(muted ? MicOff : Mic, { size: 13 })),
          h('button', { onClick: onEndCall, className: 'p-1.5 rounded-lg bg-red-600/90 text-white hover:bg-red-500' }, h(PhoneOff, { size: 13 }))
        ) : h('span', { className: 'text-[10px] text-zinc-500' }, 'HUD Visuals'),

        h('button', {
          onClick: () => setShowSettings(!showSettings),
          title: 'Настройки визуалов и оверлея',
          className: 'p-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white ml-auto'
        }, h(Settings, { size: 13 }))
      ),

      showSettings && h('div', {
        className: 'absolute left-full ml-3 bottom-0 w-56 bg-[#0e0e14] border border-zinc-700 rounded-2xl p-3.5 shadow-2xl space-y-3 text-xs text-white'
      },
        h('div', { className: 'font-bold text-zinc-200 flex items-center gap-1.5' }, h(Sparkles, { size: 13, className: 'text-purple-400' }), 'Визуалы оверлея'),

        h('div', null,
          h('div', { className: 'text-[10px] text-zinc-400 mb-1' }, 'Цвет неба (оттенок):'),
          h('div', { className: 'grid grid-cols-2 gap-1' },
            SKY_TINTS.map(st => h('button', {
              key: st.id,
              onClick: () => setSkyTint(st.id),
              className: `px-2 py-1 rounded text-[10px] border ${skyTint === st.id ? 'bg-purple-600/30 border-purple-400 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-400'}`
            }, st.name))
          )
        ),

        h('div', null,
          h('div', { className: 'text-[10px] text-zinc-400 mb-1 flex items-center gap-1' }, h(Crosshair, { size: 11 }), 'Кастомный прицел + искры:'),
          h('div', { className: 'grid grid-cols-2 gap-1' },
            CROSSHAIRS.map(ch => h('button', {
              key: ch.id,
              onClick: () => setCrosshair(ch.id),
              className: `px-2 py-1 rounded text-[10px] border ${crosshair === ch.id ? 'bg-sky-600/30 border-sky-400 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-400'}`
            }, ch.name))
          )
        ),

        h('label', { className: 'flex items-center justify-between text-[11px] text-zinc-300 cursor-pointer pt-1 border-t border-zinc-800' },
          h('span', null, 'Градиент Trail-шлейф'),
          h('input', { type: 'checkbox', checked: trailEnabled, onChange: e => setTrailEnabled(e.target.checked) })
        ),

        h('button', {
          type: 'button',
          onClick: () => window.electronAPI?.openModFolder?.(),
          className: 'w-full py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-semibold text-sky-300 transition'
        }, '📂 Открыть папку с модом (.jar)'),

        h('label', { className: 'text-[10px] text-zinc-400 block' }, `Прозрачность панели: ${Math.round(opacity * 100)}%`,
          h('input', { type: 'range', min: '0.4', max: '1', step: '0.05', value: opacity, onChange: e => setOpacity(Number(e.target.value)), className: 'w-full mt-1' })
        )
      )
    )
  );
}




