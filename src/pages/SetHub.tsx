import { WordPicture } from '../components/WordPicture';
import { GAMES } from '../games/registry';
import type { PlaySettings } from '../lib/playSettings';
import { go } from '../lib/router';
import { speak } from '../lib/speech';
import { useWordSets } from '../lib/storage';

interface Props {
  id: string;
  settings: PlaySettings;
  updateSettings: (next: PlaySettings) => void;
}

export default function SetHub({ id, settings, updateSettings }: Props) {
  const set = useWordSets().get(id);
  if (!set) {
    return (
      <div className="page">
        <p>단어장을 찾을 수 없어요.</p>
        <button className="btn" onClick={() => go('/')}>
          처음으로
        </button>
      </div>
    );
  }
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go('/')} aria-label="처음으로">
          ←
        </button>
        <h1>{set.title}</h1>
        <button className="btn" onClick={() => go(`/edit/${set.id}`)}>
          ✏️ 고치기
        </button>
      </header>

      <div className="word-strip">
        {set.words.map((w) => (
          <button key={w.id} className="strip-item" onClick={() => speak(w.text)}>
            {!settings.hidePictures && <WordPicture word={w} size="3.4rem" fallback="letter" />}
            <span>{w.text}</span>
          </button>
        ))}
      </div>

      <div className="play-options">
        <fieldset>
          <legend>화면</legend>
          <label>
            <input type="radio" name="device" checked={settings.device === 'tablet'} onChange={() => updateSettings({ ...settings, device: 'tablet' })} />
            태블릿용
          </label>
          <label>
            <input type="radio" name="device" checked={settings.device === 'phone'} onChange={() => updateSettings({ ...settings, device: 'phone' })} />
            휴대폰용
          </label>
        </fieldset>
        <fieldset>
          <legend>난이도</legend>
          <label>
            <input type="radio" name="difficulty" checked={!settings.hidePictures} onChange={() => updateSettings({ ...settings, hidePictures: false })} />
            그림 보기
          </label>
          <label>
            <input type="radio" name="difficulty" checked={settings.hidePictures} onChange={() => updateSettings({ ...settings, hidePictures: true })} />
            그림 가리기
          </label>
        </fieldset>
      </div>

      <h2 className="section-title">어떤 놀이를 할까요?</h2>
      <div className="game-grid">
        {GAMES.map((g) => {
          const disabled = set.words.length < g.minWords;
          return (
            <button key={g.id} className="game-card" style={{ background: g.color }} disabled={disabled} onClick={() => go(`/play/${set.id}/${g.id}`)}>
              <span className="game-icon">{g.icon}</span>
              <span className="game-name">{g.title}</span>
              <span className="game-sub">{disabled ? `단어 ${g.minWords}개 이상 필요` : g.subtitle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
