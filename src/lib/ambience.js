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
  noiseFilter.frequency.value =
    { 1: 300, 2: 250, 3: 520, 4: 220, 5: 380, 6: 240, 7: 620, 8: 340, 9: 420, 10: 180, 11: 150, 12: 230, 13: 300, 14: 160 }[room] || 280;
  noiseFilter.Q.value = 0.7;

  const noiseGain = ctx.createGain();
  noiseGain.gain.value =
    { 1: 0.075, 2: 0.06, 3: 0.12, 4: 0.07, 5: 0.08, 6: 0.085, 7: 0.065, 8: 0.06, 9: 0.08, 10: 0.05, 11: 0.09, 12: 0.07, 13: 0.06, 14: 0.09 }[room] || 0.07;

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start();
  sources.push(noise);

  const lfo = ctx.createOscillator();
  lfo.frequency.value =
    { 1: 0.05, 2: 0.05, 3: 0.11, 4: 0.08, 5: 0.07, 6: 0.12, 7: 0.09, 8: 0.06, 9: 0.1, 10: 0.04, 11: 0.13, 12: 0.06, 13: 0.08, 14: 0.09 }[room] || 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = { 3: 210, 6: 130, 7: 140, 9: 150, 11: 110, 12: 100, 13: 160, 14: 170 }[room] || 90;
  lfo.connect(lfoGain);
  lfoGain.connect(noiseFilter.frequency);
  lfo.start();
  sources.push(lfo);

  const drones =
    {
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
    }[room] || [55, 82.41];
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
  } else if (room === 5 || room === 12) {
    // خش‌خش برگ‌ها و نسیم باغ
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.5) blip(240 + Math.random() * 420, 0.01, 0.22, 'triangle');
      }, 2600)
    );
  } else if (room === 6) {
    // حباب‌های دیگ جادویی
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.75) {
          const f = 180 + Math.random() * 160;
          blip(f, 0.02, 0.09, 'sine');
          setTimeout(() => blip(f * 1.5, 0.012, 0.07, 'sine'), 70);
        }
      }, 1700)
    );
  } else if (room === 7 || room === 11) {
    // تیک‌تاک و چرخ‌دنده‌ها
    timers.push(setInterval(() => blip(room === 7 ? 980 : 420, 0.012, 0.03, 'square'), room === 7 ? 1000 : 620));
  } else if (room === 8) {
    // جرقهٔ جادویی آینه‌ها
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.4) blip(1200 + Math.random() * 600, 0.008, 0.18, 'sine');
      }, 3000)
    );
  } else if (room === 9) {
    // قل‌قل دیگ روی اجاق
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.7) blip(130 + Math.random() * 90, 0.016, 0.1, 'triangle');
      }, 1300)
    );
  } else if (room === 10 || room === 14) {
    // زنگ ستارگان
    timers.push(
      setInterval(() => {
        if (Math.random() < 0.4) blip(880 + Math.random() * 880, 0.006, 0.5, 'sine');
      }, 2400)
    );
  } else if (room === 13) {
    // نت‌های آرام تالار موسیقی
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
