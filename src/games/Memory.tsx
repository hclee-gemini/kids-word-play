import { useEffect, useMemo, useRef, useState } from 'react';
import { GameFrame } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { shuffle } from '../lib/utils';
import type { GameProps } from './registry';

interface Card {
  key: string;
  wordId: string;
  kind: 'pic' | 'text';
}

export default function Memory({ set, onRestart }: GameProps) {
  const words = useMemo(() => shuffle(set.words).slice(0, Math.min(6, set.words.length)), [set.words]);
  const cards = useMemo<Card[]>(
    () => shuffle(words.flatMap((w) => [{ key: w.id + 'p', wordId: w.id, kind: 'pic' as const }, { key: w.id + 't', wordId: w.id, kind: 'text' as const }])),
    [words],
  );
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [shake, setShake] = useState<number[]>([]);
  const lock = useRef(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (matched.length !== words.length) return;
    const t = setTimeout(() => setFinished(true), 1200);
    return () => clearTimeout(t);
  }, [matched.length, words.length]);

  const flip = (idx: number) => {
    if (lock.current || open.includes(idx) || matched.includes(cards[idx].wordId)) return;
    sfx.flip();
    const card = cards[idx];
    const w = words.find((x) => x.id === card.wordId)!;
    if (card.kind === 'text') speak(w.text);
    const next = [...open, idx];
    setOpen(next);
    if (next.length < 2) return;

    lock.current = true;
    const [a, b] = next;
    if (cards[a].wordId === cards[b].wordId) {
      setTimeout(() => {
        sfx.correct();
        speak(w.text);
        setMatched((m) => [...m, card.wordId]);
        setOpen([]);
        lock.current = false;
      }, 450);
    } else {
      setTimeout(() => {
        sfx.wrong();
        setShake([a, b]);
      }, 500);
      setTimeout(() => {
        setOpen([]);
        setShake([]);
        lock.current = false;
      }, 1200);
    }
  };

  const cols = cards.length <= 4 ? 2 : cards.length <= 6 ? 3 : 4;

  return (
    <GameFrame title="짝 맞추기" setId={set.id} progress={matched.length} total={words.length} finished={finished} onRestart={onRestart}>
      <div className="memory" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cards.map((c, idx) => {
          const w = words.find((x) => x.id === c.wordId)!;
          const isMatched = matched.includes(c.wordId);
          const isOpen = open.includes(idx) || isMatched;
          return (
            <button
              key={c.key}
              className={`mcard ${isOpen ? 'open' : ''} ${isMatched ? 'matched' : ''} ${shake.includes(idx) ? 'shake' : ''}`}
              onClick={() => flip(idx)}
              aria-label={isOpen ? w.text : '카드'}
            >
              <div className="mcard-inner">
                <div className="mcard-back">?</div>
                <div className="mcard-front">{c.kind === 'pic' ? <WordPicture word={w} size="min(15vh, 13vw)" fallback="letter" /> : <span className="mcard-text">{w.text}</span>}</div>
              </div>
            </button>
          );
        })}
      </div>
    </GameFrame>
  );
}
