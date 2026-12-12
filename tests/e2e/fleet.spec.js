import { expect, test } from '@playwright/test';
import { watchErrors } from './render-helpers.js';

// The test hook and the car's model only exist once the WebGPU renderer has started, which takes 20 to 40 s in CI's
// software WebGL: the same wait the tests that poll for the renderer use
const VEHICLE_WAIT_MS = 60_000;

// Not the default Volvo, so this fails if ?vehicle= is ignored. The Impala's 3.02 m wheelbase differs from its
// type's, so it also fails if the model's wheelbase doesn't reach the driving model.
test('?vehicle= loads and selects a model other than the default', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('/play/?vehicle=impala1970');
  await expect
    .poll(() => page.evaluate(() => window.__joyride?.state().vehicle?.status), { timeout: VEHICLE_WAIT_MS })
    .toBe('loaded');
  const q = await page.evaluate(() => window.__joyride.state());
  expect(q.vehicle).toMatchObject({ id: 'impala1970', detailed: true });
  expect(q.wheelbase).toBeCloseTo(3.02, 2);
  expect(errors).toEqual([]);
});
test('a failed GLB remains an explicitly failed procedural fallback', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.route('**/media/vehicles/micra-k11.glb', route => route.abort());
  // outlines off: the ink pass's shaders take seconds to compile in software WebGL (#1213), and this test isn't about them
  await page.goto('/play/?vehicle=micra-k11&outlines=off');
  await expect
    .poll(() => page.evaluate(() => window.__joyride?.state().vehicle?.status), { timeout: VEHICLE_WAIT_MS })
    .toBe('failed');
  expect(await page.evaluate(() => window.__joyride.state().vehicle)).toMatchObject({
    fallback: true,
    detailed: false,
    wheels: [],
  });
});
