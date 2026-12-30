import { describe, expect, it } from 'vitest';
import {
  carPush,
  DOWN_SHOVE,
  HEAD,
  HIT_MIN_MS,
  knockOver,
  L_FOOT,
  L_HIP,
  L_SHOULDER,
  POINTS,
  pointGap,
  R_HIP,
  R_SHOULDER,
  RAGDOLL_STICKS,
  type Ragdoll,
  type RagdollWorld,
  ragdollCentre,
  STEP_S,
  shoveRagdoll,
  standingPose,
  stepRagdoll,
} from '#game/sim/ragdoll';
import { makeRnd } from '#world/random';

// Flat ground at y = 0 and no houses, unless a test adds a wall.
const flat: RagdollWorld = { groundAt: () => 0, collide: () => false };
// A car at the origin driving north (towards -z) at v m/s; the person stands just in front of it, facing it.
const car = (v: number) => ({ x: 0, z: 0, v, vh: 0 });
const person = { x: 0, z: -2, h: Math.PI };
// A car's hit as the game makes it: null when the car doesn't knock them over.
function knockByCar(
  who: { x: number; z: number; h: number },
  hitter: Parameters<typeof carPush>[1],
  world: RagdollWorld,
  roll: () => number,
  scale = 1,
): Ragdoll | null {
  const push = carPush(who, hitter);
  return push && knockOver(who, push, world, roll, scale);
}

function run(r: Ragdoll, seconds: number, world = flat) {
  for (let t = 0; t < seconds; t += STEP_S) stepRagdoll(r, world);
}
function minY(r: Ragdoll) {
  let y = Infinity;
  for (let i = 0; i < POINTS; i++) y = Math.min(y, r.pos[i * 3 + 1]);
  return y;
}

describe('standingPose', () => {
  it('stands on the ground at the given spot, head up, facing h', () => {
    const p = standingPose(5, 7, 0, 2);
    expect(p[HEAD * 3]).toBeCloseTo(5);
    expect(p[HEAD * 3 + 1]).toBeCloseTo(3.62);
    expect(p[HEAD * 3 + 2]).toBeCloseTo(7);
    expect(p[L_FOOT * 3 + 1]).toBeCloseTo(2.02);
    // facing h = 0 (north, -z): their left is west
    expect(p[L_FOOT * 3]).toBeLessThan(5);
  });
});

describe('knockOver with a push that is no car', () => {
  it('throws them the way the push goes, with no car in sight', () => {
    const r = knockOver(person, { fx: 1, fz: 0, speed: 10, left: 0 }, flat, () => 0.5);
    run(r, 0.3);
    expect(ragdollCentre(r).x).toBeGreaterThan(person.x + 1);
  });
});

describe('knockOver', () => {
  it('only pushes aside below the hit speed', () => {
    expect(knockByCar(person, car(HIT_MIN_MS - 0.1), flat, () => 0.5)).toBeNull();
    expect(knockByCar(person, car(HIT_MIN_MS + 0.1), flat, () => 0.5)).not.toBeNull();
  });

  it('misses someone beside or behind the car, who is only pushed aside', () => {
    // 1.6 m to the side of a car about 1.8 m wide: inside the crowd's 2.3 m push circle, but clear of the bumper
    expect(knockByCar({ x: 1.6, z: -1, h: 0 }, car(12), flat, () => 0.5)).toBeNull();
    expect(knockByCar({ x: 0.5, z: 1, h: 0 }, car(12), flat, () => 0.5)).toBeNull();
    expect(knockByCar({ x: 1, z: -2, h: 0 }, car(12), flat, () => 0.5)).not.toBeNull();
  });

  it('is as big as the pedestrian it replaces', () => {
    const r = knockByCar(person, car(12), flat, () => 0.5, 0.9) as Ragdoll;
    expect(r.pos[HEAD * 3 + 1]).toBeCloseTo(1.62 * 0.9);
    run(r, 12);
    expect(r.state).toBe('done');
    expect(r.pos[HEAD * 3 + 1]).toBeCloseTo(1.62 * 0.9);
  });

  it('counts speed in reverse too, and throws them the way the car moves', () => {
    const r = knockByCar({ x: 0, z: 2, h: 0 }, car(-8), flat, () => 0.5) as Ragdoll;
    run(r, 0.5);
    expect(ragdollCentre(r).z).toBeGreaterThan(2.5);
  });
});

