import { expect } from '@playwright/test';
import { fixClock, hookReady, test, watchErrors } from './render-helpers.js';

const layer = page => page.locator('#iso800-grain');
async function expectCoverage(page) {
  const viewport = page.viewportSize();
  expect(await layer(page).boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  expect(await layer(page).getAttribute('aria-hidden')).toBe('true');
  expect(
    await layer(page).evaluate(element => {
      const style = getComputedStyle(element);
      return {
        pointerEvents: style.pointerEvents,
        blend: style.mixBlendMode,
        animation: style.animationName,
        parent: element.parentElement.tagName,
      };
    }),
  ).toEqual({ pointerEvents: 'none', blend: 'soft-light', animation: 'none', parent: 'BODY' });
  // Temporarily hit-test the final layer to prove it is above actual UI/canvas,
  // then restore pointer transparency before performing any interactions.
  expect(
    await page.evaluate(() => {
      const grain = document.querySelector('#iso800-grain');
      grain.style.pointerEvents = 'auto';
      try {
        return ['#gl', '#mini', '#card', '#go'].every(selector => {
          const box = document.querySelector(selector).getBoundingClientRect();
          const x = Math.max(1, Math.min(innerWidth - 1, box.x + box.width / 2));
          const y = Math.max(1, Math.min(innerHeight - 1, box.y + box.height / 2));
          return document.elementFromPoint(x, y) === grain;
        });
      } finally {
        grain.style.pointerEvents = 'none';
      }
    }),
  ).toBe(true);
}

const opacity = page => layer(page).evaluate(element => Number(element.style.opacity));

test('grain covers canvas and UI, boils through resize, preserves mouse/keyboard input, and the Graphics settings switch and scale it', async ({
  page,
}, info) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined;
  });
  await page.setViewportSize({ width: 800, height: 600 });
  // the grain left the lab (#2172): an old ?lab=grain link loads cleanly; at full strength, for a link's visit, the
  // amount is the one it had in the lab
  await page.goto('/play/?lab=grain&grain-amount=1');
  await expect(layer(page)).toBeVisible();
  // grain is no experiment now: the old flag switches none on. The hook comes at the end of the setup, which can take
  // longer than an expect's 30 s when this is the first test on a cold CI runner
  await hookReady(page);
  expect(await page.evaluate(() => window.__joyride.state().lab)).toEqual([]);
  expect(await opacity(page)).toBeCloseTo(0.4);
  await expectCoverage(page);
  const texture = await layer(page).evaluate(element => element.style.backgroundImage);
  const position = await layer(page).evaluate(element => getComputedStyle(element).backgroundPosition);
  await expect
    .poll(() => layer(page).evaluate(element => getComputedStyle(element).backgroundPosition))
    .not.toBe(position);
  expect(await layer(page).evaluate(element => element.getAnimations().length)).toBe(1);
  await page.setViewportSize({ width: 640, height: 480 });
  await expectCoverage(page);
  expect(await layer(page).evaluate(element => element.style.backgroundImage)).toBe(texture);
  await page.screenshot({ path: info.outputPath('iso800-menu.png') });
  await page.locator('#go').click();
  await expect(page.locator('#intro')).toBeHidden();
  const before = await page.evaluate(() => window.__joyride.state());
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => {
      const state = await page.evaluate(() => window.__joyride.state());
      return Math.hypot(state.x - before.x, state.z - before.z);
    })
    .toBeGreaterThan(0.5);
  await page.keyboard.up('KeyW');
  // standing still, the grain keeps boiling at a third of the rate rather than freezing
  await expect.poll(() => layer(page).evaluate(element => element.getAnimations()[0].playbackRate)).toBeCloseTo(1 / 3);
  const stopped = await layer(page).evaluate(element => element.getAnimations()[0].currentTime);
  await expect
    .poll(() => layer(page).evaluate(element => element.getAnimations()[0].currentTime))
    .toBeGreaterThan(stopped);
  await page.mouse.move(300, 250);
  await page.mouse.down();
  await page.mouse.move(380, 250, { steps: 3 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => window.__joyride.state().yaw)).not.toBe(before.yaw);
  await expectCoverage(page);
  expect(await layer(page).evaluate(element => element.style.backgroundImage)).toBe(texture);
  await page.screenshot({ path: info.outputPath('iso800-game.png') });
  // the pause menu's Graphics settings change it while you play: off takes the layer away and greys out the slider, which
  // keeps its amount for when it's switched on again
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Graphics' }).click();
  const grainSwitch = page.getByRole('switch', { name: /Film grain/ }),
    amount = page.locator('#setting-grain-amount');
  await grainSwitch.uncheck();
  await expect(layer(page)).toHaveCount(0);
  await expect(amount).toBeDisabled();
  await grainSwitch.check();
  await expect(layer(page)).toBeVisible();
  expect(await opacity(page)).toBeCloseTo(0.4);
  await amount.fill('0.5');
  await expect.poll(() => opacity(page)).toBeCloseTo(0.2);
  expect(errors).toEqual([]);
});

// Two boots in all, each a page load in software WebGL: that grain is on by default, at its barely-there strength, is
// checked by the first-load smoke test, and that ?lab=grain is ignored by unit tests (tests/unit/lab/flags.test.ts) as
// well as the first test above, so neither needs a boot of its own.
test('grain keeps CSS-pixel scale and touch controls on a high-DPR viewport, and holds still for reduced motion', async ({
  browser,
  baseURL,
}, info) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 768, height: 1024 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce', // from the first frame, as a phone set to reduce motion opens it
  });
  await fixClock(context);
  try {
    const page = await context.newPage(),
      errors = watchErrors(page);
    // outlines off: the ink pass's shaders take seconds to compile in software WebGL (#1213), and this test isn't about them
    // ?grain=on is how links switched the grain on in the lab: it now names the grain's switch, already on
    await page.goto('/play/?grain=on&outlines=off');
    await expect(layer(page)).toBeVisible();
    expect(await layer(page).evaluate(element => element.getAnimations().length)).toBe(0); // reduced motion: the texture holds still
    await expectCoverage(page);
    expect(await layer(page).evaluate(element => getComputedStyle(element).backgroundSize)).toMatch(/^256px 256px,/);
    await page.locator('#go').tap();
    await expect(page.locator('#intro')).toBeHidden();
    await expect(page.locator('#joy')).toBeVisible();
    await page.locator('#p-brake').tap();
    await expect.poll(() => page.evaluate(() => window.__joyride.state().y)).toBeGreaterThan(0);
    await page.screenshot({ path: info.outputPath('iso800-touch.png') });
    // it boils once motion is allowed, and holds still again when it isn't (after the taps: switching the media mid-test
    // lost the Brake tap's jump, though a page opened with reduced motion jumps as any other)
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => layer(page).evaluate(element => element.getAnimations().length)).toBe(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => layer(page).evaluate(element => element.getAnimations().length)).toBe(0);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
