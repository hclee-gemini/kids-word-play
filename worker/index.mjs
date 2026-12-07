import { libraryRequest } from './word-library.mjs';
export { WordLibrary } from './word-library.mjs';

const ORIGIN = 'https://openclipart.org';
const CACHE = 'public, max-age=86400';
const LIMIT = 12;

async function search(url) {
  const word = url.searchParams.get('word')?.trim();
  if (!word || word.length > 80) return Response.json({ ids: [] });

  const upstream = new URL('/search/', ORIGIN);
  upstream.searchParams.set('query', word);
  const response = await fetch(upstream, {
    headers: { Accept: 'text/html' },
    signal: AbortSignal.timeout(6000),
    cf: { cacheEverything: true, cacheTtlByStatus: { 200: 86400, '400-599': 0 } },
  });
  if (!response.ok) throw new Error('OpenClipart search failed');

  const html = await response.text();
  const ids = new Set();
  // Only gallery picture IDs are returned. Upstream markup is never sent to the app.
  for (const match of html.matchAll(/<picture\b[^>]*\bdata-ocal-clip-id=["']([1-9]\d{0,8})["']/g)) {
    ids.add(match[1]);
    if (ids.size === LIMIT) break;
  }

  if (!ids.size && !html.includes('Clipart Search for')) {
    throw new Error('Unexpected OpenClipart search response');
  }
  return Response.json({ ids: [...ids] }, { headers: { 'Cache-Control': CACHE } });
}

async function image(id) {
  const response = await fetch(`${ORIGIN}/image/200px/${id}.webp`, {
    signal: AbortSignal.timeout(4000),
    cf: { cacheTtl: 86400 },
  });
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/webp')) {
    return new Response(null, { status: 404 });
  }

  return new Response(response.body, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/library') return libraryRequest(request, env);
    if (url.pathname !== '/api/clipart' && !url.pathname.startsWith('/api/clipart/')) {
      return env.ASSETS.fetch(request);
    }
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });

    try {
      if (url.pathname === '/api/clipart') return await search(url);
      const id = url.pathname.match(/^\/api\/clipart\/([1-9]\d{0,8})$/)?.[1];
      return id ? await image(id) : new Response(null, { status: 404 });
    } catch {
      return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
