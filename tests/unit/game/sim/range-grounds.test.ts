import { describe, expect, it } from 'vitest';
import { WALL_R_M } from '#game/player';
import { inFrontOf, PICKUP_REACH_M } from '#game/sim/pickups';
import { HILL_FEET, rangeHillAt } from '#game/sim/range-hills';
import { GALLERY_SPOT } from '#game/sim/shooting-gallery';
import {
  akarevagenEnd,
  BANK,
  BENCH,
  CLEARING,
  CLUBHOUSE,
  clearOfRange,
  ENTRANCE_SIGN,
  FIRING_LINE_HALF_M,
  FLAGPOLE,
  GUN_BENCH,
  groundsBlocks,
  keepsTreesOut,
  MOOSE,
  MOOSE_SCREENS,
  MOVERS,
  OUTHOUSE,
  outsideClearingM,
  PARKING,
  PAVILION,
  PAVILION_DOOR_WALLS,
  PIT,
  pitPieces,
  rangeAt,
  rangeBlocks,
  rangeDriveways,
  rangeLocal,
  rangeSolids,
  rangeTargets,
  SIDE_BANKS,
  TARGET,
  TRACK,
  WOODPILE,
  WORN_PATHS,
  withPathRoundRange,
} from '#game/sim/shooting-range';
import { WEAPON_TABLE } from '#game/sim/weapon-table';
import { BuildingIndex } from '#world/buildings';
import { LandUse, RoadClass, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { industrialFences } from '#world/plot-boundaries';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import vrigstad from '../../../../data/vrigstad.json';
import { makeWorld } from '../../world/fixture';

const flat = () => 0;
/** a shooter's eye and muzzle above the ground on the firing line (m) */
const EYE_Y = 1.6;
/** where a shooter can stand on the firing line: from inside the pavilion to the painted line's left-hand end (m across) */
const SHOOTER_ACROSS = Array.from({ length: 21 }, (_, k) => {
  const outer = PAVILION.acrossM - PAVILION.widthM / 2 + 0.5,
    left = FIRING_LINE_HALF_M;
  return outer + ((left - outer) * k) / 20;
});

type Box = ReturnType<typeof groundsBlocks>[number];
/**
 * Whether the segment from a to b ([x, y, z] in the world) passes through box `box`, turned by its rotationY: the
 * segment is taken into the box's own frame, whose +x is (cos r, −sin r) in the world's (x, z) and +z (sin r, cos r),
 * then a slab test.
 */
function segmentHitsBox(a: number[], b: number[], box: Box) {
  const c = Math.cos(box.rotationY),
    s = Math.sin(box.rotationY),
    local = (p: number[]) => {
      const dx = p[0] - box.x,
        dz = p[2] - box.z;
      return [dx * c - dz * s, p[1] - box.y, dx * s + dz * c];
    },
    la = local(a),
    lb = local(b),
    half = [box.hx, box.hy, box.hz];
  let t0 = 0,
    t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = lb[i] - la[i];
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(la[i]) > half[i]) return false;
      continue;
    }
    let ta = (-half[i] - la[i]) / d,
      tb = (half[i] - la[i]) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

describe('the segment test', () => {
  it('meets a turned box along its own sides, and misses past its end', () => {
    const r = Math.PI / 4,
      box: Box = { x: 0, y: 0, z: 0, hx: 2, hy: 1, hz: 0.1, rotationY: r },
      ux = [Math.cos(r), -Math.sin(r)], // the box's long side, in the world's (x, z)
      uz = [Math.sin(r), Math.cos(r)]; // and its thin one
    // a segment through the box's thin side, `m` along its long one
    const through = (m: number) =>
      segmentHitsBox(
        [ux[0] * m - uz[0] * 5, 0, ux[1] * m - uz[1] * 5],
        [ux[0] * m + uz[0] * 5, 0, ux[1] * m + uz[1] * 5],
        box,
      );
    expect(through(0)).toBe(true);
    expect(through(1.9)).toBe(true);
    expect(through(2.1)).toBe(false);
    expect(through(-2.1)).toBe(false);
    // unturned, the same box is 2 m long along the world's x: a segment along z at x = 1.9 hits it, at 2.1 misses
    expect(segmentHitsBox([1.9, 0, -5], [1.9, 0, 5], { ...box, rotationY: 0 })).toBe(true);
    expect(segmentHitsBox([2.1, 0, -5], [2.1, 0, 5], { ...box, rotationY: 0 })).toBe(false);
  });
});

