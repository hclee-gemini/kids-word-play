const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const phone = process.argv[3] === 'phone';
  const viewport = phone ? { width: 360, height: 800 } : { width: 1180, height: 820 };
  const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport, reducedMotion: 'reduce' });
  await ctx.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route('https://cdn.jsdelivr.net/gh/**', (route) => {
    const url = route.request().url();
    const missing = url.endsWith('/assets/svg/2600.svg') || url.endsWith('/1f993.svg') || url.endsWith('/1F993.svg');
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: missing ? '' : '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="12"/></svg>',
    });
  });
  const thumbnails = {
    '101': 'iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAHUlEQVR4nGOwoRJgGDVo1KBRg0YNGjVo1KCBNwgANA6VEAYlcRsAAAAASUVORK5CYII=',
    '102': 'iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGP4YKRBFcQwatCoQaMGjRo0atCoQQNvEAAb2eafXI6KtAAAAABJRU5ErkJggg==',
    '103': 'iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGMQ2eJGFcQwatCoQaMGjRo0atCoQQNvEADaGl+fXfGa0gAAAABJRU5ErkJggg==',
  };
  await ctx.route('**/api/clipart?*', (route) => {
    const word = new URL(route.request().url()).searchParams.get('word');
    return route.fulfill({ json: { ids: word === 'xylophone' ? Object.keys(thumbnails) : [] } });
  });
  await ctx.route('**/api/clipart/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({ contentType: 'image/png', body: Buffer.from(thumbnails[id], 'base64') });
  });
  const backups = new Map();
  await ctx.route('**/api/library', (route) => {
    const request = route.request();
    const code = request.headers().authorization;
    const sets = backups.get(code) ?? new Map();
    for (const change of request.postDataJSON()?.changes ?? []) {
      if (change.set) sets.set(change.id, change.set);
      else sets.delete(change.id);
    }
    backups.set(code, sets);
    return route.fulfill({ json: { sets: [...sets.values()].sort((a, b) => b.createdAt - a.createdAt) } });
  });
  await ctx.addInitScript(() => {
    if (!/\/(spell|balloon|slice|monsters)$/.test(location.hash)) return;
    window.spokenWords = [];
    speechSynthesis.speak = (utterance) => {
      window.spokenWords.push(utterance.text);
      utterance.onstart?.(new Event('start'));
      window.finishSpeech = () => utterance.onend?.(new Event('end'));
    };
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const B = process.env.KWP_TEST_URL ?? 'http://localhost:4173/';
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
  await page.fill('textarea', 'apple 사과\nice cream - 아이스크림, t-shirt: 티셔츠, sun, zebra, robot, xylophone 실로폰, goldfish, 사과');
  await page.tap('text=＋ 목록에 추가');
  await page.waitForTimeout(300); await shot('02-edit');
  const wordRow = (word) => page.locator('.word-row').filter({
    has: page.locator(`.word-text[value="${word}"]`),
  });
  for (const [word, asset] of [
    ['apple', '/twemoji@v17.0.3/assets/svg/1f34e.svg'],
    ['goldfish', '/openmoji@17.0.0/color/svg/E000.svg'],
    ['sun', '/openmoji@17.0.0/color/svg/2600.svg'],
  ]) {
    const image = wordRow(word).locator(`img[src$="${asset}"]`);
    await image.evaluate((element) => element.decode());
  }
  const xylophone = wordRow('xylophone');
  await xylophone.locator('img[src="/api/clipart/102"]').waitFor({ state: 'visible' });
  await xylophone.getByRole('button', { name: '그림 고르기' }).tap();
  const picker = page.getByRole('dialog');
  await picker.getByRole('button', { name: '컬러 그림 2', exact: true }).waitFor();
  assert.equal(await picker.locator('.clipart-results img').count(), 2);
  assert.equal(await picker.locator('img[src="/api/clipart/101"]').count(), 0);
  await picker.getByRole('button', { name: 'OpenClipart 그림 빼기' }).tap();
  assert.equal(await xylophone.locator('.pic-fallback').innerText(), 'X');
  await xylophone.getByRole('button', { name: '그림 고르기' }).tap();
  await picker.getByRole('button', { name: '컬러 그림 2', exact: true }).tap();
  await xylophone.locator('img[src="/api/clipart/103"]').waitFor({ state: 'visible' });
  assert.equal(await wordRow('zebra').locator('.pic-fallback').innerText(), 'Z');
  console.log('words in editor:', await page.$$eval('.word-text', (els) => els.map((e) => e.value)));
  console.log('note:', await page.textContent('.field .note').catch(() => null));
  await page.tap('text=저장'); await page.waitForTimeout(400); await shot('03-hub');
  const hash = await page.evaluate(() => location.hash); console.log('hub:', hash);
  const setId = hash.split('/')[2];
  await page.reload();
  await page.locator('img[src="/api/clipart/103"]').waitFor({ state: 'visible' });

  assert.equal(await page.locator('.game-card').count(), 7);
  assert.equal(await page.getByRole('button', { name: /보물상자/ }).count(), 1);
  assert.equal(await page.getByRole('button', { name: /철자 퍼즐/ }).count(), 0);
  assert.equal(await page.getByText('짝 맞추기', { exact: true }).count(), 0);
  assert.equal(await page.locator('.game-card').filter({ hasText: '낱말 베기' }).locator('.game-icon').innerText(), '⚔️');

  assert.equal(await page.locator('.play-options').count(), 0);
  const edit = page.getByRole('button', { name: '단어장 고치기' });
  assert.equal(await edit.innerText(), '⚙️');
  await edit.tap();
  await page.getByRole('heading', { name: '단어장 고치기' }).waitFor();
  await page.getByRole('radio', { name: '휴대폰용' }).check();
  const screen = page.locator('.app-screen');
  assert.equal(await screen.getAttribute('data-device'), 'phone');
  assert.equal(Math.round((await screen.boundingBox()).width), Math.min(480, viewport.width));
  await page.getByRole('radio', { name: '태블릿용' }).check();
  assert.equal(await screen.getAttribute('data-device'), 'tablet');
  assert.equal(Math.round((await screen.boundingBox()).width), viewport.width);

  const hidePictures = phone;
  await page.getByRole('radio', { name: phone ? '휴대폰용' : '태블릿용' }).check();
  await page.getByRole('radio', { name: hidePictures ? '그림 가리기' : '그림 보기' }).check();
  await page.reload();
  assert.ok(await page.getByRole('radio', { name: phone ? '휴대폰용' : '태블릿용' }).isChecked());
  assert.ok(await page.getByRole('radio', { name: hidePictures ? '그림 가리기' : '그림 보기' }).isChecked());
  await shot('04-play-settings');
  await page.getByRole('button', { name: '뒤로' }).tap();
  await page.locator('.word-strip').waitFor();
  assert.equal(await page.locator('.play-options').count(), 0);
  assert.equal(await page.locator('.word-strip .pic').count() > 0, !hidePictures);

  async function play(game, solver, name) {
    const query = game === 'spell' ? '?treasure-test' : '';
    await page.goto(`${B}${query}#/play/${setId}/${game}`); await page.waitForTimeout(700);
    await shot(`${name}-a`);
    if (hidePictures) assert.equal(await page.locator('.game .pic').count(), 0);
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

  await play('first', async () => {
    const btns = await page.$$('.letter-btn:not([disabled])');
    if (btns.length) await btns[0].tap();
    await page.waitForTimeout(300);
    if (await page.$('.letter-btn.right')) await page.waitForTimeout(1700);
  }, '13-first');

  let treasureShot = false;
  let checkedTreasurePrompt = false;
  await play('spell', async () => {
    const chest = page.locator('.treasure-chest');
    const opening = () => chest.evaluate((element) => parseFloat(element.style.getPropertyValue('--lid-angle')));
    if (!checkedTreasurePrompt) {
      assert.equal(Math.abs(await opening()), 0);
      assert.equal(await page.locator('.treasure-prompt .pic').count(), hidePictures ? 0 : 1);
      await page.waitForFunction(() => window.spokenWords.length > 0);
      const heard = await page.evaluate(() => window.spokenWords.at(-1));
      await page.getByRole('button', { name: '다시 듣기' }).tap();
      await page.waitForFunction(() => window.spokenWords.length >= 2);
      assert.equal(await page.evaluate(() => window.spokenWords.at(-1)), heard);
      checkedTreasurePrompt = true;
    }

    const before = await page.locator('.slot.filled').count();
    const beforeOpening = await opening();
    for (const tile of await page.$$('.tile:not(.used)')) {
      await tile.tap();
      const after = await page.locator('.slot.filled').count();
      if (after > before) {
        assert.ok(await opening() < beforeOpening, 'a correct letter opens the chest further');
        break;
      }
      assert.equal(await opening(), beforeOpening, 'a wrong letter leaves the chest in place');
    }
    if (await chest.evaluate((element) => element.classList.contains('open'))) {
      assert.equal(await opening(), -74);
      await page.getByRole('status').filter({ hasText: '보물을 찾았어요!' }).waitFor();
      assert.equal(await page.locator('.treasure-prizes span').count(), 5);
      if (!treasureShot) {
        await shot('14-treasure-open');
        treasureShot = true;
      }
      await page.getByRole('button', { name: '다음', exact: true }).tap();
    } else {
      assert.equal(await page.locator('.treasure-prizes').count(), 0);
    }
  }, '14-treasure');

  await page.goto(`${B}?pirate-test#/play/${setId}/balloon`);
  const sea = page.locator('.pirate-sea');
  const ship = page.locator('.pirate-ship');
  const targets = page.locator('.pirate-target');
  await ship.waitFor();
  await shot('15-pirate-a');
  const startPosition = (await ship.boundingBox()).x;
  await page.waitForFunction(() => window.spokenWords.length > 0);
  assert.equal(await targets.count(), 0, 'submarines wait for pronunciation');
  await page.evaluate(() => window.finishSpeech());
  await targets.first().waitFor();
  const firstTarget = await page.evaluate(() => window.spokenWords.at(-1));
  const wrongTarget = targets.filter({ hasNotText: new RegExp(`^${firstTarget}$`) }).first();
  for (let i = 0; i < 2; i++) {
    await wrongTarget.tap();
    await sea.locator('.pirate-shot').waitFor({ state: 'attached' });
    await page.getByText('다시 골라 봐요').waitFor();
  }
  if (hidePictures) assert.equal(await page.locator('.pirate-hint').count(), 0);
  else await page.locator('.pirate-hint').waitFor();
  await shot('15-pirate-hint');

  async function replayPrompt() {
    const before = await page.evaluate(() => window.spokenWords.length);
    await page.getByRole('button', { name: '단어 듣기' }).tap();
    await page.waitForFunction((count) => window.spokenWords.length > count, before);
    return page.evaluate(() => {
      window.finishSpeech();
      return window.spokenWords.at(-1);
    });
  }

  const roundCount = await page.locator('.progress .dot').count();
  for (let round = 0; round < roundCount; round++) {
    // Replay from the speaker so the answer comes from the same audio path as the player's.
    const spoken = await replayPrompt();
    const target = sea.getByRole('button', { name: spoken, exact: true });
    await target.tap();
    await sea.locator('.pirate-shot').waitFor({ state: 'attached' });
    assert.equal(await sea.locator('.pirate-muzzle-flash').count(), 1);
    await sea.locator('.pirate-target.hit').waitFor();
    assert.equal(await sea.locator('.pirate-splash').count(), 1);
    assert.ok(await target.isDisabled(), 'additional shots are locked while a hit is showing');
    if (round === 0) await shot('15-pirate-hit');
    await sea.locator('.pirate-target.hit').waitFor({ state: 'detached' });
    if (round === 0) {
      assert.ok((await ship.boundingBox()).x > startPosition, 'ship advances after a correct answer');
    }
  }
  await page.locator('.finished').waitFor();
  await shot('15-pirate-z');
  console.log('pirate ship finished');

  await page.goto(`${B}?slice-test#/play/${setId}/slice`);
  await page.getByRole('button', { name: '단어 듣고 시작' }).tap();
  await page.waitForFunction(() => window.spokenWords.length === 1);
  assert.equal(await page.locator('.slice-target').count(), 0, 'cards wait for pronunciation to finish');
  await page.evaluate(() => window.finishSpeech());
  const sliceBoard = page.locator('.slice-board');
  await sliceBoard.locator('.slice-target').first().waitFor();
  await shot('16-slice-a');
  assert.equal(await sliceBoard.locator('.slice-target .pic').count(), hidePictures ? 0 : await sliceBoard.locator('.slice-target').count());
  let sliceSpeechCount = 1;
  for (let round = 0; round < roundCount; round++) {
    if (round > 0) {
      await page.waitForFunction((previous) => window.spokenWords.length > previous, sliceSpeechCount);
      assert.equal(await sliceBoard.locator('.slice-target').count(), 0);
      await page.evaluate(() => window.finishSpeech());
    }
    const spoken = await page.evaluate(() => window.spokenWords.at(-1));
    if (round === 0) {
      const wrong = sliceBoard.locator('.slice-target').filter({ hasNotText: new RegExp(`^${spoken}$`) }).first();
      await wrong.tap();
      await page.locator('.slice-feedback').getByText('다시 골라 봐요').waitFor();
      assert.equal(await sliceBoard.locator('.slice-piece').count(), 0);
    }
    await sliceBoard.getByRole('button', { name: spoken, exact: true }).tap();
    await sliceBoard.locator('.slice-piece').first().waitFor();
    assert.equal(await sliceBoard.locator('.slice-piece').count(), 2);
    if (hidePictures) assert.equal(await sliceBoard.locator('.slice-piece .pic').count(), 0);
    assert.equal(await sliceBoard.locator('.slice-target:enabled').count(), 0);
    if (round === 0) await shot('16-slice-hit');
    sliceSpeechCount = await page.evaluate(() => window.spokenWords.length);
    await sliceBoard.locator('.slice-piece').first().waitFor({ state: 'detached' });
  }
  await page.locator('.finished').waitFor();
  await shot('16-slice-z');
  console.log('word slice finished');

  await page.goto(`${B}?monster-test#/play/${setId}/monsters`);
  const hall = page.locator('.monster-stage');
  const monsters = hall.locator('.monster-target');
  await page.waitForFunction(() => window.spokenWords.length > 0);
  assert.equal(await monsters.count(), 0, 'monsters wait for the pronunciation');
  await page.evaluate(() => window.finishSpeech());
  await monsters.first().waitFor();
  assert.equal(await hall.locator('.monster-art').count(), 4);
  assert.equal(await hall.locator('.monster-art.skeleton').count(), 1);
  assert.equal(await hall.locator('.monster-art.octopus-captain').count(), 1);
  assert.equal(await hall.locator('.monster-badge .pic').count(), hidePictures ? 0 : 4);
  assert.ok(await page.evaluate(async () => {
    const atlases = await Promise.all(['/monster-atlas.webp', '/monster-sea-atlas.webp'].map(async (src) => {
      const art = new Image();
      art.src = src;
      await art.decode();
      return art.naturalWidth;
    }));
    return atlases.every((width) => width > 0);
  }));
  await shot('17-monsters-a');

  const firstMonster = await page.evaluate(() => window.spokenWords.at(-1));
  await monsters.filter({ hasNotText: new RegExp(`^${firstMonster}$`) }).first().tap();
  await hall.locator('.monster-pellet').waitFor({ state: 'attached' });
  await page.getByText('다시 골라 봐요', { exact: true }).waitFor();
  assert.equal(await hall.locator('.monster-target.down').count(), 0);

  for (let round = 0; round < roundCount; round++) {
    const spoken = await replayPrompt();
    await hall.getByRole('button', { name: spoken, exact: true }).tap();
    await hall.locator('.monster-pellet').waitFor({ state: 'attached' });
    await hall.locator('.monster-target.down').waitFor();
    assert.equal(await hall.locator('.monster-hall.advancing').count(), 1);
    assert.ok(await hall.getByRole('button', { name: spoken, exact: true }).isDisabled());
    if (round === 0) await shot('17-monsters-hit');
    await hall.locator('.monster-target.down').waitFor({ state: 'detached' });
  }
  await page.locator('.finished').waitFor();
  await shot('17-monsters-z');
  console.log('monster slingshot finished');

  assert.deepEqual(errors, []);
  console.log('ERRORS: none');
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
