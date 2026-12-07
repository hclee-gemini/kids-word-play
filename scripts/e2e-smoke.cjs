const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const phone = process.argv[3] === 'phone';
  const viewport = phone ? { width: 360, height: 800 } : { width: 1180, height: 820 };
  const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport, reducedMotion: 'reduce' });
  await ctx.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const B = 'http://localhost:4173/';
  const shot = async (name) => {
    const { width, scrollWidth } = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    assert.ok(scrollWidth <= width, `${name}: horizontal overflow (${scrollWidth} > ${width})`);
    await page.screenshot({ path: `${OUT}/${name}.png` });
  };

  await page.goto(B); await page.waitForTimeout(800); await shot('01-home');
  await page.tap('text=＋ 새 단어장');
  await page.fill('.field input', '테스트 단어장');
  await page.fill('textarea', 'apple 사과\nice cream - 아이스크림, t-shirt: 티셔츠, sun, zebra, robot, xylophone 실로폰, 사과');
  await page.tap('text=＋ 목록에 추가');
  await page.waitForTimeout(300); await shot('02-edit');
  console.log('words in editor:', await page.$$eval('.word-text', (els) => els.map((e) => e.value)));
  console.log('note:', await page.textContent('.field .note').catch(() => null));
  await page.tap('text=저장'); await page.waitForTimeout(400); await shot('03-hub');
  const hash = await page.evaluate(() => location.hash); console.log('hub:', hash);
  const setId = hash.split('/')[2];

  async function play(game, solver, name) {
    await page.goto(`${B}#/play/${setId}/${game}`); await page.waitForTimeout(700);
    await shot(`${name}-a`);
    for (let i = 0; i < 60; i++) {
      if (await page.$('.finished')) break;
      await solver();
    }
    await page.waitForTimeout(300);
    await shot(`${name}-z`);
    assert.ok(await page.$('.finished'), `${game} did not finish`);
    console.log(game, 'finished');
  }

  await play('cards', async () => { await page.tap('[aria-label="다음"]'); await page.waitForTimeout(150); }, '10-cards');

  await play('listen', async () => {
    const btns = await page.$$('.choice:not([disabled])');
    if (btns.length) await btns[0].tap();
    await page.waitForTimeout(350);
    if (await page.$('.choice.right')) await page.waitForTimeout(1300);
  }, '11-listen');

  // memory: flip a card, then find its partner by matching label
  await page.goto(`${B}#/play/${setId}/memory`); await page.waitForTimeout(600); await shot('12-memory-a');
  const n = (await page.$$('.mcard')).length;
  const labels = await page.$$eval('.mcard', (els) => els.map((e) => {
    const f = e.querySelector('.mcard-front');
    return (f.querySelector('.mcard-text')?.innerText || f.querySelector('.pic')?.getAttribute('aria-label') || f.querySelector('img')?.alt || '').trim();
  }));
  const done = new Set();
  for (let i = 0; i < n; i++) {
    if (done.has(i)) continue;
    const j = labels.findIndex((l, k) => k !== i && l === labels[i]);
    await page.tap(`.mcard >> nth=${i}`); await page.waitForTimeout(300);
    if (i === 0) {
      // deliberately miss once to test the shake/flip-back path
      const wrong = labels.findIndex((l) => l !== labels[0]);
      await page.tap(`.mcard >> nth=${wrong}`); await page.waitForTimeout(700); await shot('12-memory-miss');
      await page.waitForTimeout(800);
      await page.tap(`.mcard >> nth=${i}`); await page.waitForTimeout(300);
    }
    await page.tap(`.mcard >> nth=${j}`); await page.waitForTimeout(800);
    done.add(i); done.add(j);
    if (done.size === 4) await shot('12-memory-b');
  }
  await page.waitForTimeout(1800);
  assert.ok(await page.$('.finished'), 'memory did not finish'); console.log('memory finished'); await shot('12-memory-z');

  await play('first', async () => {
    const btns = await page.$$('.letter-btn:not([disabled])');
    if (btns.length) await btns[0].tap();
    await page.waitForTimeout(300);
    if (await page.$('.letter-btn.right')) await page.waitForTimeout(1700);
  }, '13-first');

  let spellShot = false;
  await play('spell', async () => {
    const tiles = await page.$$('.tile:not(.used)');
    for (const t of tiles) {
      const before = (await page.$$('.slot.filled')).length;
      await t.tap(); await page.waitForTimeout(120);
      const after = (await page.$$('.slot.filled')).length;
      if (after > before) break;
      await page.waitForTimeout(400);
    }
    if (!spellShot && (await page.$$('.slot.filled')).length >= 2) { spellShot = true; await shot('14-spell-mid'); }
    if ((await page.$$('.slot:not(.filled)')).length === 0) await page.waitForTimeout(1900);
  }, '14-spell');

  await play('balloon', async () => {
    const bs = await page.$$('.balloon:not(.popped)');
    for (const b of bs) {
      await b.tap(); await page.waitForTimeout(250);
      if (await page.$('.balloon.popped')) { await page.waitForTimeout(1500); break; }
      await page.waitForTimeout(300);
    }
  }, '15-balloon');

  assert.deepEqual(errors, []);
  console.log('ERRORS: none');
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
