import { DurableObject } from 'cloudflare:workers';

const MAX_BODY_BYTES = 6 * 1024 * 1024;
const PART_SIZE = 64 * 1024;
const CODE = /^[a-f0-9]{48}$/;
const ID = /^[a-z0-9_-]{1,96}$/;
const HEADERS = { 'Cache-Control': 'no-store' };

function reply(body, status = 200) {
  return Response.json(body, { status, headers: HEADERS });
}

export function libraryRequest(request, env) {
  const code = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!code || !CODE.test(code)) return reply({ error: 'Invalid recovery code' }, 401);
  if (request.method !== 'GET' && request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  return env.WORD_LIBRARIES.getByName(code).fetch(request);
}

async function readJson(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error('Body too large');
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

function isChange(change) {
  if (
    typeof change?.id !== 'string' || !ID.test(change.id) ||
    typeof change.operation !== 'string' || !ID.test(change.operation) || !Number.isSafeInteger(change.at)
  ) return false;
  const set = change.set;
  return set === null || (
    set?.id === change.id &&
    typeof set.title === 'string' &&
    Number.isFinite(set.createdAt) &&
    set.updatedAt === change.at &&
    Array.isArray(set.words) &&
    set.words.every((word) => word && typeof word.text === 'string' && typeof word.id === 'string')
  );
}

export class WordLibrary extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
  }

  apply(changes) {
    this.storage.transactionSync(() => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS revisions (
        id TEXT PRIMARY KEY, changed_at INTEGER NOT NULL, operation TEXT NOT NULL
      )`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS parts (
        id TEXT NOT NULL, part INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY(id, part)
      )`);
      for (const change of changes) {
        const { id, at, operation, set } = change;
        const saved = this.sql.exec('SELECT changed_at, operation FROM revisions WHERE id = ?', id).toArray()[0];
        if (saved && (saved.changed_at > at || (saved.changed_at === at && saved.operation >= operation))) continue;

        // Keep a revision for deletions too, so delayed retries cannot restore deleted sets.
        this.sql.exec('INSERT OR REPLACE INTO revisions VALUES (?, ?, ?)', id, at, operation);
        this.sql.exec('DELETE FROM parts WHERE id = ?', id);
        if (!set) continue;

        const body = JSON.stringify(set);
        for (let offset = 0, part = 0; offset < body.length; part++) {
          // Avoid splitting a UTF-16 surrogate pair across SQL text rows.
          let end = offset + PART_SIZE;
          if (/^[\uD800-\uDBFF]$/.test(body.charAt(end - 1))) end--;
          this.sql.exec('INSERT INTO parts VALUES (?, ?, ?)', id, part, body.slice(offset, end));
          offset = end;
        }
      }
    });
  }

  read() {
    const sets = new Map();
    for (const { id, content } of this.sql.exec('SELECT id, content FROM parts ORDER BY id, part')) {
      sets.set(id, (sets.get(id) ?? '') + content);
    }
    return Array.from(sets.values(), (body) => JSON.parse(body)).sort((left, right) => right.createdAt - left.createdAt);
  }

  async fetch(request) {
    if (request.method === 'GET') {
      if (!this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'revisions'").toArray().length) {
        return reply({ error: 'Library not found' }, 404);
      }
      return reply({ sets: this.read() });
    }

    let changes;
    try {
      ({ changes } = await readJson(request));
    } catch {
      return reply({ error: 'Invalid library data' }, 400);
    }
    if (!Array.isArray(changes) || !changes.every(isChange)) return reply({ error: 'Invalid library data' }, 400);
    this.apply(changes);
    return reply({ sets: this.read() });
  }
}
