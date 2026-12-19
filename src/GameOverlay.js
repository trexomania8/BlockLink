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

const WIKI_HOST = 'https://upload.wikimedia.' + 'org/wikipedia/commons/thumb';
const SKY_PHOTOS = {
  purple: WIKI_HOST + '/4/43/ESO-VLT-Laser-phot-33a-07.jpg/1280px-ESO-VLT-Laser-phot-33a-07.jpg',
  cyber: WIKI_HOST + '/1/16/Clear_blue_sky.jpg/1280px-Clear_blue_sky.jpg',
  sunset: WIKI_HOST + '/5/58/Sunset_2007-1.jpg/1280px-Sunset_2007-1.jpg'
};

function PhotorealisticSkyOverlay({ mode }) {
  const url = SKY_PHOTOS[mode];
  if (!url) return null;
  const mask = 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 32%, rgba(0,0,0,0) 58%)';
  return h(React.Fragment, null,
    mode === 'purple' && h('div', { className: 'fixed inset-0 bg-[#050412]/42 z-20 pointer-events-none' }),
    h('div', {
      style: {
        backgroundImage: `url("${url}")`, backgroundSize: 'cover', backgroundPosition: 'center top',
        WebkitMaskImage: mask, maskImage: mask,
        opacity: mode === 'purple' ? 0.82 : 0.58,
        mixBlendMode: mode === 'purple' ? 'screen' : 'lighten'
      },
      className: 'fixed inset-0 w-full h-full z-30 pointer-events-none transition-opacity duration-500'
    })
  );
}

