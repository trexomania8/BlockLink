import React, { useState, useEffect } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { CheckCircle, ArrowLeft } from 'lucide-react';
import { OWNER_EMAIL, auth, db, SERVERS } from './config.js';
import LandingPage from './LandingPage.js';
import MainApp from './MainApp.js';

const h = React.createElement;

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [nickname, setNickname] = useState('');
  const [nickError, setNickError] = useState('');
  const [selectedServer, setSelectedServer] = useState('holyworld');
  const [privilege, setPrivilege] = useState('Игрок');

  const isOwner = authUser?.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2500);
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const cached = localStorage.getItem(`bl_prof_${user.uid}`);
        if (cached) setProfile(JSON.parse(cached));
        try {
          const snap = await Promise.race([
            getDoc(doc(db, 'users', user.uid)),
            new Promise((_, rej) => setTimeout(() => rej('timeout'), 2000))
          ]);
          if (snap?.exists()) {
            const p = { ...snap.data(), online: true };
            setProfile(p);
            localStorage.setItem(`bl_prof_${user.uid}`, JSON.stringify(p));
            setDoc(doc(db, 'users', user.uid), { online: true }, { merge: true }).catch(() => {});
          }
        } catch {}
      } else setProfile(null);
      clearTimeout(timer);
      setLoading(false);
    });
    return () => { clearTimeout(timer); unsub(); };
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isRegister) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError('Ошибка: ' + (err.code || 'проверьте почту и пароль (от 6 символов).'));
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setNickError('');
    const cleanNick = nickname.trim();
    if (!cleanNick) return;

    try {
      const q = query(collection(db, 'users'), where('nicknameLower', '==', cleanNick.toLowerCase()));
      const existing = await getDocs(q);
      if (!existing.empty) {
        setNickError('Этот юзернейм уже занят другим игроком! Придумайте другой.');
        return;
      }
    } catch {}

    const newProfile = {
      uid: authUser.uid, nickname: cleanNick, nicknameLower: cleanNick.toLowerCase(),
      server: selectedServer, privilege, isOwner, online: true, friends: [],
      bio: isOwner ? 'Создатель и владелец BlockLink.' : 'Ищу тиммейтов для совместной игры.',
      bannerColor: isOwner ? 'from-yellow-900/50 via-zinc-900 to-black' : 'from-zinc-800 via-zinc-900 to-black',
      showInventory: true, liveInventory: []
    };
    localStorage.setItem(`bl_prof_${authUser.uid}`, JSON.stringify(newProfile));
    setProfile(newProfile);
    try { await setDoc(doc(db, 'users', authUser.uid), newProfile); } catch {}
  };

  if (loading) return h('div', { className: 'min-h-screen bg-[#070709] text-zinc-400 flex items-center justify-center' }, 'Загрузка BlockLink...');

  if (!authUser && !showAuth) {
    return h(LandingPage, { onOpenAuth: () => setShowAuth(true) });
  }

  if (!authUser) {
    return h('div', { className: 'min-h-screen bg-[#070709] text-zinc-100 flex flex-col justify-between p-6 font-sans select-none' },
      h('header', { className: 'flex justify-between items-center max-w-6xl mx-auto w-full py-3 border-b border-zinc-800/80' },
        h('button', { onClick: () => setShowAuth(false), className: 'flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition' }, h(ArrowLeft, { size: 15 }), ' На главную'),
        h('div', { className: 'font-bold text-lg tracking-wider' }, 'BLOCK', h('span', { className: 'text-zinc-500' }, 'LINK'))
      ),
      h('div', { className: 'max-w-md w-full mx-auto bg-[#101014] border border-zinc-800 p-8 rounded-2xl shadow-2xl' },
        h('h1', { className: 'text-2xl font-bold mb-1' }, isRegister ? 'Создание аккаунта' : 'Авторизация в BlockLink'),
        h('p', { className: 'text-zinc-400 text-sm mb-6' }, 'Войдите в систему, чтобы открыть чаты и голосовую связь.'),
        authError && h('div', { className: 'bg-red-500/10 border border-red-500/40 text-red-400 text-xs p-3 rounded-lg mb-4' }, authError),
        h('form', { onSubmit: handleAuth, className: 'space-y-4' },
          h('div', null,
            h('label', { className: 'block text-xs uppercase text-zinc-500 mb-1' }, 'Электронная почта'),
            h('input', { type: 'email', required: true, placeholder: 'trexomania8@gmail.com', value: email, onChange: e => setEmail(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-500' })
          ),
          h('div', null,
            h('label', { className: 'block text-xs uppercase text-zinc-500 mb-1' }, 'Пароль'),
            h('input', { type: 'password', required: true, placeholder: '••••••••', value: password, onChange: e => setPassword(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-500' })
          ),
          h('button', { type: 'submit', className: 'w-full bg-white text-black font-semibold py-2.5 rounded-lg hover:bg-zinc-200 transition' }, isRegister ? 'Зарегистрироваться' : 'Войти в аккаунт')
        ),
        h('button', { onClick: () => setIsRegister(!isRegister), className: 'w-full text-center text-xs text-zinc-400 hover:text-white mt-5' }, isRegister ? 'Уже зарегистрированы? Войти' : 'Нет аккаунта? Создать сейчас')
      ),
      h('footer', { className: 'text-center text-[11px] text-zinc-600' }, 'BlockLink — независимое приложение сообщества. Не связано с Mojang, HolyWorld, FunTime или DexLand.')
    );
  }

  if (!profile) {
    return h('div', { className: 'min-h-screen bg-[#070709] text-zinc-100 flex flex-col justify-between p-6' },
      h('div'),
      h('form', { onSubmit: saveProfile, className: 'max-w-lg w-full mx-auto bg-[#101014] border border-zinc-800 p-8 rounded-2xl shadow-2xl' },
        h('h2', { className: 'text-xl font-bold mb-1' }, 'Привязка игрового профиля'),
        h('p', { className: 'text-zinc-400 text-sm mb-6' }, 'Выберите основной сервер и придумайте уникальный юзернейм.'),
        nickError && h('div', { className: 'bg-red-500/10 border border-red-500/40 text-red-400 text-xs p-3 rounded-lg mb-4' }, nickError),
        h('div', { className: 'grid grid-cols-3 gap-3 mb-6' },
          Object.entries(SERVERS).map(([key, srv]) =>
            h('button', { key, type: 'button', onClick: () => { setSelectedServer(key); setPrivilege(srv.privileges[0]); }, className: `p-3 rounded-xl border text-center transition font-semibold text-sm ${selectedServer === key ? srv.badgeStyle : 'border-zinc-800 bg-[#070709] text-zinc-500 hover:text-zinc-300'}` }, srv.name)
          )
        ),
        h('div', { className: 'space-y-4 mb-6' },
          h('div', null,
            h('label', { className: 'block text-xs uppercase text-zinc-500 mb-1' }, 'Уникальный юзернейм'),
            h('input', { type: 'text', required: true, placeholder: 'Например: Trexomania', value: nickname, onChange: e => setNickname(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-500' })
          ),
          h('div', null,
            h('label', { className: 'block text-xs uppercase text-zinc-500 mb-1' }, 'Привилегия на сервере'),
            h('select', { value: privilege, onChange: e => setPrivilege(e.target.value), className: 'w-full bg-[#070709] border border-zinc-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none' },
              SERVERS[selectedServer].privileges.map(p => h('option', { key: p, value: p }, p))
            )
          )
        ),
        h('button', { type: 'submit', className: 'w-full bg-white text-black font-semibold py-2.5 rounded-lg hover:bg-zinc-200 transition flex items-center justify-center gap-2' }, h(CheckCircle, { size: 18 }), ' Подтвердить и продолжить')
      ),
      h('footer', { className: 'text-center text-[11px] text-zinc-600' }, 'BlockLink — независимое приложение сообщества. Не связано с Mojang, HolyWorld, FunTime или DexLand.')
    );
  }

  return h(MainApp, { authUser, profile, setProfile, isOwner });
}
  return (
    <div style={s.layout}>
      <div style={s.sidebar}>
        {SERVERS.map((srv) => (
          <button key={srv.id} onClick={() => { setActiveServer(srv.id); setTab('chat'); }} style={{ ...s.srvIcon, borderColor: activeServer === srv.id ? srv.color : '#27272A', color: activeServer === srv.id ? srv.color : '#A1A1AA' }}>
            {srv.short}
          </button>
        ))}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button onClick={() => setTab('profile')} style={s.navIcon}><User size={20} color={tab === 'profile' ? '#FFF' : '#A1A1AA'} /></button>
          <button onClick={() => supabase.auth.signOut()} style={s.navIcon}><LogOut size={20} color="#EF4444" /></button>
        </div>
      </div>

      <div style={s.main}>
        {tab === 'chat' && (
          <>
            <div style={s.header}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MessageSquare size={18} />
                <span>Текстовый канал: <b>{activeServer}</b></span>
              </div>
              {call.callState === 'idle' && (
                <button onClick={call.startCall} style={s.callBtn}>
                  <Phone size={15} /> Позвонить в этот чат
                </button>
              )}
            </div>

            <CallWindow
              callState={call.callState}
              participants={call.participants}
              isMuted={call.isMuted}
              onToggleMute={call.toggleMute}
              onEndCall={call.endCall}
            />

            <div style={s.chatArea}>
              {messages.map((m) => {
                if (m.sender_rank === 'CALL_INVITE') {
                  const [invitePeerId, hostNick] = m.content.split('|');
                  return (
                    <div key={m.id} style={s.inviteCard}>
                      <span><b>📞 {hostNick}</b> вызывает участников чата в звонок</span>
                      {invitePeerId !== call.peerId && call.callState === 'idle' && (
                        <button onClick={() => call.joinCall(invitePeerId, hostNick)} style={s.answerBtn}>Ответить</button>
                      )}
                    </div>
                  );
                }
                return (
                  <div key={m.id} style={s.msg}>
                    <span style={s.rank}>[{m.sender_rank}]</span> <b>{m.sender_nick}:</b> <span style={{ color: '#D4D4D8' }}>{m.content}</span>
                  </div>
                );
              })}
            </div>

            <form onSubmit={sendMessage} style={s.inputBar}>
              <input style={s.input} placeholder={`Написать в ${activeServer}...`} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />
              <button type="submit" style={s.sendBtn}>Отправить</button>
            </form>
          </>
        )}

        {tab === 'profile' && (
          <div style={s.profileCard}>
            <div style={{ ...s.banner, backgroundColor: profile.banner_color }} />
            <div style={s.profileBody}>
              <div style={s.avatar}>{profile.mc_nickname.slice(0, 2).toUpperCase()}</div>
              <h2 style={{ margin: '8px 0 4px' }}>{profile.mc_nickname}</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span style={s.badge}><Shield size={14} /> {profile.server_rank}</span>
                <span style={s.badge}>Сервер: {profile.server_name}</span>
              </div>
              <div style={s.section}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <b>Инвентарь</b>
                  <button onClick={toggleInventory} style={s.toggleBtn}>
                    {profile.show_inventory ? <><Eye size={14} /> Виден</> : <><EyeOff size={14} /> Скрыт</>}
                  </button>
                </div>
                {profile.show_inventory ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(profile.inventory_items || []).map((item, i) => <span key={i} style={s.chip}>{item}</span>)}
                  </div>
                ) : <p style={{ color: '#71717A', fontSize: '13px' }}>Скрыто игроком</p>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  authContainer: { minHeight: '100vh', backgroundColor: '#09090B', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' },
  authCard: { width: '100%', maxWidth: '380px', backgroundColor: '#121215', border: '1px solid #27272A', borderRadius: '12px', padding: '26px' },
  logoTitle: { margin: 0, fontSize: '22px', letterSpacing: '2px', textAlign: 'center' },
  subtitle: { color: '#71717A', fontSize: '13px', textAlign: 'center', marginBottom: '18px' },
  form: { display: 'flex', flexDirection: 'column', gap: '10px' },
  input: { backgroundColor: '#09090B', border: '1px solid #27272A', borderRadius: '8px', padding: '10px 12px', color: '#FFF', fontSize: '14px', flex: 1 },
  label: { fontSize: '12px', color: '#A1A1AA' },
  serverRow: { display: 'flex', gap: '8px' },
  pill: { flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #27272A', backgroundColor: '#09090B', color: '#FFF', cursor: 'pointer', fontSize: '13px' },
  primaryBtn: { backgroundColor: '#FFF', color: '#09090B', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 'bold', cursor: 'pointer', marginTop: '4px' },
  linkBtn: { background: 'none', border: 'none', color: '#A1A1AA', fontSize: '12px', marginTop: '12px', cursor: 'pointer', width: '100%' },
  downloadBox: { marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #27272A', textAlign: 'center' },
  downloadBtn: { display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#E4E4E7', textDecoration: 'none', fontSize: '13px', backgroundColor: '#18181B', padding: '8px 14px', borderRadius: '8px', border: '1px solid #27272A' },
  layout: { display: 'flex', height: '100vh', backgroundColor: '#09090B', color: '#FFF', fontFamily: 'sans-serif' },
  sidebar: { width: '66px', backgroundColor: '#121215', borderRight: '1px solid #27272A', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 0', gap: '12px' },
  srvIcon: { width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#09090B', border: '2px solid #27272A', fontWeight: 'bold', cursor: 'pointer' },
  navIcon: { width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { padding: '14px 20px', borderBottom: '1px solid #27272A', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#121215' },
  callBtn: { display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#22C55E', color: '#FFF', border: 'none', borderRadius: '8px', padding: '7px 14px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' },
  inviteCard: { backgroundColor: '#16161B', border: '1px solid #22C55E', padding: '12px 16px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' },
  answerBtn: { backgroundColor: '#22C55E', color: '#FFF', border: 'none', borderRadius: '6px', padding: '7px 14px', fontWeight: 'bold', cursor: 'pointer' },
  chatArea: { flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' },
  msg: { backgroundColor: '#121215', padding: '10px 14px', borderRadius: '8px', border: '1px solid #1F1F23', fontSize: '14px' },
  rank: { color: '#F59E0B', fontWeight: 'bold', fontSize: '12px' },
  inputBar: { padding: '14px 20px', borderTop: '1px solid #27272A', display: 'flex', gap: '10px', backgroundColor: '#121215' },
  sendBtn: { backgroundColor: '#FFF', color: '#000', border: 'none', borderRadius: '8px', padding: '0 18px', fontWeight: 'bold', cursor: 'pointer' },
  profileCard: { margin: '24px', backgroundColor: '#121215', borderRadius: '12px', border: '1px solid #27272A', overflow: 'hidden', maxWidth: '480px' },
  banner: { height: '80px', borderBottom: '1px solid #27272A' },
  profileBody: { padding: '20px' },
  avatar: { width: '60px', height: '60px', borderRadius: '12px', backgroundColor: '#27272A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '20px', marginTop: '-48px', border: '3px solid #121215' },
  badge: { display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#18181B', border: '1px solid #27272A', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' },
  section: { marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #27272A' },
  toggleBtn: { display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#18181B', border: '1px solid #27272A', color: '#FFF', padding: '5px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  chip: { backgroundColor: '#09090B', border: '1px solid #27272A', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', color: '#D4D4D8' },
};
