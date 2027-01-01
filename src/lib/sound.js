// موتور صدای مشترک بازی: صدای محیط هر اتاق، جلوه‌های تعاملی و صدای مکانی (Web Audio)
// همهٔ صداها به‌صورت زنده (سنتز) ساخته می‌شوند و هیچ فایل صوتی خارجی لازم نیست.

const STORAGE_KEY = 'escape-house:sound';

let ctx = null;
let master = null;
let sfxBus = null;
let noiseBuffer = null;
let brownBuffer = null;
let ambience = null;
let roomWanted = 0;
let gestureBound = false;
let soundOn = readPref();
let lastFootstepT = 0;

const subscribers = new Set();
const history = [];
const STATS = {};
const errors = [];

function readPref() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v !== 'off';
  } catch {
    return true;
  }
}

function writePref(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // ignore
  }
}

function record(name, played = true) {
  STATS[name] = (STATS[name] || 0) + 1;
  history.push({ name, played, t: Date.now() });
  if (history.length > 80) history.shift();
}

function publishAudio() {
  if (typeof window === 'undefined') return;
  if (window.__ehAudio) return;
  window.__ehAudio = {
    getState: () => ({
      enabled: soundOn,
      room: roomWanted,
      running: Boolean(ctx && ctx.state === 'running'),
      ambience: ambience?.room || null,
      stats: { ...STATS },
    }),
    history: () => history.slice(-40),
    count: (name) => STATS[name] || 0,
    errors: () => errors.slice(-12),
    unlock: () => unlockAudio(),
    play: (name, opts = {}) => playSfx(name, opts),
    toggle: (on) => setSoundEnabled(typeof on === 'boolean' ? on : !soundOn),
  };
}
publishAudio();

export function isSoundEnabled() {
  return soundOn;
}

export function subscribeSound(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function notify() {
  for (const fn of subscribers) {
    try {
      fn(soundOn);
    } catch {
      // ignore
    }
  }
}

/* ─────────────────────────────── ساخت AudioContext ───────────────────────── */
function makeWhiteNoise(c) {
  const len = Math.floor(c.sampleRate * 2);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
  return buf;
}

function makeBrownNoise(c) {
  const len = Math.floor(c.sampleRate * 4);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.2;
  }
  return buf;
}

function ensureCtx() {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    ctx = new Ctx();
  } catch {
    ctx = null;
    return null;
  }
  master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 22;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.24;
  master.connect(comp);
  comp.connect(ctx.destination);

  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.85;
  sfxBus.connect(master);

  if (ctx.listener) {
    try {
      const l = ctx.listener;
      if (l.upX) {
        l.upX.value = 0;
        l.upY.value = 1;
        l.upZ.value = 0;
      } else {
        l.setOrientation(0, 0, -1, 0, 1, 0);
      }
    } catch {
      // ignore
    }
  }

  noiseBuffer = makeWhiteNoise(ctx);
  brownBuffer = makeBrownNoise(ctx);

  ctx.addEventListener?.('statechange', () => {
    if (ctx && ctx.state === 'running' && soundOn && roomWanted && (!ambience || ambience.room !== roomWanted)) {
      startAmbience(roomWanted);
    }
  });
  return ctx;
}

function gestureHandler() {
  unlockAudio();
}

function bindGesture() {
  if (gestureBound || typeof window === 'undefined') return;
  gestureBound = true;
  const opts = { capture: true, passive: true };
  window.addEventListener('pointerdown', gestureHandler, opts);
  window.addEventListener('keydown', gestureHandler, opts);
  window.addEventListener('touchstart', gestureHandler, opts);
}

/** تلاش برای فعال‌سازی صدا؛ باید در پاسخ به کلیک/لمس/کلید باشد */
export function unlockAudio() {
  bindGesture();
  const c = ensureCtx();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  if (soundOn && roomWanted && (!ambience || ambience.room !== roomWanted)) startAmbience(roomWanted);
  return c.state === 'running';
}

