import { useEffect, useRef, useState } from 'react';
import { clipartUrl, findColorClipart } from '../lib/clipart';

interface Props {
  word: string;
  currentId?: string | null;
  onSelect: (id: string | null) => void;
  onClose: () => void;
}

export function ClipartPicker({ word, currentId, onSelect, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [input, setInput] = useState(word);
  const [query, setQuery] = useState({ word });
  const [results, setResults] = useState<string[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    let active = true;
    findColorClipart(query.word).then(
      (ids) => { if (active) setResults(ids); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [query]);

  return (
    <dialog className="clipart-picker" ref={dialog} onClose={onClose} aria-labelledby="clipart-title">
      <header className="clipart-header">
        <h2 id="clipart-title">컬러 그림 고르기</h2>
        <button type="button" className="btn btn-small" onClick={onClose}>닫기</button>
      </header>
      <form className="clipart-search" onSubmit={(event) => {
        event.preventDefault();
        if (!input.trim()) return;
        setResults(undefined);
        setFailed(false);
        setQuery({ word: input.trim() });
      }}>
        <input aria-label="그림 검색어" value={input} maxLength={80} onChange={(event) => setInput(event.target.value)} />
        <button className="btn btn-small" type="submit" disabled={!input.trim()}>검색</button>
      </form>
      {failed && <p role="status">그림을 불러오지 못했어요. 다시 검색해 주세요.</p>}
      {!failed && !results && <p role="status">OpenClipart에서 컬러 그림을 찾고 있어요…</p>}
      {results?.length === 0 && <p role="status">이 검색어로 찾은 컬러 그림이 없어요.</p>}
      {!!results?.length && (
        <div className="clipart-results">
          {results.map((id, index) => (
            <button
              key={id}
              type="button"
              aria-label={`컬러 그림 ${index + 1}`}
              aria-pressed={id === currentId}
              onClick={() => onSelect(id)}
            >
              <img src={clipartUrl(id)} alt="" />
            </button>
          ))}
        </div>
      )}
      {currentId && (
        <button type="button" className="btn btn-small" onClick={() => onSelect(null)}>OpenClipart 그림 빼기</button>
      )}
    </dialog>
  );
}
