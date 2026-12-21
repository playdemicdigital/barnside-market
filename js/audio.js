// Tiny synthesised sound effects (no audio files). The context starts on the first tap.
let ctx = null;
let muted = false;

export const audio = {
  unlock() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch { /* no audio available: the game stays silent */ }
  },
  get muted() { return muted; },
  set muted(v) { muted = !!v; },
};

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

// Background music: one looping track, streamed. It can only start after a tap.
let track = null, musicOn = true;
export const bgm = {
  get on() { return musicOn; },
  set on(v) { musicOn = !!v; },
  play() {
    if (!musicOn) return;
    try {
      if (!track) { track = new Audio('audio/bgm.mp3'); track.loop = true; track.volume = 0.35; }
      const p = track.play();
      if (p && p.catch) p.catch(() => { /* blocked until the next tap */ });
    } catch { /* no audio available */ }
  },
  pause() { if (track) track.pause(); },
  get playing() { return !!track && !track.paused; },
};

export const sfx = {
  pick(n = 0) { tone(430 + Math.min(n, 14) * 38, 0.08, 'triangle', 0.11, 180); },
  drop() { tone(330, 0.07, 'triangle', 0.1, -110); },
  coin() { tone(1250, 0.05, 'square', 0.035); tone(1660, 0.09, 'square', 0.035, 0, 0.045); },
  sale() { tone(880, 0.07, 'triangle', 0.1); tone(1320, 0.14, 'triangle', 0.1, 0, 0.07); },
  pay() { tone(760, 0.03, 'square', 0.025, 120); },
  full() { tone(190, 0.13, 'sawtooth', 0.05, -40); },
  goal() { [659, 880, 1175].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.09)); },
  build() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, 0, i * 0.075)); },
};
