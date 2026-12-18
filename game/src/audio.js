// Tiny WebAudio synth: card snaps, suit chimes, hits and a win flourish.
// No audio files, nothing loaded — every sound is made here.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, when = 0, freq = 1800) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

const SUIT_NOTE = { ember: 523.25, tide: 392, thorn: 329.63, star: 659.25 };

export const sfx = {
  draw() { noise(0.09, 0.05, 0, 2600); },
  play(suit) { noise(0.07, 0.09, 0, 1400); tone(SUIT_NOTE[suit] ?? 440, 0.16, 'triangle', 0.1, 0.02); },
  chain(n) { tone(660 + n * 110, 0.2, 'sine', 0.12); tone(990 + n * 110, 0.24, 'sine', 0.08, 0.07); },
  attack() { noise(0.12, 0.1, 0, 700); tone(160, 0.14, 'square', 0.05, 0, -70); },
  hurt() { tone(220, 0.12, 'sawtooth', 0.05, 0, -90); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(784, 0.22, 'sine', 0.08, 0.09); },
  spell() { tone(880, 0.25, 'triangle', 0.09, 0, 420); noise(0.18, 0.04, 0, 3200); },
  error() { tone(185, 0.14, 'square', 0.06); },
  turn() { tone(440, 0.12, 'triangle', 0.08); tone(587, 0.16, 'triangle', 0.08, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, i * 0.15)); },
};
