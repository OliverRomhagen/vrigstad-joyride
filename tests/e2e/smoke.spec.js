// Smoke tests for the built pages. They assert on the DOM and on the window.__joyride test hook, never on pixels:
// headless WebGL output varies between machines. One screenshot of each page is kept for humans to look at, and Playwright
// takes one of any test that fails (playwright.config.js).
import { expect } from '@playwright/test';
import { hookReady, test, watchErrors } from './render-helpers.js';

// True when the page itself gave #gl a WebGL context. A canvas keeps one context type for life, so asking for '2d'
// returns null only if a WebGL context already exists. (Asking for 'webgl' here would create one and always pass.)
// The game's renderer isn't there yet when goto returns (#542): asking for '2d' before it would take the canvas from it.
// The map has no hook, and its code is imported once the page mounts (#1268), so it waits for a label placed by a drawn frame.
async function expectWebGL(page) {
  if (new URL(page.url()).pathname.endsWith('map.html'))
    // or its fail screen, which comes before any label, so the assertion below says why
    await expect(page.locator('#labels .lbl[style*="translate"], #fail:not([hidden])').first()).toBeAttached();
  else await hookReady(page);
  await expect(page.locator('#fail')).toBeHidden();
  expect(await page.evaluate(() => document.getElementById('gl').getContext('2d'))).toBeNull();
}

// Starts on the ring at the kiosk's lucka (kioskPoint in src/game/places.ts, in Torggrillen; reached from 2.2 m), so the
// kiosk tests don't walk there, a walk that depends on how many frames a slow runner draws (#481).
const KIOSK_LUCKA_URL = '/play/?at=-15.6,53.5';

const state = async page => {
  await hookReady(page);
  await expect(page.locator('#fail'), 'the page showed its fail screen: it could not draw').toBeHidden();
  return page.evaluate(() => window.__joyride.state());
};
// Presses Start and waits for the game: its code arrives after the page (#1268), so a key pressed before then reaches
// nothing. A press while it loads is kept, and the game starts at the end of its setup, with the test hook (src/game/main.ts).
// Waits for Start to finish loading first: a tap while it loads is kept and replayed at the end of the setup, when the click's
// user activation may have run out in CI's software WebGL, and the pointer then never locks. The early tap has its own test.
const pressStart = async page => {
  await expect(page.locator('#go')).not.toHaveAttribute('data-loading', { timeout: 90_000 });
  await page.locator('#go').click();
  await hookReady(page);
};
// Resolves after n rendered frames, so a test can let the game loop run a known number of times.
const frames = (page, n) =>
  page.evaluate(
    n =>
      new Promise(r => {
        const f = () => (--n ? requestAnimationFrame(f) : r());
        requestAnimationFrame(f);
      }),
    n,
  );
// Key events dispatched in one evaluate land between two frames, so the loop never sees the state in between.
const keysNow = (page, events) =>
  page.evaluate(events => {
    for (const [type, code] of events) document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  }, events);

// Starts the game standing on the motocross bike parked by Torget (#299) and gets on it with E. The bike parks on the
// first spot by Torget clear of every car, so this asks where, then starts there.
async function getOnBike(page) {
  await page.setViewportSize({ width: 320, height: 180 }); // small and plain (few trees, no clouds): two loads and a ride fit in the time then
  await page.goto('/play/?clouds=off&sunrays=off&veg=low');
  await expectWebGL(page);
  const { bike } = await state(page);
  expect(bike).not.toBeNull();
  await page.goto(`/play/?at=${bike.x},${bike.z},0,0&clouds=off&sunrays=off&veg=low`);
  await expectWebGL(page);
  await pressStart(page);
  await expect.poll(async () => (await state(page)).near, { timeout: 60000 }).not.toBeNull();
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await state(page)).car).toBe('crosser');
}

// From Start, walks to the parked car next to Torget (the Volvo 240, or the model `?vehicle=` picks) and gets in.
async function getInParkedCar(page, name = 'Volvo 240') {
  // With the camera as Start leaves it, the parked Volvo is about 7 m to the player's right.
  // Release D as soon as any car is in reach, so a slow runner can't walk past it between polls.
  await page.keyboard.down('KeyD');
  await expect.poll(async () => (await state(page)).near, { intervals: [50] }).not.toBeNull();
  await page.keyboard.up('KeyD');
  // The parked Volvo, not AI traffic passing through Torget (that would be a carjack and a star). Check the nearest car
  // and press E in one browser task: E acts in its keydown handler, so no frame can bring a passing car closer in between.
  await expect
    .poll(() =>
      page.evaluate(want => {
        if (window.__joyride.state().near !== 'parked') return null;
        const prompt = document.getElementById('prompt').textContent;
        if (prompt === want)
          for (const type of ['keydown', 'keyup'])
            document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', bubbles: true }));
        return prompt;
      }, 'ESteal the ' + name),
    )
    .toBe('ESteal the ' + name);
  await expect.poll(async () => (await state(page)).inCar).toBe(true);
}

