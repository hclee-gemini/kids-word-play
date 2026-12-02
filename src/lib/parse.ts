import { findEmoji } from './emoji';
import type { Word } from './types';
import { uid } from './utils';

// Accepts lines like:
//   apple
//   apple 사과
//   apple - 사과 / apple: 사과 / apple = 사과
//   ice cream 아이스크림
// Entries may be separated by new lines or commas.
const ENTRY = /^([A-Za-z][A-Za-z' .-]*[A-Za-z.]|[A-Za-z])\s*(?:[-:=–]\s*)?(.*)$/;

export interface ParseResult {
  words: Word[];
  skipped: string[];
}

export function parseWordList(input: string, existing: Word[] = []): ParseResult {
  const seen = new Set(existing.map((w) => w.text.toLowerCase()));
  const words: Word[] = [];
  const skipped: string[] = [];

  for (const raw of input.split(/[\n,;]+/)) {
    const entry = raw.trim();
    if (!entry) continue;
    const m = entry.match(ENTRY);
    if (!m) {
      skipped.push(entry);
      continue;
    }
    const text = m[1].replace(/\s+/g, ' ').trim().toLowerCase();
    const meaning = m[2].trim() || undefined;
    if (seen.has(text)) continue;
    seen.add(text);
    words.push({ id: uid(), text, meaning, emoji: findEmoji(text) });
  }
  return { words, skipped };
}
