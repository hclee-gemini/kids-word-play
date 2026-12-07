import { Fragment, useEffect, useMemo, useState } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { shuffle } from '../lib/utils';
import type { GameProps } from './registry';

export default function Memory({ set, onRestart }: GameProps) {
  const words = useMemo(() => shuffle(set.words).slice(0, 6), [set.words]);
  const pictures = useMemo(() => shuffle(words), [words]);
  const [matchedCount, setMatchedCount] = useState(0);
  const [wrongId, setWrongId] = useState<string>();
  const [finished, setFinished] = useState(false);
  const target = words[matchedCount];
  const matchedIds = new Set(words.slice(0, matchedCount).map((word) => word.id));

  useEffect(() => {
    if (target) {
      speak(target.text);
      return;
    }
    const timer = setTimeout(() => setFinished(true), 900);
    return () => clearTimeout(timer);
  }, [target]);

  const choose = (id: string) => {
    if (!target || matchedIds.has(id)) return;

    if (id !== target.id) {
      setWrongId(id);
      sfx.wrong();
      return;
    }

    setWrongId(undefined);
    setMatchedCount(matchedCount + 1);
    sfx.correct();
  };

  return (
    <GameFrame title="짝 맞추기" setId={set.id} progress={matchedCount} total={words.length} finished={finished} onRestart={onRestart}>
      <div className="matching">
        <div className="match-prompt">
          {target && <SpeakButton onClick={() => speak(target.text)} />}
          <p className="hint" role="status">
            {wrongId ? '한 번 더 골라 봐요' : '강조된 단어의 그림을 골라요'}
          </p>
        </div>
        <div className="match-board">
          {words.map((word, index) => {
            const picture = pictures[index];
            const pictureMatched = matchedIds.has(picture.id);
            const wordMatched = index < matchedCount;
            const isCurrent = index === matchedCount;
            return (
              <Fragment key={word.id}>
                <button
                  className={`match-picture ${pictureMatched ? 'matched' : wrongId === picture.id ? 'wrong' : ''}`}
                  onClick={() => choose(picture.id)}
                  disabled={!target || pictureMatched}
                  aria-label={picture.text}
                >
                  <WordPicture word={picture} size="clamp(42px, 7dvh, 72px)" fallback="letter" />
                  {pictureMatched && <span className="match-check" aria-hidden="true">✓</span>}
                </button>
                <div className={`match-word ${wordMatched ? 'matched' : isCurrent ? 'current' : ''}`} aria-current={isCurrent || undefined}>
                  {word.text}
                  {wordMatched && <span className="match-check" aria-hidden="true">✓</span>}
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>
    </GameFrame>
  );
}