test.describe('game (index.html)', () => {
  // Start and clicks on the game ask for the pointer lock. Headless Chromium grants it on Linux (CI) but not on macOS, and once
  // locked, Playwright's mouse moves arrive as erratic movementX and turn the camera, so walk-relative steps miss their target.
  // Take the lock away, so every run uses the drag fallback that touch and lock-refusing browsers get.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.requestPointerLock = undefined;
    });
  });

  test('builds the streetscape and reports it on the hook, also in the debug view', async ({ page }) => {
    const errors = watchErrors(page);
    // outlines off: the ink pass's shaders take seconds to compile in software WebGL (#1213), and this test isn't about them
    await page.goto('/play/?debug=streetscape&outlines=off');
    await expectWebGL(page);
    const { streetscape: s } = await state(page);
    // every count is there; what is mapped depends on the OSM snapshot, but the centre always gets inferred pavement
    for (const k of ['mapped', 'derived', 'inferred']) expect(s.sidewalkM[k]).toBeGreaterThanOrEqual(0);
    expect(s.sidewalkM.inferred).toBeGreaterThan(0);
    for (const k of ['parkingAreas', 'crossings', 'meshes', 'triangles']) expect(s[k]).toBeGreaterThanOrEqual(0);
    expect(s.streetTrees).toEqual({ mapped: expect.any(Number), inferred: expect.any(Number) });
    expect(s.meshes).toBeGreaterThan(0);
    expect(s.debug).toBe(true);
    await pressStart(page);
    await frames(page, 5);
    expect(errors).toEqual([]);
  });

  // In Vrigstadsån's channel west of the bridge: the player starts in the water, below the bank either side (#263).
  test('builds the lakes, the rivers in their channels and the shore, and starts you wet in the river', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?at=-60,-518,1.6,0.3');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    const { water: w } = await state(page);
    expect(w.lakes).toBe(4);
    expect(w.courses).toBeGreaterThan(0);
    expect(w.meshes).toBeGreaterThan(0);
    expect(w.triangles).toBeGreaterThan(0);
    expect(w.refinedCells).toBeGreaterThan(0);
    expect(w.reeds).toBeGreaterThan(0);
    expect(w.stones).toBeGreaterThan(0);
    expect(w.shore.stony + w.shore.reedy + w.shore.sandy + w.shore.grassy).toBeGreaterThan(0);
    // the ground under the player is under the river's level, and the game calls it water
    expect(w.level).not.toBeNull();
    expect(w.ground).toBeLessThan(w.level);
    expect(w.wet).toBe(true);
    await pressStart(page);
    await frames(page, 5);
    expect((await state(page)).swimming).toBe(false); // a river's bed is never deep enough to swim (#92): you wade
    expect(errors).toEqual([]);
  });

  // On Slättsjön's wooded shore, outside the village, where moose stream in around you (#33); none spawn near houses (unit tests)
  test('moose wander in by the lake, outside the village', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?at=-411,-761,0,0.3');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).moose.length, { timeout: 60_000 }).toBeGreaterThan(0);
    const { x, z, moose } = await state(page);
    for (const m of moose) expect(Math.hypot(m.x - x, m.z - z)).toBeLessThan(140); // MOOSE_FAR: around the player
    expect(errors).toEqual([]);
  });

  test('a jump against the parked Volvo pulls you up onto it, and you stand on it (#451)', async ({ page }) => {
    const errors = watchErrors(page);
    // the Volvo parked by Torget stands at (-5.6, 35.3), nose at 1.77 rad: start at its right side, where the push out of
    // cars leaves you against it, so a jump alone climbs it, with no run-up to time at software WebGL's frame rate
    await page.goto('/play/?at=-5.8,36.28,0.2,0.3');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    await pressStart(page);
    expect(await state(page)).toMatchObject({ inCar: false, floor: 0 });
    await expect
      .poll(
        async () => {
          await page.keyboard.press('Space');
          return (await state(page)).floor;
        },
        { timeout: 30_000, intervals: [1000] },
      )
      .toBeGreaterThan(0.9);
    // landed: poll rather than count frames, as ten frames are 0.7 s of game time in software WebGL but 0.17 s on a GPU
    await expect
      .poll(async () => {
        const s = await state(page);
        return Math.abs(s.y - s.floor);
      })
      .toBeLessThan(0.000005);
    expect((await state(page)).floor).toBeGreaterThan(0.9); // on its roof
    // and you stand on it: still there 40 fixed steps (0.67 s of game time) later, counted by Rapier, which steps with the game
    await expect.poll(async () => (await state(page)).rapier?.steps ?? 0, { timeout: 60_000 }).toBeGreaterThan(0);
    const landedAt = (await state(page)).rapier.steps;
    await expect.poll(async () => (await state(page)).rapier.steps).toBeGreaterThanOrEqual(landedAt + 40);
    const up = await state(page);
    expect(up.floor).toBeGreaterThan(0.9);
    expect(up.y).toBeCloseTo(up.floor, 5);
    expect(errors).toEqual([]);
  });

  test('puts a rocket and sneakers on the box person with ?wear=, and a run bursts', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    // the older ?lab=powers, rewritten as ?lab=characters with the build it wore
    await page.goto('/play/?lab=powers');
    await expect.poll(() => new URL(page.url()).search).toBe('?lab=characters&wear=raketen:3,dojorna:1');
    await expectWebGL(page);
    await pressStart(page);
    // both labs load (a failed import only warns): Conny's rocket and lillebror's sneakers, on one body
    await expect.poll(async () => (await state(page)).lillebror, { timeout: 60000 }).not.toBeNull();
    await expect.poll(async () => (await state(page)).conny, { timeout: 60000 }).not.toBeNull();
    expect((await state(page)).worn).toEqual({ raketen: 3, dojorna: 1, armbandet: 0 });
    // running, Jump bursts instead of hopping: the sneakers take the press before the rocket sees it
    const from = await state(page);
    await keysNow(page, [
      ['keydown', 'ShiftLeft'],
      ['keydown', 'KeyW'],
    ]);
    // a step has run with the keys held, so the next one sees a run to burst from
    await expect
      .poll(async () => {
        const s = await state(page);
        return Math.hypot(s.x - from.x, s.z - from.z);
      })
      .toBeGreaterThan(0.1);
    await keysNow(page, [['keydown', 'Space']]);
    await expect.poll(async () => (await state(page)).lillebror.bursts).toBe(1);
    await keysNow(page, [
      ['keyup', 'Space'],
      ['keyup', 'KeyW'],
      ['keyup', 'ShiftLeft'],
    ]);
    expect((await state(page)).conny.boosts).toBe(0);
    expect(errors).toEqual([]);
  });

  test('starts you on the church tower with ?at= (#1526, #225)', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?at=-353,-19,0.6,0.5');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    const s = await state(page);
    // up on the spire of the hand-built church, not on the ground or the plain roof the map's building would have
    expect(s.floor).toBeGreaterThan(30);
    expect(s.y).toBeCloseTo(s.floor, 5);
    expect(errors).toEqual([]);
  });

  test('builds the six mapped bridges and starts you on the Jönköpingsvägen deck', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?at=-33.9,-8.4,1.6,0.3');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    const { bridges: b, water: w } = await state(page);
    expect(b.count).toBe(6);
    // over Vrigstadsån's channel, but on the deck: dry (#263)
    expect(w.level).not.toBeNull();
    expect(w.wet).toBe(false);
    expect(b.byArchetype).toEqual({ 'road-slab': 1, 'path-steel': 4, 'path-timber': 1 });
    expect(b.onDeck).toBe(true);
    // the player stands on groundAt, so on the deck's surface rather than the terrain under it
    expect(b.groundY).toBeCloseTo(b.deckY, 5);
    expect(b.meshes).toBe(12);
    expect(b.triangles).toBeLessThan(15000);
    await pressStart(page);
    await frames(page, 5);
    expect(errors).toEqual([]);
  });

  test("reaches east to Hagabanan: ?at= puts you at the motocross track's start gate, on the ground (#117)", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?at=1288,420,1.6,0.3');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    const s = await state(page);
    // past the old square's edge at x 1100: not clamped back to it
    expect(s.x).toBeCloseTo(1288, 1);
    expect(s.z).toBeCloseTo(420, 1);
    // the gate is on the motocross track's start straight (#117)
    expect(s.hagabanan.onTrack).toBe(true);
    // the club area lies 27-39 m above Torget's ground
    expect(Number.isFinite(s.water.ground)).toBe(true);
    expect(s.water.ground).toBeGreaterThan(20);
    expect(s.water.level).toBeNull();
    await pressStart(page);
    await frames(page, 5);
    expect(errors).toEqual([]);
  });

  test('?mode=slattsjon starts you on the sand at Slättsjöbadet, dry, with the place on the street sign (#2602)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?mode=slattsjon&clouds=off&sunrays=off&veg=low');
    await expectWebGL(page);
    await pressStart(page);
    // the mode's `go slattsjobadet` runs once the game has started: BEACH_SPOT in src/world/slattsjon.ts
    await expect
      .poll(async () => {
        const { x, z } = await state(page);
        return Math.hypot(x + 579.4, z + 926.5);
      })
      .toBeLessThan(0.5);
    expect((await state(page)).water.wet).toBe(false);
    await expect(page.locator('#street')).toHaveText('Slättsjöbadet');
    // the bathers come down to the water at midday, one a crowd check, out of the crowd's cap (#2602): 10 of 12 at
    // 12:00, SLATTSJON_CROWD in crowd-hours.ts
    await expect.poll(async () => (await state(page)).bathers, { timeout: 30_000 }).toBeGreaterThanOrEqual(8);
    expect((await state(page)).pedestrians).toBeLessThanOrEqual(42); // NPC_MAX
    expect(errors).toEqual([]);
  });

  test("?mode=prickskytt stands you on the church tower's scaffold in first person, the exercise calm (#2911)", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?mode=prickskytt&clouds=off&sunrays=off&veg=low');
    await expectWebGL(page);
    await pressStart(page);
    // the mode's `prickskytt again` stands you on the planks (src/game/sniper.ts) and looks from your own eyes
    await expect.poll(async () => (await state(page)).sniper?.state, { timeout: 60000 }).toBe('calm');
    await expect.poll(async () => (await state(page)).firstPerson).toBe(true);
    expect(errors).toEqual([]);
  });

  test('?mode=pastorn puts you by Pastorn at the church, and E talks with her: 1–3 answer, Esc says goodbye (#719)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?mode=pastorn&clouds=off&sunrays=off&veg=low');
    await expectWebGL(page);
    await pressStart(page);
    // the mode's `go pastorn` stands you in her reach (PASTORN_REACH_M in src/game/pastorn.ts), wherever she strolls
    await expect
      .poll(async () => {
        const { x, z, pastorn } = await state(page);
        return Math.hypot(x - pastorn.x, z - pastorn.z);
      })
      .toBeLessThan(2.5);
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).pastorn.node).toBe('greet.first');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.keyboard.press('Digit3'); // "Hej! Trevligt att träffas."
    await expect.poll(async () => (await state(page)).pastorn.node).toBe('coffee');
    // and that you've met is saved for the next visit (src/game/dialogue/memories.ts, #3029)
    expect(await page.evaluate(() => localStorage.getItem('vrigstad-joyride.talks'))).toContain('"met":true');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).pastorn.node).toBeNull();
    await expect(page.locator('#kmenu')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("?mode=hopptornet climbs the diving tower's ladder, dives off its top for a score, and walks off it into the lake (#2603)", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?mode=hopptornet&clouds=off&sunrays=off&veg=low');
    await expectWebGL(page);
    await pressStart(page);
    // the mode's `go hopptornet` stands you dry on the jetty's head at the ladder's foot, facing it (src/world/diving-tower.ts)
    await expect
      .poll(async () => {
        const { x, z } = await state(page);
        return Math.hypot(x + 517.37, z + 948.39);
      })
      .toBeLessThan(0.5);
    expect((await state(page)).climb).toBeNull();
    expect((await state(page)).water.wet).toBe(false);
    // forward climbs it and puts you on the top, out of reach; past the head's planks, within a metre of its open end,
    // Space with W still held dives (src/game/sim/dive.ts): scored in the water, heard, and back at the ladder's foot
    const onTop = () =>
      expect
        .poll(
          async () => {
            const s = await state(page);
            return s.climb === null && s.y === s.floor && s.floor > 4; // the bed 1.2 m under the level, so 4.2 m up from it
          },
          { timeout: 60000, intervals: [16] },
        )
        .toBe(true);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).climb, { timeout: 60000 }).toMatchObject({ ladder: 0 });
    await onTop();
    const heard = (await state(page)).sound.started;
    await page.keyboard.press('Space');
    await expect.poll(async () => (await state(page)).dive.last, { timeout: 30000 }).not.toBeNull();
    await page.keyboard.up('KeyW'); // let go, so the stick doesn't swim you off
    expect((await state(page)).dive.last.kind).toMatch(/^(clean|magplask)$/);
    await expect.poll(async () => (await state(page)).sound.started).toBeGreaterThan(heard); // its splash
    await expect.poll(async () => (await state(page)).climb, { timeout: 30000 }).toMatchObject({ ladder: 0, t: 0 });
    // forward climbs it again, and on along the top and off its open end into the water: a plain fall, no dive
    const dove = (await state(page)).dive.last;
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).climb, { timeout: 60000 }).toMatchObject({ ladder: 0 });
    await expect
      .poll(
        async () => {
          const s = await state(page);
          return s.climb === null && s.floor >= 2.5;
        },
        { timeout: 60000, intervals: [50] },
      )
      .toBe(true);
    await onTop();
    await expect
      .poll(
        async () => {
          const s = await state(page);
          return s.water.wet && s.y === 0;
        },
        { timeout: 60000 },
      )
      .toBe(true);
    await page.keyboard.up('KeyW');
    expect((await state(page)).dive.last).toEqual(dove);
    expect(errors).toEqual([]);
  });

  test('gets on the motocross bike parked by Torget with E, rides it in your own body, Space hops it, and E gets off (#299)', async ({
    page,
  }) => {
    test.setTimeout(180_000); // two loads and a ride, and software WebGL advances slowly in CI
    const errors = watchErrors(page);
    await getOnBike(page);
    // it wears the Husqvarna's model, not the procedural bike
    await expect
      .poll(async () => (await state(page)).activeVehicle, { timeout: 60000 })
      .toMatchObject({ id: 'husqvarna-250cr', detailed: true });
    // your body hops on and sits on it (render/bike-rider.ts)
    await expect.poll(async () => (await state(page)).rider.mode).toBe('ride');
    await page.keyboard.press('Space');
    await expect.poll(async () => (await state(page)).rider.air, { timeout: 5000, intervals: [16] }).toBe(true);
    await expect.poll(async () => (await state(page)).rider.air).toBe(false);
    // Shift and the throttle lift the front wheel; S brings it to a stop to get off
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).rider.wheelie, { timeout: 10000 }).toBeGreaterThan(0.3);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.down('KeyS');
    await expect.poll(async () => Math.abs((await state(page)).speed), { intervals: [16] }).toBeLessThan(2);
    await page.keyboard.up('KeyS');
    // E at a standstill lets you off again
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).inCar).toBe(false);
    await expect.poll(async () => (await state(page)).rider.mode).not.toBe('ride');
    expect(errors).toEqual([]);
  });

  test('throws you off the motocross as a ragdoll when you ride it into a wall (#1447)', async ({ page }) => {
    // the ride and the throw only: at software WebGL's game time in CI, about 1/15 of real time, the getting up would
    // take minutes more, so tests/unit/game/thrown-rider.test.ts checks that you get up beside the bike
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // at Torget, facing east at Håll & Stick's front 31 m off, with a motocross parked beside you and you on it
    await page.goto('/play/?dev&at=0,0,1.833,0.3&clouds=off&sunrays=off&veg=low&cmd=car husqvarna-250cr;enter');
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).car, { timeout: 60000 }).toBe('crosser');
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).thrownOff, { timeout: 90000, intervals: [50] }).toBe(true);
    await page.keyboard.up('KeyW');
    const s = await state(page);
    expect(s.inCar).toBe(false); // off the bike the moment you're thrown
    expect(s.rider.mode).toBe('off'); // no hop down from the seat: the ragdoll has your body
    expect(errors).toEqual([]);
  });

  test('has the hedges, fences and walls in place when Start is clicked before the first frame (#1362)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // no frame until the test lets them: the boundaries are otherwise built right after the first one
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window),
        held = [];
      let holding = true;
      window.requestAnimationFrame = cb => (holding ? held.push(cb) : raf(cb));
      window.__letFrames = () => {
        holding = false;
        for (const cb of held) raf(cb);
      };
    });
    await page.goto('/play/?dev'); // ?dev measures the steps read below
    // a press while loading is kept and starts the game once it's ready, so wait for that: this test clicks while ready
    await page.waitForFunction(() => window.__joyride?.state().loading.ready, undefined, { polling: 100 }); // frames are held
    const ready = await page.evaluate(() => {
      const plotsReady = () => window.__joyride.state().plots.ready,
        before = plotsReady();
      document.getElementById('go').click();
      return { before, after: plotsReady() };
    });
    expect(ready).toEqual({ before: false, after: true });
    await page.evaluate(() => window.__letFrames());
    await expect.poll(async () => (await state(page)).perf.stepsPerFrame).toBeGreaterThan(0); // and the game runs on from there
    expect(errors).toEqual([]);
  });

  test('places street lamps, benches and bins, and hedges, fences and walls round the plots, also in the debug view', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?debug=furniture&at=-30,48,2.3,0.35');
    await expectWebGL(page);
    const { furniture: f } = await state(page);
    // what is mapped depends on the OSM snapshot; the rules always light the centre and furnish Torget
    expect(f.byKind['street-lamp']).toBeGreaterThan(0);
    expect(f.byKind.bench).toBeGreaterThanOrEqual(4);
    expect(f.byKind['waste-bin']).toBeGreaterThanOrEqual(2);
    // and the villa streets: a mailbox and wheelie bins at the houses, cabinets in the verges (#305)
    for (const k of ['wheelie-bin', 'mailbox', 'street-cabinet']) expect(f.byKind[k]).toBeGreaterThan(0);
    expect(f.byKind['football-goal']).toBeGreaterThanOrEqual(4); // Tallåsen's A- and B-plan (#2530)
    expect(f.bySource.osm + f.bySource.override + f.bySource.procedural).toBe(f.total);
    expect(f.meshes).toBeGreaterThan(0);
    expect(f.meshes).toBeLessThanOrEqual(34 * 49); // per 400 m cell at most one per model (32, FurnitureModelId; raise this with the next model) and per lamp glass (2), and the 2600 × 2350 m world spans 7 × 7 cells from the origin (x and z each from cell −3 to 3)
    expect(f.debug).toBe(true);
    // every house that fronts a street has a plot (#401), most a driveway, and some edges are closed; the boundaries
    // and the paving are built after the first frame
    await expect.poll(async () => (await state(page)).plots.ready).toBe(true);
    const { plots: p } = await state(page);
    expect(p.plots).toBeGreaterThan(400);
    expect(p.driveways.mapped + p.driveways.generated).toBeGreaterThan(0.95 * p.plots);
    for (const k of ['hedge', 'picket', 'board', 'wall', 'mesh']) expect(p.boundaryM[k]).toBeGreaterThan(0); // mesh: round industrial land
    for (const k of ['fieldWall', 'roundpole']) expect(p.boundaryM[k]).toBeGreaterThan(0); // along the fields (#305)
    expect(p.meshes).toBeGreaterThan(0);
    // most of those houses have a garden (#145): shrubs and flower beds, built after the first frame too
    await expect.poll(async () => (await state(page)).gardens.shrubs).toBeGreaterThan(300);
    const { gardens: gr } = await state(page);
    for (const style of ['traditional', 'suburban', 'rural', 'minimal']) expect(gr.gardens[style]).toBeGreaterThan(0);
    expect(gr.beds).toBeGreaterThan(100);
    expect(gr.triangles).toBeLessThan(150_000);
    // boxes, fence panels, the chain-link, the roundpole fences' rails, and the fields' walls near and far per 250 m chunk, counted from the origin: x -1100 to 1500 and z -1100 to
    // 1250 touch 12 × 10
    expect(p.meshes).toBeLessThanOrEqual(6 * 12 * 10);
    expect(p.drivewayMeshes).toBeGreaterThan(0); // asphalt and gravel on the driveways
    expect(p.debug).toBe(false);
    await pressStart(page);
    await frames(page, 5);
    expect(errors).toEqual([]);
  });

  // Torget at low quality in the debug view: the rules put trees round Torget and on the banks whatever the quality (#250)
  test('grows town trees and riverside greenery, also at low quality in the debug view', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?veg=low&debug=vegetation&at=-8.9,30.1,0,0.15');
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await expectWebGL(page);
    const { vegetation: v } = await state(page);
    expect(v.inferred.townGreen).toBeGreaterThan(0);
    expect(v.inferred.riverside).toBeGreaterThan(0);
    expect(v.shrubs).toBeGreaterThan(0);
    expect(v.quality).toBe('low');
    expect(v.drawn).toBeLessThan(v.inferred.townGreen + v.inferred.riverside + v.inferred.openGrass + v.shrubs);
    expect(v.chunks).toBeGreaterThan(0);
    await pressStart(page);
    await frames(page, 5);
    // the chunk round Torget is near the camera, so it shows its near level, and the gardens far off are hidden
    const after = await state(page);
    expect(after.vegetation.visible.near).toBeGreaterThan(0);
    expect(after.gardens.visible).toBeGreaterThan(0);
    expect(after.gardens.visible).toBeLessThan(after.gardens.meshes);
    expect(errors).toEqual([]);
  });

  // The sky with each kind of query, one page load per test: each load renders in software WebGL, so three in one test
  // ran into the timeout on CI. The sky is a full-screen shader, so the page is kept small. Cloudy skies must drift,
  // and let through more than minSun of the sunlight.
  for (const { query, clouds, minSun } of [
    { query: '', clouds: { cover: 'partly', seed: 1, quality: 'high' }, minSun: 0.4 },
    {
      query: 'clouds=mostly&cloudSeed=3&wind=90,12&cloudQuality=low',
      clouds: { cover: 'mostly', seed: 3, quality: 'low', windFromDeg: 90, windSpeedMps: 12 },
      minSun: 0,
    },
    // ?clouds=off has no run of its own: the Skroten tests start with it, and the unit tests read every setting
  ])
    test(`draws the clouds without shader errors${query ? ' with ?' + query : ''}, and they drift`, async ({
      page,
    }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 640, height: 360 });
      await page.goto('/play/' + (query && '?' + query));
      await expectWebGL(page);
      const first = (await state(page)).clouds;
      expect(first).toMatchObject(clouds);
      await frames(page, 3);
      const later = (await state(page)).clouds;
      expect(later.timeS).toBeGreaterThan(first.timeS);
      expect(later.sunFactor).toBeGreaterThan(minSun);
      expect(later.sunFactor).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });

  test("V or zooming in puts the camera in the driver's seat, and the old ?lab=cockpit is ignored (#473)", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?lab=cockpit'); // the retired flag: the driver's view is on for everyone, with or without it
    await expectWebGL(page);
    await pressStart(page);
    await expect(page.locator('#p-view')).toBeHidden();
    await page.keyboard.press('KeyV'); // on foot must not arm the next car's view
    await getInParkedCar(page);
    await expect(page.locator('#p-view')).toHaveJSProperty('hidden', false);
    expect(await state(page)).toMatchObject({ lab: [], cockpit: false }); // behind the car until you press V
    await expect(page.locator('#prompt')).toContainText('Driver’s seat'); // the hint beside "Get out"
    await page.keyboard.press('KeyV');
    await expect.poll(async () => (await state(page)).cockpit).toBe(true);
    await expect(page.locator('#prompt')).toContainText('Behind the car');
    await frames(page, 3);
    await page.keyboard.press('KeyV');
    await expect.poll(async () => (await state(page)).cockpit).toBe(false);
    // the wheel towards you: closer, to the closest camera and then into the seat, for as long as it takes
    await page.mouse.move(320, 180);
    await expect
      .poll(async () => {
        if ((await state(page)).cockpit) return true;
        await page.mouse.wheel(0, -300);
        await frames(page, 1);
        return false;
      })
      .toBe(true);
    await page.mouse.wheel(0, 300); // away from you: back behind the car
    await expect.poll(async () => (await state(page)).cockpit).toBe(false);
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).inCar).toBe(false);
    await expect(page.locator('#p-view')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('ragdolls, the cel-shaded style, Rapier, the weapons and the witnesses are on for everyone, and their old lab flags are ignored', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable: CI is about 3x slower
    const fetched = [];
    page.on('request', r => fetched.push(new URL(r.url()).pathname));
    // One page load for the six retired flags: none shows up as an experiment, nor switches its feature off.
    await page.goto('/play/?lab=ragdoll,toon,rapier,pickadoll,rapier-drive,witnesses');
    await pressStart(page);
    // nobody knocked over yet, no lab without its flag, and the weapons there with none of them yours
    expect(await state(page)).toMatchObject({
      lab: [],
      ragdolls: 0,
      styled: true,
      pickadoll: { weapon: 'hands', holstered: true, owned: [] },
      heist: null,
      witnesses: { deeds: 0, witnessing: 0, called: 0 }, // there from the first frame, with no crime yet (#34)
    });
    await expect(page.locator('.lab-weapon')).toHaveCount(0); // nothing to take out, so no weapon buttons
    await frames(page, 3); // the weapons wait a frame after Start
    await page.keyboard.press('KeyH'); // with none owned, H has nothing to take out, and without ?dev nothing gives you one
    await frames(page, 2);
    expect((await state(page)).pickadoll).toMatchObject({ holstered: true, owned: [] });
    await frames(page, 10); // the toon shaders compile and the ink lines are built on its first frames; an error there is logged
    expect(await page.evaluate(() => document.getElementById('gl').getContext('webgl2').getError())).toBe(0);
    // Rapier loads as a file of its own. A failed load only warns, so wait for its world: without this, a game without Rapier would pass
    await expect.poll(async () => (await state(page)).rapier?.props ?? 0, { timeout: 60_000 }).toBeGreaterThan(0);
    expect(fetched).toContain('/play/vendor/rapier.mjs');
    // each experiment's code is a file of its own, fetched only with its flag on (#1267): the loader counts the lab imports
    // that go through labLoad(), so a gate that lets one through shows here. An import() without labLoad() isn't caught:
    // every player fetches the RC toys' files after the page (#703), and as the built files are named by their hashes, a
    // lab file fetched by mistake can't be told from a toy's
    expect((await state(page)).loading.parts.find(p => p.id === 'lab')?.count).toEqual({ settled: 0, asked: 0 });
    const before = (await state(page)).rapier.steps;
    await frames(page, 10);
    expect((await state(page)).rapier.steps).toBeGreaterThan(before); // the world steps with the game's fixed steps
    expect(errors).toEqual([]);
  });

  // ?dev&loading=broken throws in the setup's last step (src/game/sim/loading-scenarios.ts)
  test('a setup that throws shows the fail message with what broke, not a stuck Loading…, and the jokes stop (#2196)', async ({
    page,
  }, testInfo) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the DOM; keep software WebGL affordable
    await page.goto('/play/?dev&loading=broken');
    await expect(page.locator('#fail')).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('#fail')).toContainText('What broke: Error: simulated by ?loading=');
    await expect(page.locator('#intro')).toBeHidden(); // Start with it
    await expect(page.locator('#ui')).toBeHidden();
    expect(errors.join('\n')).toContain('simulated by ?loading='); // the error still reaches the console
    const joke = () => page.locator('.start-fill .label').first().textContent(); // Start's label, where a long step shows the jokes
    const before = await joke();
    await page.waitForTimeout(3000); // past JOKE_S (2.5 s), when the next joke would show
    expect(await joke()).toBe(before);
    await page.screenshot({ path: testInfo.outputPath('game-setup-failed.png') });
  });

  test('loads with no console errors, a WebGL canvas and the default fleet, and Start shows the HUD', async ({
    page,
  }, testInfo) => {
    const errors = watchErrors(page);
    await page.goto('/play/');
    await expect(page.locator('#intro')).toBeVisible(); // covers the whole view, HUD included
    // the film grain is on by default, barely there: a quarter of the lab's 0.4 (grain.spec.js)
    await expect(page.locator('#iso800-grain')).toHaveCount(1);
    expect(await page.locator('#iso800-grain').evaluate(element => Number(element.style.opacity))).toBeCloseTo(0.1);
    await expectWebGL(page);
    // no audio context before Start: a browser lets sound begin only from a click (#580)
    expect(await state(page)).toMatchObject({ started: false, inCar: false, sound: { context: 'none', started: 0 } });
    await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible(); // in the intro, so before Start
    // the hook comes at the end of the setup, so every step Start waits for is in, and Start says so (#542)
    const { loading } = await state(page);
    expect(loading).toMatchObject({ ready: true, progress: 1 });
    for (const id of ['heights', 'renderer', 'buildings', 'finishing'])
      expect(loading.parts.find(p => p.id === id)?.status).toBe('done');
    expect(loading.parts.map(p => p.id)).toEqual(expect.arrayContaining(['car-models', 'collision'])); // optional, registered by now
    await expect(page.locator('#go')).not.toHaveAttribute('data-loading');
    await expect(page.locator('#go')).toHaveText('Start');
    await page.screenshot({ path: testInfo.outputPath('game-intro.png') });

    // Start and the HUD come before the fleet details, so a fleet failure can't hide a broken Start.
    await pressStart(page);
    await expect(page.locator('#intro')).toBeHidden();
    expect(await state(page)).toMatchObject({ started: true, styled: true }); // cel-shaded with no flag (#206)
    // Start's own click makes the audio context and is the first sound: nothing hears it here, so the hook says it started
    await expect.poll(async () => (await state(page)).sound).toMatchObject({ context: 'running' });
    // the place's own sound starts with the game: at Torget, the wind past the houses (#131). Torget's start reads about
    // half built up, so the wind's presence there is about 0.19, well over its 0.04 start
    await expect.poll(async () => (await state(page)).sound.ambience.playing).toContain('ambience-wind');
    // and Start's click is the only other sound started: a doubled click would show here
    const { started, ambience, otherCars } = (await state(page)).sound;
    expect(started - ambience.playing.length - otherCars.started).toBe(1);
    await expect(page.locator('#toast')).toContainText('Find a car'); // only Start shows this
    await expect(page.locator('#sign')).toBeVisible();
    await expect(page.locator('#street')).toContainText('Torget');
    await expect(page.locator('#stars')).toHaveText('★★★');
    await expect(page.locator('#stars b')).toHaveCount(0); // <b> is a lit star: none when not wanted
    await expect(page.locator('#mini')).toBeVisible();
    await expect(page.locator('#clock')).toHaveText(/^\d\d:\d\d$/);
    expect((await state(page)).skroten).toMatchObject({ open: true, gateClosedShare: 0 });
    await expect(page.locator('#hp')).toHaveAttribute('aria-valuenow', '100'); // full health
    expect(await state(page)).toMatchObject({ hp: 100, carDmg: null });

    // The Blender fleet is on without URL parameters, and each traffic type only wears its own models.
    await expect.poll(async () => (await state(page)).vehicle?.detailed).toBe(true);
    const s = await state(page);
    expect(s.vehicle.id).toBe('volvo240');
    expect(s.traffic.length).toBeGreaterThan(0);
    expect(s.startGapM).toBeGreaterThanOrEqual(7); // no car was placed inside another, the Volvo at Torget included (#409)
    const fleet = { volvo: ['volvo240', 'impala1970'], saab: ['saab900', 'xc70', 'micra-k11'], epa: ['duett-epa'] };
    for (const c of s.traffic) expect(fleet[c.type] ?? [null]).toContain(c.vehicle?.id ?? null);
    const notice = await page.request.get('/play/media/vehicles/NOTICE.txt');
    expect(notice.ok()).toBe(true);
    expect(await notice.text()).toContain('Vehicle models by Axel Tidehorn');
    // without ?dev, there is no console and no errors box
    await page.keyboard.press('Backquote');
    expect(await state(page)).toMatchObject({ devcon: false });
    await expect(page.locator('#debug')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('the game draws with the WebGPU renderer, or its WebGL 2 fallback, for everyone, its old lab flag is ignored, and ?dpr= holds the pixel ratio', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    // ?dpr= (dev mode) holds the ratio the rule in sim/pixel-ratio.ts would otherwise change
    await page.goto('/play/?lab=webgpu&dev&dpr=1.5');
    // Software WebGL in CI has no WebGPU, so this is the fallback there. A tap on Start before the renderer is ready
    // is kept and starts the game later (#870); this waits for the hook, which comes after Start's handler
    await expect
      .poll(() => page.evaluate(() => window.__joyride?.state().webgpu ?? null), { timeout: 60_000 })
      .toMatch(/^(webgpu|webgl2)$/);
    expect((await state(page)).lab).toEqual([]); // the flag is no lab any more
    await pressStart(page);
    await expect.poll(async () => (await state(page)).started).toBe(true);
    await frames(page, 10);
    expect((await state(page)).pixelRatio).toBe(1.5);
    expect(await page.evaluate(() => document.getElementById('gl').width)).toBe(960); // 640 CSS px at 1.5
    expect(errors).toEqual([]);
  });

  // One boot and the Lab switch's reload: a setting in the address and the Lab tab used to be a test each, a boot each in CI
  test('a setting in the address holds for the visit and a change is written back there; ?menu= opens a tab; the Lab switch reloads with the experiment on (#1678)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the menu, the address and the hook
    const errors = watchErrors(page);
    await page.goto('/play/?outlines=off&menu=settings&grade=gold'); // graded (#140): in a pass of its own, then in the ink's
    await pressStart(page);
    // ?menu=settings opens the menu on Settings once Start is pressed (#1471)
    await expect.poll(async () => (await state(page)).menuTab).toBe('settings');
    await page.getByRole('tab', { name: 'Graphics' }).click();
    const outlines = page.getByRole('switch', { name: /Outlines/ });
    await expect(outlines).not.toBeChecked();
    await outlines.check();
    await expect.poll(() => new URL(page.url()).search).toBe('?outlines=on&menu=settings&grade=gold'); // so a reload keeps what you see
    await frames(page, 2); // drawn through the ink pass
    expect((await state(page)).grade).toBe('gold'); // null if its own pass, drawn before with outlines off, had failed
    await outlines.uncheck(); // and back: the Lab switch's reload then skips the ink's shaders, seconds in software WebGL (#1213)
    await expect.poll(() => new URL(page.url()).search).toBe('?outlines=off&menu=settings&grade=gold');
    await page.getByRole('tab', { name: 'Lab' }).click();
    const hello = page.getByRole('switch', { name: 'Hello lab' });
    await expect(hello).not.toBeChecked();
    await hello.click(); // not check(): the page loads again at once, so the switch it clicked never reads as checked
    // every other parameter stays, and ?at= starts you where you stood
    await page.waitForURL(url => url.searchParams.get('lab') === 'hello');
    const search = new URL(page.url()).searchParams;
    expect(search.get('menu')).toBe('settings');
    expect(search.get('outlines')).toBe('off');
    expect(search.get('at')).toMatch(/^-?[\d.]+,-?[\d.]+,/);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).lab).toEqual(['hello']);
    await page.getByRole('tab', { name: 'Lab' }).click();
    await expect(page.getByRole('switch', { name: 'Hello lab' })).toBeChecked();
    expect(errors).toEqual([]);
  });

  test('the raggare puts you in a car on his car park for the donut challenge', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?lab=donuts&at=-521,-51.6,1.99,0.3'); // in his ring, facing him
    await pressStart(page);
    await expect.poll(async () => (await state(page)).gateway.near, { timeout: 60_000 }).toBe('donuts');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).inCar).toBe(true);
    await expect.poll(async () => (await state(page)).donuts).toMatchObject({ active: false, score: 0 });
    expect(errors).toEqual([]);
  });

  // a gateway (#2211): Lillebror by the RC stand opens his screen; the toys left the lab, so the old ?lab=rc is ignored
  // and E goes straight in, with no notice and no reload; the Play tab's Leave puts you back by him
  test("Lillebror's gateway opens his screen, starts the car's time trial, and the menu's Leave hands the RC toys back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // checks the prompt, the plate, the menu and the hook
    const errors = watchErrors(page);
    await page.goto('/play/?lab=rc&at=-27.5,54.7,1.76,0.3'); // in Lillebror's ring behind Torggrillen, in front of him, facing him; no ?dev: gateways are for every player
    await pressStart(page);
    expect((await state(page)).lab).toEqual([]); // the old flag is no experiment now
    await expect.poll(async () => (await state(page)).gateway.near, { timeout: 60_000 }).toBe('rc-stand');
    await expect(page.locator('#prompt')).toHaveText("EBorrow Lillebror's RC toys"); // no Lab tag
    await expect.poll(async () => (await state(page)).rc?.lent, { timeout: 60_000 }).toBe(false); // once the toys' code is in: they wait with him, the car out on its laps
    await page.keyboard.press('KeyE'); // the toys' code may still be on its way: the gateway waits for it
    await expect.poll(async () => (await state(page)).gateway.on, { timeout: 60_000 }).toBe('rc-stand');
    expect(page.url()).toContain('lab=rc'); // the page stayed: no reload
    await expect(page.locator('#mode-on')).toHaveText('RC toys');
    expect((await state(page)).rc.lent).toBe(true); // lent as he opens his screen
    // Lillebror's screen (src/game/rc-play.ts): the car, its own build, and its time trial in place of the plane's rings
    const setup = page.locator('#mode-setup'),
      setupHidden = () => setup.evaluate(el => el.hidden); // a wrapper of no size of its own, so not toBeVisible
    await expect.poll(setupHidden).toBe(false);
    // a label, as a player taps it: the radio inside is drawn by its label
    const option = name => setup.locator('label.option', { hasText: name });
    await option('RC-bil').click();
    await option('Runt Torget').click(); // the car's challenge, shown once the car is picked
    await expect(option('Runt Torget').locator('input')).toBeChecked();
    await setup.locator('button.start').click();
    await expect.poll(setupHidden).toBe(true);
    await expect.poll(async () => (await state(page)).rc.steering).toBe('car');
    await expect.poll(async () => (await state(page)).trial?.flying).toBe(true);
    await expect(page.locator('#rings')).toContainText('Drive through gate 1 to start');
    await page.locator('#menu').click();
    await page.getByRole('tab', { name: 'Play' }).click(); // a first visit opens on Help
    await page.getByRole('button', { name: 'Leave RC toys' }).click();
    await expect.poll(async () => (await state(page)).gateway).toEqual({ near: 'rc-stand', on: null, reading: null });
    await expect(page.locator('#mode-on')).toBeHidden();
    await expect.poll(async () => (await state(page)).rc.lent).toBe(false); // given back: his car laps again
    expect(errors).toEqual([]);
  });

  // the night heist (#1722): the console lines its mode will run once the lab graduates hold the night and put you on
  // Torget, and the heist starts with its two patrols
  test('?lab=heist with the night held at its start starts the night heist, with its patrols out and its objective shown', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks the hook and the HUD; keep software WebGL affordable
    await page.goto(`/play/?lab=heist&dev&cmd=${encodeURIComponent('time hold;time night;go heist')}`);
    await expectWebGL(page);
    await pressStart(page);
    // the lab loads behind its flag, and a failure to load only warns: without this, the plain game would pass
    await expect
      .poll(async () => (await state(page)).heist, { timeout: 60000 })
      .toMatchObject({ phase: 'on', carrying: false, night: true, patrols: [expect.any(String), expect.any(String)] });
    await expect(page.locator('#heist-goal')).toHaveText('Steal Ängeln from the bank vault');
    await expect(page.locator('#heist-light')).toBeVisible();
    expect(errors).toEqual([]);
  });

  // Knallen's round (lab knallen): out on the round at noon, and at night Knallen at the camp with Draugr in the woods
  test('?lab=knallen has Knallen out on his round at noon, and Draugr in the woods at night', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    await page.goto(`/play/?lab=knallen&dev&cmd=${encodeURIComponent('time hold;time 12:00;go knallen')}`);
    await pressStart(page);
    // the lab loads behind its flag, and a failure to load only warns: without this, the plain game would pass
    await expect
      .poll(async () => (await state(page)).knallen, { timeout: 60000 })
      .toMatchObject({ night: false, draugr: { state: 'away' } });
    expect((await state(page)).knallen.activity).not.toBe('camp');
    await page.keyboard.press('Backquote'); // the dev console, for the night
    await page.locator('#devcon input').fill('time night');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await state(page)).knallen, { timeout: 30000 })
      .toMatchObject({ night: true, activity: 'camp', draugr: { state: expect.not.stringMatching(/^away$/) } });
    // his disguise (#2444) changes him only while nobody sees him: check that the sight test it asks reads the real camera
    await page.locator('#devcon input').fill('go knallen');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).devcon).toBe(false);
    // `go knallen` stands you 20 m from him, facing him: his sight test, the one his disguise asks, sees him
    await expect.poll(async () => (await state(page)).knallen.draugr.seen).toBe(true);
    // the pointer lock is taken away (see beforeEach), so a drag turns the camera: a tenth of a turn at a time until he
    // is behind you, wherever he stands, and then his sight test no longer sees him, which checks that it reads the
    // real camera. Waiting for him to become a tree takes too long in CI: at a frame a second there, his walk out of
    // the lantern's light alone takes minutes
    await expect
      .poll(
        async () => {
          const s = await state(page),
            d = s.knallen.draugr;
          // the camera looks along (sin yaw, −cos yaw), as a heading; how far off that he stands, seen from you (rad, 0 to π)
          const a = Math.atan2(d.x - s.x, s.z - d.z) - s.yaw,
            off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
          if (off > 2.4) return d.seen;
          await page.mouse.move(40, 180);
          await page.mouse.down();
          await page.mouse.move(145, 180, { steps: 4 });
          await page.mouse.up();
          return true;
        },
        { timeout: 60000, intervals: [1000] },
      )
      .toBe(false);
    expect(errors).toEqual([]);
  });

  test('?lab=crews has EPA-gänget hanging at their spot behind Hemköp, with their gang EPA and its bass box (#704)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    await page.goto(`/play/?lab=crews&dev&cmd=${encodeURIComponent('time hold;time 12:00;go crews')}`);
    await pressStart(page);
    // the lab loads behind its flag, and a failure to load only warns: without this, the plain game would pass
    await expect
      .poll(async () => (await state(page)).crews, { timeout: 60000 })
      .toEqual([
        { id: 'epa-ganget', mode: 'HANG', lapsLeft: 0, car: expect.objectContaining({ v: 0 }), angry: false, fired: 0 },
      ]); // left alone, their bass cannon (#2136) is quiet
    const { car } = (await state(page)).crews[0];
    expect(Math.hypot(car.x - 80, car.z - 45)).toBeLessThan(3); // at their spot in the car park
    // the bass box on its bed plays EPA-dunk, heard from where `go crews` stands you
    await expect
      .poll(async () => (await state(page)).sound.placedMusic, { timeout: 30_000 })
      .toEqual({ heard: 'epa-dunk', sources: 1 });
    expect((await state(page)).sound.bassBoxes).toBe(1);
    // turned on you, the gunner mans the box and fires on its kicks, counted on the game's clock: slow software frames
    // only slow it down
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('crews angry');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).crews[0].fired, { timeout: 60_000 }).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('?lab=conny boosts Conny on a jump in the air, spending gas', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    await page.goto('/play/?lab=conny');
    await pressStart(page);
    // the lab loads behind its flag, and a failure to load only warns: without this, the plain game would pass
    await expect.poll(async () => (await state(page)).conny).toMatchObject({ gas: 1, boosts: 0 });
    // Space on the ground hops, and in the air boosts: press until one lands in the air, however slow the frames
    await expect
      .poll(
        async () => {
          await page.keyboard.press('Space');
          const { boosts, gas } = (await state(page)).conny;
          return boosts > 0 && gas < 1;
        },
        { timeout: 30_000 },
      )
      .toBe(true);
    expect(errors).toEqual([]);
  });

  test('?lab=kaparen starts the game with Kaparen as the player, with no console errors', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    await page.goto('/play/?lab=kaparen');
    await pressStart(page);
    // null without the lab: without this, a page that never ran Kaparen's code would pass (#1717)
    await expect.poll(async () => (await state(page)).kaparen, { timeout: 60000 }).toBe(true);
    await frames(page, 3); // a few frames with him as the player, so an error in drawing or stepping him shows
    expect(errors).toEqual([]);
  });

  // A test of its own: playing someone else loads the page a second time (AGENTS.md, Tests)
  test('?lab=characters picks who you play in the character builder, and loads the page again as them (#1872)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // checks the builder, the address and the hook
    const errors = watchErrors(page);
    await page.goto('/play/?menu=play&lab=characters&outlines=off');
    await pressStart(page);
    await expect.poll(async () => (await state(page)).character).toBe('you');
    await page.getByRole('button', { name: 'Change character' }).click();
    await expect(page.getByRole('tab', { name: 'Characters' })).toHaveAttribute('aria-selected', 'true');
    const focusedAct = () => page.evaluate(() => document.activeElement?.getAttribute('data-act'));
    // the garage's keys (#1875): ← → swap the rows under the focus, which lands on the new tab's lit row, inside the dialog
    await page.keyboard.press('ArrowRight');
    await expect.poll(focusedAct).toMatch(/^part:/);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(focusedAct).toBe('shelf:characters');
    // a pick stands Conny in your place at once, without loading the page; Esc leaves with nothing changed
    await page.evaluate(() => {
      window.__sameLoad = true; // gone if the page loads again
    });
    await page.keyboard.press('Digit2');
    await expect.poll(async () => (await state(page)).standIn).toBe('conny');
    await page.keyboard.press('Escape');
    await expect(page.locator('#look')).toBeHidden();
    expect(await state(page)).toMatchObject({ standIn: null, character: 'you' });
    expect(await page.evaluate(() => window.__sameLoad)).toBe(true);
    // Enter confirms: it plays whom you picked
    await page.keyboard.press('Escape'); // the menu, where Change character is
    await page.getByRole('tab', { name: 'Play' }).click();
    await page.getByRole('button', { name: 'Change character' }).click();
    await page.keyboard.press('Digit2');
    await expect(page.getByRole('button', { name: 'Play as Conny' })).toBeEnabled();
    // Your look only saves your look, whoever is picked, and says it waits for You (#2087)
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Save look' })).toBeDisabled();
    await expect(page.locator('#look-note')).toHaveText(/You picked Conny/);
    // saving it keeps the builder open and Conny picked, to play from Characters
    await page.keyboard.press('Digit1');
    await page.keyboard.press('Enter');
    await expect(page.locator('#look .g-live')).toHaveText('Look saved. Play as Conny from Characters.');
    await expect(page.locator('#look')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Play as Conny' })).toBeEnabled();
    // a held Enter confirms once: a repeat, as from Enter held since before the builder opened, plays no one;
    // sent on the focused shelf by hand, since Playwright's keyboard can't send a repeat
    await page.evaluate(() =>
      document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', repeat: true, bubbles: true, cancelable: true }),
      ),
    );
    await frames(page, 3);
    await expect(page.locator('#look')).toBeVisible();
    expect(await state(page)).toMatchObject({ standIn: 'conny', character: 'you' });
    expect(await page.evaluate(() => window.__sameLoad)).toBe(true);
    await page.keyboard.press('Enter');
    // every other parameter stays, and ?at= starts you where you stood
    await page.waitForURL(url => url.searchParams.get('character') === 'conny');
    const search = new URL(page.url()).searchParams;
    expect(search.get('lab')).toBe('characters');
    expect(search.get('at')).toMatch(/^-?[\d.]+,-?[\d.]+,/);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).character).toBe('conny');
    // his lab loads behind what he wears: without this, a page that never ran his code would pass
    await expect.poll(async () => (await state(page)).conny, { timeout: 60000 }).toMatchObject({ gas: 1 });
    expect(errors).toEqual([]);
  });

  // every weapon there is, given in the dev console, as you own none at the start; `then` runs after the gives. The page
  // starts without clouds, sun rays or full vegetation: these tests read only the hook, and software WebGL in CI draws
  // a frame every second or two at Torget, so the weapons' tests were split in two to stay under the two minutes (#2901)
  const weapons =
    'artpuffra,kpisten,hagelbossa,minigun,guldartpuffra,luftgevar,algstudsare,granat,fotanglar,pickadoll'.split(',');
  const startArmed = async (page, then) => {
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    const give = weapons.map(w => 'give ' + w).join(';');
    await page.goto(`/play/?dev&clouds=off&sunrays=off&veg=low&cmd=${encodeURIComponent(`${give};${then}`)}`);
    await pressStart(page);
    // Rapier loads after the page, and a failure only warns: wait until the shots go through it
    await expect
      .poll(async () => (await state(page)).pickadoll?.throughPhysics ?? false, { timeout: 60_000 })
      .toBe(true);
    await frames(page, 3); // the lab waits a frame after Start, and a pull before it is ready is dropped
  };

  test('weapons given in the console fire a shot through Rapier that lands, and switch weapon and ammo', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await startArmed(page, 'weapon pickadoll;holster'); // the pickadoll taken out and put away
    // Rapier can be ready before the link's lines have run: poll what they set
    await expect
      .poll(async () => (await state(page)).pickadoll)
      .toMatchObject({ weapon: 'hands', ammo: 'gegga', holstered: true });
    await expect.poll(async () => (await state(page)).pickadoll.owned.toSorted()).toEqual(weapons.toSorted()); // in the inventory now; sorted, as owned lists them in Q's order, not the order given
    await expect.poll(async () => (await state(page)).rapier).toMatchObject({ targets: 10, movers: 3, targetsDown: 0 }); // the range's, three moving, all standing (#545)
    // on Hands the trigger fires nothing but shoves (#2185); H takes out the weapon held last, the pickadoll
    // a shove is over in 0.3 s, so watch every frame from before the press: a poll can fall either side of it (#2901)
    const shoved = page.waitForFunction(() => window.__joyride.state().swing === 'shove');
    await page.keyboard.press('KeyX');
    await shoved;
    expect((await state(page)).pickadoll).toMatchObject({ holstered: true, fired: 0 });
    await page.keyboard.press('KeyH');
    await expect.poll(async () => (await state(page)).pickadoll.weapon).toBe('pickadoll');
    await page.keyboard.down('KeyX');
    await expect.poll(async () => (await state(page)).pickadoll.fired).toBeGreaterThan(0);
    await page.keyboard.up('KeyX');
    await expect.poll(async () => (await state(page)).pickadoll.splats).toBeGreaterThan(0); // it landed and left its gegga
    await expect.poll(async () => (await state(page)).pickadoll.hits).toBeGreaterThan(0); // Rapier's ray cast met something
    await page.keyboard.press('KeyQ');
    await page.keyboard.press('KeyG');
    await page.keyboard.press('KeyC');
    await expect
      .poll(async () => (await state(page)).pickadoll)
      .toMatchObject({
        weapon: 'kpisten',
        ammo: 'pang',
        aiming: true,
      });
    await expect(page.locator('#p-aim')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

  test("a shot breaks a pane of a bus shelter's glass (#3057)", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook; keep software WebGL affordable
    // 6 m south of a shelter, facing it, the Pickadoll in your hands: the PR's playtest spot (#3088)
    const lines = encodeURIComponent('give pickadoll;weapon pickadoll');
    await page.goto(`/play/?dev&clouds=off&sunrays=off&veg=low&at=248.8,-100.6,0,0.35&time=12&cycle=off&cmd=${lines}`);
    await pressStart(page);
    // a shot meets the glass through Rapier's ray cast, which loads after the page
    await expect
      .poll(async () => (await state(page)).pickadoll?.throughPhysics ?? false, { timeout: 60_000 })
      .toBe(true);
    await expect.poll(async () => (await state(page)).pickadoll?.weapon).toBe('pickadoll');
    await frames(page, 3); // the lab waits a frame after Start, and a pull before it is ready is dropped
    expect((await state(page)).glassBroken).toBe(0);
    await page.keyboard.down('KeyX');
    await expect.poll(async () => (await state(page)).pickadoll.fired).toBeGreaterThan(0);
    await page.keyboard.up('KeyX');
    await expect.poll(async () => (await state(page)).glassBroken).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('the sniper aims through a scope and its shot lands, the weapon wheel opens on Q and picks by drag, and a held trigger waits for a fresh pull', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    // aiming with the kpisten, then the sniper taken out from the console: Q through every weapon before it costs a slow
    // frame each in CI. The aim stays through the change, and aiming the sniper looks through its scope
    await startArmed(page, 'weapon kpisten;aim;weapon algstudsare');
    await expect
      .poll(async () => (await state(page)).pickadoll)
      .toMatchObject({ weapon: 'algstudsare', holstered: false, aiming: true, scoped: true });
    // its fast shot still lands
    const { hits } = (await state(page)).pickadoll;
    await page.keyboard.down('KeyX');
    await expect.poll(async () => (await state(page)).pickadoll.hits).toBeGreaterThan(hits);
    await page.keyboard.up('KeyX');
    // the weapon wheel (#526): holding Q opens it, and letting go in its middle picks nothing
    await page.keyboard.down('KeyQ');
    await expect.poll(async () => (await state(page)).pickadoll.wheel).toBe(true);
    await page.keyboard.up('KeyQ');
    await expect.poll(async () => (await state(page)).pickadoll).toMatchObject({ wheel: false, weapon: 'algstudsare' });
    // held on the weapon button, a drag points into it: 80° right of up is the third slot, the pickadoll with dans
    const box = await page.locator('.lab-weapon').first().boundingBox();
    const [bx, by] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(bx, by);
    await page.mouse.down();
    await expect.poll(async () => (await state(page)).pickadoll.wheel).toBe(true);
    await page.mouse.move(bx + 98, by - 17, { steps: 4 });
    await page.mouse.up();
    await expect
      .poll(async () => (await state(page)).pickadoll)
      .toMatchObject({ wheel: false, weapon: 'pickadoll', ammo: 'dans' });
    // a trigger pulled while the wheel is open, still held as it closes, doesn't fire, even from an automatic weapon:
    // only a fresh pull does (the Minigun bug from the playtest)
    for (let i = 0; i < 12 && (await state(page)).pickadoll.weapon !== 'minigun'; i++) {
      await page.keyboard.press('KeyQ');
      await frames(page, 1);
    }
    await expect.poll(async () => (await state(page)).pickadoll.weapon).toBe('minigun');
    await page.keyboard.down('KeyQ');
    await expect.poll(async () => (await state(page)).pickadoll.wheel).toBe(true);
    await page.keyboard.down('KeyX');
    await frames(page, 2);
    const before = (await state(page)).pickadoll.fired;
    await page.keyboard.up('KeyQ');
    await expect.poll(async () => (await state(page)).pickadoll.wheel).toBe(false);
    await frames(page, 4);
    expect((await state(page)).pickadoll).toMatchObject({ weapon: 'minigun', fired: before });
    await page.keyboard.up('KeyX');
    await frames(page, 2); // the game sees the trigger up for a frame, so the next pull is a fresh one
    await page.keyboard.down('KeyX');
    await expect.poll(async () => (await state(page)).pickadoll.fired).toBeGreaterThan(before);
    await page.keyboard.up('KeyX');
    expect(errors).toEqual([]);
  });

  test('a round at the range starts from a link, lends the pickadoll, lights its boards, and leaves H the shovel after (#545, #339)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    // the round's count and its first board run on game time, which software WebGL slows several times over at the range: a
    // small, plain view draws more frames, and the weapon table and gun bench have a test of their own, so this fits (#2674)
    await page.setViewportSize({ width: 320, height: 180 });
    // the shovel put away: what H takes out
    await page.goto('/play/?dev&clouds=off&sunrays=off&veg=low&cmd=give shovel;hold shovel;stow;go range;gallery');
    await pressStart(page);
    // the round waits for Rapier to build the range, counts three, and lights the first board a moment after Eld!
    await expect
      .poll(async () => (await state(page)).gallery, { timeout: 90_000 })
      .toMatchObject({ running: true, shooting: true, lit: expect.any(Number), program: 'pistolserien' }); // the pickadoll's round (#2303)
    await expect.poll(async () => (await state(page)).gallery.lit, { timeout: 60_000 }).toBeGreaterThan(0);
    expect((await state(page)).pickadoll).toMatchObject({ weapon: 'pickadoll', ammo: 'gegga', owned: ['pickadoll'] }); // lent for the round: yours until it ends
    expect((await state(page)).held).toBe('pickadoll'); // the weapon out is the one in your hands
    await expect(page.locator('#gallery')).toBeVisible();
    // leaving the range voids the round: the lent pickadoll goes back, and H still takes out the shovel
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('go torget');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).devcon).toBe(false);
    await expect.poll(async () => (await state(page)).gallery.running, { timeout: 30_000 }).toBe(false);
    expect(await state(page)).toMatchObject({ held: null, owned: { shovel: 1 } });
    await keysNow(page, [
      ['keydown', 'KeyH'],
      ['keyup', 'KeyH'],
    ]);
    await expect.poll(async () => (await state(page)).held).toBe('shovel');
    expect(errors).toEqual([]);
  });

  test('the skjutbanan mode lends the pickadoll for the shovel, swaps it at the weapon table, builds the hagelbössa at the gun bench, and leaving hands it back (#2297, #511)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    // the skjutbanan mode: at the range's weapon table with the pickadoll lent, swapped for the minigun, and leaving hands it back
    await page.goto('/play/?dev&cmd=give shovel;hold shovel;macro skjutbanan'); // the shovel in your hand: what comes back after
    await pressStart(page);
    await expect.poll(async () => (await state(page)).held, { timeout: 60_000 }).toBe('pickadoll'); // the shovel put away for the pickadoll
    const typeLine = async line => {
      await page.keyboard.press('Backquote');
      await page.locator('#devcon input').fill(line);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await state(page)).devcon).toBe(false);
    };
    // the mode puts you in front of the table's middle gun, the hagelbössa: E borrows it
    await expect(page.locator('#prompt')).toHaveText('EBorrow the Hagelbössa');
    await page.evaluate(() => {
      for (const type of ['keydown', 'keyup'])
        document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', bubbles: true }));
    });
    await expect.poll(async () => (await state(page)).held).toBe('hagelbossa');
    expect((await state(page)).pickadoll.owned).toEqual(['hagelbossa']); // the pickadoll went back to the table
    await typeLine('practice minigun');
    await expect.poll(async () => (await state(page)).held).toBe('minigun');
    expect((await state(page)).pickadoll.owned).toEqual(['minigun']); // and the hagelbössa as the minigun came
    // the skjutserier mode (#2303): at the firing line with the Älgstudsare lent, E offers its round, Långhållet
    await typeLine('macro skjutserier');
    await expect.poll(async () => (await state(page)).held).toBe('algstudsare');
    expect((await state(page)).gallery).toMatchObject({ running: false, program: 'langhallet' });
    await expect(page.locator('#prompt')).toHaveText('EShoot Långhållet');
    await typeLine('practice minigun'); // the minigun back in your hands, for the bench below
    await expect.poll(async () => (await state(page)).held).toBe('minigun');
    // the bossmakarn mode (#511): the minigun isn't a gun the bench works on, so the range lends the hagelbössa into its
    // vise; taken apart it can't be tried, Trimmaren puts it together in one pick, and Prova gives it back built so
    // the bench's screen closes the console as it opens, and Escape there would be Avbryt: typed without it
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('macro bossmakarn');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await state(page)).gunBench)
      .toMatchObject({ open: true, weapon: 'hagelbossa', missing: 0 });
    const bench = page.locator('#gun-bench');
    await bench.locator('[data-act="take-apart"]').click(); // Ta isär
    await expect.poll(async () => (await state(page)).gunBench.missing).toBe(3);
    await expect(bench.locator('[data-act="take-apart"]')).toHaveAttribute('aria-disabled', 'true'); // nothing left to take off
    await expect(bench.locator('[data-act="try"]')).toHaveAttribute('aria-disabled', 'true');
    await bench.locator('[data-act="tab:0"]').click(); // Byggen
    await bench.locator('.g-part', { hasText: 'Trimmaren' }).click();
    await expect.poll(async () => (await state(page)).gunBench.missing).toBe(0);
    await bench.locator('[data-act="try"]').click();
    await expect.poll(async () => (await state(page)).gunBench).toMatchObject({ open: false, tried: 1 });
    expect((await state(page)).held).toBe('hagelbossa');
    expect((await state(page)).gateway.on).toBe('bossmakarn');
    await typeLine('go torget');
    await expect.poll(async () => (await state(page)).gateway.on).toBeNull(); // walked away from the bench (#2738)
    await expect.poll(async () => (await state(page)).pickadoll.owned, { timeout: 30_000 }).toEqual([]);
    expect(await state(page)).toMatchObject({ owned: { shovel: 1 }, held: 'shovel' }); // what you held before is back
    expect(errors).toEqual([]);
  });

  test('the arena mode switches the village off, lends the pickadoll for Halmgubben, and arena off brings it back', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev&mode=arena&time=12&cycle=off');
    await pressStart(page);
    // no traffic, nobody walking, and Halmgubben whole in front of you with the pickadoll in your hands
    await expect
      .poll(async () => (await state(page)).arena, { timeout: 60_000 })
      .toMatchObject({ on: true, traffic: 0, people: 0, bots: 1, fighter: { hp: 100, outS: 0 } });
    await expect.poll(async () => (await state(page)).held).toBe('pickadoll');
    // the trigger held: the mode faces you at him, so the gegga lands and takes his health
    await page.keyboard.down('KeyX');
    await expect.poll(async () => (await state(page)).arena.fighter.hp, { timeout: 30_000 }).toBeLessThan(100);
    await page.keyboard.up('KeyX');
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('arena off');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).devcon).toBe(false);
    await expect.poll(async () => (await state(page)).arena).toMatchObject({ on: false, fighter: null });
    expect((await state(page)).arena.traffic).toBeGreaterThan(0); // the traffic it took drives back in
    expect((await state(page)).pickadoll.owned).toEqual([]); // and the pickadoll is back with the range
    // the setup screen: it closes the console as it opens, so no Escape; the loadout flips, and Start runs a challenge
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('arena setup');
    await page.keyboard.press('Enter');
    const setup = page.locator('#mode-setup'),
      setupHidden = () => setup.evaluate(el => el.hidden); // a wrapper of no size of its own, so not toBeVisible
    await expect.poll(setupHidden).toBe(false);
    await setup.getByRole('button', { name: /^Next/ }).click();
    await setup.locator('button.start').click(); // `.start` alone is the map's start mark too
    await expect.poll(async () => (await state(page)).arena.challenge).not.toBeNull();
    await expect.poll(setupHidden).toBe(true);
    // the mixed track, in the training room past the village's edge: its Halmgubbar laid, and R with W held takes you
    // back to Torget and ends it, not to the room's fence
    for (const line of ['arena off', 'arena stage mixed']) {
      await page.keyboard.press('Backquote');
      await page.locator('#devcon input').fill(line);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await state(page)).devcon).toBe(false);
    }
    await expect
      .poll(
        async () => (s => ({ on: s.arena.on, isInRoom: s.x > 5000, hasBots: s.arena.bots > 0 }))(await state(page)),
        {
          timeout: 30_000,
        },
      )
      .toEqual({ on: true, isInRoom: true, hasBots: true });
    await keysNow(page, [['keydown', 'KeyW']]);
    await frames(page, 3);
    await keysNow(page, [
      ['keydown', 'KeyR'],
      ['keyup', 'KeyR'],
    ]);
    await frames(page, 5);
    await keysNow(page, [['keyup', 'KeyW']]);
    await expect
      .poll(async () => (s => ({ on: s.arena.on, isHome: s.x < 2000 }))(await state(page)), { timeout: 30_000 })
      .toEqual({ on: false, isHome: true });
    expect(errors).toEqual([]);
  });

  // the first handwritten note (#2677): Gunnar's notice for his guild, on its board by where you start at Torget. E opens it
  // to read, Esc puts it back, and Enter on it is the arena's way in, as E at Gunnar by the range is
  test("Gunnar's notice at Torget opens to read, and its button takes you into the arena", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?at=-14.33,25.84,-0.91,0.3&time=12&cycle=off'); // a step in front of the board on its tree, facing it; no ?dev: notes are for every player
    await pressStart(page);
    await expect.poll(async () => (await state(page)).gateway.near, { timeout: 60_000 }).toBe('gillet-notice');
    await expect(page.locator('#prompt')).toHaveText("ERead the guild's notice");
    const reader = page.locator('#note-screen');
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).gateway.reading).toBe('gillet');
    await expect(reader.getByRole('dialog')).toContainText('Kom å gå mä i gillet!');
    await expect(reader.locator('article')).toHaveAttribute('lang', 'sv');
    await expect(reader.getByRole('dialog')).toBeFocused(); // the note, not a button: Enter may have opened it
    await page.keyboard.press('Escape');
    const closed = { near: 'gillet-notice', on: null, reading: null };
    await expect.poll(async () => (await state(page)).gateway).toEqual(closed);
    // Enter on Put it back puts it back, rather than taking the note's action
    await page.keyboard.press('KeyE');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(reader.getByRole('button', { name: 'Put it back' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).gateway).toEqual(closed);
    // opened with Enter, one of the game's E keys, it stays open to read; Enter again is its way in
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).gateway.reading).toBe('gillet');
    expect((await state(page)).arena?.on).toBe(false);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).arena?.on, { timeout: 60_000 }).toBe(true);
    expect((await state(page)).gateway).toMatchObject({ on: 'gillet-notice', reading: null });
    expect(errors).toEqual([]);
  });

  test('E takes the shovel leaning by Torget into your hand, H puts it away and takes it out, and its plate follows (#339)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev&cmd=give pickadoll&at=-18.03,46.5,3.14,0.3&time=12&cycle=off'); // a metre north of it, looking south at it, with a weapon too
    await pressStart(page);
    await expect.poll(async () => page.locator('#prompt').textContent(), { timeout: 60_000 }).toBe('ETake the shovel');
    expect(await state(page)).toMatchObject({ held: null, owned: { pickadoll: 1 } });
    await keysNow(page, [
      ['keydown', 'KeyE'],
      ['keyup', 'KeyE'],
    ]);
    await expect.poll(async () => (await state(page)).held).toBe('shovel');
    expect((await state(page)).owned).toEqual({ pickadoll: 1, shovel: 1 });
    await expect(page.locator('#hands')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hands')).toContainText('Shovel');
    await frames(page, 3);
    await keysNow(page, [
      ['keydown', 'KeyH'],
      ['keyup', 'KeyH'],
    ]);
    await expect.poll(async () => (await state(page)).held).toBeNull();
    await expect(page.locator('#hands')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#hands').click(); // the plate takes it out again, as H does: a touch screen's way
    await expect.poll(async () => (await state(page)).held).toBe('shovel');
    // Q takes the weapon out in its place; the plate stays, not pressed, and a tap swaps the shovel back
    await keysNow(page, [
      ['keydown', 'KeyQ'],
      ['keyup', 'KeyQ'],
    ]);
    await expect.poll(async () => (await state(page)).held).toBe('pickadoll');
    await expect(page.locator('#hands')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#hands').click();
    await expect.poll(async () => (await state(page)).held).toBe('shovel');
    // taken: it no longer leans there, so E offers it no more (a hidden prompt keeps its last words)
    await expect
      .poll(() => page.evaluate(() => (p => (p.hidden ? '' : p.textContent))(document.getElementById('prompt'))))
      .not.toBe('ETake the shovel');
    expect(errors).toEqual([]);
  });

  test('dragging the view turns the camera, the wheel zooms it out and in past the closest camera to your eyes, the browser zoom is blocked, and the old ?lab=firstperson is ignored', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    await page.goto('/play/?lab=firstperson'); // the retired flag: first person is on for everyone, with or without it
    await pressStart(page);
    await expect(page.locator('#intro')).toBeHidden();
    expect(await state(page)).toMatchObject({ lab: [], firstPerson: false }); // not an experiment any more
    // The pointer lock is taken away (see beforeEach), so this covers the drag that touch and lock-refusing browsers fall back to.
    const { yaw } = await state(page);
    await page.mouse.move(300, 300);
    await page.mouse.down();
    await page.mouse.move(400, 300, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => (await state(page)).yaw).toBeGreaterThan(yaw);

    expect(await state(page)).toMatchObject({ zoom: 1 });

    await page.mouse.move(320, 180);
    await page.mouse.wheel(0, 300); // away from you: further out
    await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(1);
    // towards you: closer, to the closest camera and then past it, for as long as it takes
    await expect
      .poll(async () => {
        if ((await state(page)).firstPerson) return true;
        await page.mouse.wheel(0, -300);
        await frames(page, 1);
        return false;
      })
      .toBe(true);
    await frames(page, 3);
    await page.mouse.wheel(0, 300); // away from you: back behind yourself
    await expect.poll(async () => (await state(page)).firstPerson).toBe(false);
    // ctrl + wheel is also how a trackpad pinch arrives; the page must not zoom, whatever the target
    const prevented = await page.evaluate(() =>
      [
        new WheelEvent('wheel', { deltaY: -50, ctrlKey: true, bubbles: true, cancelable: true }),
        new KeyboardEvent('keydown', { code: 'Equal', ctrlKey: true, bubbles: true, cancelable: true }),
      ].map(ev => !document.body.dispatchEvent(ev)),
    );
    expect(prevented).toEqual([true, true]);
    expect(errors).toEqual([]);
  });

  test('W moves the player, E next to the parked Volvo gets you in, it drives on its wheels, and a crash damages it', async ({
    page,
  }) => {
    test.setTimeout(240_000); // the simulation caps dt while software WebGL advances slowly
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable with detailed cars
    const errors = watchErrors(page);
    await page.goto('/play/');
    await pressStart(page);
    const from = await state(page);
    expect(from).toMatchObject({ started: true, inCar: false, car: null });

    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => {
        const s = await state(page);
        return Math.hypot(s.x - from.x, s.z - from.z);
      })
      .toBeGreaterThan(1);
    // and your feet are heard on Torget's paving (#1411)
    await expect.poll(async () => (await state(page)).sound.steps).toBeGreaterThan(0);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyR'); // back to the spawn point at Torget

    // watched every frame in the page, from before E: the climb lasts DOOR_SHUT_S (0.55 s), a window polls from here can miss
    await page.evaluate(() => {
      window.__climbSeen = null;
      const watch = () => {
        window.__climbSeen ??= window.__joyride.state().carEntry;
        if (!window.__climbSeen) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await getInParkedCar(page);
    // you are in at once, and the climb through the driver's door is drawn after: the door opens, and shuts again (#548)
    await expect.poll(() => page.evaluate(() => window.__climbSeen)).toMatchObject({ mode: 'enter' });
    await expect.poll(async () => (await state(page)).carEntry).toBeNull();
    await expect(page.locator('#speed')).toBeVisible();
    await expect(page.locator('#carname')).toHaveText('Volvo 240');
    await expect(page.locator('#dmg')).toHaveAttribute('aria-valuenow', '0'); // the car's damage bar, empty
    const s = await state(page);
    expect(s).toMatchObject({ inCar: true, car: 'volvo', carDmg: 0 });
    // its engine is running (#580): asked of the engine itself, as the cars passing (#1181) play engines too
    await expect.poll(async () => (await state(page)).sound.ownEngine).toBe(true);
    // H sounds its horn while held, and letting go stops it (#130)
    await page.keyboard.down('KeyH');
    await expect.poll(async () => (await state(page)).sound.honking).toBe(true);
    await page.keyboard.up('KeyH');
    await expect.poll(async () => (await state(page)).sound.honking).toBe(false);
    // a neighbour sees a parked car taken on rnd() < 0.35, so whether this one does depends on how many rolls the world
    // took before it: any change to world generation can flip it (AGENTS.md rule 5). A carjack would be a star for
    // sure, but getInVolvo already made sure the car was a parked one.
    expect(s.stars).toBeLessThanOrEqual(1);
    // Every model shares the loader, materials and controller, and the unit tests decode each GLB, so one is driven here.
    await expect
      .poll(async () => (await state(page)).activeVehicle)
      .toMatchObject({ id: 'volvo240', status: 'loaded', detailed: true });
    expect((await state(page)).activeVehicle.wheels).toHaveLength(4);
    const parked = await state(page);
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyA'); // left, towards the houses along the square: to the right is a gap a car gets through
    await expect
      .poll(async () => (await state(page)).activeVehicle.wheels.slice(0, 2).some(w => Math.abs(w.steer) > 0.001))
      .toBe(true);
    await expect
      .poll(async () => {
        const s = await state(page);
        return Math.hypot(s.x - parked.x, s.z - parked.z);
      })
      .toBeGreaterThan(2);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('KeyA');
    const {
      activeVehicle: { wheels },
    } = await state(page);
    expect(wheels.some(w => Math.abs(w.spin) > 0.1)).toBe(true);
    expect(wheels.slice(2).every(w => w.steer === 0)).toBe(true); // only the front wheels steer
    // its lamps (#304): dipped headlights once someone drives it, and the brake lights while Space is held
    expect((await state(page)).activeVehicle.lamps).toMatchObject({ head: 'run', reverse: 'off', hazard: 'off' });
    await page.keyboard.down('Space');
    await expect.poll(async () => (await state(page)).activeVehicle.lamps.rear).toBe('full');
    await page.keyboard.up('Space');
    expect(await page.evaluate(() => document.getElementById('gl').getContext('webgl2').getError())).toBe(0);

    // Held straight on, the Volvo soon hits something hard enough to dent it: traffic crossing Torget, or the house 30 m past it.
    await page.keyboard.down('KeyW');
    // At least 0.5, so the bar, which shows the damage rounded, reads 1 or more: a glancing hit can dent it by less.
    await expect
      .poll(async () => (await state(page)).carDmg, { intervals: [100], timeout: 90_000 }) // inside the test's 240 s, so a miss fails here
      .toBeGreaterThanOrEqual(0.5);
    await page.keyboard.up('KeyW');
    await expect(page.locator('#dmg')).not.toHaveAttribute('aria-valuenow', '0');
    expect(errors).toEqual([]);
  });

  test("E at a traffic car's driver's door throws the driver out as a ragdoll, and the car is yours for a star (#1763)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    // go traffic stops the traffic car nearest you and stands you at its driver's door, where it waits for you: a car
    // driving by can't be met at its door from a test, on a runner whose frame rate nobody knows
    await page.goto('/play/?dev&lights=on&cmd=go traffic');
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).near, { timeout: 60000 }).toBe('ai');
    // traffic is heard (#1181), and its beams light the road (#979): checked here, beside a car, as what passes Torget and
    // when changes with every road added to the map
    await expect.poll(async () => (await state(page)).sound.otherCars.heard).toBeGreaterThan(0);
    await expect.poll(async () => (await state(page)).lights.beams.front).toBeGreaterThan(0);
    await keysNow(page, [
      ['keydown', 'KeyE'],
      ['keyup', 'KeyE'],
    ]);
    // the driver is down before you have climbed in, and gets up again a while after: wait for each on its own
    await expect.poll(async () => (await state(page)).ragdolls).toBeGreaterThanOrEqual(1);
    await expect.poll(async () => (await state(page)).inCar, { timeout: 20000 }).toBe(true);
    expect((await state(page)).stars).toBeGreaterThanOrEqual(1);
  });

  // Space held from braking, then below, a flick and a drift at speed. Together they ran out of their 180 s on a slow runner,
  // so each has a boot of its own. The flick's and the drift's rules have unit tests (cars.test.ts); these check the keys.
  test('Space held from braking does not jump on getting out', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 180 }); // as small and plain as the drift's below
    const errors = watchErrors(page);
    await page.goto('/play/?clouds=off&sunrays=off&veg=low');
    await pressStart(page);
    await getInParkedCar(page);

    // Space held for a few car frames, then E.
    await keysNow(page, [['keydown', 'Space']]);
    await frames(page, 3);
    await keysNow(page, [
      ['keydown', 'KeyE'],
      ['keyup', 'KeyE'],
    ]);
    await frames(page, 10);
    expect(await state(page)).toMatchObject({ inCar: false, y: 0 });
    await keysNow(page, [['keyup', 'Space']]);

    // Space and E between the same two frames.
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).inCar).toBe(true);
    await frames(page, 3); // a few car frames with Space up
    await keysNow(page, [
      ['keydown', 'Space'],
      ['keydown', 'KeyE'],
      ['keyup', 'KeyE'],
    ]);
    await frames(page, 10);
    expect(await state(page)).toMatchObject({ inCar: false, y: 0 });
    await keysNow(page, [['keyup', 'Space']]);
    expect(errors).toEqual([]);
  });

  test('a flick at speed breaks the rear loose, and a long drift boosts', async ({ page }) => {
    test.setTimeout(240_000); // the simulation caps dt while software WebGL advances slowly
    await page.setViewportSize({ width: 320, height: 180 }); // small and plain (few trees, no clouds): software WebGL draws it faster
    const errors = watchErrors(page);
    await page.goto('/play/?dev&clouds=off&sunrays=off&veg=low');
    await pressStart(page);
    await getInParkedCar(page);
    // back to the middle of Torget: from where the car is parked, the slide ends in the wall of the house east of it
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('go torget');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Backquote');
    await expect.poll(async () => (await state(page)).devcon).toBe(false);

    // The body rides along: it squats under throttle and leans out of the slide. Peaks are kept between polls, and
    // measured from how it stands before W: the Rapier car's lean is its body's against the world, so the ground's slope
    // is in it (up to 0.018 round Torget), and only the rise over that is the squat and the lean
    const standing = (await state(page)).body;
    let pitch = standing.pitch,
      roll = standing.roll,
      blades = 0; // the spark blades out of the rear tyres, most seen in one frame (#2788)
    await page.keyboard.down('KeyW');
    await expect
      .poll(
        async () => {
          const q = await state(page);
          pitch = Math.max(pitch, q.body.pitch);
          return q.speed;
        },
        { intervals: [50], timeout: 60_000 },
      )
      .toBeGreaterThan(9);
    expect(pitch - standing.pitch).toBeGreaterThan(0.003); // nose up
    // A flick: left long enough to load the car up (FLICK_LOAD_S), then right
    expect((await state(page)).loose).toBe(0);
    await page.keyboard.down('KeyA');
    await expect.poll(async () => (await state(page)).flickHeld, { intervals: [20] }).toBeGreaterThanOrEqual(0.3);
    await page.keyboard.up('KeyA');
    await page.keyboard.down('KeyD');
    await expect.poll(async () => (await state(page)).loose, { intervals: [20] }).toBeGreaterThan(0);
    // still steering right, Space slides it
    await page.keyboard.down('Space');
    await expect.poll(async () => (await state(page)).drift, { intervals: [50] }).toBe(1);
    // past the first spark colour (1 s of sliding, in game time: headless frames are slow), then let go at once: held longer,
    // the slide reaches what stands round Torget, which bleeds the speed and ends the drift unboosted
    await expect
      .poll(
        async () => {
          const q = await state(page);
          expect(q.drift).toBe(1);
          roll = Math.max(roll, q.body.roll);
          blades = Math.max(blades, q.driftFx.blades);
          return q.charge;
        },
        { intervals: [100], timeout: 60_000 },
      )
      .toBeGreaterThan(1.05);
    await page.keyboard.up('Space');
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyW');
    expect(roll - standing.roll).toBeGreaterThan(0.01); // roof out to the left of a right-hand slide
    let q; // as the drift ended: the boost lasts well under a second
    await expect
      .poll(
        async () => {
          q = await state(page);
          return q.drift;
        },
        { intervals: [20] },
      )
      .toBe(0);
    expect(q.boost).toBeGreaterThan(0);
    expect(blades).toBe(12); // six blades out of each rear tyre while it slid
    expect(q.driftFx.burning).toBe(true); // the boost's fire out of the exhaust
    expect(q.loose).toBeGreaterThan(0); // the rear stays loose for a moment after letting go instead of snapping straight
    expect(errors).toEqual([]);
  });

  // The pause menu's settings, before and after one reload: Esc and the cel-shaded style were a test each, two boots each
  test('Esc pauses the game but not the time of day, shows the settings, Resume carries on, and the settings and the cel-shaded style are kept over a reload', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook and the DOM; keep software WebGL affordable
    await page.goto('/play/?time=12'); // a set hour runs on the game's clock, not the computer's
    await pressStart(page);
    await expect(page.locator('#intro')).toBeHidden();

    await page.keyboard.press('Escape');
    await expect(page.locator('#pause')).toBeVisible();
    expect(await state(page)).toMatchObject({ paused: true });
    const { x, z, hour } = await state(page);
    await expect
      .poll(async () => (await state(page)).hour, { intervals: [250], timeout: 20_000 })
      .toBeGreaterThan(hour + 0.5 / 3600); // the day goes on behind the menu: half a second of real time, as a set hour runs at the real pace
    await page.keyboard.down('KeyW'); // the game keys wait while paused
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyW');
    expect(await state(page)).toMatchObject({ x, z });

    expect(await state(page)).toMatchObject({ menuTab: 'help' }); // the first time it opens on Help (#1471)
    // About names the renderer's backend
    await expect(page.locator('#pause-about dd').first()).toHaveText(/^(WebGPU|WebGL 2 \(WebGPU fallback\))$/);
    // and below it the intro card's credits, with the map's attribution, which must stay visible
    await expect(page.locator('#pause-about + .fine a[href*="openstreetmap.org"]')).toBeAttached(); // About isn't the tab shown
    await page.getByRole('tab', { name: 'Settings' }).click();
    await page.getByLabel('Invert look up/down').check();
    await page.getByRole('tab', { name: 'Play' }).click();
    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(page.locator('#pause')).toBeHidden();
    expect(await state(page)).toMatchObject({ paused: false });

    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('tab', { name: 'Settings' }).click();
    await page.getByRole('tab', { name: 'Graphics' }).click(); // Settings opens on Controls
    await expect(page.getByRole('switch', { name: /Outlines/ })).toBeEnabled();
    const celShaded = page.getByRole('switch', { name: /Cel-shaded style/ });
    await expect(celShaded).toBeChecked();
    await expect(page.getByRole('button', { name: 'Reload to apply' })).toBeHidden();
    await celShaded.uncheck();
    // the ink is the cel-shaded style's, and it's still drawn until the reload
    await expect(page.getByRole('switch', { name: /Outlines/ })).toBeEnabled();
    // the houses are built for one look or the other; wait for the new page's load, not the old one's
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Reload to apply' }).click()]);

    await pressStart(page);
    await frames(page, 3);
    expect(await state(page)).toMatchObject({ started: true, styled: false }); // the plain look, saved across the reload
    await page.getByRole('button', { name: 'Menu' }).click();
    expect(await state(page)).toMatchObject({ menuTab: 'play' }); // and on Play after the first time
    await page.getByRole('tab', { name: 'Settings' }).click();
    await expect(page.getByLabel('Invert look up/down')).toBeChecked();
    await page.getByRole('tab', { name: 'Graphics' }).click();
    await expect(page.getByRole('switch', { name: /Outlines/ })).toBeDisabled(); // no ink in the plain look
    await page.keyboard.press('Escape');
    await expect(page.locator('#pause')).toBeHidden();
    expect(errors).toEqual([]);
  });

  // a test of its own, not steps in the one above: with them that one passed its two minutes in CI
  test('the Time settings follow Swedish time or set the hour, and the Hour slider follows the clock after a drag let go where it began (#1871)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook and the DOM
    // the link's hour has Swedish time off, and at 20× the time beside the slider moves on in seconds
    await page.goto(`/play/?dev&time=12&menu=settings&cmd=${encodeURIComponent('time speed 20')}`);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).menuTab).toBe('settings');
    await page.getByRole('tab', { name: 'Time' }).click();
    const swedishTime = page.getByRole('switch', { name: /Follow Swedish time/ }),
      hourSlider = page.locator('#setting-hour'),
      shown = page.locator('output[for="setting-hour"]');
    await expect(swedishTime).not.toBeChecked();
    // what a browser sends for a drag let go where it began: no change event. Sent by hand, as a real drag's start has to
    // hit the thumb's pixel exactly, and with nothing else clicked: leaving the slider clears the drag by itself
    const draggedFrom = await hourSlider.evaluate(input => {
      const slider = /** @type {HTMLInputElement} */ (input),
        from = slider.value;
      slider.value = String(Number(from) + 2);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.value = from;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      return from;
    });
    const stuck = `${String(Math.floor(Number(draggedFrom))).padStart(2, '0')}:${String((Number(draggedFrom) % 1) * 60).padStart(2, '0')}`;
    await expect(shown).not.toHaveText(stuck, { timeout: 30_000 }); // with the clock, not held where it was let go
    // Swedish time on leaves the hour to it; off again, and an hour picked
    await swedishTime.check();
    await expect(hourSlider).toBeDisabled();
    await swedishTime.uncheck();
    await hourSlider.fill('19');
    await expect(shown).toHaveText(/^19:0\d$/); // at 20×, ten minutes take half a minute
    expect((await state(page)).hour).toBeCloseTo(19, 0); // the clock jumped there, behind the menu
    expect(errors).toEqual([]);
  });

  test('M opens the map over the game and M or Esc closes it, and the car does not drive while it is open (#707)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/');
    await pressStart(page);
    await keysNow(page, [['keydown', 'KeyM']]);
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"]')).toHaveCount(1);
    expect((await state(page)).mapOpen).toBe(true);
    expect((await state(page)).paused).toBe(true); // the game pauses while the map is open
    // focus is inside the map (#1194): it is modal and its close button holds focus
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"]')).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"] .header button')).toBeFocused();
    // a driving key while the map is open does not move the player: the map has the keys
    const { x } = await state(page);
    await keysNow(page, [['keydown', 'KeyW']]);
    await frames(page, 5);
    expect((await state(page)).x).toBe(x);
    await keysNow(page, [
      ['keyup', 'KeyW'],
      ['keydown', 'KeyM'],
    ]);
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"]')).toHaveCount(0);
    expect((await state(page)).mapOpen).toBe(false);
    // Esc closes it too, and does not open the pause menu on the way
    await keysNow(page, [['keydown', 'KeyM']]);
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"]')).toHaveCount(1);
    await keysNow(page, [['keydown', 'Escape']]);
    await expect(page.locator('[role="dialog"][aria-label="Map of Vrigstad"]')).toHaveCount(0);
    expect((await state(page)).paused).toBe(false);
    expect(errors).toEqual([]);
  });

  test('a tap on the map sets a waypoint, and Clear waypoint removes it (waypoints)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/');
    await pressStart(page);
    await keysNow(page, [['keydown', 'KeyM']]);
    const map = page.locator('[role="dialog"][aria-label="Map of Vrigstad"] canvas');
    await expect(map).toHaveCount(1);
    expect((await state(page)).waypoint).toBeNull();
    await map.click();
    expect((await state(page)).waypoint).not.toBeNull();
    await page.getByRole('button', { name: 'Clear waypoint' }).click();
    expect((await state(page)).waypoint).toBeNull();
    await map.hover();
    await page.mouse.wheel(0, 5000); // all the way out, where the wide screen has a margin beside the world (#1241)
    await map.click({ position: { x: 5, y: 180 } });
    expect((await state(page)).waypoint).toBeNull();
    await map.click();
    expect((await state(page)).waypoint).not.toBeNull();
    expect(errors).toEqual([]);
  });

  test('with ?lights=on the cars light up and glow, as at night (#304)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?lights=on');
    await pressStart(page);
    await expect.poll(async () => (await state(page)).lights).toMatchObject({ mode: 'on', dark: 1 });
    await expect.poll(async () => (await state(page)).lights.glow).toBeGreaterThan(0); // traffic driving near Torget
    expect((await state(page)).lights.windows).toBeGreaterThan(0); // and lit windows in the houses (render/lit-windows.ts)
    await expect.poll(async () => (await state(page)).lights.windowsShown).toBe(true); // drawn, so litWindows.update(dark) runs
    expect((await state(page)).lights.signsLit).toBe(true); // and the shop signs (render/signs.ts)
    expect((await state(page)).lights.stationsLit).toBe(true); // and the petrol stations (render/petrol-stations.ts)
    expect((await state(page)).lights.windowCones).toBeGreaterThan(0); // and their light on the ground outside (render/window-spill.ts)
    expect((await state(page)).lights.street.lit).toBe(0); // but not the street lamps: the rules read them, so they follow the clock, and it is morning (#1725)
    expect((await state(page)).lights.headlight).toBe(false); // on foot there is no car to light
    await getInParkedCar(page);
    await expect.poll(async () => (await state(page)).lights.headlight).toBe(true); // the player's own car lights the way with a real light (#980)
    expect(errors).toEqual([]);
  });

  test('the street lamps light up in the dark, stepped with the day (#144, #1725)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // a visit that starts in the dark from the link, with no `time` command: the street lamps follow the clock's dark,
    // never ?lights=, and step in main.ts's stepDay, which no unit test reaches
    await page.goto('/play/?time=0.8&cycle=off');
    await pressStart(page);
    await expect.poll(async () => (await state(page)).lights.street.lit).toBeGreaterThan(0);
    // and they start warm, landed where they'd be long after dark, not just struck and deep red. A warm-up takes only
    // LAMP_WARMUP_S (8 s of game time), and the lamps step from the intro on, so unlanded lamps are warm by the time a
    // fast machine reads them: what proves the landing is that no step ever found a lit lamp warming up (warmingSteps,
    // which never goes down). Cycling lamps warm up again after every rest, so neither count includes them.
    const street = (await state(page)).lights.street;
    expect(street.warmingSteps).toBe(0);
    expect(street.warmCount).toBeGreaterThanOrEqual(street.lit - street.cycling);
    expect(errors).toEqual([]);
  });

  test('Space jumps once per press, a tap between two frames still jumps, and R mid-jump lands at Torget', async ({
    page,
  }) => {
    test.setTimeout(180_000); // three jump phases in one test, and software WebGL advances slowly in CI
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable with detailed cars
    const errors = watchErrors(page);
    await page.goto('/play/');
    await pressStart(page);
    expect(await state(page)).toMatchObject({ y: 0 });

    await page.keyboard.down('Space');
    await expect.poll(async () => (await state(page)).y, { intervals: [30] }).toBeGreaterThan(0.2);
    await page.keyboard.up('Space');
    await expect.poll(async () => (await state(page)).y).toBe(0);

    // No wait is needed between hops: a press takes off whenever you stand on the ground. Each frame costs about
    // 0.2 s in software WebGL, so a long wait here pushed this test past its timeout on a slow runner.
    await frames(page, 2);
    await page.keyboard.down('Space'); // held through a whole hop: one jump per press, no re-hop
    await expect.poll(async () => (await state(page)).y, { intervals: [30] }).toBeGreaterThan(0.2);
    await expect.poll(async () => (await state(page)).y).toBe(0);
    await frames(page, 10);
    expect(await state(page)).toMatchObject({ y: 0 });
    await page.keyboard.up('Space');

    await frames(page, 2); // a short gap only: the tap's keydown jumps whatever the loop last saw
    await keysNow(page, [
      ['keydown', 'Space'],
      ['keyup', 'Space'],
    ]); // down and up between the same two frames
    await expect.poll(async () => (await state(page)).y, { intervals: [30] }).toBeGreaterThan(0.2);
    await page.keyboard.press('KeyR'); // still in the air: back on the ground at Torget
    expect(await state(page)).toMatchObject({ y: 0 });
    await frames(page, 5);
    expect(await state(page)).toMatchObject({ y: 0 });
    expect(errors).toEqual([]);
  });

  test('cats are around, and the kiosk sells cat treats and food from its menu, for money', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    const errors = watchErrors(page);
    await page.goto(KIOSK_LUCKA_URL);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).cats).toBeGreaterThan(0); // Torget is built-up, so cats spawn at once
    expect(await state(page)).toMatchObject({ treats: 0, kr: 200 });
    await expect(page.locator('#kr')).toHaveText('200 riksdaler');

    await expect.poll(async () => page.locator('#prompt').textContent()).toBe('EShop at the kiosk');

    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.keyboard.press('Digit3');
    await expect(page.locator('#kmenu')).toBeHidden();
    // the count is in the menu's Play tab (#1471)
    await page.keyboard.press('Escape');
    await page.getByRole('tab', { name: 'Play' }).click();
    await expect(page.locator('#panel-play')).toContainText(/3\s*cat treats/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#pause')).toBeHidden();
    expect(await state(page)).toMatchObject({ treats: 3, kr: 195 });
    await expect(page.locator('#kr')).toHaveText('195 riksdaler');

    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#kmenu')).toBeHidden();
    expect(await state(page)).toMatchObject({ treats: 3 });

    await page.keyboard.press('KeyE'); // food: at full health the kiosk won't sell it, and health stays full
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.keyboard.press('Digit4');
    await expect(page.locator('#kmenu')).toBeHidden();
    await expect(page.locator('#toast')).toContainText('mätt');
    expect(await state(page)).toMatchObject({ hp: 100, kr: 195 }); // and it costs nothing

    // the treats are in the bag (#713): the Bag plate opens it, paused, and I closes it
    const bag = page.getByRole('dialog', { name: 'Bag' });
    await page.locator('button.bag').click();
    await expect(bag).toBeVisible();
    await expect(page.locator('#inventory .slot')).toHaveAccessibleName('Cat treat × 3');
    await page.locator('#inventory .slot').click(); // treats can't be held: the command's refusal shows under the grid
    await expect(page.locator('#inventory .caption')).toHaveText('Cat treat stays in your pocket.');
    expect(await state(page)).toMatchObject({ inventoryOpen: true, paused: true });
    // hiding the tab leaves the bag as it is: no pause menu over it, whose Resume would run the game under the bag
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    });
    await expect(page.locator('#pause')).toBeHidden();
    expect(await state(page)).toMatchObject({ inventoryOpen: true, paused: true });
    await page.keyboard.press('KeyI');
    await expect(bag).toBeHidden();
    expect(await state(page)).toMatchObject({ inventoryOpen: false, paused: false });
    expect(errors).toEqual([]);
  });

  test('?mode=flakmoped puts you on the cargo moped at Torget, and it drives off', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?mode=flakmoped&clouds=off&sunrays=off&veg=low'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).car, { timeout: 60000 }).toBe('flakmoped');
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).speed, { timeout: 60000 }).toBeGreaterThan(2);
    await page.keyboard.up('KeyW');
  });

  test('?mode=frisor starts you behind the barber chair, where E opens the builder and a new haircut costs 100 kr (#2924)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?mode=frisor&clouds=off&sunrays=off&veg=low'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).kr, { timeout: 60000 }).toBe(200);
    await expect(page.locator('#mode-on')).toHaveText('Permanenten'); // a mode with no gateway has its plate too (#2220)
    // the mode stands you within reach of the chair: E sits you down, with the builder on your hair only
    await expect
      .poll(async () => page.locator('#prompt').textContent(), { timeout: 60_000 })
      .toMatch(/^ESit in the barber chair/);
    await page.keyboard.press('KeyE');
    await expect(page.locator('#look')).toBeVisible({ timeout: 60000 });
    await page.keyboard.press('Digit2'); // Long
    await page.keyboard.press('Enter'); // Cut
    await expect.poll(async () => (await state(page)).kr, { timeout: 60000 }).toBe(100);
    await expect(page.locator('#look')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('?mode=pizzeria stands you inside Nya Gondola, on its floor, with its room drawn (#133)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?mode=pizzeria&clouds=off&sunrays=off&veg=low'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect(page.locator('#mode-on')).toHaveText('Pizzeria');
    // just in from the door (PIZZERIA_ENTRANCE, src/world/pizzeria.ts), on foot, on the room's floor: about 9.38 m,
    // over ground that lies at about 9.03 m there, so a start on the terrain under it fails
    await expect
      .poll(
        async () => {
          const s = await state(page);
          return Math.hypot(s.x + 119.24, s.z + 33.54);
        },
        { timeout: 60000 },
      )
      .toBeLessThan(0.5);
    const s = await state(page);
    expect(s.inCar).toBe(false);
    expect(s.bridges.groundY).toBeGreaterThan(9.3);
    // groundY is the floor's wherever you stand in the room, over it or under it (#3014): your own height over it is
    // what a start on the terrain under the floor, about 0.35 m lower, gives away
    expect(s.y).toBeGreaterThan(-0.1);
    expect(errors).toEqual([]); // the room's printed canvas is painted while the page loads: unit tests have no canvas
  });

  test('?mode=janne-vegas: E opens the machine, a coin goes in, a spin plays, and leaving pays the credit back (#2999)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?mode=janne-vegas&clouds=off&sunrays=off&veg=low&seed=7'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect(page.locator('#mode-on')).toHaveText('Janne Vegas');
    await expect.poll(async () => (await state(page)).kr, { timeout: 60000 }).toBe(500); // 200 to start, and the mode's 300
    // the mode stands you in front of the machine by the palm, at noon, within the pizzeria's hours
    await expect
      .poll(async () => page.locator('#prompt').textContent(), { timeout: 60_000 })
      .toMatch(/^EPlay Janne Vegas/);
    await page.keyboard.press('KeyE');
    // the backdrop, not #slot-machine: that holds it, drawn over the page, and has no size of its own
    await expect(page.locator('#slot-machine .backdrop')).toBeVisible({ timeout: 60000 });
    expect((await state(page)).slotMachine).toMatchObject({ open: true, view: 'insert', credit: 0 });
    await page.keyboard.press('KeyC'); // a coin: 10 from the wallet into the credit, and on to VÄLJ SPEL
    await expect.poll(async () => (await state(page)).slotMachine?.view).toBe('select');
    expect((await state(page)).kr).toBe(490);
    await page.keyboard.press('Digit1'); // FRUKT, the one tile
    await expect.poll(async () => (await state(page)).slotMachine?.game).toBe('bandit');
    await page.keyboard.press('Space'); // SPELA at 5
    await expect.poll(async () => (await state(page)).slotMachine?.rounds ?? 0).toBeGreaterThan(0);
    const { lastWinKr } = (await state(page)).slotMachine;
    await page.keyboard.press('Escape'); // LÄMNA: the credit, and any win, back into the wallet
    await expect(page.locator('#slot-machine')).toBeHidden();
    expect((await state(page)).slotMachine).toBeNull();
    expect((await state(page)).kr).toBe(495 + lastWinKr);
    expect(errors).toEqual([]);
  });

  test('?mode=vattenskoter puts you on the hire jetski on Slättsjön, and it rides off over the lake (#2786)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?mode=vattenskoter&clouds=off&sunrays=off&veg=low'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).car, { timeout: 60000 }).toBe('jetski');
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).speed, { timeout: 60000 }).toBeGreaterThan(4); // past a car's 2.5 m/s wading cap
    await page.keyboard.up('KeyW');
    expect(errors).toEqual([]);
  });

  test('?mode=roadblock: at three stars on Växjövägen, the police block the road ahead (#2764)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?mode=roadblock&clouds=off&sunrays=off&veg=low'); // no ?dev: a mode is for every player
    await expectWebGL(page);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).stars, { timeout: 60000 }).toBe(3);
    // drive on down the road out: a block is set 150–300 m ahead along it once you're going (BLOCK_MIN_SPEED_MS)
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).roadblocks.length, { timeout: 90000 }).toBeGreaterThan(0);
    await page.keyboard.up('KeyW');
    const { roadblocks, carAt } = await state(page);
    expect(Math.hypot(roadblocks[0].x - carAt.x, roadblocks[0].z - carAt.z)).toBeGreaterThan(120);
    expect(errors).toEqual([]);
  });

  test("?mode=tallasen puts you in a Volvo on the A-plan's centre spot at noon, with the ground built (#2530)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    const errors = watchErrors(page);
    await page.goto('/play/?mode=tallasen'); // no ?dev: a mode is for every player (#1516)
    await pressStart(page);
    await expect.poll(async () => (await state(page)).inCar).toBe(true);
    const s = await state(page);
    expect(s).toMatchObject({ car: 'volvo', gateway: { on: 'tallasen' } });
    await expect(page.locator('#mode-on')).toHaveText('Tallåsen'); // as after E at its gateway (#2220)
    await expect(page.locator('#carname')).toHaveText('Volvo 240');
    // go tallasen: the centre spot of the A-plan (484.1, 217.1, src/world/tallasen.ts), facing its north goal
    expect(Math.hypot(s.carAt.x - 484.1, s.carAt.z - 217.1)).toBeLessThan(1);
    expect(Math.cos(s.carAt.h - 0.113)).toBeGreaterThan(0.99);
    expect(s.hour).toBeCloseTo(12, 0); // time noon
    // its goals, rail, shelters, and the tennis court's one net (src/world/furniture/tallasen.ts)
    const { byKind } = s.furniture;
    expect(byKind['football-goal']).toBeGreaterThanOrEqual(6); // the A- and B-plan's, and the B-plan's two spares
    expect(byKind['team-shelter']).toBe(2);
    expect(byKind['pitch-rail']).toBeGreaterThan(60);
    expect(byKind['tennis-net']).toBe(1);
    await frames(page, 5);
    expect(errors).toEqual([]);
  });

  test('?mode=cats: Klappa starts a pet, a hop calls it off, and Leka gets the wand out (#2670, #1892)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    const errors = watchErrors(page);
    await page.goto('/play/?mode=cats'); // no ?dev: a mode is for every player (#1516)
    await pressStart(page);
    await expect.poll(async () => (await state(page)).ownCat).toBe(true);
    await expect(page.locator('#mode-on')).toHaveText('Cats'); // a mode with no gateway has its plate too (#2220)
    // your cat comes to you and sits: E then opens its menu
    await expect
      .poll(async () => page.locator('#prompt').textContent(), { timeout: 60_000 })
      .toMatch(/^EHang out with /);
    // a pet starts, drawn a few frames, and a hop calls it off (#2670), which leaves you by the cat, as a step may not;
    // when the hand lands is the unit tests' (cat-petting), as CI's software WebGL can run the game at a few steps a
    // second, too slow to wait for it here
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.locator('#kmenu button[data-k="pet"]').click();
    expect((await state(page)).catPet).toMatchObject({ landed: false });
    await frames(page, 5);
    await page.keyboard.press('Space');
    await expect.poll(async () => (await state(page)).catPet, { timeout: 30_000 }).toBeNull();
    // called off before the hand got there, the cat sits a moment and is offered again: the prompt keeps its old text
    // while hidden, so wait for it to show
    await expect(page.locator('#prompt')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('#prompt')).toHaveText(/^EHang out with /);
    expect((await state(page)).catWand).toBeNull();
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.locator('#kmenu button[data-k="play"]').click();
    await expect(page.locator('#kmenu')).toBeHidden();
    await expect.poll(async () => (await state(page)).catWand).toMatchObject({ catches: 0 });
    await expect(page.locator('#prompt')).toHaveText(/^EPut the wand away/);
    // running on keeps the game going, the feather dragged behind you and your cat after it (#1906): a run, as a walk
    // covered too little ground in CI's software WebGL before the poll gave up
    const from = await state(page);
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await expect
      .poll(
        async () => {
          const now = await state(page);
          return Math.hypot(now.x - from.x, now.z - from.z);
        },
        { timeout: 30_000 },
      ) // game time runs slower in software WebGL
      .toBeGreaterThan(10);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    // your cat came along after it: one that sat where it was would be about 11 m off
    const wand = (await state(page)).catWand;
    expect(wand).not.toBeNull();
    expect(wand.catM).toBeLessThan(5);
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await state(page)).catWand).toBeNull();
    // the mode's `time noon; time hold` is the link's hour: putting the tab away, when the game writes the hour it left
    // off at, saves none of it, so the next plain visit still keeps Swedish time (#1871)
    const savedTime = await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      const { values = {} } = JSON.parse(localStorage.getItem('vrigstad-joyride.settings') ?? '{}');
      return { swedish: values['swedish-time'], runs: values['clock-runs'] };
    });
    // not saved, or saved as the defaults by some other setting: never the mode's held clock
    expect(savedTime.swedish).not.toBe(false);
    expect(savedTime.runs).not.toBe(false);
    expect(errors).toEqual([]);
  });

  test('draws the sunlight streaks and the sun disc facing a low evening sun (#212)', async ({ page }) => {
    const errors = watchErrors(page);
    // Torget looking west at 18:30, the clock held and the sky clear, so nothing covers the sun
    await page.goto('/play/?time=18.5&cycle=off&clouds=clear&at=-60,-10,-1.45,0.06');
    await page.setViewportSize({ width: 640, height: 360 });
    await expectWebGL(page);
    await pressStart(page);
    await frames(page, 5);
    const { sunStreaks: s } = await state(page);
    expect(s).toMatchObject({ streaks: true, disc: true });
    expect(s.light).toBeGreaterThan(0.5);
    expect(s.presence).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('the kiosk is shut at the front after dark, and a knock on its back opens her hatch, with its old lab flag ignored', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // at the knock spot behind the kiosk (BACK_KNOCK_AT in src/game/kiosk-back-hatch.ts), facing its back wall
    // ?lab=kiosk-keeper is the flag it had in the lab: it shows up as no experiment, and the keeper is there with or without it
    await page.goto('/play/?lab=kiosk-keeper&time=18.5&cycle=off&at=-25.2,51.7,1.76,0.1');
    await pressStart(page);
    expect((await state(page)).lab).toEqual([]);
    expect((await state(page)).kioskKeeper.shutterDown).toBe(1);
    expect((await state(page)).kioskKeeper.look).toBeNull();
    // E knocks only once the prompt offers it: pressed before, it would do nothing and the poll below would time out
    await expect.poll(async () => page.locator('#prompt').textContent()).toBe('EKnock');
    await page.keyboard.press('KeyE');
    // she comes and the hatch starts up: waiting for it to be all the way up (3.4 s of game time) takes over a minute
    // in software WebGL, where game time runs slow; the unit tests (kiosk-back-hatch.test.ts) cover the rest
    await expect.poll(async () => (await state(page)).kioskKeeper.backHatch, { timeout: 60_000 }).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('the clock keeps running through the night and past midnight, with no skip (#1677)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // a minute before midnight, at 200× the real pace: under half a second of game time to midnight. Software WebGL
    // draws this night so slowly in CI that the game gets about 1.5 s of game time in 30 s, so six minutes (1.8 s) timed out
    await page.goto(`/play/?dev&time=23.98&cmd=${encodeURIComponent('time speed 200')}`);
    await expectWebGL(page);
    expect(await state(page)).toMatchObject({ hour: 23.98, night: 0 }); // the clock waits on the title screen
    await pressStart(page);
    // past midnight into the next day, not skipped to dawn, and still night: the sun is far under the horizon
    await expect.poll(async () => (await state(page)).hour, { timeout: 60_000 }).toBeLessThan(1);
    expect(await state(page)).toMatchObject({ night: 0 });
    expect((await state(page)).lights.dark).toBeGreaterThan(0.5);
    expect(errors).toEqual([]);
  });

  test('Torget is thin at dawn: the crowd follows the hour (#1779), and E beside someone gets a line back in a bubble (#718)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    // at 06:00 Torget's hours want about 13 people (crowd-hours.ts); a crowd that ignored the hour would fill to its cap of 42.
    // Start fills the crowd in one go, so the first count is the whole crowd, not one partway there
    await page.goto('/play/?dev&time=6&cycle=off&at=-8.9,30.1,0,0.3&outlines=off');
    await pressStart(page);
    await expect.poll(async () => (await state(page)).pedestrians, { timeout: 60_000 }).toBeGreaterThanOrEqual(8);
    expect((await state(page)).pedestrians).toBeLessThanOrEqual(20);
    // go person puts you a step from someone standing, facing them: E there talks to them, and their line shows over them.
    // The prompt is checked and E pressed in one browser task, so nobody walks out of reach in between
    await page.keyboard.press('Backquote');
    await page.locator('#devcon input').fill('go person');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).devcon).toBe(false);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const prompt = document.getElementById('prompt').textContent;
          if (prompt === 'ETalk')
            for (const type of ['keydown', 'keyup'])
              document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', bubbles: true }));
          return prompt;
        }),
      )
      .toBe('ETalk');
    await expect
      .poll(async () => (await state(page)).sayings.some(s => /^pedestrian\.(chat|night)\./.test(s.line)))
      .toBe(true);
    await expect(page.locator('.speech-bubble.on').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  // The console test was one, near its CI time limit (#539): each test below loads the page once.
  test('with ?dev, the console opens with §, its keys never move the player, and kr, mynt, adopt, enter, tune, stars, god, coords and help work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev');
    await pressStart(page);
    const { x, z } = await state(page);
    await page.keyboard.press('Backquote');
    expect(await state(page)).toMatchObject({ devcon: true });
    await page.keyboard.down('KeyW'); // held in the console: the player stays put
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyW');
    expect(await state(page)).toMatchObject({ x, z });
    await page.locator('#devcon input').fill(''); // the held W typed a w
    await page.locator('#devcon').click({ position: { x: 4, y: 4 } }); // focus off the input, console still open: keys still don't reach the game
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyW');
    expect(await state(page)).toMatchObject({ x, z, devcon: true });
    await page.keyboard.type('kr 500');
    await page.keyboard.press('Enter');
    await expect(page.locator('#kr')).toHaveText('700 riksdaler');
    await expect(page.locator('#devcon li').last()).toHaveText('Wallet: 700 riksdaler.');
    await page.keyboard.type('mynt'); // the old cheat word, now a command: 1 000 kr
    await page.keyboard.press('Enter');
    await expect(page.locator('#kr')).toHaveText('1 700 riksdaler');
    const run = async line => {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
      return page.locator('#devcon li').last();
    };
    await expect(await run('adopt dog')).toHaveText('No pet called dog. Usage: adopt <cat>');
    await expect(await run('adopt cat')).toHaveText('Adopted a cat.');
    // a player action by command, without its key (#366): enter and exit do what E does at a car
    await expect(await run('car volvo240')).toHaveText('Parked a Volvo 240 next to you.');
    await expect(await run('enter')).toHaveText('You are in the Volvo 240.');
    expect(await state(page)).toMatchObject({ inCar: true });
    await expect(await run('exit')).toHaveText('You got out of the Volvo 240.');
    expect(await state(page)).toMatchObject({ inCar: false });
    const setLine = await run('tune set driving.grip 8'); // the tunables (#357)
    await expect(setLine).toHaveText(/^driving\.grip = 8 1\/s \(was [\d.]+\)$/);
    const was = (await setLine.textContent()).match(/was ([\d.]+)/)[1];
    await expect(await run('tune reset driving.grip')).toHaveText(`driving.grip = ${was} 1/s`);
    await expect(await run('stars 2')).toHaveText('Wanted: 2 stars.'); // #356
    expect(await state(page)).toMatchObject({ stars: 2 });
    // a police car sent 200 to 480 m off wails once it is within earshot, and the sirens stop with the chase (#1426)
    await expect.poll(async () => (await state(page)).sound.sirens.wailing, { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(await run('stars 0')).toHaveText('Not wanted.');
    await expect.poll(async () => (await state(page)).sound.sirens.wailing).toBe(0);
    await expect(await run('god')).toHaveText('God mode on.');
    await expect(page.locator('#coords')).toBeHidden(); // #637: the coordinates line, off until asked for
    await expect(await run('coords on')).toHaveText(/^Coordinates on/);
    await expect(page.locator('#coords span')).toHaveText(/^x -?\d+\.\d {2}z -?\d+\.\d {2}[NESW]{1,2} \d+°$/);
    await expect(await run('coords')).toHaveText(/\/play\/\?dev&at=-?\d+\.\d,-?\d+\.\d,-?\d+\.\d\d,\d\.\d\d$/);
    await expect(await run('coords off')).toHaveText('Coordinates off.');
    await expect(page.locator('#coords')).toBeHidden();
    await expect(await run('adopt --help')).toHaveText(
      'adopt <cat>: adopt a new random pet of that kind\nExamples:\n  adopt cat',
    ); // every command answers --help
    await expect((await run('help car')).locator('wbr')).not.toHaveCount(0); // a list of words wraps at its bars
    await expect((await run('a|b')).locator('wbr')).toHaveCount(0); // and no other line does
    expect(await state(page)).toMatchObject({ ownCat: true });
    await expect(page.locator('#pets')).toBeVisible();
    await expect(await run('adopt cat')).toHaveText('You already have a cat, Kisse. Set it free first (P).');
    // the character builder (#18): look opens it over the game, you stand still in it, and the keys change your look
    await run('look');
    await expect(page.locator('#look')).toBeVisible();
    const { x: lookX, z: lookZ } = await state(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyW');
    expect(await state(page)).toMatchObject({ x: lookX, z: lookZ });
    await page.keyboard.press('ArrowUp'); // round the list to the last part, the hat
    await page.keyboard.press('Digit2'); // the cap, tried on
    await expect(page.locator('#look .g-row[aria-pressed="true"] .g-sub')).toHaveText('Cap');
    const savedHat = () => page.evaluate(() => JSON.parse(localStorage.getItem('vrigstad-joyride.look') ?? '{}').hat);
    await page.keyboard.press('Escape'); // leaves without it, as leaving the garage does (#1875)
    await expect(page.locator('#look')).toBeHidden();
    expect(await savedHat()).not.toBe('cap');
    if (!(await state(page)).devcon) await page.keyboard.press('Backquote'); // the console again, if Esc closed it too
    await run('look'); // still on the hat
    await expect(page.locator('#look')).toBeVisible();
    await page.keyboard.press('Digit2');
    await page.keyboard.press('Enter'); // confirms, and closes
    await expect(page.locator('#look')).toBeHidden();
    expect(await savedHat()).toBe('cap'); // kept for the next visit
  });

  test('with ?dev, Tab completes in the console, fps shows frame times and errors, errors clear empties them (and L makes it rain)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    expect(await state(page)).toMatchObject({ devcon: true });
    const run = async line => {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
      return page.locator('#devcon li').last();
    };
    await expect(await run('kr 500')).toHaveText('Wallet: 700 riksdaler.');
    await run('mynt'); // 200 + 500 + 1 000 kr
    await expect(page.locator('#kr')).toHaveText('1 700 riksdaler');
    const line = page.locator('#devcon input');
    await page.keyboard.type('ado');
    await page.keyboard.press('Tab'); // completes the name, keeps focus, and shows how to use the command
    await expect(line).toHaveValue('adopt ');
    await expect(line).toBeFocused();
    await expect(page.locator('#devcon .hint')).toHaveText('adopt <cat>');
    await line.fill('ado cat');
    await line.evaluate(el => el.setSelectionRange(3, 3)); // the caret after "ado": Tab completes there, keeping the rest
    await page.keyboard.press('Tab');
    await expect(line).toHaveValue('adopt cat'); // the space already there, not a second one
    expect(await line.evaluate(el => el.selectionStart)).toBe(6);
    await line.fill('help ');
    const lines = page.locator('#devcon li');
    const before = await lines.count();
    await page.keyboard.press('Tab'); // nothing shared to fill in: the first Tab lists nothing yet
    await expect(lines).toHaveCount(before);
    await page.keyboard.press('Tab'); // the second lists what could follow
    await expect(lines.last()).toHaveText(/^adopt {2}.*god {2}hang-out {2}health {2}help {2}.*kr {2}.*mynt {2}.*stars/);
    await page.keyboard.press('Tab'); // and a third doesn't list it again
    await expect(lines).toHaveCount(before + 1);
    await expect(line).toHaveValue('help ');
    await line.fill('');
    await page.keyboard.press('Tab');
    await page.keyboard.type('x');
    await page.keyboard.press('Backspace'); // typing away and back starts over: the next Tab is a first one again
    await page.keyboard.press('Tab');
    await expect(lines).toHaveCount(before + 1);
    await page.keyboard.press('Tab');
    await expect(lines).toHaveCount(before + 2);
    await line.fill('');
    await expect(page.locator('#debug-stats')).toBeHidden();
    await expect(await run('fps')).toHaveText('Frame times on.'); // #356, from #257
    const { build } = await state(page);
    expect(build).toMatch(/^([0-9a-f]{7,}|unknown)$/);
    await expect(page.locator('#debug-stats')).toContainText(/\d+ fps · worst [\d.]+ ms/);
    await expect(page.locator('#debug-stats')).toContainText(/\d+ calls · \d+k tris/);
    await expect(page.locator('#debug-stats')).toContainText('build ' + build);
    await expect(page.locator('#debug-errors')).toBeEmpty();
    // an error thrown outside the game shows in the red box in dev mode; twice counts up
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++)
        setTimeout(() => {
          throw new Error('smoke test boom');
        });
    });
    await expect(page.locator('#debug-errors')).toContainText(/^2× .*smoke test boom/);
    await expect(await run('errors clear')).toHaveText('Errors cleared.');
    await expect(page.locator('#debug-errors')).toBeEmpty();
    await expect(await run('fps')).toHaveText('Frame times off.');
    expect(await state(page)).toMatchObject({ fps: false });
    await page.keyboard.press('Escape');
    expect(await state(page)).toMatchObject({ devcon: false });
    await page.keyboard.press('KeyL'); // låt det regna: 1 000 kr in the air
    await expect(page.locator('#kr')).toHaveText('700 riksdaler');
    expect((await state(page)).banknotes).toBeGreaterThan(0);
    await page.keyboard.press('KeyL'); // not enough left: nothing is taken
    expect(await state(page)).toMatchObject({ kr: 700 });
  });

  test('with ?dev, the console plays an emote by its name, and walking or E stops it (#296)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/?dev&debug=fps'); // the frame times show from the start, for a phone with no console key
    await pressStart(page);
    expect(await state(page)).toMatchObject({ fps: true });
    await expect(page.locator('#debug-record button').first()).toHaveText('Record 10 s');
    await page.keyboard.press('Backquote');
    await page.keyboard.type('emote dance');
    await page.keyboard.press('Enter');
    await expect(page.locator('#devcon li').last()).toHaveText('Dance.');
    await page.keyboard.press('Escape');
    await frames(page, 30); // a loop: still dancing half a second on
    expect(await state(page)).toMatchObject({ devcon: false, emote: 'dance' });
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).emote).toBeNull();
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Backquote');
    await page.keyboard.type('emote twerk');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    expect(await state(page)).toMatchObject({ emote: 'twerk' });
    await page.keyboard.press('KeyE'); // E stops it at once, whatever else it does
    expect(await state(page)).toMatchObject({ emote: null, inCar: false }); // not by getting into a car (#729)
    // the drops (#30): the pickups macro lays one of each kind in a row along the way you face, the ostkaka first, ahead,
    // and walking takes it (the macro leaves you hurt, so it isn't refused at full health). W walks the camera's way,
    // which can start apart from your body's: a few steps first turn you to it, and `go torget` changes neither
    const from = await state(page);
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => {
        const s = await state(page);
        return Math.hypot(s.x - from.x, s.z - from.z);
      })
      .toBeGreaterThan(1.5);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Backquote');
    await page.keyboard.type('macro pickups');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).drops.lying).toEqual(['health', 'money', 'weapon', 'weapon']);
    await page.keyboard.down('KeyW');
    await expect.poll(async () => (await state(page)).drops.lying).not.toContain('health');
    await page.keyboard.up('KeyW');
    // a slice from your bag heals as one off the ground (#2819): Y eats one, and so does a press in the bag
    await page.keyboard.press('Backquote');
    for (const line of ['give ostkaka 2', 'health 10']) {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyY');
    await expect.poll(async () => (await state(page)).hp).toBeGreaterThanOrEqual(50);
    await page.keyboard.press('KeyI');
    await page.getByRole('button', { name: 'Eat Vrigstads ostkaka × 1' }).click();
    await expect.poll(async () => (await state(page)).hp).toBeGreaterThanOrEqual(90);
    await expect(page.locator('#inventory .caption')).toContainText('+40 health');
    // the last slice took its slot with it: focus stays in the bag
    await expect(page.locator('#inventory :focus')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('a can picked up by Torget is fed to the pantmaskin at Hemköp for a riksdaler (#1608)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // checks only the hook and the menu; keep software WebGL affordable
    const errors = watchErrors(page);
    // started on a can's spot by Torget (CAN_SPOTS[0], src/game/sim/cans.ts) at noon, when Hemköp is open: `cans here`
    // lays one there, and standing on it takes it, so nothing hangs on which way the camera looks. One can only: the
    // machine's spit-back roll has its own seeded stream, which spits none of the first four
    await page.goto(`/play/?dev&at=-3.5,22&cmd=${encodeURIComponent('time hold;time noon;cans here')}`);
    await pressStart(page);
    await expect.poll(async () => (await state(page)).pant.cansCarried).toBe(1);
    const kr = (await state(page)).kr;
    await page.keyboard.press('Backquote');
    await page.keyboard.type('go hemkop'); // in front of the machine, facing it
    await page.keyboard.press('Enter');
    await page.keyboard.type('pant'); // what E runs there; its menu closes the console as it opens
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await state(page)).pant)
      .toMatchObject({ open: true, feeding: false, cansCarried: 0, owedKr: 1 });
    await expect(page.locator('#kmenu')).toBeVisible();
    await page.locator('#kmenu button[data-k="ok"]').click(); // Pantkvitto
    await expect.poll(async () => (await state(page)).kr).toBe(kr + 1);
    expect((await state(page)).pant.owedKr).toBe(0);
    expect(errors).toEqual([]);
  });

  // A test of its own: this one loads the page a second time.
  test('lab on <id> in the console loads the page again with the flag on, where you stood (#501)', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    const run = async line => {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    };
    await run('go skroten'); // away from Torget, so starting where you stood shows
    await expect(page.locator('#devcon li').last()).toHaveText('You are at Skroten.');
    await run('lab');
    await expect(page.locator('#devcon li').last()).toContainText('hello [off]: Hello lab.');
    const here = await state(page);
    await run('lab on hello');
    await page.waitForURL(/\?dev&lab=hello&at=[-\d.,]+$/); // ?dev kept, the flag and the place added
    const there = await state(page);
    expect(there.lab).toEqual(['hello']);
    expect(Math.hypot(there.x - here.x, there.z - here.z)).toBeLessThan(0.5);
    expect(errors).toEqual([]);
  });

  // One boot: that the saved lines come back on the next visit is the storage's rule, unit-tested in macros.test.ts with a stub;
  // here it is enough that they land in the page's own localStorage.
  test('macro add saves console lines to the browser, and macro <name> runs them (#584)', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    const run = async line => {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    };
    await run('macro add away go skroten; stars 0');
    await expect(page.locator('#devcon li').last()).toHaveText('Saved away: 2 lines.');
    expect(await page.evaluate(() => localStorage.getItem('joyride.macros'))).toContain('away'); // STORE_KEY in src/game/macros.ts
    await run('macro away');
    await expect(page.locator('#devcon li').last()).toContainText('You are at Skroten.');
    await expect(page.locator('#devcon li').last()).toContainText('> stars 0');
    expect(errors).toEqual([]);
  });

  test('Bulten, the yard dog, chases you round Skroten with a star, and settles once it is gone', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev&time=12&cycle=off&clouds=off&sunrays=off&veg=low');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    for (const line of ['go skroten', 'stars 1']) {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('Escape');
    const CHASE = 3; // DogMode.CHASE in src/game/yard-dog.ts, which a unit test pins to 3
    await expect.poll(async () => (await state(page)).dog.mode).toBe(CHASE);
    await page.keyboard.press('Backquote');
    await page.keyboard.type('stars 0');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await state(page)).dog.mode).not.toBe(CHASE);
    expect(errors).toEqual([]);
  });

  test('Skroten buys the car you drive onto its ring', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/play/?dev');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    await page.keyboard.type('go skroten'); // onto Skroten's ring (SKROTEN in src/game/places.ts)
    await page.keyboard.press('Enter');
    await expect(page.locator('#devcon li').last()).toHaveText('You are at Skroten.');
    await page.keyboard.type('car volvo240'); // yours, so no star when you get in; parked 3.5 m away, still on the ring
    await page.keyboard.press('Enter');
    await expect(page.locator('#devcon li').last()).toHaveText('Parked a Volvo 240 next to you.');
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyE');
    expect(await state(page)).toMatchObject({ inCar: true, kr: 200 });
    await expect(page.locator('#prompt')).toHaveText('ESell the Volvo 240 at Skroten');
    // a car standing on the ring calls Plåt-Pelle to his post from his work about the yard (#449)
    await expect.poll(async () => (await state(page)).skroten.owner.mode, { timeout: 60_000 }).toBe('serve');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toContainText('800 riksdaler');
    await page.keyboard.press('Digit1');
    await expect(page.locator('#kr')).toHaveText('1 000 riksdaler');
    expect(await state(page)).toMatchObject({ inCar: false, car: null });
    expect(errors).toEqual([]);
  });

  test('the lift opens the garage, where Laga shows on the car before one bill mends and tunes it, and ?lab=garage is ignored', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev&lab=garage');
    await pressStart(page);
    expect((await state(page)).lab).toEqual([]); // the retired flag is no experiment any more
    await page.keyboard.press('Backquote');
    for (const line of ['kr 3000', 'car volvo240']) {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyE');
    expect(await state(page)).toMatchObject({ inCar: true, kr: 3200 });
    await page.keyboard.press('Backquote');
    for (const line of ['go verkstan', 'damage 60']) {
      await page.keyboard.type(line); // in the car, onto the lift, then damaged there
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('#devcon li').last()).toHaveText('Car damage: 60.');
    await page.keyboard.press('Escape');
    const { lift, carAt } = await state(page);
    expect(Math.hypot(carAt.x - lift.x, carAt.z - lift.z)).toBeLessThan(1.85); // on the ring (LIFT_RING_M)
    expect(Math.sin(carAt.h) * lift.inX - Math.cos(carAt.h) * lift.inZ).toBeCloseTo(1); // nose in from the door: the body fits between the posts
    await expect.poll(async () => (await state(page)).carCrack).toBe(2);
    await expect(page.locator('#prompt')).toHaveText('ERepair the Volvo 240 · 240 riksdaler');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#garage')).toBeVisible();
    await expect(page.locator('#garage .g-pelle')).toContainText('tilltufsad');
    await page.keyboard.press('Digit2'); // Laga: the car shows mended before it's paid for
    await expect.poll(async () => (await state(page)).carCrack).toBe(0);
    expect((await state(page)).carDmg).toBe(60);
    await page.keyboard.press('ArrowDown'); // the engine's shelf
    await page.keyboard.press('Digit2'); // Trimma motorn
    await expect(page.locator('#garage .g-bill b')).toHaveText('840 riksdaler');
    await page.keyboard.press('Enter');
    await expect(page.locator('#garage .g-kr')).toHaveText('2 360 riksdaler');
    expect(await state(page)).toMatchObject({
      inCar: true,
      carDmg: 0,
      carCrack: 0,
      carMods: { engine: true, springs: false, body: false },
    });
    await page.keyboard.press('Escape');
    await expect(page.locator('#garage')).toBeHidden();
    expect(errors).toEqual([]);
  });

  // a page load of its own: with the mending above, one test would come near CI's time limit
  test('the garage resprays the car and paints flames on it, and its Kliv ur gets you out', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/?dev');
    await pressStart(page);
    await page.keyboard.press('Backquote');
    for (const line of ['kr 1000', 'car volvo240']) {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyE');
    expect(await state(page)).toMatchObject({ inCar: true, kr: 1200 });
    await page.keyboard.press('Backquote');
    await page.keyboard.type('go verkstan'); // in the car, onto the lift
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#garage')).toBeVisible();
    // a respray in another of its colours, and flames, which only the workshop paints, on one bill
    const { carColor } = await state(page);
    await page.keyboard.press('ArrowRight'); // Lack & dekor, on the paint shelf
    await page.locator('#garage .g-part[aria-pressed="false"]').first().click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown'); // Dekor
    await page.locator('#garage .g-part', { hasText: 'Flammor' }).click();
    await expect(page.locator('#garage .g-bill b')).toHaveText('650 riksdaler');
    await page.locator('#garage [data-act="pay"]').click();
    await expect(page.locator('#garage .g-kr')).toHaveText('550 riksdaler');
    // a horn of its own (#465): picking one on Specialare honks it once, so it's heard before it's paid for
    await page.locator('#garage [role="tab"][data-id="special"]').click();
    await page.locator('#garage .g-row[data-id="horn"]').click();
    await page.locator('#garage .g-part', { hasText: 'Kossan' }).click();
    await expect.poll(async () => (await state(page)).sound.horn).toBe('horn-cow');
    await expect(page.locator('#garage .g-bill b')).toHaveText('350 riksdaler');
    expect((await state(page)).carColor).not.toBe(carColor);
    expect((await state(page)).carDecal).toBe('flames');
    await expect.poll(async () => (await state(page)).activeVehicle?.status).toBe('loaded');
    expect((await state(page)).activeVehicle.decals).toBeGreaterThan(0); // projected onto the model, not only set on the car
    await page.keyboard.press('Escape');
    await expect(page.locator('#garage')).toBeHidden();
    // E on the lift opens the garage again, so its Kliv ur is the way out of the car
    await page.keyboard.press('KeyE');
    await page.locator('#garage [data-act="out"]').click();
    await expect(page.locator('#garage')).toBeHidden();
    expect(await state(page)).toMatchObject({ inCar: false });
    expect(errors).toEqual([]);
  });

  test('Skroten’s gate stops you outside its hours', async ({ page }) => {
    const errors = watchErrors(page);
    // Plåt-Pelle's way into his hut takes 5 s of game time from Start (3 s at his post, then 2.3 m to his door), which software
    // WebGL slows to some 40 s in CI (#2436): a small view draws more frames, he walks while you try the gate, and the wait
    // for him below is sized for a game running at a twelfth of the clock
    await page.setViewportSize({ width: 320, height: 180 });
    // by the road, 2.4 m from the gate (YARD_GATE), with your back to it and looking down: little is in view, which is cheaper
    await page.goto('/play/?dev&at=-443.48,1028.20,2.4785,1.2&time=18&cycle=off&clouds=off&sunrays=off&veg=low');
    await pressStart(page);
    await expect.poll(async () => (await state(page)).skroten).toMatchObject({ open: false, gateClosedShare: 1 });
    // how far into the yard you stand, from the gate's line (m): along INTO in src/game/skroten-yard.ts
    const inYard = async () => {
      const { x, z } = await state(page);
      return (x + 444.96) * -0.6156 + (z - 1026.31) * -0.7881;
    };
    await page.keyboard.down('KeyS');
    await expect.poll(inYard).toBeGreaterThan(-0.8); // up against it
    await frames(page, 15); // far enough to walk a metre or more past it
    await page.keyboard.up('KeyS');
    expect(await inYard()).toBeLessThan(0.3); // and no further
    // and, with you outside the gate, Plåt-Pelle has gone into his hut for the night
    await expect.poll(async () => (await state(page)).skroten.owner.mode, { timeout: 45_000 }).toBe('inside');
    expect(errors).toEqual([]);
  });

  test('Plåt-Pelle sells you a car from his lot, and it is yours to drive', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 640, height: 360 });
    // one load: start 3 m in front of the first car of the front row for sale, (5, 20) in the yard's frame, worked out from the yard's
    // layout (src/game/skroten-yard.ts)
    await page.goto('/play/?dev&at=-459.37,1015.99,0');
    const { forSale: lot, x, z } = await state(page);
    expect(lot.length).toBeGreaterThanOrEqual(7);
    const c = lot.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    expect(Math.hypot(c.x - x, c.z - z)).toBeLessThan(4.4); // in reach: if the yard moved, start next to its new lot
    await pressStart(page);
    await page.keyboard.press('Backquote');
    await page.keyboard.type('kr 5000');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    const { kr } = await state(page);
    await expect(page.locator('#prompt')).toContainText('Buy the ');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toContainText('å den ä din');
    await page.keyboard.press('Digit1');
    expect(await state(page)).toMatchObject({ kr: kr - c.kr, inCar: false, stars: 0 });
    await expect(page.locator('#prompt')).toContainText('Get in the ');
    await page.keyboard.press('KeyE');
    expect(await state(page)).toMatchObject({ inCar: true, stars: 0 });
    expect(errors).toEqual([]);
  });
});

