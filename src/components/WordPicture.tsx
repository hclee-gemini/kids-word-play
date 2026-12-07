import { useState, type ReactNode } from 'react';
import { clipartUrl } from '../lib/clipart';
import { getEmojiArtwork } from '../lib/emojiArtwork';
import type { Word } from '../lib/types';

const COLORS = ['#ffd6a5', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff', '#fdffb6', '#a0c4ff', '#ffadad'];

function colorFor(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

function EmojiArtwork({ urls, alt, fallback }: { urls: string[]; alt: string; fallback: ReactNode }) {
  const [index, setIndex] = useState(0);
  const url = urls[index];
  if (!url) return fallback;

  return (
    <img
      className="pic-artwork"
      src={url}
      alt={alt}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setIndex(index + 1)}
    />
  );
}

/** Show a photo, catalog artwork, or a letter tile. First-letter puzzles use a mystery tile. */
export function WordPicture({ word, size = '8rem', fallback = 'letter' }: { word: Word; size?: string; fallback?: 'letter' | 'mystery' }) {
  const style = { width: size, height: size } as const;
  if (word.image) {
    return (
      <div className="pic" style={style}>
        <img src={word.image} alt={word.text} draggable={false} />
      </div>
    );
  }

  const artwork = getEmojiArtwork(word);
  const { customEmoji } = artwork;
  const urls = word.clipartId ? [clipartUrl(word.clipartId), ...artwork.urls] : artwork.urls;
  const tile = customEmoji ? (
    <span className="pic-emoji" style={{ fontSize: `calc(${size} * 0.62)` }}>{customEmoji}</span>
  ) : (
    <span className="pic-fallback" style={{ background: colorFor(word.text), fontSize: `calc(${size} * 0.5)` }}>
      {fallback === 'mystery' ? '?' : word.text.charAt(0).toUpperCase()}
    </span>
  );

  return (
    <div className="pic" style={style} aria-label={word.text}>
      <EmojiArtwork key={urls.join('|')} urls={urls} alt={word.text} fallback={tile} />
    </div>
  );
}
