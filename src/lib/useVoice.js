// مکالمهٔ صوتی تیمی با WebRTC: سیگنالینگ از طریق همان WebSocket بازی انجام می‌شود
// و صدای هر عضو مستقیم (peer-to-peer) برای بقیهٔ هم‌تیمی‌ها فرستاده می‌شود.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];
const SPEAK_THRESHOLD = 0.04;
const SILENCE_MS = 420;
const METER_MS = 110;
const EMPTY_SPEAKING = [];

export function useVoice({ team, clientId, send, busRef, showToast }) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [roster, setRoster] = useState([]);
  const [peerStates, setPeerStates] = useState({});
  const [speaking, setSpeaking] = useState(EMPTY_SPEAKING);

  const sendRef = useRef(send);
  sendRef.current = send;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const clientIdRef = useRef(clientId);
  clientIdRef.current = clientId;
  const teamRef = useRef(team);
  teamRef.current = team;

  const joinedRef = useRef(false);
  const mutedRef = useRef(false);
  const busyRef = useRef(false);
  const rosterRef = useRef([]);
  const localStreamRef = useRef(null);
  const pcsRef = useRef(new Map());
  const audioCtxRef = useRef(null);
  const analysersRef = useRef(new Map());
  const speakingRef = useRef(new Map());
  const speakingListRef = useRef(EMPTY_SPEAKING);
  const meterTimerRef = useRef(null);
  const disposedRef = useRef(false);

  const sendSilent = useCallback((msg) => {
    const fn = sendRef.current;
    if (fn) fn(msg, { silent: true });
  }, []);

  const sendSignal = useCallback(
    (to, data) => {
      sendSilent({ type: 'voice:signal', to, data });
    },
    [sendSilent]
  );

  const detachAnalyser = useCallback((id) => {
    const entry = analysersRef.current.get(id);
    if (!entry) return;
    analysersRef.current.delete(id);
    try {
      entry.source.disconnect();
    } catch {
      // ignore
    }
    try {
      entry.analyser.disconnect();
    } catch {
      // ignore
    }
  }, []);

  const attachAnalyser = useCallback(
    (id, stream) => {
      const ctx = audioCtxRef.current;
      if (!ctx || !stream) return;
      detachAnalyser(id);
      try {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.45;
        source.connect(analyser);
        analysersRef.current.set(id, {
          source,
          analyser,
          data: new Uint8Array(analyser.fftSize),
        });
      } catch {
        // تشخیص صحبت اختیاری است؛ اگر آنالایزر ساخته نشود مکالمه ادامه دارد
      }
    },
    [detachAnalyser]
  );

  const meterTick = useCallback(() => {
    const now = Date.now();
    for (const [id, entry] of [...analysersRef.current.entries()]) {
      let peak = 0;
      try {
        entry.analyser.getByteTimeDomainData(entry.data);
        for (let i = 0; i < entry.data.length; i += 1) {
          const v = Math.abs(entry.data[i] - 128) / 128;
          if (v > peak) peak = v;
        }
      } catch {
        peak = 0;
      }
      if (id === clientIdRef.current && mutedRef.current) peak = 0;
      if (peak > SPEAK_THRESHOLD) speakingRef.current.set(id, { last: now });
      else if (speakingRef.current.has(id) && now - speakingRef.current.get(id).last > SILENCE_MS) {
        speakingRef.current.delete(id);
      }
    }
    const ids = [...speakingRef.current.keys()].sort();
    const prev = speakingListRef.current;
    if (ids.length !== prev.length || ids.some((id, i) => id !== prev[i])) {
      speakingListRef.current = ids;
      if (!disposedRef.current) setSpeaking(ids);
    }
  }, []);

  const startMeter = useCallback(() => {
    clearInterval(meterTimerRef.current);
    meterTimerRef.current = setInterval(meterTick, METER_MS);
  }, [meterTick]);

  const stopMeter = useCallback(() => {
    clearInterval(meterTimerRef.current);
    meterTimerRef.current = null;
    speakingRef.current.clear();
    speakingListRef.current = EMPTY_SPEAKING;
  }, []);

  const updatePeerUi = useCallback((peerId, entry) => {
    if (disposedRef.current) return;
    const pc = entry.pc;
    const state = pc.connectionState || 'new';
    const ice = pc.iceConnectionState || 'new';
    const stream = entry.audioEl?.srcObject || null;
    const tracks = stream ? stream.getAudioTracks() : [];
    const hasAudio = tracks.length > 0;
    const live = tracks.some((t) => t.readyState === 'live');
    setPeerStates((prev) => {
      const old = prev[peerId];
      if (old && old.state === state && old.ice === ice && old.hasAudio === hasAudio && old.live === live) {
        return prev;
      }
      return { ...prev, [peerId]: { state, ice, hasAudio, live } };
    });
  }, []);

  const closePeer = useCallback(
    (peerId, { silent = false } = {}) => {
      const entry = pcsRef.current.get(peerId);
      if (!entry) return;
      pcsRef.current.delete(peerId);
      const pc = entry.pc;
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.oniceconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        // ignore
      }
      if (entry.audioEl) {
        try {
          entry.audioEl.pause();
          entry.audioEl.srcObject = null;
          entry.audioEl.remove();
        } catch {
          // ignore
        }
      }
      detachAnalyser(peerId);
      if (!silent && !disposedRef.current) {
        setPeerStates((prev) => {
          if (!(peerId in prev)) return prev;
          const next = { ...prev };
          delete next[peerId];
          return next;
        });
      }
    },
    [detachAnalyser]
  );

  const ensurePeer = useCallback(
    (peerId) => {
      const existing = pcsRef.current.get(peerId);
      if (existing) {
        const st = existing.pc.connectionState;
        if (st !== 'failed' && st !== 'closed') return existing;
        closePeer(peerId, { silent: true });
      }
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry = { pc, audioEl: null, pending: [], remoteSet: false, makingOffer: false };
      const stream = localStreamRef.current;
      if (stream) {
        for (const track of stream.getTracks()) pc.addTrack(track, stream);
      }
      pc.onicecandidate = (ev) => {
        if (ev.candidate) sendSignal(peerId, { type: 'candidate', candidate: ev.candidate.toJSON() });
      };
      pc.ontrack = (ev) => {
        const remote = ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]);
        if (!entry.audioEl) {
          const el = document.createElement('audio');
          el.autoplay = true;
          el.playsInline = true;
          el.setAttribute('playsinline', 'true');
          el.dataset.voicePeer = peerId;
          el.style.display = 'none';
          document.body.appendChild(el);
          entry.audioEl = el;
        }
        if (entry.audioEl.srcObject !== remote) entry.audioEl.srcObject = remote;
        const played = entry.audioEl.play();
        if (played && typeof played.catch === 'function') played.catch(() => {});
        attachAnalyser(peerId, remote);
        updatePeerUi(peerId, entry);
      };
      pc.onconnectionstatechange = () => updatePeerUi(peerId, entry);
      pc.oniceconnectionstatechange = () => updatePeerUi(peerId, entry);
      pcsRef.current.set(peerId, entry);
      updatePeerUi(peerId, entry);
      return entry;
    },
    [attachAnalyser, closePeer, sendSignal, updatePeerUi]
  );

  const flushPending = useCallback(async (entry) => {
    const pending = entry.pending.splice(0);
    for (const candidate of pending) {
      try {
        await entry.pc.addIceCandidate(candidate);
      } catch {
        // ignore
      }
    }
  }, []);

  const stopLocal = useCallback(
    ({ notify = false } = {}) => {
      joinedRef.current = false;
      mutedRef.current = false;
      busyRef.current = false;
      stopMeter();
      for (const peerId of [...pcsRef.current.keys()]) closePeer(peerId, { silent: true });
      detachAnalyser(clientIdRef.current);
      analysersRef.current.clear();
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
        localStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch {
          // ignore
        }
        audioCtxRef.current = null;
      }
      if (!disposedRef.current) {
        setJoined(false);
        setMuted(false);
        setPeerStates({});
        setSpeaking(EMPTY_SPEAKING);
      }
      if (notify) sendSilent({ type: 'voice:leave' });
    },
    [closePeer, detachAnalyser, sendSilent, stopMeter]
  );

  const join = useCallback(async () => {
    if (joinedRef.current || busyRef.current) return;
    const me = clientIdRef.current;
    if (!me) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        const err = new Error('insecure context');
        err.name = 'InsecureContext';
        throw err;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (disposedRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      localStreamRef.current = stream;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          const ctx = new AudioCtor();
          audioCtxRef.current = ctx;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          attachAnalyser(me, stream);
        } catch {
          audioCtxRef.current = null;
        }
      }
      joinedRef.current = true;
      mutedRef.current = false;
      setJoined(true);
      setMuted(false);
      startMeter();
      sendSilent({ type: 'voice:join' });
    } catch (err) {
      if (!disposedRef.current) {
        let text = 'اتصال به میکروفن ممکن نشد.';
        if (err && err.name === 'NotAllowedError') {
          text = 'اجازهٔ دسترسی به میکروفن داده نشد؛ از تنظیمات مرورگر اجازه بده.';
        } else if (err && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
          text = 'میکروفنی روی این دستگاه پیدا نشد.';
        } else if (err && err.name === 'NotReadableError') {
          text = 'میکروفن در دسترس نیست؛ شاید برنامهٔ دیگری از آن استفاده می‌کند.';
        } else if (err && err.name === 'InsecureContext') {
          text = 'مکالمهٔ صوتی فقط روی اتصال امن (HTTPS یا localhost) کار می‌کند.';
        }
        showToastRef.current?.(text, 'error');
      }
    } finally {
      busyRef.current = false;
      if (!disposedRef.current) setBusy(false);
    }
  }, [attachAnalyser, sendSilent, startMeter]);

  const leave = useCallback(() => {
    if (disposedRef.current) return;
    stopLocal({ notify: true });
  }, [stopLocal]);

  const toggleMute = useCallback(() => {
    if (!joinedRef.current || !localStreamRef.current) return;
    const next = !mutedRef.current;
    mutedRef.current = next;
    for (const track of localStreamRef.current.getAudioTracks()) track.enabled = !next;
    setMuted(next);
  }, []);

  const initiateOffer = useCallback(
    async (peerId) => {
      const entry = ensurePeer(peerId);
      if (entry.makingOffer || entry.pc.signalingState !== 'stable') return;
      entry.makingOffer = true;
      try {
        const offer = await entry.pc.createOffer();
        await entry.pc.setLocalDescription(offer);
        sendSignal(peerId, { type: 'offer', sdp: entry.pc.localDescription });
      } catch {
        // ignore
      } finally {
        entry.makingOffer = false;
      }
    },
    [ensurePeer, sendSignal]
  );

  const handleRoster = useCallback(
    (members) => {
      if (!Array.isArray(members)) return;
      const clean = members.filter((id) => typeof id === 'string');
      rosterRef.current = clean;
      if (!disposedRef.current) setRoster(clean);
      for (const peerId of [...pcsRef.current.keys()]) {
        if (!clean.includes(peerId)) closePeer(peerId);
      }
      if (!joinedRef.current || !localStreamRef.current) return;
      const me = clientIdRef.current;
      if (!me || !clean.includes(me)) {
        stopLocal({ notify: false });
        return;
      }
      for (const peerId of clean) {
        if (peerId === me) continue;
        const existing = pcsRef.current.get(peerId);
        if (existing) {
          const st = existing.pc.connectionState;
          if (st === 'failed' || st === 'closed') closePeer(peerId, { silent: true });
          else continue;
        }
        // برای جلوگیری از تداخل پیشنهادها، فقط عضوی که شناسهٔ کوچک‌تری دارد اتصال را شروع می‌کند
        if (me < peerId) initiateOffer(peerId);
      }
    },
    [closePeer, initiateOffer, stopLocal]
  );

  const handleSignal = useCallback(
    async (msg) => {
      if (!joinedRef.current || !localStreamRef.current) return;
      const from = msg.from;
      const data = msg.data;
      if (typeof from !== 'string' || !data || typeof data !== 'object') return;
      if (from === clientIdRef.current) return;
      if (data.type === 'offer') {
        if (!data.sdp) return;
        try {
          const entry = ensurePeer(from);
          await entry.pc.setRemoteDescription(data.sdp);
          entry.remoteSet = true;
          await flushPending(entry);
          const answer = await entry.pc.createAnswer();
          await entry.pc.setLocalDescription(answer);
          sendSignal(from, { type: 'answer', sdp: entry.pc.localDescription });
        } catch {
          // ignore
        }
      } else if (data.type === 'answer') {
        const entry = pcsRef.current.get(from);
        if (!entry || !data.sdp) return;
        try {
          if (entry.pc.signalingState !== 'have-local-offer') return;
          await entry.pc.setRemoteDescription(data.sdp);
          entry.remoteSet = true;
          await flushPending(entry);
        } catch {
          // ignore
        }
      } else if (data.type === 'candidate') {
        if (!data.candidate) return;
        let entry = pcsRef.current.get(from);
        if (!entry) {
          // ممکن است کاندیدها کمی پیش از offer برسند؛ اتصال را از همان ابتدا بساز و کاندید را نگه دار
          if (data.candidate.candidate === '') return;
          entry = ensurePeer(from);
        }
        try {
          if (entry.remoteSet) await entry.pc.addIceCandidate(data.candidate);
          else entry.pending.push(data.candidate);
        } catch {
          // ignore
        }
      }
    },
    [ensurePeer, flushPending, sendSignal]
  );

  useEffect(() => {
    if (!busRef) return undefined;
    const handler = (msg) => {
      if (!msg) return;
      if (msg.type === 'voice:roster') handleRoster(msg.members);
      else if (msg.type === 'voice:signal') handleSignal(msg);
    };
    busRef.current = handler;
    return () => {
      if (busRef.current === handler) busRef.current = null;
    };
  }, [busRef, handleRoster, handleSignal]);

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      const wasJoined = joinedRef.current;
      joinedRef.current = false;
      if (wasJoined) sendSilent({ type: 'voice:leave' });
      stopLocal({ notify: false });
      delete window.__ehVoice;
    };
  }, [sendSilent, stopLocal]);

  useEffect(() => {
    window.__ehVoice = {
      join,
      leave,
      toggleMute,
      getState: () => ({
        joined: joinedRef.current,
        muted: mutedRef.current,
        speaking: [...speakingRef.current.keys()],
        roster: [...rosterRef.current],
        peers: [...pcsRef.current.entries()].map(([id, entry]) => ({
          id,
          state: entry.pc.connectionState,
          ice: entry.pc.iceConnectionState,
          hasAudio: Boolean(entry.audioEl?.srcObject?.getAudioTracks?.().length),
        })),
      }),
    };
    return () => {
      delete window.__ehVoice;
    };
  }, [join, leave, toggleMute]);

  return useMemo(
    () => ({
      joined,
      muted,
      busy,
      roster,
      peerStates,
      speaking,
      join,
      leave,
      toggleMute,
    }),
    [joined, muted, busy, roster, peerStates, speaking, join, leave, toggleMute]
  );
}
