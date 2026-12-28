import RAPIER from '@dimforge/rapier3d-compat';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { STEP_S } from '#game/sim/fixed-step';
import { KID_SCALE } from '#game/sim/lillebror';
import { registerPhysicsTunables } from '#game/sim/physics-tunables';
import { newSegmentHit, PhysicsWorld, type PropPose } from '#game/sim/physics-world';
import { HILL_BOXES, rangeHillAt } from '#game/sim/range-hills';
import {
  ACROSS,
  BANK,
  BOARD_GROWS_FROM_M,
  DOWN,
  FIRING_LINE_HALF_M,
  FLAGPOLE,
  fellsTarget,
  LANE_M,
  MOOSE,
  MOOSE_RINGS,
  MOVERS,
  MOVING_TARGETS,
  MoverKind,
  type MoverPose,
  moverPose,
  moverSpecs,
  outsideClearingM,
  PAVILION,
  RANGE_HEADING,
  RANGE_X,
  RANGE_YAW,
  RANGE_Z,
  RING_SHARES,
  rangeAt,
  rangeBlocks,
  rangeBox,
  rangeLocal,
  rangeTargets,
  ringsOf,
  SLIDER_BOARD_M,
  SLIDER_HEIGHT_M,
  STRIP_M,
  STRIP_NE,
  STRIP_SW,
  TARGET,
  TARGET_DISTANCES_M,
  targetSpecs,
} from '#game/sim/shooting-range';
import { physicsCast } from '#game/sim/shot-physics';
import {
  aimShot,
  GRAVITY_MS2,
  knockbackOf,
  MUZZLE_M,
  muzzleAboveFeetM,
  newHit,
  type Shot,
  ShotStep,
  type ShotWorld,
  stepShot,
  WEAPONS,
  WeaponId,
} from '#game/sim/shots';
import { Tunables } from '#game/sim/tunables';
import { makeWorld } from '../../world/fixture';

beforeAll(() => RAPIER.init());

const t = new Tunables();
registerPhysicsTunables(t);
afterEach(() => t.reset());

// ground at 2 m, sampled every 10 m over a square about the firing line wide enough for the bank, about 290 m away, with
// the range's banks heaped on it as the game's heightfield heaps them: on the grid's samples, and in the cells the hills
// touch, refined 10 to a side
const ground = 2,
  CELL_M = 10,
  FINE = 10,
  x0 = RANGE_X - 320,
  z0 = RANGE_Z - 320;
const groundAt = (x: number, z: number) => ground + rangeHillAt(x, z);
const touchesHill = (i: number, j: number) =>
  HILL_BOXES.some(
    ([bx0, bz0, bx1, bz1]) =>
      x0 + i * CELL_M < bx1! && x0 + (i + 1) * CELL_M > bx0! && z0 + j * CELL_M < bz1! && z0 + (j + 1) * CELL_M > bz0!,
  );
const field = {
  nx: 65,
  nz: 65,
  sampleCoordX: (i: number) => x0 + i * CELL_M,
  sampleCoordZ: (j: number) => z0 + j * CELL_M,
  sampleHeight: (i: number, j: number) => groundAt(x0 + i * CELL_M, z0 + j * CELL_M),
  heightAt: groundAt,
  cellDetail: (i: number, j: number) => (touchesHill(i, j) ? FINE : 0),
  fineHeight: (i: number, j: number, a: number, b: number) =>
    groundAt(x0 + (i + a / FINE) * CELL_M, z0 + (j + b / FINE) * CELL_M),
};
const pose = (): PropPose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });

function rangeWorld() {
  const props = targetSpecs(groundAt);
  return new PhysicsWorld(RAPIER, {
    data: makeWorld({}),
    heightfield: field,
    props,
    blocks: rangeBlocks(groundAt),
    fineGround: HILL_BOXES,
  });
}

