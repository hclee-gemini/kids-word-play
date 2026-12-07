import { getEmojiArtwork } from './emojiArtwork';
import type { Word } from './types';

const searches = new Map<string, Promise<string[]>>();
const colors = new Map<string, Promise<boolean>>();

export function clipartUrl(id: string): string {
  return `/api/clipart/${encodeURIComponent(id)}`;
}

export function needsClipart(word: Word): boolean {
  if (word.image || word.clipartId !== undefined || !word.text.trim()) return false;
  const { urls, customEmoji } = getEmojiArtwork(word);
  return !urls.length && !customEmoji;
}

function searchIds(word: string): Promise<string[]> {
  const key = word.trim().toLowerCase();
  const existing = searches.get(key);
  if (existing) return existing;

  const results = fetch(`/api/clipart?word=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(8000) })
    .then(async (response) => {
      if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
        throw new Error('OpenClipart search unavailable');
      }
      const { ids } = await response.json() as { ids: string[] };
      return ids;
    })
    .catch((error: unknown) => {
      searches.delete(key);
      throw error;
    });
  searches.set(key, results);
  return results;
}

function hasColor(id: string): Promise<boolean> {
  const existing = colors.get(id);
  if (existing) return existing;

  const result = fetch(clipartUrl(id), { signal: AbortSignal.timeout(5500) }).then(async (response) => {
    if (!response.ok) throw new Error('Clipart thumbnail unavailable');
    const bitmap = await createImageBitmap(await response.blob());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return false;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let visible = 0;
    let colored = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 96) continue;
      visible++;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 24) colored++;
    }
    return colored >= Math.max(8, visible * 0.01);
  }).catch(() => {
    colors.delete(id);
    return false;
  });

  colors.set(id, result);
  return result;
}

export async function findColorClipart(word: string, firstOnly = false): Promise<string[]> {
  const ids = await searchIds(word);
  const selected: string[] = [];
  for (let index = 0; index < ids.length; index += 4) {
    const group = ids.slice(index, index + 4);
    const flags = await Promise.all(group.map(hasColor));
    selected.push(...group.filter((_, i) => flags[i]));
    if (firstOnly && selected.length) return selected.slice(0, 1);
  }
  return selected;
}
