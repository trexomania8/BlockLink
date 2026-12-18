import React, { useState, useEffect, useRef } from 'react';
import { signOut } from 'firebase/auth';
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc, addDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import Peer from 'peerjs';
import { Phone, PhoneOff, Crown, Trash2, Mic, MicOff, LogOut, Send, UserPlus, Search, Plus } from 'lucide-react';
import { auth, db, SERVERS, HAND_ITEMS } from './config.js';
import ProfilePanel from './ProfilePanel.js';
import { AnimatedAvatar, useVoiceLevel } from './AvatarFrame.js';
import GameOverlay from './GameOverlay.js';

const h = React.createElement;

export default function MainApp({ authUser, profile, setProfile, isOwner }) {
  const [viewedProfile, setViewedProfile] = useState(null);
  const [showChatSettings, setShowChatSettings] = useState(false);
  const [chatMembersList, setChatMembersList] = useState([]);
  const [chatMeta, setChatMeta] = useState(null);
  const [editChatTitle, setEditChatTitle] = useState('');

  React.useEffect(() => {
    setShowChatSettings(false);
    if (!activeChat || activeChat.type !== 'clan') { setChatMembersList([]); setChatMeta(null); return; }
    const clanObj = myClans.find(c => c.room === activeChat.room);
    if (!clanObj) return;
    setChatMeta(clanObj);
    setEditChatTitle(clanObj.name || '');
    const uids = Array.isArray(clanObj.members) ? clanObj.members : [authUser.uid];
    Promise.all(uids.map(uid => getDoc(doc(db, 'users', uid)).then(s => s.exists() ? { uid: s.id, ...s.data() } : null))).then(arr => {
      setChatMembersList(arr.filter(Boolean));
    });
  }, [activeChat?.room, myClans]);
  const [activeChat, setActiveChat] = useState({ type: 'server', title: '# общий-чат', room: (profile.server || 'holyworld') + '_общий-чат' });
  const [friends, setFriends] = useState(Array.isArray(profile.friends) ? profile.friends : []);
  const [myClans, setMyClans] = useState(Array.isArray(profile.clans) ? profile.clans : []);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchMsg, setSearchMsg] = useState('');
  const [newClanName, setNewClanName] = useState('');
  const [showCreateClan, setShowCreateClan] = useState(false);

  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [inCall, setInCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [overlayEnabled, setOverlayEnabled] = useState(false);
  const [roomCall, setRoomCall] = useState(null);
  const [callCountdown, setCallCountdown] = useState(0);
  const [showInviteCallModal, setShowInviteCallModal] = useState(false);
  const [incomingInvite, setIncomingInvite] = useState(null);

  const isAdmin = isOwner || profile.role === 'admin';
  const [bannedUsers, setBannedUsers] = useState([]);
  const [showBannedList, setShowBannedList] = useState(false);
  const [bannedSearch, setBannedSearch] = useState('');
  const [banTargetUid, setBanTargetUid] = useState(null);

  const peerInstance = useRef(null);
  const currentCallRef = useRef(null);
  const localStream = useRef(null);
  const remoteAudio = useRef(null);
  const callTimerRef = useRef(null);
  const voiceLevel = useVoiceLevel(localStream.current, inCall);

  const activeSrvObj = SERVERS[profile.server] || SERVERS.holyworld;

  const updateProfileField = async (patch) => {
    const updated = { ...profile, ...patch };
    setProfile(updated);
    await setDoc(doc(db, 'users', authUser.uid), patch, { merge: true });
  };

  useEffect(() => {
    return onSnapshot(doc(db, 'users', authUser.uid), (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      if (d.bannedUntil && (d.bannedUntil === 'forever' || d.bannedUntil > Date.now())) {
        signOut(auth);
      }
      if (Array.isArray(d.clans)) setMyClans(d.clans);
      if (Array.isArray(d.friends)) setFriends(d.friends);
    });
  }, [authUser.uid]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(collection(db, 'users'), (snap) => {
      const now = Date.now();
      const banned = snap.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(u => u.bannedUntil && (u.bannedUntil === 'forever' || u.bannedUntil > now));
      setBannedUsers(banned);
    });
  }, [isAdmin]);

  useEffect(() => {
    return onSnapshot(doc(db, 'user_invites', authUser.uid), (snap) => {
      if (snap.exists() && snap.data().active) setIncomingInvite(snap.data());
      else setIncomingInvite(null);
    });
  }, [authUser.uid]);

  useEffect(() => {
    if (!activeChat) { setMessages([]); setRoomCall(null); return; }
    const q = query(collection(db, 'messages'), where('room', '==', activeChat.room));
    const unsubMsg = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setMessages(list);
    });
    const unsubCall = onSnapshot(doc(db, 'calls', activeChat.room), (snap) => {
      if (snap.exists() && snap.data().active) setRoomCall(snap.data());
      else setRoomCall(null);
    });
    return () => { unsubMsg(); unsubCall(); };
  }, [activeChat]);

  useEffect(() => {
    const stunUrl = ['stun:stun', 'l', 'google', 'com:19302'].join('.');
    const peer = new Peer('bl_' + authUser.uid, { config: { iceServers: [{ urls: stunUrl }] } });
    peerInstance.current = peer;
    peer.on('call', async (call) => {
      try {
        const stream = localStream.current || await navigator.mediaDevices.getUserMedia({ audio: true });
        localStream.current = stream;
        call.answer(stream);
        currentCallRef.current = call;
        setInCall(true);
        call.on('stream', (rs) => {
          if (remoteAudio.current) { remoteAudio.current.srcObject = rs; remoteAudio.current.play().catch(() => {}); }
        });
      } catch {}
    });
    return () => { peer.destroy(); };
  }, [authUser.uid]);
  const searchPlayer = async (e) => {
    e.preventDefault();
    setSearchMsg(''); setSearchResult(null);
    const clean = searchQuery.trim().toLowerCase();
    if (!clean) return;
    try {
      const snap = await getDocs(collection(db, 'users'));
      const matches = snap.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(u => (u.nickname || '').toLowerCase().includes(clean) && u.uid !== authUser.uid);
      if (matches.length === 0) { setSearchMsg('Игроки не найдены'); return; }
      setSearchResult(matches);
    } catch { setSearchMsg('Ошибка поиска'); }
  };

  const addFriend = async (targetUser) => {
    if (friends.some(f => f.uid === targetUser.uid)) { setSearchMsg('Уже в друзьях'); return; }
    const room = [authUser.uid, targetUser.uid].sort().join('_');
    const newFriend = { uid: targetUser.uid, nickname: targetUser.nickname, server: targetUser.server || 'holyworld', room };
    const updated = [...friends, newFriend];
    setFriends(updated);
    await updateProfileField({ friends: updated });
    setActiveChat({ type: 'dm', title: targetUser.nickname, room });
  };

  const addUserToChat = async (targetUser) => {
    if (!activeChat || activeChat.type !== 'clan') { setSearchMsg('Сначала откройте свой чат'); return; }
    const targetRef = doc(db, 'users', targetUser.uid);
    const targetSnap = await getDoc(targetRef);
    if (targetSnap.exists()) {
      const existing = Array.isArray(targetSnap.data().clans) ? targetSnap.data().clans : [];
      if (!existing.some(c => c.room === activeChat.room)) {
        await setDoc(targetRef, { clans: [...existing, { id: activeChat.room, name: activeChat.title, room: activeChat.room }] }, { merge: true });
      }
      setSearchMsg('Добавлен в ' + activeChat.title);
    }
  };

  const createClan = async (e) => {
    e.preventDefault();
    if (!newClanName.trim()) return;
    const clanId = 'clan_' + Date.now();
    const newClan = { id: clanId, name: newClanName.trim(), room: clanId + '_general' };
    const updated = [...myClans, newClan];
    setMyClans(updated);
    await updateProfileField({ clans: updated });
    setActiveChat({ type: 'clan', title: newClan.name, room: newClan.room });
    setNewClanName(''); setShowCreateClan(false);
  };

  const banPlayer = async (targetUser, duration) => {
    if (!isAdmin || targetUser.email === 'trexomania8@gmail.com') return;
    let bannedUntil = 'forever';
    if (duration === 'week') bannedUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
    if (duration === 'month') bannedUntil = Date.now() + 30 * 24 * 60 * 60 * 1000;
    await setDoc(doc(db, 'users', targetUser.uid), { bannedUntil }, { merge: true });
    setBanTargetUid(null);
    setSearchMsg('Игрок ' + targetUser.nickname + ' забанен');
  };

  const unbanPlayer = async (uid) => {
    if (!isAdmin) return;
    await setDoc(doc(db, 'users', uid), { bannedUntil: null }, { merge: true });
  };

  const toggleAdminRole = async (targetUser) => {
    if (!isOwner) return;
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    await setDoc(doc(db, 'users', targetUser.uid), { role: nextRole }, { merge: true });
    setSearchResult(prev => Array.isArray(prev) ? prev.map(u => u.uid === targetUser.uid ? { ...u, role: nextRole } : u) : prev);
  };

  const startCallToRoom = async (customRoom, customTitle) => {
    const room = customRoom || activeChat?.room;
    if (!room) return;
    if (customTitle) setActiveChat({ type: 'dm', title: customTitle, room });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      setInCall(true);
      setCallCountdown(30);
      await setDoc(doc(db, 'calls', room), {
        hostUid: authUser.uid, hostPeerId: 'bl_' + authUser.uid, hostName: profile.nickname, active: true
      });
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      callTimerRef.current = setInterval(() => {
        setCallCountdown(prev => {
          if (prev <= 1) { clearInterval(callTimerRef.current); endCall(room); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (e) { alert('Нет доступа к микрофону: ' + e.message); }
  };

  const answerCall = async (targetPeer, roomToClean) => {
    try {
      const stream = localStream.current || await navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      setInCall(true);
      const call = peerInstance.current.call(targetPeer, stream);
      if (call) {
        currentCallRef.current = call;
        call.on('stream', (rs) => {
          if (remoteAudio.current) { remoteAudio.current.srcObject = rs; remoteAudio.current.play().catch(() => {}); }
        });
      }
      if (roomToClean) await deleteDoc(doc(db, 'user_invites', authUser.uid)).catch(() => {});
    } catch (e) { alert('Ошибка звонка: ' + e.message); }
  };

  const inviteFriendToCall = async (friendObj) => {
    await setDoc(doc(db, 'user_invites', friendObj.uid), {
      fromUid: authUser.uid, fromPeerId: 'bl_' + authUser.uid, fromName: profile.nickname, active: true
    });
    setShowInviteCallModal(false);
  };

  const endCall = async (roomOverride) => {
    if (callTimerRef.current) clearInterval(callTimerRef.current);
    setCallCountdown(0);
    setInCall(false);
    if (currentCallRef.current) { currentCallRef.current.close(); currentCallRef.current = null; }
    if (localStream.current) { localStream.current.getTracks().forEach(t => t.stop()); localStream.current = null; }
    const r = typeof roomOverride === 'string' ? roomOverride : activeChat?.room;
    if (r) await deleteDoc(doc(db, 'calls', r)).catch(() => {});
  };

  const toggleMute = () => {
    if (!localStream.current) return;
    const next = !muted;
    localStream.current.getAudioTracks().forEach(t => { t.enabled = !next; });
    setMuted(next);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim() || !activeChat) return;
    await addDoc(collection(db, 'messages'), {
      room: activeChat.room, senderUid: authUser.uid, sender: profile.nickname,
      server: profile.server || 'holyworld', privilege: profile.privilege || 'Игрок',
      isOwner, text: inputMsg.trim(), createdAt: serverTimestamp()
    });
    setInputMsg('');
  };

  const inspectUserProfile = async (uid) => {
    if (!uid || uid === authUser.uid) { setViewedProfile(null); return; }
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) setViewedProfile({ uid: snap.id, ...snap.data() });
    } catch {}
  };

  if (profile.bannedUntil && (profile.bannedUntil === 'forever' || profile.bannedUntil > Date.now())) {
    return h('div', { className: 'h-screen bg-[#070709] text-white flex items-center justify-center p-6' },
      h('div', { className: 'bg-[#111116] border border-red-500/40 rounded-2xl p-8 max-w-md text-center space-y-4' },
        h('div', { className: 'text-red-500 font-bold text-xl' }, 'Аккаунт заблокирован'),
        h('button', { onClick: () => signOut(auth), className: 'w-full bg-white text-black font-semibold py-2 rounded-xl text-sm' }, 'Выйти')
      )
    );
  }

  const isDesktop = typeof window !== 'undefined' && (Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron') || window.location.protocol === 'file:');

  return h('div', { className: 'h-screen bg-[#070709] text-zinc-100 flex flex-col overflow-hidden select-none' },
    h('audio', { ref: remoteAudio, autoPlay: true }),
    h('div', { className: 'flex-1 flex overflow-hidden' },
      h('div', { className: 'w-16 bg-[#050507] border-r border-zinc-800/80 flex flex-col items-center py-3 gap-2.5' },
        Object.entries(SERVERS).map(([key, srv]) =>
          h('button', {
            key,
            onClick: () => { updateProfileField({ server: key }); setActiveChat({ type: 'server', title: '# общий-чат', room: key + '_общий-чат' }); },
            className: `w-11 h-11 rounded-2xl border text-xs font-bold flex items-center justify-center transition ${profile.server === key ? srv.activeSidebar : 'bg-[#0E0E12] border-zinc-800 text-zinc-400'}`
          }, srv.name.slice(0, 2).toUpperCase())
        ),
        h('div', { className: 'w-8 h-[1px] bg-zinc-800 my-1' }),
        myClans.map(c =>
          h('button', {
            key: c.id,
            onClick: () => setActiveChat({ type: 'clan', title: c.name, room: c.room }),
            className: `w-11 h-11 rounded-2xl border text-xs font-bold flex items-center justify-center transition ${activeChat?.room === c.room ? 'bg-zinc-800 border-white text-white' : 'bg-[#0E0E12] border-zinc-800 text-zinc-400'}`
          }, (c.name || 'КЛН').slice(0, 3).toUpperCase())
        ),
        h('button', { onClick: () => setShowCreateClan(!showCreateClan), className: 'w-11 h-11 rounded-2xl border border-dashed border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center' }, h(Plus, { size: 18 }))
      ),

      h('div', { className: 'w-64 bg-[#0C0C10] border-r border-zinc-800/80 flex flex-col justify-between' },
        h('div', { className: 'overflow-y-auto p-3 space-y-3' },
          h('div', { className: 'flex items-center justify-between px-1' },
            h('span', { className: 'font-bold text-sm text-white' }, 'BlockLink'),
            h('span', { className: `text-[10px] px-2 py-0.5 rounded border ${activeSrvObj.badgeStyle}` }, activeSrvObj.name)
          ),

          h('form', { onSubmit: searchPlayer, className: 'relative' },
            h('input', { type: 'text', placeholder: 'Найти игрока по нику...', value: searchQuery, onChange: e => setSearchQuery(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg pl-3 pr-8 py-1.5 text-xs focus:outline-none' }),
            h('button', { type: 'submit', className: 'absolute right-2 top-1.5 text-zinc-400 hover:text-white' }, h(Search, { size: 14 }))
          ),
          searchMsg && h('div', { className: 'text-[11px] text-zinc-400 px-1' }, searchMsg),

          Array.isArray(searchResult) && h('div', { className: 'space-y-1.5' },
            searchResult.map(u => h('div', { key: u.uid, className: 'bg-[#131318] border border-zinc-700 rounded-xl p-2.5 space-y-2' },
              h('div', { onClick: () => setViewedProfile(u), className: 'cursor-pointer hover:opacity-80' },
                h('div', { className: 'text-xs font-bold text-white underline truncate' }, u.nickname + (u.role === 'admin' ? ' [Админ]' : '')),
                h('div', { className: 'text-[10px] text-zinc-400' }, (SERVERS[u.server] || SERVERS.holyworld).name + ' • Профиль')
              ),
              h('div', { className: 'flex gap-1.5' },
                h('button', { onClick: () => addFriend(u), className: 'flex-1 bg-white text-black text-[10px] font-bold py-1 rounded-lg' }, '+ В друзья'),
                h('button', { onClick: () => addUserToChat(u), className: 'flex-1 bg-emerald-600 text-white text-[10px] font-bold py-1 rounded-lg' }, '+ В чат')
              ),
              isAdmin && u.email !== 'trexomania8@gmail.com' && h('div', { className: 'flex gap-1.5' },
                h('button', { onClick: () => setBanTargetUid(banTargetUid === u.uid ? null : u.uid), className: 'flex-1 bg-red-600 text-white text-[10px] font-bold py-1 rounded-lg' }, 'Бан'),
                isOwner && h('button', { onClick: () => toggleAdminRole(u), className: 'flex-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold py-1 rounded-lg' }, u.role === 'admin' ? 'Снять админа' : 'Админ')
              ),
              banTargetUid === u.uid && h('div', { className: 'grid grid-cols-3 gap-1 pt-1' },
                h('button', { onClick: () => banPlayer(u, 'week'), className: 'bg-zinc-900 hover:bg-red-600 text-[10px] py-1 rounded' }, 'Неделя'),
                h('button', { onClick: () => banPlayer(u, 'month'), className: 'bg-zinc-900 hover:bg-red-600 text-[10px] py-1 rounded' }, 'Месяц'),
                h('button', { onClick: () => banPlayer(u, 'forever'), className: 'bg-zinc-900 hover:bg-red-600 text-[10px] py-1 rounded' }, 'Навсегда')
              )
            ))
          ),

          showCreateClan && h('form', { onSubmit: createClan, className: 'bg-[#131318] border border-zinc-700 rounded-xl p-2.5 space-y-2' },
            h('input', { type: 'text', placeholder: 'Название чата...', value: newClanName, onChange: e => setNewClanName(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded px-2.5 py-1 text-xs' }),
            h('button', { type: 'submit', className: 'w-full bg-white text-black text-xs font-semibold py-1 rounded' }, 'Создать чат')
          ),

          isAdmin && h('div', { className: 'bg-[#120d10] border border-red-500/30 rounded-xl overflow-hidden' },
            h('button', { onClick: () => setShowBannedList(!showBannedList), className: 'w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-red-400' },
              h('span', null, '📌 Забаненные (' + bannedUsers.length + ')'),
              h('span', null, showBannedList ? '▲' : '▼')
            ),
            showBannedList && h('div', { className: 'p-2 space-y-1.5 border-t border-red-500/20 max-h-40 overflow-y-auto' },
              h('input', { type: 'text', placeholder: 'Поиск по нику...', value: bannedSearch, onChange: e => setBannedSearch(e.target.value), className: 'w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-[11px]' }),
              bannedUsers.filter(b => (b.nickname || '').toLowerCase().includes(bannedSearch.trim().toLowerCase())).map(b =>
                h('div', { key: b.uid, className: 'flex items-center justify-between bg-zinc-950 px-2 py-1 rounded text-xs' },
                  h('span', { className: 'truncate' }, b.nickname),
                  h('button', { onClick: () => unbanPlayer(b.uid), className: 'bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded' }, 'Разбан')
                )
              )
            )
          ),

          

          h('div', { className: 'space-y-1 pt-2 border-t border-zinc-800/70' },
            h('div', { className: 'text-[10px] uppercase text-zinc-500 font-bold px-1' }, 'Друзья и чаты'),
            friends.map(f => h('div', { key: f.uid, className: `flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${activeChat?.room === f.room ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900'}` },
              h('button', { onClick: () => setActiveChat({ type: 'dm', title: f.nickname, room: f.room }), className: 'flex-1 text-left truncate' }, f.nickname),
              h('button', { onClick: () => startCallToRoom(f.room, f.nickname), className: 'p-1 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white' }, h(Phone, { size: 11 }))
            )),
            myClans.map(c => h('button', { key: c.id, onClick: () => setActiveChat({ type: 'clan', title: c.name, room: c.room }), className: `w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${activeChat?.room === c.room ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900'}` },
              h('span', { className: 'truncate' }, c.name),
              h('span', { className: 'text-[9px] text-emerald-400' }, 'Чат')
            ))
          )
        ),

        h('div', { className: 'p-3 bg-[#08080B] border-t border-zinc-800/80 flex items-center justify-between' },
          h('div', { onClick: () => setViewedProfile(null), className: 'flex items-center gap-2 cursor-pointer truncate' },
            h(AnimatedAvatar, { profile, isOwner, size: 32, voiceLevel }),
            h('span', { className: 'text-xs font-bold truncate' }, profile.nickname)
          ),
          h('button', { onClick: () => signOut(auth), className: 'text-zinc-500 hover:text-white' }, h(LogOut, { size: 15 }))
        )
      ),
      h('div', { className: 'flex-1 flex flex-col bg-[#070709]' },
        h('div', { className: 'h-14 border-b border-zinc-800/80 px-6 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: () => activeChat?.type === 'clan' && setShowChatSettings(!showChatSettings),
              title: activeChat?.type === 'clan' ? 'Настройки чата и участники' : '',
              className: `font-semibold text-sm flex items-center gap-1.5 ${activeChat?.type === 'clan' ? 'hover:text-sky-300 cursor-pointer underline decoration-zinc-700 underline-offset-4' : ''}`
            }, activeChat ? activeChat.title : 'Выберите чат', activeChat?.type === 'clan' && h('span', { className: 'text-[10px] text-zinc-400' }, '⚙️')),
            isOwner && h('span', { className: 'text-[10px] bg-yellow-500/15 text-yellow-400 border border-yellow-500/40 px-2 py-0.5 rounded flex items-center gap-1' }, h(Crown, { size: 11 }), ' Владелец')
          ),
          h('div', { className: 'flex items-center gap-2' },
            activeChat && !inCall && !roomCall && h('button', { onClick: () => startCallToRoom(), className: 'flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg' }, h(Phone, { size: 13 }), ' Позвонить в чат'),
            activeChat && !inCall && roomCall && roomCall.hostUid !== authUser.uid && h('button', { onClick: () => answerCall(roomCall.hostPeerId), className: 'flex items-center gap-1.5 bg-emerald-500 animate-pulse text-black text-xs font-bold px-3 py-1.5 rounded-lg' }, h(Phone, { size: 13 }), ' Ответить (' + roomCall.hostName + ')'),
            inCall && h('button', { onClick: () => endCall(), className: 'flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg' }, h(PhoneOff, { size: 13 }), callCountdown > 0 ? ' Сбросить (' + callCountdown + 'с)' : ' Сбросить')
          )
        ),

        showChatSettings && activeChat?.type === 'clan' && chatMeta && (() => {
          const isChatCreator = chatMeta.ownerUid === authUser.uid || isOwner;
          const chatAdmins = Array.isArray(chatMeta.admins) ? chatMeta.admins : [];
          const canManageChat = isChatCreator || chatAdmins.includes(authUser.uid);
          const toggleChatAdmin = async (targetUid) => {
            const nextAdmins = chatAdmins.includes(targetUid) ? chatAdmins.filter(x => x !== targetUid) : [...chatAdmins, targetUid];
            await setDoc(doc(db, 'clans', chatMeta.id), { admins: nextAdmins }, { merge: true });
          };
          const saveChatPrefs = async (patch) => {
            await setDoc(doc(db, 'clans', chatMeta.id), patch, { merge: true });
            if (patch.name) setActiveChat({ ...activeChat, title: patch.name });
          };
          return h('div', { className: 'bg-[#0c0c12] border-b border-zinc-800 px-6 py-4 space-y-3 text-xs' },
            h('div', { className: 'flex items-center justify-between' },
              h('span', { className: 'font-bold text-zinc-200 uppercase tracking-wider text-[11px]' }, 'Настройки чата и участники (' + chatMembersList.length + ')'),
              h('button', { onClick: () => setShowChatSettings(false), className: 'text-zinc-400 hover:text-white text-xs' }, '✕ Закрыть')
            ),
            canManageChat && h('div', { className: 'flex flex-wrap items-center gap-2 bg-[#070709] p-2.5 rounded-xl border border-zinc-800' },
              h('input', { type: 'text', value: editChatTitle, onChange: e => setEditChatTitle(e.target.value), className: 'bg-[#101015] border border-zinc-700 rounded px-2.5 py-1 text-xs text-white' }),
              h('button', { onClick: () => editChatTitle.trim() && saveChatPrefs({ name: editChatTitle.trim() }), className: 'bg-white text-black font-bold px-2.5 py-1 rounded text-[11px]' }, 'Переименовать'),
              h('label', { className: 'flex items-center gap-1.5 text-[11px] text-zinc-300 ml-2 cursor-pointer' },
                h('input', { type: 'checkbox', checked: Boolean(chatMeta.onlyAdminsWrite), onChange: e => saveChatPrefs({ onlyAdminsWrite: e.target.checked }) }),
                'Пишут только админы'
              )
            ),
            h('div', { className: 'flex flex-wrap gap-2 pt-1' },
              chatMembersList.map(m => {
                const isMemberCreator = m.uid === chatMeta.ownerUid;
                const isMemberAdmin = chatAdmins.includes(m.uid);
                return h('div', { key: m.uid, className: 'flex items-center gap-2 bg-[#111118] border border-zinc-800 rounded-xl px-2.5 py-1.5' },
                  h('div', { onClick: () => inspectUserProfile(m.uid), className: 'flex items-center gap-2 cursor-pointer hover:opacity-80' },
                    h(AnimatedAvatar, { profile: m, isOwner: m.isOwner, size: 28 }),
                    h('span', { className: 'font-semibold text-zinc-200' }, m.nickname),
                    (isMemberCreator || isMemberAdmin) && h('span', { className: 'text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40' }, isMemberCreator ? 'Создатель' : 'Админ')
                  ),
                  isChatCreator && !isMemberCreator && h('button', {
                    onClick: () => toggleChatAdmin(m.uid),
                    className: 'ml-1 text-[10px] px-2 py-0.5 rounded bg-zinc-900 hover:bg-amber-500/20 text-amber-300 border border-zinc-700'
                  }, isMemberAdmin ? 'Снять админа' : '+ Админ')
                );
              })
            )
          );
        })(),

            showChatSettings && activeChat?.type === 'clan' && chatMeta && (() => {
          const isChatCreator = chatMeta.ownerUid === authUser.uid || isOwner;
          const chatAdmins = Array.isArray(chatMeta.admins) ? chatMeta.admins : [];
          const canManageChat = isChatCreator || chatAdmins.includes(authUser.uid);
          const toggleChatAdmin = async (targetUid) => {
            const nextAdmins = chatAdmins.includes(targetUid) ? chatAdmins.filter(x => x !== targetUid) : [...chatAdmins, targetUid];
            await setDoc(doc(db, 'clans', chatMeta.id), { admins: nextAdmins }, { merge: true });
          };
          const saveChatPrefs = async (patch) => {
            await setDoc(doc(db, 'clans', chatMeta.id), patch, { merge: true });
            if (patch.name) setActiveChat({ ...activeChat, title: patch.name });
          };
          return h('div', { className: 'bg-[#0c0c12] border-b border-zinc-800 px-6 py-4 space-y-3 text-xs' },
            h('div', { className: 'flex items-center justify-between' },
              h('span', { className: 'font-bold text-zinc-200 uppercase tracking-wider text-[11px]' }, 'Настройки чата и участники (' + chatMembersList.length + ')'),
              h('button', { onClick: () => setShowChatSettings(false), className: 'text-zinc-400 hover:text-white text-xs' }, '✕ Закрыть')
            ),
            canManageChat && h('div', { className: 'flex flex-wrap items-center gap-2 bg-[#070709] p-2.5 rounded-xl border border-zinc-800' },
              h('input', { type: 'text', value: editChatTitle, onChange: e => setEditChatTitle(e.target.value), className: 'bg-[#101015] border border-zinc-700 rounded px-2.5 py-1 text-xs text-white' }),
              h('button', { onClick: () => editChatTitle.trim() && saveChatPrefs({ name: editChatTitle.trim() }), className: 'bg-white text-black font-bold px-2.5 py-1 rounded text-[11px]' }, 'Переименовать'),
              h('label', { className: 'flex items-center gap-1.5 text-[11px] text-zinc-300 ml-2 cursor-pointer' },
                h('input', { type: 'checkbox', checked: Boolean(chatMeta.onlyAdminsWrite), onChange: e => saveChatPrefs({ onlyAdminsWrite: e.target.checked }) }),
                'Пишут только админы'
              )
            ),
            h('div', { className: 'flex flex-wrap gap-2 pt-1' },
              chatMembersList.map(m => {
                const isMemberCreator = m.uid === chatMeta.ownerUid;
                const isMemberAdmin = chatAdmins.includes(m.uid);
                return h('div', { key: m.uid, className: 'flex items-center gap-2 bg-[#111118] border border-zinc-800 rounded-xl px-2.5 py-1.5' },
                  h('div', { onClick: () => inspectUserProfile(m.uid), className: 'flex items-center gap-2 cursor-pointer hover:opacity-80' },
                    h(AnimatedAvatar, { profile: m, isOwner: m.isOwner, size: 28 }),
                    h('span', { className: 'font-semibold text-zinc-200' }, m.nickname),
                    (isMemberCreator || isMemberAdmin) && h('span', { className: 'text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40' }, isMemberCreator ? 'Создатель' : 'Админ')
                  ),
                  isChatCreator && !isMemberCreator && h('button', {
                    onClick: () => toggleChatAdmin(m.uid),
                    className: 'ml-1 text-[10px] px-2 py-0.5 rounded bg-zinc-900 hover:bg-amber-500/20 text-amber-300 border border-zinc-700'
                  }, isMemberAdmin ? 'Снять админа' : '+ Админ')
                );
              })
            )
          );
        })(),

        inCall &&

        inCall && h('div', { className: 'bg-[#0b0b0f] border-b border-zinc-800 px-6 py-3 flex items-center justify-between' },
          h('div', { className: 'flex items-center gap-4' },
            h(AnimatedAvatar, { profile, isOwner, size: 48, voiceLevel }),
            h('span', { className: 'text-xs text-emerald-400 font-semibold' }, 'Звонок активен')
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('button', { onClick: () => setShowInviteCallModal(!showInviteCallModal), className: 'px-2.5 py-1.5 rounded-lg bg-sky-600/20 border border-sky-500/40 text-sky-300 text-xs font-semibold' }, '+ Друга'),
            isDesktop && h('button', { onClick: () => { const next = !overlayEnabled; setOverlayEnabled(next); window.electronAPI?.toggleGameOverlay?.(next); },
              className: `px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${overlayEnabled ? 'bg-sky-500/25 border-sky-400 text-sky-300' : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'}`
            }, overlayEnabled ? '🎮 Оверлей: ВКЛ' : '🎮 Оверлей'),
            h('button', { onClick: toggleMute, className: 'p-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200' }, h(muted ? MicOff : Mic, { size: 15 })),
            h('button', { onClick: () => endCall(), className: 'px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold' }, 'Завершить')
          )
        ),

        showInviteCallModal && inCall && h('div', { className: 'bg-[#121218] border-b border-zinc-800 px-6 py-2.5 flex items-center gap-2 flex-wrap' },
          h('span', { className: 'text-xs text-zinc-400' }, 'Позвать друга:'),
          friends.map(f => h('button', { key: f.uid, onClick: () => inviteFriendToCall(f), className: 'bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg' }, '+ ' + f.nickname))
        ),

        h('div', { className: 'flex-1 overflow-y-auto p-6 space-y-3 select-text' },
          messages.length === 0
            ? h('div', { className: 'text-center text-xs text-zinc-600 mt-10' }, 'Сообщений пока нет. Напишите первым!')
            : messages.map(m => {
                const msgSrv = SERVERS[m.server] || SERVERS.holyworld;
                return h('div', { key: m.id, className: 'bg-[#101014] border border-zinc-800/70 rounded-xl p-3.5 max-w-2xl group relative' },
                  h('div', { className: 'flex items-center justify-between mb-1.5' },
                    h('div', { className: 'flex items-center gap-2' },
                      h('button', { type: 'button', onClick: () => inspectUserProfile(m.senderUid), className: 'font-bold text-sm text-zinc-100 hover:underline flex items-center gap-1' }, m.isOwner && h(Crown, { size: 13, className: 'text-yellow-400' }), m.sender),
                      h('span', { className: `text-[10px] font-semibold px-2 py-0.5 rounded border ${msgSrv.badgeStyle}` }, `${msgSrv.name} • ${m.privilege}`)
                    ),
                    isOwner && h('button', { onClick: () => deleteDoc(doc(db, 'messages', m.id)), className: 'opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400' }, h(Trash2, { size: 14 }))
                  ),
                  h('p', { className: 'text-sm text-zinc-300' }, m.text)
                );
              })
        ),

        activeChat && h('form', { onSubmit: sendMessage, className: 'p-4 border-t border-zinc-800/80 flex gap-3' },
          h('input', { type: 'text', value: inputMsg, onChange: e => setInputMsg(e.target.value), placeholder: `Написать в ${activeChat.title}...`, className: 'flex-1 bg-[#101014] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none' }),
          h('button', { type: 'submit', className: 'bg-white text-black font-semibold px-5 rounded-xl text-sm hover:bg-zinc-200' }, h(Send, { size: 15 }))
        )
      ),

      h(ProfilePanel, {
        profile, viewedProfile, setViewedProfile, isOwner, updateProfileField,
        overlayEnabled, onToggleOverlay: () => { const next = !overlayEnabled; setOverlayEnabled(next); window.electronAPI?.toggleGameOverlay?.(next); },
        onCallUser: (u) => startCallToRoom([authUser.uid, u.uid].sort().join('_'), u.nickname)
      }),
      h(GameOverlay, {
        visible: false, onClose: () => setOverlayEnabled(false),
        profile, isOwner, voiceLevel, inCall, muted, onToggleMute: toggleMute,
        onEndCall: () => endCall(), friendName: activeChat?.title, roomId: activeChat?.room,
        onToggleInventory: (val) => updateProfileField({ showInventory: val })
      })

    ),

    incomingInvite && !inCall && h('div', { className: 'fixed bottom-10 right-6 z-50 w-72 bg-[#111118] border-2 border-emerald-500 rounded-2xl p-4 shadow-2xl space-y-3 text-white' },
      h('div', { className: 'text-xs text-emerald-400 font-bold' }, '📞 Входящий звонок от ' + incomingInvite.fromName),
      h('div', { className: 'flex gap-2' },
        h('button', { onClick: () => answerCall(incomingInvite.fromPeerId, true), className: 'flex-1 bg-emerald-600 text-white text-xs font-bold py-2 rounded-xl' }, 'Ответить'),
        h('button', { onClick: () => deleteDoc(doc(db, 'user_invites', authUser.uid)), className: 'flex-1 bg-zinc-800 text-xs font-bold py-2 rounded-xl' }, 'Сбросить')
      )
    ),

    
    h('div', { className: 'h-6 bg-[#040406] border-t border-zinc-900 flex items-center justify-center text-[10px] text-zinc-600' }, 'BlockLink — независимое приложение сообщества.')
    );
}















