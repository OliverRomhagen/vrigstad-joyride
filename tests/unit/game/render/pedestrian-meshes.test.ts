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
    groundLookups: number[] = [],
    meshes = new PedestrianMeshes({
      groundAt: x => {
        groundLookups.push(x);
        return slope(x);
      },
      crowd: { npcs },
    });
  // before a step, as the loop does
  const remember = () => {
    smoothing.remember(npcs);
    meshes.remember();
  };
  // draws a frame `alpha` of the way from the last step to the next, as the loop does
  const draw = (alpha: number) => meshes.update((n, out) => smoothing.between(n, alpha, out), alpha);
  return { smoothing, meshes, remember, draw, groundLookups };
}

describe('drawing the pedestrians', () => {
  it('draws a walker that far between where they were before the last step and where they are, on the ground', () => {
    const n = person(),
      { remember, draw } = setUp(n);
    draw(0); // drawn once: their first frame is where they are
    remember();
    n.x = 2; // one step: 2 m east, turning to face east
    n.h = Math.PI / 2;
    draw(0.5);
    expect(n.mesh.position.x).toBeCloseTo(1, 6);
    expect(n.mesh.position.y).toBeCloseTo(0.1, 6); // between the ground under them before the step and after it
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
      { smoothing, remember, draw } = setUp(n);
    remember(); // the step they were hit in
    n.down = true;
    smoothing.forget(n); // the loop forgets everyone down before each step
    n.x = 4; // their ragdoll tumbled 4 m, and they get up there in a frame between two steps
    n.down = false;
    draw(0.5);
    expect(n.mesh.position.x).toBeCloseTo(4, 6);
    expect(n.mesh.position.y).toBeCloseTo(0.4, 6); // on the ground where they got up, not between there and where they fell
  });

  it('looks up the ground once a step for a walker, however many frames are drawn between, and never for someone standing', () => {
    const n = person(3),
      { remember, draw, groundLookups } = setUp(n);
    draw(0);
    expect(groundLookups).toEqual([3]);
    for (const alpha of [0.4, 0.8]) draw(alpha); // standing still, two frames
    expect(groundLookups).toEqual([3]);
    remember();
    n.x = 4; // a step
    for (const alpha of [0, 0.4, 0.8]) draw(alpha); // three frames before the next, as on a 144 Hz screen
    expect(groundLookups).toEqual([3, 4]);
    remember();
    n.x = 5;
    remember(); // two steps in one frame, as below 60 frames a second
    n.x = 6;
    draw(0.5);
    expect(groundLookups).toEqual([3, 4, 5, 6]);
    expect(n.mesh.position.y).toBeCloseTo(0.55, 6); // halfway between the ground at 5 m and at 6 m
  });

  it('sets the model back on the ground under whatever lifted it', () => {
    const n = person(3),
      { draw } = setUp(n);
    draw(0);
    n.mesh.position.y = 5; // a hop, set over the drawing
    draw(0.5); // standing still
    expect(n.mesh.position.y).toBeCloseTo(0.3, 6);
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
