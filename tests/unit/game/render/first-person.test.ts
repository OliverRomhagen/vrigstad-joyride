import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ZOOM_MIN } from '#game/render/camera-rig';
import { FirstPerson } from '#game/render/first-person';
import { newGameState, newViewState } from '#game/state';

// on foot, with the camera at its closest, zoomed in once more: in first person
function inFirstPerson() {
  const view = newViewState(0, 0.3);
  view.zoom = ZOOM_MIN;
  const fp = new FirstPerson({
    camera: new THREE.PerspectiveCamera(),
    game: { ...newGameState(), started: true, inCar: false },
    view,
    player: { y: 0, mesh: new THREE.Object3D() },
    groundAt: () => 0,
    inside: false,
    showroom: false,
  });
  fp.zoom(0.9);
  return fp;
}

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
});
