import React, { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Crown, Eye, EyeOff, Edit3, Check, X, Upload } from 'lucide-react';
import { db, SERVERS, PixelPlayerHead } from './config.js';
import { AnimatedAvatar, AVATAR_FRAMES } from './AvatarFrame.js';

const h = React.createElement;
const BANNERS = [
  'from-zinc-800 via-zinc-900 to-black',
  'from-cyan-950/80 via-orange-950/60 to-black',
  'from-yellow-950/70 via-zinc-950 to-black',
  'from-emerald-950/70 via-zinc-900 to-black',
  'from-purple-950/70 via-zinc-900 to-black'
];
const EYE_COLORS = ['#38bdf8', '#facc15', '#4ade80', '#f87171', '#c084fc', '#ffffff'];

export default function ProfilePanel({ profile, viewedProfile, setViewedProfile, isOwner, updateProfileField, overlayEnabled, onToggleOverlay }) {
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState('');
  const [nick, setNick] = useState(profile.nickname);
  const [srv, setSrv] = useState(profile.server);
  const [priv, setPriv] = useState(profile.privilege);
  const [bio, setBio] = useState(profile.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '');
  const [bannerUrl, setBannerUrl] = useState(profile.bannerUrl || '');
  const [eyeColor, setEyeColor] = useState(profile.eyeColor || '');
  const [bannerColor, setBannerColor] = useState(profile.bannerColor || BANNERS[0]);
  const [avatarFrame, setAvatarFrame] = useState(profile.avatarFrame || 'none');
  const isDesktopApp = typeof window !== 'undefined' && (Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron') || window.location.protocol === 'file:');

  const displayedProfile = viewedProfile || profile;
  const displayedServer = SERVERS[displayedProfile.server] || SERVERS.holyworld;
  const [bridgeInv, setBridgeInv] = useState(null);
  const liveInv = bridgeInv || (Array.isArray(displayedProfile.liveInventory) ? displayedProfile.liveInventory : []);

    React.useEffect(() => {
    let lastHash = '';
    let lastTs = Date.now();
    let unsub = null;
    if (window.electronAPI?.onMcInventory) {
      unsub = window.electronAPI.onMcInventory((data) => {
        if (data && Array.isArray(data.items)) {
          lastTs = Date.now();
          setBridgeInv(data.items);
          const nextHash = JSON.stringify(data.items);
          if (nextHash !== lastHash) {
            lastHash = nextHash;
            updateProfileField({ liveInventory: data.items, modInstalled: true });
          }
        }
      });
    }
    const timer = setInterval(() => {
      if (Date.now() - lastTs > 1500) {
        setBridgeInv([]);
        if (lastHash !== '[]') {
          lastHash = '[]';
          updateProfileField({ liveInventory: [] });
        }
      }
    }, 1000);
    return () => { clearInterval(timer); if (typeof unsub === 'function') unsub(); };
  }, []);

  const openEditor = () => {
    setErr('');
    setNick(profile.nickname); setSrv(profile.server); setPriv(profile.privilege);
    setBio(profile.bio || ''); setAvatarUrl(profile.avatarUrl || '');
    setBannerUrl(profile.bannerUrl || ''); setEyeColor(profile.eyeColor || '');
    setBannerColor(profile.bannerColor || BANNERS[0]); setAvatarFrame(profile.avatarFrame || 'none');
    setEditing(true);
  };

  const handleImageFile = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(256 / img.width, 256 / img.height, 1);
        canvas.width = img.width * scale; canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        setter(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const saveChanges = async () => {
    const cleanNick = nick.trim();
    if (!cleanNick) return;
    setErr('');
    if (cleanNick.toLowerCase() !== profile.nickname.toLowerCase()) {
      try {
        const q = query(collection(db, 'users'), where('nicknameLower', '==', cleanNick.toLowerCase()));
        const snap = await getDocs(q);
        if (!snap.empty) { setErr('Этот юзернейм уже занят!'); return; }
      } catch {}
    }
    await updateProfileField({
      nickname: cleanNick, nicknameLower: cleanNick.toLowerCase(),
      server: srv, privilege: priv, bio: bio.trim(),
      avatarUrl, bannerUrl, eyeColor, bannerColor, avatarFrame
    });
    setEditing(false);
  };
  return h('div', { className: 'w-72 bg-[#0C0C10] border-l border-zinc-800/80 flex flex-col' },
    h('div', { className: `h-24 bg-gradient-to-r ${editing ? bannerColor : displayedProfile.bannerColor} relative border-b border-zinc-800 overflow-hidden` },
      (editing ? bannerUrl : displayedProfile.bannerUrl) && h('img', { src: editing ? bannerUrl : displayedProfile.bannerUrl, alt: 'banner', className: 'w-full h-full object-cover' }),
      viewedProfile
        ? h('button', { onClick: () => setViewedProfile(null), className: 'absolute top-2 right-2 bg-black/80 px-2.5 py-1 rounded-lg text-[11px] text-zinc-300 border border-zinc-700' }, '← Мой профиль')
        : !editing && h('button', { onClick: openEditor, className: 'absolute top-2 right-2 bg-black/80 hover:bg-black px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 text-zinc-200 border border-zinc-700 transition' }, h(Edit3, { size: 11 }), ' Редактировать')
    ),
    h('div', { className: 'px-5 pb-5 -mt-8 pt-2 flex-1 overflow-visible relative z-20' },
            h('div', { className: 'mb-3 flex items-center justify-between' },
        h(AnimatedAvatar, {
          profile: editing ? { ...displayedProfile, avatarUrl, eyeColor, avatarFrame } : displayedProfile,
          isOwner: displayedProfile.isOwner,
          size: 72
        })
      ),
      editing
        ? h('div', { className: 'space-y-2.5 bg-[#070709] p-3 rounded-xl border border-zinc-800' },
            err && h('div', { className: 'text-[10px] text-red-400 bg-red-500/10 border border-red-500/30 p-1.5 rounded' }, err),
            h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Уникальный юзернейм'),
              h('input', { type: 'text', value: nick, onChange: e => setNick(e.target.value), className: 'w-full bg-[#101014] border border-zinc-800 rounded px-2.5 py-1.5 text-xs focus:outline-none' })
            ),
            h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Аватарка с ПК'),
              h('div', { className: 'flex items-center gap-1.5' },
                h('label', { className: 'flex-1 cursor-pointer bg-[#101014] hover:bg-zinc-900 border border-zinc-800 rounded px-2 py-1.5 text-[11px] text-center flex items-center justify-center gap-1 text-zinc-300' },
                  h(Upload, { size: 11 }), ' Загрузить фото',
                  h('input', { type: 'file', accept: 'image/*', onChange: e => handleImageFile(e, setAvatarUrl), className: 'hidden' })
                ),
                avatarUrl && h('button', { type: 'button', onClick: () => setAvatarUrl(''), className: 'px-2 py-1.5 bg-red-500/20 text-red-400 rounded text-[10px]' }, 'Сброс')
              )
            ),
            !avatarUrl && h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Цвет глаз головы'),
              h('div', { className: 'flex gap-1.5' },
                EYE_COLORS.map(c => h('button', { key: c, type: 'button', onClick: () => setEyeColor(c), style: { backgroundColor: c }, className: `w-5 h-5 rounded border ${eyeColor === c ? 'border-white scale-110' : 'border-zinc-700'}` }))
              )
            ),
            h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Анимированная рамка'),
              isDesktopApp
                ? h('select', {
                    value: avatarFrame,
                    onChange: e => setAvatarFrame(e.target.value),
                    className: 'w-full bg-[#101014] border border-purple-500/40 rounded px-2 py-1.5 text-[11px] text-zinc-100 focus:outline-none'
                  },
                    AVATAR_FRAMES.map(f => h('option', { key: f.id, value: f.id }, f.name))
                  )
                : h('div', { className: 'text-[10px] text-purple-300 bg-purple-500/10 border border-purple-500/30 rounded px-2 py-1.5' }, '🔒 Доступно в клиенте BlockLink.exe')
            ),
            h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Фон шапки'),
              h('div', { className: 'flex items-center gap-1.5 mb-1.5' },
                h('label', { className: 'flex-1 cursor-pointer bg-[#101014] hover:bg-zinc-900 border border-zinc-800 rounded px-2 py-1.5 text-[11px] text-center flex items-center justify-center gap-1 text-zinc-300' },
                  h(Upload, { size: 11 }), ' Картинка шапки',
                  h('input', { type: 'file', accept: 'image/*', onChange: e => handleImageFile(e, setBannerUrl), className: 'hidden' })
                ),
                bannerUrl && h('button', { type: 'button', onClick: () => setBannerUrl(''), className: 'px-2 py-1.5 bg-red-500/20 text-red-400 rounded text-[10px]' }, 'Сброс')
              ),
              !bannerUrl && h('div', { className: 'flex gap-1.5' },
                BANNERS.map(b => h('button', { key: b, type: 'button', onClick: () => setBannerColor(b), className: `w-6 h-5 rounded bg-gradient-to-r ${b} border ${bannerColor === b ? 'border-white' : 'border-zinc-700'}` }))
              )
            ),
            h('div', { className: 'grid grid-cols-2 gap-1.5' },
              h('div', null,
                h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Сервер'),
                h('select', { value: srv, onChange: e => { setSrv(e.target.value); setPriv(SERVERS[e.target.value].privileges[0]); }, className: 'w-full bg-[#101014] border border-zinc-800 rounded px-1.5 py-1 text-[11px]' },
                  Object.entries(SERVERS).map(([k, v]) => h('option', { key: k, value: k }, v.name))
                )
              ),
              h('div', null,
                h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'Привилегия'),
                h('select', { value: priv, onChange: e => setPriv(e.target.value), className: 'w-full bg-[#101014] border border-zinc-800 rounded px-1.5 py-1 text-[11px]' },
                  SERVERS[srv].privileges.map(p => h('option', { key: p, value: p }, p))
                )
              )
            ),
            h('div', null,
              h('label', { className: 'block text-[10px] uppercase text-zinc-500 mb-1' }, 'О себе'),
              h('textarea', { rows: 2, value: bio, onChange: e => setBio(e.target.value), className: 'w-full bg-[#101014] border border-zinc-800 rounded px-2 py-1 text-xs focus:outline-none' })
            ),
            h('div', { className: 'flex gap-1.5 pt-1' },
              h('button', { type: 'button', onClick: saveChanges, className: 'flex-1 bg-white text-black font-semibold py-1.5 rounded text-xs flex items-center justify-center gap-1 hover:bg-zinc-200' }, h(Check, { size: 13 }), ' Сохранить'),
              h('button', { type: 'button', onClick: () => setEditing(false), className: 'px-2.5 bg-zinc-800 text-zinc-300 rounded text-xs hover:bg-zinc-700' }, h(X, { size: 13 }))
            )
          )
        : h('div', null,
            h('div', { className: 'flex items-center gap-1.5' }, h('h3', { className: 'font-bold text-lg' }, displayedProfile.nickname), displayedProfile.isOwner && h(Crown, { size: 16, className: 'text-yellow-400' })),
            displayedProfile.isOwner && h('div', { className: 'text-[10px] font-bold uppercase tracking-wider text-yellow-400 mt-0.5' }, 'Владелец BlockLink'),
            h('div', { className: `inline-block text-xs font-semibold px-2.5 py-1 rounded-md border mt-2 mb-3 ${displayedServer.badgeStyle}` }, `${displayedServer.name} • ${displayedProfile.privilege}`),
            h('p', { className: 'text-xs text-zinc-400 bg-[#070709] p-3 rounded-xl border border-zinc-800/80 mb-4 break-words' }, displayedProfile.bio),
            
            isDesktopApp && isDesktopApp && !viewedProfile && typeof onToggleOverlay === 'function' && h('div', { className: 'mb-3' },
              h('button', {
                type: 'button',
                onClick: onToggleOverlay,
                className: `w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${overlayEnabled ? 'bg-sky-500/20 border-sky-500/50 text-sky-300' : 'bg-[#070709] border-zinc-800 text-zinc-300 hover:border-zinc-700'}`
              },
                h('span', null, '🎮 Игровой оверлей (HUD)'),
                h('span', { className: `text-[10px] px-2 py-0.5 rounded ${overlayEnabled ? 'bg-sky-500 text-black font-bold' : 'bg-zinc-800 text-zinc-400'}` }, overlayEnabled ? 'ВКЛ' : 'ВЫКЛ')
              )
            ),
            h('div', { className: 'flex items-center justify-between mb-2.5' },
              h('span', { className: 'text-[11px] font-semibold uppercase tracking-wider text-zinc-500' }, `Инвентарь ${viewedProfile && isOwner ? '(Владелец)' : ''}`),
              !viewedProfile && h('button', { onClick: () => updateProfileField({ showInventory: !profile.showInventory }), className: 'text-xs flex items-center gap-1 text-zinc-400 hover:text-white' }, profile.showInventory ? [h(EyeOff, { key: 'i', size: 12 }), ' Скрыть'] : [h(Eye, { key: 'i', size: 12 }), ' Показать'])
            ),
            !displayedProfile.showInventory && !(viewedProfile && isOwner)
              ? h('div', { className: 'text-center py-6 bg-[#070709] rounded-xl border border-zinc-800/60 text-xs text-zinc-600' }, 'Инвентарь скрыт игроком')
              : liveInv.length > 0
                ? h('div', { className: 'grid grid-cols-2 gap-2 bg-[#070709] p-2.5 rounded-xl border border-zinc-800' },
                    liveInv.map((item, idx) =>
                      h('div', { key: idx, className: `bg-[#111115] border rounded-lg px-2.5 py-2 flex items-center justify-center ${item.rarity || 'text-zinc-300 border-zinc-800'}` },
                        h('span', { className: 'text-[10px] font-medium text-center leading-tight' }, item.name)
                      )
                    )
                  )
                : h('div', { className: 'text-center py-6 px-3 bg-[#070709] rounded-xl border border-zinc-800/60 text-[11px] text-zinc-500 leading-relaxed' }, 'Инвентарь пуст. Подключите мост Minecraft, чтобы видеть предметы.')
          )
    )
  );
}