describe("the range's frame", () => {
  it('runs down the strip from its south-west end to its north-east, about 300 m, across it to the left', () => {
    expect(STRIP_M).toBeGreaterThan(290);
    expect(STRIP_M).toBeLessThan(310);
    expect(Math.hypot(DOWN.x, DOWN.z)).toBeCloseTo(1, 9);
    expect(Math.hypot(ACROSS.x, ACROSS.z)).toBeCloseTo(1, 9);
    expect(DOWN.x * ACROSS.x + DOWN.z * ACROSS.z).toBeCloseTo(0, 9);
    expect(DOWN.x).toBeGreaterThan(0); // north-east: east,
    expect(DOWN.z).toBeLessThan(0); // and north
    // to the left as you face down the lanes, north-east: north-west, west and north
    expect(ACROSS.x).toBeLessThan(0);
    expect(ACROSS.z).toBeLessThan(0);
    // the strip's ends are on its middle line, the firing line a little way up from the south-west one
    const sw = rangeLocal(STRIP_SW.x, STRIP_SW.z),
      ne = rangeLocal(STRIP_NE.x, STRIP_NE.z);
    expect(sw.acrossM).toBeCloseTo(0, 9);
    expect(ne.acrossM).toBeCloseTo(0, 9);
    expect(sw.downM).toBeLessThan(0);
    expect(ne.downM - sw.downM).toBeCloseTo(STRIP_M, 9);
    expect(BANK.downM).toBeLessThan(ne.downM); // the bank inside the strip's far end
  });

  it('turns a point into the world and back', () => {
    const p = rangeAt(7, -3),
      back = rangeLocal(p.x, p.z);
    expect(back.acrossM).toBeCloseTo(7, 9);
    expect(back.downM).toBeCloseTo(-3, 9);
    expect(rangeAt(0, 0)).toEqual({ x: RANGE_X, z: RANGE_Z });
  });

  it('turns a box with the range, and further about its own middle', () => {
    const box = rangeBox(5, 20, 1, 2, 1, 0.5),
      at = rangeAt(5, 20);
    expect(box.x).toBeCloseTo(at.x, 9);
    expect(box.z).toBeCloseTo(at.z, 9);
    expect(box.rotationY).toBe(RANGE_YAW);
    expect(rangeBox(5, 20, 1, 2, 1, 0.5, 0.1).rotationY).toBeCloseTo(RANGE_YAW + 0.1, 9);
    // three's turn of a model by RANGE_YAW takes its +z down the lanes and its +x across them
    expect(Math.sin(RANGE_YAW)).toBeCloseTo(DOWN.x, 9);
    expect(Math.cos(RANGE_YAW)).toBeCloseTo(DOWN.z, 9);
    expect(Math.cos(RANGE_YAW)).toBeCloseTo(ACROSS.x, 9);
    expect(-Math.sin(RANGE_YAW)).toBeCloseTo(ACROSS.z, 9);
  });
});

describe("the range's banks in the physics world", () => {
  it('stand where the ground is drawn: on the hills, and not in the air before the backstop where a sample on top leans out', () => {
    const w = rangeWorld();
    for (const [x0, z0, x1, z1] of HILL_BOXES)
      for (let x = x0! - 20; x <= x1! + 20; x += 1.7)
        for (let z = z0! - 20; z <= z1! + 20; z += 1.7) {
          const hit = w.castRay(x, 50, z, 0, -1, 0, 100);
          if (hit === null) continue; // a block, not the ground, is what the ray may meet first: those are checked below
          const y = 50 - hit;
          if (y > groundAt(x, z) + 0.15) {
            // only a range block (the pit's wall, a screen, the pavilion) may stand above the ground
            const l = rangeLocal(x, z);
            expect(
              rangeBlocks(groundAt).some(b => Math.abs(b.y - y) <= b.hy + 0.5),
              `${l.acrossM}, ${l.downM}`,
            ).toBe(true);
          } else expect(y, `${x}, ${z}`).toBeGreaterThan(groundAt(x, z) - 0.15);
        }
  });
});

