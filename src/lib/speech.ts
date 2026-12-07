// Pronunciation via the browser's built-in speech synthesis (free, offline-capable).
// Later this can be swapped for Cloudflare Workers AI TTS without touching the games.

let voice: SpeechSynthesisVoice | null = null;

const PREFERRED = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Karen', 'Moira'];

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!voices.length) return;
  voice =
    PREFERRED.map((name) => voices.find((v) => v.name.includes(name))).find(Boolean) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices[0];
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(text: string, opts: { rate?: number; onSettled?: () => void } = {}): void {
  if (!speechSupported()) {
    opts.onSettled?.();
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-US';
  u.rate = opts.rate ?? 0.8;
  u.pitch = 1.1;
  if (opts.onSettled) {
    u.onend = opts.onSettled;
    u.onerror = opts.onSettled;
  }
  speechSynthesis.speak(u);
}

/** Speak each letter, then the whole word: "c, a, t ... cat" */
export function spell(text: string): void {
  const letters = text.replace(/[^a-z]/gi, '').split('').join(', ');
  speak(`${letters}. ${text}`, { rate: 0.7 });
}
