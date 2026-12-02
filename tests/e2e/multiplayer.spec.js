// The two-tab multiplayer prototype (?lab=multiplayer, docs/multiplayer.md): two pages of one browser see each other.
import { expect, test } from '@playwright/test';
import { watchErrors } from './render-helpers.js';

const state = page => page.evaluate(() => window.__joyride.state());

// Each test runs two pages in software WebGL, a few frames a second each in CI, where the game runs that much slower
// (its step is capped at 0.05 s). So the two tests take turns rather than run side by side, the sky has no clouds, and
// the walk to the Volvo starts 2.5 m east of Torget, about 1 m from its reach, instead of 3.8 m.
test.describe.configure({ mode: 'serial' });
const NO_CLOUDS = 'clouds=off',
  NEAR_VOLVO = 'at=-6.4,30.1';
// both pages load at once: one loaded after the other waits for the first, whose title screen already draws every frame
// in software WebGL, and took 56 s instead of 11 s here, past the test's timeout in CI
const load = async (page, url) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto(url);
  await page.waitForFunction(() => window.__joyride);
};

// The two-tab test walks, drives and screenshots after both pages have built the world, which alone takes most of a
// minute under load: in CI its first run ran out of the default 120 s at its last screenshot, and its retry passed in
// 1.9 min. 180 s leaves room. The file is serial, so a failure reruns both tests: at worst 180 + 120 s twice, 10 min,
// which with setup and the shard's other tests stays inside the job's 15 minutes.
const TWO_TABS_TIMEOUT_MS = 180_000;

test('two tabs in one room show each other, on foot and in a car', async ({ context }, info) => {
  test.setTimeout(TWO_TABS_TIMEOUT_MS);
  const room = 'test-' + info.workerIndex + '-' + Date.now();
  const pages = [await context.newPage(), await context.newPage()];
  const errors = pages.map(watchErrors);
  await Promise.all(
    pages.map(page => load(page, `/index.html?lab=multiplayer&${NO_CLOUDS}&${NEAR_VOLVO}&room=${room}`)),
  );
  for (const page of pages) await page.locator('#go').click();
  const [a, b] = pages;
  const carCount = (await state(b)).carCount;
  for (const page of pages) await expect.poll(async () => (await state(page)).remotePlayers).toBe(1);

  // a walks to the parked car beside Torget and gets in; b keeps showing one remote player through the change
  await a.bringToFront();
  await a.keyboard.down('KeyD');
  await expect.poll(async () => (await state(a)).near, { intervals: [50] }).not.toBeNull();
  await a.keyboard.up('KeyD');
  await a.waitForTimeout(400); // let b catch up: it draws a a little in the past
  await info.attach('tab-b-sees-tab-a-on-foot', {
    body: await b.screenshot({ path: info.outputPath('tab-b-sees-tab-a-on-foot.png') }),
    contentType: 'image/png',
  });
  await a.keyboard.press('KeyE');
  await expect.poll(async () => (await state(a)).inCar).toBe(true);
  await a.keyboard.down('KeyW');
  await a.waitForTimeout(1500);
  await a.keyboard.up('KeyW');
  expect((await state(b)).remotePlayers).toBe(1);
  // the car a drives is the same car in b: b moves its own one, and has no car more than before
  await expect.poll(async () => (await state(b)).remoteCars.length).toBe(1);
  await a.waitForTimeout(600); // a's car has stopped, and b has caught up
  const [at, seen] = [await state(a), await state(b)];
  expect(seen.carCount).toBe(carCount);
  expect(Math.hypot(seen.remoteCars[0].x - at.x, seen.remoteCars[0].z - at.z)).toBeLessThan(1);
  await info.attach('tab-b-sees-tab-a', {
    body: await b.screenshot({ path: info.outputPath('tab-b-sees-tab-a.png') }),
    contentType: 'image/png',
  });

  // a closed tab leaves the others' world
  await a.close();
  await expect.poll(async () => (await state(b)).remotePlayers).toBe(0);
  expect(await state(b)).toMatchObject({ remoteCars: [], carCount }); // the car stays, with nobody in it
  expect(errors.flat()).toEqual([]);
});