describe("the range's way in", () => {
  // the industrial estate as the data has it there: Åkarevägen ends 8.6 m inside its east edge, and the parking lies
  // across that edge
  const estate = { k: LandUse.INDUSTRIAL, p: [880, 440.4, 944.3, 440.4, 928.6, 503.9, 880, 503.9] };
  const data = makeWorld({ bounds: [800, 320, 1100, 620], l: [estate] });
  const fence = (driveways: { p: number[]; widthM: number }[]) =>
    industrialFences({
      data,
      roads: new RoadNetwork(data, new Heightfield(data)),
      buildings: new BuildingIndex(data),
      driveways,
    }).flatMap(r => Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i], r.p[2 * i + 1]]));
  // Åkarevägen's last two pieces, trimmed from the data's, its west one ending at the parking; its east one is the other way
  const akarevagen = [
    { n: 'Åkarevägen', p: [764.1, 396.9, 843.5, 423.5, 932.3, 453.3] },
    { n: 'Åkarevägen', p: [1000.2, 522.2, 1023.9, 532.2, 1231.9, 481.7] },
  ];
  const [wayIn] = rangeDriveways(akarevagen);
  const onWayIn = ([x, z]: number[]) => segmentDistance(x, z, 932.3, 453.3, wayIn.p[2], wayIn.p[3]) < wayIn.widthM / 2;

  it("starts at Åkarevägen's end by the parking, found by the road's name", () => {
    expect(akarevagenEnd(akarevagen)).toEqual({ x: 932.3, z: 453.3 });
    expect(wayIn.p.slice(0, 2)).toEqual([932.3, 453.3]);
    // the road's end moved by a refreshed extract: the way in follows it
    const moved = [{ n: 'Åkarevägen', p: [843.5, 423.5, 928, 448] }];
    expect(rangeDriveways(moved)[0].p.slice(0, 2)).toEqual([928, 448]);
    // another road ending there, or none: only the parking's own strip
    expect(rangeDriveways([{ n: 'Stockarydsvägen', p: [843.5, 423.5, 932.3, 453.3] }])).toHaveLength(1);
    expect(rangeDriveways([])).toHaveLength(1);
    // two ends within reach: the nearer the parking's middle wins, whichever piece comes first
    const near = { n: 'Åkarevägen', p: [843.5, 423.5, 932.3, 453.3] },
      far = { n: 'Åkarevägen', p: [843.5, 423.5, 905, 440] };
    expect(akarevagenEnd([far])).toEqual({ x: 905, z: 440 }); // in reach on its own
    expect(akarevagenEnd([far, near])).toEqual({ x: 932.3, z: 453.3 });
    expect(akarevagenEnd([near, far])).toEqual({ x: 932.3, z: 453.3 });
  });
  const inParking = ([x, z]: number[]) => {
    const { acrossM, downM } = rangeLocal(x, z);
    return (
      acrossM > PARKING.acrossFromM &&
      acrossM < PARKING.acrossToM &&
      downM > PARKING.downFromM &&
      downM < PARKING.downToM
    );
  };

  it("finds Åkarevägen's end by the parking in the real data, so a refreshed extract that loses it fails here", () => {
    expect(akarevagenEnd((vrigstad as unknown as WorldData).r)).toEqual({ x: 932.3, z: 453.3 });
  });

  it("leaves an opening in the estate's fence from Åkarevägen's end into the parking", () => {
    const without = fence([]);
    expect(without.some(onWayIn)).toBe(true); // without it, the fence runs across the way in
    expect(without.some(inParking)).toBe(true); // ... and through the parking
    const withWayIn = fence(rangeDriveways(akarevagen));
    expect(withWayIn.some(onWayIn)).toBe(false);
    expect(withWayIn.some(inParking)).toBe(false);
    expect(withWayIn.length).toBeGreaterThan(0); // the rest of the edge is still fenced
  });
});

