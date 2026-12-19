import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { StreetLights } from '#game/render/street-lights';
import { StreetLamps } from '#game/street-lamps';
import { lampPoolAcrossM } from '#world/furniture/placement';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
/** a lamp whose head reaches 1.25 m north (−z) of its foot */
const emitter = (x: number) => ({
  id: `lamp-${x}`,
  x,
  y: 6.4,
  z: -1.25,
  footX: x,
  footZ: 0,
  coneDeg: 120,
  rangeM: 18,
  poolAcrossM: lampPoolAcrossM({ coneDeg: 120, y: 6.4, rangeM: 18 }),
});
const GRID = 7; // render/street-lights.ts's POOL_GRID
function build(count = 3, groundAt: (x: number, z: number) => number = () => 2) {
  const scene = new THREE.Scene(),
    luminaire = new THREE.MeshLambertMaterial({ vertexColors: true }),
    emitters = Array.from({ length: count }, (_, i) => emitter(i * 35)),
    lamps = new StreetLamps(emitters);
  const lights = new StreetLights({ scene, doc, emitters, groundAt, luminaire, lamps });
  const pools = scene.children.find(o => o.name === 'street-lights:pools') as THREE.Mesh,
    halos = scene.children.find(o => o instanceof THREE.Points) as THREE.Points;
  /** steps the lamps once and draws them, as a frame with one fixed step does */
  const update = (dark: number, timeS: number) => {
    lamps.step(dark, timeS);
    lights.update();
  };
  return { scene, luminaire, lamps, lights, update, pools, halos };
}
/** the corners of lamp `i`'s pool, as [x, y, z] */
function poolPoints(pools: THREE.Mesh, i: number) {
  const p = pools.geometry.getAttribute('position');
  return Array.from({ length: GRID * GRID }, (_, k) => {
    const v = i * GRID * GRID + k;
    return [p.getX(v), p.getY(v), p.getZ(v)];
  });
}
const lightUp = (update: (dark: number, timeS: number) => void) => {
  for (let t = 0; t <= 12; t += 0.5) update(1, t);
};

