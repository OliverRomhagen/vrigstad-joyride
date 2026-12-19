import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '#world/three-legacy';

// the render code it reaches can draw a blob shadow on a canvas as it loads: one whose 2D context draws nothing
let Afterimage: typeof import('#game/render/afterimage').Afterimage;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ Afterimage } = await import('#game/render/afterimage'));
});

const STEP_S = 1 / 60;

/** Leaves an afterimage of a one-box model for `seconds` and returns, step by step, whether it shows. */
function shownBySteps(calm: boolean, seconds: number) {
  const scene = new THREE.Scene(),
    source = new THREE.Group();
  source.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  const after = new Afterimage({ scene, source, calmMotion: { matches: calm } });
  after.leave(seconds);
  const ghost = scene.children.at(-1) as THREE.Object3D,
    shown: boolean[] = [];
  for (let t = 0; t < seconds - STEP_S / 2; t += STEP_S) {
    after.update(STEP_S);
    shown.push(ghost.visible);
  }
  return shown;
}

describe('Afterimage (#1542)', () => {
  it('flickers out in its last half no more than three times a second', () => {
    const seconds = 2,
      shown = shownBySteps(false, seconds);
    let flashes = 0;
    for (let i = 1; i < shown.length; i++) if (shown[i] && !shown[i - 1]) flashes++;
    expect(flashes).toBeGreaterThan(0); // it does flicker
    expect(flashes / (seconds / 2)).toBeLessThanOrEqual(3);
  });

  it('only fades with less motion asked for: shown every step until it is gone', () => {
    const shown = shownBySteps(true, 2);
    expect(shown.slice(0, -1).every(Boolean)).toBe(true);
  });

  it('shows none when left for 0 s, also after one that was showing', () => {
    const scene = new THREE.Scene(),
      source = new THREE.Group();
    source.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
    const after = new Afterimage({ scene, source, calmMotion: { matches: false } });
    after.leave(0);
    after.update(STEP_S);
    expect(scene.children.some(o => o.visible)).toBe(false);
    after.leave(2);
    after.leave(0);
    after.update(STEP_S);
    expect(scene.children.some(o => o.visible)).toBe(false);
  });
});
