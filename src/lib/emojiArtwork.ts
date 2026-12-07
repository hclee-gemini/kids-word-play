import catalog from './emoji-artwork.json';
import { findEmoji } from './emoji';
import type { Word } from './types';

const TWEMOJI_URL = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@v17.0.3/assets/svg/';
const OPENMOJI_URL = 'https://cdn.jsdelivr.net/gh/hfg-gmuend/openmoji@17.0.0/color/svg/';

function codeKey(code: string): string {
  return code.toLowerCase().split('-').filter((part) => part !== 'fe0f').join('-');
}

const twemoji = new Map(catalog.twemoji.map((code) => [codeKey(code), code]));
const openmoji = new Map(catalog.openmoji.map((code) => [codeKey(code), code]));
const names = new Map(Object.entries(catalog.names));

function lookupName(text: string): string | undefined {
  const name = text.trim().toLowerCase().replace(/[-_\s]+/g, ' ');
  return names.get(name)
    ?? (name.endsWith('ies') ? names.get(name.slice(0, -3) + 'y') : undefined)
    ?? (name.endsWith('es') ? names.get(name.slice(0, -2)) : undefined)
    ?? (name.endsWith('s') ? names.get(name.slice(0, -1)) : undefined);
}

export function getEmojiArtwork(word: Word): { urls: string[]; customEmoji?: string } {
  const builtIn = findEmoji(word.text);
  const emoji = word.emoji ?? builtIn;
  const code = emoji
    ? Array.from(emoji, (character) => character.codePointAt(0)!.toString(16)).join('-')
    : lookupName(word.text);
  const key = code ? codeKey(code) : '';
  const twemojiFile = twemoji.get(key);
  const openmojiFile = openmoji.get(key);
  const urls = [];
  if (twemojiFile) urls.push(`${TWEMOJI_URL}${twemojiFile}.svg`);
  if (openmojiFile) urls.push(`${OPENMOJI_URL}${openmojiFile}.svg`);
  return { urls, customEmoji: word.emoji !== builtIn ? word.emoji : undefined };
}
