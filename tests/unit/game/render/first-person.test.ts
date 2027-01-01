import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { EYE_ABOVE_WATER_M, EYE_M, ZOOM_MAX, ZOOM_MIN } from '#game/render/camera-rig';
import { FIRST_PERSON_REFUSAL, FirstPerson } from '#game/render/first-person';
import { newGameState, newViewState } from '#game/state';
import { ridden } from '../ridden';

// on foot, with the camera at its closest, zoomed in once more: in first person
function inFirstPerson() {
  return withGame().fp;
}

function withGame(jolt = { x: 0, y: 0, z: 0 }, world = { bodyY: 2, waterY: -Infinity }, builder = { isOpen: false }) {
  const view = newViewState(0, 0.3);
  view.zoom = ZOOM_MIN;
  const game = { ...newGameState(), started: true };
  const camera = new THREE.PerspectiveCamera(58, 1, 0.8); // as the game's (stage.ts): its near is further out than first person's
  // a body with a gun in its hand, and the blob shadow under it
  const blob = new THREE.Object3D(),
    arm = new THREE.Object3D(),
    gun = new THREE.Object3D();
  arm.add(gun);
  const player = { mesh: Object.assign(new THREE.Object3D(), { blob }) };
  player.mesh.add(blob, arm);
  const shadowCamera = new THREE.OrthographicCamera();
  const fp = new FirstPerson({
    camera,
    game,
    view,
    player,
    feet: player.mesh.position, // the feet under the body, as standing
    shadowCamera,
    get bodyY() {
      return world.bodyY;
    },
    jolt,
    inside: false,
    showroom: false,
    get posing() {
      return builder.isOpen;
    },
    waterLevelAt: () => world.waterY,
  });
  fp.zoom(0.9);
  return { fp, game, view, camera, player, arm, gun, shadowCamera };
}

describe('FirstPerson.update', () => {
  it('puts the eye on the body as drawn, and shakes with the game camera', () => {
    const jolt = { x: 0, y: 0, z: 0 },
      { fp, camera } = withGame(jolt);
    fp.update();
    expect(camera.position.y).toBeCloseTo(2 + EYE_M);
    const turned = camera.quaternion.clone();
    jolt.x = 0.1;
    jolt.y = -0.05;
    fp.update();
    expect(camera.quaternion.angleTo(turned)).toBeCloseTo(0); // the view jolts, it doesn't turn
    expect(camera.position.x).toBeCloseTo(0.1);
    expect(camera.position.y).toBeCloseTo(2 + EYE_M - 0.05);
  });

  it('goes down with you as you wade, but never under the water', () => {
    // the ground at 2 m, the lake's surface 1.2 m over it, your feet drawn 0.95 m under the ground (loop.ts)
    const world = { bodyY: 2, waterY: -Infinity },
      { fp, camera } = withGame(undefined, world);
    fp.update();
    expect(camera.position.y).toBeCloseTo(2 + EYE_M); // dry
    world.waterY = 3.2;
    world.bodyY = 2 - 0.95;
    fp.update();
    expect(camera.position.y).toBeCloseTo(3.2 + EYE_ABOVE_WATER_M); // the body's eye would be at 2.65, under the surface
    world.waterY = 2.1; // shallow, at the shore
    fp.update();
    expect(camera.position.y).toBeCloseTo(2 - 0.95 + EYE_M); // above it anyway: with the body
  });

  it('takes your body out of the view but not out of the sun, and leaves the blob under you', () => {
    const { fp, player, gun, shadowCamera, camera } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    fp.update();
    expect(player.mesh.visible).toBe(true);
    expect(gun.layers.test(camera.layers)).toBe(false);
    expect(gun.layers.test(shadowCamera.layers)).toBe(true);
    expect(player.mesh.blob.layers.test(camera.layers)).toBe(true);
    c.execute('first-person off');
    fp.update();
    expect(gun.layers.test(camera.layers)).toBe(true);
    expect(shadowCamera.layers.mask).toBe(1); // layer 0 alone: three draws the shadow with the game camera's layers
  });

  it('takes a gun put in your hand in first person out of the view too', () => {
    const { fp, arm, camera, shadowCamera } = withGame();
    fp.update();
    const late = new THREE.Object3D();
    arm.add(late);
    fp.update();
    expect(late.layers.test(camera.layers)).toBe(false);
    expect(late.layers.test(shadowCamera.layers)).toBe(true);
  });

  it('puts your body back in the view as you get into a car', () => {
    const { fp, game, gun, camera, shadowCamera } = withGame();
    fp.update();
    game.ride = ridden();
    fp.update();
    expect(gun.layers.test(camera.layers)).toBe(true);
    expect(shadowCamera.layers.mask).toBe(1);
  });

  it('leaves the driver view its near plane getting in, and puts the game one back stepping out behind you', () => {
    const { fp, game, camera } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    const near = camera.near;
    fp.update();
    expect(camera.near).toBeLessThan(near);
    const eyes = camera.near;
    // getting in: the driver's view (cockpit.ts) runs first, keeps first person's near and sets its own
    game.ride = ridden();
    camera.near = 0.05;
    fp.update();
    expect(camera.near).toBe(0.05);
    c.execute('first-person'); // off, in the car
    // stepping out: the driver's view hands first person's near back, then this runs
    game.ride = null;
    camera.near = eyes;
    fp.update();
    expect(camera.near).toBe(near);
  });
});

