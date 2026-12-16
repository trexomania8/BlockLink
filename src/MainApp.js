import React, { useState, useEffect, useRef } from 'react';
import { signOut } from 'firebase/auth';
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc, addDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp } from 'firebase/firestore';
import Peer from 'peerjs';
import { MessageSquare, Phone, PhoneOff, Crown, Trash2, Mic, MicOff, LogOut, Copy, Send, Hand, UserPlus, Search, Plus } from 'lucide-react';
import { auth, db, SERVERS, HAND_ITEMS, PixelPlayerHead } from './config.js';
import ProfilePanel from './ProfilePanel.js';

const h = React.createElement;

export default function MainApp({ authUser, profile, setProfile, isOwner }) {
  const [viewedProfile, setViewedProfile] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [friends, setFriends] = useState(Array.isArray(profile.friends) ? profile.friends : []);
  const [myClans, setMyClans] = useState(Array.isArray(profile.clans) ? profile.clans : []);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchMsg, setSearchMsg] = useState('');
  const [newClanName, setNewClanName] = useState('');
  const [showCreateClan, setShowCreateClan] = useState(false);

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
  const currentCallRef = useRef(null);
  const dataConnRef = useRef(null);
  const localStream = useRef(null);
  const remoteAudio = useRef(null);

  const updateProfileField = async (fields) => {
    const updated = { ...profile, ...fields };
    setProfile(updated);
    localStorage.setItem('bl_prof_' + authUser.uid, JSON.stringify(updated));
    try { await setDoc(doc(db, 'users', authUser.uid), updated, { merge: true }); } catch {}
  };

  useEffect(() => {
    try {
      const { ipcRenderer } = window.require('electron');
      const handler = (_, data) => {
        if (data?.hand) {
          const item = { id: 'mc', name: data.hand, rarity: 'text-emerald-400 border-emerald-500/40' };
          setMyHandItem(item);
          if (dataConnRef.current?.open) dataConnRef.current.send({ type: 'hand', item });
        }
        if (Array.isArray(data?.inventory)) updateProfileField({ liveInventory: data.inventory });
      };
      ipcRenderer.on('mc-sync', handler);
      return () => ipcRenderer.removeListener('mc-sync', handler);
    } catch {}
  }, []);
  useEffect(() => {
    if (!activeChat) { setMessages([]); return; }
    const q = query(collection(db, 'messages'), where('room', '==', activeChat.room), orderBy('createdAt', 'asc'), limit(50));
    return onSnapshot(q, (snap) => setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => setMessages([]));
  }, [activeChat]);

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
      setInCall(true); setShowCallBox(true);
      call.on('stream', (rs) => { if (remoteAudio.current) { remoteAudio.current.srcObject = rs; remoteAudio.current.play(); } });
      call.on('close', endCall);
    });
    peerInstance.current = peer;
    return () => peer.destroy();
  }, []);

  const searchPlayer = async (e) => {
    e.preventDefault();
    setSearchMsg(''); setSearchResult(null);
    const clean = searchQuery.trim().toLowerCase();
    if (!clean) return;
    if (clean === profile.nickname.toLowerCase()) { setSearchMsg('Это твой собственный аккаунт'); return; }
    try {
      const q = query(collection(db, 'users'), where('nicknameLower', '==', clean));
      const snap = await getDocs(q);
      if (snap.empty) { setSearchMsg('Игрок не найден'); return; }
      setSearchResult(snap.docs[0].data());
    } catch { setSearchMsg('Ошибка поиска'); }
  };

  const addFriend = async (targetUser) => {
    if (friends.some(f => f.uid === targetUser.uid)) { setSearchMsg('Уже в друзьях'); return; }
    const room = [authUser.uid, targetUser.uid].sort().join('_');
    const newFriend = { uid: targetUser.uid, nickname: targetUser.nickname, server: targetUser.server, room };
    const updatedFriends = [...friends, newFriend];
    setFriends(updatedFriends);
    await updateProfileField({ friends: updatedFriends });
    setActiveChat({ type: 'dm', title: newFriend.nickname, room });
    setSearchResult(null); setSearchQuery('');
  };

  const createClan = async (e) => {
    e.preventDefault();
    if (!newClanName.trim()) return;
    const clanId = 'clan_' + Date.now();
    const newClan = { id: clanId, name: newClanName.trim(), room: clanId + '_general' };
    const updatedClans = [...myClans, newClan];
    setMyClans(updatedClans);
    await updateProfileField({ clans: updatedClans });
    setActiveChat({ type: 'clan', title: newClan.name, room: newClan.room });
    setNewClanName(''); setShowCreateClan(false);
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
    currentCallRef.current?.close(); dataConnRef.current?.close();
    localStream.current?.getTracks().forEach(t => t.stop());
    setInCall(false); setMuted(false); setFriendHandItem(HAND_ITEMS[0]);
  };
  const toggleMute = () => {
    if (localStream.current) { localStream.current.getAudioTracks()[0].enabled = muted; setMuted(!muted); }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim() || !activeChat) return;
    await addDoc(collection(db, 'messages'), {
      room: activeChat.room, senderUid: authUser.uid, sender: profile.nickname,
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

  const activeSrvObj = SERVERS[profile.server] || SERVERS.holyworld;

  return h('div', { className: 'h-screen bg-[#070709] text-zinc-100 flex flex-col overflow-hidden font-sans select-none' },
    h('audio', { ref: remoteAudio, autoPlay: true }),
    h('div', { className: 'flex-1 flex overflow-hidden' },
      h('div', { className: 'w-20 bg-[#050507] border-r border-zinc-800/80 flex flex-col items-center py-4 gap-3 overflow-y-auto' },
        h('button', { onClick: () => setViewedProfile(null), title: 'Мой профиль', className: 'w-12 h-12 rounded-2xl flex items-center justify-center border border-zinc-700 bg-[#111115] overflow-hidden' },
          h(PixelPlayerHead, { isOwner, avatarUrl: profile.avatarUrl, eyeColor: profile.eyeColor })
        ),
        h('div', { className: 'text-[9px] uppercase text-zinc-600 font-bold tracking-wider' }, 'Статус'),
        Object.entries(SERVERS).map(([key, srv]) => {
          const isSelected = profile.server === key;
          return h('button', {
            key, onClick: () => updateProfileField({ server: key, privilege: srv.privileges[0] }),
            className: `w-14 py-2 px-1 rounded-xl border text-[10px] font-bold tracking-tight text-center transition ${isSelected ? srv.activeSidebar : 'bg-[#0E0E12] border-zinc-800/80 text-zinc-500 hover:text-zinc-200'}`
          }, srv.name);
        }),
        h('div', { className: 'w-8 h-[1px] bg-zinc-800 my-1' }),
        h('div', { className: 'text-[9px] uppercase text-zinc-600 font-bold tracking-wider' }, 'Кланы'),
        myClans.map(c =>
          h('button', {
            key: c.id, onClick: () => setActiveChat({ type: 'clan', title: c.name, room: c.room }),
            className: `w-12 h-12 rounded-2xl border text-xs font-bold flex items-center justify-center transition ${activeChat?.room === c.room ? 'bg-zinc-800 border-white text-white' : 'bg-[#0E0E12] border-zinc-800 text-zinc-400 hover:border-zinc-600'}`
          }, c.name.slice(0, 3).toUpperCase())
        ),
        h('button', {
          onClick: () => setShowCreateClan(!showCreateClan), title: 'Создать свой клан',
          className: 'w-12 h-12 rounded-2xl border border-dashed border-zinc-700 hover:border-white text-zinc-400 hover:text-white flex items-center justify-center transition'
        }, h(Plus, { size: 18 }))
      ),
      h('div', { className: 'w-64 bg-[#0C0C10] border-r border-zinc-800/80 flex flex-col justify-between' },
        h('div', { className: 'overflow-y-auto p-3 space-y-3' },
          h('div', { className: 'flex items-center justify-between px-1' },
            h('span', { className: 'font-bold text-sm text-white' }, 'Личные чаты'),
            h('span', { className: `text-[10px] px-2 py-0.5 rounded border ${activeSrvObj.badgeStyle}` }, activeSrvObj.name)
          ),
          h('form', { onSubmit: searchPlayer, className: 'relative' },
            h('input', { type: 'text', placeholder: 'Найти игрока по нику...', value: searchQuery, onChange: e => setSearchQuery(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg pl-3 pr-8 py-1.5 text-xs focus:outline-none focus:border-zinc-600' }),
            h('button', { type: 'submit', className: 'absolute right-2 top-1.5 text-zinc-400 hover:text-white' }, h(Search, { size: 14 }))
          ),
          searchMsg && h('div', { className: 'text-[11px] text-zinc-400 px-1' }, searchMsg),
          searchResult && h('div', { className: 'bg-[#131318] border border-zinc-700 rounded-xl p-2.5 flex items-center justify-between' },
            h('div', { className: 'min-w-0' },
              h('div', { className: 'text-xs font-bold truncate' }, searchResult.nickname),
              h('div', { className: 'text-[10px] text-zinc-400' }, (SERVERS[searchResult.server] || SERVERS.holyworld).name)
            ),
            h('button', { onClick: () => addFriend(searchResult), className: 'bg-white text-black text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 hover:bg-zinc-200' }, h(UserPlus, { size: 12 }), ' Добавить')
          ),
          showCreateClan && h('form', { onSubmit: createClan, className: 'bg-[#131318] border border-zinc-700 rounded-xl p-2.5 space-y-2' },
            h('div', { className: 'text-[10px] uppercase text-zinc-400 font-semibold' }, 'Новый клан'),
            h('input', { type: 'text', placeholder: 'Название клана...', value: newClanName, onChange: e => setNewClanName(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded px-2.5 py-1 text-xs' }),
            h('button', { type: 'submit', className: 'w-full bg-white text-black text-xs font-semibold py-1 rounded' }, 'Создать')
          ),
          h('div', { className: 'pt-1 space-y-1' },
            friends.length === 0 && myClans.length === 0
              ? h('div', { className: 'text-center py-8 px-3 bg-[#070709] rounded-xl border border-zinc-800/60 text-xs text-zinc-500' }, 'Чатов пока нет. Найдите друга по нику или создайте клан.')
              : [
                  ...friends.map(f => h('button', { key: f.uid, onClick: () => setActiveChat({ type: 'dm', title: f.nickname, room: f.room }), className: `w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition ${activeChat?.room === f.room ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}` }, h('span', { className: 'truncate' }, f.nickname), h('span', { className: 'text-[9px] text-zinc-500' }, (SERVERS[f.server] || SERVERS.holyworld).name))),
                  ...myClans.map(c => h('button', { key: c.id, onClick: () => setActiveChat({ type: 'clan', title: c.name, room: c.room }), className: `w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition ${activeChat?.room === c.room ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'}` }, h('span', { className: 'truncate' }, c.name), h('span', { className: 'text-[9px] text-emerald-400' }, 'Клан')))
                ]
          ),
          showCallBox && h('div', { className: 'p-3 bg-[#131318] border border-zinc-800 rounded-xl space-y-2.5' },
            h('div', { className: 'flex items-center justify-between' }, h('span', { className: 'text-[11px] font-semibold text-zinc-300' }, 'Голосовой P2P-канал'), h('button', { onClick: () => setShowCallBox(false), className: 'text-xs text-zinc-500 hover:text-white' }, '✕')),
            h('div', { className: 'flex items-center justify-between bg-[#070709] px-2.5 py-1.5 rounded border border-zinc-800 text-[11px]' }, h('span', { className: 'truncate text-zinc-400' }, `ID: ${peerId || '...'}`), h('button', { onClick: () => navigator.clipboard.writeText(peerId), title: 'Копировать ID' }, h(Copy, { size: 12, className: 'text-zinc-400 hover:text-white' }))),
            !inCall
              ? h('div', { className: 'space-y-1.5 pt-1' }, h('input', { type: 'text', placeholder: 'Вставьте ID друга...', value: targetPeerId, onChange: e => setTargetPeerId(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded px-2.5 py-1.5 text-xs focus:outline-none' }), h('button', { onClick: startCall, className: 'w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-medium py-1.5 rounded transition' }, 'Позвонить'))
              : h('div', { className: 'space-y-2 pt-1' }, h('div', { className: 'bg-[#070709] border border-emerald-500/30 rounded-lg p-2' }, h('div', { className: 'text-[10px] text-zinc-500' }, 'В руке у игрока:'), h('div', { className: 'text-xs font-semibold mt-0.5 text-emerald-300' }, friendHandItem.name)), h('button', { onClick: endCall, className: 'w-full bg-red-500/20 text-red-400 text-xs font-semibold py-1.5 rounded' }, 'Завершить звонок'))
          )
        ),
        h('div', { className: 'p-3 bg-[#08080B] border-t border-zinc-800/80 flex items-center justify-between' },
          h('div', { onClick: () => setViewedProfile(null), className: 'flex items-center gap-2 min-w-0 cursor-pointer' },
            h('div', { className: 'truncate' }, h('div', { className: 'text-xs font-bold truncate' }, profile.nickname), h('div', { className: 'text-[10px] text-emerald-400 truncate' }, inCall ? `В руке: ${myHandItem.name}` : 'В сети'))
          ),
          h('div', { className: 'flex items-center gap-1' },
            h('button', { onClick: () => setShowCallBox(!showCallBox), title: 'Голосовой звонок', className: `p-2 rounded-lg transition ${inCall ? 'bg-emerald-500/20 text-emerald-400 animate-pulse' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}` }, h(inCall ? PhoneOff : Phone, { size: 16 })),
            h('button', { onClick: toggleMute, title: 'Микрофон', className: 'p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition' }, h(muted ? MicOff : Mic, { size: 16, className: muted ? 'text-red-400' : '' }))
          )
        )
      ),
      h('div', { className: 'flex-1 flex flex-col bg-[#070709]' },
        h('div', { className: 'h-14 border-b border-zinc-800/80 px-6 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-2.5' }, h('span', { className: 'font-semibold text-sm' }, activeChat ? activeChat.title : 'Выберите чат или найдите друга'), isOwner && h('span', { className: 'text-[10px] bg-yellow-500/15 text-yellow-400 border border-yellow-500/40 px-2 py-0.5 rounded flex items-center gap-1' }, h(Crown, { size: 11 }), ' Режим владельца')),
          h('div', { className: 'flex items-center gap-2' },
          activeChat && !roomCallData && !inCall && h('button', { onClick: startRoomCall, className: 'flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Позвонить в чат'),
          activeChat && roomCallData && !inCall && h('button', { onClick: joinRoomCall, className: 'flex items-center gap-1.5 bg-emerald-500 animate-pulse text-black text-xs font-bold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Ответить (' + roomCallData.hostName + ')'),
          inCall && h('button', { onClick: endCall, className: 'flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(PhoneOff, { size: 13 }), callSecondsLeft > 0 ? ' Сбросить (' + callSecondsLeft + 'с)' : ' Сбросить'),
          h('div', { className: 'flex items-center gap-2' },
          activeChat && !roomCallData && !inCall && h('button', { onClick: startRoomCall, className: 'flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Позвонить в чат'),
          activeChat && roomCallData && !inCall && h('button', { onClick: joinRoomCall, className: 'flex items-center gap-1.5 bg-emerald-500 animate-pulse text-black text-xs font-bold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Ответить (' + roomCallData.hostName + ')'),
          inCall && h('button', { onClick: endCall, className: 'flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(PhoneOff, { size: 13 }), callSecondsLeft > 0 ? ' Сбросить (' + callSecondsLeft + 'с)' : ' Сбросить'),
        h('div', { className: 'flex items-center gap-2' },
          activeChat && !roomCallData && !inCall && h('button', { onClick: startRoomCall, className: 'flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Позвонить в чат'),
          activeChat && roomCallData && !inCall && h('button', { onClick: joinRoomCall, className: 'flex items-center gap-1.5 bg-emerald-500 animate-pulse text-black text-xs font-bold px-3 py-1.5 rounded-lg transition' }, h(Phone, { size: 13 }), ' Ответить (' + roomCallData.hostName + ')'),
          inCall && h('button', { onClick: endCall, className: 'flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition' }, h(PhoneOff, { size: 13 }), callSecondsLeft > 0 ? ' Сбросить (' + callSecondsLeft + 'с)' : ' Сбросить'),
          h('button', { onClick: () => signOut(auth), className: 'flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition ml-2' }, h(LogOut, { size: 14 }), ' Выйти')
        )
        )
        )
        ),
        inCall && h('div', { className: 'bg-[#0b0b0f] border-b border-zinc-800 px-6 py-4 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-4' },
            h('div', { className: 'flex flex-col items-center gap-1' },
              h('div', { className: 'w-12 h-12 rounded-xl border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)] overflow-hidden bg-zinc-900' }, h(PixelPlayerHead, { isOwner, avatarUrl: profile.avatarUrl, eyeColor: profile.eyeColor })),
              h('span', { className: 'text-[11px] font-semibold text-emerald-400' }, profile.nickname)
            ),
            roomCallData && roomCallData.hostUid !== authUser.uid && h('div', { className: 'flex flex-col items-center gap-1' },
              h('div', { className: 'w-12 h-12 rounded-xl border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)] overflow-hidden bg-zinc-900' }, h(PixelPlayerHead, {})),
              h('span', { className: 'text-[11px] font-semibold text-zinc-200' }, roomCallData.hostName)
            )
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('span', { className: 'text-xs text-zinc-400 mr-2' }, callSecondsLeft > 0 ? 'Ожидание ответа: ' + callSecondsLeft + 'с...' : 'Звонок активен'),
            h('button', { onClick: toggleMute, className: 'p-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800' }, h(isMuted ? MicOff : Mic, { size: 15 })),
            h('button', { onClick: endCall, className: 'px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-500' }, 'Завершить')
          )
        ),
        inCall && h('div', { className: 'bg-[#0b0b0f] border-b border-zinc-800 px-6 py-4 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-4' },
            h('div', { className: 'flex flex-col items-center gap-1' },
              h('div', { className: 'w-12 h-12 rounded-xl border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)] overflow-hidden bg-zinc-900' }, h(PixelPlayerHead, { isOwner, avatarUrl: profile.avatarUrl, eyeColor: profile.eyeColor })),
              h('span', { className: 'text-[11px] font-semibold text-emerald-400' }, profile.nickname)
            ),
            roomCallData && roomCallData.hostUid !== authUser.uid && h('div', { className: 'flex flex-col items-center gap-1' },
              h('div', { className: 'w-12 h-12 rounded-xl border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)] overflow-hidden bg-zinc-900' }, h(PixelPlayerHead, {})),
              h('span', { className: 'text-[11px] font-semibold text-zinc-200' }, roomCallData.hostName)
            )
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('span', { className: 'text-xs text-zinc-400 mr-2' }, callSecondsLeft > 0 ? 'Ожидание ответа: ' + callSecondsLeft + 'с...' : 'Звонок активен'),
            h('button', { onClick: toggleMute, className: 'p-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800' }, h(muted ? MicOff : Mic, { size: 15 })),
            h('button', { onClick: endCall, className: 'px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-500' }, 'Завершить')
          )
        ),
        h('div', { className: 'flex-1 overflow-y-auto p-6 space-y-3 select-text' },
          !activeChat ? h('div', { className: 'text-center text-xs text-zinc-600 mt-16' }, 'Чатов пока нет. Введите юзернейм друга в поиске слева или создайте свой клан.') : messages.length === 0 ? h('div', { className: 'text-center text-xs text-zinc-600 mt-10' }, 'Сообщений пока нет. Напишите первым!') : messages.map(m => {
            const msgSrv = SERVERS[m.server] || SERVERS.holyworld;
            return h('div', { key: m.id, className: 'bg-[#101014] border border-zinc-800/70 rounded-xl p-3.5 max-w-2xl group relative' },
              h('div', { className: 'flex items-center justify-between mb-1.5' },
                h('div', { className: 'flex items-center gap-2' }, h('button', { type: 'button', onClick: () => inspectUserProfile(m.senderUid), className: `font-bold text-sm text-zinc-100 flex items-center gap-1 ${isOwner ? 'hover:underline cursor-pointer' : 'cursor-default'}` }, m.isOwner && h(Crown, { size: 13, className: 'text-yellow-400' }), m.sender), h('span', { className: `text-[10px] font-semibold px-2.5 py-0.5 rounded-md border ${msgSrv.badgeStyle}` }, `${msgSrv.name} • ${m.privilege}`)),
                isOwner && h('button', { onClick: () => deleteMessageByOwner(m.id), title: 'Удалить сообщение', className: 'opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 transition' }, h(Trash2, { size: 14 }))
              ),
              h('p', { className: 'text-sm text-zinc-300 leading-relaxed' }, m.text)
            );
          })
        ),
        activeChat && h('form', { onSubmit: sendMessage, className: 'p-4 border-t border-zinc-800/80 flex gap-3' },
          h('input', { type: 'text', value: inputMsg, onChange: e => setInputMsg(e.target.value), placeholder: `Написать в ${activeChat.title}...`, className: 'flex-1 bg-[#101014] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-600' }),
          h('button', { type: 'submit', className: 'bg-white text-black font-semibold px-5 rounded-xl text-sm hover:bg-zinc-200 transition flex items-center gap-1.5' }, h(Send, { size: 15 }))
        )
      ),
      h(ProfilePanel, { profile, viewedProfile, setViewedProfile, isOwner, updateProfileField })
    ),
    h('div', { className: 'h-6 bg-[#040406] border-t border-zinc-900 flex items-center justify-center text-[10px] text-zinc-600 px-4' }, 'BlockLink — независимое приложение сообщества. Не связано с Mojang, HolyWorld, FunTime и DexLand.')
  );
}


