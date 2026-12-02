// Sunglow Hollow — tiny WebAudio sounds, no audio files at all.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'plant': blip(320, 0.12, 'triangle'); blip(480, 0.1, 'triangle', 0.08, 0.06); break;
    case 'water': blip(900, 0.08, 'sine', 0.07); blip(700, 0.09, 'sine', 0.07, 0.07); blip(520, 0.12, 'sine', 0.07, 0.14); break;
    case 'harvest': blip(523, 0.1, 'triangle'); blip(659, 0.1, 'triangle', 0.1, 0.08); blip(784, 0.16, 'triangle', 0.1, 0.16); break;
    case 'weed': blip(220, 0.1, 'sawtooth', 0.05); break;
    case 'compost': blip(180, 0.14, 'triangle', 0.1); break;
    case 'buy': blip(880, 0.07, 'square', 0.05); blip(1174, 0.1, 'square', 0.05, 0.06); break;
    case 'sell': blip(784, 0.09, 'triangle'); blip(988, 0.09, 'triangle', 0.1, 0.07); blip(1318, 0.18, 'triangle', 0.1, 0.14); break;
    case 'refill': blip(600, 0.1, 'sine', 0.08); blip(800, 0.14, 'sine', 0.08, 0.09); break;
    case 'day': blip(392, 0.12, 'triangle'); blip(523, 0.18, 'triangle', 0.1, 0.1); break;
    case 'yearend': [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.2, 'triangle', 0.1, i * 0.12)); break;
    case 'error': blip(160, 0.15, 'square', 0.06); break;
    default: break;
  }
}