if (typeof window !== 'undefined') {
  bindGesture();
}

/* ───────────────────────────── انتخاب صدای محیط ────────────────────────────── */
export function enterRoom(room) {
  roomWanted = Number(room) || 0;
  bindGesture();
  if (soundOn && roomWanted) startAmbience(roomWanted);
}

export function leaveRoom(room) {
  if (roomWanted === room) {
    roomWanted = 0;
    stopAmbience();
  }
}

export function setSoundEnabled(on) {
  const next = Boolean(on);
  if (next === soundOn) {
    notify();
    return;
  }
  soundOn = next;
  writePref(soundOn);
  if (soundOn) {
    unlockAudio();
    if (roomWanted) startAmbience(roomWanted);
  } else {
    stopAmbience();
  }
  notify();
}

/* ─────────────────────────────── صدای محیط هر اتاق ─────────────────────────── */
const NOISE_FILTER = { 1: 300, 2: 250, 3: 520, 4: 220, 5: 380, 6: 240, 7: 620, 8: 340, 9: 420, 10: 180, 11: 150, 12: 230, 13: 300, 14: 160 };
const NOISE_GAIN = { 1: 0.075, 2: 0.06, 3: 0.12, 4: 0.07, 5: 0.08, 6: 0.085, 7: 0.065, 8: 0.06, 9: 0.08, 10: 0.05, 11: 0.09, 12: 0.07, 13: 0.06, 14: 0.09 };
const LFO_FREQ = { 1: 0.05, 2: 0.05, 3: 0.11, 4: 0.08, 5: 0.07, 6: 0.12, 7: 0.09, 8: 0.06, 9: 0.1, 10: 0.04, 11: 0.13, 12: 0.06, 13: 0.08, 14: 0.09 };
const LFO_GAIN = { 3: 210, 6: 130, 7: 140, 9: 150, 11: 110, 12: 100, 13: 160, 14: 170 };
const DRONES = {
  1: [55, 82.41],
  2: [65.41, 98, 130.81],
  3: [49, 73.42],
  4: [55, 82.41, 110],
  5: [65.41, 98, 130.81],
  6: [46.25, 69.3, 92.5],
  7: [73.42, 110, 146.83],
  8: [58.27, 87.31, 116.54],
  9: [61.74, 92.5, 123.47],
  10: [43.65, 65.41, 98],
  11: [41.2, 61.74],
  12: [51.91, 77.78, 103.83],
  13: [65.41, 98, 130.81, 164.81],
  14: [36.71, 55, 73.42, 110],
};
const TORCH_ROOMS = new Set([4, 7, 9, 11, 12, 13, 14]);

