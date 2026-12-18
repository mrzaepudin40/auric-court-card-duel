// Synthesised WebAudio sounds: card snaps, clashes, harmony chimes, win fanfare. No audio files.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.15, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noiseBurst(dur = 0.12, gain = 0.1, when = 0) {
  if (muted) return;
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + when;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const g = ac.createGain(); g.gain.value = gain;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}
export const sounds = {
  deal() { noiseBurst(0.08, 0.06); tone(520, 0.07, 'triangle', 0.05); },
  play() { noiseBurst(0.1, 0.12); tone(330, 0.12, 'triangle', 0.1, 0, 660); },
  select() { tone(740, 0.06, 'sine', 0.06); },
  attack() { noiseBurst(0.16, 0.16); tone(160, 0.2, 'sawtooth', 0.08, 0, 70); },
  hurt() { tone(220, 0.18, 'square', 0.07, 0, 110); },
  harmony(level = 1) { [523, 659, 784, 1047].slice(0, 2 + level).forEach((f, i) => tone(f, 0.22, 'sine', 0.1, i * 0.07)); },
  error() { tone(180, 0.14, 'square', 0.06); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(660, 0.12, 'triangle', 0.07, 0.09); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, i * 0.13)); noiseBurst(0.5, 0.05, 0.2); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'sine', 0.11, i * 0.17)); },
};
