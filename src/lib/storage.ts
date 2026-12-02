import { useCallback, useEffect, useState } from 'react';
import { parseWordList } from './parse';
import type { WordSet } from './types';
import { uid } from './utils';

// MVP storage: word sets live in this browser's localStorage.
// Step 2 moves this behind a Cloudflare D1 API so sets can be shared by link.
const KEY = 'kwp.sets.v1';

function sample(title: string, list: string): WordSet {
  const now = Date.now();
  return { id: uid(), title, words: parseWordList(list).words, createdAt: now, updatedAt: now };
}

function seed(): WordSet[] {
  return [
    sample('과일 Fruits', 'apple 사과, banana 바나나, grape 포도, orange 오렌지, strawberry 딸기, watermelon 수박, peach 복숭아, lemon 레몬'),
    sample('동물 Animals', 'cat 고양이, dog 강아지, lion 사자, pig 돼지, frog 개구리, duck 오리, bear 곰, fish 물고기'),
  ];
}

function load(): WordSet[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) {
      const s = seed();
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return seed();
  }
}

function save(sets: WordSet[]): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(sets));
    return null;
  } catch {
    return '저장 공간이 부족해요. 사진 수를 줄여 주세요.';
  }
}

// Shared in-memory store so every component sees the same sets.
let state: WordSet[] | null = null;
const listeners = new Set<() => void>();

function getState(): WordSet[] {
  if (state === null) state = load();
  return state;
}

export function useWordSets() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const commit = useCallback((next: WordSet[]): string | null => {
    const err = save(next);
    if (!err) {
      state = next;
      listeners.forEach((l) => l());
    }
    return err;
  }, []);

  const sets = getState();
  return {
    sets,
    get: (id: string) => sets.find((s) => s.id === id),
    upsert: (set: WordSet) => {
      const exists = sets.some((s) => s.id === set.id);
      const updated = { ...set, updatedAt: Date.now() };
      return commit(exists ? sets.map((s) => (s.id === set.id ? updated : s)) : [updated, ...sets]);
    },
    remove: (id: string) => commit(sets.filter((s) => s.id !== id)),
  };
}