describe("the range's grounds", () => {
  it('hide no standing board from anywhere on the firing line, the woodpile and the bench included', () => {
    const blocks = groundsBlocks(flat);
    for (const thing of [WOODPILE, BENCH]) // both are among the blocks checked
      expect(blocks.some(b => Math.hypot(b.x - thing.x, b.z - thing.z) < 1e-6)).toBe(true);
    for (const t of rangeTargets())
      for (const across of SHOOTER_ACROSS) {
        const boardMidY = t.heightM - t.boardM / 2;
        const from = rangeAt(across, 0);
        for (const box of blocks)
          expect(
            segmentHitsBox([from.x, EYE_Y, from.z], [t.x, boardMidY, t.z], box),
            `${t.distanceM} m from ${across.toFixed(1)} m across`,
          ).toBe(false);
      }
  });

  it('stop a shot at the pit’s wall where it is drawn, piece by piece down a slope along it', () => {
    const slope = (x: number, z: number) => 0.1 * x + 0.07 * z,
      onRange = (a: number, d: number) => {
        const at = rangeAt(a, d);
        return slope(at.x, at.z);
      },
      blocks = groundsBlocks(slope),
      { lengthM, middlesM } = pitPieces();
    expect(lengthM).toBeLessThanOrEqual(2);
    expect(middlesM[0]! - lengthM / 2).toBeCloseTo(PIT.acrossFromM, 9);
    expect(middlesM.at(-1)! + lengthM / 2).toBeCloseTo(PIT.acrossToM, 9);
    const ends = [onRange(PIT.acrossFromM, PIT.downM), onRange(PIT.acrossToM, PIT.downM)];
    expect(Math.abs(ends[1]! - ends[0]!)).toBeGreaterThan(0.5); // the ground does fall along it
    // a shot down the lanes at each piece, a little under and over the top drawn there
    const shot = (acrossM: number, y: number) => {
      const a = rangeAt(acrossM, PIT.downM - 3),
        b = rangeAt(acrossM, PIT.downM + 3);
      return blocks.some(box => segmentHitsBox([a.x, y, a.z], [b.x, y, b.z], box));
    };
    for (const acrossM of middlesM) {
      const top = onRange(acrossM, PIT.downM) + PIT.heightM;
      expect(shot(acrossM, top - 0.2), `under the top at ${acrossM.toFixed(1)} m across`).toBe(true);
      expect(shot(acrossM, top + 0.2), `over the top at ${acrossM.toFixed(1)} m across`).toBe(false);
    }
  });

  it('stop a shot at the pavilion’s wall over its doorway, and let one through the doorway under it', () => {
    const p = PAVILION,
      blocks = rangeBlocks(flat),
      downM = p.downM + (p.doorFromM + p.doorToM) / 2,
      shot = (y: number) => {
        const a = rangeAt(p.acrossM + p.widthM / 2 + 1, downM),
          b = rangeAt(p.acrossM + p.widthM / 2 - 0.5, downM);
        return blocks.some(box => segmentHitsBox([a.x, y, a.z], [b.x, y, b.z], box));
      };
    expect(shot((p.doorHeightM + p.heightM) / 2)).toBe(true);
    expect(shot(p.doorHeightM - 0.3)).toBe(false);
  });

  it('stand the shooting bench in the physics world where the game has it, up to its top', () => {
    const p = PAVILION,
      blocks = rangeBlocks(flat),
      benchDownM = p.downM + p.depthM / 2 - p.benchInM,
      // from out in front of the open side, in under the roof, across the bench's middle
      across = (y: number) => {
        const a = rangeAt(p.acrossM, p.downM + p.depthM / 2 + 1),
          b = rangeAt(p.acrossM, benchDownM - p.benchDepthM);
        return blocks.some(box => segmentHitsBox([a.x, y, a.z], [b.x, y, b.z], box));
      };
    expect(across(p.benchTopM / 2)).toBe(true); // a car's bumper meets it, as drive() meets its outline
    expect(across(p.benchTopM + 0.2)).toBe(false); // a shot over the guns on it passes
  });

  it('keep the moose screens clear of the moose, wherever it runs or turns', () => {
    const m = MOVERS.RUNNING_MOOSE,
      reach = Math.max(MOOSE.frontM, MOOSE.backM); // as it turns, its muzzle sweeps this far round its middle
    for (const s of MOOSE_SCREENS) {
      expect(s.downM).toBe(m.distanceM);
      const clear = s.toM < m.fromM - reach || s.fromM > m.toM + reach;
      expect(clear, `screen ${s.fromM}..${s.toM}`).toBe(true);
    }
  });

  it('stand the side banks outside the lanes, the moose and its screens, and lower than the backstop', () => {
    const m = MOVERS.RUNNING_MOOSE,
      lanes = rangeTargets().map(t => t.acrossM),
      rightmost = Math.min(...lanes, MOOSE_SCREENS[0].fromM, m.fromM - MOOSE.frontM),
      leftmost = Math.max(...lanes, MOOSE_SCREENS[1].toM, m.toM + MOOSE.frontM);
    // their feet, flanks and all: the backstop's is first
    const [, right, left] = HILL_FEET;
    expect(SIDE_BANKS[0].acrossM).toBeLessThan(SIDE_BANKS[1].acrossM);
    expect(right.a1).toBeLessThan(rightmost);
    expect(left.a0).toBeGreaterThan(leftmost);
    for (const [k, b] of SIDE_BANKS.entries()) {
      const foot = HILL_FEET[k + 1];
      expect(b.heightM).toBeLessThan(BANK.heightM);
      // the ground in front of the pavilion stays open, and the strip before the backstop
      expect(foot.d0).toBeGreaterThan(PAVILION.downM + PAVILION.depthM / 2 + PAVILION.roofFrontM);
      expect(foot.d1).toBeLessThan(HILL_FEET[0].d0);
    }
  });

  it('put the markers’ pit behind the farthest board and in front of the backstop, lower than a board’s bottom edge', () => {
    const farthest = Math.max(...rangeTargets().map(t => t.distanceM));
    expect(PIT.downM - PIT.thickM / 2).toBeGreaterThan(farthest);
    expect(PIT.downM + PIT.thickM / 2).toBeLessThan(BANK.downM - BANK.depthM / 2 - BANK.flankDownM); // before its foot
    expect(PIT.heightM).toBeLessThan(TARGET.heightM - TARGET.boardM);
    expect(PIT.acrossFromM).toBeGreaterThan(BANK.acrossM - BANK.widthM / 2); // no wider than the bank behind it
    expect(PIT.acrossToM).toBeLessThan(BANK.acrossM + BANK.widthM / 2);
  });

  it('keep the cottage, its woodpile, the privy, the bench and the parking behind the firing line, and the flag on the backstop', () => {
    expect(CLUBHOUSE.downM + CLUBHOUSE.depthM / 2).toBeLessThan(0);
    expect(WOODPILE.downM + WOODPILE.depthM / 2).toBeLessThan(0);
    expect(BENCH.downM + BENCH.depthM / 2).toBeLessThan(0);
    expect(OUTHOUSE.downM + OUTHOUSE.sizeM).toBeLessThan(0);
    expect(PARKING.downToM).toBeLessThan(0);
    expect(FLAGPOLE.downM).toBe(BANK.downM);
    expect(FLAGPOLE.acrossM).toBeGreaterThan(MOOSE_SCREENS[1].toM + 10); // beside the lanes' line, left of every board's
    expect(FLAGPOLE.acrossM).toBeLessThan(BANK.acrossM + BANK.widthM / 2);
  });
});