describe('the shooting range', () => {
  it('stands one target in each lane, down the lanes from the firing line at its distance, and the bank behind the farthest', () => {
    const targets = rangeTargets(),
      local = targets.map(r => rangeLocal(r.x, r.z));
    local.forEach((l, k) => {
      expect(l.downM).toBeCloseTo(TARGET_DISTANCES_M[k], 6);
      expect(l.acrossM).toBeCloseTo(targets[k].acrossM, 6);
      expect(targets[k].distanceM).toBe(TARGET_DISTANCES_M[k]);
    });
    const across = local.map(l => l.acrossM);
    expect(across[across.length - 1] - across[0]).toBeCloseTo(24, 6); // seven lanes, 4 m apart, about the firing line's middle,
    expect((across[0] + across[across.length - 1]) / 2).toBeCloseTo(0, 6);
    expect(across[0]).toBeLessThan(across[1]); // right to left as you face them
    const bank = rangeLocal(BANK.x, BANK.z);
    expect(bank.downM).toBeCloseTo(BANK.downM, 6);
    expect(BANK.downM - BANK.depthM / 2).toBeGreaterThan(Math.max(...TARGET_DISTANCES_M));
    expect(BANK.widthM / 2).toBeGreaterThan(Math.max(...across.map(Math.abs)));
  });

  it('leaves every board in sight of every lane’s spot on the firing line, past the boards in front of it', () => {
    const targets = rangeTargets();
    let nearestM = Infinity;
    for (const from of targets) // standing in a lane, on the firing line
      for (const far of targets)
        for (const near of targets) {
          if (near.distanceM >= far.distanceM || near === from) continue;
          // where the line from the shooter to the far board crosses the near board's distance, beside the near board by
          // more than half of each: the near one, and the far one as it looks from there
          const across = from.acrossM + ((far.acrossM - from.acrossM) * near.distanceM) / far.distanceM,
            clearM =
              Math.abs(across - near.acrossM) - near.boardM / 2 - ((far.boardM / 2) * near.distanceM) / far.distanceM;
          expect(clearM, `${far.distanceM} m past ${near.distanceM} m from ${from.acrossM} m`).toBeGreaterThan(0);
          nearestM = Math.min(nearestM, clearM);
        }
    expect(nearestM).toBeCloseTo(0.6, 2); // past the 115 m board to the 135 m one, from the 20 m lane
  });

  it('builds each target as a thin post with the board at its top, standing on the ground', () => {
    const targets = rangeTargets();
    for (const [k, s] of targetSpecs(groundAt).entries()) {
      const { boardM, heightM } = targets[k]!;
      expect(s.baseY).toBe(ground);
      expect(s.isTarget).toBe(true);
      expect(s.heightM).toBeCloseTo(heightM, 6);
      const board = s.parts?.[0];
      expect(board && board.y + board.hy).toBeCloseTo(heightM / 2, 6); // its top is the target's
      expect(board && board.hx * 2).toBeCloseTo(boardM, 6);
      expect(heightM - boardM).toBeCloseTo(TARGET.heightM - TARGET.boardM, 6); // every board's bottom edge 1.1 m up
    }
  });

  it('spreads the boards down the strip towards the backstop, bigger the further out, the farthest in line with the flag', () => {
    const targets = rangeTargets(),
      far = targets.reduce((a, b) => (b.distanceM > a.distanceM ? b : a));
    expect(Math.min(...TARGET_DISTANCES_M)).toBeGreaterThanOrEqual(20); // none right in front of you
    expect(far.distanceM).toBe(150); // half the strip
    // each a step further than the one to its right, but the last lane's
    for (let k = 1; k < targets.length - 1; k++)
      expect(targets[k]!.distanceM).toBeGreaterThan(targets[k - 1]!.distanceM);
    // bigger out there with the square root of the distance, never smaller than 1 m, so each further board still looks
    // smaller from the firing line than the one before it: its higher multiplier is earned
    expect(far.boardM).toBeCloseTo(Math.sqrt(1.5), 6);
    expect(targets[0]!.boardM).toBe(TARGET.boardM);
    for (const b of targets)
      expect(b.boardM).toBeCloseTo(
        TARGET.boardM * Math.sqrt(Math.max(b.distanceM, BOARD_GROWS_FROM_M) / BOARD_GROWS_FROM_M),
        6,
      );
    const byDistance = [...targets].sort((a, b) => a.distanceM - b.distanceM);
    for (let k = 1; k < byDistance.length; k++)
      expect(byDistance[k]!.boardM / byDistance[k]!.distanceM).toBeLessThan(
        byDistance[k - 1]!.boardM / byDistance[k - 1]!.distanceM,
      );
    // the red flag stands behind the farthest board from the firing line's middle: within 2° of it
    const toFar = Math.atan2(far.acrossM, far.distanceM),
      toFlag = Math.atan2(FLAGPOLE.acrossM, FLAGPOLE.downM);
    expect(Math.abs(toFlag - toFar)).toBeLessThan((2 * Math.PI) / 180);
    // and every board stands in the clearing, its board's whole width
    for (const b of targets)
      for (const side of [-1, 1]) {
        const edge = rangeAt(b.acrossM + (side * b.boardM) / 2, b.distanceM);
        expect(outsideClearingM(edge.x, edge.z), `${b.distanceM} m`).toBe(0);
      }
  });

  it('holds the targets in the world from the start, with no car or player near', () => {
    const w = rangeWorld();
    expect(w.joined).toHaveLength(TARGET_DISTANCES_M.length);
    w.dispose();
  });

  it('stands a knocked target up again after the reset time, with the player beside it', () => {
    t.set('physics.target-reset-time', 2);
    const w = rangeWorld(),
      i = 6, // the 45 m target
      { x, z, acrossM, distanceM } = rangeTargets()[i],
      front = rangeAt(acrossM, distanceM - 5),
      p = pose();
    w.follow([], front, front, null); // in front of it
    w.knockProp(i, x, ground + TARGET.heightM - 0.3, z, DOWN.x * 20, 0, DOWN.z * 20); // pushed down the lanes
    for (let k = 0; k < 60; k++) w.step();
    expect(w.isLoose(i)).toBe(true);
    expect(w.propPose(i, p).y).toBeLessThan(ground + 0.5); // lying on the ground
    for (let k = 0; k < 120; k++) w.step();
    expect(w.isLoose(i)).toBe(false);
    expect(w.propPose(i, p).y).toBeCloseTo(ground + TARGET.heightM / 2, 6);
    expect(w.propPose(i, p).x).toBeCloseTo(x, 3); // the physics world's single floats, a kilometre from the origin
    expect(w.propPose(i, p).z).toBeCloseTo(z, 3);
    w.dispose();
  });

  it('keeps a knocked target down while the player stands on its stand, and stands it up once they leave', () => {
    t.set('physics.target-reset-time', 1);
    const w = rangeWorld(),
      i = 6, // the 45 m target
      { x, z } = rangeTargets()[i];
    w.follow([], { x, z }, { x, z }, null); // right where it stands
    w.knockProp(i, x, ground + TARGET.heightM - 0.3, z, 0, 0, 20);
    for (let k = 0; k < 180; k++) w.step();
    expect(w.isLoose(i)).toBe(true);
    w.follow([], { x: x + 10, z }, { x: x + 10, z }, null);
    for (let k = 0; k < 90; k++) w.step();
    expect(w.isLoose(i)).toBe(false);
    w.dispose();
  });

  it('lets a shot from the firing line knock a target, and stops one that misses at the bank', () => {
    const w = rangeWorld();
    const world: ShotWorld = { groundAt, collide: () => false, people: [], cars: [] };
    world.cast = physicsCast(w, world);
    const weapon = WEAPONS.findIndex(x => x.id === WeaponId.PICKADOLL);
    // from the firing line, `acrossM` across the lanes, down them
    const fire = (acrossM: number, pitch: number) => fireFrom(acrossM, 0, pitch, RANGE_HEADING);
    const fireFrom = (acrossM: number, downM: number, pitch: number, yaw: number) => {
      const s: Shot = {
        ...rangeAt(acrossM, downM),
        y: ground + MUZZLE_M,
        ...aimShot(WEAPONS[weapon], yaw, pitch),
        ageS: 0,
        weapon,
        bounced: 0,
        lifeS: 0,
        lying: false,
      };
      const out = newHit();
      for (let k = 0; k < 600; k++) {
        const step = stepShot(s, 1 / 60, world, out);
        if (step === ShotStep.GONE) throw new Error('out of range');
        if (step === ShotStep.HIT) return out;
      }
      throw new Error('still flying');
    };
    const near = rangeTargets()[6]; // the 45 m board
    const atTarget = fire(near.acrossM, 0.02); // a little up: the board is above the muzzle
    expect(atTarget.kind).toBe('prop');
    expect(atTarget.target).toBe(6);
    // between two lanes, over every board, up the strip to the bank: aimed to pass 1.8 m up where its top starts, where
    // the shot has dropped about 15.6 m below the line it left on, so it goes into the bank's front flank on the way
    const bankFrontM = BANK.downM - BANK.depthM / 2,
      speedMs = WEAPONS[weapon].speedMs,
      pitch = Math.atan((1.8 - MUZZLE_M + (GRAVITY_MS2 * bankFrontM ** 2) / (2 * speedMs ** 2)) / bankFrontM);
    const pastAll = fire(1.5, pitch);
    expect(pastAll.kind).toBe('ground');
    const pastDown = rangeLocal(pastAll.x, pastAll.z).downM;
    expect(pastDown).toBeGreaterThan(bankFrontM - BANK.flankDownM);
    expect(pastDown).toBeLessThanOrEqual(bankFrontM + 0.01);
    expect(pastAll.y - ground).toBeGreaterThan(0.5); // in the bank, not the flat ground before it
    expect(pastAll.y - ground).toBeLessThan(BANK.heightM);
    // from behind the pavilion, at its back wall
    const shed = fireFrom(PAVILION.acrossM, PAVILION.downM - 6, 0, RANGE_HEADING);
    expect(shed.kind).toBe('wall');
    expect(rangeLocal(shed.x, shed.z).downM).toBeCloseTo(PAVILION.downM - PAVILION.depthM / 2 - PAVILION.wallM / 2, 1);
    w.dispose();
  });
});

