import ProfilePanel from './ProfilePanel.js';
import React, { useState, useEffect, useRef } from 'react';
import { signOut } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, deleteDoc, addDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp } from 'firebase/firestore';
import Peer from 'peerjs';
import { MessageSquare, Phone, PhoneOff, Crown, Trash2, Mic, MicOff, Eye, EyeOff, LogOut, Sparkles, Copy, Send, Hand } from 'lucide-react';
import { auth, db, SERVERS, CHANNELS, HAND_ITEMS, DEFAULT_INVENTORY, PixelPlayerHead } from './config.js';

const h = React.createElement;

export default function MainApp({ authUser, profile, setProfile, isOwner }) {
  const [viewedProfile, setViewedProfile] = useState(null);
  const [activeMode, setActiveMode] = useState('server');
  const [activeServerTab, setActiveServerTab] = useState(profile.server || 'holyworld');
  const [activeChannel, setActiveChannel] = useState('general');
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [peerId, setPeerId] = useState('');
  const [targetPeerId, setTargetPeerId] = useState('');
  const [inCall, setInCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showCallBox, setShowCallBox] = useState(false);
  const [myHandItem, setMyHandItem] = useState(HAND_ITEMS[0]);
  const [friendHandItem, setFriendHandItem] = useState(HAND_ITEMS[5]);

  const peerInstance = useRef(null);
  useEffect(() => {
    try {
      const { ipcRenderer } = window.require('electron');
      const handler = (_, data) => {
        if (data?.hand) {
          const item = { id: 'mc', name: data.hand, rarity: 'text-emerald-400 border-emerald-500/40' };
          setMyHandItem(item);
          if (dataConnRef.current?.open) dataConnRef.current.send({ type: 'hand', item });
        }
        if (Array.isArray(data?.inventory)) {
          updateProfileField({ liveInventory: data.inventory });
        }
      };
      ipcRenderer.on('mc-sync', handler);
      return () => ipcRenderer.removeListener('mc-sync', handler);
    } catch {}
  }, []);
  const currentCallRef = useRef(null);
  const dataConnRef = useRef(null);
  const localStream = useRef(null);
  const remoteAudio = useRef(null);

  useEffect(() => {
    const roomKey = activeMode === 'dm' ? `dm_${authUser.uid}` : `${activeServerTab}_${activeChannel}`;
    const q = query(collection(db, 'messages'), where('room', '==', roomKey), orderBy('createdAt', 'asc'), limit(50));
    return onSnapshot(q, (snap) => setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => setMessages([]));
  }, [activeMode, activeServerTab, activeChannel, authUser]);

  useEffect(() => {
    const stunUrl = ['stun:stun', 'l', 'google', 'com:19302'].join('.');
    const peer = new Peer({ config: { iceServers: [{ urls: stunUrl }] } });
    peer.on('open', setPeerId);
    peer.on('connection', (conn) => {
      dataConnRef.current = conn;
      conn.on('open', () => conn.send({ type: 'hand', item: myHandItem }));
      conn.on('data', (data) => { if (data?.type === 'hand') setFriendHandItem(data.item); });
    });
    peer.on('call', async (call) => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      call.answer(stream);
      currentCallRef.current = call;
      setInCall(true);
      setShowCallBox(true);
      call.on('stream', (rs) => { if (remoteAudio.current) { remoteAudio.current.srcObject = rs; remoteAudio.current.play(); } });
      call.on('close', endCall);
    });
    peerInstance.current = peer;
    return () => peer.destroy();
  }, []);

  const changeHandItem = (item) => {
    setMyHandItem(item);
    if (dataConnRef.current?.open) dataConnRef.current.send({ type: 'hand', item });
  };

  const startCall = async () => {
    if (!targetPeerId.trim()) return;
    const target = targetPeerId.trim();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    localStream.current = stream;
    const conn = peerInstance.current.connect(target);
    dataConnRef.current = conn;
    conn.on('open', () => conn.send({ type: 'hand', item: myHandItem }));
    conn.on('data', (data) => { if (data?.type === 'hand') setFriendHandItem(data.item); });
    const call = peerInstance.current.call(target, stream);
    currentCallRef.current = call;
    setInCall(true);
    call.on('stream', (rs) => { if (remoteAudio.current) { remoteAudio.current.srcObject = rs; remoteAudio.current.play(); } });
    call.on('close', endCall);
  };

  const endCall = () => {
    currentCallRef.current?.close();
    dataConnRef.current?.close();
    localStream.current?.getTracks().forEach(t => t.stop());
    setInCall(false);
    setMuted(false);
    setFriendHandItem(HAND_ITEMS[5]);
  };
  const toggleMute = () => {
    if (localStream.current) {
      localStream.current.getAudioTracks()[0].enabled = muted;
      setMuted(!muted);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    const roomKey = activeMode === 'dm' ? `dm_${authUser.uid}` : `${activeServerTab}_${activeChannel}`;
    await addDoc(collection(db, 'messages'), {
      room: roomKey, senderUid: authUser.uid, sender: profile.nickname,
      server: profile.server, privilege: profile.privilege, isOwner,
      text: inputMsg.trim(), createdAt: serverTimestamp()
    });
    setInputMsg('');
  };

  const inspectUserProfile = async (uid) => {
    if (!isOwner || !uid || uid === authUser.uid) return setViewedProfile(null);
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) setViewedProfile(snap.data());
  };

  const deleteMessageByOwner = async (msgId) => { if (isOwner) await deleteDoc(doc(db, 'messages', msgId)); };

  const updateProfileField = async (fields) => {
    const updated = { ...profile, ...fields };
    setProfile(updated); localStorage.setItem('bl_prof_' + authUser.uid, JSON.stringify(updated));
    await setDoc(doc(db, 'users', authUser.uid), updated);
  };

  const currentTabServer = SERVERS[activeServerTab] || SERVERS.holyworld;
  const displayedProfile = viewedProfile || profile;
  const displayedProfileServer = SERVERS[displayedProfile.server] || SERVERS.holyworld;
  const currentChannelObj = CHANNELS.find(c => c.id === activeChannel) || CHANNELS[0];

  return h('div', { className: 'h-screen bg-[#070709] text-zinc-100 flex flex-col overflow-hidden font-sans select-none' },
    h('audio', { ref: remoteAudio, autoPlay: true }),
    h('div', { className: 'flex-1 flex overflow-hidden' },
      h('div', { className: 'w-20 bg-[#050507] border-r border-zinc-800/80 flex flex-col items-center py-4 gap-3' },
        h('button', { onClick: () => { setActiveMode('dm'); setViewedProfile(null); }, title: 'Личные сообщения', className: `w-12 h-12 rounded-2xl flex items-center justify-center border transition ${activeMode === 'dm' ? 'bg-zinc-800 border-white shadow-lg' : 'bg-[#111115] border-zinc-800 hover:border-zinc-600'}` }, h(PixelPlayerHead, { isOwner, avatarUrl: profile.avatarUrl, eyeColor: profile.eyeColor })),
        Object.entries(SERVERS).map(([key, srv]) => {
          const isSelected = activeMode === 'server' && activeServerTab === key;
          return h('button', { key, onClick: () => { setActiveMode('server'); setActiveServerTab(key); }, className: `w-14 py-2.5 px-1 rounded-xl border text-[10px] font-bold tracking-tight text-center transition ${isSelected ? srv.activeSidebar : 'bg-[#0E0E12] border-zinc-800/80 text-zinc-500 hover:text-zinc-200 hover:border-zinc-700'}` }, srv.name);
        })
      ),
      h('div', { className: 'w-64 bg-[#0C0C10] border-r border-zinc-800/80 flex flex-col justify-between' },
        h('div', { className: 'overflow-y-auto' },
          h('div', { className: 'h-14 px-4 border-b border-zinc-800/80 flex items-center justify-between' },
            h('span', { className: `font-bold text-base tracking-wide ${activeMode === 'dm' ? 'text-white' : activeServerTab === 'dexland' ? 'text-yellow-400' : 'text-white'}` }, activeMode === 'dm' ? 'Личные сообщения' : currentTabServer.name)
          ),
          activeMode === 'server'
            ? h('div', { className: 'p-3 space-y-1' },
                h('div', { className: 'text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-2 mb-2' }, 'Каналы сервера'),
                CHANNELS.map(ch => {
                  const isChActive = activeChannel === ch.id;
                  return h('button', { key: ch.id, onClick: () => setActiveChannel(ch.id), className: `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${isChActive ? 'bg-zinc-800/80 text-white font-medium' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}` },
                    h('span', { className: `w-2 h-2 rounded-sm ${isChActive ? currentTabServer.dotColor : 'bg-zinc-700'}` }),
                    h('span', null, ch.name)
                  );
                })
              )
            : h('div', { className: 'p-3' }, h('div', { className: 'px-3 py-2 rounded-lg bg-zinc-800/60 text-sm text-zinc-200' }, 'Общая комната друзей')),
          showCallBox && h('div', { className: 'mx-3 mt-3 p-3 bg-[#131318] border border-zinc-800 rounded-xl space-y-2.5' },
            h('div', { className: 'flex items-center justify-between' },
              h('span', { className: 'text-[11px] font-semibold text-zinc-300' }, 'Голосовой P2P-канал'),
              h('button', { onClick: () => setShowCallBox(false), className: 'text-xs text-zinc-500 hover:text-white' }, '✕')
            ),
            h('div', { className: 'flex items-center justify-between bg-[#070709] px-2.5 py-1.5 rounded border border-zinc-800 text-[11px]' },
              h('span', { className: 'truncate text-zinc-400' }, `ID: ${peerId || '...'}`),
              h('button', { onClick: () => navigator.clipboard.writeText(peerId), title: 'Копировать ID' }, h(Copy, { size: 12, className: 'text-zinc-400 hover:text-white' }))
            ),
            h('div', null,
              h('div', { className: 'text-[10px] text-zinc-500 mb-1.5 flex items-center gap-1' }, h(Hand, { size: 11 }), ' У тебя в руке:'),
              h('div', { className: 'grid grid-cols-2 gap-1' },
                HAND_ITEMS.map(item =>
                  h('button', { key: item.id, type: 'button', onClick: () => changeHandItem(item), className: `px-2 py-1.5 rounded border text-left text-[10px] font-medium truncate transition ${myHandItem.id === item.id ? `bg-zinc-800 ${item.rarity}` : 'bg-[#070709] border-zinc-800/80 text-zinc-500 hover:text-zinc-300'}` }, item.name)
                )
              )
            ),
            !inCall
              ? h('div', { className: 'space-y-1.5 pt-1' },
                  h('input', { type: 'text', placeholder: 'Вставьте ID друга...', value: targetPeerId, onChange: e => setTargetPeerId(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded px-2.5 py-1.5 text-xs focus:outline-none' }),
                  h('button', { onClick: startCall, className: 'w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-medium py-1.5 rounded transition' }, 'Позвонить')
                )
              : h('div', { className: 'space-y-2 pt-1' },
                  h('div', { className: 'bg-[#070709] border border-emerald-500/30 rounded-lg p-2' },
                    h('div', { className: 'text-[10px] text-zinc-500' }, 'В руке у игрока:'),
                    h('div', { className: `text-xs font-semibold mt-0.5 ${friendHandItem.rarity || 'text-emerald-300'}` }, friendHandItem.name)
                  ),
                  h('button', { onClick: endCall, className: 'w-full bg-red-500/20 text-red-400 text-xs font-semibold py-1.5 rounded' }, 'Завершить звонок')
                )
          )
        ),
        h('div', { className: 'p-3 bg-[#08080B] border-t border-zinc-800/80 flex items-center justify-between' },
          h('div', { onClick: () => setViewedProfile(null), className: 'flex items-center gap-2 min-w-0 cursor-pointer', title: 'Открыть свой профиль' },
            h(PixelPlayerHead, { isOwner, avatarUrl: profile.avatarUrl, eyeColor: profile.eyeColor }),
            h('div', { className: 'truncate' },
              h('div', { className: 'text-xs font-bold truncate' }, profile.nickname),
              h('div', { className: 'text-[10px] text-emerald-400 truncate' }, inCall ? `В руке: ${myHandItem.name}` : 'В сети')
            )
          ),
          h('div', { className: 'flex items-center gap-1' },
            h('button', { onClick: () => setActiveMode('dm'), title: 'Сообщения', className: 'p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition' }, h(MessageSquare, { size: 16 })),
            h('button', { onClick: () => setShowCallBox(!showCallBox), title: 'Голосовой звонок', className: `p-2 rounded-lg transition ${inCall ? 'bg-emerald-500/20 text-emerald-400 animate-pulse' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}` }, h(inCall ? PhoneOff : Phone, { size: 16 })),
            h('button', { onClick: toggleMute, title: 'Микрофон', className: 'p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition' }, h(muted ? MicOff : Mic, { size: 16, className: muted ? 'text-red-400' : '' }))
          )
        )
      ),
      h('div', { className: 'flex-1 flex flex-col bg-[#070709]' },
        h('div', { className: 'h-14 border-b border-zinc-800/80 px-6 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-2.5' },
            h('span', { className: `w-2.5 h-2.5 rounded-sm ${currentTabServer.dotColor}` }),
            h('span', { className: 'font-semibold text-sm' }, activeMode === 'dm' ? 'Личные сообщения' : `${currentTabServer.name} / ${currentChannelObj.name}`),
            isOwner && h('span', { className: 'text-[10px] bg-yellow-500/15 text-yellow-400 border border-yellow-500/40 px-2 py-0.5 rounded flex items-center gap-1' }, h(Crown, { size: 11 }), ' Режим владельца')
          ),
          h('button', { onClick: () => signOut(auth), className: 'flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition' }, h(LogOut, { size: 14 }), ' Выйти')
        ),
        h('div', { className: 'flex-1 overflow-y-auto p-6 space-y-3 select-text' },
          messages.length === 0 && h('div', { className: 'text-center text-xs text-zinc-600 mt-10' }, 'В этом канале пока нет сообщений. Напишите первым!'),
          messages.map(m => {
            const msgSrv = SERVERS[m.server] || SERVERS.holyworld;
            return h('div', { key: m.id, className: 'bg-[#101014] border border-zinc-800/70 rounded-xl p-3.5 max-w-2xl group relative' },
              h('div', { className: 'flex items-center justify-between mb-1.5' },
                h('div', { className: 'flex items-center gap-2' },
                  h('button', { type: 'button', onClick: () => inspectUserProfile(m.senderUid), className: `font-bold text-sm text-zinc-100 flex items-center gap-1 ${isOwner ? 'hover:underline cursor-pointer' : 'cursor-default'}` }, m.isOwner && h(Crown, { size: 13, className: 'text-yellow-400' }), m.sender),
                  h('span', { className: `text-[10px] font-semibold px-2.5 py-0.5 rounded-md border ${msgSrv.badgeStyle}` }, `${msgSrv.name} • ${m.privilege}`)
                ),
                isOwner && h('button', { onClick: () => deleteMessageByOwner(m.id), title: 'Удалить сообщение', className: 'opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 transition' }, h(Trash2, { size: 14 }))
              ),
              h('p', { className: 'text-sm text-zinc-300 leading-relaxed' }, m.text)
            );
          })
        ),
        h('form', { onSubmit: sendMessage, className: 'p-4 border-t border-zinc-800/80 flex gap-3' },
          h('input', { type: 'text', value: inputMsg, onChange: e => setInputMsg(e.target.value), placeholder: `Написать в ${activeMode === 'dm' ? 'личные сообщения' : currentChannelObj.name}...`, className: 'flex-1 bg-[#101014] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-600' }),
          h('button', { type: 'submit', className: 'bg-white text-black font-semibold px-5 rounded-xl text-sm hover:bg-zinc-200 transition flex items-center gap-1.5' }, h(Send, { size: 15 }))
        )
      ),
            h(ProfilePanel, { profile, viewedProfile, setViewedProfile, isOwner, updateProfileField })
    ),
    h('div', { className: 'h-6 bg-[#040406] border-t border-zinc-900 flex items-center justify-center text-[10px] text-zinc-600 px-4' }, 'BlockLink — независимое приложение сообщества. Не связано с Mojang, HolyWorld, FunTime и DexLand.')
  );
}

