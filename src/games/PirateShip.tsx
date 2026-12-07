import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

const SUB_COLORS = ['#f6a04e', '#e9c04f', '#79cbbf', '#c0a3f2'];
const SHOT_TIME = 480;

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
  const [surfaced, setSurfaced] = useState(false);
  const [roundId, setRoundId] = useState(word?.id);
  const scene = useRef<HTMLDivElement>(null);
  const cannon = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>();
  const autoSpeech = useRef<number>();
  const speechTimeout = useRef<number>();
  const speechRun = useRef(0);

  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setShot(undefined);
    setMisses(0);
    setSurfaced(false);
  }

  const read = useCallback(() => {
    if (!word) return;
    window.clearTimeout(autoSpeech.current);
    window.clearTimeout(speechTimeout.current);
    const run = ++speechRun.current;
    const surface = () => {
      if (run !== speechRun.current) return;
      window.clearTimeout(speechTimeout.current);
      setSurfaced(true);
    };
    const limit = Math.max(3000, Math.min(10000, word.text.length * 220 + 1200));
    speechTimeout.current = window.setTimeout(surface, limit);
    speak(word.text, { onSettled: surface });
  }, [word]);

  useEffect(() => {
    autoSpeech.current = window.setTimeout(read, 400);
    return () => {
      speechRun.current++;
      window.clearTimeout(autoSpeech.current);
      window.clearTimeout(speechTimeout.current);
    };
  }, [read]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fire = (event: MouseEvent<HTMLButtonElement>, id: string) => {
    if (timer.current !== undefined || !surfaced || !word || !scene.current || !cannon.current) return;

    const origin = cannon.current.getBoundingClientRect();
    const target = event.currentTarget.getBoundingClientRect();
    const board = scene.current.getBoundingClientRect();
    const fired: Shot = {
      id,
      phase: 'flying',
      path: {
        left: `${origin.left + origin.width * 0.85 - board.left - scene.current.clientLeft}px`,
        top: `${origin.top + origin.height * 0.3 - board.top - scene.current.clientTop}px`,
        '--shot-x': `${target.left + target.width / 2 - origin.left - origin.width * 0.85}px`,
        '--shot-y': `${target.top + target.height / 2 - origin.top - origin.height * 0.3}px`,
      } as CSSProperties,
    };
    setShot(fired);
    sfx.cannon();

    timer.current = window.setTimeout(() => {
      if (id === word.id) {
        setShot({ ...fired, phase: 'hit' });
        sfx.splash();
        sfx.correct();
        speak(word.text);
        timer.current = window.setTimeout(() => {
          timer.current = undefined;
          rounds.next();
        }, 1200);
      } else {
        setShot({ ...fired, phase: 'miss' });
        setMisses((count) => count + 1);
        sfx.wrong();
        timer.current = undefined;
      }
    }, SHOT_TIME);
  };

  const locked = shot?.phase === 'flying' || shot?.phase === 'hit';
  const progress = `${(rounds.index / Math.max(1, rounds.total - 1)) * 90}%`;

  return (
    <GameFrame title="해적선 대포" setId={set.id} progress={rounds.index} total={rounds.total} finished={rounds.finished} onRestart={onRestart}>
      {word && (
        <div className="pirate-game">
          <div className="pirate-prompt">
            <SpeakButton onClick={read} label="단어 듣기" />
            <p className="hint">{surfaced ? '들은 단어의 잠수함을 눌러요' : '소리를 먼저 들어요'}</p>
            {!hidePictures && misses >= 2 && (
              <div className="pirate-hint" aria-label="그림 힌트">
                <WordPicture word={word} size="3.25rem" fallback="letter" />
              </div>
            )}
          </div>
          <div className="pirate-sea" ref={scene} style={{ '--ship-progress': progress } as CSSProperties}>
            <div className="pirate-scenery" aria-hidden="true">
              <div className="pirate-clouds" />
              <div className="pirate-islands" />
              <div className="pirate-waves" />
            </div>
            <div className="pirate-targets">
              {surfaced && options.map((option, index) => {
                const phase = shot?.id === option.id ? shot.phase : '';
                return (
                  <button
                    key={option.id}
                    className={`pirate-target ${phase}`}
                    style={{ '--sub-color': SUB_COLORS[index], '--surface-delay': `${70 * index}ms` } as CSSProperties}
                    disabled={locked}
                    onClick={(event) => fire(event, option.id)}
                  >
                    <span className="pirate-surface">
                      <span className="pirate-sub">
                        <span className="pirate-word">{option.text}</span>
                      </span>
                    </span>
                    {phase === 'hit' && (
                      <>
                        <span className="pirate-splash" aria-hidden="true"><span /><span /><span /></span>
                        <span className="pirate-hit" aria-hidden="true">✓</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="pirate-course" aria-hidden="true">
              <div className="pirate-ship">
                <div className="pirate-vessel">
                  <span className="pirate-wake" />
                  <span className="pirate-mast" />
                  <span className="pirate-flag">★</span>
                  <span className="pirate-sail" />
                  <span className="pirate-jib" />
                  <span className="pirate-hull" />
                  <span className="pirate-cannon" ref={cannon} />
                </div>
              </div>
            </div>
            {shot?.phase === 'flying' && (
              <div className="pirate-fire" style={shot.path} aria-hidden="true">
                <span className="pirate-muzzle-flash" />
                <span className="pirate-shot" />
              </div>
            )}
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