describe("the range's trees", () => {
  const along = (pts: readonly number[]) => {
    const out: [number, number][] = [];
    for (let i = 0; i + 3 < pts.length; i += 2)
      for (let t = 0; t <= 1; t += 0.1)
        out.push([pts[i] + (pts[i + 2] - pts[i]) * t, pts[i + 1] + (pts[i + 3] - pts[i + 1]) * t]);
    return out;
  };
  const xz = (p: { x: number; z: number }): [number, number] => [p.x, p.z];
  const parking = rangeAt((PARKING.acrossFromM + PARKING.acrossToM) / 2, (PARKING.downFromM + PARKING.downToM) / 2);

  it('keep out of the firing line, the lanes, the way in, the club’s buildings and the backstop', () => {
    const points: [number, number][] = [
      xz(GALLERY_SPOT),
      xz(PAVILION),
      xz(CLUBHOUSE),
      xz(OUTHOUSE),
      xz(ENTRANCE_SIGN),
      xz(parking),
      xz(BANK),
      xz(FLAGPOLE),
      xz(rangeAt(PIT.acrossFromM - 1, PIT.downM)), // round the pit's wall's ends, the way behind it
      xz(rangeAt(PIT.acrossToM + 1, PIT.downM)),
      ...rangeTargets().map(xz),
      ...along(TRACK),
    ];
    for (const [x, z] of points) expect(keepsTreesOut(x, z), `${x}, ${z}`).toBe(true);
  });

  it('keep off the earthworks: every bank’s foot, its flanks at their widest, lies inside the clearing', () => {
    for (const [k, { a0, a1, d0, d1 }] of HILL_FEET.entries())
      for (let a = a0; a <= a1 + 1e-9; a += (a1 - a0) / 40)
        for (let d = d0; d <= d1 + 1e-9; d += (d1 - d0) / 80) {
          const p = rangeAt(a, d);
          expect(outsideClearingM(p.x, p.z), `hill ${k} at ${a.toFixed(1)}, ${d.toFixed(1)}`).toBe(0);
        }
  });

  it('grow well outside the clearing, beside the lanes and behind the firing line', () => {
    for (const p of [rangeAt(60, 50), rangeAt(0, -80)]) expect(keepsTreesOut(p.x, p.z), `${p.x}, ${p.z}`).toBe(false);
  });

  it('are left out of the forest where the range keeps them out, and the rest kept in order', () => {
    const inA = xz(PAVILION),
      inB = xz(rangeTargets()[3]),
      outA = xz(rangeAt(60, 50)),
      outB = xz(rangeAt(0, -80));
    const spots = [...inA, 1.1, ...outA, 0.9, ...inB, 1.3, ...outB, 1.2];
    expect(clearOfRange(spots)).toEqual([...outA, 0.9, ...outB, 1.2]);
    expect(clearOfRange([])).toEqual([]);
  });
});

