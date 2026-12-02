import { Suspense, useState } from 'react';
import { GAMES } from './games/registry';
import { go, useRoute } from './lib/router';
import { useWordSets } from './lib/storage';
import EditSet from './pages/EditSet';
import Home from './pages/Home';
import SetHub from './pages/SetHub';

export default function App() {
  const [page, a, b] = useRoute();
  switch (page) {
    case 'new':
      return <EditSet />;
    case 'edit':
      return <EditSet key={a} id={a} />;
    case 'set':
      return <SetHub id={a} />;
    case 'play':
      return <Play key={`${a}/${b}`} setId={a} gameId={b} />;
    default:
      return <Home />;
  }
}

function Play({ setId, gameId }: { setId: string; gameId: string }) {
  const set = useWordSets().get(setId);
  const game = GAMES.find((g) => g.id === gameId);
  const [round, setRound] = useState(0);
  if (!set || !game) {
    return (
      <div className="page">
        <p>놀이를 찾을 수 없어요.</p>
        <button className="btn" onClick={() => go('/')}>
          처음으로
        </button>
      </div>
    );
  }
  const Game = game.component;
  return (
    <Suspense fallback={<div className="loading">⭐</div>}>
      <Game key={round} set={set} onRestart={() => setRound((r) => r + 1)} />
    </Suspense>
  );
}
