import React from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const OWNER_EMAIL = "trexomania8@gmail.com";

const firebaseConfig = {
  apiKey: "AIzaSyClfnHDMwYUn_UIy2BOURrhdzvfQruO4XY",
  authDomain: ["blocklink-136", "firebaseapp", "com"].join("."),
  projectId: "blocklink-136",
  storageBucket: ["blocklink-136", "firebasestorage", "app"].join("."),
  messagingSenderId: "1021759371284",
  appId: "1:1021759371284:web:99487814b1a03a2ab9cf01"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const SERVERS = {
  holyworld: {
    name: 'HolyWorld',
    badgeStyle: 'bg-gradient-to-r from-cyan-500/20 to-orange-500/20 border-cyan-400/50 text-cyan-200',
    activeSidebar: 'bg-gradient-to-br from-cyan-500/25 to-orange-500/25 border-cyan-400 text-white',
    dotColor: 'bg-gradient-to-r from-cyan-400 to-orange-400',
    privileges: ['Игрок', 'Грифер', 'Мустанг', 'Гаст', 'Кракен', 'Dragon', 'Eternity', 'Кастомный']
  },
  funtime: {
    name: 'FunTime',
    badgeStyle: 'bg-zinc-900/90 border-white/30 text-white',
    activeSidebar: 'bg-zinc-800/90 border-white text-white',
    dotColor: 'bg-white',
    privileges: ['Игрок', 'Барон', 'Страж', 'Герой', 'Аспид', 'Сквид', 'Глава', 'Элита', 'Титан', 'Принц', 'Князь', 'Герцог', 'Спонсор', 'Мажор']
  },
  dexland: {
    name: 'DexLand',
    badgeStyle: 'bg-[#050507] border-yellow-400/40 text-yellow-400',
    activeSidebar: 'bg-[#040406] border-yellow-400 text-yellow-400',
    dotColor: 'bg-yellow-400',
    privileges: ['Игрок', 'Вип', 'Премиум', 'Креатив', 'Админ', 'Лорд', 'Гл.Админ', 'Создатель', 'Основатель', 'Владелец', 'Споносор']
  }
};

export const CHANNELS = [
  { id: 'general', name: 'общий-чат' },
  { id: 'clan', name: 'чат-клана' },
  { id: 'trade', name: 'торговля' }
];

export const HAND_ITEMS = [
  { id: 'sword', name: 'Незеритовый меч', rarity: 'text-purple-400 border-purple-500/40' },
  { id: 'totem', name: 'Тотем бессмертия', rarity: 'text-yellow-400 border-yellow-500/40' },
  { id: 'apple', name: 'Золотое яблоко', rarity: 'text-pink-400 border-pink-500/40' },
  { id: 'pearl', name: 'Эндер-жемчуг', rarity: 'text-cyan-400 border-cyan-500/40' },
  { id: 'potion', name: 'Зелье силы II', rarity: 'text-red-400 border-red-500/40' },
  { id: 'empty', name: 'Пустая рука', rarity: 'text-zinc-400 border-zinc-700' }
];

export const DEFAULT_INVENTORY = [
  { id: 1, name: 'Незеритовый меч', rarity: 'text-purple-400 border-purple-500/30' },
  { id: 2, name: 'Тотем бессмертия', rarity: 'text-yellow-400 border-yellow-500/30' },
  { id: 3, name: 'Золотое яблоко', rarity: 'text-pink-400 border-pink-500/30' },
  { id: 4, name: 'Элитры', rarity: 'text-cyan-400 border-cyan-500/30' },
  { id: 5, name: 'Кристалл Энда', rarity: 'text-purple-400 border-purple-500/30' },
  { id: 6, name: 'Зелье силы II', rarity: 'text-red-400 border-red-500/30' }
];

export function PixelPlayerHead({ isOwner = false, avatarUrl = '', eyeColor = '' }) {
  const h = React.createElement;
  const finalEye = eyeColor || (isOwner ? '#facc15' : '#38bdf8');
  return h('div', { className: 'relative w-full h-full flex items-center justify-center' },
    avatarUrl
      ? h('img', { src: avatarUrl, alt: 'avatar', className: 'w-full h-full object-cover rounded-full' })
      : h('svg', { viewBox: '0 0 8 8', className: 'w-full h-full object-cover rounded-full', shapeRendering: 'crispEdges' },
          h('rect', { width: 8, height: 8, fill: '#1e1e24' }),
          h('rect', { x: 1, y: 1, width: 6, height: 6, fill: '#2b2b36' }),
          h('rect', { x: 1, y: 1, width: 6, height: 2, fill: '#18181d' }),
          h('rect', { x: 2, y: 4, width: 1, height: 1, fill: finalEye }),
          h('rect', { x: 5, y: 4, width: 1, height: 1, fill: finalEye }),
          h('rect', { x: 3, y: 6, width: 2, height: 1, fill: '#52525b' })
        ),
    isOwner && h('span', { className: 'absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-yellow-400 border border-black' })
  );
}


