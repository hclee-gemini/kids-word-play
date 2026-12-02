import { useMemo, useState } from 'react';
import type { Word } from '../lib/types';
import { shuffle } from '../lib/utils';

/** A shuffled queue of up to `max` words, played one per round. */
export function useRounds(words: Word[], max = 10) {
  const queue = useMemo(() => shuffle(words).slice(0, Math.min(max, words.length)), [words, max]);
  const [index, setIndex] = useState(0);
  return {
    queue,
    index,
    current: queue[index] as Word | undefined,
    total: queue.length,
    finished: index >= queue.length,
    next: () => setIndex((i) => i + 1),
  };
}
