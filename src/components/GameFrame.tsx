import { useEffect, type ReactNode } from 'react';
import { go } from '../lib/router';
import { sfx } from '../lib/sfx';
import { SpeechNotice } from './SpeechNotice';

interface Props {
  title: string;
  setId: string;
  progress: number;
  total: number;
  finished: boolean;
  onRestart: () => void;
  children: ReactNode;
}

export function GameFrame({ title, setId, progress, total, finished, onRestart, children }: Props) {
  useEffect(() => {
    if (finished) sfx.win();
  }, [finished]);

  return (
    <div className="game">
      <header className="game-bar">
        <button className="icon-btn" onClick={() => go(`/set/${setId}`)} aria-label="게임 목록으로">
          ←
        </button>
        <h1 className="game-title">{title}</h1>
        <div className="progress" aria-label={`${progress} / ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < progress ? 'dot on' : 'dot'}>
              ★
            </span>
          ))}
        </div>
      </header>
      {!finished && <SpeechNotice inGame />}
      <main className="game-body">{finished ? <Finished setId={setId} onRestart={onRestart} /> : children}</main>
    </div>
  );
}

function Finished({ setId, onRestart }: { setId: string; onRestart: () => void }) {
  return (
    <div className="finished">
      <Confetti />
      <div className="finished-trophy">🏆</div>
      <h2>참 잘했어요!</h2>
      <p className="en">Great job!</p>
      <div className="row">
        <button className="btn btn-big btn-primary" onClick={onRestart}>
          🔄 다시 하기
        </button>
        <button className="btn btn-big" onClick={() => go(`/set/${setId}`)}>
          🎮 다른 게임
        </button>
      </div>
    </div>
  );
}

const CONFETTI = ['🎉', '⭐', '🎈', '✨', '🌟', '💖'];

export function Confetti({ count = 24 }: { count?: number }) {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 8) * 0.12}s`,
            animationDuration: `${1.8 + (i % 5) * 0.3}s`,
          }}
        >
          {CONFETTI[i % CONFETTI.length]}
        </span>
      ))}
    </div>
  );
}

/** A quick star burst shown on a correct answer. Re-mount with a new key to replay. */
export function Burst() {
  return (
    <div className="burst" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} style={{ ['--a' as string]: `${i * 45}deg` }}>
          ⭐
        </span>
      ))}
    </div>
  );
}

export function SpeakButton({ onClick, big = false, label = '다시 듣기' }: { onClick: () => void; big?: boolean; label?: string }) {
  return (
    <button className={big ? 'speak speak-big' : 'speak'} onClick={onClick} aria-label={label}>
      🔊
    </button>
  );
}