describe("the range's worn paths", () => {
  it('keep off the earthworks, their whole width', () => {
    for (const [k, { points, widthM }] of WORN_PATHS.entries())
      for (let i = 0; i + 1 < points.length; i++) {
        const [a0, d0] = points[i],
          [a1, d1] = points[i + 1],
          len = Math.hypot(a1 - a0, d1 - d0),
          // the path's sides: half its width either side of its line, square to it
          sa = (-(d1 - d0) / len) * (widthM / 2),
          sd = ((a1 - a0) / len) * (widthM / 2);
        for (let t = 0; t <= 1; t += 0.25 / len)
          for (const side of [-1, 0, 1]) {
            const p = rangeAt(a0 + (a1 - a0) * t + side * sa, d0 + (d1 - d0) * t + side * sd);
            expect(rangeHillAt(p.x, p.z), `path ${k}, leg ${i}, at ${t.toFixed(2)}`).toBe(0);
          }
      }
  });
});

describe('the footpath across the grounds', () => {
  /** OSM's way across the range's grounds, which the game leads round them */
  const CROSSING_ID = 169771228;
  /** a path from up the strip's right side, across the lanes, to the woods behind the firing line's right-hand end */
  const across = [rangeAt(-13, 193), rangeAt(-20, 80), rangeAt(-65, -11)].flatMap(p => [p.x, p.z]);
  /** how far the world point at `p[k]` is outside the wide clearing (m); 0 inside */
  const outsideWide = (p: number[], k: number) => {
    const { acrossM, downM } = rangeLocal(p[k], p[k + 1]),
      w = CLEARING[0];
    return Math.hypot(
      Math.max(w.acrossFromM - acrossM, 0, acrossM - w.acrossToM),
      Math.max(w.downFromM - downM, 0, downM - w.downToM),
    );
  };

  it('is led round the wide clearing, no point of it within 4 m, from the same ends', () => {
    for (const p of [across, [...across.slice(4), ...across.slice(2, 4), ...across.slice(0, 2)]]) {
      const data = makeWorld({ r: [{ c: RoadClass.PATH, n: '', p, i: CROSSING_ID }] }),
        out = withPathRoundRange(data).r[0].p;
      expect(out.length).toBeGreaterThan(p.length); // the detour has more points than the one it replaced
      for (let k = 0; k < out.length; k += 2) expect(outsideWide(out, k), `point ${k / 2}`).toBeGreaterThanOrEqual(4);
      expect(out.slice(0, 2)).toEqual(p.slice(0, 2));
      expect(out.slice(-2)).toEqual(p.slice(-2));
    }
    expect(outsideWide(across, 2)).toBe(0); // the fixture does cross it
  });

  it('finds the path in the real data, so a refreshed extract that changes its id fails here', () => {
    const real = vrigstad as unknown as WorldData;
    expect(withPathRoundRange(real)).not.toBe(real);
  });

  it('leaves any other path as it is', () => {
    const data = makeWorld({ r: [{ c: RoadClass.PATH, n: '', p: across, i: 12345 }] });
    expect(withPathRoundRange(data)).toBe(data);
    const none = makeWorld({});
    expect(withPathRoundRange(none)).toBe(none);
  });
});