function buildAmbience(room, c) {
  const out = c.createGain();
  const t0 = c.currentTime;
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.linearRampToValueAtTime(0.62, t0 + 1.4);
  out.connect(master);

  const nodes = [];
  const timers = [];
  const track = (node) => {
    nodes.push(node);
    return node;
  };

  // نویز قهوه‌ای زمینه
  const noise = c.createBufferSource();
  noise.buffer = brownBuffer;
  noise.loop = true;
  const noiseFilter = c.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.value = NOISE_FILTER[room] || 280;
  noiseFilter.Q.value = 0.7;
  const noiseGain = c.createGain();
  noiseGain.gain.value = NOISE_GAIN[room] || 0.07;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(out);
  noise.start();
  track(noise);

  const lfo = c.createOscillator();
  lfo.frequency.value = LFO_FREQ[room] || 0.05;
  const lfoGain = c.createGain();
  lfoGain.gain.value = LFO_GAIN[room] || 90;
  lfo.connect(lfoGain);
  lfoGain.connect(noiseFilter.frequency);
  lfo.start();
  track(lfo);

  // درون‌های هارمونیک
  (DRONES[room] || [55, 82.41]).forEach((freq, i) => {
    const osc = c.createOscillator();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = i === 0 ? 0.032 : 0.011;
    osc.connect(g);
    g.connect(out);
    osc.start();
    track(osc);
    if (i === 0) {
      const wobble = c.createOscillator();
      wobble.frequency.value = 0.07;
      const wg = c.createGain();
      wg.gain.value = 0.8;
      wobble.connect(wg);
      wg.connect(osc.detune);
      wobble.start();
      track(wobble);
    }
  });

  const blip = (freq, level, dur, type = 'sine', when = 0) => {
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.03);
  };

  const crackle = (level = 0.02) => {
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2400 + Math.random() * 2600;
    const g = c.createGain();
    const lv = level * (0.5 + Math.random());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(lv, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025 + Math.random() * 0.04);
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      src.connect(f);
      f.connect(g);
      g.connect(pan);
      pan.connect(out);
    } else {
      src.connect(f);
      f.connect(g);
      g.connect(out);
    }
    src.start(t, Math.random() * 1.6);
    src.stop(t + 0.12);
  };

  // جلوه‌های محیطی ویژهٔ هر اتاق
  if (room === 1) {
    timers.push(setInterval(() => blip(1250, 0.02, 0.05, 'square'), 1000));
  } else if (room === 2) {
    timers.push(setInterval(() => Math.random() < 0.55 && blip(70 + Math.random() * 80, 0.013, 0.14, 'sine'), 5200));
  } else if (room === 4) {
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.72) blip(90 + Math.random() * 240, 0.016 + Math.random() * 0.018, 0.03, 'triangle');
        if (Math.random() < 0.35) blip(180 + Math.random() * 400, 0.007, 0.05, 'sawtooth');
        if (Math.random() < 0.5) crackle(0.03);
      }, 650)
    );
  } else if (room === 5) {
    timers.push(setInterval(() => Math.random() < 0.5 && blip(240 + Math.random() * 420, 0.01, 0.22, 'triangle'), 2600));
  } else if (room === 6) {
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.75) {
          const f = 180 + Math.random() * 160;
          blip(f, 0.02, 0.09, 'sine');
          blip(f * 1.5, 0.012, 0.07, 'sine', 0.07);
        }
      }, 1700)
    );
  } else if (room === 7) {
    timers.push(setInterval(() => blip(980, 0.012, 0.03, 'square'), 1000));
    timers.push(setInterval(() => blip(700, 0.008, 0.025, 'square', 0.5), 1000));
    timers.push(setInterval(() => Math.random() < 0.4 && crackle(0.018), 1700));
  } else if (room === 8) {
    timers.push(setInterval(() => Math.random() < 0.4 && blip(1200 + Math.random() * 600, 0.008, 0.18, 'sine'), 3000));
  } else if (room === 9) {
    timers.push(setInterval(() => Math.random() < 0.7 && blip(130 + Math.random() * 90, 0.016, 0.1, 'triangle'), 1300));
    timers.push(setInterval(() => Math.random() < 0.5 && crackle(0.024), 1500));
  } else if (room === 10) {
    timers.push(setInterval(() => Math.random() < 0.4 && blip(880 + Math.random() * 880, 0.006, 0.5, 'sine'), 2400));
  } else if (room === 11) {
    timers.push(setInterval(() => blip(420, 0.012, 0.03, 'square'), 620));
    timers.push(setInterval(() => Math.random() < 0.45 && crackle(0.026), 1300));
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.3) blip(160 + Math.random() * 120, 0.012, 0.16, 'sawtooth');
      }, 3600)
    );
  } else if (room === 12) {
    timers.push(setInterval(() => Math.random() < 0.5 && blip(240 + Math.random() * 420, 0.01, 0.22, 'triangle'), 2600));
    timers.push(setInterval(() => Math.random() < 0.42 && crackle(0.028), 1400));
  } else if (room === 13) {
    const scale = [261.63, 293.66, 329.63, 392, 440];
    let step = 0;
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.55) {
          blip(scale[step % scale.length], 0.012, 0.6, 'triangle');
          step += 1;
        }
      }, 2200)
    );
    timers.push(setInterval(() => Math.random() < 0.38 && crackle(0.02), 1800));
  } else if (room === 14) {
    timers.push(setInterval(() => Math.random() < 0.4 && blip(880 + Math.random() * 880, 0.006, 0.5, 'sine'), 2400));
    timers.push(setInterval(() => Math.random() < 0.42 && crackle(0.022), 1700));
  }

  if (TORCH_ROOMS.has(room) && ![4, 7, 9, 11, 12, 13, 14].includes(room)) {
    timers.push(setInterval(() => Math.random() < 0.5 && crackle(0.02), 1400));
  }

  return {
    room,
    out,
    nodes,
    timers,
    stop() {
      timers.forEach((id) => clearInterval(id));
      try {
        const now = c.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setTargetAtTime(0.0001, now, 0.12);
      } catch {
        // ignore
      }
      setTimeout(() => {
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // already stopped
          }
        });
        try {
          out.disconnect();
        } catch {
          // ignore
        }
      }, 520);
    },
  };
}

