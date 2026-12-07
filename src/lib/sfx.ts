// Tiny synthesized sound effects (no audio files needed).
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  correct() {
    tone(660, 0, 0.15, 'triangle');
    tone(880, 0.1, 0.25, 'triangle');
  },
  wrong() {
    tone(220, 0, 0.18, 'sine', 0.12);
    tone(180, 0.12, 0.22, 'sine', 0.12);
  },
  tap() {
    tone(520, 0, 0.08, 'sine', 0.1);
  },
  cannon() {
    tone(310, 0, 0.08, 'triangle', 0.12);
    tone(115, 0.03, 0.18, 'sine', 0.12);
  },
  slice() {
    tone(780, 0, 0.08, 'triangle', 0.12);
    tone(960, 0.06, 0.16, 'triangle', 0.14);
  },
  flip() {
    tone(440, 0, 0.06, 'triangle', 0.08);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle'));
  },
};
