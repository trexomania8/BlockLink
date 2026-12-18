import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Download, ArrowRight, Shield, Users, Radio, Cpu } from 'lucide-react';
import { db, SERVERS } from './config.js';

const h = React.createElement;
const DL_URL = 'https://github.com/trexomania8/BlockLink/releases/download/v1.0.0/BlockLink-Setup-0.0.0.exe';

export default function LandingPage({ onOpenAuth }) {
  const [onlineCount, setOnlineCount] = useState(1);
  useEffect(() => {
    const q = query(collection(db, 'users'), where('online', '==', true));
    return onSnapshot(q, (snap) => {
      setOnlineCount(Math.max(1, snap.size));
    }, () => setOnlineCount(1));
  }, []);

  const isDesktop = typeof window !== 'undefined' && (Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron') || window.location.protocol === 'file:');
  useEffect(() => {
    if (isDesktop && onOpenAuth) onOpenAuth();
  }, [isDesktop]);
  return h('div', { className: 'min-h-screen bg-[#060608] text-zinc-100 flex flex-col justify-between font-sans select-none relative overflow-hidden' },
    !isDesktop && h('div', { className: 'w-full bg-gradient-to-r from-sky-500/15 via-purple-500/20 to-sky-500/15 border-b border-purple-500/30 py-2.5 px-4 text-center text-xs text-zinc-200 flex items-center justify-center gap-3' },
      h('span', null, '✨ Разблокируйте больше возможностей для профиля, оверлей и визуалы —'),
      h('a', { href: 'https://github.com/trexomania8/BlockLink/releases/download/v1.0.0/BlockLink-Setup-0.0.0.exe', className: 'underline font-bold text-purple-300 hover:text-white' }, 'скачайте клиент')
    ),
    h('div', { className: 'absolute top-[-150px] left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-cyan-500/10 blur-[130px] rounded-full pointer-events-none' }),
    h('header', { className: 'relative z-10 flex justify-between items-center max-w-6xl mx-auto w-full px-6 py-5 border-b border-zinc-800/70' },
      h('div', { className: 'flex items-center gap-2.5 font-bold text-xl tracking-wider' },
        h('div', { className: 'w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-lg flex items-center justify-center text-white text-xs' }, 'BL'),
        h('span', null, 'BLOCK', h('span', { className: 'text-zinc-500' }, 'LINK'))
      ),
      h('div', { className: 'flex items-center gap-3' },
        !isDesktop && h('button', { onClick: () => { window.location.href = DL_URL; }, className: 'flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-4 py-2 rounded-lg text-xs sm:text-sm transition' }, h(Download, { size: 15 }), ' Скачать (.exe)'),
        h('button', { onClick: onOpenAuth, className: 'bg-white text-black font-semibold px-4 py-2 rounded-lg text-xs sm:text-sm hover:bg-zinc-200 transition' }, 'Войти')
      )
    ),
    h('main', { className: 'relative z-10 max-w-4xl mx-auto px-6 py-12 text-center' },
      h('div', { className: 'inline-flex items-center gap-2.5 bg-zinc-900/90 border border-zinc-800 px-4 py-1.5 rounded-full text-xs mb-6 shadow-lg' },
        h('span', { className: 'relative flex h-2.5 w-2.5' },
          h('span', { className: 'animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75' }),
          h('span', { className: 'relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500' })
        ),
        h('span', { className: 'text-zinc-400' }, 'В сети сейчас:'),
        h('span', { className: 'font-bold text-emerald-400 text-sm' }, `${onlineCount} ${onlineCount === 1 ? 'игрок' : onlineCount < 5 ? 'игрока' : 'игроков'}`)
      ),
      h('h1', { className: 'text-4xl sm:text-6xl font-extrabold tracking-tight mb-5 bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent' },
        'Связь для игроков Minecraft без лагов'
      ),
      h('p', { className: 'text-zinc-400 text-sm sm:text-base max-w-2xl mx-auto mb-8 leading-relaxed' },
        'Голосовые P2P-звонки без нагрузки на ПК, личные чаты, свои кланы, синхронизация инвентаря и статусы для серверов HolyWorld, FunTime и DexLand.'
      ),
      h('div', { className: 'flex flex-wrap items-center justify-center gap-3 mb-12' },
        h('button', { onClick: onOpenAuth, className: 'flex items-center gap-2 bg-white text-black font-bold px-7 py-3.5 rounded-xl text-sm hover:bg-zinc-200 transition shadow-xl' },
          'Открыть веб-версию', h(ArrowRight, { size: 17 })
        ),
        !isDesktop && h('button', { onClick: () => { window.location.href = DL_URL; }, className: 'flex items-center gap-2 bg-[#111116] hover:bg-zinc-900 border border-zinc-700 text-zinc-100 font-semibold px-7 py-3.5 rounded-xl text-sm transition' },
          h(Download, { size: 17 }), ' Скачать клиент для Windows (.exe)'
        )
      ),
      h('div', { className: 'flex flex-wrap justify-center gap-3 mb-12' },
        Object.values(SERVERS).map(srv =>
          h('span', { key: srv.name, className: `text-xs font-semibold px-4 py-1.5 rounded-lg border ${srv.badgeStyle}` }, srv.name)
        )
      ),
      h('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-4 text-left' },
        h('div', { className: 'bg-[#0D0D11] border border-zinc-800/80 p-5 rounded-2xl' },
          h(Radio, { size: 20, className: 'text-emerald-400 mb-3' }),
          h('h3', { className: 'font-bold text-sm mb-1' }, 'Прямые P2P-звонки'),
          h('p', { className: 'text-xs text-zinc-500' }, 'Голос передаётся напрямую между игроками с минимальным пингом и показом предмета в руке.')
        ),
        h('div', { className: 'bg-[#0D0D11] border border-zinc-800/80 p-5 rounded-2xl' },
          h(Users, { size: 20, className: 'text-cyan-400 mb-3' }),
          h('h3', { className: 'font-bold text-sm mb-1' }, 'Друзья и свои кланы'),
          h('p', { className: 'text-xs text-zinc-500' }, 'Уникальные никнеймы, поиск тиммейтов, личные чаты и создание собственных каналов.')
        ),
        h('div', { className: 'bg-[#0D0D11] border border-zinc-800/80 p-5 rounded-2xl' },
          h(Cpu, { size: 20, className: 'text-yellow-400 mb-3' }),
          h('h3', { className: 'font-bold text-sm mb-1' }, 'Мост с Minecraft'),
          h('p', { className: 'text-xs text-zinc-500' }, 'Установка лёгкого моста в 1 клик для отображения твоего реального инвентаря в профиле.')
        )
      )
    ),
    h('footer', { className: 'relative z-10 text-center text-[11px] text-zinc-600 py-4 border-t border-zinc-900' },
      'BlockLink — независимое приложение сообщества. Не связано с Mojang, HolyWorld, FunTime или DexLand.'
    )
  );
}