function startAmbience(room) {
  if (!soundOn || !room) return;
  if (ambience && ambience.room === room) return;
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  stopAmbience();
  try {
    ambience = buildAmbience(room, c);
  } catch {
    ambience = null;
  }
}

function stopAmbience() {
  if (!ambience) return;
  const old = ambience;
  ambience = null;
  try {
    old.stop();
  } catch {
    // ignore
  }
}

/* ─────────────────────────────── جلوه‌های صوتی ─────────────────────────────── */
function tone(out, t, { type = 'sine', freq = 440, endFreq, dur = 0.2, vol = 0.12, attack = 0.005, pan = null, glide = 0 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (pan != null && ctx.createStereoPanner && !out.isPannerNode) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.connect(g);
    g.connect(p);
    p.connect(out);
  } else {
    o.connect(g);
    g.connect(out);
  }
  o.start(t);
  o.stop(t + dur + 0.06);
  return o;
}

function noiseBurst(out, t, { dur = 0.12, vol = 0.08, type = 'bandpass', freq = 900, endFreq, q = 0.9, attack = 0.004, pan = null }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(Math.max(30, freq), t);
  if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  if (pan != null && ctx.createStereoPanner && !out.isPannerNode) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    p.connect(out);
  } else {
    g.connect(out);
  }
  src.start(t, Math.random() * 1.4);
  src.stop(t + dur + 0.06);
  return src;
}

const SURFACE = { 1: 'wood', 2: 'wood', 3: 'stone', 4: 'stone', 5: 'stone', 6: 'stone', 7: 'wood', 8: 'wood', 9: 'wood', 10: 'stone', 11: 'stone', 12: 'stone', 13: 'wood', 14: 'stone' };

