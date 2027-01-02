// Two-thumb and last-energy cases inside a club. Start `npm run preview` first.
const { chromium, devices } = require('playwright');
const url = (process.argv[2] ?? 'http://localhost:4173/TechnogroupCGNGame/') + '?test';
const fail = (text) => { throw new Error(text); };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const finger = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const where = (scene, text) => page.evaluate(([scene, text]) => {
    const found = window.__game.scene.getScene(scene).children.list
      .find((c) => c.type === 'Container' && c.list.some((x) => x.text?.includes(text)));
    return found ? { x: found.x, y: found.y } : null;
  }, [scene, text]);
  const active = (scene) => page.evaluate((s) => window.__game.scene.isActive(s), scene);

  /** Fresh night, standing at Club Ehrenfeld, then through its door. */
  const inClub = async (run) => {
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.waitForTimeout(800);
    await page.tap('[data-preset=ric]');
    await page.tap('#start');
    await page.waitForTimeout(1200);
    await page.evaluate((run) => {
      const m = window.__game.scene.getScene('Map');
      m.pos = { x: (6.91706 - 6.88) * 111320 * Math.cos((50.94 * Math.PI) / 180) / 2.5, y: (50.962 - 50.95184) * 111320 / 2.5 };
      m.run = { ...m.run, delivery: run.delivery ?? null, night: { ...m.run.night, energy: run.energy } };
    }, run);
    await page.waitForTimeout(500);
    const door = (await where('Hud', 'Enter')) ?? fail('no Enter button');
    await page.touchscreen.tap(door.x, door.y);
    await page.waitForTimeout(600);
  };
  const together = async (a, b) => {
    const p = { ...(await where('Club', a)), id: 1 };
    const q = { ...(await where('Club', b)), id: 2 };
    await finger('touchStart', [p]);
    await finger('touchStart', [p, q]);
    await finger('touchEnd', []);
    await page.waitForTimeout(800);
  };
  const problems = [];

  await inClub({ energy: 4 });
  await together('Bar', 'Ausgang');
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('one-night-in-cologne.records') ?? '[]').length);
  if (records !== 1) problems.push(`the night was recorded ${records} times`);

  await inClub({ energy: 80 });
  await together('Ausgang', 'Tanzen');
  if ((await active('Dance')) && (await active('Map'))) problems.push('a dance runs on top of the street');

  await inClub({ energy: 3, delivery: 'ehrenfeld' });
  if (!(await active('End')) || (await active('Club'))) problems.push('delivering with the last energy left the club open');

  await browser.close();
  if (errors.length) problems.push(...errors);
  if (problems.length) fail(problems.join('\n'));
  console.log('EDGES OK');
})().catch((e) => { console.error(e.message); process.exit(1); });