describe('FirstPerson.zoom', () => {
  it('stays on through a pinch whose fingers jitter a hair outward and back', () => {
    const fp = inFirstPerson();
    expect(fp.on).toBe(true);
    for (let i = 0; i < 20; i++) {
      fp.zoom(1.01);
      fp.zoom(0.99);
    }
    expect(fp.on).toBe(true);
  });

  it('stays out through a jittery pinch at the closest camera, and comes in once small steps in add up', () => {
    const { fp } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    c.execute('first-person off'); // the camera at its closest
    for (let i = 0; i < 20; i++) {
      fp.zoom(0.99);
      fp.zoom(1.01);
    }
    expect(fp.on).toBe(false);
    for (let i = 0; i < 4; i++) fp.zoom(0.99);
    expect(fp.on).toBe(false);
    fp.zoom(0.99);
    expect(fp.on).toBe(true);
  });

  it('adds up a pinch in across frames, one small step a frame', () => {
    const { fp } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    c.execute('first-person off'); // the camera at its closest
    for (let i = 0; i < 5 && !fp.on; i++) {
      fp.zoom(0.99);
      fp.update();
    }
    expect(fp.on).toBe(true);
  });

  it('comes in on one wheel notch in at the closest camera', () => {
    const { fp } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    c.execute('first-person off');
    expect(fp.zoom(Math.exp(-100 * 0.0015))).toBe(true); // a notch is about 100 px of wheel (input.ts)
    expect(fp.on).toBe(true);
  });

  it('leaves on one wheel notch out', () => {
    const fp = inFirstPerson();
    fp.zoom(Math.exp(100 * 0.0015)); // a notch is about 100 px of wheel (input.ts)
    expect(fp.on).toBe(false);
  });

  it('leaves once small steps out add up, as a slow trackpad pinch sends', () => {
    const fp = inFirstPerson();
    for (let i = 0; i < 4; i++) fp.zoom(1.01);
    expect(fp.on).toBe(true);
    fp.zoom(1.02);
    expect(fp.on).toBe(false);
  });

  it('stays out through a jitter back in just after leaving', () => {
    const { fp, view } = withGame();
    fp.zoom(1.06);
    expect(view.zoom).toBeCloseTo(ZOOM_MIN * 1.06);
    fp.zoom(0.99);
    expect(fp.on).toBe(false);
  });

  it('leaves through first-person off, and comes back with first-person on, the camera at its closest', () => {
    const { fp, view } = withGame();
    const c = new Commands();
    fp.registerCommands(c);
    expect(c.execute('first-person off')).toMatchObject({ ok: true });
    expect(fp.on).toBe(false);
    view.zoom = 1.4;
    expect(c.execute('first-person on')).toMatchObject({ ok: true });
    expect(fp.on).toBe(true);
    expect(view.zoom).toBe(ZOOM_MIN);
    c.execute('first-person');
    expect(fp.on).toBe(false);
  });

  it('refuses first-person on in a car', () => {
    const { fp, game } = withGame();
    const c = new Commands();
    fp.registerCommands(c);
    c.execute('first-person off');
    game.ride = ridden();
    expect(c.execute('first-person on')).toMatchObject({ ok: false, code: FIRST_PERSON_REFUSAL.NOT_ON_FOOT });
    expect(fp.on).toBe(false);
  });

  it('switches off with a bare first-person in a car, so you step out behind yourself', () => {
    const { fp, game } = withGame();
    const c = new Commands();
    fp.registerCommands(c);
    game.ride = ridden();
    expect(c.execute('first-person')).toMatchObject({ ok: true });
    game.ride = null;
    expect(fp.on).toBe(false);
  });

  it('keeps the view tilted on first-person on while already there', () => {
    const { fp } = withGame();
    const c = new Commands();
    fp.registerCommands(c);
    fp.look(0, -100);
    const pitch = fp.pitch;
    c.execute('first-person on');
    expect(fp.pitch).toBe(pitch);
    expect(pitch).not.toBe(0);
  });

  it('leaves the camera no further out than its furthest after one big step out', () => {
    const { fp, view } = withGame();
    fp.zoom(Math.exp(900 * 0.0015)); // a fast wheel spin of 900 px in one event
    expect(fp.on).toBe(false);
    expect(view.zoom).toBe(ZOOM_MAX);
  });

  it('shows your body while the character builder is open, and zooms the camera instead', () => {
    const builder = { isOpen: false },
      { fp, view } = withGame(undefined, undefined, builder);
    expect(fp.on).toBe(true);
    builder.isOpen = true; // the builder frames your front: first person would hide what you are dressing
    expect(fp.on).toBe(false);
    expect(fp.zoom(0.5)).toBe(false); // the wheel goes to the camera
    expect(view.zoom).toBe(ZOOM_MIN);
  });

  it('looks level again when you step out of a car', () => {
    const { fp, game } = withGame();
    fp.look(0, 100);
    expect(fp.pitch).not.toBe(0);
    game.ride = ridden();
    fp.update();
    game.ride = null;
    fp.update();
    expect(fp.on).toBe(true);
    expect(fp.pitch).toBe(0);
  });

  it('forgets a pinch from before a car once you are back on foot', () => {
    const { fp, game } = withGame();
    fp.zoom(1.04);
    game.ride = ridden();
    fp.update();
    game.ride = null;
    fp.update();
    fp.zoom(1.02);
    expect(fp.on).toBe(true);
  });

  it('forgets a pinch in from before a car, whose zooms the driver view took', () => {
    const { fp, game } = withGame(),
      c = new Commands();
    fp.registerCommands(c);
    c.execute('first-person off'); // the camera at its closest
    fp.zoom(0.96); // most of the way in
    game.ride = ridden();
    fp.update(); // in the car, the driver view takes the zooms, so first person sees none
    game.ride = null;
    fp.update();
    fp.zoom(0.99);
    expect(fp.on).toBe(false);
  });
});