// The real pointer lock is unreliable headless, so these fake it: requestPointerLock / exitPointerLock set a fake
// pointerLockElement and fire pointerlockchange, and moves are dispatched with exact movementX, so the yaw change is exact.
test.describe('game with the pointer locked (faked)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let el = null;
      const changed = () => setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')));
      Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => el });
      HTMLCanvasElement.prototype.requestPointerLock = function () {
        el = this;
        changed();
        return Promise.resolve();
      };
      Document.prototype.exitPointerLock = () => {
        el = null;
        changed();
      };
    });
  });

  const isLocked = page => page.evaluate(() => document.pointerLockElement === document.getElementById('gl'));
  // Dispatches pointer events on the canvas; returns how much the camera yaw changed.
  const turn = (page, events) =>
    page.evaluate(evs => {
      const c = document.getElementById('gl'),
        y0 = window.__joyride.state().yaw;
      for (const [type, init] of evs)
        c.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, ...init }));
      return window.__joyride.state().yaw - y0;
    }, events);

  test('a mouse Start locks the pointer, the mouse turns the camera with no button held, and a touch drag meanwhile turns at drag speed', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/play/');
    await pressStart(page);
    await expect.poll(() => isLocked(page)).toBe(true);
    const d = await turn(page, [['pointermove', { pointerId: 1, pointerType: 'mouse', movementX: 50 }]]);
    expect(d).toBeCloseTo(50 * 0.4 * 0.006, 5); // LOCK_K and the look rate in src/game/main.ts

    const touch = { pointerId: 7, pointerType: 'touch' };
    const dTouch = await turn(page, [
      ['pointerdown', { ...touch, clientX: 300, clientY: 300 }],
      ['pointermove', { pointerId: 1, pointerType: 'mouse', movementX: 0, clientX: 640, clientY: 360 }], // a locked mouse move in between
      ['pointermove', { ...touch, clientX: 400, clientY: 300, movementX: 100 }],
      ['pointerup', { ...touch, clientX: 400, clientY: 300 }],
    ]);
    expect(dTouch).toBeCloseTo(100 * 0.006, 5);
    expect(await isLocked(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('?mode=build opens build mode at Start for any player, with no Save', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 }); // keep software WebGL affordable
    const errors = watchErrors(page);
    await page.goto('/play/?mode=build'); // no ?dev: a mode is for every player (#1516)
    await pressStart(page);
    await expect(page.locator('#build-panel')).toBeVisible();
    await expect(page.locator('#bp-save')).toBeHidden(); // saving is for pnpm run dev only
    expect(errors).toEqual([]);
  });

  test('the kiosk menu frees the cursor, a click beside it keeps it free, and closing it locks again', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(KIOSK_LUCKA_URL);
    await pressStart(page);
    await expect.poll(() => isLocked(page)).toBe(true);

    await expect.poll(async () => page.locator('#prompt').textContent()).toBe('EShop at the kiosk');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#kmenu')).toBeVisible();
    expect(await isLocked(page)).toBe(false);

    await page.mouse.click(20, 300); // on the game, beside the menu
    await expect(page.locator('#kmenu')).toBeVisible();
    expect(await isLocked(page)).toBe(false);

    await page.keyboard.press('Escape');
    await expect(page.locator('#kmenu')).toBeHidden();
    expect(await isLocked(page)).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('game (WebGL context loss)', () => {
  // #69: a lost context shows a message instead of a frozen canvas, and a restored one reloads the page
  test('a lost WebGL context shows a message, and a restored one reloads', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/play/');
    await expectWebGL(page);
    // the renderer makes the canvas's context and listens for its loss once it has started: a context this test made
    // and lost before that would be one nobody listens to. Software WebGL has no WebGPU, so this is the WebGL 2
    // fallback, whose lost context waits for its restore; a lost WebGPU device reloads the page instead
    await expect
      .poll(() => page.evaluate(() => window.__joyride?.state().webgpu ?? null), { timeout: 60_000 })
      .toBe('webgl2');
    await page.evaluate(() => {
      window.__lostContextMarker = true;
      const gl =
        document.getElementById('gl').getContext('webgl2') || document.getElementById('gl').getContext('webgl');
      window.__loseContext = gl.getExtension('WEBGL_lose_context');
      window.__loseContext.loseContext();
    });
    await expect(page.locator('#fail')).toBeVisible();
    await expect(page.locator('#fail')).toContainText('graphics were interrupted');
    await expect(page.locator('#ui')).toBeHidden(); // #ui paints over #fail, so it has to go
    await expect(page.locator('#intro')).toBeHidden(); // so does the start card, which is up when this test loses the context
    // Esc can't open the pause menu before Start, so open it by hand: what opens after the loss must stay hidden
    await page.evaluate(() => {
      document.getElementById('pause').hidden = false;
    });
    await expect(page.locator('#pause')).toBeHidden();
    const reloaded = page.waitForEvent('load');
    await page.evaluate(() => window.__loseContext.restoreContext());
    await reloaded;
    await expect(page.locator('#fail')).toBeHidden();
    expect(await page.evaluate(() => window.__lostContextMarker)).toBeUndefined();
  });
});

