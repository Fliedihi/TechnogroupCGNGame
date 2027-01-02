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

  // Buttons are found by their caption, wherever the layout puts them.
  const where = (scene, text) => page.evaluate(([scene, text]) => {
    for (const child of window.__game.scene.getScene(scene).children.list) {
      if (child.type === 'Container' && child.list.some((c) => c.text?.includes(text))) return { x: child.x, y: child.y };
    }
    return null;
  }, [scene, text]);
  const press = async (scene, text) => {
    const at = (await where(scene, text)) ?? fail(`no button "${text}" in ${scene}`);
    await tap(at.x, at.y);
    await page.waitForTimeout(400);
  };
  const active = (scene) => page.evaluate((s) => window.__game.scene.isActive(s), scene);

  // Rows of the full-screen lists live in one container on the HUD.
  const row = (text) => page.evaluate((text) => {
    for (const menu of window.__game.scene.getScene('Hud').children.list) {
      const i = menu.list?.findIndex((c) => c.text?.startsWith(text)) ?? -1;
      if (i > 0 && menu.list[i - 1].width > 200) return { x: menu.list[i].x, y: menu.list[i].y };
    }
    return null;
  }, text);
  const press2 = async (text) => {
    const at = (await row(text)) ?? fail(`no row "${text}"`);
    await tap(at.x, at.y);
    await page.waitForTimeout(400);
  };
  await page.goto(url);
  await page.waitForTimeout(1000);
  await shot(page, '1-picker');
  // The creator: one plain character and instructions; a rude name is refused.
  if (await page.$('[data-preset]')) fail('presets are still there');
  if (await page.isVisible('#help')) fail('instructions open by themselves');
  await page.tap('#help-open');
  if (!(await page.isVisible('#help')) || !(await page.textContent('#help')).includes('Pfand bottles')) fail('no instructions');
  await shot(page, 'help');
  await page.evaluate(() => document.querySelector('#help').scrollTo(0, 9999));
  await shot(page, 'help-end');
  await page.tap('#help-close');
  if (await page.isVisible('#help')) fail('instructions did not close');
  const start = async () => {
    await page.tap('#start');
    await page.waitForTimeout(1200);
  };
  await page.fill('#name', 'Arschloch');
  await page.tap('#start');
  if (!(await page.isVisible('#creator')) || !(await page.textContent('.error')).includes('another name')) fail('a rude name got through');
  await page.fill('#name', '');
  await page.type('#name', 'Wasd Ric');
  if ((await page.inputValue('#name')) !== 'Wasd Ric') fail('could not type the name');
  await page.press('#name', 'Enter');
  if (!(await page.isVisible('#creator'))) fail('the keyboard Go key skipped the creator');
  for (let i = 0; i < 7; i++) await page.tap('[data-hair="1"]'); // short -> mohawk
  await page.tap('[data-part=shirt][data-color="15672124"]'); // 0xef233c
  await page.evaluate(() => document.querySelector('#creator').scrollTo(0, 0));
  await shot(page, 'creator');
  await page.evaluate(() => document.querySelector('#creator').scrollTo(0, 9999));
  await shot(page, 'creator-more');
  await start();
  await page.waitForTimeout(1500);
  if (!(await map('m.player.texture.key')).includes('-mohawk-')) fail('the creator choice did not reach the map');
  if ((await map('m.who.name')) !== 'Wasd Ric' || (await page.isVisible('#creator'))) fail('the form did not hand over');
  await shot(page, '2-map');

  const before = await map('({ ...m.pos })');
  await touch('touchStart', 100, height * 0.7);
  await touch('touchMove', 150, height * 0.7);
  const poses = new Set();
  for (let i = 0; i < 6; i++) {
    poses.add(await map('m.player.texture.key'));
    await page.waitForTimeout(110);
  }
  if (poses.size < 2 || ![...poses].every((k) => k.includes('-side-'))) fail(`no walk cycle to the side: ${[...poses]}`);
  await page.waitForTimeout(500);
  await shot(page, '3-walking');
  await page.waitForTimeout(1500);
  await touch('touchEnd');
  const after = await map('({ ...m.pos })');
  if (Math.hypot(after.x - before.x, after.y - before.y) < 20) fail(`did not walk: ${JSON.stringify([before, after])}`);
  await page.waitForTimeout(300);
  const still = await map('({ ...m.pos })');
  if (still.x !== after.x || still.y !== after.y) fail('kept walking after the finger lifted');

  if (!(await map('m.player.texture.key')).endsWith('-0')) fail('did not stand still after stopping');

  // Back to the start stop, then ride the tram.
  await page.evaluate((p) => Object.assign(window.__game.scene.getScene('Map').pos, p), before);
  await page.waitForTimeout(300);
  await tap(width - 56, height - 60);
  await page.waitForTimeout(500);
  await shot(page, '4-tram');
  await press2('Maarweg');
  await page.waitForTimeout(800);
  const rode = await map('({ ...m.pos, minutes: m.run.night.minutes })');
  if (Math.hypot(rode.x - before.x, rode.y - before.y) < 50) fail('the tram did not move the player');
  await shot(page, '5-arrived');

  // A walking thumb lifted over a tram row or the end button must not press it.
  const thumb = { x: width * 0.45, y: height * 0.85, id: 1 };
  const rowThumb = { x: width * 0.45, y: height / 2 + 24 * 5, id: 1 };
  const endThumb = { x: width * 0.45, y: height - 36, id: 1 }; // lies over the last destination
  const finger = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await page.evaluate((p) => Object.assign(window.__game.scene.getScene('Map').pos, p), before);
  await page.waitForTimeout(300);
  const other = { x: width - 56, y: height - 60, id: 2 };
  await finger('touchStart', [rowThumb]);
  await finger('touchStart', [rowThumb, other]);
  await finger('touchEnd', [other]); // the other thumb taps Tram
  await page.waitForTimeout(400);
  if (!(await page.evaluate(() => window.__game.scene.getScene('Hud').menuOpen))) fail('the tram menu did not open');
  const waiting = await map('({ ...m.pos })');
  await finger('touchEnd', []); // the walking thumb lifts over a row
  await page.waitForTimeout(400);
  const lifted = await map('({ ...m.pos })');
  if (lifted.x !== waiting.x || lifted.y !== waiting.y) fail('lifting the thumb took the tram');
  await press2('Zurück');
  await page.waitForTimeout(300);

  await finger('touchStart', [endThumb]);
  await page.evaluate(() => { window.__game.scene.getScene('Map').run.night.minutes = 599.9; });
  await page.waitForTimeout(1000);
  await finger('touchEnd', []);
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => window.__game.scene.isActive('End')))) fail('lifting the thumb skipped the end screen');
  await press('End', 'Noch eine Nacht');
  await start();

  // The club list: pick one and get the way drawn; the minimap shows a part of the city.
  const plus = await page.evaluate(() => window.__game.scene.getScene('Hud').layout.minimap);
  await tap(plus.x + plus.width - 16, plus.y + 16);
  await page.waitForTimeout(400);
  await shot(page, 'clubs');
  await press2('Bootshaus');
  await page.waitForTimeout(500);
  if ((await map('m.route.length')) < 50) fail('no way to Bootshaus');
  await shot(page, 'route');

  // Into a club: meet someone, learn a move, dance it.
  const run = () => map('({ money: m.run.money, moves: m.run.moves, points: m.run.dancePoints, met: m.run.met, energy: m.run.night.energy })');
  await page.evaluate(() => {
    const m = window.__game.scene.getScene('Map');
    m.pos = { x: (6.91706 - 6.88) * 111320 * Math.cos((50.94 * Math.PI) / 180) / 2.5, y: (50.962 - 50.95184) * 111320 / 2.5 };
    m.run = { ...m.run, money: 100 };
  });
  await page.waitForTimeout(500);
  await press('Hud', 'Enter');
  await shot(page, 'club');
  await press('Club', 'Bar: drink');
  await press('Club', 'Tanzlehrer');
  await shot(page, 'teacher');
  const lesson = (await where('Club', 'Shuffle')) ?? fail('no Shuffle lesson');
  await tap(lesson.x, lesson.y);
  await tap(lesson.x, lesson.y); // twice in a hurry: charged once
  await page.waitForTimeout(400);
  let now = await run();
  if (!now.moves.includes('shuffle') || now.money !== 100 - 4 - 20) fail(`lesson: ${JSON.stringify(now)}`);
  if (!now.met.includes('ehrenfeld')) fail('the drink met nobody');
  await press('Club', 'Back');
  await press('Club', 'Jobs');
  await shot(page, 'jobs');
  // Cloakroom game: remember the tickets, then hand back all four coats.
  await press('Club', 'Cloakroom');
  await shot(page, 'coats-look');
  const cash = (await run()).money;
  const size = Math.max(60, Math.min((width - 30) / 2, (height - 232) / 2, 130));
  for (let i = 0; i < 4; i++) {
    await page.waitForFunction((i) => {
      const c = window.__game.scene.getScene('Club').coats;
      return c.answers.length === i && c.shown >= 3;
    }, i, { timeout: 8000 });
    if (i === 0) await shot(page, 'coats-ask');
    const hanger = await page.evaluate(() => {
      const c = window.__game.scene.getScene('Club').coats;
      return c.rounds[c.answers.length].ask;
    });
    await tap(width / 2 + (hanger % 2 ? 1 : -1) * (size / 2 + 4), 132 + size / 2 + Math.floor(hanger / 2) * (size + 8));
    await page.waitForTimeout(350);
  }
  if ((await run()).money !== cash + 12) fail('four right coats did not pay 12');
  await press('Club', 'Records to');
  if (!(await map('m.destination && m.destination.id === m.run.delivery'))) fail('the record delivery got no route');
  await press('Club', 'Back');
  await press('Club', 'Tanzen');
  await shot(page, 'moves');
  await press('Dance', 'Shuffle');
  for (let i = 0; i < 16; i++) {
    // Tap each beat as it comes up.
    await page.waitForFunction((beat) => {
      const d = window.__game.scene.getScene('Dance').d;
      return d.time >= (4 + d.rhythm.notes[beat]) * (60 / d.rhythm.bpm) - 0.02;
    }, i, { polling: 'raf' });
    await tap(width / 2, height / 2);
    if (i === 5) await shot(page, 'dancing');
  }
  await page.waitForTimeout(700);
  await shot(page, 'danced');
  const energy = now.energy;
  now = await run();
  if (now.points < 100) fail(`dancing on the beat scored only ${now.points}`);
  if (!(now.energy < energy)) fail('dancing cost no energy');
  await press('Dance', 'Weiter');
  await press('Club', 'Ausgang');
  await page.waitForTimeout(500);
  if (!(await map('m.route.length > 0 && m.pin.visible'))) fail('no way or marker to the delivery club');
  if (!(await active('Map')) || !(await active('Hud'))) fail('did not get back to the street');
  await shot(page, 'street');
  await page.evaluate(() => { window.__game.scene.getScene('Map').run.night.minutes = 599.9; });
  await page.waitForTimeout(900);
  await shot(page, 'results');
  if (!(await active('End'))) fail('no results screen');
  await press('End', 'Noch eine Nacht');
  if ((await page.inputValue('#name')) !== 'Wasd Ric') fail('the character was forgotten');
  // Typing after a night still works: the game does not swallow W, A, S or D.
  await page.fill('#name', '');
  await page.type('#name', 'Dawsa');
  if ((await page.inputValue('#name')) !== 'Dawsa') fail('keys were swallowed after a night');
  await start();
  if (!(await map('m.run.moves.includes("shuffle")'))) fail('the learned move was forgotten');

  if (await map('m.route.length')) fail('last night\'s route is still there');

  // Glitzer-Gerd answers even when he will not sell, and sells when you are tired.
  const atGerd = () => page.evaluate(() => {
    const m = window.__game.scene.getScene('Map');
    m.pos = { x: (6.9400 - 6.88) * 111320 * Math.cos((50.94 * Math.PI) / 180) / 2.5, y: (50.962 - 50.94052) * 111320 / 2.5 };
  });
  await atGerd();
  await page.waitForTimeout(600);
  await shot(page, 'gerd-street');
  await press('Hud', 'Gerd');
  await shot(page, 'gerd-no');
  if (!(await row('Zurück'))) fail('Gerd did not answer');
  await press2('Zurück');
  await page.evaluate(() => {
    const m = window.__game.scene.getScene('Map');
    m.run = { ...m.run, money: 20, night: { ...m.run.night, energy: 40 } };
  });
  await press('Hud', 'Gerd');
  await press2('Funkelpille');
  if (!(await map('m.run.money === 5 && m.run.night.energy > 65'))) fail('Gerd did not sell');

  // Joystick on the right, chosen at the character picker.
  await page.goto(url);
  await page.waitForTimeout(900);
  await page.tap('[data-side=right]');
  await shot(page, 'picker-right');
  await start();
  const from = await map('({ ...m.pos })');
  await touch('touchStart', width - 100, height * 0.7);
  await touch('touchMove', width - 150, height * 0.7);
  await page.waitForTimeout(900);
  await shot(page, 'stick-right');
  await touch('touchEnd');
  if ((await map('m.pos.x')) >= from.x) fail('the right-hand joystick did not walk left');

  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(800);
  await shot(page, '6-landscape');

  await page.evaluate(() => { window.__game.scene.getScene('Map').run.night.minutes = 599.9; });
  await page.waitForTimeout(1000);
  await shot(page, '7-end');
  if (!(await page.evaluate(() => window.__game.scene.isActive('End')))) fail('the night did not end');

  await browser.close();
  if (errors.length) fail(`console errors:\n${errors.join('\n')}`);
  console.log('SMOKE OK');
})().catch((e) => { console.error(e.message); process.exit(1); });
