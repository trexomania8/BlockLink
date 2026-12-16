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
