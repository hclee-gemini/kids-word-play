const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

const base = process.env.KWP_TEST_URL ?? 'http://localhost:4178/';
const key = 'kwp.sets.v1';
const legacySet = {
  id: 'legacy-set',
  title: '이전 단어장',
  words: [{ id: 'legacy-apple', text: 'apple', emoji: '🍎' }],
  createdAt: 1000,
  updatedAt: 1000,
};

async function prepare(browser) {
  const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 800 } });
  await context.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
  await context.route('https://cdn.jsdelivr.net/gh/**', (route) => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="5"/></svg>',
  }));
  return context;
}

async function saved(page) {
  await page.getByText('서버에 저장됨', { exact: true }).first().waitFor({ timeout: 15000 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const oldBrowser = await prepare(browser);
    const old = await oldBrowser.newPage();
    await old.addInitScript(({ key, legacySet }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify([legacySet]));
    }, { key, legacySet });
    await old.goto(base);
    await saved(old);
    await old.getByText(legacySet.title, { exact: true }).waitFor();

    await old.getByRole('button', { name: '백업·복구' }).tap();
    const code = await old.getByLabel('내 복구 코드').inputValue();
    assert.match(code, /^[a-f0-9]{48}$/);
    await old.getByRole('button', { name: '닫기' }).tap();

    const failSync = (route) => route.fulfill({ status: 503, body: 'temporary failure' });
    await old.route('**/api/library', failSync);
    await old.getByRole('button', { name: '＋ 새 단어장' }).tap();
    await old.locator('.field input').first().fill('동네 단어장');
    await old.locator('textarea').fill('bus, school');
    await old.getByRole('button', { name: '저장', exact: true }).tap();
    await old.waitForURL('**/#/set/*');
    await old.getByRole('button', { name: '처음으로' }).tap();
    await old.getByText('이 기기에 저장됨 · 서버 연결 대기 중', { exact: true }).waitFor();
    await old.getByText('동네 단어장', { exact: true }).waitFor();
    await old.unroute('**/api/library', failSync);
    await old.getByRole('button', { name: '백업·복구' }).tap();
    await old.getByRole('button', { name: '서버 저장 다시 시도' }).tap();
    await saved(old);
    await oldBrowser.close();

    const freshBrowser = await prepare(browser);
    const fresh = await freshBrowser.newPage();
    await fresh.goto(base);
    await saved(fresh);
    assert.equal(await fresh.getByText('동네 단어장', { exact: true }).count(), 0);
    await fresh.getByRole('button', { name: '백업·복구' }).tap();
    await fresh.getByLabel('보관한 복구 코드').fill(code);
    await fresh.getByRole('button', { name: '단어장 복구' }).tap();
    await fresh.getByText('복구한 단어장을 불러왔어요.').waitFor();
    await fresh.getByRole('button', { name: '닫기' }).tap();
    await fresh.getByText(legacySet.title, { exact: true }).waitFor();
    await fresh.getByText('동네 단어장', { exact: true }).waitFor();

    const api = freshBrowser.request;
    const headers = { Authorization: `Bearer ${code}` };
    const library = await api.get(new URL('/api/library', base).href, { headers });
    assert.equal(library.status(), 200);
    assert.equal((await library.json()).sets.length, 2);
    assert.equal((await api.get(new URL('/api/library', base).href)).status(), 401);

    await fresh.getByText(legacySet.title, { exact: true }).tap();
    await fresh.getByRole('button', { name: '단어장 고치기' }).tap();
    fresh.once('dialog', (dialog) => dialog.accept());
    await fresh.getByRole('button', { name: '단어장 지우기' }).tap();
    await fresh.waitForURL('**/#/');
    await saved(fresh);

    const replay = await api.post(new URL('/api/library', base).href, {
      headers,
      data: { changes: [{ id: legacySet.id, at: legacySet.updatedAt, operation: 'stale-retry', set: legacySet }] },
    });
    assert.equal(replay.status(), 200);
    assert.deepEqual((await replay.json()).sets.map((set) => set.title), ['동네 단어장']);
    console.log('Legacy migration, offline retry, clean-browser recovery, and stale deletion replay passed');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
