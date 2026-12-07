import { useEffect, useState } from 'react';
import { parseWordList } from './parse';
import type { WordSet } from './types';
import { uid } from './utils';

type SyncStatus = 'local' | 'saving' | 'saved';

interface Edit {
  id: string;
  at: number;
  operation: string;
  deleted?: boolean;
}

interface LocalLibrary {
  code: string;
  sets: WordSet[];
  pending: Edit[];
}

const KEY = 'kwp.sets.v1';
const CODE = /^[a-f0-9]{48}$/;

function createCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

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

function load(): LocalLibrary {
  let sets: WordSet[] | undefined;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (CODE.test(saved?.code) && Array.isArray(saved.sets) && Array.isArray(saved.pending)) return saved;
    if (Array.isArray(saved)) sets = saved;
  } catch {
    // A browser that blocks storage can still keep a library for this session.
  }

  const migrated = sets ?? seed();
  const library = {
    code: createCode(),
    sets: migrated,
    pending: migrated.map(({ id, updatedAt }) => ({ id, at: updatedAt, operation: uid() })),
  };
  persist(library);
  return library;
}

function persist(library: LocalLibrary): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(library));
    return null;
  } catch {
    return '이 기기에 저장할 공간이 부족해요. 사진 수를 줄여 주세요.';
  }
}

let state: LocalLibrary | undefined;
let status: SyncStatus = 'local';
let request: Promise<boolean> | undefined;
let lastSync = 0;
let retry: number | undefined;
const listeners = new Set<() => void>();

function getState(): LocalLibrary {
  return (state ??= load());
}

function notify() {
  listeners.forEach((listener) => listener());
}

function setStatus(next: SyncStatus) {
  status = next;
  notify();
}

async function requestLibrary(code: string, changes?: (Edit & { set: WordSet | null })[]): Promise<WordSet[] | null> {
  const response = await fetch('/api/library', {
    method: changes ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${code}`, ...(changes ? { 'Content-Type': 'application/json' } : {}) },
    body: changes ? JSON.stringify({ changes }) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  if (!changes && response.status === 404) return null;
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) throw new Error('Library unavailable');
  const data = await response.json();
  if (!Array.isArray(data.sets)) throw new Error('Invalid library response');
  return data.sets;
}

async function pushPending(): Promise<boolean> {
  setStatus('saving');
  try {
    do {
      const current = getState();
      const localById = new Map(current.sets.map((set) => [set.id, set]));
      const changes = current.pending.map((edit) => ({ ...edit, set: edit.deleted ? null : localById.get(edit.id) ?? null }));
      const remote = await requestLibrary(current.code, changes);
      const latest = getState();
      if (latest.code !== current.code || !remote) return false;

      const sent = new Set(changes.map((change) => change.operation));
      const pending = latest.pending.filter((edit) => !sent.has(edit.operation));
      const edited = new Set(pending.map((edit) => edit.id));
      const sets = [
        ...remote.filter((set) => !edited.has(set.id)),
        ...latest.sets.filter((set) => edited.has(set.id)),
      ].sort((left, right) => right.createdAt - left.createdAt);
      const merged = { code: current.code, sets, pending };
      persist(merged);
      state = merged;
      notify();
    } while (getState().pending.length);

    lastSync = Date.now();
    setStatus('saved');
    return true;
  } catch {
    setStatus('local');
    if (getState().pending.length) retry = window.setTimeout(() => { void sync(true); }, 30000);
    return false;
  }
}

function sync(force = false): Promise<boolean> {
  if (request) return request;
  if (!force && !getState().pending.length && Date.now() - lastSync < 30000) return Promise.resolve(true);
  window.clearTimeout(retry);
  request = pushPending().finally(() => { request = undefined; });
  return request;
}

function applyLocal(sets: WordSet[], edit: Edit): string | null {
  const current = getState();
  const next = { ...current, sets, pending: [...current.pending.filter(({ id }) => id !== edit.id), edit] };
  const error = persist(next);
  if (error) return error;
  state = next;
  notify();
  void sync();
  return null;
}

async function recoverLibrary(input: string): Promise<string | null> {
  const code = input.replace(/[\s-]/g, '').toLowerCase();
  if (!CODE.test(code)) return '복구 코드 48자를 확인해 주세요.';
  if (code === getState().code) return '이미 이 단어장을 쓰고 있어요.';

  try {
    const sets = await requestLibrary(code);
    if (!sets) return '이 코드로 저장된 단어장을 찾지 못했어요.';

    if (request) await request;
    if (getState().pending.length && !await sync(true)) {
      return '지금 쓰는 단어장의 서버 저장이 끝난 뒤 다시 복구해 주세요.';
    }
    const restored = { code, sets, pending: [] };
    const error = persist(restored);
    if (error) return error;
    state = restored;
    lastSync = Date.now();
    setStatus('saved');
    return null;
  } catch {
    return '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

function mergeOpenTab(current: LocalLibrary, incoming: LocalLibrary): LocalLibrary {
  if (current.code !== incoming.code) return incoming;
  const pending = new Map(incoming.pending.map((edit) => [edit.id, edit]));
  const sets = new Map(incoming.sets.map((set) => [set.id, set]));
  const local = new Map(current.sets.map((set) => [set.id, set]));

  for (const edit of current.pending) {
    const other = pending.get(edit.id);
    if (other && (other.at > edit.at || (other.at === edit.at && other.operation >= edit.operation))) continue;

    pending.set(edit.id, edit);
    const set = local.get(edit.id);
    if (!edit.deleted && set) sets.set(edit.id, set);
    else sets.delete(edit.id);
  }
  return {
    ...incoming,
    sets: [...sets.values()].sort((left, right) => right.createdAt - left.createdAt),
    pending: [...pending.values()],
  };
}

window.addEventListener('online', () => { void sync(true); });
window.addEventListener('focus', () => { void sync(); });
window.addEventListener('storage', (event) => {
  if (event.key !== KEY || !event.newValue) return;
  try {
    const changed: LocalLibrary = JSON.parse(event.newValue);
    if (!CODE.test(changed.code) || !Array.isArray(changed.sets) || !Array.isArray(changed.pending)) return;
    state = mergeOpenTab(getState(), changed);
    setStatus(state.pending.length ? 'local' : 'saved');
    if (state.pending.length) void sync();
  } catch {
    // Keep the open tab's library if another tab sends an invalid record.
  }
});

export function useWordSets() {
  const [, force] = useState(0);
  useEffect(() => {
    const listener = () => force((n) => n + 1);
    listeners.add(listener);
    void sync();
    return () => { listeners.delete(listener); };
  }, []);

  const { code, sets } = getState();
  return {
    sets,
    code,
    status,
    retrySync: () => sync(true),
    recoverLibrary,
    get: (id: string) => sets.find((set) => set.id === id),
    upsert: (set: WordSet) => {
      const current = getState().sets;
      const previous = current.find(({ id }) => id === set.id);
      const at = Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1);
      const updated = { ...set, updatedAt: at };
      const next = previous ? current.map((existing) => existing.id === set.id ? updated : existing) : [updated, ...current];
      return applyLocal(next, { id: set.id, at, operation: uid() });
    },
    remove: (id: string) => {
      const current = getState().sets;
      const previous = current.find((set) => set.id === id);
      const at = Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1);
      return applyLocal(current.filter((set) => set.id !== id), { id, at, operation: uid(), deleted: true });
    },
  };
}
