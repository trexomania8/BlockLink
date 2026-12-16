import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, OWNER_EMAIL, SERVERS, DEFAULT_INVENTORY } from './config.js';
import LandingPage from './LandingPage.js';
import MainApp from './MainApp.js';

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [server, setServer] = useState('holyworld');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          setProfile({ uid: user.uid, ...snap.data() });
        } else {
          const fallback = {
            uid: user.uid,
            nickname: user.email.split('@')[0],
            server: 'holyworld',
            privilege: user.email === OWNER_EMAIL ? 'Создатель' : 'Игрок',
            showInventory: true,
            inventory: DEFAULT_INVENTORY,
            friends: [],
            clans: [],
            online: true
          };
          await setDoc(doc(db, 'users', user.uid), fallback);
          setProfile(fallback);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');
    try {
      if (isRegister) {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        const newProfile = {
          uid: res.user.uid,
          nickname: nickname.trim() || email.split('@')[0],
          server,
          privilege: email === OWNER_EMAIL ? 'Создатель' : 'Игрок',
          showInventory: true,
          inventory: DEFAULT_INVENTORY,
          friends: [],
          clans: [],
          online: true
        };
        await setDoc(doc(db, 'users', res.user.uid), newProfile);
        setProfile(newProfile);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      setShowAuthModal(false);
    } catch (err) {
      setAuthError(err.message);
    }
  }
  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] text-zinc-400 flex items-center justify-center text-sm">
        Загрузка BlockLink...
      </div>
    );
  }

  if (authUser && profile) {
    return (
      <MainApp
        authUser={authUser}
        profile={profile}
        setProfile={setProfile}
        isOwner={authUser.email === OWNER_EMAIL}
      />
    );
  }

  return (
    <>
      <LandingPage onOpenAuth={() => setShowAuthModal(true)} />

      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0f0f13] border border-zinc-800 rounded-2xl p-6 text-white shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold tracking-wide">
                {isRegister ? 'Привязка аккаунта' : 'Вход в BlockLink'}
              </h2>
              <button onClick={() => setShowAuthModal(false)} className="text-zinc-500 hover:text-white text-sm">
                Закрыть
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                type="email"
                required
                placeholder="Почта"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-zinc-600"
              />
              <input
                type="password"
                required
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-zinc-600"
              />

              {isRegister && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Игровой ник на сервере"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-zinc-600"
                  />
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {Object.entries(SERVERS).map(([key, srv]) => (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setServer(key)}
                        className={`py-2 px-2 rounded-xl border text-xs font-medium transition ${
                          server === key ? srv.activeSidebar : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        }`}
                      >
                        {srv.name}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {authError && <p className="text-red-400 text-xs">{authError}</p>}

              <button type="submit" className="mt-2 bg-white text-black font-semibold py-2.5 rounded-xl text-sm hover:bg-zinc-200 transition">
                {isRegister ? 'Создать и привязать' : 'Войти'}
              </button>
            </form>

            <button
              onClick={() => { setIsRegister(!isRegister); setAuthError(''); }}
              className="w-full text-center text-xs text-zinc-400 hover:text-white mt-4"
            >
              {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться и выбрать сервер'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
