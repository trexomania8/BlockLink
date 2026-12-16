import React, { useState, useEffect, useRef } from 'react';
import Peer from 'peerjs';
import { PhoneOff, Mic, MicOff } from 'lucide-react';

export function useChatCall({ supabase, profile, activeServer }) {
  const [callState, setCallState] = useState('idle');
  const [peerId, setPeerId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);

  const peerRef = useRef(null);
  const streamRef = useRef(null);
  const callRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!profile) return;
    const id = `${profile.server_name}_${profile.mc_nickname}_${Math.floor(Math.random() * 999)}`.replace(/[^a-zA-Z0-9_-]/g, '');
    const peer = new Peer(id);

    peer.on('open', (openId) => setPeerId(openId));

    peer.on('call', async (incoming) => {
      try {
        const stream = streamRef.current || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        streamRef.current = stream;
        incoming.answer(stream);
        callRef.current = incoming;

        if (timerRef.current) clearTimeout(timerRef.current);

        const callerNick = incoming.metadata?.nick || 'Игрок';
        setCallState('connected');
        setParticipants([profile.mc_nickname, callerNick]);

        incoming.on('stream', (remoteStream) => {
          const audio = new Audio();
          audio.srcObject = remoteStream;
          audio.play();
        });

        incoming.on('close', () => endCall(false));
      } catch (e) {
        console.error(e);
      }
    });

    peerRef.current = peer;
    return () => peer.destroy();
  }, [profile]);

  async function startCall() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      setCallState('calling');
      setParticipants([profile.mc_nickname]);

      await supabase.from('messages').insert({
        channel: activeServer,
        sender_nick: profile.mc_nickname,
        sender_rank: 'CALL_INVITE',
        content: `${peerId}|${profile.mc_nickname}`,
      });

      timerRef.current = setTimeout(() => {
        endCall(true);
      }, 30000);
    } catch (e) {
      alert('Нет доступа к микрофону: ' + e.message);
    }
  }

  async function joinCall(targetId, hostNick) {
    if (!peerRef.current || targetId === peerId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;

      const call = peerRef.current.call(targetId, stream, { metadata: { nick: profile.mc_nickname } });
      callRef.current = call;

      setCallState('connected');
      setParticipants([hostNick, profile.mc_nickname]);

      call.on('stream', (remoteStream) => {
        const audio = new Audio();
        audio.srcObject = remoteStream;
        audio.play();
      });

      call.on('close', () => endCall(false));
    } catch (e) {
      alert('Ошибка подключения: ' + e.message);
    }
  }

  async function endCall(isTimeout = false) {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (callRef.current) callRef.current.close();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCallState('idle');
    setParticipants([]);
    setIsMuted(false);

    if (isTimeout && profile) {
      await supabase.from('messages').insert({
        channel: activeServer,
        sender_nick: profile.mc_nickname,
        sender_rank: 'Система',
        content: `📵 Звонок от ${profile.mc_nickname} сброшен (никто не ответил за 30 сек.)`,
      });
    }
  }

  function toggleMute() {
    if (!streamRef.current) return;
    streamRef.current.getAudioTracks().forEach((t) => { t.enabled = isMuted; });
    setIsMuted(!isMuted);
  }

  return { callState, peerId, participants, isMuted, startCall, joinCall, endCall, toggleMute };
}

export function CallWindow({ callState, participants, isMuted, onToggleMute, onEndCall }) {
  if (callState === 'idle') return null;

  return (
    <div style={boxStyles.window}>
      <div style={boxStyles.status}>
        {callState === 'calling'
          ? '⏳ Вызов участников чата... (сброс через 30 сек, если нет ответа)'
          : '🟢 Голосовой звонок активен'}
      </div>

      <div style={boxStyles.avatars}>
        {participants.map((nick, i) => (
          <div key={i} style={boxStyles.card}>
            <div style={{
              ...boxStyles.avatar,
              borderColor: callState === 'connected' ? '#22C55E' : '#F59E0B',
              boxShadow: callState === 'connected' ? '0 0 15px rgba(34,197,94,0.6)' : 'none',
            }}>
              {nick.slice(0, 2).toUpperCase()}
            </div>
            <span style={boxStyles.nick}>{nick}</span>
          </div>
        ))}
      </div>

      <div style={boxStyles.controls}>
        <button onClick={onToggleMute} style={boxStyles.muteBtn}>
          {isMuted ? <><MicOff size={15} /> Вкл. микро</> : <><Mic size={15} /> Выкл. микро</>}
        </button>
        <button onClick={() => onEndCall(false)} style={boxStyles.hangupBtn}>
          <PhoneOff size={15} /> Сбросить
        </button>
      </div>
    </div>
  );
}

const boxStyles = {
  window: { backgroundColor: '#0D0D10', borderBottom: '1px solid #27272A', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' },
  status: { fontSize: '13px', color: '#A1A1AA' },
  avatars: { display: 'flex', gap: '18px', justifyContent: 'center' },
  card: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' },
  avatar: { width: '60px', height: '60px', borderRadius: '14px', backgroundColor: '#18181B', border: '3px solid #22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 'bold', color: '#FFF' },
  nick: { fontSize: '12px', color: '#E4E4E7', fontWeight: 'bold' },
  controls: { display: 'flex', gap: '10px' },
  muteBtn: { display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#18181B', border: '1px solid #27272A', color: '#FFF', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', cursor: 'pointer' },
  hangupBtn: { display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#EF4444', border: 'none', color: '#FFF', borderRadius: '8px', padding: '7px 16px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' },
};
