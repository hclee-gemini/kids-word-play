import type { Word } from '../lib/types';

const COLORS = ['#ffd6a5', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff', '#fdffb6', '#a0c4ff', '#ffadad'];

function colorFor(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

/**
 * The picture for a word: uploaded photo > emoji > a colorful fallback tile.
 * `size` is a CSS length for the square box.
 * `fallback` decides what a word without a picture shows: the whole word, its first letter,
 * or a "?" (for games where showing letters would give the answer away).
 */
export function WordPicture({ word, size = '8rem', fallback = 'text' }: { word: Word; size?: string; fallback?: 'text' | 'letter' | 'mystery' }) {
  const style = { width: size, height: size } as const;
  if (word.image) {
    return (
      <div className="pic" style={style}>
        <img src={word.image} alt={word.text} draggable={false} />
      </div>
    );
  }
  if (word.emoji) {
    return (
      <div className="pic" style={style} aria-label={word.text}>
        <span className="pic-emoji" style={{ fontSize: `calc(${size} * 0.62)` }}>
          {word.emoji}
        </span>
      </div>
    );
  }
  const longest = Math.max(...word.text.split(' ').map((p) => p.length));
  const scale = fallback === 'text' ? Math.min(0.3, 1.45 / longest) : 0.5;
  return (
    <div className="pic pic-fallback" style={{ ...style, background: colorFor(word.text) }} aria-label={word.text}>
      <span style={{ fontSize: `calc(${size} * ${scale.toFixed(3)})` }}>{fallback === 'text' ? word.text : fallback === 'letter' ? word.text[0].toUpperCase() : '?'}</span>
    </div>
  );
}
