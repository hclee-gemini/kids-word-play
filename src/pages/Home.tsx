import { LibraryBackup } from '../components/LibraryBackup';
import { WordPicture } from '../components/WordPicture';
import { go } from '../lib/router';
import { useWordSets } from '../lib/storage';

export default function Home() {
  const { sets } = useWordSets();
  return (
    <div className="page">
      <header className="hero">
        <div className="logo">
          <span className="logo-mark">Aa</span>
          <div>
            <h1>Word Play</h1>
            <p>단어를 넣으면 놀이가 만들어져요</p>
          </div>
        </div>
        <button className="btn btn-primary btn-big" onClick={() => go('/new')}>
          ＋ 새 단어장
        </button>
      </header>
      <LibraryBackup />

      {sets.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📚</div>
          <p>아직 단어장이 없어요.</p>
          <button className="btn btn-primary btn-big" onClick={() => go('/new')}>
            첫 단어장 만들기
          </button>
        </div>
      ) : (
        <div className="set-grid">
          {sets.map((s) => (
            <button key={s.id} className="set-card" onClick={() => go(`/set/${s.id}`)}>
              <div className="set-pics">
                {s.words.slice(0, 4).map((w) => (
                  <WordPicture key={w.id} word={w} size="3rem" fallback="letter" />
                ))}
              </div>
              <div className="set-title">{s.title}</div>
              <div className="set-meta">단어 {s.words.length}개</div>
            </button>
          ))}
        </div>
      )}
      <footer className="artwork-credits note">
        이모지 그림{' '}
        <a href="https://github.com/jdecked/twemoji">Twemoji</a>{' '}
        (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)
        {' · '}
        <a href="https://openmoji.org/">OpenMoji</a>{' '}
        (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>)
      </footer>
    </div>
  );
}
