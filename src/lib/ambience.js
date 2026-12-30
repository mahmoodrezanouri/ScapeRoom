// صدای محیط هر اتاق با Web Audio — بدون هیچ فایل صوتی
export function createAmbience(room) {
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

  const lfo = ctx.createOscillator();
  lfo.frequency.value = room === 3 ? 0.11 : room === 4 ? 0.08 : 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = room === 3 ? 210 : 90;
  lfo.connect(lfoGain);
  lfoGain.connect(noiseFilter.frequency);
  lfo.start();
  sources.push(lfo);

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
    timers.push(setInterval(() => blip(1250, 0.02, 0.05, 'square'), 1000));
  } else if (room === 4) {
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.72) blip(90 + Math.random() * 240, 0.016 + Math.random() * 0.018, 0.03, 'triangle');
        if (Math.random() < 0.35) blip(180 + Math.random() * 400, 0.007, 0.05, 'sawtooth');
      }, 650)
    );
  } else if (room === 2) {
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
