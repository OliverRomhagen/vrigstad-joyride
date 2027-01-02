import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BATHER_SPOTS, BatherKind } from '#game/bathers';
import type { Npc } from '#game/pedestrians';
import { BatherMeshes } from '#game/render/bather-meshes';
import type { IdlePose, LyingPose } from '#game/render/pedestrian-meshes';
import { col } from '#world/three-legacy';

// the beach slopes up to the south-west, and a little more one way than the other, as the real sand does
const groundAt = (x: number, z: number) => 0.8 - 0.09 * (x + 580) - 0.06 * (z + 930);
const spotsOf = (kind: BatherKind) => BATHER_SPOTS.flatMap((s, i) => (s.kind === kind ? [i] : []));
// a calm bather at their spot
const bather = (spot: number, extra: Partial<Npc> = {}): Npc =>
  ({
    x: BATHER_SPOTS[spot].x,
    z: BATHER_SPOTS[spot].z,
    h: BATHER_SPOTS[spot].h,
    phase: 0,
    scale: 1,
    mad: 0,
    look: { shirt: '#e2b796', pants: '#1f4fa3', hair: '#5a4632' },
    bathe: { spot },
    swimwear: true,
    ...extra,
  }) as Npc;

function setUp(...npcs: Npc[]) {
  const scene = new THREE.Scene(),
    clock = { s: 0 },
    calmMotion = { matches: false },
    meshes = new BatherMeshes({ scene, groundAt, crowd: { npcs }, now: () => clock.s, calmMotion });
  const draw = () => meshes.update((n, out) => Object.assign(out, { x: n.x, z: n.z, h: n.h }));
  const towels = () => scene.getObjectByName('bather towels') as THREE.InstancedMesh;
  const ball = () => scene.getObjectByName('volleyball') as THREE.Mesh;
  return { meshes, draw, towels, ball, clock, scene, calmMotion };
}
const lie = (): LyingPose => ({ x: 0, y: 0, z: 0, h: 0, tilt: 0, roll: 0 });
/** where a point of a person (m, from their feet, facing -z) is drawn, lying as `p` says */
const placed = (p: LyingPose, scale: number, x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(p.x, p.y, p.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tilt, -p.h, p.roll, 'YZX')),
      new THREE.Vector3(scale, scale, scale),
    ),
  );

