import { useEffect, useMemo, useState } from 'react';
import { Burst, GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

export default function ListenChoose({ set, onRestart, hidePictures }: GameProps) {
  const r = useRounds(set.words);
  const word = r.current;
  const options = useMemo(() => (word ? shuffle([word, ...pickOthers(set.words, word, 3)]) : []), [word, set.words]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [roundId, setRoundId] = useState(word?.id);
  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setWrong([]);
    setSolved(false);
  }

  useEffect(() => {
    if (!word) return;
    const t = setTimeout(() => speak(word.text), 400);
    return () => clearTimeout(t);
  }, [word]);

  const choose = (id: string) => {
    if (!word || solved) return;
    if (id === word.id) {
      setSolved(true);
      sfx.correct();
      speak(word.text);
      setTimeout(r.next, 1400);
    } else {
      sfx.wrong();
      setWrong((w) => [...w, id]);
    }
  };

  return (
    <GameFrame title="듣고 고르기" setId={set.id} progress={r.index} total={r.total} finished={r.finished} onRestart={onRestart}>
      {word && (
        <div className="listen">
          <div className="prompt">
            <SpeakButton big onClick={() => speak(word.text)} />
            <p className="hint">🔊를 눌러 듣고 {hidePictures ? '단어를' : '그림을'} 골라요</p>
          </div>
          <div className={`choices choices-${options.length}${hidePictures ? ' choices-text' : ''}`}>
            {options.map((o) => {
              const state = solved && o.id === word.id ? 'right' : wrong.includes(o.id) ? 'wrong' : '';
              return (
                <button key={o.id} className={`choice ${state}`} onClick={() => choose(o.id)} disabled={wrong.includes(o.id)}>
                  {hidePictures && <span className="choice-label">{o.text}</span>}
                  {!hidePictures && <WordPicture word={o} size="min(26vh, 20cqw)" />}
                  {solved && o.id === word.id && (
                    <>
                      {!hidePictures && <span className="choice-label">{o.text}</span>}
                      <Burst />
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </GameFrame>
  );
}