describe('the rings', () => {
  it('sit at the middle of each board, or on the moose’s shoulder, scaled to their board', () => {
    const standing = TARGET_DISTANCES_M.length;
    // a standing board: 2.1 m tall about its middle, its 1 m board at the top
    expect(ringsOf(0)).toEqual({ xM: 0, yM: TARGET.heightM / 2 - TARGET.boardM / 2, sizeM: TARGET.boardM });
    expect(ringsOf(0).yM).toBeCloseTo(0.55, 6);
    expect(ringsOf(standing - 1)).toEqual(ringsOf(0)); // the 45 m board's is a 1 m board too
    // the 150 m board: 2.6 m tall, its 1.5 m board at the top
    expect(ringsOf(5).sizeM).toBeCloseTo(Math.sqrt(1.5), 6);
    expect(ringsOf(5).yM).toBeCloseTo((1.1 + Math.sqrt(1.5)) / 2 - Math.sqrt(1.5) / 2, 6); // its bottom edge stays 1.1 m up
    expect(ringsOf(standing)).toBe(MOOSE_RINGS);
    expect(MOOSE_RINGS.xM).toBeCloseTo(0.45, 6); // towards its head
    expect(MOOSE_RINGS.yM).toBeCloseTo(1.3 - MOOSE.heightM / 2, 6); // on the body's middle line
    const slider = ringsOf(standing + 1);
    expect(slider).toEqual({ xM: 0, yM: SLIDER_HEIGHT_M / 2 - SLIDER_BOARD_M / 2, sizeM: SLIDER_BOARD_M });
    expect(MOVING_TARGETS[1].kind).toBe(MoverKind.SLIDER);
    expect(ringsOf(standing + 2)).toEqual(slider);
  });

  it('fit inside their board, each inside the one before', () => {
    for (let n = 1; n < RING_SHARES.length; n++) expect(RING_SHARES[n]).toBeLessThan(RING_SHARES[n - 1]);
    expect(RING_SHARES[0]).toBeLessThan(1);
  });
});

