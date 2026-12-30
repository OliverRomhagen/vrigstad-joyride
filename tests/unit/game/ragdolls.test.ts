import { describe, expect, it } from 'vitest';
import { LOST_MAX_S, type Npc } from '#game/pedestrians';
import { Ragdolls } from '#game/ragdolls';
import { FIGHTER, newFighter, Team } from '#game/sim/fighter';
import { HIT_MIN_MS, type HitCar } from '#game/sim/ragdoll';

// Flat ground with no houses; your car drives north (towards -z) at 14 m/s, 2 m south of each person it hits.
const flat = { groundAt: () => 0, collide: () => false };
const person = (x = 0): Npc => ({ x, z: 0, h: 0, scale: 1, idle: 0 }) as Npc;

/** `starNow` false: each knock-down gives no star itself, as with the witnesses, whose deeds tell crashes apart */
function setUp(coarse = false, starNow = true) {
  const npcs: Npc[] = [];
  const drive = { pcar: { x: 0, z: 2, v: 14, vh: 0 } as HitCar | null };
  let stars = 0;
  const knocked: Npc[] = []; // who each knock-down was asked about
  const ragdolls = new Ragdolls({
    world: flat,
    crowd: { npcs },
    coarse,
    get pcar() {
      return drive.pcar;
    },
    knockedDown: n => {
      knocked.push(n);
      stars++;
      return starNow;
    },
  });
  // the crowd's side of a hit: it takes the person out of its hands when the hook says so
  const hit = (n: Npc, car: HitCar | null = drive.pcar) => {
    if (!npcs.includes(n)) npcs.push(n);
    const down = ragdolls.hit(n, car ?? { x: 0, z: 2 });
    if (down) n.down = true;
    return down;
  };
  return { ragdolls, npcs, drive, hit, stars: () => stars, knocked };
}

