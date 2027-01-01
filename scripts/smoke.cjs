// Plays the built game on an emulated phone. Start `npm run preview` first.
// Run: node scripts/smoke.cjs [url]   (needs Playwright with Chromium)
const { chromium, devices } = require('playwright');

const url = (process.argv[2] ?? 'http://localhost:4173/TechnogroupCGNGame/') + '?test';
const shot = (page, name) => page.screenshot({ path: `smoke-${name}.png` });
const fail = (text) => { throw new Error(text); };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const { width, height } = page.viewportSize();
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tap = (x, y) => page.touchscreen.tap(x, y);
  const map = (fn) => page.evaluate(`(() => { const m = window.__game.scene.getScene('Map'); return ${fn}; })()`);

  await page.goto(url);
  await page.waitForTimeout(1000);
  await shot(page, '1-picker');
  await tap(width / 2 + Math.min(width / 3, 160), height * 0.62); // third card: Ric
  await page.waitForTimeout(1500);
  if ((await map('m.player.texture.key')) !== 'figure-ric') fail('Ric was not picked');
  await shot(page, '2-map');

  const before = await map('({ ...m.pos })');
  await touch('touchStart', 100, height * 0.7);
  await touch('touchMove', 150, height * 0.7);
  await page.waitForTimeout(500);
  await shot(page, '3-walking');
  await page.waitForTimeout(1500);
  await touch('touchEnd');
  const after = await map('({ ...m.pos })');
  if (Math.hypot(after.x - before.x, after.y - before.y) < 20) fail(`did not walk: ${JSON.stringify([before, after])}`);
  await page.waitForTimeout(300);
  const still = await map('({ ...m.pos })');
  if (still.x !== after.x || still.y !== after.y) fail('kept walking after the finger lifted');

  // Back to the start stop, then ride the tram.
  await page.evaluate((p) => Object.assign(window.__game.scene.getScene('Map').pos, p), before);
  await page.waitForTimeout(300);
  await tap(width - 56, height - 60);
  await page.waitForTimeout(500);
  await shot(page, '4-tram');
  await tap(width / 2, height / 2 - 24 * 5); // first destination
  await page.waitForTimeout(800);
  const rode = await map('({ ...m.pos, minutes: m.night.minutes })');
  if (Math.hypot(rode.x - before.x, rode.y - before.y) < 50) fail('the tram did not move the player');
  await shot(page, '5-arrived');

  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(800);
  await shot(page, '6-landscape');

  await page.evaluate(() => { window.__game.scene.getScene('Map').night.minutes = 599.9; });
  await page.waitForTimeout(1000);
  await shot(page, '7-end');
  if (!(await page.evaluate(() => window.__game.scene.isActive('End')))) fail('the night did not end');

  await browser.close();
  if (errors.length) fail(`console errors:\n${errors.join('\n')}`);
  console.log('SMOKE OK');
})().catch((e) => { console.error(e.message); process.exit(1); });
