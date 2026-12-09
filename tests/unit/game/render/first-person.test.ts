import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { EYE_M, ZOOM_MAX, ZOOM_MIN } from '#game/render/camera-rig';
import { FirstPerson } from '#game/render/first-person';
import { newGameState, newViewState } from '#game/state';

// on foot, with the camera at its closest, zoomed in once more: in first person
function inFirstPerson() {
  return withGame().fp;
}

function withGame(jolt = { x: 0, y: 0, z: 0 }) {
  const view = newViewState(0, 0.3);
  view.zoom = ZOOM_MIN;
  const game = { ...newGameState(), started: true, inCar: false };
  const camera = new THREE.PerspectiveCamera();
  const fp = new FirstPerson({
    camera,
    game,
    view,
    player: { mesh: new THREE.Object3D() },
    bodyY: 2,
    jolt,
    inside: false,
    showroom: false,
  });
  fp.zoom(0.9);
  return { fp, game, view, camera };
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
    game.inCar = true;
    expect(c.execute('first-person on')).toMatchObject({ ok: false, code: 'not-on-foot' });
    expect(fp.on).toBe(false);
  });

  it('switches off with a bare first-person in a car, so you step out behind yourself', () => {
    const { fp, game } = withGame();
    const c = new Commands();
    fp.registerCommands(c);
    game.inCar = true;
    expect(c.execute('first-person')).toMatchObject({ ok: true });
    game.inCar = false;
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

  it('forgets a pinch from before a car once you are back on foot', () => {
    const { fp, game } = withGame();
    fp.zoom(1.04);
    game.inCar = true;
    fp.update();
    game.inCar = false;
    fp.update();
    fp.zoom(1.02);
    expect(fp.on).toBe(true);
  });
});
