import GameOverlay from './GameOverlay.js';
import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, OWNER_EMAIL, SERVERS, DEFAULT_INVENTORY } from './config.js';
import LandingPage from './LandingPage.js';
import MainApp from './MainApp.js';

function MandatoryUpdateGate() {
  const [upd, setUpd] = useState(null);
  const [progress, setProgress] = useState(-1);

  useEffect(() => {
    const isElectron = Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron') || window.location.protocol === 'file:';
    if (!isElectron) return;

    const getCurrentAsset = () => {
      const s = Array.from(document.querySelectorAll('script[src]')).map(el => el.getAttribute('src') || '').find(src => src.includes('index-'));
      const m = s && s.match(/index-[A-Za-z0-9_-]+\.js/);
      return m ? m[0] : '';
    };

    const runCheck = async () => {
      try {

        if (window.electronAPI?.checkUpdate) {
          const res = await window.electronAPI.checkUpdate();
          if (res && res.updateAvailable && res.mode === 'exe') { setUpd(res); return; }
        }
        const liveUrl = 'https://trexomania8.' + 'github.io/BlockLink/?t=' + Date.now();
        const html = await fetch(liveUrl, { cache: 'no-store' }).then(r => r.text());
        const m = html.match(/index-[A-Za-z0-9_-]+\.js/);
        const remoteAsset = m ? m[0] : '';
        const localAsset = getCurrentAsset();
        if (remoteAsset && localAsset && remoteAsset !== localAsset) {
          setUpd({ updateAvailable: true, mode: 'hot', sha: remoteAsset });
        }
      } catch {}
    };

    runCheck();
    const timer = setInterval(runCheck, 15000);
    const unsubProg = window.electronAPI?.onUpdateProgress?.(pct => setProgress(pct));
    return () => { clearInterval(timer); if (typeof unsubProg === 'function') unsubProg(); };
  }, []);

  if (!upd) return null;

  const startUpdate = async () => {
    setProgress(25);
    if (upd.mode === 'hot') {
      setTimeout(() => setProgress(80), 400);
      setTimeout(async () => {
        setProgress(100);
        if (window.electronAPI?.applyHotUpdate) await window.electronAPI.applyHotUpdate(upd.sha);
        window.location.href = 'https://trexomania8.' + 'github.io/BlockLink/?v=' + Date.now();
      }, 1000);
    } else if (upd.url && window.electronAPI?.installUpdate) {
      window.electronAPI.installUpdate(upd.url, upd.exeId);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-sm bg-[#0E0E13] border border-purple-500/50 rounded-2xl p-6 text-center shadow-2xl">
        <div className="text-2xl mb-2">🚀</div>
        <h2 className="text-base font-bold text-white mb-1.5">Обновите приложение BlockLink</h2>
        <p className="text-xs text-zinc-400 mb-5">Вышел новый патч. Продолжить работу можно только после обновления.</p>
        {progress >= 0 ? (
          <div className="space-y-2">
            <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
              <div style={{ width: `${progress}%` }} className="h-full bg-gradient-to-r from-sky-400 to-purple-500 transition-all duration-300" />
            </div>
            <div className="text-[11px] text-purple-300 font-semibold">{progress < 100 ? `Подождите, идёт загрузка: ${progress}%` : 'Готово! Перезагружаем...'}</div>
          </div>
        ) : (
          <button type="button" onClick={startUpdate} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-purple-600 text-white font-bold text-xs">Обновить приложение</button>
        )}
      </div>
    </div>
  );
}
function ExternalOverlayApp() {
  const [st, setSt] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blocklink_overlay_profile') || 'null');
      if (saved?.profile) return { voiceLevel: 0, inCall: false, muted: false, friendName: 'Игрок', profile: saved.profile, isOwner: Boolean(saved.isOwner) };
    } catch {}
    return { voiceLevel: 0, inCall: false, muted: false, friendName: 'Игрок', profile: { nickname: 'Игрок', avatarFrame: 'none' }, isOwner: false };
  });

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'blocklink_overlay_profile' && e.newValue) {
        try { const parsed = JSON.parse(e.newValue); if (parsed?.profile) setSt(prev => ({ ...prev, profile: parsed.profile, isOwner: Boolean(parsed.isOwner) })); } catch {}
      }
    };
    window.addEventListener('storage', onStorage);
    const unsub = window.electronAPI?.onOverlayState?.((d) => setSt(prev => ({ ...prev, ...d })));
    return () => { window.removeEventListener('storage', onStorage); if (typeof unsub === 'function') unsub(); };
  }, []);

  return <GameOverlay visible={true} onClose={() => window.close()} profile={st.profile} isOwner={st.isOwner} voiceLevel={st.voiceLevel} inCall={st.inCall} muted={st.muted} friendName={st.friendName} />;
}
class SafeBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (this.state.err) return <div className="min-h-screen bg-[#070709] text-zinc-400 flex items-center justify-center text-xs">{String(this.state.err?.message || this.state.err)}</div>;
    return this.props.children;
  }
}

export default function App() {
  if (typeof window !== 'undefined' && window.location.hash === '#overlay-hud') {
    document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
    return <ExternalOverlayApp />;
  }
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
      <><MandatoryUpdateGate /><SafeBoundary><MainApp
        authUser={authUser}
        profile={profile}
        setProfile={setProfile}
        isOwner={authUser.email === OWNER_EMAIL}
      /></SafeBoundary></>
    );
  }

  return (
    <>
      <MandatoryUpdateGate />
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
