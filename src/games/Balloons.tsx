import { useEffect, useMemo, useState } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

const BALLOON_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac'];

export default function Balloons({ set, onRestart }: GameProps) {
  const r = useRounds(set.words);
  const word = r.current;
  const options = useMemo(() => (word ? shuffle([word, ...pickOthers(set.words, word, 3)]) : []), [word, set.words]);
  const colors = useMemo(() => shuffle(BALLOON_COLORS), [word]);
  const [popped, setPopped] = useState<string | null>(null);
  const [wobble, setWobble] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [roundId, setRoundId] = useState(word?.id);
  if (roundId !== word?.id) {
    setRoundId(word?.id);
    setPopped(null);
    setMisses(0);
  }

  useEffect(() => {
    if (!word) return;
    const t = setTimeout(() => speak(word.text), 400);
    return () => clearTimeout(t);
  }, [word]);

  const tap = (id: string) => {
    if (!word || popped) return;
    if (id === word.id) {
      setPopped(id);
      sfx.pop();
      setTimeout(() => {
        sfx.correct();
        speak(word.text);
      }, 150);
      setTimeout(r.next, 1500);
    } else {
      sfx.wrong();
      setWobble(id);
      setMisses((m) => m + 1);
      setTimeout(() => setWobble(null), 500);
    }
  };

  return (
    <GameFrame title="풍선 터뜨리기" setId={set.id} progress={r.index} total={r.total} finished={r.finished} onRestart={onRestart}>
      {word && (
        <div className="balloons">
          <div className="prompt">
            <SpeakButton big onClick={() => speak(word.text)} />
            <p className="hint">🔊를 눌러 듣고 풍선을 터뜨려요</p>
            {misses >= 2 && (
              <div className="balloon-hint">
                <WordPicture word={word} size="4.5rem" fallback="letter" />
              </div>
            )}
          </div>
          <div className="sky">
            {options.map((o, i) => (
              <button
                key={o.id}
                className={`balloon ${popped === o.id ? 'popped' : ''} ${wobble === o.id ? 'shake' : ''}`}
                style={{ ['--c' as string]: colors[i % colors.length], animationDelay: `${i * 0.4}s` }}
                onClick={() => tap(o.id)}
              >
                <span className="balloon-body">
                  <span className="balloon-text">{o.text}</span>
                </span>
                <span className="balloon-string" />
                {popped === o.id && <span className="pop-fx">💥</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </GameFrame>
  );
}
