import { useEffect, useMemo, useState } from 'react';
import { Burst, GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { LETTERS, pickOthers, shuffle } from '../lib/utils';
import type { GameProps } from './registry';
import { useRounds } from './useRounds';

export default function FirstLetter({ set, onRestart, hidePictures }: GameProps) {
  const r = useRounds(set.words);
  const word = r.current;
  const first = word?.text[0] ?? 'a';
  const choices = useMemo(() => shuffle([first, ...pickOthers(LETTERS, first, 2)]), [word, first]);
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

  const choose = (l: string) => {
    if (!word || solved) return;
    if (l === first) {
      setSolved(true);
      sfx.correct();
      speak(`${l}. ${word.text}`, { rate: 0.75 });
      setTimeout(r.next, 1700);
    } else {
      sfx.wrong();
      setWrong((w) => [...w, l]);
    }
  };

  return (
    <GameFrame title="첫 글자 찾기" setId={set.id} progress={r.index} total={r.total} finished={r.finished} onRestart={onRestart}>
      {word && (
        <div className="letter-game">
          <div className="letter-top">
            {!hidePictures && <WordPicture word={word} size="min(30vh, 30cqw)" fallback="mystery" />}
            <div className="blank-word">
              <span className={solved ? 'blank filled' : 'blank'}>{solved ? first : '?'}</span>
              <span>{word.text.slice(1)}</span>
              {solved && <Burst />}
            </div>
            <SpeakButton onClick={() => speak(word.text)} />
          </div>
          <div className="letter-choices">
            {choices.map((l) => (
              <button key={l} className={`letter-btn ${wrong.includes(l) ? 'wrong' : ''} ${solved && l === first ? 'right' : ''}`} onClick={() => choose(l)} disabled={wrong.includes(l)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
    </GameFrame>
  );
}
