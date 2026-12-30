import { useEffect, useRef, useState } from 'react';
import { faDigits } from '../lib/format.js';

const ROOM_TOTAL = 4;

/* ── ذرات گردوغبار معلق در نور اتاق ─────────────────────────────────────── */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function DustMotes({ count = 18, seed = 1 }) {
  const rand = mulberry32(seed);
  const motes = Array.from({ length: count }, (_, i) => {
    const size = 1.6 + rand() * 3.2;
    return {
      id: i,
      left: rand() * 100,
      top: 8 + rand() * 88,
      size,
      duration: 10 + rand() * 15,
      delay: -rand() * 24,
      drift: (rand() * 2 - 1) * 90,
      opacity: 0.2 + rand() * 0.55,
      blur: rand() > 0.68 ? 1.4 : 0,
    };
  });

  return motes.map((m) => (
    <span
      key={m.id}
      className="mote"
      style={{
        left: `${m.left}%`,
        top: `${m.top}%`,
        width: `${m.size}px`,
        height: `${m.size}px`,
        opacity: m.opacity,
        filter: m.blur ? `blur(${m.blur}px)` : undefined,
        '--mote-dur': `${m.duration}s`,
        '--mote-delay': `${m.delay}s`,
        '--mote-x': `${m.drift}px`,
      }}
    />
  ));
}

/* ── صدای محیط اتاق (بدون فایل صوتی؛ با Web Audio ساخته می‌شود) ─────────── */

function createAmbience(room) {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  const ctx = new Ctx();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  const master = ctx.createGain();
  const t0 = ctx.currentTime;
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.linearRampToValueAtTime(0.9, t0 + 1.4);
  master.connect(ctx.destination);

  const sources = [];

  // نویز قهوه‌ای آرام به‌عنوان صدای زمینهٔ فضا
  const length = Math.floor(ctx.sampleRate * 4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.value = { 1: 300, 2: 250, 3: 520, 4: 220 }[room] || 280;
  noiseFilter.Q.value = 0.7;

  const noiseGain = ctx.createGain();
  noiseGain.gain.value = { 1: 0.075, 2: 0.06, 3: 0.12, 4: 0.07 }[room] || 0.07;

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start();
  sources.push(noise);

  // تلاطم آرام شدت نور/هوا
  const lfo = ctx.createOscillator();
  lfo.frequency.value = room === 3 ? 0.11 : room === 4 ? 0.08 : 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = room === 3 ? 210 : 90;
  lfo.connect(lfoGain);
  lfoGain.connect(noiseFilter.frequency);
  lfo.start();
  sources.push(lfo);

  // درون‌مایهٔ بم و آرام مخصوص هر اتاق
  const drones = { 1: [55, 82.41], 2: [65.41, 98, 130.81], 3: [49, 73.42], 4: [55, 82.41, 110] }[room] || [55, 82.41];
  drones.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 0.032 : 0.011;
    osc.connect(g);
    g.connect(master);
    osc.start();
    sources.push(osc);
    if (i === 0) {
      const wobble = ctx.createOscillator();
      wobble.frequency.value = 0.07;
      const wobbleGain = ctx.createGain();
      wobbleGain.gain.value = 0.8;
      wobble.connect(wobbleGain);
      wobbleGain.connect(osc.detune);
      wobble.start();
      sources.push(wobble);
    }
  });

  const blip = (freq, level, dur, type = 'sine') => {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  };

  const timers = [];
  if (room === 1) {
    // تیک‌تاک ساعت دیواری سرسرا
    timers.push(setInterval(() => blip(1250, 0.02, 0.05, 'square'), 1000));
  } else if (room === 4) {
    // جرقه و خش‌خش مشعل‌ها
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.72) blip(90 + Math.random() * 240, 0.016 + Math.random() * 0.018, 0.03, 'triangle');
        if (Math.random() < 0.35) blip(180 + Math.random() * 400, 0.007, 0.05, 'sawtooth');
      }, 650)
    );
  } else if (room === 2) {
    // صدای دور و گاه‌به‌گاه چوب کتابخانه
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.55) blip(70 + Math.random() * 80, 0.013, 0.14, 'sine');
      }, 5200)
    );
  }

  return {
    stop() {
      timers.forEach(clearInterval);
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
      } catch {
        // ignore
      }
      setTimeout(() => {
        sources.forEach((s) => {
          try {
            s.stop();
          } catch {
            // already stopped
          }
        });
        try {
          ctx.close();
        } catch {
          // ignore
        }
      }, 420);
    },
  };
}

function SoundToggle({ room }) {
  const [on, setOn] = useState(false);
  const audioRef = useRef(null);

  useEffect(
    () => () => {
      audioRef.current?.stop();
      audioRef.current = null;
    },
    []
  );

  const toggle = () => {
    if (on) {
      audioRef.current?.stop();
      audioRef.current = null;
      setOn(false);
      return;
    }
    try {
      const audio = createAmbience(room);
      if (!audio) return;
      audioRef.current = audio;
      setOn(true);
    } catch {
      setOn(false);
    }
  };

  return (
    <button
      type="button"
      className={`scene-sound ${on ? 'is-on' : ''}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'خاموش کردن صدای محیط' : 'روشن کردن صدای محیط'}
      title="صدای محیط اتاق را روشن یا خاموش کن"
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
      <span className="sound-eq" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="sound-label">صدای محیط</span>
    </button>
  );
}

/* ── حرکت پارالاکس ملایم با موس ─────────────────────────────────────────── */

function useSceneParallax() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || !window.matchMedia) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let raf = 0;
    let next = { x: 0, y: 0 };
    const apply = () => {
      raf = 0;
      el.style.setProperty('--px', next.x.toFixed(3));
      el.style.setProperty('--py', next.y.toFixed(3));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      next = {
        x: Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)),
        y: Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)),
      };
      schedule();
    };
    const onLeave = () => {
      next = { x: 0, y: 0 };
      schedule();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return ref;
}

/* ── قالب مشترک صحنهٔ اتاق ─────────────────────────────────────────────── */

export default function RoomScene({ room, icon, name, goal, intro, img, seed = 1, dust = 18, vars, className = '', children }) {
  const ref = useSceneParallax();

  return (
    <div ref={ref} className={`room room${room} scene scene-room${room} room-in ${className}`} style={vars}>
      <div className="scene-bg-wrap" aria-hidden="true">
        <div className="scene-bg" style={{ backgroundImage: `url(${img})` }} />
      </div>
      <div className="scene-shade" aria-hidden="true" />
      <div className="scene-light" aria-hidden="true" />
      <div className="scene-dust" aria-hidden="true">
        <DustMotes count={dust} seed={seed * 31 + room * 101} />
      </div>
      <div className="scene-grain" aria-hidden="true" />

      <header className="scene-head">
        <div className="scene-title">
          <div className="room-head-icon" aria-hidden="true">
            {icon}
          </div>
          <div>
            <div className="room-step">
              اتاق {faDigits(room)} از {faDigits(ROOM_TOTAL)}
            </div>
            <h2 className="room-title">{name}</h2>
            <p className="room-goal">🎯 {goal}</p>
          </div>
        </div>
        <SoundToggle room={room} />
      </header>

      <p className="room-intro scene-intro">{intro}</p>

      <div className="scene-body">{children}</div>
    </div>
  );
}