describe("drawing Slättsjöbadet's bathers (#2602)", () => {
  it('lays each sunbather on their towel along the sloping sand, neither sunk into it nor floating', () => {
    for (const spot of spotsOf(BatherKind.TOWEL)) {
      const n = bather(spot, { towel: '#e8c547' }),
        { meshes } = setUp(n),
        p = lie();
      expect(meshes.lying(n, p)).toBe(true);
      expect(Math.hypot(p.x - n.x, p.z - n.z)).toBeLessThan(0.01);
      // the side of them that's down: their back's face (+z) on their back, their front's (-z) on their front
      const face = BATHER_SPOTS[spot].front ? -0.15 : 0.15;
      for (const y of [0.05, 0.5, 1, 1.5, 1.75])
        for (const x of [-0.25, 0.25]) {
          const at = placed(p, n.scale, x, y, face);
          expect(at.y - groundAt(at.x, at.z)).toBeGreaterThan(0.015); // on the towel, which is 2 cm thick
          expect(at.y - groundAt(at.x, at.z)).toBeLessThan(0.07);
        }
      // on their back the head is behind the way the spot faces, on their front ahead of it
      const head = placed(p, n.scale, 0, 1.62, 0),
        ahead = (head.x - p.x) * Math.sin(p.h) - (head.z - p.z) * Math.cos(p.h);
      expect(ahead * (BATHER_SPOTS[spot].front ? 1 : -1)).toBeGreaterThan(1.5);
    }
  });

  it('keeps every sunbather on their towel from head to toe, on their back or their front', () => {
    for (const spot of spotsOf(BatherKind.TOWEL)) {
      const n = bather(spot, { towel: '#e8c547', scale: 1.06 }), // the tallest a bather comes (pedestrians.ts addBather)
        { draw, towels, meshes } = setUp(n),
        p = lie();
      draw();
      meshes.lying(n, p);
      const m = new THREE.Matrix4();
      towels().getMatrixAt(0, m);
      const toTowel = m.clone().invert(), // the towel's own unit box: inside it is within ±0.5 along and across
        size = new THREE.Vector3().setFromMatrixScale(m),
        HEM_M = 0.1; // towel showing past their feet and past their head
      // the box person's corners, from the soles (y 0, the feet 0.21 deep) to the top of the hair (1.83)
      for (const y of [0, 0.8, 1.83])
        for (const x of [-0.25, 0.25])
          for (const z of [-0.14, 0.14]) {
            const at = placed(p, n.scale, x, y, z).applyMatrix4(toTowel);
            expect(Math.abs(at.x), `spot ${spot} across`).toBeLessThanOrEqual(0.5);
            expect(Math.abs(at.z) * size.z, `spot ${spot} along, at y ${y}`).toBeLessThanOrEqual(size.z / 2 - HEM_M);
          }
    }
  });

  it('spreads their towel flat on the sand under them, in its own colour', () => {
    const [spot] = spotsOf(BatherKind.TOWEL),
      n = bather(spot, { towel: '#e8c547' }),
      { draw, towels, meshes } = setUp(n),
      p = lie();
    draw();
    meshes.lying(n, p);
    expect(towels().count).toBe(1);
    const m = new THREE.Matrix4(),
      c = new THREE.Color();
    towels().getMatrixAt(0, m);
    towels().getColorAt(0, c);
    expect(c.getHex()).toBe(col('#e8c547').getHex());
    for (const [x, z] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ]) {
      const under = new THREE.Vector3(x, -0.5, z).applyMatrix4(m);
      expect(Math.abs(under.y - groundAt(under.x, under.z))).toBeLessThan(0.012);
    }
    // under the middle of their body
    const middle = new THREE.Vector3().setFromMatrixPosition(m),
      hip = placed(p, n.scale, 0, 0.9, 0);
    expect(Math.hypot(middle.x - hip.x, middle.z - hip.z)).toBeLessThan(0.15);
  });

  it('has them carry it rolled up under their arm while they are off it, towel and all', () => {
    const [spot] = spotsOf(BatherKind.TOWEL);
    for (const away of [{ lost: 3 }, { mad: 5 }, { dodge: { s: 0.4, dashS: 0.3, vx: 5, vz: 0 } }, { x: -570 }]) {
      const n = bather(spot, { towel: '#e8c547', ...away }),
        { meshes, draw, towels } = setUp(n);
      expect(meshes.lying(n, lie())).toBe(false);
      draw();
      const m = new THREE.Matrix4();
      towels().getMatrixAt(0, m);
      const at = new THREE.Vector3().setFromMatrixPosition(m);
      expect(Math.hypot(at.x - n.x, at.z - n.z)).toBeLessThan(0.6);
      expect(at.y - groundAt(n.x, n.z)).toBeGreaterThan(0.8);
    }
  });

  it('leaves the towel where they lay when knocked over on it, but not at an empty spot when knocked over elsewhere', () => {
    const [spot] = spotsOf(BatherKind.TOWEL),
      n = bather(spot, { towel: '#e8c547' }),
      { draw, towels } = setUp(n),
      at = () => {
        const m = new THREE.Matrix4();
        towels().getMatrixAt(0, m);
        return new THREE.Vector3().setFromMatrixPosition(m);
      };
    draw();
    const spread = at();
    n.down = true;
    n.x += 3;
    draw();
    expect(towels().count).toBe(1);
    expect(at()).toEqual(spread);
    n.down = false; // up again and away with it, then knocked over 10 m off
    n.lost = 3;
    n.x += 7;
    draw();
    n.down = true;
    draw();
    expect(towels().count).toBe(0);
  });

  it('leaves the towel spread when a car knocks them over just as they start to jump from it', () => {
    const [spot] = spotsOf(BatherKind.TOWEL),
      n = bather(spot, { towel: '#e8c547' }),
      { draw, towels } = setUp(n),
      at = () => {
        const m = new THREE.Matrix4();
        towels().getMatrixAt(0, m);
        return new THREE.Vector3().setFromMatrixPosition(m);
      };
    draw();
    const spread = at();
    n.dodge = { s: 1, dashS: 0, vx: 0, vz: 0 }; // reacting, still on their spot
    draw();
    n.down = true;
    draw();
    expect(towels().count).toBe(1);
    expect(at()).toEqual(spread);
  });

  it('lets nobody but a sunbather lie down, and draws no towel for anyone without one', () => {
    const others = BATHER_SPOTS.flatMap((s, i) => (s.kind === BatherKind.TOWEL ? [] : [bather(i)])),
      { meshes, draw, towels } = setUp(...others);
    for (const n of others) expect(meshes.lying(n, lie())).toBe(false);
    draw();
    expect(towels().count).toBe(0);
  });

  it('throws the ball back and forth over the net while both players are at their places, and their arms go up to it', () => {
    const [a, b] = spotsOf(BatherKind.COURT).map(i => bather(i)),
      { draw, ball, clock, meshes } = setUp(a, b);
    draw();
    expect(ball().visible).toBe(true);
    expect(meshes.arms(a)).toBeGreaterThan(2); // a has just hit it
    expect(meshes.arms(b)).toBe(0);
    const at = (s: number) => {
      clock.s = s;
      draw();
      return ball().position.clone();
    };
    const start = at(0),
      high = at(0.8);
    expect(Math.hypot(start.x - a.x, start.z - a.z)).toBeLessThan(1);
    expect(high.y - groundAt(high.x, high.z)).toBeGreaterThan(4); // over the net
    const across = at(1.55);
    expect(Math.hypot(across.x - b.x, across.z - b.z)).toBeLessThan(1);
    expect(meshes.arms(b)).toBeGreaterThan(2);
    b.mad = 5; // knocked over and angry: the game's over
    draw();
    expect(ball().visible).toBe(false);
    expect(meshes.arms(a)).toBe(0);
  });

  it("holds the ball still in one player's hands for someone who asks for less motion", () => {
    const [a, b] = spotsOf(BatherKind.COURT).map(i => bather(i)),
      { draw, ball, clock, meshes, calmMotion } = setUp(a, b);
    calmMotion.matches = true;
    const at = (s: number) => {
      clock.s = s;
      draw();
      return { p: ball().position.clone(), a: meshes.arms(a), b: meshes.arms(b) };
    };
    const first = at(0);
    expect(ball().visible).toBe(true);
    expect(Math.hypot(first.p.x - a.x, first.p.z - a.z)).toBeLessThan(0.01);
    for (const s of [0.4, 0.8, 1.55, 3.3]) expect(at(s)).toEqual(first);
  });
  it('has those in the water look about, rise and sink with it and splash now and then, each in their own time', () => {
    const [a, b] = spotsOf(BatherKind.WADING),
      wa = bather(a, { id: 1 }),
      wb = bather(b, { id: 2 }),
      { meshes, clock } = setUp(wa, wb),
      p: IdlePose = { dh: 0, dy: 0 };
    const turns: number[] = [],
      bobs: number[] = [];
    let splashed = false,
      inStep = true;
    for (clock.s = 0; clock.s < 30; clock.s += 0.1) {
      expect(meshes.idle(wa, p)).toBe(true);
      turns.push(p.dh);
      bobs.push(p.dy);
      const dh = p.dh;
      meshes.idle(wb, p);
      if (Math.abs(p.dh - dh) > 0.05) inStep = false;
      if (meshes.arms(wa) > 0.5) splashed = true;
    }
    expect(Math.max(...turns) - Math.min(...turns)).toBeGreaterThan(0.5); // they turn to look about
    expect(Math.max(...turns.map(Math.abs))).toBeLessThan(0.6); // but keep about the way their spot faces
    expect(Math.max(...bobs) - Math.min(...bobs)).toBeGreaterThan(0.03);
    expect(splashed).toBe(true);
    expect(inStep).toBe(false);
  });

  it('keeps the one on the jetty out of the water: looking about, with no bob or splash', () => {
    const [j] = spotsOf(BatherKind.JETTY),
      n = bather(j, { id: 3 }),
      { meshes, clock } = setUp(n),
      p: IdlePose = { dh: 0, dy: 0 };
    for (clock.s = 0; clock.s < 30; clock.s += 0.1) {
      expect(meshes.idle(n, p)).toBe(true);
      expect(p.dy).toBe(0);
      expect(meshes.arms(n)).toBe(0);
    }
  });

  it('holds those in the water still for someone who asks for less motion, and lets nobody else sway', () => {
    const [a] = spotsOf(BatherKind.WADING),
      w = bather(a, { id: 1 }),
      t = bather(spotsOf(BatherKind.TOWEL)[0], { id: 4, towel: '#e8c547' }),
      off = bather(a, { id: 5, lost: 3 }), // on their way back to it
      { meshes, clock, calmMotion } = setUp(w, t, off),
      p: IdlePose = { dh: 0, dy: 0 };
    expect(meshes.idle(t, p)).toBe(false);
    expect(meshes.idle(off, p)).toBe(false);
    calmMotion.matches = true;
    for (clock.s = 0; clock.s < 30; clock.s += 0.1) {
      expect(meshes.idle(w, p)).toBe(false);
      expect(meshes.arms(w)).toBe(0);
    }
  });
});
