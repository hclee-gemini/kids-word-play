import { useEffect, useMemo, useState } from 'react';
import { GameFrame, SpeakButton } from '../components/GameFrame';
import { WordPicture } from '../components/WordPicture';
import { speak, spell } from '../lib/speech';
import { sfx } from '../lib/sfx';
import type { GameProps } from './registry';

export default function Flashcards({ set, onRestart, hidePictures }: GameProps) {
  const words = useMemo(() => set.words, [set.words]);
  const [i, setI] = useState(0);
  const [seen, setSeen] = useState(1);
  const [finished, setFinished] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const word = words[i];

  useEffect(() => {
    if (!word) return;
    const t = setTimeout(() => speak(word.text), 250);
    setShowMeaning(false);
    return () => clearTimeout(t);
  }, [word]);

  const move = (d: number) => {
    sfx.flip();
    if (i + d >= words.length) {
      setFinished(true);
      return;
    }
    const n = Math.max(0, i + d);
    setI(n);
    setSeen((s) => Math.max(s, n + 1));
  };

  return (
    <GameFrame title="낱말 카드" setId={set.id} progress={seen} total={words.length} finished={finished} onRestart={onRestart}>
      {word && (
        <div className="flash">
          <button className="nav-btn" onClick={() => move(-1)} disabled={i === 0} aria-label="이전">
            ◀
          </button>
          <div className="flash-card" key={word.id}>
            {!hidePictures && (
              <button className="flash-pic" onClick={() => speak(word.text)} aria-label="발음 듣기">
                <WordPicture word={word} size="min(38vh, 44cqw)" />
              </button>
            )}
            <button className="flash-word" onClick={() => spell(word.text)} title="눌러서 철자 듣기">
              {word.text}
            </button>
            {word.meaning && (
              <button className={showMeaning ? 'meaning on' : 'meaning'} onClick={() => setShowMeaning((v) => !v)}>
                {showMeaning ? word.meaning : '뜻 보기'}
              </button>
            )}
            <SpeakButton onClick={() => speak(word.text)} />
          </div>
          <button className="nav-btn" onClick={() => move(1)} aria-label="다음">
            ▶
          </button>
        </div>
      )}
    </GameFrame>
  );
}
