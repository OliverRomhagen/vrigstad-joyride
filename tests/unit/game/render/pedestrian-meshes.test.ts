import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Npc } from '#game/pedestrians';
import type { CrowdPose, InstancedCrowd } from '#game/render/instanced-crowd';
import { PedestrianMeshes, type PersonMesh } from '#game/render/pedestrian-meshes';
import { Smoothing } from '#game/render/smoothing';

// a person at (x, 0) facing north; the ground rises 1 m for each 10 m east
const person = (x = 0): Npc =>
  ({ x, z: 0, h: 0, phase: 0, scale: 1, look: { shirt: '#b5463a', pants: '#3a3a3a', hair: '#5a4632' } }) as Npc;
const model = (): PersonMesh =>
  Object.assign(new THREE.Group(), { legs: [new THREE.Object3D(), new THREE.Object3D()] });
const slope = (x: number) => x / 10;

function setUp(...npcs: Npc[]) {
  const smoothing = new Smoothing(),
    groundLookups: number[] = [],
    scene = new THREE.Scene(),
    made: string[] = [],
    meshes = new PedestrianMeshes({
      scene,
      personParts: shirt => {
        made.push(shirt);
        return model();
      },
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
  // the model a person is drawn with, once they have been
  const mesh = (n: Npc) => meshes.meshOf(n) as PersonMesh;
  return { smoothing, meshes, remember, draw, groundLookups, scene, made, mesh, npcs };
}

describe('drawing the pedestrians', () => {
  it('draws a walker that far between where they were before the last step and where they are, on the ground', () => {
    const n = person(),
      { remember, draw, mesh } = setUp(n);
    draw(0); // drawn once: their first frame is where they are
    remember();
    n.x = 2; // one step: 2 m east, turning to face east
    n.h = Math.PI / 2;
    draw(0.5);
    expect(mesh(n).position.x).toBeCloseTo(1, 6);
    expect(mesh(n).position.y).toBeCloseTo(0.1, 6); // between the ground under them before the step and after it
    expect(mesh(n).rotation.y).toBeCloseTo(-Math.PI / 4, 6);
    draw(1);
    expect(mesh(n).position.x).toBeCloseTo(2, 6);
  });

  it('swings their legs opposite ways by where they are in their stride', () => {
    const n = person(),
      { draw, mesh } = setUp(n);
    n.phase = Math.PI / 2; // the top of a stride
    draw(0);
    expect(mesh(n).legs[0].rotation.x).toBeCloseTo(0.6, 6);
    expect(mesh(n).legs[1].rotation.x).toBeCloseTo(-0.6, 6);
  });

  it('draws someone who got up between two steps where they stand, once their place from before they fell is forgotten', () => {
    const n = person(),
      { smoothing, remember, draw, mesh } = setUp(n);
    draw(0);
    remember(); // the step they were hit in
    n.down = true;
    smoothing.forget(n); // the loop forgets everyone down before each step
    n.x = 4; // their ragdoll tumbled 4 m, and they get up there in a frame between two steps
    n.down = false;
    draw(0.5);
    expect(mesh(n).position.x).toBeCloseTo(4, 6);
    expect(mesh(n).position.y).toBeCloseTo(0.4, 6); // on the ground where they got up, not between there and where they fell
  });

  it('looks up the ground once a step for a walker, however many frames are drawn between, and never for someone standing', () => {
    const n = person(3),
      { remember, draw, groundLookups, mesh } = setUp(n);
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
    expect(mesh(n).position.y).toBeCloseTo(0.55, 6); // halfway between the ground at 5 m and at 6 m
  });

  it('sets the model back on the ground under whatever lifted it', () => {
    const n = person(3),
      { draw, mesh } = setUp(n);
    draw(0);
    mesh(n).position.y = 5; // a hop, set over the drawing
    draw(0.5); // standing still
    expect(mesh(n).position.y).toBeCloseTo(0.3, 6);
  });

  it('leaves someone knocked down to the ragdolls', () => {
    const n = person(5),
      { draw, mesh } = setUp(n);
    draw(0);
    n.down = true;
    mesh(n).position.set(9, 9, 9); // where their ragdoll has them
    draw(0.5);
    expect(mesh(n).position.toArray()).toEqual([9, 9, 9]);
  });

  it('makes a model for each person when they turn up, in their clothes and at their size, and drops it when they leave', () => {
    const a = person(),
      b = Object.assign(person(1), { scale: 1.05, look: { shirt: '#3f6b8a', pants: '#2b3a55', hair: '#2a2320' } }),
      { draw, made, scene, meshes, npcs } = setUp(a);
    draw(0);
    expect(made).toEqual(['#b5463a']);
    npcs.push(b); // b turns up in the crowd
    draw(0);
    draw(0.5);
    expect(made).toEqual(['#b5463a', '#3f6b8a']); // once each, not every frame
    expect(meshes.meshOf(b)?.scale.x).toBeCloseTo(1.05, 6);
    expect(scene.children).toHaveLength(2);
    npcs.splice(0, 1); // a leaves
    draw(0);
    expect(meshes.meshOf(a)).toBeUndefined();
    expect(scene.children).toEqual([meshes.meshOf(b)]);
  });

  describe('with an instanced crowd', () => {
    // records who the crowd draws each frame, by where they stand
    function instancedSetUp(...people: Npc[]) {
      const drawnX: number[][] = [],
        hidden: number[] = [],
        made: Npc[] = [],
        scene = new THREE.Scene(),
        crowd = {
          begin: () => drawnX.push([]),
          add: (p: CrowdPose) => drawnX[drawnX.length - 1].push(p.x) - 1,
          hide: (i: number) => hidden.push(i),
          end: () => {},
        } as unknown as InstancedCrowd,
        meshes = new PedestrianMeshes({
          scene,
          groundAt: () => 0,
          personParts: () => model(),
          crowd: { npcs: people },
          instanced: crowd,
        });
      const draw = () => meshes.update((n, out) => Object.assign(out, { x: n.x, z: n.z, h: n.h }), 1);
      return { meshes, draw, drawnX, made, scene, hidden };
    }

    it('draws everyone on their feet as instances, with no model of their own', () => {
      const a = person(1),
        b = person(2),
        down = Object.assign(person(3), { down: true }),
        { draw, drawnX, scene } = instancedSetUp(a, b, down);
      draw();
      expect(drawnX).toEqual([[1, 2]]);
      expect(scene.children).toHaveLength(0);
    });

    it('gives someone a model of their own when asked, where they stand, and leaves them out of the instances', () => {
      const a = person(1),
        b = person(2),
        { meshes, draw, drawnX, scene, hidden } = instancedSetUp(a, b);
      draw();
      const own = meshes.meshOf(b); // a dancer, say, after the crowd was drawn this frame
      expect(own?.position.x).toBe(2);
      expect(hidden).toEqual([1]); // so this frame doesn't draw them twice
      expect(scene.children).toEqual([own]);
      draw();
      expect(drawnX[1]).toEqual([1]);
      expect(meshes.meshOf(b)).toBe(own); // kept, not made again
    });
  });
});