describe('a hit on a target', () => {
  // a push this much under a line is under it, and far less than any retune of the line would move it (N·s)
  const PUSH_EPSILON_NS = 0.01;
  const push = (id: WeaponId) => knockbackOf(WEAPONS.find(w => w.id === id) ?? WEAPONS[0]);

  it('knocks it over only with the hardest pushes: the Älgstudsare and a grenade', () => {
    for (const id of [WeaponId.ALGSTUDSARE, WeaponId.GRANAT]) expect(fellsTarget(push(id))).toBe(true);
    for (const id of [WeaponId.PICKADOLL, WeaponId.HAGELBOSSA, WeaponId.MINIGUN, WeaponId.LUFTGEVAR])
      expect(fellsTarget(push(id))).toBe(false); // they leave a splat on it
  });

  // a made-up shot's push, not a real gun's, so taking a gun out can't leave the line untested (#2468); the line is
  // written out, not read from the module, so moving it fails this
  it('knocks it over from 100 N·s, and not from just under it', () => {
    expect(fellsTarget(100 - PUSH_EPSILON_NS)).toBe(false);
    expect(fellsTarget(100)).toBe(true);
  });
});

describe('the moving targets', () => {
  const at = (m: (typeof MOVING_TARGETS)[number], tS: number) => moverPose(m, tS, { x: 0, z: 0, rotationY: 0 });
  const moose = MOVERS.RUNNING_MOOSE;
  // where a mover's pose is in the range's frame
  const local = (p: MoverPose) => rangeLocal(p.x, p.z);
  // the moose's round: 10.5 m to the left at 4 m/s, 1.5 s stopped, back, 1.5 s stopped
  const runS = (moose.toM - moose.fromM) / moose.speedMps,
    roundS = 2 * (runS + moose.pauseS);

  it('runs the moose left along its rail, turns about while it stops at the end, and runs back', () => {
    expect(roundS).toBeCloseTo(8.25, 6); // 10.5 m each way at 4 m/s, and two stops of 1.5 s
    const start = at(moose, 0),
      startAt = rangeAt(moose.fromM, 92);
    expect(start.x).toBeCloseTo(startAt.x, 6);
    expect(start.z).toBeCloseTo(startAt.z, 6);
    expect(start.rotationY).toBeCloseTo(RANGE_YAW, 6); // the range's own turn, running left
    expect(local(at(moose, 1)).acrossM).toBeCloseTo(moose.fromM + 4, 6);
    expect(local(at(moose, runS)).acrossM).toBeCloseTo(moose.toM, 6); // at the left end,
    const stopped = at(moose, runS + moose.pauseS / 2);
    expect(local(stopped).acrossM).toBeCloseTo(moose.toM, 6); // stopped,
    expect(stopped.rotationY).toBeCloseTo(RANGE_YAW + Math.PI / 2, 6); // halfway round, facing the firing line
    const back = at(moose, runS + moose.pauseS + 1);
    expect(local(back).acrossM).toBeCloseTo(moose.toM - 4, 6); // running back
    expect(back.rotationY).toBeCloseTo(RANGE_YAW + Math.PI, 6); // facing right
    const right = at(moose, roundS - moose.pauseS / 2); // stopped at the right-hand end, turning on the same way round
    expect(local(right).acrossM).toBeCloseTo(moose.fromM, 6);
    expect(right.rotationY).toBeCloseTo(RANGE_YAW + 1.5 * Math.PI, 6);
    expect(at(moose, roundS).x).toBeCloseTo(start.x, 6); // and round again
    expect(at(moose, roundS).z).toBeCloseTo(start.z, 6);
    expect(at(moose, -1).x).toBeCloseTo(at(moose, roundS - 1).x, 6); // before 0 too
    expect(at(moose, -1).z).toBeCloseTo(at(moose, roundS - 1).z, 6);
  });

  it('keeps every mover on its rail and never faster than its speed', () => {
    for (const m of MOVING_TARGETS) {
      let last = local(at(m, 0)).acrossM,
        lastTurn = at(m, 0).rotationY;
      for (let tS = 0.1; tS < 60; tS += 0.1) {
        const p = at(m, tS),
          { rotationY } = p,
          { acrossM, downM } = local(p);
        // it turns no faster than half a turn over its stop, the short way round
        const turn = Math.atan2(Math.sin(rotationY - lastTurn), Math.cos(rotationY - lastTurn));
        expect(Math.abs(turn)).toBeLessThanOrEqual((Math.PI / m.pauseS) * 0.1 + 1e-9);
        if (!m.turns) expect(rotationY).toBe(RANGE_YAW); // always facing the firing line
        lastTurn = rotationY;
        expect(downM).toBeCloseTo(m.distanceM, 9);
        expect(acrossM).toBeGreaterThanOrEqual(m.fromM - 1e-9);
        expect(acrossM).toBeLessThanOrEqual(m.toM + 1e-9);
        expect(Math.abs(acrossM - last)).toBeLessThanOrEqual(m.speedMps * 0.1 + 1e-9);
        last = acrossM;
      }
    }
    // they turn at different times
    const turns = MOVING_TARGETS.map(m => m.startS);
    expect(new Set(turns).size).toBe(turns.length);
  });

  it('never lets the moose hide a standing board from anywhere on the firing line, the pavilion included', () => {
    const targets = rangeTargets(),
      [right, left] = reach(moose),
      // from inside the pavilion's outer wall to the painted line's left-hand end, every 10 cm
      across0 = PAVILION.acrossM - PAVILION.widthM / 2 + PAVILION.wallM,
      across1 = FIRING_LINE_HALF_M;
    expect(FIRING_LINE_HALF_M).toBe(((TARGET_DISTANCES_M.length - 1) / 2) * LANE_M + 1); // a metre past the outer lanes
    for (let from = across0; from <= across1; from += 0.1)
      for (const far of targets) {
        if (far.distanceM <= moose.distanceM) continue; // in front of the moose: it can't hide that
        // where the line from the shooter to the far board's middle crosses the moose's rail, past the moose's nose or
        // tail by more than half the board
        const across = from + ((far.acrossM - from) * moose.distanceM) / far.distanceM;
        expect(across + far.boardM / 2 < right || across - far.boardM / 2 > left, `from ${from.toFixed(1)}`).toBe(true);
      }
  });

  it('keeps the sliders below every line from a muzzle to a standing board, lillebror\u2019s too', () => {
    // a line from a muzzle up to a point on the board stays above the muzzle all the way: the sliders, below the lowest
    // muzzle and the board's bottom edge, are under every line, wherever they are
    const lowestMuzzleM = muzzleAboveFeetM(KID_SCALE);
    expect(lowestMuzzleM).toBeLessThan(MUZZLE_M);
    expect(lowestMuzzleM).toBeLessThan(TARGET.heightM - TARGET.boardM);
    expect(SLIDER_HEIGHT_M).toBeLessThan(lowestMuzzleM);
  });

  it('stands each slider’s board on a post above the ground', () => {
    expect(SLIDER_BOARD_M).toBeLessThan(SLIDER_HEIGHT_M);
  });

  it('runs every mover clear of the standing targets', () => {
    const targets = rangeTargets();
    for (const m of MOVING_TARGETS) {
      const [right, left] = reach(m);
      for (const s of targets) {
        if (Math.abs(s.distanceM - m.distanceM) > 1.5) continue;
        expect(s.acrossM < right - 1 || s.acrossM > left + 1).toBe(true);
      }
    }
  });

  it('holds the movers in the world with the targets, and a shot knocks the moose where it has run to', () => {
    const props = [...targetSpecs(groundAt), ...moverSpecs(groundAt)],
      w = new PhysicsWorld(RAPIER, {
        data: makeWorld({}),
        heightfield: field,
        props,
        blocks: rangeBlocks(groundAt),
        fineGround: HILL_BOXES,
      }),
      first = TARGET_DISTANCES_M.length, // the moose's index
      mp: MoverPose = { x: 0, z: 0, rotationY: 0 };
    expect(w.joined).toHaveLength(first + MOVING_TARGETS.length);
    let tS = 0;
    for (let k = 0; k < 120; k++) {
      tS += STEP_S;
      MOVING_TARGETS.forEach((m, n) => {
        moverPose(m, tS, mp);
        w.moveStanding(first + n, mp.x, ground, mp.z, mp.rotationY);
      });
      w.step();
    }
    const across = moose.fromM + 2 * moose.speedMps, // 8 m along after 2 s
      there = rangeAt(across, moose.distanceM),
      p = w.propPose(first, pose());
    expect(p.x).toBeCloseTo(there.x, 3); // the physics world's single floats, a kilometre from the origin
    expect(p.z).toBeCloseTo(there.z, 3);
    // a line from in front of the pavilion meets the moose's body where it has run to, beside its post, towards its head
    const hit = newSegmentHit(),
      a = rangeAt(across + 0.5, 5),
      b = rangeAt(across + 0.5, 100);
    expect(w.castSegment(a.x, ground + 1.3, a.z, b.x, ground + 1.3, b.z, null, hit)).toBe(true);
    expect(hit.prop).toBe(first);
    w.knockProp(first, hit.x, hit.y, hit.z, 0, 0, 10);
    expect(w.isLoose(first)).toBe(true);
    w.dispose();
  });
});

/** How far right and left of the firing line's middle mover `m` reaches (m across), facing either way, a slider's board included. */
function reach(m: (typeof MOVING_TARGETS)[number]) {
  return m.kind === MoverKind.MOOSE
    ? [m.fromM - MOOSE.frontM, m.toM + MOOSE.frontM]
    : [m.fromM - SLIDER_BOARD_M / 2, m.toM + SLIDER_BOARD_M / 2];
}