describe('StreetLights (#144 §9.4)', () => {
  it('lays a pool under each lamp, as wide as its cone reaches, and hangs a halo under its head', () => {
    const { pools, halos } = build();
    const xs = poolPoints(pools, 1).map(([x]) => x),
      zs = poolPoints(pools, 1).map(([, , z]) => z);
    expect(Math.min(...xs)).toBeCloseTo(35 - 9, 5); // 2·tan 60°·6.4 m is 22 m, capped at the lamp's reach of 18
    expect(Math.max(...xs)).toBeCloseTo(35 + 9, 5);
    expect((Math.min(...zs) + Math.max(...zs)) / 2).toBeCloseTo(-1.25, 5); // under the head, not the foot
    for (const [, y] of poolPoints(pools, 1)) expect(y).toBeCloseTo(2.04, 5);
    expect(halos.geometry.getAttribute('position').getY(1)).toBeCloseTo(8.4 - 0.45, 5); // under the glass, not round it
  });

  it('drapes a pool over a raised pavement, never under it', () => {
    // the road at 0, a pavement 0.15 m up from z = 1 on: the lamp's head is over the road, its pool reaches the pavement
    const ground = (_x: number, z: number) => (z >= 1 ? 0.15 : 0);
    const { pools } = build(1, ground);
    const pts = poolPoints(pools, 0);
    for (const [x, y, z] of pts) expect(y, `${x}, ${z}`).toBeGreaterThanOrEqual(ground(x, z) + 0.04 - 1e-6);
    // the whole surface stays over the ground: check between the grid's points too, along a line across the kerb
    const near = pts.filter(([x]) => Math.abs(x) < 1e-6).sort((a, b) => a[2] - b[2]);
    for (let k = 0; k + 1 < near.length; k++)
      for (let t = 0; t <= 1; t += 0.05) {
        const z = near[k][2] + t * (near[k + 1][2] - near[k][2]),
          y = near[k][1] + t * (near[k + 1][1] - near[k][1]);
        expect(y, `z ${z}`).toBeGreaterThanOrEqual(ground(0, z));
      }
    // on the pavement it lies on the pavement, not lifted by the road behind the kerb
    for (const [x, y, z] of pts.filter(([, , pz]) => pz > 1))
      expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
    // far out on the road it lies on the road, not lifted to the pavement
    expect(pts.find(([x, , z]) => Math.abs(x) < 1e-6 && z < -9)![1]).toBeCloseTo(0.04, 5);
  });

  it('lies on a pavement whose kerb is just inside the rim', () => {
    // the pool is 18 m across round (0, −1.25), so its south rim is at z = 7.75 and the ground is sampled every 1.5 m
    const ground = (_x: number, z: number) => (z >= 7 ? 0.15 : 0);
    for (const [x, y, z] of poolPoints(build(1, ground).pools, 0).filter(([, , pz]) => pz > 7))
      expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
  });

  it('lies on a plain slope, not floating over it', () => {
    const ground = (x: number, z: number) => 0.1 * z + 0.05 * x; // 10 % one way, 5 % the other
    const { pools } = build(1, ground);
    for (const [x, y, z] of poolPoints(pools, 0)) expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
  });

  it('climbs a kerb on a slope, and lies on the slope away from it', () => {
    // a street falling 8 % to the south, with a pavement 0.15 m up from z = 1 on
    const ground = (_x: number, z: number) => -0.08 * z + (z >= 1 ? 0.15 : 0);
    const pts = poolPoints(build(1, ground).pools, 0);
    for (const [x, y, z] of pts) expect(y, `${x}, ${z}`).toBeGreaterThanOrEqual(ground(x, z) + 0.04 - 1e-6);
    const line = pts.filter(([x]) => Math.abs(x) < 1e-6).sort((a, b) => a[2] - b[2]);
    for (let k = 0; k + 1 < line.length; k++)
      for (let t = 0; t <= 1; t += 0.05) {
        const z = line[k][2] + t * (line[k + 1][2] - line[k][2]),
          y = line[k][1] + t * (line[k + 1][1] - line[k][1]);
        expect(y, `z ${z}`).toBeGreaterThanOrEqual(ground(0, z));
      }
    // on the pavement, and far from the kerb on the slope itself, it lies on the ground
    for (const [x, y, z] of pts.filter(([, , pz]) => pz > 1))
      expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
    const far = line[0];
    expect(far[1]).toBeCloseTo(ground(0, far[2]) + 0.04, 5);
  });

  it.each([
    ['the bottom of a V, 10 % each side', (x: number) => 0.1 * Math.abs(x)],
    ['a road falling 8 % towards a kerb at z = 1.5', (_x: number, z: number) => -0.08 * z + (z >= 1.5 ? 0.15 : 0)],
  ] as const)('lies on the ground where the slopes disagree: %s', (_name, ground: (x: number, z: number) => number) => {
    for (const [x, y, z] of poolPoints(build(1, ground).pools, 0).filter(([, , pz]) => pz < -1.5 || pz > 1.5))
      expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
  });

  it.each([
    // the pool reaches z 7.75 and x 9 on its far rims, −10.25 on its near one; the last half step inside is 1.5 m
    ['the far z rim', (_x: number, z: number) => (z >= 7 ? 0.15 : 0), (_x: number, z: number) => z > 7.5],
    ['the near z rim', (_x: number, z: number) => (z < -9.5 ? 0.15 : 0), (_x: number, z: number) => z < -10],
    ['the x rim', (x: number) => (x >= 8.25 ? 0.15 : 0), (x: number) => x > 8.5],
    [
      'the far z rim, on an 8 % slope',
      (_x: number, z: number) => -0.08 * z + (z >= 7 ? 0.15 : 0),
      (_x: number, z: number) => z > 7.5,
    ],
  ] as const)('lies on a pavement at %s, with the kerb in the last half step inside it', (_name, ground, onRim) => {
    for (const [x, y, z] of poolPoints(build(1, ground).pools, 0).filter(([px, , pz]) => onRim(px, pz)))
      expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
  });

  it('lies on its own ground beside a rise higher than a kerb, not in the air over the road', () => {
    // a deck or a raised floor 1 m up from z = 1 on, beside the road the lamp lights
    const ground = (_x: number, z: number) => (z >= 1 ? 1 : 0);
    const { pools } = build(1, ground);
    for (const [x, y, z] of poolPoints(pools, 0)) expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
    // and the quads across its edge, which would ramp up over the road, are left dark: one row of six
    expect(pools.geometry.drawRange.count).toBe((GRID - 1) * (GRID - 2) * 6);
  });

  it('leaves the quads across a plinth higher than it climbs dark, rather than floating them over it', () => {
    // 0.55 m up from z = 1.85 on: the edges would climb half of it and the points none, and the pool hang in the air
    const ground = (_x: number, z: number) => (z >= 1.85 ? 0.55 : 0);
    const { pools } = build(1, ground);
    for (const [x, y, z] of poolPoints(pools, 0)) expect(y, `${x}, ${z}`).toBeCloseTo(ground(x, z) + 0.04, 5);
    expect(pools.geometry.drawRange.count).toBe((GRID - 1) * (GRID - 2) * 6);
  });

  it('draws every quad on a steep plain slope', () => {
    const { pools } = build(1, (x, z) => 0.12 * z + 0.06 * x); // 12 % one way, 6 % the other
    expect(pools.geometry.drawRange.count).toBe((GRID - 1) * (GRID - 1) * 6);
  });

  it('draws the quads of a pool on slopes and kerbs, and leaves out those beside a deck', () => {
    const quads = (ground: (x: number, z: number) => number) => {
      const { pools } = build(1, ground);
      return pools.geometry.index!.count / 6;
    };
    const all = (GRID - 1) * (GRID - 1);
    expect(quads(() => 2)).toBe(all);
    expect(quads((x, z) => 0.1 * z + 0.05 * x)).toBe(all); // 10 % one way, 5 % the other
    expect(quads((_x, z) => -0.08 * z + (z >= 1 ? 0.15 : 0))).toBe(all); // a sloped kerb
    // a 1 m deck from z = 1 on: the quads that straddle its edge are gone, the rest stay
    const deck = quads((_x, z) => (z >= 1 ? 1 : 0));
    expect(deck).toBe(all - (GRID - 1)); // only the row that straddles the edge
  });

  it('fades the light out towards a step it leaves dark, not in blocks', () => {
    const black = (ground: (x: number, z: number) => number, count = 1) => {
      const { lamps, update, pools } = build(count, ground);
      lightUp(update);
      expect(lamps.lit).toBe(count);
      const c = pools.geometry.getAttribute('color');
      // per lamp: how many of its pool's points are black, and how many are lit
      return Array.from({ length: count }, (_, i) => {
        const reds = Array.from({ length: GRID * GRID }, (_v, k) => c.getX(i * GRID * GRID + k));
        return [reds.filter(r => r === 0).length, reds.filter(r => r > 0).length];
      });
    };
    expect(black(() => 2)).toEqual([[0, GRID * GRID]]); // flat: the whole pool lit
    // a 1 m deck from z = 1 on leaves one row of quads dark: the two rows of points on its edges go black, the rest stay
    // lit, for the second lamp's pool as for the first's
    expect(black((_x, z) => (z >= 1 ? 1 : 0), 2)).toEqual([2, 2].map(() => [2 * GRID, GRID * GRID - 2 * GRID]));
  });

  it('keeps a raised strip one half step wide on a slope from lifting the pool past 0.24 m', () => {
    // the strip moves the half steps on either side of it by as much, so neither tells the slope better: keep the near one
    const ground = (_x: number, z: number) => -0.08 * z + (z >= -10.2 && z < -8.2 ? 0.15 : 0);
    for (const [x, y, z] of poolPoints(build(1, ground).pools, 0))
      expect(y - ground(x, z), `${x}, ${z}`).toBeLessThanOrEqual(0.24 + 0.04 + 1e-6);
  });

  it.each([
    // the pool is 18 m across round (0, −1.25): points every 3 m, the ground sampled every 1.5 m, so 1.5 is halfway
    ['a crown, 10 % each side', (x: number) => -0.1 * Math.abs(x - 1.5)],
    ['a crown, 15 % each side', (x: number) => -0.15 * Math.abs(x - 1.5)],
    ['a crown, 18 % each side', (x: number) => -0.18 * Math.abs(x - 1.5)],
    ['a hilltop, 10 % all round', (x: number, z: number) => -0.1 * Math.hypot(x - 1.5, z - 0.25)],
    ['a kerb by the rim', (_x: number, z: number) => (z >= -8.5 ? 0.15 : 0)],
    ['a kerb across the corner', (x: number, z: number) => (x + z >= 1 ? 0.15 : 0)],
  ] as const)('keeps every edge over %s', (_name, ground: (x: number, z: number) => number) => {
    const { pools } = build(1, ground),
      pts = poolPoints(pools, 0),
      at = (a: number, b: number) => pts[a * GRID + b];
    expect(pools.geometry.index!.count / 6, 'no quad left dark').toBe((GRID - 1) * (GRID - 1));
    const over = (p: number[], q: number[]) => {
      const x = (p[0] + q[0]) / 2,
        z = (p[2] + q[2]) / 2;
      expect((p[1] + q[1]) / 2, `${x}, ${z}`).toBeGreaterThanOrEqual(ground(x, z) - 1e-6);
    };
    for (let a = 0; a < GRID; a++)
      for (let b = 0; b < GRID; b++) {
        if (b + 1 < GRID) over(at(a, b), at(a, b + 1));
        if (a + 1 < GRID) over(at(a, b), at(a + 1, b));
        if (a + 1 < GRID && b + 1 < GRID) over(at(a, b + 1), at(a + 1, b)); // the triangles' diagonal
      }
  });

  it("hangs a halo from the ground at the pole's foot, not the ground under its head", () => {
    // the pole stands on a pavement 0.12 m up; its arm reaches over the road at 0
    const { halos } = build(1, (_x, z) => (z > -0.5 ? 0.12 : 0));
    expect(halos.geometry.getAttribute('position').getY(0)).toBeCloseTo(0.12 + 6.4 - 0.45, 5);
  });

  it('shows nothing by day, and lights glass, pools and halos in the dark, warming up to orange', () => {
    const { lamps, update, luminaire, pools, halos } = build();
    update(0, 0);
    expect([lamps.lit, pools.visible, halos.visible, luminaire.emissiveIntensity]).toEqual([0, false, false, 0]);
    lightUp(update);
    const lit = lamps.total - lamps.dead;
    expect(lamps.lit).toBe(lit);
    expect(pools.visible && halos.visible).toBe(true);
    expect(luminaire.emissiveIntensity).toBeCloseTo(lit / lamps.total, 5);
    const halo = halos.geometry.getAttribute('color');
    expect(halo.getX(0)).toBeGreaterThan(halo.getZ(0) * 2); // sodium orange, not white
  });

  it('skips its work in the half-light before any lamp can light, and uploads nothing once the lamps are steady', () => {
    const { update, pools, halos } = build();
    const colours = [pools.geometry.getAttribute('color'), halos.geometry.getAttribute('color')],
      versions = () => colours.map(c => (c as THREE.BufferAttribute).version);
    const before = versions();
    update(0.1, 0); // the sun is low, but too little dark to light a lamp
    expect(versions()).toEqual(before);
    lightUp(update);
    const lit = versions();
    update(1, 13); // warmed up: nothing changes
    expect(versions()).toEqual(lit);
  });

  it('goes dark again by day, and then skips its work', () => {
    const { lamps, update, pools } = build();
    lightUp(update);
    update(0, 13);
    expect([lamps.lit, pools.visible]).toEqual([0, false]);
    const colours = pools.geometry.getAttribute('color') as THREE.BufferAttribute,
      version = colours.version;
    update(0, 14);
    expect(colours.version).toBe(version);
  });

  it('draws the lamps going out by day when two steps run before a frame, the second skipping them', () => {
    const { lamps, lights, update, pools, halos } = build();
    lightUp(update);
    lamps.step(0, 13); // the step that puts every lamp out
    lamps.step(0, 14); // nothing awake: this one doesn't look at them
    lights.update();
    expect(pools.visible).toBe(false);
    const halo = halos.geometry.getAttribute('color');
    expect([halo.getX(0), halo.getX(1), halo.getX(2)]).toEqual([0, 0, 0]);
  });

  it('puts out a lamp knocked off its foot, and lights it again once it stands', () => {
    const { lamps, update, halos } = build();
    lightUp(update);
    const lit = lamps.lit,
      halo = halos.geometry.getAttribute('color');
    const lamp = halo.getX(0) > 0 ? 0 : 1; // one that isn't dead
    lamps.knockDown(`lamp-${lamp * 35}`, true);
    update(1, 13);
    expect([lamps.lit, halo.getX(lamp)]).toEqual([lit - 1, 0]);
    lamps.knockDown('bench-7', true); // not a lamp: nothing happens
    lamps.knockDown(`lamp-${lamp * 35}`, false);
    update(1, 14);
    expect(lamps.lit).toBe(lit);
    expect(halo.getX(lamp)).toBeGreaterThan(0);
  });

  it('uploads neighbouring lamps that changed as one range', () => {
    const { lamps, update, pools, halos } = build(4);
    lightUp(update);
    const pool = pools.geometry.getAttribute('color') as THREE.BufferAttribute,
      halo = halos.geometry.getAttribute('color') as THREE.BufferAttribute;
    pool.clearUpdateRanges(); // the renderer clears them once it has uploaded
    halo.clearUpdateRanges();
    lamps.knockDown('lamp-35', true);
    lamps.knockDown('lamp-70', true);
    update(1, 13);
    const perPool = GRID * GRID * 3;
    expect(pool.updateRanges).toEqual([{ start: perPool, count: 2 * perPool }]);
    expect(halo.updateRanges).toEqual([{ start: 3, count: 6 }]);
  });

  it('uploads lamps far apart as ranges of their own, and stretches the last past four', () => {
    const { lamps, update, pools, halos } = build(12);
    lightUp(update);
    const pool = pools.geometry.getAttribute('color') as THREE.BufferAttribute,
      halo = halos.geometry.getAttribute('color') as THREE.BufferAttribute;
    const knock = (which: number[]) => {
      pool.clearUpdateRanges();
      halo.clearUpdateRanges();
      for (const i of which) lamps.knockDown(`lamp-${i * 35}`, true);
      update(1, 13);
    };
    knock([1, 9]);
    expect(halo.updateRanges).toEqual([
      { start: 3, count: 3 },
      { start: 27, count: 3 },
    ]);
    const perPool = GRID * GRID * 3;
    expect(pool.updateRanges).toEqual([
      { start: perPool, count: perPool },
      { start: 9 * perPool, count: perPool },
    ]);
    knock([0, 2, 4, 6, 8, 10]);
    expect(halo.updateRanges).toEqual([
      { start: 0, count: 3 },
      { start: 6, count: 3 },
      { start: 12, count: 3 },
      { start: 18, count: 15 }, // lamps 6 to 10, the ones between too
    ]);
  });

  it('fades its glow to black in the fog, not to the fog colour', () => {
    const { pools, halos } = build();
    for (const material of [pools.material, halos.material] as (THREE.MeshBasicMaterial | THREE.PointsMaterial)[]) {
      expect(material.fog).toBe(true);
      const shader = {
        fragmentShader: 'void main() {\n#include <fog_fragment>\n}',
      } as never as THREE.WebGLProgramParametersWithUniforms;
      material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
      expect(shader.fragmentShader).toContain('mix( gl_FragColor.rgb, vec3( 0.0 ), fogFactor )');
    }
  });

  it('frees what it made, and leaves the furniture its glass', () => {
    const { scene, lights, update, luminaire } = build();
    lightUp(update);
    lights.dispose();
    expect(scene.children).toHaveLength(0);
    expect(luminaire.emissiveIntensity).toBe(0);
  });
});
