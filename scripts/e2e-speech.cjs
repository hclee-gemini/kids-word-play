const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ ...devices['Pixel 7'], viewport: { width: 1180, height: 820 } });
    await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"/>',
    }));
    const sets = new Map();
    await page.route('**/api/library', (route) => {
      for (const change of route.request().postDataJSON()?.changes ?? []) {
        if (change.set) sets.set(change.id, change.set);
        else sets.delete(change.id);
      }
      return route.fulfill({ json: { sets: [...sets.values()] } });
    });

    await page.addInitScript(() => {
      const local = { name: 'Device English', voiceURI: 'device', lang: 'en-US', localService: true };
      const network = { name: 'Network English', voiceURI: 'network', lang: 'en-US', localService: false };
      const probe = window.tts = { mode: 'stall-first', attempts: [], completed: [], resumes: 0 };
      let lastCanceled = -1000;
      let active;
      let paused = true;
      const engine = {
        get paused() { return paused; },
        get speaking() { return Boolean(active); },
        pending: false,
        getVoices: () => [network, local],
        cancel() {
          lastCanceled = performance.now();
          active = undefined;
        },
        resume() {
          probe.resumes++;
          paused = false;
        },
        speak(utterance) {
          probe.attempts.push([utterance.text, utterance.voice?.voiceURI ?? 'platform']);
          if (paused || performance.now() - lastCanceled < 50) return;
          active = utterance;
          if (probe.mode === 'stall-first' && probe.attempts.length === 1) return;
          if (probe.mode === 'hold') return;
          setTimeout(() => {
            if (active !== utterance) return;
            active = undefined;
            if (probe.mode === 'blocked' || probe.mode === 'error') {
              utterance.onerror?.({ error: probe.mode === 'blocked' ? 'not-allowed' : 'synthesis-failed' });
            } else {
              utterance.onstart?.();
              probe.completed.push(utterance.text);
              utterance.onend?.();
            }
          }, 25);
        },
      };
      Object.defineProperty(window, 'speechSynthesis', { value: engine });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: class {
          constructor(text) { this.text = text; }
        },
      });
    });

    await page.goto(process.env.KWP_TEST_URL ?? 'http://localhost:4173/');
    await page.getByRole('button', { name: /과일 Fruits/ }).tap();
    const word = (text) => page.locator('.strip-item').filter({ hasText: text });
    const result = () => page.evaluate(() => window.tts);

    await word('apple').tap();
    await page.waitForFunction(() => window.tts.completed.includes('apple'));
    assert.deepEqual((await result()).attempts, [['apple', 'device'], ['apple', 'platform']]);
    assert.equal((await result()).resumes, 1);

    await word('banana').tap();
    await page.waitForFunction(() => window.tts.completed.includes('banana'));
    assert.deepEqual((await result()).attempts.at(-1), ['banana', 'platform']);

    await page.evaluate(() => { window.tts.mode = 'error'; });
    await word('grape').tap();
    await page.getByText('발음을 재생하지 못했어요.', { exact: false }).waitFor();
    assert.deepEqual((await result()).attempts.slice(-2), [['grape', 'platform'], ['grape', 'device']]);

    await page.evaluate(() => { window.tts.mode = 'blocked'; });
    await word('orange').tap();
    await page.getByText('단어를 다시 눌러 발음을 들어 보세요.').waitFor();
    assert.equal((await result()).attempts.filter(([text]) => text === 'orange').length, 1);

    // Several fast taps should cancel the held utterance and still play the final word.
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.strip-item')];
      window.tts.mode = 'hold';
      buttons.find((button) => button.innerText === 'peach').click();
      window.tts.mode = 'normal';
      buttons.find((button) => button.innerText === 'strawberry').click();
      buttons.find((button) => button.innerText === 'lemon').click();
    });
    await page.waitForFunction(() => window.tts.completed.includes('lemon'));
    assert.equal((await result()).completed.includes('strawberry'), false);
    await page.locator('.speech-notice').waitFor({ state: 'detached' });
    console.log('Speech resumes, retries a stalled utterance, remembers the working voice, reports failure, and recovers after rapid taps.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