// Diagnostic, read-only: in CI the canvas took the click on Invite (run 46907166133). This records what lies under the
// button's centre, and how the panel, the canvas and the stage are laid out, before the click, so a failed click still
// has it in the report. Remove it once the cause is fixed.
const attachInviteHitDiagnostic = async (page, invite, info, pageIndex) => {
  const handle = await invite.elementHandle();
  const report = await page.evaluate(button => {
    const r = button.getBoundingClientRect();
    const box = el => {
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, width: b.width, height: b.height };
    };
    const describe = el => ({ tag: el.tagName, id: el.id, class: el.className?.baseVal ?? el.className });
    const layout = id => {
      const el = document.getElementById(id);
      if (!el) return null;
      const c = getComputedStyle(el);
      const { position, zIndex, pointerEvents, visibility, display, transform } = c;
      return { position, zIndex, pointerEvents, visibility, display, transform, rect: box(el) };
    };
    return {
      button: box(button),
      underCentre: document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).map(describe),
      pointerLock: document.pointerLockElement && describe(document.pointerLockElement),
      fullscreen: document.fullscreenElement && describe(document.fullscreenElement),
      mp: layout('mp'),
      gl: layout('gl'),
      stage: layout('stage'),
    };
  }, handle);
  await info.attach(`invite-hit-diagnostic-page-${pageIndex}`, {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
};

// the webrtc connector (&net=webrtc): two pages swap an invite code and a reply code through the panel.
// &stun=off: the test asks no server outside this computer
test('two pages swap WebRTC invite and reply codes through the panel', async ({ context }, info) => {
  test.setTimeout(120_000);
  const pages = [await context.newPage(), await context.newPage()];
  const errors = pages.map(watchErrors);
  await Promise.all(pages.map(page => load(page, `/index.html?lab=multiplayer&net=webrtc&stun=off&${NO_CLOUDS}`)));
  for (const [i, page] of pages.entries()) {
    await page.locator('#go').click();
    const invite = page.locator('#mp button', { hasText: 'Invite' }).first();
    await attachInviteHitDiagnostic(page, invite, info, i);
    await invite.click();
  }
  const [a, b] = pages;
  const code = page => page.locator('#mp-out');
  // the panel says who learns the player's address before they make a code
  await expect(a.locator('#mp-notice')).toHaveText(/asks no server/);

  await a.getByRole('button', { name: 'Invite a friend' }).click();
  await expect(code(a)).toHaveValue(/^vj1\./);
  await b.getByRole('button', { name: 'I have an invite' }).click();
  // a code that is not one is refused in words, and typing it does not walk the player away
  const before = await state(b);
  await b.locator('#mp-in').pressSequentially('wasd');
  await b.locator('#mp-go').click();
  await expect(b.locator('#mp-status')).toHaveText('That is not an invite code.');
  expect(await state(b)).toMatchObject({ x: before.x, z: before.z });

  await b.locator('#mp-in').fill(await code(a).inputValue());
  await b.locator('#mp-go').click();
  await expect(code(b)).toHaveValue(/^vj1\./);
  await info.attach('reply-code', {
    body: await b.screenshot({ path: info.outputPath('reply-code.png') }),
    contentType: 'image/png',
  });
  await a.locator('#mp-in').fill(await code(b).inputValue());
  await a.locator('#mp-go').click();
  // the reply is taken. The test stops here: whether the two pages then reach each other depends on the network
  // of the computer it runs on (a headless browser on a VPN or in a container often can't reach itself)
  await expect(a.locator('#mp-status')).toHaveText('Connecting…');
  // a reply can't be used twice
  await a.locator('#mp-go').click();
  await expect(a.locator('#mp-status')).toHaveText('That reply is to another invite. Make a new invite and try again.');
  expect(errors.flat()).toEqual([]);
});
