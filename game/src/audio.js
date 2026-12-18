// Synthesized WebAudio SFX — no audio files, fully offline.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}
export const sfx = {
  play()    { noise(0.14, 0.10, 1600); tone(520, 0.1, 'triangle', 0.06, 240); },
  hit()     { noise(0.12, 0.18, 420); tone(140, 0.16, 'square', 0.10, -70); },
  bigHit()  { noise(0.28, 0.24, 300); tone(90, 0.34, 'square', 0.16, -45); tone(55, 0.4, 'sine', 0.2, -20); },
  block()   { tone(880, 0.12, 'triangle', 0.12, -300); noise(0.08, 0.07, 2400); },
  burn()    { noise(0.3, 0.12, 700); tone(220, 0.25, 'sawtooth', 0.05, 160); },
  heal()    { tone(523, 0.18, 'sine', 0.12); tone(784, 0.24, 'sine', 0.12, 0, 0.1); },
  coin()    { tone(988, 0.09, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, 0, 0.07); },
  draw()    { noise(0.07, 0.05, 2600); },
  hurt()    { tone(200, 0.2, 'sawtooth', 0.13, -110); noise(0.15, 0.12, 500); },
  trinity() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, 0, i * 0.07)); },
  death()   { tone(330, 0.5, 'sawtooth', 0.12, -260); noise(0.45, 0.14, 350); },
  victory() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.15, 0, i * 0.13)); },
  defeat()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, 0, i * 0.18)); },
  click()   { tone(660, 0.06, 'triangle', 0.08); },
  denied()  { tone(180, 0.14, 'square', 0.09, -40); },
};