describe("the range's solids", () => {
  /** how far (x, z) is from the nearest solid's outline, negative inside one (m) */
  const clearance = (x: number, z: number) =>
    Math.min(
      ...rangeSolids().map(p => {
        let d = Infinity;
        for (let i = 0; i < p.length; i += 2) {
          const j = (i + 2) % p.length;
          d = Math.min(d, segmentDistance(x, z, p[i], p[i + 1], p[j], p[j + 1]));
        }
        return pointInPolygon(p, x, z) ? -d : d;
      }),
    );
  const PLAYER_R_M = 0.6; // the player's radius against outlines (main.ts)

  it('leave room to stand at the gallery’s spot and in front of every gun on the bench', () => {
    expect(clearance(GALLERY_SPOT.x, GALLERY_SPOT.z)).toBeGreaterThan(PLAYER_R_M);
    for (const gun of WEAPON_TABLE) {
      const at = inFrontOf(gun);
      expect(clearance(at.x, at.z)).toBeGreaterThan(PLAYER_R_M);
    }
  });

  it('stop you at the gun bench, with room to work the vise from in front', () => {
    const buildings = new BuildingIndex(makeWorld());
    for (const p of rangeSolids()) buildings.addSolid(p);
    const { acrossM, downM, widthM, depthM } = GUN_BENCH,
      front = downM + depthM / 2;
    // run from the open side towards the back wall, along the bench and past both its ends
    for (let across = acrossM - widthM / 2 - 0.3; across <= acrossM + widthM / 2; across += 0.05) {
      const at = rangeAt(across, downM + 1.2);
      for (let s = 0; s < 30; s++) {
        const next = rangeLocal(at.x, at.z),
          step = rangeAt(next.acrossM, next.downM - 0.09);
        at.x = step.x;
        at.z = step.z;
        buildings.collide(at, WALL_R_M);
      }
      const end = rangeLocal(at.x, at.z);
      expect(end.downM, `at ${across - acrossM} m along`).toBeGreaterThan(front);
    }
    const vise = rangeAt(acrossM, front + WALL_R_M);
    expect(clearance(vise.x, vise.z)).toBeGreaterThan(WALL_R_M - 0.01);
    expect(Math.hypot(vise.x - GUN_BENCH.x, vise.z - GUN_BENCH.z)).toBeLessThan(1.1); // BENCH_REACH_M
  });

  it('leave a doorway into the pavilion, and every gun in reach from behind the bench', () => {
    const p = PAVILION,
      door = rangeAt(p.acrossM + p.widthM / 2, p.downM + (p.doorFromM + p.doorToM) / 2);
    expect(p.doorToM - p.doorFromM).toBeGreaterThan(2 * PLAYER_R_M);
    expect(clearance(door.x, door.z)).toBeGreaterThan(PLAYER_R_M);
    expect(PAVILION_DOOR_WALLS[0].toM).toBe(p.doorFromM);
    // just behind the bench, inside: free to stand, and each gun within reach from where you stand behind it
    const behindDown = p.downM + p.depthM / 2 - p.benchInM - p.benchDepthM / 2 - PLAYER_R_M - 0.05;
    for (const gun of WEAPON_TABLE) {
      const across = rangeLocal(gun.x, gun.z).acrossM,
        at = rangeAt(across, behindDown);
      expect(clearance(at.x, at.z)).toBeGreaterThan(PLAYER_R_M - 0.01);
      expect(Math.hypot(at.x - gun.x, at.z - gun.z)).toBeLessThan(PICKUP_REACH_M);
    }
  });
});