const SFX = {
  step(out, t, opts = {}) {
    const surface = SURFACE[opts.room] || 'stone';
    const vol = Math.max(0.2, Math.min(1, opts.speed ?? 1)) * (opts.vol ?? 1);
    const pitch = 0.9 + Math.random() * 0.2;
    const side = opts.side || (Math.random() < 0.5 ? -1 : 1);
    const pan = side * 0.22;
    if (surface === 'wood') {
      noiseBurst(out, t, { dur: 0.085, vol: 0.115 * vol, type: 'bandpass', freq: 310 * pitch, q: 1.1, pan });
      noiseBurst(out, t + 0.028, { dur: 0.055, vol: 0.05 * vol, type: 'bandpass', freq: 520 * pitch, q: 1.3, pan });
      tone(out, t, { type: 'sine', freq: 106 * pitch, endFreq: 58, dur: 0.1, vol: 0.11 * vol, pan });
      noiseBurst(out, t + 0.05, { dur: 0.04, vol: 0.022 * vol, type: 'highpass', freq: 2400, q: 0.6, pan });
    } else {
      noiseBurst(out, t, { dur: 0.07, vol: 0.095 * vol, type: 'bandpass', freq: 850 * pitch, q: 0.8, pan });
      noiseBurst(out, t + 0.026, { dur: 0.045, vol: 0.048 * vol, type: 'highpass', freq: 1600 * pitch, q: 0.6, pan });
      tone(out, t, { type: 'sine', freq: 92 * pitch, endFreq: 48, dur: 0.085, vol: 0.1 * vol, pan });
      noiseBurst(out, t + 0.05, { dur: 0.05, vol: 0.026 * vol, type: 'bandpass', freq: 1900 * pitch, q: 1.2, pan });
    }
  },

  cloth(out, t, opts = {}) {
    const vol = opts.vol ?? 1;
    noiseBurst(out, t, { dur: 0.18, vol: 0.05 * vol, type: 'bandpass', freq: 520, q: 0.65, attack: 0.05 });
    noiseBurst(out, t + 0.04, { dur: 0.12, vol: 0.026 * vol, type: 'bandpass', freq: 1250, q: 0.8, attack: 0.035 });
  },

  click(out, t) {
    tone(out, t, { type: 'square', freq: 1350, endFreq: 880, dur: 0.045, vol: 0.045 });
    noiseBurst(out, t, { dur: 0.035, vol: 0.035, type: 'highpass', freq: 2200, q: 0.7 });
  },

  lever(out, t) {
    noiseBurst(out, t, { dur: 0.04, vol: 0.07, type: 'bandpass', freq: 1700, q: 1.8 });
    noiseBurst(out, t + 0.055, { dur: 0.04, vol: 0.08, type: 'bandpass', freq: 1450, q: 1.8 });
    noiseBurst(out, t + 0.12, { dur: 0.05, vol: 0.09, type: 'bandpass', freq: 1150, q: 1.6 });
    tone(out, t + 0.12, { type: 'square', freq: 260, endFreq: 150, dur: 0.1, vol: 0.04 });
    tone(out, t + 0.14, { type: 'sine', freq: 105, endFreq: 50, dur: 0.26, vol: 0.17 });
    noiseBurst(out, t + 0.14, { dur: 0.18, vol: 0.075, type: 'lowpass', freq: 320, q: 0.6 });
  },

  door(out, t) {
    // جیرجیر چوب (اسلات کشیده با فیلتر پایین‌گذر)
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(155, t);
    o.frequency.linearRampToValueAtTime(205, t + 0.35);
    o.frequency.linearRampToValueAtTime(128, t + 0.95);
    o.frequency.linearRampToValueAtTime(150, t + 1.3);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 11;
    const lg = ctx.createGain();
    lg.gain.value = 14;
    lfo.connect(lg);
    lg.connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 780;
    f.Q.value = 2.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.085, t + 0.28);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.38);
    o.connect(f);
    f.connect(g);
    g.connect(out);
    o.start(t + 0.05);
    o.stop(t + 1.45);
    lfo.start(t + 0.05);
    lfo.stop(t + 1.45);
    noiseBurst(out, t, { dur: 1.15, vol: 0.045, type: 'bandpass', freq: 260, endFreq: 430, q: 1.4 });
    // کوبش پایان باز شدن
    tone(out, t + 1.3, { type: 'sine', freq: 72, endFreq: 36, dur: 0.3, vol: 0.2 });
    noiseBurst(out, t + 1.3, { dur: 0.22, vol: 0.1, type: 'lowpass', freq: 260, q: 0.6 });
  },

  gate(out, t) {
    tone(out, t, { type: 'sine', freq: 36.7, dur: 2.6, vol: 0.16, attack: 0.5 });
    tone(out, t, { type: 'triangle', freq: 55, dur: 2.5, vol: 0.1, attack: 0.6 });
    tone(out, t, { type: 'triangle', freq: 73.4, dur: 2.2, vol: 0.07, attack: 0.7 });
    tone(out, t + 0.2, { type: 'sine', freq: 110, endFreq: 220, dur: 2.0, vol: 0.055, attack: 0.5 });
    noiseBurst(out, t, { dur: 2.2, vol: 0.07, type: 'bandpass', freq: 220, endFreq: 1600, q: 1.2, attack: 0.5 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      tone(out, t + 0.75 + i * 0.12, { type: 'sine', freq, dur: 1.4, vol: 0.035, attack: 0.05 });
    });
    noiseBurst(out, t + 0.6, { dur: 1.4, vol: 0.03, type: 'highpass', freq: 2800, q: 0.5, attack: 0.3 });
  },

  rune(out, t, opts = {}) {
    const base = opts.freq || 660;
    tone(out, t, { type: 'sine', freq: base, dur: 0.55, vol: 0.065, attack: 0.008 });
    tone(out, t + 0.035, { type: 'sine', freq: base * 1.5, dur: 0.5, vol: 0.045, attack: 0.008 });
    tone(out, t + 0.07, { type: 'triangle', freq: base * 2, dur: 0.42, vol: 0.03, attack: 0.01 });
    noiseBurst(out, t, { dur: 0.18, vol: 0.026, type: 'highpass', freq: 2600, q: 0.6 });
  },

  chime(out, t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(out, t + i * 0.095, { type: i % 2 ? 'triangle' : 'sine', freq, dur: 0.85, vol: 0.06, attack: 0.012 });
      tone(out, t + i * 0.095, { type: 'sine', freq: freq * 2, dur: 0.5, vol: 0.016, attack: 0.01 });
    });
    noiseBurst(out, t, { dur: 0.3, vol: 0.022, type: 'highpass', freq: 3200, q: 0.5, attack: 0.02 });
  },

  magic(out, t, opts = {}) {
    const base = opts.freq || 784;
    [1, 1.26, 1.5, 2].forEach((mul, i) => {
      tone(out, t + i * 0.055, { type: i === 0 ? 'sine' : 'triangle', freq: base * mul, dur: 0.5, vol: 0.045 - i * 0.006, attack: 0.01 });
    });
    noiseBurst(out, t, { dur: 0.28, vol: 0.02, type: 'highpass', freq: 3600, q: 0.5, attack: 0.03 });
  },

  bell(out, t, opts = {}) {
    const freq = opts.freq || 392;
    // زنگ واقعی‌تر با چند هارمونیک غیرصحیح
    const partials = [
      [1, 0.12, 2.5],
      [2.0, 0.07, 1.9],
      [2.76, 0.05, 1.5],
      [5.4, 0.028, 1.0],
      [8.93, 0.016, 0.6],
    ];
    partials.forEach(([mul, vol, dur], i) => {
      const f = freq * mul * (1 + (Math.random() - 0.5) * 0.004);
      const o = ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
    noiseBurst(out, t, { dur: 0.055, vol: 0.05, type: 'bandpass', freq: freq * 3.2, q: 1.2 });
    tone(out, t, { type: 'sine', freq: freq * 0.5, dur: 0.3, vol: 0.025, attack: 0.004 });
  },

  gear(out, t) {
    tone(out, t, { type: 'square', freq: 330, endFreq: 180, dur: 0.075, vol: 0.045 });
    noiseBurst(out, t, { dur: 0.055, vol: 0.055, type: 'bandpass', freq: 1450, q: 2.2 });
    noiseBurst(out, t + 0.075, { dur: 0.04, vol: 0.035, type: 'bandpass', freq: 2100, q: 2.4 });
  },

  pour(out, t) {
    noiseBurst(out, t, { dur: 0.34, vol: 0.045, type: 'bandpass', freq: 950, endFreq: 280, q: 1.4 });
    for (let i = 0; i < 3; i += 1) {
      tone(out, t + 0.07 + i * 0.09, { type: 'sine', freq: 240 + Math.random() * 220, endFreq: 420 + Math.random() * 200, dur: 0.08, vol: 0.035 });
    }
  },

  wrong(out, t) {
    tone(out, t, { type: 'sawtooth', freq: 150, endFreq: 72, dur: 0.3, vol: 0.1 });
    tone(out, t, { type: 'square', freq: 98, endFreq: 62, dur: 0.24, vol: 0.06 });
    noiseBurst(out, t, { dur: 0.22, vol: 0.06, type: 'lowpass', freq: 260, q: 0.6 });
  },
};

function makeSpatialOut(pos) {
  if (!ctx.createPanner) return sfxBus;
  const p = ctx.createPanner();
  p.panningModel = 'equalpower';
  p.distanceModel = 'inverse';
  p.refDistance = 1.7;
  p.rolloffFactor = 1.05;
  p.maxDistance = 24;
  const [x, y, z] = pos;
  if (p.positionX) {
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
  } else {
    p.setPosition(x, y, z);
  }
  p.connect(sfxBus);
  return p;
}

/** پخش جلوهٔ صوتی؛ در صورت داشتن pos به‌صورت مکانی پخش می‌شود. */
export function playSfx(name, opts = {}) {
  if (!soundOn) {
    record(name, false);
    return;
  }
  if (!ctx) {
    if (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive) ensureCtx();
    if (!ctx) return;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (ctx.state !== 'running' && !opts._force) {
    // هنوز فعال نشده؛ رویداد را ثبت می‌کنیم ولی صدایی پخش نمی‌شود
    record(name, false);
    return;
  }
  const fn = SFX[name];
  if (!fn) return;
  try {
    const delay = Math.max(0, opts.delay || 0) / 1000;
    const t = ctx.currentTime + delay;
    const spatial = Array.isArray(opts.pos);
    const out = spatial ? makeSpatialOut(opts.pos) : sfxBus;
    fn(out, t, opts);
    record(name, true);
    if (spatial) {
      setTimeout(() => {
        try {
          out.disconnect();
        } catch {
          // ignore
        }
      }, (opts.life || 3.4) * 1000 + delay * 1000);
    }
  } catch (err) {
    errors.push(`${name}: ${err?.message || err}`);
    if (errors.length > 20) errors.shift();
  }
}

/** صدای قدم‌های بازیکن (غیرمکانی، از مرکز شنیده می‌شود) */
export function footstep(room, opts = {}) {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastFootstepT < 150) return;
  lastFootstepT = now;
  playSfx('step', { room: Number(room) || 0, ...opts });
}

/** به‌روزرسانی شنوندهٔ مکانی از موقعیت و جهت دوربین */
export function setListener(x, y, z, yaw, pitch = 0) {
  if (!ctx || !ctx.listener || ctx.state !== 'running') return;
  const l = ctx.listener;
  const cp = Math.cos(pitch);
  const fx = -Math.sin(yaw) * cp;
  const fy = Math.sin(pitch);
  const fz = -Math.cos(yaw) * cp;
  try {
    if (l.positionX) {
      l.positionX.value = x;
      l.positionY.value = y;
      l.positionZ.value = z;
      l.forwardX.value = fx;
      l.forwardY.value = fy;
      l.forwardZ.value = fz;
    } else {
      l.setPosition(x, y, z);
      l.setOrientation(fx, fy, fz, 0, 1, 0);
    }
  } catch {
    // ignore
  }
}

/** برای سازگاری با نسخهٔ قبل: راه‌اندازی محیط یک اتاق به‌صورت مستقل */
export function createStandaloneAmbience(room) {
  const r = Number(room) || 0;
  const wasRoom = roomWanted;
  enterRoom(r);
  return {
    stop() {
      if (roomWanted === r) leaveRoom(r);
      if (wasRoom && wasRoom !== r) enterRoom(wasRoom);
    },
  };
}
