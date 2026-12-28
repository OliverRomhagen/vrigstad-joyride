// Play online in the menu's Friends tab (?lab=multiplayer, #2577): from this browser's tabs room, the page loads again
// with the relay picked, where the player stood, and says what joining tells the relay above Start. One page, so not in
// multiplayer.spec.js, whose serial tests have a runner of their own. Start isn't pressed again, so the test asks no
// server outside this computer.
import { expect } from '@playwright/test';
import { hookReady, test, watchErrors } from './render-helpers.js';

test('the Friends tab starts an online room from the tabs one', async ({ page }) => {
  // Start asks for the pointer lock, which takes every click once granted, as in multiplayer.spec.js
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined;
  });
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto(`/play/?lab=multiplayer&menu=friends&room=solo-${Date.now()}&clouds=off&at=-5.2,40.5,-1.57`);
  await hookReady(page);
  await page.locator('#go').click();
  const state = () => page.evaluate(() => window.__joyride.state());
  await expect.poll(async () => (await state()).menuTab).toBe('friends');
  await expect.poll(async () => (await state()).multiplayer).toBe('ready');

  await page.locator('#mp-online').click();
  await page.waitForURL(/[?&]net=relay(&|$)/);
  const url = new URL(page.url());
  expect(url.searchParams.has('room')).toBe(false); // the relay makes a new room
  expect(url.searchParams.get('at')).toMatch(/^-5\.\d,40\.\d,/); // where the player stood
  await hookReady(page);
  await expect(page.locator('#mp-join-notice')).toHaveText(/^Start joins the multiplayer room\./);
  expect(errors).toEqual([]);
});

// Leave the online room, from a relay link whose room id the page refuses, so no relay is reached: the page loads again
// in this browser's tabs room, where the player stood. That is also the way out of a broken link
test('the Friends tab leaves an online room for the tabs one', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined;
  });
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('/play/?lab=multiplayer&net=relay&room=x&menu=friends&clouds=off&at=-5.2,40.5,-1.57');
  await hookReady(page);
  await expect(page.locator('#mp-join-notice')).toHaveText(/invite link is broken/);
  await page.locator('#go').click();
  const state = () => page.evaluate(() => window.__joyride.state());
  await expect.poll(async () => (await state()).menuTab).toBe('friends');
  await expect.poll(async () => (await state()).multiplayer).toBe('stopped');

  await page.locator('#mp-leave').click();
  await page.waitForURL(url => !new URL(url).searchParams.has('net'));
  const url = new URL(page.url());
  expect(url.searchParams.has('room')).toBe(false);
  expect(url.searchParams.get('at')).toMatch(/^-5\.\d,40\.\d,/);
  await hookReady(page);
  expect(errors).toEqual([]);
});
