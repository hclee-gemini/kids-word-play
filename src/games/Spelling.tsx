import { useEffect, useMemo, useState } from 'react';
import { Burst, GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

interface Tile {
  id: number;
  ch: string;
}

const isLetter = (c: string) => /[a-z]/.test(c);

export default function Spelling({ set, onRestart, hidePictures }: GameProps) {
  const r = useRounds(set.words);
  const word = r.current;
  const chars = useMemo(() => (word ? word.text.split('') : []), [word]);
  const letterPositions = useMemo(() => chars.map((c, i) => (isLetter(c) ? i : -1)).filter((i) => i >= 0), [chars]);
  const tiles = useMemo<Tile[]>(() => {
    const t = letterPositions.map((p, id) => ({ id, ch: chars[p] }));
    let s = shuffle(t);
    // Avoid presenting the tiles already in the right order.
    for (let k = 0; k < 5 && t.length > 1 && s.every((x, i) => x.ch === t[i].ch); k++) s = shuffle(t);
    return s;
  }, [chars, letterPositions]);

  const [filled, setFilled] = useState(0); // how many letters placed
  const [used, setUsed] = useState<number[]>([]);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [roundId, setRoundId] = useState(word?.id);
  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setFilled(0);
    setUsed([]);
    setMisses(0);
  }

  useEffect(() => {
    if (!word) return;
    const t = setTimeout(() => speak(word.text), 400);
    return () => clearTimeout(t);
  }, [word]);

  const done = word !== undefined && filled === letterPositions.length;
  const expected = done ? null : chars[letterPositions[filled]];

  const tap = (tile: Tile) => {
    if (!word || done || used.includes(tile.id)) return;
    if (tile.ch === expected) {
      const nextFilled = filled + 1;
      setUsed((u) => [...u, tile.id]);
      setFilled(nextFilled);
      setMisses(0);
      if (nextFilled === letterPositions.length) {
        sfx.correct();
        setTimeout(() => speak(word.text), 200);
        setTimeout(r.next, 1800);
      } else {
        sfx.tap();
        speak(tile.ch, { rate: 1 });
      }
    } else {
      sfx.wrong();
      setShakeId(tile.id);
      setMisses((m) => m + 1);
      setTimeout(() => setShakeId(null), 450);
    }
  };

  // After two misses, gently highlight a tile with the expected letter.
  const hintId = misses >= 2 ? tiles.find((t) => !used.includes(t.id) && t.ch === expected)?.id : undefined;

  return (
    <GameFrame title="철자 퍼즐" setId={set.id} progress={r.index} total={r.total} finished={r.finished} onRestart={onRestart}>
      {word && (
        <div className="spell">
          <div className="spell-top">
            {!hidePictures && <WordPicture word={word} size="min(26vh, 26cqw)" fallback="letter" />}
            <SpeakButton onClick={() => speak(word.text)} />
          </div>
          <div className="slots">
            {chars.map((c, i) => {
              if (!isLetter(c)) return <span key={i} className="slot-gap" />;
              const pos = letterPositions.indexOf(i);
              const isFilled = pos < filled;
              return (
                <span key={i} className={`slot ${isFilled ? 'filled' : ''} ${pos === filled ? 'next' : ''}`}>
                  {isFilled ? c : ''}
                </span>
              );
            })}
            {done && <Burst />}
          </div>
          <div className="tiles">
            {tiles.map((t) => (
              <button
                key={t.id}
                className={`tile ${used.includes(t.id) ? 'used' : ''} ${shakeId === t.id ? 'shake' : ''} ${hintId === t.id ? 'hint' : ''}`}
                onClick={() => tap(t)}
                disabled={used.includes(t.id)}
              >
                {t.ch}
              </button>
            ))}
          </div>
        </div>
      )}
    </GameFrame>
  );
}
