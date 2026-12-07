import { useEffect, useRef, useState } from 'react';
import { useWordSets } from '../lib/storage';

const STATUS = {
  local: '이 기기에 저장됨 · 서버 연결 대기 중',
  saving: '서버에 저장 중…',
  saved: '서버에 저장됨',
};

export function LibraryBackup() {
  const { code, status, retrySync, recoverLibrary } = useWordSets();
  const dialog = useRef<HTMLDialogElement>(null);
  const codeField = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  const close = () => {
    setOpen(false);
    setEntry('');
    setMessage('');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('복구 코드를 복사했어요.');
    } catch {
      codeField.current?.select();
      setMessage('선택된 코드를 복사해 보관해 주세요.');
    }
  };

  return (
    <div className="library-controls">
      <span className="note" role="status">{STATUS[status]}</span>
      <button className="btn btn-small" onClick={() => setOpen(true)}>백업·복구</button>

      {open && (
        <dialog className="library-dialog" ref={dialog} onClose={close} onCancel={(event) => {
          if (busy) event.preventDefault();
        }} aria-labelledby="library-title">
          <header className="clipart-header">
            <h2 id="library-title">단어장 백업·복구</h2>
            <button className="btn btn-small" onClick={close} disabled={busy}>닫기</button>
          </header>
          <p className="note">{STATUS[status]}</p>
          {status === 'local' && <button className="btn btn-small" onClick={() => { void retrySync(); }}>서버 저장 다시 시도</button>}

          <label className="field">
            <span>내 복구 코드</span>
            <input ref={codeField} value={code} readOnly />
          </label>
          <button className="btn btn-small" onClick={() => { void copy(); }}>코드 복사</button>
          <p className="note">브라우저 데이터를 지우거나 다른 기기에서 열 때 사용할 수 있게 코드를 따로 보관해 주세요. 이 코드로 단어장을 열고 편집할 수 있어요.</p>

          <form onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setMessage('');
            const error = await recoverLibrary(entry);
            setBusy(false);
            if (error) setMessage(error);
            else {
              setEntry('');
              setMessage('복구한 단어장을 불러왔어요.');
            }
          }}>
            <label className="field">
              <span>보관한 복구 코드</span>
              <input value={entry} onChange={(event) => setEntry(event.target.value)} disabled={busy}
                autoCapitalize="none" spellCheck={false} />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy || !entry.trim()}>
              {busy ? '불러오는 중…' : '단어장 복구'}
            </button>
          </form>
          {message && <p className="note" role="status">{message}</p>}
        </dialog>
      )}
    </div>
  );
}