describe('stepRagdoll', () => {
  it('throws them forward and up, then they land and lie still', () => {
    const r = knockByCar(person, car(12), flat, () => 0.5) as Ragdoll;
    run(r, 0.25);
    expect(ragdollCentre(r).z).toBeLessThan(-3);
    expect(minY(r)).toBeGreaterThan(0.1);
    run(r, 3);
    expect(r.state).toBe('lie');
    // lying down, not standing: the head is near the ground
    expect(r.pos[HEAD * 3 + 1]).toBeLessThan(0.6);
  });

  it('a faster car throws them further', () => {
    const slow = knockByCar(person, car(6), flat, () => 0.5) as Ragdoll,
      fast = knockByCar(person, car(16), flat, () => 0.5) as Ragdoll;
    run(slow, 3);
    run(fast, 3);
    expect(ragdollCentre(fast).z).toBeLessThan(ragdollCentre(slow).z - 3);
  });

  it('keeps every stick near its length and every point above the ground, however wild the throw', () => {
    // facing the car, and turned 45° to it: a spin turns them either way, rather than squeezing their shoulders
    for (const [roll, h] of [
      [0, Math.PI],
      [0.9, Math.PI],
      [1, Math.PI],
      [1, Math.PI / 4],
      [0, Math.PI / 4],
    ]) {
      const r = knockByCar({ ...person, h }, car(20), flat, () => roll) as Ragdoll;
      for (let t = 0; t < 4; t += STEP_S) {
        stepRagdoll(r, flat);
        expect(minY(r)).toBeGreaterThanOrEqual(0.1 - 1e-6);
        for (const s of RAGDOLL_STICKS) expect(Math.abs(pointGap(r, s.a, s.b) - s.length)).toBeLessThan(0.15);
      }
    }
  });

  it('spins them as one body, whichever way they faced: the throw squeezes neither the shoulders nor the hips', () => {
    // the two ends of each pair are at the same height, so only a turn (and not the flip, which throws the feet faster
    // than the head) can move one along the line to the other
    for (const h of [Math.PI, Math.PI / 4, Math.PI / 2, 0.3]) {
      const r = knockByCar({ ...person, h }, car(14), flat, () => 1) as Ragdoll;
      for (const [a, b] of [
        [L_SHOULDER * 3, R_SHOULDER * 3],
        [L_HIP * 3, R_HIP * 3],
      ]) {
        let apart = 0; // how fast the two move apart, times their gap: the points' speeds are pos - prev over one step
        for (let k = 0; k < 3; k++)
          apart += (r.pos[b + k] - r.pos[a + k]) * (r.pos[b + k] - r.prev[b + k] - (r.pos[a + k] - r.prev[a + k]));
        expect(Math.abs(apart / STEP_S)).toBeLessThan(0.01);
      }
    }
  });

  it('throws each one differently: the rolls turn them and change how they fly', () => {
    // the shoulders' line seen from above, 0.3 s in: a spin turns it, where the average throw keeps it square to the car
    const shoulders = (roll: () => number) => {
      const r = knockByCar(person, car(14), flat, roll) as Ragdoll;
      run(r, 0.3);
      const dx = r.pos[R_SHOULDER * 3] - r.pos[L_SHOULDER * 3],
        dz = r.pos[R_SHOULDER * 3 + 2] - r.pos[L_SHOULDER * 3 + 2];
      return { turn: Math.atan2(dz, -dx), headY: r.pos[HEAD * 3 + 1] };
    };
    const average = shoulders(() => 0.5);
    expect(average.turn).toBeCloseTo(0, 1); // facing the car, their right is west: square to it
    const turns = [1, 2, 3, 4, 5].map(seed => shoulders(makeRnd(seed)).turn);
    expect(Math.max(...turns) - Math.min(...turns)).toBeGreaterThan(0.3);
    expect(shoulders(() => 1).headY).not.toBeCloseTo(shoulders(() => 0).headY, 1);
  });

  it('gets back up where they landed and is done', () => {
    const r = knockByCar(person, car(10), flat, () => 0.2) as Ragdoll;
    run(r, 12);
    expect(r.state).toBe('done');
    const { x, z } = ragdollCentre(r),
      stand = standingPose(x, z, r.h, 0);
    for (let i = 0; i < POINTS * 3; i++) expect(r.pos[i]).toBeCloseTo(stand[i], 5);
  });

  it('stops at a house wall', () => {
    // a wall along z = -4: nothing gets past it
    const wall: RagdollWorld = {
      groundAt: () => 0,
      collide: o => {
        if (o.z > -4 + 0.1) return false;
        o.z = -4 + 0.1;
        return true;
      },
    };
    const r = knockByCar(person, car(18), wall, () => 0.5) as Ragdoll;
    for (let t = 0; t < 3; t += STEP_S) {
      stepRagdoll(r, wall);
      for (let i = 0; i < POINTS; i++) expect(r.pos[i * 3 + 2]).toBeGreaterThan(-4.05);
    }
  });

  it('a car drives the lying body ahead of it', () => {
    const r = knockByCar(person, car(6), flat, () => 0.5) as Ragdoll;
    run(r, 3);
    const before = ragdollCentre(r);
    // drive through from the south at 5 m/s: the car's circle sweeps over the body
    for (let z = before.z + 3, t = 0; t < 1.2; t += STEP_S, z -= 5 * STEP_S)
      stepRagdoll(r, flat, [{ x: before.x, z, r: 1.6 }]);
    expect(ragdollCentre(r).z).toBeLessThan(before.z - 1.5);
  });

  it('a car landing on the body moves it out without firing it off', () => {
    const r = knockByCar(person, car(6), flat, () => 0.5) as Ragdoll;
    run(r, 3);
    const c = ragdollCentre(r);
    // the car's circle appears right on top of the body and stays there: it would move points up to 1.6 m at once
    let fastest = 0;
    for (let s = 0; s < 30; s++) {
      stepRagdoll(r, flat, [{ x: c.x, z: c.z + 0.3, r: 1.6 }]);
      for (let i = 0; i < POINTS * 3; i += 3)
        fastest = Math.max(fastest, Math.hypot(r.pos[i] - r.prev[i], r.pos[i + 2] - r.prev[i + 2]) / STEP_S);
    }
    expect(fastest).toBeLessThan(15);
  });

  it("doesn't get up while the car is still shoving them", () => {
    const r = knockByCar(person, car(6), flat, () => 0.5) as Ragdoll;
    run(r, 3);
    const c = ragdollCentre(r);
    // the car creeps into the body at 1 m/s for longer than they'd lie
    for (let t = 0, z = c.z + 1.6; t < 4; t += STEP_S, z -= STEP_S) stepRagdoll(r, flat, [{ x: c.x, z, r: 1.6 }]);
    expect(r.state).toBe('lie');
    run(r, 5);
    expect(r.state).toBe('done');
  });

  it('is deterministic: the same stream throws the same way', () => {
    const a = knockByCar(person, car(14), flat, makeRnd(7)) as Ragdoll,
      b = knockByCar(person, car(14), flat, makeRnd(7)) as Ragdoll;
    run(a, 2);
    run(b, 2);
    expect(a.pos).toEqual(b.pos);
  });
});

