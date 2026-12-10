// Pronunciation runs on the browser's speech engine, independently of game effects.
type PlaybackIssue = 'blocked' | 'unavailable' | null;

interface SpeechOptions {
  rate?: number;
  onSettled?: () => void;
}

const START_TIMEOUT = 1250;
const CANCEL_DELAY = 80;
const LANGUAGE = 'en-US';
const listeners = new Set<() => void>();
let issue: PlaybackIssue = null;
let cancelCurrent: (() => boolean) | undefined;
let preferredVoice: { uri: string } | 'platform' | undefined;

export function subscribeToPlaybackIssue(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getPlaybackIssue(): PlaybackIssue {
  return issue;
}

function report(next: PlaybackIssue) {
  if (issue === next) return;
  issue = next;
  listeners.forEach((listener) => listener());
}

function englishVoices(engine: SpeechSynthesis): SpeechSynthesisVoice[] {
  const voices = engine.getVoices().filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang));
  const us = (voice: SpeechSynthesisVoice) => /^en[-_]us$/i.test(voice.lang);
  return voices.sort((a, b) =>
    Number(b.localService) - Number(a.localService) ||
    Number(us(b)) - Number(us(a)) ||
    Number(b.default) - Number(a.default),
  );
}

export function speak(text: string, { rate = 0.8, onSettled }: SpeechOptions = {}): void {
  const replacing = cancelCurrent?.() ?? false;
  const engine = window.speechSynthesis;
  report(null);

  if (!engine || !window.SpeechSynthesisUtterance) {
    report('unavailable');
    onSettled?.();
    return;
  }

  // Keep the active utterance alive and disconnect any callbacks from canceled attempts.
  let utterance: SpeechSynthesisUtterance | undefined;
  let deadline: number | undefined;
  let stopped = false;
  let firstVoice: SpeechSynthesisVoice | undefined;

  const clearAttempt = () => {
    window.clearTimeout(deadline);
    deadline = undefined;
    if (utterance) utterance.onstart = utterance.onend = utterance.onerror = null;
    utterance = undefined;
  };

  const finish = (failure: PlaybackIssue) => {
    stopped = true;
    clearAttempt();
    cancelCurrent = undefined;
    report(failure);
    onSettled?.();
  };

  cancelCurrent = () => {
    const queued = deadline !== undefined || utterance !== undefined;
    stopped = true;
    clearAttempt();
    return queued;
  };

  const play = (retry: boolean) => {
    if (stopped) return;

    const fail = (failure: PlaybackIssue) => {
      clearAttempt();
      if (failure === 'blocked' || retry) {
        engine.cancel();
        finish(failure);
        return;
      }
      engine.cancel();
      // Some Android engines drop a new utterance while cancellation is still being processed.
      deadline = window.setTimeout(() => play(true), CANCEL_DELAY);
    };

    try {
      const voices = englishVoices(engine);
      if (!retry && preferredVoice !== 'platform') {
        const uri = preferredVoice?.uri;
        firstVoice = voices.find((voice) => voice.voiceURI === uri) ?? voices.find((voice) => voice.localService);
      }
      const voice = retry ? (firstVoice ? undefined : voices[0]) : firstVoice;
      const next = new SpeechSynthesisUtterance(text);
      if (voice) next.voice = voice;
      next.lang = voice?.lang ?? LANGUAGE;
      next.rate = rate;
      next.pitch = 1.1;
      utterance = next;

      next.onstart = () => {
        if (utterance !== next) return;
        window.clearTimeout(deadline);
        const limit = Math.max(4500, Math.min(30000, (text.length * 300) / rate + 1800));
        deadline = window.setTimeout(() => fail('unavailable'), limit);
      };
      next.onend = () => {
        if (utterance !== next) return;
        if (retry) preferredVoice = voice ? { uri: voice.voiceURI } : 'platform';
        finish(null);
      };
      next.onerror = ({ error }) => {
        if (utterance === next) fail(error === 'not-allowed' ? 'blocked' : 'unavailable');
      };

      if (engine.paused) engine.resume();
      deadline = window.setTimeout(() => fail('unavailable'), START_TIMEOUT);
      engine.speak(next);
    } catch {
      fail('unavailable');
    }
  };

  const busy = replacing || engine.speaking || engine.pending;
  if (busy) {
    engine.cancel();
    deadline = window.setTimeout(() => play(false), CANCEL_DELAY);
  } else {
    // An idle engine can start inside the tap event, preserving browser activation.
    play(false);
  }
}

/** Speak each letter, then the whole word: "c, a, t ... cat" */
export function spell(text: string): void {
  const letters = text.replace(/[^a-z]/gi, '').split('').join(', ');
  speak(`${letters}. ${text}`, { rate: 0.7 });
}
