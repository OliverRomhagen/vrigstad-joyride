// The two-tab multiplayer prototype (?lab=multiplayer, the design in #1457): two pages of one browser see each other.
import { expect } from '@playwright/test';
import { hookReady, test, watchErrors } from './render-helpers.js';

const state = async page => {
  await hookReady(page);
  await expect(page.locator('#fail'), 'the page showed its fail screen: it could not draw').toBeHidden();
  return page.evaluate(() => window.__joyride.state());
};

// Each test runs two pages in software WebGL, a few frames a second each in CI, where the game runs that much slower
// (a frame runs at most 4 steps of 1/60 s). So the two tests take turns rather than run side by side, the sky has no clouds, and
// the walk to the Volvo starts 2.5 m east of Torget, about 1 m from its reach, instead of 3.8 m.
test.describe.configure({ mode: 'serial' });
const NO_CLOUDS = 'clouds=off',
  NEAR_VOLVO = 'at=-6.4,30.1';
// Start asks for the pointer lock, which headless Chromium grants on Linux (CI) but not on macOS. Locked, the canvas
// takes every click, so these pages never get it, as in the game's own smoke tests
const twoPages = async context => {
  await context.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined;
  });
  return [await context.newPage(), await context.newPage()];
};
// both pages load at once: one loaded after the other waits for the first, whose title screen already draws every frame
// in software WebGL, and took 56 s instead of 11 s here, past the test's timeout in CI
const load = async (page, url) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto(url);
  await hookReady(page);
};

// The two-tab test walks, drives and screenshots after both pages have built the world, which alone takes most of a
// minute under load: in CI its first run ran out of the default 120 s at its last screenshot, and its retry passed in
// 1.9 min. 180 s leaves room. The WebRTC test takes 56 s on a laptop in software WebGL, about 170 s in CI, where it ran
// out of 120 s waiting for the panel's buttons to hold still for two frames, so it gets the same. The file is serial, so
// a failure reruns both tests: at worst 180 + 180 s twice, 12 min, which with a minute of setup fits the job's 15. So
// this file has a CI runner of its own (.github/workflows/e2e.yml): in a shard with the other tests it took 3 to 5.4 of
// those minutes when it passed, and got the shard cancelled when it retried (#1082).
const TWO_PAGES_TIMEOUT_MS = 180_000;