function HitSparksPhysicsCanvas({ burstKey }) {
  const cvsRef = React.useRef(null);
  const particlesRef = React.useRef([]);
  const emittersRef = React.useRef([]);

  useEffect(() => {
    if (!burstKey) return;
    emittersRef.current.push({ endTime: performance.now() + 350 });
  }, [burstKey]);

  useEffect(() => {
    const cvs = cvsRef.current; if (!cvs) return;
    const ctx = cvs.getContext('2d'); let raf;
    const colors = ['#38bdf8', '#60a5fa', '#818cf8', '#a855f7', '#c084fc'];
    const render = (now) => {
      if (cvs.width !== window.innerWidth || cvs.height !== window.innerHeight) { cvs.width = window.innerWidth; cvs.height = window.innerHeight; }
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      const cx = cvs.width / 2, cy = cvs.height / 2;
      for (let e = emittersRef.current.length - 1; e >= 0; e--) {
        if (now > emittersRef.current[e].endTime) { emittersRef.current.splice(e, 1); continue; }
        for (let k = 0; k < 2; k++) {
          const ang = -Math.PI * 0.82 + Math.random() * Math.PI * 0.64;
          const spd = 2.6 + Math.random() * 4.8;
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 4, y: cy + (Math.random() - 0.5) * 4,
            px: cx, py: cy,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.9,
            g: 0.22 + Math.random() * 0.14,
            drag: 0.972 + Math.random() * 0.018,
            seed: Math.random() * 100,
            r: 2.0 + Math.random() * 1.8,
            life: 1.0, decay: 0.0072 + Math.random() * 0.004,
            color: colors[Math.floor(Math.random() * colors.length)]
          });
        }
      }
      const list = particlesRef.current;
      if (list.length > 0) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]; p.px = p.x; p.py = p.y;
          p.vx = p.vx * p.drag + Math.sin(now * 0.015 + p.seed) * 0.13;
          p.vy += p.g; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
          if (p.life <= 0 || p.y > cvs.height - 4) { list.splice(i, 1); continue; }
          ctx.strokeStyle = p.color; ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.15));
          ctx.lineWidth = Math.max(0.8, p.r * p.life); ctx.lineCap = 'round';
          ctx.shadowColor = p.color; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
        ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render); return () => cancelAnimationFrame(raf);
  }, []);

  return h('canvas', { ref: cvsRef, className: 'fixed inset-0 w-full h-full z-40 pointer-events-none' });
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
  const [burstKey, setBurstKey] = useState(0);
  const [trailEnabled, setTrailEnabled] = useState(true);
  const [trailDots, setTrailDots] = useState([]);
  const [mcItems, setMcItems] = useState([]);
  const [inGameActive, setInGameActive] = useState(false);
  const [yOffset, setYOffset] = useState(11);
  const [skyToast, setSkyToast] = useState(false);
  const prevInGameRef = React.useRef(false);

  useEffect(() => {
    if (inGameActive && !prevInGameRef.current) {
      setSkyToast(true);
      const t = setTimeout(() => setSkyToast(false), 6000);
      prevInGameRef.current = true;
      return () => clearTimeout(t);
    }
    if (!inGameActive) prevInGameRef.current = false;
  }, [inGameActive]);
  const lastHitRef = React.useRef(null);

  useEffect(() => { const t = setInterval(() => { if (window.__lastMcInvTs && Date.now() - window.__lastMcInvTs > 1500) { window.__lastMcInvTs = 0; setMcItems([]); } }, 1000); return () => clearInterval(t); }, []);

  useEffect(() => {
    if (!window.electronAPI?.onMcInventory) return;
    return window.electronAPI.onMcInventory((data) => {
      if (typeof data?.inGameActive === 'boolean') { setInGameActive(prev => { if (data.inGameActive && !prev) window.__enteredWorldTs = Date.now(); return data.inGameActive; }); }
      if (typeof data?.crosshairYOffset === 'number') setYOffset(data.crosshairYOffset);
      if (Array.isArray(data?.items)) { setMcItems(data.items); window.__lastMcInvTs = Date.now(); }
      if (typeof data?.hitId === 'number') {
        window.__lastModHitTs = Date.now();
        if (lastHitRef.current !== null && data.hitId > lastHitRef.current) if (!window.__enteredWorldTs || Date.now() - window.__enteredWorldTs > 500) setBurstKey(Date.now() + Math.random());
        lastHitRef.current = data.hitId;
      } else if (data?.fallbackClick && (!window.__lastModHitTs || Date.now() - window.__lastModHitTs > 3000)) {
        if (!window.__enteredWorldTs || Date.now() - window.__enteredWorldTs > 500) setBurstKey(Date.now() + Math.random());
      } else if (data?.fallbackClick && (!window.__lastModHitTs || Date.now() - window.__lastModHitTs > 3000)) {
        if (!window.__enteredWorldTs || Date.now() - window.__enteredWorldTs > 500) setBurstKey(Date.now() + Math.random());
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
    
    skyToast && h('div', {
      className: 'fixed top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 rounded-xl bg-[#09090D]/95 border border-purple-500/60 shadow-[0_0_25px_rgba(168,85,247,0.45)] text-xs font-semibold text-white flex items-center gap-2 backdrop-blur-md animate-bounce'
    }, '🌌 Нажмите F3 + T в игре для прорисовки скайбокса'),

    trailEnabled && !inGameActive && trailDots.map((d, idx) => h('div', {
      key: d.id,
      style: { left: d.x - 4 + 'px', top: d.y - 4 + 'px', opacity: (idx + 1) / trailDots.length * 0.7, transform: `scale(${(idx + 1) / trailDots.length})` },
      className: 'fixed w-2.5 h-2.5 rounded-full bg-gradient-to-r from-sky-400 to-purple-500 pointer-events-none z-40'
    })),
    crosshair !== 'none' && inGameActive && h('div', {
      style: { transform: 	ranslateY(px) }, style: { transform: 	ranslateY(px) }, className: 'fixed inset-0 z-40 pointer-events-none flex items-center justify-center'
    },
      crosshair === 'dot' && h('div', { className: 'w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-sky-400 to-purple-500 shadow-[0_0_10px_#38bdf8]' }),
      crosshair === 'cross' && h('div', { className: 'relative w-[46px] h-[46px] flex items-center justify-center' },
        h('div', { className: 'w-[46px] h-[5px] bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-500' }),
        h('div', { className: 'absolute h-[46px] w-[5px] bg-gradient-to-b from-sky-400 via-indigo-400 to-purple-500' })
      ),
      crosshair === 'ring' && h('div', { className: 'w-9 h-9 rounded-full border-[3px] border-purple-400 shadow-[0_0_12px_#a855f7]' }),
      h(HitSparksPhysicsCanvas, { burstKey })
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
              onClick: () => { setSkyTint(st.id); window.electronAPI?.setMinecraftSky?.(st.id); if (st.id !== 'none') { setSkyToast(true); setTimeout(() => setSkyToast(false), 6000); } },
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




