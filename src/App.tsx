import { Suspense, useState } from 'react';
import { GAMES } from './games/registry';
import { loadPlaySettings, savePlaySettings, type PlaySettings } from './lib/playSettings';
import { go, useRoute } from './lib/router';
import { useWordSets } from './lib/storage';
import EditSet from './pages/EditSet';
import Home from './pages/Home';
import SetHub from './pages/SetHub';

export default function App() {
  const [settings, setSettings] = useState(loadPlaySettings);
  const updateSettings = (next: PlaySettings) => {
    setSettings(next);
    savePlaySettings(next);
  };

  return (
    <div className="app-screen" data-device={settings.device}>
      <Routes settings={settings} updateSettings={updateSettings} />
    </div>
  );
}

function Routes({ settings, updateSettings }: { settings: PlaySettings; updateSettings: (next: PlaySettings) => void }) {
  const [page, a, b] = useRoute();
  switch (page) {
    case 'new':
    case 'edit': {
      const id = page === 'edit' ? a : undefined;
      return <EditSet key={id ?? 'new'} id={id} settings={settings} updateSettings={updateSettings} />;
    }
    case 'set':
      return <SetHub id={a} hidePictures={settings.hidePictures} />;
    case 'play':
      return <Play key={`${a}/${b}`} setId={a} gameId={b} hidePictures={settings.hidePictures} />;
    default:
      return <Home />;
  }
}

function Play({ setId, gameId, hidePictures }: { setId: string; gameId: string; hidePictures: boolean }) {
  const set = useWordSets().get(setId);
  const game = GAMES.find((g) => g.id === gameId);
  const [round, setRound] = useState(0);
  if (!set || !game) {
    return (
      <div className="page">
        <p>놀이를 찾을 수 없어요.</p>
        <button className="btn" onClick={() => go(set ? `/set/${setId}` : '/')}>
          {set ? '놀이 고르기' : '처음으로'}
        </button>
      </div>
    );
  }
  const Game = game.component;
  return (
    <Suspense fallback={<div className="loading">⭐</div>}>
      <Game key={round} set={set} hidePictures={hidePictures} onRestart={() => setRound((r) => r + 1)} />
    </Suspense>
  );
}
