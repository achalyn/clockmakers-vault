// audio.js — procedural WebAudio sound: no files, no network. Clicks, creaks,
// chimes, a heavy unlock clunk and the vault clock's ambient tick.

let ctx = null;
let master = null;
let muted = false;
let tickTimer = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.15, filterFreq = 800, delay = 0, type = 'lowpass' } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click() { tone(1400, 0.05, { type: 'triangle', gain: 0.08 }); noise(0.03, { gain: 0.05, filterFreq: 3000, type: 'highpass' }); },
  hover() { tone(900, 0.03, { type: 'sine', gain: 0.02 }); },
  pickup() { tone(660, 0.12, { type: 'triangle', gain: 0.14 }); tone(990, 0.16, { type: 'triangle', gain: 0.12, delay: 0.07 }); },
  paper() { noise(0.25, { gain: 0.1, filterFreq: 1800, type: 'bandpass' }); },
  drawer() { noise(0.35, { gain: 0.12, filterFreq: 500 }); tone(120, 0.3, { type: 'sawtooth', gain: 0.04, slideTo: 80 }); },
  creak() { tone(180, 0.5, { type: 'sawtooth', gain: 0.05, slideTo: 320 }); tone(90, 0.5, { type: 'triangle', gain: 0.06, slideTo: 140 }); },
  keypad() { tone(1180, 0.07, { type: 'square', gain: 0.05 }); },
  dial() { noise(0.06, { gain: 0.1, filterFreq: 2400, type: 'highpass' }); tone(520, 0.06, { type: 'triangle', gain: 0.08 }); },
  wrong() { tone(196, 0.28, { type: 'square', gain: 0.1 }); tone(185, 0.34, { type: 'square', gain: 0.1, delay: 0.16 }); },
  locked() { noise(0.08, { gain: 0.16, filterFreq: 900 }); tone(140, 0.14, { type: 'triangle', gain: 0.14 }); },
  unlock() {
    noise(0.1, { gain: 0.2, filterFreq: 1600 });
    tone(392, 0.18, { type: 'triangle', gain: 0.16, delay: 0.05 });
    tone(587, 0.24, { type: 'triangle', gain: 0.16, delay: 0.16 });
    tone(784, 0.4, { type: 'sine', gain: 0.14, delay: 0.28 });
  },
  clunk() { tone(72, 0.4, { type: 'sine', gain: 0.35, slideTo: 48 }); noise(0.18, { gain: 0.18, filterFreq: 400 }); },
  chime() { [880, 1108, 1318].forEach((f, i) => tone(f, 0.7, { type: 'sine', gain: 0.1, delay: i * 0.13 })); },
  power() { tone(110, 0.8, { type: 'sawtooth', gain: 0.05, slideTo: 220 }); tone(440, 0.6, { type: 'triangle', gain: 0.1, delay: 0.25 }); },
  wheel() { noise(0.6, { gain: 0.1, filterFreq: 600 }); tone(98, 0.6, { type: 'triangle', gain: 0.12, slideTo: 130 }); },
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.16, delay: i * 0.16 }));
    tone(1318, 1.1, { type: 'sine', gain: 0.14, delay: 0.68 });
  },
  lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.14, delay: i * 0.28 })); },
  hint() { tone(1568, 0.3, { type: 'sine', gain: 0.08 }); tone(2093, 0.4, { type: 'sine', gain: 0.06, delay: 0.1 }); },
};

// The vault clock ticks once a second while you play; faster under a minute.
export function startAmbientTick(getSecondsLeft) {
  stopAmbientTick();
  tickTimer = setInterval(() => {
    if (!ctx || muted) return;
    const left = getSecondsLeft();
    if (left === null) return;
    tone(left < 60 ? 1900 : 1500, 0.03, { type: 'square', gain: left < 60 ? 0.045 : 0.022 });
  }, 1000);
}

export function stopAmbientTick() {
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = null;
}
