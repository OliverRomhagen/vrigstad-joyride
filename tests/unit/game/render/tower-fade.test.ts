// The diving tower fades while it stands between the camera and you (#2775): eased to 15%, back to its own solid
// material once nothing hides you, and never while you're in a car.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { towerFade } from '#game/render/tower-fade';

const camera = new THREE.Vector3(0, 2, 0);
const feet = new THREE.Vector3(0, 0, 5);
const make = (hidden: { now: boolean }) => {
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true }),
    mesh = new THREE.Mesh(new THREE.BoxGeometry(), solid);
  return { mesh, solid, fade: towerFade(mesh, () => hidden.now) };
};
const run = (fade: ReturnType<typeof towerFade>, at: THREE.Vector3 | null, s: number) => {
  for (let t = 0; t < s; t += 1 / 60) fade(camera, at, 1 / 60);
};

describe('towerFade', () => {
  it('eases the tower to 15% while it hides you, drawn see-through', () => {
    const hidden = { now: true },
      { mesh, solid, fade } = make(hidden);
    fade(camera, feet, 1 / 60);
    const m = mesh.material as THREE.MeshLambertMaterial;
    expect(m).not.toBe(solid);
    expect(m.transparent).toBe(true);
    expect(m.opacity).toBeGreaterThan(0.8); // eased, not at once
    run(fade, feet, 1);
    expect((mesh.material as THREE.Material).opacity).toBe(0.15);
  });

  it('gives the tower back its own solid material once nothing hides you', () => {
    const hidden = { now: true },
      { mesh, solid, fade } = make(hidden);
    run(fade, feet, 1);
    hidden.now = false;
    run(fade, feet, 1);
    expect(mesh.material).toBe(solid);
    expect(solid.transparent).toBe(false);
  });

  it('turns solid at once given an endless step, as build mode asks while the game is paused', () => {
    const hidden = { now: true },
      { mesh, solid, fade } = make(hidden);
    run(fade, feet, 1);
    fade(camera, null, Infinity);
    expect(mesh.material).toBe(solid);
  });

  it('never fades the tower while you are in a car', () => {
    const { mesh, solid, fade } = make({ now: true });
    run(fade, null, 1);
    expect(mesh.material).toBe(solid);
  });
});
