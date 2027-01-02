import { describe, expect, it } from 'vitest';
import { LOST_MAX_S, type Npc } from '#game/pedestrians';
import { GRUMBLE_NEAR_M, JoltBy, KNOCKED_OUT_S, Ragdolls } from '#game/ragdolls';
import { FIGHTER, isUtslagen, newFighter, stepFighter, Team } from '#game/sim/fighter';
import { DOWN_SHOVE, HIT_MIN_MS, type HitCar } from '#game/sim/ragdoll';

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

describe('Ragdolls.nudge: a hit on someone already down (#2909)', () => {
  // the game's frames: update steps the physics at most four steps a call
  const tick = (ragdolls: Ragdolls, seconds: number) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) ragdolls.update(1 / 60);
  };
  function downed(starNow = true) {
    const rig = setUp(false, starNow),
      jolts: { speedMs: number; line: string | null }[] = [];
    const g = (rig.ragdolls as unknown as { g: { jolted: unknown; hearer: unknown; toasting: boolean } }).g,
      you = { x: 0, z: 0 };
    g.hearer = you;
    g.toasting = false;
    g.jolted = (_n: Npc, _x: number, _z: number, speedMs: number, line: { sv: string } | null) =>
      jolts.push({ speedMs, line: line?.sv ?? null });
    const n = person();
    rig.hit(n);
    tick(rig.ragdolls, 2); // landed and lying
    return { ...rig, n, jolts, you, g };
  }

  it("moves the body of someone down, adding none, and refuses someone who isn't", () => {
    const { ragdolls, n, jolts } = downed(),
      at = { x: 0, z: 0 };
    ragdolls.hipsOf(n, at);
    const fromX = at.x;
    expect(ragdolls.nudge(n, 1, 0, 4)).toBe(true);
    expect(ragdolls.count).toBe(1);
    tick(ragdolls, 1);
    ragdolls.hipsOf(n, at);
    expect(at.x).toBeGreaterThan(fromX + 0.3);
    expect(jolts.length).toBe(1);
    expect(jolts[0]!.speedMs).toBe(4);
    expect(ragdolls.nudge(person(5), 1, 0, 4)).toBe(false);
    expect(ragdolls.hipsOf(person(5), at)).toBe(false);
  });

  it('caps the jolt it reports, and moves a body once per cooldown, as a minigun stream hits it', () => {
    const { ragdolls, n, jolts } = downed();
    let moved = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      if (ragdolls.nudge(n, 1, 0, 40)) moved++;
      tick(ragdolls, 1 / 60);
    }
    expect(moved).toBeLessThanOrEqual(Math.ceil(1 / DOWN_SHOVE.COOL_S));
    expect(Math.max(...jolts.map(j => j.speedMs))).toBe(DOWN_SHOVE.MAX_MS);
  });

  it('a run of kicks on someone down is one knock-down crime, a fighter none', () => {
    const { ragdolls, n, stars } = downed();
    tick(ragdolls, 1.1); // past the car's crash's STAR_COOL_S
    const was = stars();
    for (let i = 0; i < 5; i++) {
      ragdolls.nudge(n, 1, 0, 3, JoltBy.YOUR_KNOCK);
      tick(ragdolls, 0.3);
    }
    expect(stars()).toBe(was + 1); // the first kick's, the rest within its STAR_COOL_S
    tick(ragdolls, 1.6); // past it
    ragdolls.nudge(n, 1, 0, 3, JoltBy.YOUR_KNOCK);
    expect(stars()).toBe(was + 2);
    const f = downed();
    f.n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    tick(f.ragdolls, 1.1);
    const fWas = f.stars();
    f.ragdolls.nudge(f.n, 1, 0, 3, JoltBy.YOUR_KNOCK);
    expect(f.stars()).toBe(fWas);
  });

  it("your shot adds no crime of its own (the shot is one already), nor does anyone else's jolt", () => {
    const { ragdolls, n, stars } = downed(),
      was = stars();
    tick(ragdolls, 3.1);
    ragdolls.nudge(n, 1, 0, 3, JoltBy.YOUR_SHOT);
    tick(ragdolls, 0.3);
    ragdolls.nudge(n, 1, 0, 3);
    expect(stars()).toBe(was);
  });

  // jolts for 6 s, one every 0.3 s, by `by`: how many of them came with a line
  const grumbles = (rig: ReturnType<typeof downed>, by: JoltBy) => {
    for (let t = 0; t < 6; t += 0.3) {
      rig.ragdolls.nudge(rig.n, 1, 0, 2, by);
      tick(rig.ragdolls, 0.3);
    }
    return rig.jolts.filter(j => j.line).length;
  };

  it('they grumble now and then at your jolts, not at every one, and a fighter never does', () => {
    const rig = downed(),
      lines = grumbles(rig, JoltBy.YOUR_SHOT);
    expect(lines).toBeGreaterThan(0);
    expect(lines).toBeLessThan(rig.jolts.length / 2);
    const f = downed();
    f.n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    expect(grumbles(f, JoltBy.YOUR_KNOCK)).toBe(0);
  });

  it("don't grumble at someone else's jolt, out of your hearing, nor over a toast", () => {
    expect(grumbles(downed(), JoltBy.OTHER)).toBe(0);
    const far = downed();
    far.you.x = GRUMBLE_NEAR_M + 5;
    expect(grumbles(far, JoltBy.YOUR_KNOCK)).toBe(0);
    const toasting = downed();
    toasting.g.toasting = true;
    expect(grumbles(toasting, JoltBy.YOUR_KNOCK)).toBe(0);
  });

  it('nobody stays down past DOWN_MAX_S from the fall, but a fighter floored for the round still lies there', () => {
    const { ragdolls, n } = downed();
    for (let t = 0; t < DOWN_SHOVE.DOWN_MAX_S + 3 && n.down; t += 0.3) {
      ragdolls.nudge(n, 1, 0, 2);
      tick(ragdolls, 0.3);
    }
    expect(n.down).toBe(false);
    const f = downed();
    f.n.fighter = { ...newFighter(Team.TARGETS, FIGHTER.DUMMY_HP, true), outS: Infinity };
    for (let t = 0; t < 20; t += 0.3) {
      f.ragdolls.nudge(f.n, 1, 0, 2);
      tick(f.ragdolls, 0.3);
    }
    expect(f.n.down).toBe(true);
    expect(f.ragdolls.nudge(f.n, 1, 0, 2)).toBe(true); // and still jolts
  });

  it('keeps someone a headshot knocked out down KNOCKED_OUT_S, jolts or not, then gets them up (knockOut)', () => {
    const { ragdolls, n } = downed();
    expect(ragdolls.knockOut(n)).toBe(true);
    for (let t = 0; t < KNOCKED_OUT_S - 1; t += 0.3) {
      ragdolls.nudge(n, 1, 0, 2);
      tick(ragdolls, 0.3);
    }
    expect(n.down).toBe(true); // long past LIE_S and DOWN_MAX_S
    tick(ragdolls, 5);
    expect(n.down).toBe(false);
  });

  it("knocks out no one who isn't down, nor a fighter, whose knock-out is the fight's", () => {
    const { ragdolls } = setUp();
    expect(ragdolls.knockOut(person())).toBe(false);
    const f = downed();
    f.n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP, false);
    expect(f.ragdolls.knockOut(f.n)).toBe(false);
  });

  it('gets a fighter up on his own clock, FIGHTER_DOWN_MAX_S from the fall, however he is hit lying there', () => {
    const { ragdolls, hit } = setUp(),
      n = person();
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    hit(n);
    let t = 0;
    for (; t < DOWN_SHOVE.DOWN_MAX_S && n.down; t += 0.3) {
      ragdolls.nudge(n, 1, 0, 2);
      tick(ragdolls, 0.3);
    }
    expect(n.down).toBe(false);
    expect(t).toBeLessThan(DOWN_SHOVE.FIGHTER_DOWN_MAX_S + 2); // a settle and a get-up past it, not the villagers' 8 s
  });

  it('lays a fighter down with his health to wait for a hit, then gets him up on his own clock from it', () => {
    const { ragdolls, npcs } = setUp(),
      n = person();
    npcs.push(n);
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    expect(ragdolls.layDown(n, 0, 1)).toBe(true);
    expect(n.down).toBe(true);
    expect(ragdolls.layDown(n, 0, 1)).toBe(false); // down already
    tick(ragdolls, 20); // left alone, far past any clock: he waits
    expect(n.down).toBe(true);
    expect(n.fighter.hp).toBe(FIGHTER.DUMMY_HP);
    n.fighter.hp -= 20; // a kick takes some of his health where he lies
    expect(ragdolls.nudge(n, 1, 0, 2)).toBe(true); // and jolts him
    let t = 0;
    for (; t < 20 && n.down; t += 0.05) tick(ragdolls, 0.05);
    expect(n.down).toBe(false);
    expect(t).toBeLessThan(DOWN_SHOVE.FIGHTER_DOWN_MAX_S + 2); // up on a fighter's clock from the kick
  });

  it('lays no one down who is no fighter', () => {
    const { ragdolls } = setUp();
    expect(ragdolls.layDown(person(), 0, 1)).toBe(false);
  });

  it('keeps a training dummy knocked out where he lies down while he is out, then gets him up', () => {
    const { ragdolls, hit } = setUp(),
      n = person();
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    hit(n);
    tick(ragdolls, 2); // landed and lying, 2.5 s from getting up on the clock of his fall
    n.fighter.outS = FIGHTER.UTSLAGEN_S; // the hit that emptied him landed now
    ragdolls.knockedOutLying(n, false);
    let t = 0;
    for (; t < 20 && n.down; t += 0.05) {
      if (isUtslagen(n.fighter)) expect(n.down).toBe(true);
      stepFighter(n.fighter, 0.05);
      tick(ragdolls, 0.05);
    }
    expect(n.down).toBe(false);
    expect(t).toBeGreaterThan(FIGHTER.UTSLAGEN_S);
    expect(t).toBeLessThan(DOWN_SHOVE.FIGHTER_DOWN_MAX_S + 2); // a get-up past it, not for good
  });

  it('puts a training dummy knocked out as he got up back down until he comes to', () => {
    const { ragdolls, hit } = setUp(),
      n = person();
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    hit(n);
    const body = (ragdolls as unknown as { bodies: { r: { state: string } }[] }).bodies[0]!;
    for (let t = 0; t < 10 && body.r.state !== 'up'; t += 0.05) tick(ragdolls, 0.05);
    expect(body.r.state).toBe('up');
    n.fighter.outS = FIGHTER.UTSLAGEN_S;
    ragdolls.knockedOutLying(n, false);
    tick(ragdolls, 0.1);
    expect(body.r.state).not.toBe('up');
    for (let t = 0; t < FIGHTER.UTSLAGEN_S; t += 0.05) {
      expect(n.down).toBe(true);
      stepFighter(n.fighter, 0.05);
      tick(ragdolls, 0.05);
    }
    tick(ragdolls, 5);
    expect(n.down).toBe(false);
  });

  it('puts a challenge fighter knocked out as he got up back down, for good', () => {
    const { ragdolls, hit } = setUp(),
      n = person();
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP, true);
    hit(n);
    const body = (ragdolls as unknown as { bodies: { r: { state: string } }[] }).bodies[0]!;
    for (let t = 0; t < 10 && body.r.state !== 'up'; t += 0.05) tick(ragdolls, 0.05);
    expect(body.r.state).toBe('up');
    n.fighter.outS = Infinity; // the hit that emptied him landed now
    tick(ragdolls, 20);
    expect(n.down).toBe(true);
  });
});
