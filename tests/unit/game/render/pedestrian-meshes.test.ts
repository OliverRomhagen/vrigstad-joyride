import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Npc } from '#game/pedestrians';
import type { CrowdPose } from '#game/render/instanced-crowd';
import {
  type BathingPoses,
  type CrowdInstances,
  PedestrianMeshes,
  type PersonMesh,
} from '#game/render/pedestrian-meshes';
import { BodyPartName } from '#game/render/person-body';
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
      instanced: null,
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
    // records who the crowd draws each frame, by where they stand; it draws at most `max`
    function instancedSetUp(people: Npc[], max = 10) {
      const drawnX: number[][] = [],
        hidden: number[] = [],
        made: Npc[] = [],
        scene = new THREE.Scene(),
        crowd: CrowdInstances = {
          begin: () => {
            drawnX.push([]);
          },
          add: (p: CrowdPose) => {
            const frame = drawnX[drawnX.length - 1];
            return frame.length < max ? frame.push(p.x) - 1 : -1;
          },
          hide: (i: number) => {
            hidden.push(i);
          },
          end: () => {},
        },
        meshes = new PedestrianMeshes({
          scene,
          groundAt: () => 0,
          personParts: () => model(),
          crowd: { npcs: people },
          instanced: crowd,
        });
      const draw = () => meshes.update((n, out) => Object.assign(out, { x: n.x, z: n.z, h: n.h }), 1);
      return { meshes, draw, drawnX, made, scene, hidden, people };
    }

    it('draws everyone on their feet as instances, with no model of their own', () => {
      const a = person(1),
        b = person(2),
        down = Object.assign(person(3), { down: true }),
        { draw, drawnX, scene } = instancedSetUp([a, b, down]);
      draw();
      expect(drawnX).toEqual([[1, 2]]);
      expect(scene.children).toHaveLength(0);
    });

    it('gives someone a model of their own when asked, where they stand, and leaves them out of the instances', () => {
      const a = person(1),
        b = person(2),
        { meshes, draw, drawnX, scene, hidden } = instancedSetUp([a, b]);
      draw();
      const own = meshes.meshOf(b); // a dancer, say, after the crowd was drawn this frame
      expect(own?.position.x).toBe(2);
      expect(hidden).toEqual([1]); // so this frame doesn't draw them twice
      expect(scene.children).toEqual([own]);
      draw();
      expect(drawnX[1]).toEqual([1]);
      expect(meshes.meshOf(b)).toBe(own); // kept, not made again
    });

    it('hands someone back to the instances once a frame goes by with no ask for their model', () => {
      const a = person(1),
        { meshes, draw, drawnX, scene } = instancedSetUp([a]);
      draw();
      meshes.meshOf(a); // the dance's last frame
      draw();
      expect(drawnX[1]).toEqual([]); // still their own model
      draw(); // nobody asked since
      expect(drawnX[2]).toEqual([1]);
      expect(scene.children).toHaveLength(0);
    });

    it('gives someone handed back the same model the next time, set upright and shown', () => {
      const a = person(1),
        { meshes, draw } = instancedSetUp([a]);
      draw();
      const own = meshes.meshOf(a);
      own?.rotation.set(0.4, 2, 0.3); // left tipped by a stumble
      own?.legs[0].rotation.set(0.5, 0, 0.2);
      draw();
      draw(); // handed back
      expect(meshes.meshOf(a)).toBe(own);
      expect([own?.rotation.x, own?.rotation.z, own?.legs[0].rotation.z, own?.visible]).toEqual([0, 0, 0, true]);
    });

    it('keeps the model of someone knocked down, and for the frame they get up in', () => {
      const a = person(1),
        { meshes, draw, drawnX, scene } = instancedSetUp([a]);
      draw();
      meshes.meshOf(a); // the ragdolls hide it as they fall
      a.down = true;
      draw();
      draw(); // down for a while, with no ask
      a.down = false; // up again, before this frame is drawn
      draw();
      expect(drawnX[3]).toEqual([]);
      expect(scene.children).toHaveLength(1);
    });

    it('keeps the model of someone with a splat stuck to it', () => {
      const a = person(1),
        { meshes, draw, drawnX } = instancedSetUp([a]);
      draw();
      meshes.meshOf(a)?.add(new THREE.Object3D()); // a splat
      draw();
      draw();
      expect(drawnX[2]).toEqual([]);
    });

    it('gives anyone past the most the crowd draws a model of their own, until there is room', () => {
      const a = person(1),
        b = person(2),
        { draw, drawnX, scene, people } = instancedSetUp([a, b], 1);
      draw();
      expect(drawnX[0]).toEqual([1]);
      expect(scene.children).toHaveLength(1);
      const own = scene.children[0];
      expect(own.position.x).toBe(2); // b, drawn where they stand
      draw();
      expect(scene.children).toEqual([own]); // kept while the crowd is full, not made again
      people.splice(0, 1); // a leaves
      draw();
      expect(drawnX[2]).toEqual([2]);
      expect(scene.children).toHaveLength(0);
    });
  });

  describe('in swimwear (#2602)', () => {
    // two instanced crowds, the village's and the swimmers', each recording the poses it draws
    function swimSetUp(people: Npc[], bathing: BathingPoses = { lying: () => false, arms: () => 0 }) {
      const drawn = { village: [] as CrowdPose[], swimmers: [] as CrowdPose[] },
        made: string[] = [],
        scene = new THREE.Scene(),
        recorder = (into: CrowdPose[]): CrowdInstances => ({
          begin: () => {
            into.length = 0;
          },
          add: p => into.push({ ...p, look: { ...p.look }, leftArm: p.turn(BodyPartName.LEFT_ARM) } as CrowdPose) - 1,
          hide: () => {},
          end: () => {},
        }),
        meshes = new PedestrianMeshes({
          scene,
          groundAt: () => 0,
          personParts: () => {
            made.push('clothes');
            return model();
          },
          crowd: { npcs: people },
          instanced: recorder(drawn.village),
          swimwear: {
            instanced: recorder(drawn.swimmers),
            parts: () => {
              made.push('swimwear');
              return Object.assign(model(), { blob: new THREE.Object3D() });
            },
            poses: bathing,
          },
        });
      const draw = () => meshes.update((n, out) => Object.assign(out, { x: n.x, z: n.z, h: n.h }), 1);
      return { meshes, draw, drawn, made, scene };
    }
    const swimmer = (x: number): Npc => Object.assign(person(x), { swimwear: true, bathe: { spot: 0 } });

    it("draws them among the swimmers' instances, and gives them a model of their own in swimwear", () => {
      const a = swimmer(1),
        b = person(2),
        { meshes, draw, drawn, made } = swimSetUp([a, b]);
      draw();
      expect(drawn.swimmers.map(p => p.x)).toEqual([1]);
      expect(drawn.village.map(p => p.x)).toEqual([2]);
      meshes.meshOf(a); // knocked over, say
      expect(made).toEqual(['swimwear']);
    });

    it('turns and raises someone standing at their spot as the bathing poses say', () => {
      const wading = swimmer(1),
        other = swimmer(3),
        bathing: BathingPoses = {
          lying: () => false,
          arms: () => 0,
          idle: (n, out) => {
            if (n !== wading) return false;
            Object.assign(out, { dh: 0.3, dy: 0.04 });
            return true;
          },
        },
        { draw, drawn } = swimSetUp([wading, other], bathing);
      wading.h = 1;
      other.h = 1;
      draw();
      const [a, b] = drawn.swimmers;
      expect(a.h).toBeCloseTo(1.3);
      expect(a.y).toBeCloseTo(0.04);
      expect(b.h).toBe(1);
      expect(b.y).toBe(0);
    });

    it("lays a sunbather down on their towel as the bathing poses say, and raises a player's arms for the ball", () => {
      const lying = Object.assign(swimmer(1), { towel: '#e8c547' }),
        playing = swimmer(5),
        bathing: BathingPoses = {
          lying: (n, out) => {
            if (n !== lying) return false;
            Object.assign(out, { x: 1.5, y: 0.2, z: 0.5, h: 1, tilt: Math.PI / 2, roll: 0.1 });
            return true;
          },
          arms: n => (n === playing ? 2.5 : 0),
        },
        { meshes, draw, drawn } = swimSetUp([lying, playing], bathing);
      draw();
      const [down, up] = drawn.swimmers as (CrowdPose & { leftArm: number })[];
      expect([down.x, down.y, down.z, down.h, down.tilt, down.roll]).toEqual([1.5, 0.2, 0.5, 1, Math.PI / 2, 0.1]);
      expect(down.leftArm).toBe(0);
      expect(up.tilt ?? 0).toBe(0);
      expect(up.leftArm).toBe(2.5);
      const own = meshes.meshOf(lying) as PersonMesh; // a splat on them, say: lying still
      draw();
      expect([own.position.x, own.position.y, own.rotation.x, own.rotation.y, own.rotation.z]).toEqual([
        1.5,
        0.2,
        Math.PI / 2,
        -1,
        0.1,
      ]);
      expect(own.rotation.order).toBe('YZX');
      expect(own.blob?.visible).toBe(false); // tipped with them, it would stand on end
      lying.bathe = undefined; // up off the towel
      meshes.meshOf(lying); // the splat still on them
      draw();
      expect(own.blob?.visible).toBe(true);
    });
  });
});
