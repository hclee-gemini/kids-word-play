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

function noise(duration: number, cutoff: number, gain: number, type: BiquadFilterType) {
  const a = audio();
  if (!a) return;
  const length = Math.ceil(a.sampleRate * duration);
  const buffer = a.createBuffer(1, length, a.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;

  const source = a.createBufferSource();
  const filter = a.createBiquadFilter();
  const envelope = a.createGain();
  const time = a.currentTime;
  source.buffer = buffer;
  filter.type = type;
  filter.frequency.value = cutoff;
  envelope.gain.setValueAtTime(gain, time);
  envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
  source.connect(filter).connect(envelope).connect(a.destination);
  source.start();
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
    noise(0.25, 640, 0.32, 'lowpass');
    tone(94, 0, 0.28, 'triangle', 0.17);
    tone(170, 0, 0.09, 'sine', 0.11);
  },
  splash() {
    noise(0.36, 1050, 0.19, 'bandpass');
    tone(390, 0.09, 0.12, 'sine', 0.07);
    tone(540, 0.16, 0.1, 'sine', 0.05);
  },
  slingshot() {
    tone(330, 0, 0.1, 'triangle', 0.13);
    tone(550, 0.055, 0.13, 'sine', 0.08);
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
