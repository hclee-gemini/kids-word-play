import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import type { Word } from '../lib/types';
import { shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

const isLetter = (ch: string) => /^[a-z]$/i.test(ch);

function shuffledLetters(chars: string[]) {
  const letters = chars.filter(isLetter).map((ch, id) => ({ id, ch }));
  const shuffled = shuffle(letters);
  if (shuffled.every((tile, i) => tile.ch === letters[i].ch)) {
    const different = shuffled.findIndex((tile) => tile.ch !== shuffled[0].ch);
    if (different > 0) [shuffled[0], shuffled[different]] = [shuffled[different], shuffled[0]];
  }
  return shuffled;
}

export default function TreasureChest({ set, onRestart, hidePictures }: GameProps) {
  const round = useRounds(set.words);

  return (
    <GameFrame title="보물상자" setId={set.id} progress={round.index} total={round.total} finished={round.finished} onRestart={onRestart}>
      {round.current && (
        <TreasureRound key={round.current.id} word={round.current} hidePictures={hidePictures} onNext={round.next} />
      )}
    </GameFrame>
  );
}

function TreasureRound({ word, hidePictures, onNext }: { word: Word; hidePictures: boolean; onNext: () => void }) {
  const chars = Array.from(word.text);
  const letters = chars.filter(isLetter);
  const [tiles] = useState(() => shuffledLetters(chars));
  const [used, setUsed] = useState<number[]>([]);
  const [wrongId, setWrongId] = useState<number>();
  const [misses, setMisses] = useState(0);
  const wrongTimer = useRef<number>();
  const promptTimer = useRef<number>();

  function readWord() {
    window.clearTimeout(promptTimer.current);
    speak(word.text);
  }

  useEffect(() => {
    promptTimer.current = window.setTimeout(() => speak(word.text), 400);
    return () => {
      window.clearTimeout(promptTimer.current);
      window.clearTimeout(wrongTimer.current);
    };
  }, [word.text]);

  const filled = used.length;
  const done = filled === letters.length;
  const expected = letters[filled]?.toLowerCase();
  const hint = misses >= 2
    ? tiles.find(({ id, ch }) => !used.includes(id) && ch.toLowerCase() === expected)?.id
    : undefined;

  function choose(tile: (typeof tiles)[number]) {
    if (done || used.includes(tile.id)) return;
    window.clearTimeout(wrongTimer.current);

    if (tile.ch.toLowerCase() !== expected) {
      sfx.wrong();
      setMisses(misses + 1);
      setWrongId(tile.id);
      wrongTimer.current = window.setTimeout(() => setWrongId(undefined), 400);
      return;
    }

    window.clearTimeout(promptTimer.current);
    setUsed([...used, tile.id]);
    setMisses(0);
    setWrongId(undefined);

    if (filled + 1 === letters.length) {
      sfx.win();
      speak(word.text);
    } else {
      sfx.tap();
      speak(tile.ch.toLowerCase(), { rate: 1 });
    }
  }

  let letterIndex = 0;

  return (
    <div className="treasure-game">
      <div className="treasure-scene">
        <div className="treasure-prompt">
          {!hidePictures && <WordPicture word={word} size="clamp(62px, 16cqw, 110px)" fallback="mystery" />}
          <SpeakButton onClick={readWord} />
        </div>
        <div
          className={`treasure-chest${done ? ' open' : ''}`}
          role="img"
          aria-label={done ? '열린 상자와 보물' : '보물상자'}
          style={{ '--lid-angle': `${-74 * filled / Math.max(1, letters.length)}deg` } as CSSProperties}
        >
          <div className="treasure-light" />
          <div className="treasure-interior" />
          <div className="treasure-lid" />
          {done && (
            <div className="treasure-prizes" aria-hidden="true">
              <span>🪙</span>
              <span>💎</span>
              <span>👑</span>
              <span>💍</span>
              <span>🪙</span>
            </div>
          )}
          <div className="treasure-front"><span className="treasure-lock" /></div>
        </div>
      </div>
      <div className="slots">
        {chars.map((ch, i) => {
          if (!isLetter(ch)) return <span key={i} aria-hidden="true" className="slot-gap">{ch}</span>;
          const pos = letterIndex++;
          return (
            <span key={i} className={`slot${pos < filled ? ' filled' : ''}${pos === filled ? ' next' : ''}`}>
              {pos < filled ? ch : ''}
            </span>
          );
        })}
      </div>
      {done ? (
        <div className="treasure-outcome">
          <span role="status">보물을 찾았어요!</span>
          <button className="btn btn-primary btn-big" onClick={onNext}>다음</button>
        </div>
      ) : (
        <div className="tiles">
          {tiles.map((tile) => {
            const placed = used.includes(tile.id);
            return (
              <button
                key={tile.id}
                className={`tile${placed ? ' used' : ''}${wrongId === tile.id ? ' shake' : ''}${hint === tile.id ? ' hint' : ''}`}
                onClick={() => choose(tile)}
                disabled={placed}
              >
                {tile.ch}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
