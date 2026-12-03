import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Npc, PersonMesh } from '#game/pedestrians';
import { PedestrianMeshes } from '#game/render/pedestrian-meshes';
import { Smoothing } from '#game/render/smoothing';

// a person at (x, 0) facing north, with a model of their own; the ground rises 1 m for each 10 m east
const person = (x = 0): Npc =>
  ({
    x,
    z: 0,
    h: 0,
    phase: 0,
    mesh: Object.assign(new THREE.Group(), { legs: [new THREE.Object3D(), new THREE.Object3D()] }) as PersonMesh,
  }) as Npc;
const slope = (x: number) => x / 10;

function setUp(...npcs: Npc[]) {
  const smoothing = new Smoothing(),
    meshes = new PedestrianMeshes({ groundAt: slope, crowd: { npcs } });
  // draws a frame `alpha` of the way from the last step to the next, as the loop does
  const draw = (alpha: number) => meshes.update((n, out) => smoothing.between(n, alpha, out));
  return { smoothing, draw };
}

describe('drawing the pedestrians', () => {
  it('draws a walker that far between where they were before the last step and where they are, on the ground', () => {
    const n = person(),
      { smoothing, draw } = setUp(n);
    draw(0); // drawn once: their first frame is where they are
    smoothing.remember([n]);
    n.x = 2; // one step: 2 m east, turning to face east
    n.h = Math.PI / 2;
    draw(0.5);
    expect(n.mesh.position.x).toBeCloseTo(1, 6);
    expect(n.mesh.position.y).toBeCloseTo(0.1, 6); // the ground where they're drawn, not where they are
    expect(n.mesh.rotation.y).toBeCloseTo(-Math.PI / 4, 6);
    draw(1);
    expect(n.mesh.position.x).toBeCloseTo(2, 6);
  });

  it('swings their legs opposite ways by where they are in their stride', () => {
    const n = person(),
      { draw } = setUp(n);
    n.phase = Math.PI / 2; // the top of a stride
    draw(0);
    expect(n.mesh.legs[0].rotation.x).toBeCloseTo(0.6, 6);
    expect(n.mesh.legs[1].rotation.x).toBeCloseTo(-0.6, 6);
  });

  it('draws someone who got up between two steps where they stand, once their place from before they fell is forgotten', () => {
    const n = person(),
      { smoothing, draw } = setUp(n);
    smoothing.remember([n]); // the step they were hit in
    n.down = true;
    smoothing.forget(n); // the loop forgets everyone down before each step
    n.x = 4; // their ragdoll tumbled 4 m, and they get up there in a frame between two steps
    n.down = false;
    draw(0.5);
    expect(n.mesh.position.x).toBeCloseTo(4, 6);
  });

  it('looks up the ground only when someone has moved, and keeps it under whatever lifts the model', () => {
    const n = person(3),
      calls: number[] = [],
      meshes = new PedestrianMeshes({
        groundAt: x => {
          calls.push(x);
          return slope(x);
        },
        crowd: { npcs: [n] },
      }),
      draw = () => meshes.update((p, out) => Object.assign(out, { x: p.x, z: p.z, h: p.h }));
    draw();
    n.mesh.position.y = 5; // a hop, set over the drawing
    draw(); // standing still
    expect(calls).toEqual([3]);
    expect(n.mesh.position.y).toBeCloseTo(0.3, 6); // back on the ground, not left at the hop
    n.x = 4;
    draw();
    expect(calls).toEqual([3, 4]);
    expect(n.mesh.position.y).toBeCloseTo(0.4, 6);
  });

  it('leaves someone knocked down to the ragdolls', () => {
    const n = person(5),
      { draw } = setUp(n);
    n.down = true;
    n.mesh.position.set(9, 9, 9); // where their ragdoll has them
    draw(0.5);
    expect(n.mesh.position.toArray()).toEqual([9, 9, 9]);
  });
});
