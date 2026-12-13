// Zero-asset Web Audio synthesizer: every sound is a few oscillators and a noise burst.
// The context is created lazily on the first user gesture; M toggles mute.

let ctx = null;
let muted = false;

let master = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.1, 760); },
  hit() { noise(0.12, 0.14); tone(160, 0.14, 'square', 0.08, 70); },
  burn() { noise(0.25, 0.07); tone(300, 0.2, 'sawtooth', 0.04, 90); },
  block() { tone(240, 0.1, 'triangle', 0.1); tone(360, 0.12, 'triangle', 0.06, null, 0.03); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.1, 90); },
  turn() { tone(440, 0.07, 'sine', 0.07); tone(660, 0.09, 'sine', 0.07, null, 0.06); },
  coin() { tone(990, 0.08, 'square', 0.05); tone(1320, 0.12, 'square', 0.05, null, 0.05); },
  relic() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, null, i * 0.07)); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.1)); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.26, 'sawtooth', 0.07, null, i * 0.12)); },
  click() { tone(700, 0.04, 'sine', 0.05); },
};