test.describe('map (play/map.html)', () => {
  test('loads with no console errors and draws the map with the WebGPU renderer', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    // the renderer says what it draws on (its WebGL 2 fallback in CI's software rendering)
    const drawsOn = page.waitForEvent('console', m =>
      /^WebGPU renderer draws the map on (webgpu|webgl2)\b/.test(m.text()),
    );
    await page.goto('/play/map.html');
    const drewOn = (await drawsOn).text();
    await expectWebGL(page);
    // A place label only gets a screen position once a frame has been drawn with the camera.
    await expect(page.locator('#labels .lbl', { hasText: /^Torget$/ })).toHaveAttribute('style', /translate/);
    await page.screenshot({ path: testInfo.outputPath('map.png') });
    expect(errors).toEqual([]);
    // a lost context shows the message alone, as in the game (#823), and a restored one reloads the map. Checked after
    // the errors above: three logs a console error of its own when it loses the context. Only the WebGL 2 fallback's
    // context can be lost by hand, as the game's test does; a lost WebGPU device reloads the page instead
    expect(drewOn).toMatch(/ on webgl2\b/);
    await page.evaluate(() => {
      window.__lostContextMarker = true;
      window.__loseContext = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.__loseContext.loseContext();
    });
    await expect(page.locator('#fail')).toContainText('graphics were interrupted');
    await expect(page.locator('#ui')).toBeHidden();
    await expect(page.locator('#labels')).toBeHidden(); // the place labels would float over the message
    const reloaded = page.waitForEvent('load');
    await page.evaluate(() => window.__loseContext.restoreContext());
    await reloaded;
    await expect(page.locator('#fail')).toBeHidden();
    expect(await page.evaluate(() => window.__lostContextMarker)).toBeUndefined();
  });

  // the wiki's place pages embed the map this way: a small frame over Slättsjön, with only the map and its credit
  test('embeds focused on a place, without its tools', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = watchErrors(page);
    await page.goto('/play/map.html?focus=-433,-835&embed');
    await expectWebGL(page);
    // the label gets its translate once a frame is drawn; focused on the lake, the label sits near the frame's middle,
    // where the overview would put it off to the upper left
    const lake = page.locator('#labels .lbl', { hasText: /^Slättsjön$/ });
    await expect(lake).toHaveAttribute('style', /translate/);
    // a label that collides with another keeps its old translate but is hidden, and would have no box
    await expect(lake).toBeVisible();
    const box = await lake.boundingBox();
    expect(Math.abs(box.x + box.width / 2 - 320)).toBeLessThan(120);
    expect(Math.abs(box.y + box.height / 2 - 180)).toBeLessThan(90);
    for (const id of ['#title', '#tools .btns', '#legend']) await expect(page.locator(id)).toBeHidden();
    for (const id of ['#north', '#credit']) await expect(page.locator(id)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// the page stops at its first import, so nothing is drawn
test('a page whose code a newer deploy took away reloads once for that deploy', async ({ page }) => {
  let newest = 'newer',
    loads = 0,
    failed = 0;
  page.on('load', () => loads++);
  page.on('console', m => m.text().includes('dynamically imported module') && failed++);
  await page.route('**/_app/version.json', route => route.fulfill({ json: { version: newest } }));
  await page.route('**/_app/immutable/chunks/*.js', async route => {
    const response = await route.fetch();
    if ((await response.text()).includes('__joyride')) await route.fulfill({ status: 404 });
    else await route.fulfill({ response });
  });
  await page.goto('/play/');
  await expect.poll(() => failed).toBe(2); // the reload finds the file missing too, as when the old page is still cached
  await page.evaluate(() => fetch('/_app/version.json').then(r => r.json())); // the page has had its answer by now
  expect(loads).toBe(2);
  newest = 'newest';
  await page.reload();
  await expect.poll(() => failed).toBe(4); // a deploy later: once more
  await page.evaluate(() => fetch('/_app/version.json').then(r => r.json()));
  expect(loads).toBe(4);
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // a chunk may still be on its way, and its route fails once the page closes
});