test('two tabs in one room show each other, on foot and in a car', async ({ context }, info) => {
  test.setTimeout(TWO_PAGES_TIMEOUT_MS);
  const room = 'test-' + info.workerIndex + '-' + Date.now();
  const pages = await twoPages(context);
  const errors = pages.map(watchErrors);
  await Promise.all(pages.map(page => load(page, `/play/?lab=multiplayer&${NO_CLOUDS}&${NEAR_VOLVO}&room=${room}`)));
  const [a, b] = pages;
  // b starts first: a is in the room but still on its title screen, so b draws nobody at Torget for it (#1399)
  await b.locator('#go').click();
  await expect.poll(async () => (await state(b)).remotePlayers).toBe(1);
  expect((await state(b)).multiplayer).toBe('ready'); // the menu's Friends tab shows the room
  // held a while: a player's person is made at the frame after their first snapshot, so 0 at once proves nothing
  for (let i = 0; i < 5; i++) {
    await b.waitForTimeout(250);
    expect((await state(b)).remoteOnFoot).toBe(0);
  }
  await a.locator('#go').click();
  await expect.poll(async () => (await state(b)).remoteOnFoot).toBe(1);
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
  // polled, as gap below: on a slow runner a can be silent for longer than SILENT_MS here, and b lets it go meanwhile
  await expect.poll(async () => (await state(b)).remotePlayers).toBe(1);
  // the car a drives is the same car in b: b moves its own one, and has no car more than before
  await expect.poll(async () => (await state(b)).remoteCars.length).toBe(1);
  // once a's car has rolled to a stop, b catches up with it: polled, as a coasting car stops later on a slow runner
  const gap = async () => {
    const [at, seen] = [await state(a), await state(b)],
      [car] = seen.remoteCars;
    // on a slow runner a's first frame in the car can take longer than SILENT_MS (src/game/net/session.ts): b lets the
    // car go, and has it again at a's next snapshot
    return car ? Math.hypot(car.x - at.x, car.z - at.z) : Infinity;
  };
  await expect.poll(gap, { timeout: 15_000 }).toBeLessThan(1);
  expect((await state(b)).carCount).toBe(carCount);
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

// the webrtc connector (&net=webrtc): two pages swap an invite code and a reply code through the menu's Friends tab,
// which &menu=friends opens once Start is pressed. &stun=off: the test asks no server outside this computer
test('two pages swap WebRTC invite and reply codes through the Friends tab', async ({ context }, info) => {
  test.setTimeout(TWO_PAGES_TIMEOUT_MS);
  const pages = await twoPages(context);
  const errors = pages.map(watchErrors);
  await Promise.all(
    pages.map(page => load(page, `/play/?lab=multiplayer&net=webrtc&stun=off&menu=friends&${NO_CLOUDS}`)),
  );
  for (const page of pages) {
    await page.locator('#go').click();
    await expect.poll(async () => (await state(page)).menuTab).toBe('friends');
    await expect.poll(async () => (await state(page)).multiplayer).toBe('ready');
    await expect(page.locator('#friends-phase')).toHaveText('Playing alone');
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
  const staleReply = await code(b).inputValue();
  // a reply belongs to its invite: pasted into a new invite, it is refused. Checked before the two connect, since a room
  // is two players for now and a connected player can't make another invite
  await a.getByRole('button', { name: 'Start over' }).click();
  await a.getByRole('button', { name: 'Invite a friend' }).click();
  await expect(code(a)).toHaveValue(/^vj1\./);
  await a.locator('#mp-in').fill(staleReply);
  await a.locator('#mp-go').click();
  await expect(a.locator('#mp-status')).toHaveText('That reply is to another invite. Make a new invite and try again.');

  // the friend starts over with the new invite, which lets go of the place their first reply held
  await b.getByRole('button', { name: 'Start over' }).click();
  await b.getByRole('button', { name: 'I have an invite' }).click();
  await b.locator('#mp-in').fill(await code(a).inputValue());
  await b.locator('#mp-go').click();
  await expect(code(b)).toHaveValue(/^vj1\./);
  await info.attach('reply-code', {
    body: await b.screenshot({ path: info.outputPath('reply-code.png') }),
    contentType: 'image/png',
  });
  await a.locator('#mp-in').fill(await code(b).inputValue());
  await a.locator('#mp-go').click();
  // the reply is taken. Whether the two pages then reach each other depends on the network of the computer it runs on
  // (a headless browser on a VPN or in a container often can't reach itself), but the swap ends either way: connected,
  // or given up on after 20 s, with what to try
  const status = a.locator('#mp-status');
  await expect(status).toHaveText(/^(Connected\.|Couldn't connect\. A VPN)/, { timeout: 40_000 });
  // connected, the room is full: another invite is refused in words
  if ((await status.textContent()) === 'Connected.') {
    await expect(a.locator('#friends-phase')).toHaveText('Playing with 1 friend');
    await a.getByRole('button', { name: 'Invite a friend' }).click();
    await expect(status).toHaveText('The room is full: it is two players for now.');
  }
  expect(errors.flat()).toEqual([]);
});

// A broken relay link (a room id the page refuses, so no relay is reached) says so on the line above Start, and the pause
// menu's About keeps the map's credits: About once cloned the card's first small-print line, which this notice then was
test('a broken relay link says so above Start, and About keeps the credits', async ({ page }) => {
  const errors = watchErrors(page);
  await load(page, `/play/?lab=multiplayer&net=relay&room=abcdefg&${NO_CLOUDS}`);
  const notice = page.locator('#mp-join-notice');
  await expect(notice).toHaveText(/invite link is broken/);
  await expect(notice).toHaveCount(1);
  await expect(page.locator('#card #mp-join-notice')).toBeVisible();
  await expect(page.locator('#pause-about + .fine a[href*="openstreetmap.org"]')).toBeAttached();
  expect(errors).toEqual([]);
});

// A link from before the site's last deploy names the old build: it says so above Start too, before the player agrees to
// the relay, and the address moves to this build, so a reload joins the room in this version
test('a relay link from another build says so above Start, and moves the address to this build', async ({ page }) => {
  const errors = watchErrors(page);
  await load(page, `/play/?lab=multiplayer&net=relay&room=abcdefghijkm&build=an-old-build&${NO_CLOUDS}`);
  await expect(page.locator('#mp-join-notice')).toHaveText(/another version/);
  expect(new URL(page.url()).searchParams.get('build')).not.toBe('an-old-build');
  expect(new URL(page.url()).searchParams.get('room')).toBe('abcdefghijkm');
  expect(errors).toEqual([]);
});