describe('Ragdolls', () => {
  it('knocks over a person your car hits at speed, and that costs a star', () => {
    const { ragdolls, hit, stars, knocked } = setUp();
    const n = person();
    expect(hit(n)).toBe(true);
    expect(ragdolls.count).toBe(1);
    expect(stars()).toBe(1);
    expect(knocked).toEqual([n]); // the star is asked about them: the witnesses leave out one your shot floored
  });

  it('gives one star for everyone hit in the same crash, and another for a later one', () => {
    const { ragdolls, hit, stars } = setUp();
    hit(person(0));
    hit(person(0.5));
    expect(stars()).toBe(1);
    ragdolls.update(3.1);
    hit(person(-0.5));
    expect(stars()).toBe(2);
  });

  it('holds no cooldown for a knock-down that gave no star now, so the next one 2 s later is still raised', () => {
    const { ragdolls, hit, stars } = setUp(false, false);
    hit(person(0)); // behind a barn: nobody saw it
    ragdolls.update(2);
    hit(person(0.5)); // in front of a crowd
    expect(stars()).toBe(2);
  });

  it('keeps a car knock and a knock on foot (melee) close together to one star', () => {
    const { ragdolls, hit, stars } = setUp();
    hit(person(0));
    ragdolls.costStar(person(1)); // a kick a moment later
    expect(stars()).toBe(1);
    ragdolls.update(3.1);
    ragdolls.costStar(person(1));
    expect(stars()).toBe(2);
  });

  it('leaves people to be pushed aside by other cars, by a slow car, and when on foot', () => {
    const { ragdolls, drive, hit, stars } = setUp();
    expect(hit(person(), { x: 0, z: 2, v: 14, vh: 0 })).toBe(false); // not your car
    drive.pcar = { x: 0, z: 2, v: 2, vh: 0 };
    expect(hit(person())).toBe(false);
    drive.pcar = null;
    expect(hit(person())).toBe(false);
    expect(ragdolls.count).toBe(0);
    expect(stars()).toBe(0);
  });

  it('keeps at most 6 down at once, 3 on a touch screen', () => {
    for (const [coarse, max] of [
      [false, 6],
      [true, 3],
    ] as const) {
      const { ragdolls, hit } = setUp(coarse);
      for (let i = 0; i < 8; i++) hit(person(i * 0.1));
      expect(ragdolls.count).toBe(max);
    }
  });

  it('throws someone a shot pushes the way the push goes, with no car and no star', () => {
    const { ragdolls, npcs, stars } = setUp();
    const n = person();
    npcs.push(n);
    expect(ragdolls.push(n, 1, 0, 10)).toBe(true); // east, at 10 m/s
    expect(n.down).toBe(true);
    expect(stars()).toBe(0);
    for (let t = 0; t < 30 && ragdolls.count; t += 1 / 60) ragdolls.update(1 / 60);
    expect(n.down).toBe(false);
    expect(n.x).toBeGreaterThan(1); // landed east of where they stood
    expect(Math.abs(n.z)).toBeLessThan(n.x); // and more east than north or south
  });

  it('costs a star for your own shot that knocks someone over, one for a run of them, and none for a fighter', () => {
    const { ragdolls, npcs, stars } = setUp();
    const a = person(),
      b = person(3),
      f = person(6);
    f.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    npcs.push(a, b, f);
    expect(ragdolls.push(a, 1, 0, 10, true)).toBe(true);
    expect(stars()).toBe(1);
    expect(ragdolls.push(b, 1, 0, 10, true)).toBe(true); // the same run of shots: the same crime
    expect(stars()).toBe(1);
    ragdolls.update(4); // past the star's cooldown
    expect(ragdolls.push(f, 1, 0, 10, true)).toBe(true);
    expect(stars()).toBe(1);
  });

  it('refuses a push slower than a car must be to knock anyone over', () => {
    const { ragdolls, npcs } = setUp();
    const n = person();
    npcs.push(n);
    expect(ragdolls.push(n, 1, 0, HIT_MIN_MS - 0.1)).toBe(false);
    expect(n.down).toBeFalsy();
  });

  it('tips a floored fighter over where they stood, at a push too slow for anyone else', () => {
    const { ragdolls, npcs } = setUp();
    // several in turn, as each push takes the next rolls of the throw's spin and tumble
    const fighters = [0, 10, 20, 30, 40].map(x => ({ ...person(x), fighter: { outS: 5 } }) as Npc);
    const head = { x: 0, y: 0, z: 0 };
    for (const n of fighters) {
      npcs.push(n);
      expect(ragdolls.push(n, 1, 0, FIGHTER.UTSLAGEN_THROW_MS)).toBe(true);
    }
    for (let t = 0; t < 1.5; t += 1 / 60) ragdolls.update(1 / 60);
    for (const n of fighters) {
      expect(ragdolls.headOf(n, head)).toBe(true); // where the birds go round
      expect(head.y).toBeLessThan(0.5); // lying by now
    }
    for (let t = 0; t < 30 && ragdolls.count; t += 1 / 60) ragdolls.update(1 / 60);
    for (const [i, n] of fighters.entries()) {
      expect(ragdolls.headOf(n, head)).toBe(false); // up again
      expect(Math.hypot(n.x - i * 10, n.z)).toBeLessThan(1.5); // about a body's length, not the 2.5 m or more a throw flies
    }
  });

  it('leaves a fighter still standing to the push anyone needs', () => {
    const { ragdolls, npcs } = setUp();
    const n = { ...person(), fighter: { outS: 0 } } as Npc;
    npcs.push(n);
    expect(ragdolls.push(n, 1, 0, FIGHTER.UTSLAGEN_THROW_MS)).toBe(false);
  });

  it('throws a shot with no way along the ground as it throws one going south', () => {
    const landing = (dx: number, dz: number) => {
      const { ragdolls, npcs } = setUp();
      const n = person();
      npcs.push(n);
      expect(ragdolls.push(n, dx, dz, 10)).toBe(true);
      for (let t = 0; t < 30 && ragdolls.count; t += 1 / 60) ragdolls.update(1 / 60);
      return [n.x, n.z];
    };
    expect(landing(0, 0)).toEqual(landing(0, 1)); // same seed, so the same throw
  });

  it('refuses a push on someone already down, and one past the most that can be down', () => {
    const { ragdolls, npcs } = setUp();
    const n = person();
    npcs.push(n);
    expect(ragdolls.push(n, 0, -1, 10)).toBe(true);
    expect(ragdolls.push(n, 0, -1, 10)).toBe(false); // already down
    expect(ragdolls.count).toBe(1);
    for (let i = 1; i < 6; i++) expect(ragdolls.push(person(i), 0, -1, 10)).toBe(true);
    const seventh = person(7);
    expect(ragdolls.push(seventh, 0, -1, 10)).toBe(false);
    expect(seventh.down).toBeFalsy(); // left standing
    expect(ragdolls.count).toBe(6);
  });

  it('hands them back to the crowd once they are up, running back to their path', () => {
    const { ragdolls, hit } = setUp();
    const n = person();
    hit(n);
    for (let t = 0; t < 30 && ragdolls.count; t += 1 / 60) ragdolls.update(1 / 60);
    expect(ragdolls.count).toBe(0);
    expect(n.down).toBe(false);
    expect(n.lost).toBe(LOST_MAX_S);
    expect(n.z).toBeLessThan(-1); // thrown the way the car was going
  });

  it('draws them between the last two physics steps, so they move on every frame of a 120 Hz screen', () => {
    const { ragdolls, hit } = setUp();
    hit(person());
    const [b] = ragdolls.bodies;
    ragdolls.update(1 / 60); // one step, nothing left over: drawn where the step started
    expect(b.shown).toEqual(b.was);
    const before = b.shown[0 * 3 + 2];
    ragdolls.update(1 / 120); // no step yet: drawn half way to it
    const half = b.shown[0 * 3 + 2];
    expect(half).toBeCloseTo((b.was[2] + b.r.pos[2]) / 2, 9);
    expect(half).toBeLessThan(before); // flying north, towards -z
    ragdolls.update(1 / 120); // the next step
    expect(b.shown[2]).toBeLessThan(half);
  });

  it('forgets someone who despawns while down', () => {
    const { ragdolls, npcs, hit } = setUp();
    hit(person());
    npcs.length = 0;
    ragdolls.update(1 / 60);
    expect(ragdolls.count).toBe(0);
  });
});
