import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';
import { useWordPrompt } from './useWordPrompt';

const MONSTERS = ['skeleton', 'octopus-captain', 'jiangshi', 'vampire', 'mummy', 'golem'];
const FLIGHT_TIME = 380;

interface Shot {
  id: string;
  phase: 'flying' | 'down' | 'miss';
  trajectory: CSSProperties;
}

export default function MonsterSlingshot({ set, onRestart, hidePictures }: GameProps) {
  const rounds = useRounds(set.words);
  const word = rounds.current;
  const { ready, read } = useWordPrompt(word);
  const options = useMemo(() => (word ? shuffle([word, ...pickOthers(set.words, word, 3)]) : []), [word, set.words]);
  const [shot, setShot] = useState<Shot>();
  const [misses, setMisses] = useState(0);
  const [roundId, setRoundId] = useState(word?.id);
  const stage = useRef<HTMLDivElement>(null);
  const launchPoint = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>();

  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setShot(undefined);
    setMisses(0);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fire = (event: MouseEvent<HTMLButtonElement>, id: string) => {
    if (!word || !ready || timer.current !== undefined || !stage.current || !launchPoint.current) return;

    const source = launchPoint.current.getBoundingClientRect();
    const target = event.currentTarget.querySelector('.monster-badge')?.getBoundingClientRect();
    if (!target) return;
    const board = stage.current.getBoundingClientRect();
    const fired: Shot = {
      id,
      phase: 'flying',
      trajectory: {
        left: `${source.x - board.x - stage.current.clientLeft}px`,
        top: `${source.y - board.y - stage.current.clientTop}px`,
        '--pellet-x': `${target.x + target.width / 2 - source.x}px`,
        '--pellet-y': `${target.y + target.height / 2 - source.y}px`,
        '--pellet-time': `${FLIGHT_TIME}ms`,
      } as CSSProperties,
    };
    setShot(fired);
    sfx.slingshot();

    timer.current = window.setTimeout(() => {
      if (id === word.id) {
        setShot({ ...fired, phase: 'down' });
        sfx.correct();
        speak(word.text);
        timer.current = window.setTimeout(() => {
          timer.current = undefined;
          rounds.next();
        }, 1050);
      } else {
        setShot({ ...fired, phase: 'miss' });
        sfx.wrong();
        setMisses((count) => count + 1);
        timer.current = undefined;
      }
    }, FLIGHT_TIME);
  };

  const locked = shot?.phase === 'flying' || shot?.phase === 'down';

  return (
    <GameFrame title="몬스터 새총" setId={set.id} progress={rounds.index} total={rounds.total} finished={rounds.finished} onRestart={onRestart}>
      {word && (
        <div className="monster-game">
          <div className="monster-prompt">
            <SpeakButton onClick={read} label="단어 듣기" />
            <p className="hint">{ready ? '들은 단어를 입은 몬스터를 눌러요' : '소리를 먼저 들어요'}</p>
            {!hidePictures && misses >= 2 && (
              <div className="monster-hint" aria-label="그림 힌트">
                <WordPicture word={word} size="3.25rem" />
              </div>
            )}
          </div>
          <div className="monster-stage" ref={stage}>
            <div className={`monster-hall${shot?.phase === 'down' ? ' advancing' : ''}`} aria-hidden="true" />
            <div className="monster-targets" key={rounds.index}>
              {ready && options.map((option, index) => {
                const phase = shot?.id === option.id ? shot.phase : '';
                return (
                  <button
                    key={option.id}
                    className={`monster-target ${phase}`}
                    style={{ '--run-delay': `${index * 100}ms` } as CSSProperties}
                    aria-label={option.text}
                    disabled={locked}
                    onClick={(event) => fire(event, option.id)}
                  >
                    <div className="monster-approach">
                      <div className="monster-runner">
                        <span className={`monster-art ${MONSTERS[(index + rounds.index) % MONSTERS.length]}`} aria-hidden="true" />
                        <div className="monster-badge">
                          {!hidePictures && (
                            <div className="monster-word-picture" aria-hidden="true">
                              <WordPicture word={option} size="clamp(26px, 5cqw, 37px)" />
                            </div>
                          )}
                          <span className="monster-word">{option.text}</span>
                        </div>
                      </div>
                    </div>
                    {phase === 'down' && <span className="monster-stars" aria-hidden="true">✦ ✧ ✦</span>}
                  </button>
                );
              })}
            </div>
            <div className={`monster-launcher${shot?.phase === 'flying' ? ' firing' : ''}`} aria-hidden="true">
              <span className="monster-fork left" />
              <span className="monster-fork right" />
              <span className="monster-band" />
              <span className="monster-launch-point" ref={launchPoint} />
            </div>
            {shot?.phase === 'flying' && <span className="monster-pellet" style={shot.trajectory} aria-hidden="true" />}
          </div>
          <p className="monster-feedback" role="status">
            {shot?.phase === 'down' && '정답!'}
            {shot?.phase === 'miss' && '다시 골라 봐요'}
          </p>
        </div>
      )}
    </GameFrame>
  );
}
