import { useEffect, useRef, useState } from 'react';
import { ClipartPicker } from '../components/ClipartPicker';
import { WordPicture } from '../components/WordPicture';
import { findColorClipart, needsClipart } from '../lib/clipart';
import { findEmoji } from '../lib/emoji';
import { parseWordList } from '../lib/parse';
import type { PlaySettings } from '../lib/playSettings';
import { go } from '../lib/router';
import { useWordSets } from '../lib/storage';
import type { Word, WordSet } from '../lib/types';
import { resizeImage, uid } from '../lib/utils';

interface Props {
  id?: string;
  settings: PlaySettings;
  updateSettings: (next: PlaySettings) => void;
}

export default function EditSet({ id, settings, updateSettings }: Props) {
  const store = useWordSets();
  const original = id ? store.get(id) : undefined;
  const [draft, setDraft] = useState<WordSet>(
    () => original ?? { id: uid(), title: '', words: [], createdAt: Date.now(), updatedAt: Date.now() },
  );
  const [input, setInput] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null);

  const [pickerId, setPickerId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const pickerWord = draft.words.find((word) => word.id === pickerId);


  if (id && !original) {
    return (
      <div className="page">
        <p>단어장을 찾을 수 없어요.</p>
        <button className="btn" onClick={() => go('/')}>
          처음으로
        </button>
      </div>
    );
  }

  const setWords = (fn: (w: Word[]) => Word[]) => setDraft((d) => ({ ...d, words: fn(d.words) }));
  const updateWord = (wid: string, patch: Partial<Word>) => setWords((ws) => ws.map((w) => (w.id === wid ? { ...w, ...patch } : w)));

  const addClipart = async (word: Word): Promise<Word> => {
    if (!needsClipart(word)) return word;
    try {
      const [clipartId] = await findColorClipart(word.text, true);
      return clipartId ? { ...word, clipartId } : word;
    } catch {
      return word;
    }
  };

  const fillDraftClipart = async (word: Word) => {
    const { clipartId } = await addClipart(word);
    if (!clipartId || !mounted.current) return;
    setWords((words) => words.map((current) => (
      current.id === word.id && current.text === word.text && needsClipart(current)
        ? { ...current, clipartId }
        : current
    )));
  };

  const add = () => {
    const { words, skipped } = parseWordList(input, draft.words);
    if (words.length) {
      setWords((ws) => [...ws, ...words]);
      words.filter(needsClipart).forEach((word) => { void fillDraftClipart(word); });
    }
    setInput('');
    setMessage(skipped.length ? `영어로 시작하지 않아 건너뛴 항목: ${skipped.join(', ')}` : words.length ? `${words.length}개 추가했어요` : null);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !uploadFor) return;
    setUploading(true);
    try {
      const image = await resizeImage(file);
      updateWord(uploadFor, { image });
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (saving || uploading) return;
    const pending = parseWordList(input, draft.words).words;
    const final = { ...draft, title: draft.title.trim() || '내 단어장', words: [...draft.words, ...pending] };
    if (!final.words.length) {
      setMessage('단어를 하나 이상 넣어 주세요');
      return;
    }
    setSaving(true);
    // Include words entered immediately before saving as well as any outstanding lookups.
    for (let offset = 0; offset < final.words.length; offset += 4) {
      const words = await Promise.all(final.words.slice(offset, offset + 4).map(addClipart));
      if (!mounted.current) return;
      final.words.splice(offset, words.length, ...words);
    }
    const err = store.upsert(final);
    if (err) {
      setMessage(err);
      setSaving(false);
    } else {
      go(`/set/${final.id}`);
    }
  };

  const del = () => {
    if (original && confirm(`'${original.title}' 단어장을 지울까요?`)) {
      store.remove(original.id);
      go('/');
    }
  };

  return (
    <div className="page edit">
      <header className="topbar">
        <button className="icon-btn" onClick={() => go(original ? `/set/${original.id}` : '/')} aria-label="뒤로" disabled={saving}>
          ←
        </button>
        <h1>{original ? '단어장 고치기' : '새 단어장'}</h1>
        <button className="btn btn-primary" onClick={save} disabled={saving || uploading}>
          {saving ? '저장 중…' : '저장'}
        </button>
      </header>

      <fieldset className="edit-fields" disabled={saving}>
        {original && (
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
        )}

        <label className="field">
          <span>단어장 이름</span>
          <input value={draft.title} placeholder="예: 과일, 3월 1주차" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </label>

        <div className="field">
          <span>단어 넣기</span>
          <textarea
            rows={4}
            value={input}
            placeholder={'한 줄에 하나씩, 또는 쉼표로 구분해요. 한글 뜻은 써도 되고 안 써도 돼요.\napple 사과\nbanana - 바나나, cat, dog'}
            onChange={(e) => setInput(e.target.value)}
          />
          <div className="row">
            <button className="btn" onClick={add} disabled={!input.trim()}>
              ＋ 목록에 추가
            </button>
            {message && <span className="note">{message}</span>}
          </div>
        </div>

        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

        {draft.words.length > 0 && (
          <ul className="word-list">
            {draft.words.map((w) => (
              <li key={w.id} className="word-row">
                <button
                  className="word-pic-btn"
                  title="사진 올리기"
                  onClick={() => {
                    setUploadFor(w.id);
                    fileRef.current?.click();
                  }}
                >
                  <WordPicture word={w} size="4rem" fallback="letter" />
                  <span className="pic-badge">📷</span>
                </button>
                <div className="word-fields">
                  <input
                    className="word-text"
                    value={w.text}
                    aria-label="영어 단어"
                    onBlur={() => { if (needsClipart(w)) void fillDraftClipart(w); }}
                    onChange={(e) => {
                      const text = e.target.value.toLowerCase();
                      // Refresh the auto emoji only if the user hasn't picked one by hand.
                      const auto = findEmoji(w.text) === w.emoji || !w.emoji;
                      updateWord(w.id, { text, clipartId: undefined, ...(auto ? { emoji: findEmoji(text) } : {}) });
                    }}
                  />
                  <input className="word-meaning" value={w.meaning ?? ''} placeholder="뜻 (선택)" aria-label="뜻" onChange={(e) => updateWord(w.id, { meaning: e.target.value || undefined })} />
                  <input className="word-emoji" value={w.emoji ?? ''} placeholder="🙂" aria-label="이모지" onChange={(e) => updateWord(w.id, { emoji: e.target.value || undefined, clipartId: e.target.value ? null : undefined })} />
                </div>
                <div className="word-actions">
                  <button className="btn btn-small" type="button" onClick={() => setPickerId(w.id)}>그림 고르기</button>
                  {w.image && (
                    <button className="btn btn-small" onClick={() => updateWord(w.id, { image: undefined })}>
                      사진 빼기
                    </button>
                  )}
                  <button className="btn btn-small btn-danger" onClick={() => setWords((ws) => ws.filter((x) => x.id !== w.id))} aria-label="삭제">
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="note">
          그림 고르기에서 컬러 그림을 바꿀 수 있어요. 📷으로 직접 올린 사진은 이 기기에만 저장돼요.
        </p>

        {original && (
          <button className="btn btn-danger" onClick={del}>
            단어장 지우기
          </button>
        )}
      </fieldset>
      {pickerWord && (
        <ClipartPicker
          key={pickerWord.id}
          word={pickerWord.text}
          currentId={pickerWord.clipartId}
          onClose={() => setPickerId(undefined)}
          onSelect={(clipartId) => {
            updateWord(pickerWord.id, clipartId ? { clipartId, image: undefined } : { clipartId });
            setPickerId(undefined);
          }}
        />
      )}
    </div>
  );
}
