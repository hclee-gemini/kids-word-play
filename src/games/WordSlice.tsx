import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import type { Word } from '../lib/types';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

const CARD_COLORS = ['#d4f5cc', '#ffe8a9', '#ffc8be', '#cfe5ff'];

export default function WordSlice({ set, onRestart, hidePictures }: GameProps) {
  const rounds = useRounds(set.words);
  const word = rounds.current;
  return (
    <GameFrame title="낱말 베기" setId={set.id} progress={rounds.index} total={rounds.total} finished={rounds.finished} onRestart={onRestart}>
      {word && <SliceRound key={rounds.index} word={word} words={set.words} autoRead={rounds.index > 0} hidePictures={hidePictures} onNext={rounds.next} />}
    </GameFrame>
  );
}

function SliceRound({ word, words, autoRead, hidePictures, onNext }: { word: Word; words: Word[]; autoRead: boolean; hidePictures: boolean; onNext: () => void }) {
  const options = useMemo(() => shuffle([word, ...pickOthers(words, word, 3)]), [word, words]);
  const [dealt, setDealt] = useState(false);
  const [selection, setSelection] = useState<string>();
  const [misses, setMisses] = useState(0);
  const speechRun = useRef(0);
  const speechTimeout = useRef<number>();
  const nextTimer = useRef<number>();
  const hasSpoken = useRef(false);
  const solved = selection === word.id;

  const read = useCallback(() => {
    hasSpoken.current = true;
    window.clearTimeout(speechTimeout.current);
    const run = ++speechRun.current;
    const deal = () => {
      if (run !== speechRun.current) return;
      window.clearTimeout(speechTimeout.current);
      setDealt(true);
    };

    // Some mobile speech engines do not emit a completion event.
    const limit = Math.max(3500, Math.min(10000, word.text.length * 220 + 1200));
    speechTimeout.current = window.setTimeout(deal, limit);
    speak(word.text, { onSettled: deal });
  }, [word.text]);

  useEffect(() => {
    const automatic = autoRead ? window.setTimeout(() => { if (!hasSpoken.current) read(); }, 250) : undefined;
    return () => {
      speechRun.current++;
      window.clearTimeout(automatic);
      window.clearTimeout(speechTimeout.current);
      window.clearTimeout(nextTimer.current);
    };
  }, [autoRead, read]);

  const choose = (id: string) => {
    if (nextTimer.current !== undefined) return;
    setSelection(id);
    if (id === word.id) {
      sfx.slice();
      speak(word.text);
      nextTimer.current = window.setTimeout(onNext, 1100);
    } else {
      setMisses((count) => count + 1);
      sfx.wrong();
    }
  };

  return (
    <div className="slice-game">
      <div className="slice-prompt">
        <SpeakButton onClick={dealt ? () => speak(word.text) : read} label={dealt ? '다시 듣기' : '단어 듣고 시작'} />
        <p className="hint">{dealt ? '들은 단어의 카드를 눌러요' : '소리를 먼저 들어요'}</p>
        {!hidePictures && misses >= 2 && (
          <div className="slice-hint" aria-label="그림 힌트">
            <WordPicture word={word} size="3rem" />
          </div>
        )}
      </div>
      <div className="slice-board">
        {dealt && options.map((option, index) => {
          const selected = selection === option.id;
          const cut = selected && solved;
          return (
            <div
              key={option.id}
              className="slice-card"
              style={{ '--slice-color': CARD_COLORS[index], '--drop-delay': `${index * 70}ms` } as CSSProperties}
            >
              <button
                className={`slice-target ${cut ? 'cut' : selected ? 'miss' : ''}`}
                aria-label={option.text}
                disabled={solved}
                onClick={() => choose(option.id)}
              >
                <SliceFace word={option} hidePictures={hidePictures} />
              </button>
              {cut && (
                <div className="slice-effect" aria-hidden="true">
                  <div className="slice-piece slice-piece-top"><SliceFace word={option} hidePictures={hidePictures} /></div>
                  <div className="slice-piece slice-piece-bottom"><SliceFace word={option} hidePictures={hidePictures} /></div>
                  <span className="slice-streak" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="slice-feedback" role="status">
        {solved ? '정답!' : selection ? '다시 골라 봐요' : ''}
      </p>
    </div>
  );
}

function SliceFace({ word, hidePictures }: { word: Word; hidePictures: boolean }) {
  return (
    <div className="slice-face">
      {!hidePictures && <WordPicture word={word} size="clamp(48px, 15cqw, 76px)" />}
      <span className="slice-word">{word.text}</span>
    </div>
  );
}
