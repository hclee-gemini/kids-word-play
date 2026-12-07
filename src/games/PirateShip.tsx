import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Burst, GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

interface Shot {
  id: string;
  phase: 'flying' | 'hit' | 'miss';
  path: CSSProperties;
}

export default function PirateShip({ set, onRestart, hidePictures }: GameProps) {
  const rounds = useRounds(set.words);
  const word = rounds.current;
  const options = useMemo(() => (word ? shuffle([word, ...pickOthers(set.words, word, 3)]) : []), [word, set.words]);
  const [shot, setShot] = useState<Shot>();
  const [misses, setMisses] = useState(0);
  const [roundId, setRoundId] = useState(word?.id);
  const scene = useRef<HTMLDivElement>(null);
  const cannon = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>();

  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setShot(undefined);
    setMisses(0);
  }

  useEffect(() => {
    if (!word) return;
    const speechTimer = window.setTimeout(() => speak(word.text), 400);
    return () => window.clearTimeout(speechTimer);
  }, [word]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fire = (event: MouseEvent<HTMLButtonElement>, id: string) => {
    if (timer.current !== undefined || !word || !scene.current || !cannon.current) return;

    const origin = cannon.current.getBoundingClientRect();
    const target = event.currentTarget.getBoundingClientRect();
    const board = scene.current.getBoundingClientRect();
    const fired: Shot = {
      id,
      phase: 'flying',
      path: {
        left: `${origin.left + origin.width / 2 - board.left - scene.current.clientLeft}px`,
        top: `${origin.top + origin.height / 2 - board.top - scene.current.clientTop}px`,
        '--shot-x': `${target.left + target.width / 2 - origin.left - origin.width / 2}px`,
        '--shot-y': `${target.top + target.height / 2 - origin.top - origin.height / 2}px`,
      } as CSSProperties,
    };
    setShot(fired);
    sfx.cannon();

    timer.current = window.setTimeout(() => {
      if (id === word.id) {
        setShot({ ...fired, phase: 'hit' });
        sfx.correct();
        speak(word.text);
        timer.current = window.setTimeout(() => {
          timer.current = undefined;
          rounds.next();
        }, 950);
      } else {
        setShot({ ...fired, phase: 'miss' });
        setMisses((count) => count + 1);
        sfx.wrong();
        timer.current = undefined;
      }
    }, 420);
  };

  const locked = shot?.phase === 'flying' || shot?.phase === 'hit';
  const progress = `${(rounds.index / Math.max(1, rounds.total - 1)) * 90}%`;

  return (
    <GameFrame title="해적선 대포" setId={set.id} progress={rounds.index} total={rounds.total} finished={rounds.finished} onRestart={onRestart}>
      {word && (
        <div className="pirate-game">
          <div className="pirate-prompt">
            <SpeakButton onClick={() => speak(word.text)} label="단어 듣기" />
            <p className="hint">소리를 듣고 같은 단어를 눌러요</p>
            {!hidePictures && misses >= 2 && (
              <div className="pirate-hint" aria-label="그림 힌트">
                <WordPicture word={word} size="3.25rem" fallback="letter" />
              </div>
            )}
          </div>
          <div className="pirate-sea" ref={scene} style={{ '--ship-progress': progress } as CSSProperties}>
            <div className="pirate-waves" aria-hidden="true" />
            <div className="pirate-targets">
              {options.map((option) => {
                const phase = shot?.id === option.id ? shot.phase : '';
                return (
                  <button
                    key={option.id}
                    className={`pirate-target ${phase}`}
                    disabled={locked}
                    onClick={(event) => fire(event, option.id)}
                  >
                    <span className="pirate-word">{option.text}</span>
                    {phase === 'hit' && <span className="pirate-hit" aria-hidden="true">✓</span>}
                    {phase === 'hit' && <Burst />}
                  </button>
                );
              })}
            </div>
            <div className="pirate-course" aria-hidden="true">
              <div className={`pirate-ship ${shot?.phase === 'flying' ? 'firing' : ''}`}>
                <span className="pirate-wake" />
                <span className="pirate-mast" />
                <span className="pirate-flag">★</span>
                <span className="pirate-sail" />
                <span className="pirate-jib" />
                <span className="pirate-hull" />
                <span className="pirate-cannon" ref={cannon} />
              </div>
            </div>
            {shot?.phase === 'flying' && <span className="pirate-shot" style={shot.path} aria-hidden="true" />}
          </div>
          <p className="pirate-feedback" role="status">
            {shot?.phase === 'hit' && '명중!'}
            {shot?.phase === 'miss' && '다시 골라 봐요'}
          </p>
        </div>
      )}
    </GameFrame>
  );
}