describe('shoveRagdoll: a hit on someone already down (#2909)', () => {
  // knocked over by a slow car and left to settle: lying still on flat ground
  const lying = () => {
    const r = knockByCar(person, car(6), flat, () => 0.5) as Ragdoll;
    for (let t = 0; r.state !== 'lie' && t < 6; t += STEP_S) stepRagdoll(r, flat);
    expect(r.state).toBe('lie');
    return r;
  };
  const fastest = (r: Ragdoll) => {
    let v = 0;
    for (let i = 0; i < POINTS * 3; i += 3)
      v = Math.max(v, Math.hypot(r.pos[i] - r.prev[i], r.pos[i + 1] - r.prev[i + 1], r.pos[i + 2] - r.prev[i + 2]));
    return v / STEP_S;
  };
  // how far the hips go east from a jolt east at speedMs, once the body lies still again
  const slide = (speedMs: number) => {
    const r = lying(),
      from = ragdollCentre(r);
    expect(shoveRagdoll(r, 1, 0, speedMs)).toBe(true);
    for (let t = 0; r.state === 'fly' && t < 6; t += STEP_S) stepRagdoll(r, flat);
    return ragdollCentre(r).x - from.x;
  };

  it('sets the body flying again along the hit, and starts its lie over', () => {
    const r = lying();
    run(r, 1);
    const from = ragdollCentre(r);
    expect(shoveRagdoll(r, 1, 0, 4)).toBe(true);
    expect(r.state).toBe('fly');
    expect(r.t).toBe(0);
    run(r, 1.5);
    expect(ragdollCentre(r).x).toBeGreaterThan(from.x + 0.3);
    expect(r.state).toBe('lie');
    expect(r.t).toBeLessThan(1.5); // lying anew, not 2.5 s on from the first time
  });

  it('a kick moves them about a metre, the shovel about two, and no hit further than the cap', () => {
    expect(slide(3.75)).toBeGreaterThan(0.5); // a kick: half its 7.5 m/s
    expect(slide(3.75)).toBeLessThan(1.4);
    expect(slide(5)).toBeGreaterThan(1.2); // the shovel: half its 10 m/s, at the cap
    expect(slide(5)).toBeLessThan(2.3);
    expect(slide(40)).toBeCloseTo(slide(DOWN_SHOVE.MAX_MS), 5);
  });

  it('caps the speed, sets it rather than adding to it, and moves the body once per cooldown', () => {
    const r = lying();
    expect(shoveRagdoll(r, 1, 0, 50)).toBe(true);
    expect(fastest(r)).toBeLessThanOrEqual(DOWN_SHOVE.MAX_MS * Math.hypot(1, DOWN_SHOVE.LIFT) + 1e-6);
    expect(shoveRagdoll(r, 1, 0, 50)).toBe(false); // the next hit of a stream, in the same step
    stepRagdoll(r, flat);
    expect(shoveRagdoll(r, 1, 0, 50)).toBe(false);
    run(r, DOWN_SHOVE.COOL_S);
    expect(shoveRagdoll(r, 1, 0, 50)).toBe(true);
    expect(fastest(r)).toBeLessThanOrEqual(DOWN_SHOVE.MAX_MS * Math.hypot(1, DOWN_SHOVE.LIFT) + 1e-6);
  });

  it('knocks someone getting up back over', () => {
    const r = lying();
    for (let t = 0; r.state !== 'up' && t < 4; t += STEP_S) stepRagdoll(r, flat);
    expect(r.state).toBe('up');
    stepRagdoll(r, flat);
    expect(shoveRagdoll(r, 0, 1, 3)).toBe(true);
    expect(r.state).toBe('fly');
    for (let t = 0; r.state === 'fly' && t < 6; t += STEP_S) stepRagdoll(r, flat);
    expect(r.state).toBe('lie'); // lying again, flat on the ground, before they get up anew
    expect(minY(r)).toBeLessThan(0.2);
  });

  it("leaves a car's throw alone: no jolt as it is knocked over, nor while it flies faster than a jolt", () => {
    const thrown = () => knockByCar(person, car(16), flat, () => 0.5) as Ragdoll,
      alone = thrown();
    run(alone, 1.5);
    const r = thrown();
    expect(shoveRagdoll(r, 0, 1, 5)).toBe(false); // the same step it was hit: a shotgun's later pellets
    let refused = 0;
    for (let t = 0; t < 1.5; t += STEP_S) {
      if (t > DOWN_SHOVE.COOL_S && t < 0.5 && !shoveRagdoll(r, 0, 1, 5)) refused++; // a kick as it flies
      stepRagdoll(r, flat);
    }
    expect(refused).toBeGreaterThan(0);
    expect(ragdollCentre(r).z).toBeCloseTo(ragdollCentre(alone).z, 5); // thrown as far as with no kick
  });

  it('gets them up once down DOWN_MAX_S from when they fell, however often they are hit, and then takes no jolt', () => {
    const r = lying();
    let jolts = 0;
    for (let t = 0; r.state !== 'done' && t < 20; t += STEP_S) {
      if (shoveRagdoll(r, 1, 0, 2)) jolts++;
      stepRagdoll(r, flat);
    }
    expect(r.state).toBe('done');
    expect(jolts).toBeGreaterThan(10);
    expect(r.downS).toBeLessThan(DOWN_SHOVE.DOWN_MAX_S + 3); // up, at most a settle and a get-up past the cap
    expect(shoveRagdoll(r, 1, 0, 2)).toBe(false);
  });
});
