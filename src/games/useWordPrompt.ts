import { useCallback, useEffect, useRef, useState } from 'react';
import { speak } from '../lib/speech';
import type { Word } from '../lib/types';

export function useWordPrompt(word: Word | undefined) {
  const id = word?.id;
  const text = word?.text;
  const [heardId, setHeardId] = useState<string>();
  const scheduled = useRef<number>();
  const fallback = useRef<number>();
  const speechRun = useRef(0);

  const read = useCallback(() => {
    if (!id || text === undefined) return;
    window.clearTimeout(scheduled.current);
    window.clearTimeout(fallback.current);
    const run = ++speechRun.current;
    const reveal = () => {
      if (run !== speechRun.current) return;
      window.clearTimeout(fallback.current);
      setHeardId(id);
    };
    const limit = Math.max(3000, Math.min(10000, text.length * 220 + 1200));
    fallback.current = window.setTimeout(reveal, limit);
    speak(text, { onSettled: reveal });
  }, [id, text]);

  useEffect(() => {
    scheduled.current = window.setTimeout(read, 400);
    return () => {
      speechRun.current++;
      window.clearTimeout(scheduled.current);
      window.clearTimeout(fallback.current);
    };
  }, [read]);

  return { ready: id !== undefined && heardId === id, read };
}
