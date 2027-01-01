import { describe, expect, it } from 'vitest';
import { CAT_DOG_PALS, CatState, dogFriends } from '#game/cats';
import { ClosingTime, LEAVE_LINES } from '#game/closing-time';
import { OWNER_UV, worldToYard, YARD, yardToWorld } from '#game/skroten-yard';
import { type DogCar, DogMode, dogLegs, NIP_HP, NIP_M, PET_M, SENT_LINE, YardDog } from '#game/yard-dog';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { colony } from './cat-colony';

const STEP_S = 1 / 60;
const PLAY_RUN_MS = 3.8, // his fastest in tag (PLAY_MS in yard-dog.ts)
  PLAY_FLEE_MS = 2.8; // and chased in it (m/s)

// Bulten in an empty yard: the fence's rectangle in the yard's frame, nothing to collide with. You stand at (u, v) of the
// yard's frame; v < 0 is outside the gate.
function yardDog(
  o: { u?: number; v?: number; stars?: number; riding?: boolean; sent?: boolean; canSpeak?: boolean } = {},
) {
  const you = yardToWorld(o.u ?? 0, o.v ?? -40),
    said: string[] = [],
    shoves: { dx: number; dz: number; hp: number }[] = [],
    scares: { x: number; z: number }[] = [],
    plays: boolean[] = [],
    meetings: boolean[] = [];
  const t = {
    you,
    stars: o.stars ?? 0,
    riding: o.riding ?? false,
    sent: o.sent ?? false,
    canSpeak: o.canSpeak ?? true,
    said,
    shoves,
    cars: [] as DogCar[],
    owner: yardToWorld(OWNER_UV.u, OWNER_UV.v), // Plåt-Pelle at his post, by the hut
    cat: null as { x: number; z: number; name: string; dogPals: number; state: CatState } | null,
    scares,
    plays,
    meetings,
  };
  const dog = new YardDog({
    inYard: (x, z) => {
      const { u, v } = worldToYard(x, z);
      return u >= YARD.uMin && u <= YARD.uMax && v >= 0 && v <= YARD.depth;
    },
    collide: () => false,
    rnd: makeRnd(1),
    get you() {
      return t.you;
    },
    get owner() {
      return t.owner;
    },
    get riding() {
      return t.riding;
    },
    get stars() {
      return t.stars;
    },
    get sentAfterYou() {
      return t.sent;
    },
    get canSpeak() {
      return t.canSpeak;
    },
    get cars() {
      return t.cars;
    },
    get cat() {
      return t.cat;
    },
    metCat: good => {
      meetings.push(good);
      if (t.cat && t.cat.dogPals < CAT_DOG_PALS) t.cat.dogPals = good ? t.cat.dogPals + 1 : 0; // as the colony counts
    },
    scareCat: from => void scares.push({ x: from.x, z: from.z }),
    playCat: (_from, chasing) => void plays.push(chasing),
    toast: msg => void said.push(msg),
    shove: (dx, dz, hp) => {
      shoves.push({ dx, dz, hp });
      return true;
    },
  });
  const run = (s: number) => {
    for (let n = Math.round(s / STEP_S); n > 0; n--) dog.update(STEP_S);
  };
  const place = (u: number, v: number) => Object.assign(t.you, yardToWorld(u, v));
  const besideDog = (m: number) => Object.assign(t.you, { x: dog.dog.x + m, z: dog.dog.z });
  return Object.assign(t, { d: dog, run, place, besideDog });
}

describe("Bulten, Skroten's yard dog", () => {
  it('keeps CHASE at 3, the number the smoke test waits for', () => {
    expect(DogMode.CHASE).toBe(3);
  });

  it('roams the yard by himself, and never leaves it', () => {
    const t = yardDog();
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) {
      t.run(1);
      expect(t.d.dog.mode).toBe(DogMode.ROAM);
      const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
      expect(u).toBeGreaterThanOrEqual(YARD.uMin);
      expect(u).toBeLessThanOrEqual(YARD.uMax);
      expect(v).toBeGreaterThanOrEqual(0);
      seen.add(Math.round(u / 5) + ',' + Math.round(v / 5));
    }
    expect(seen.size).toBeGreaterThan(3); // he gets about
    expect(t.said).toEqual([]); // nobody near: no barking
  });

  it('barks once when you come near without stars, greets you wagging, then settles down', () => {
    const t = yardDog();
    t.besideDog(8);
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
    expect(t.d.dog.wagging).toBe(true);
    expect(t.said).toEqual([]); // he trots over first, and barks once he's there
    t.run(4);
    expect(Math.hypot(t.d.dog.x - t.you.x, t.d.dog.z - t.you.z)).toBeLessThan(3);
    expect(t.said).toHaveLength(1);
    expect(t.said[0]).toMatch(/^Bulten: /);
    t.run(10);
    expect(t.d.dog.mode).toBe(DogMode.ROAM); // settled
    expect(t.said).toHaveLength(1); // and doesn't bark at you again while you stay
  });

  it('barks at a car you drive up in too', () => {
    const t = yardDog({ riding: true });
    t.besideDog(10);
    t.run(4);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
    expect(t.said).toHaveLength(1);
  });

  it('hears you coming from outside the yard, and trots to the inside of the gate to greet you there', () => {
    const t = yardDog();
    Object.assign(t.d.dog, yardToWorld(0, 10));
    t.place(0, -20); // 30 m off, out on the road
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
    t.run(6);
    const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
    expect(Math.abs(u)).toBeLessThan(1);
    expect(v).toBeGreaterThan(0); // still inside
    expect(v).toBeLessThan(3);
    expect(t.said).toHaveLength(1); // and barks once he's there
  });

  it("doesn't hear you on foot from farther off, but hears a car from there", () => {
    const t = yardDog();
    Object.assign(t.d.dog, yardToWorld(0, 10));
    t.place(0, -30); // 40 m
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.ROAM);
    t.riding = true;
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
  });

  it('greets you when you come into the yard, however far off he is in it', () => {
    const t = yardDog();
    Object.assign(t.d.dog, yardToWorld(35, 58));
    t.place(-15, 4); // about 70 m off, past his hearing, but inside
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
  });

  it('spends time by Plåt-Pelle on his rounds, and by you while you are in the yard', () => {
    const t = yardDog({ canSpeak: false });
    let byOwner = 0,
      byYou = 0;
    for (let n = 0; n < 60 * 600; n++) {
      t.run(STEP_S);
      if (Math.hypot(t.d.dog.x - t.owner.x, t.d.dog.z - t.owner.z) < 4) byOwner++;
    }
    expect(byOwner / (60 * 600)).toBeGreaterThan(0.1); // a circle of 4 m is under 2 % of the yard
    t.place(25, 40);
    for (let n = 0; n < 60 * 600; n++) {
      t.run(STEP_S);
      if (Math.hypot(t.d.dog.x - t.you.x, t.d.dog.z - t.you.z) < 4) byYou++;
    }
    expect(byYou / (60 * 600)).toBeGreaterThan(0.05); // he shares his company spots between you and Plåt-Pelle
  });

  it('turns smoothly and slides along the fence, never snapping round or leaving the yard', () => {
    const t = yardDog({ u: YARD.uMax - 1, v: 20, canSpeak: false });
    let h = t.d.dog.h;
    for (let i = 0; i < 60 * 300; i++) {
      // you pace up and down by the fence, so he comes to you there and goes about the yard between
      if (i % (60 * 30) === 0) t.place(YARD.uMax - 1, i % (60 * 60) === 0 ? 20 : 45);
      t.run(STEP_S);
      let turn = Math.abs(t.d.dog.h - h) % (2 * Math.PI);
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      expect(turn).toBeLessThan(0.21); // 12 rad/s at 60 steps a second, and a little to spare
      const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
      expect(u >= YARD.uMin && u <= YARD.uMax && v >= 0 && v <= YARD.depth).toBe(true);
      h = t.d.dog.h;
    }
  });

  it('walks all the way to each spot in an empty yard: his stay at the last one is no part of the walk', () => {
    const t = yardDog(); // you outside, so he roams
    let { tx, tz } = t.d.dog,
      spots = 0;
    for (let n = 0; n < 60 * 300; n++) {
      t.run(STEP_S);
      const { dog } = t.d;
      if (dog.tx === tx && dog.tz === tz) continue;
      expect(Math.hypot(dog.x - tx, dog.z - tz)).toBeLessThan(0.5); // reached, not given up
      ({ tx, tz } = dog);
      spots++;
    }
    expect(spots).toBeGreaterThan(5);
  });

  it('turns to you at his usual rate when petted, not all at once', () => {
    const t = yardDog();
    t.besideDog(PET_M - 0.2);
    t.run(STEP_S);
    const { dog } = t.d,
      toYou = Math.atan2(t.you.x - dog.x, -(t.you.z - dog.z));
    dog.h = toYou + Math.PI; // facing away
    t.d.pet();
    expect(Math.abs(dog.h - toYou)).toBeGreaterThan(3);
  });

  it('can be petted on foot without stars, and sits for it', () => {
    const t = yardDog();
    t.besideDog(PET_M - 0.2);
    t.run(STEP_S);
    expect(t.d.canPet()).toBe(true);
    t.d.pet();
    expect(t.d.dog.mode).toBe(DogMode.PETTED);
    expect(t.said.at(-1)).toContain('Bulten');
    expect(t.d.canPet()).toBe(false); // not again while he sits
    t.run(3.5);
    expect(t.d.dog.mode).toBe(DogMode.GREET);
  });

  it('is not petted from a car, nor from out of reach, nor with stars', () => {
    const t = yardDog({ riding: true });
    t.besideDog(1);
    expect(t.d.canPet()).toBe(false);
    t.riding = false;
    t.besideDog(PET_M + 0.3);
    expect(t.d.canPet()).toBe(false);
    t.besideDog(1);
    t.stars = 1;
    expect(t.d.canPet()).toBe(false);
  });

  it('with stars, chases you in the yard and nips your heels towards the gate', () => {
    const t = yardDog({ stars: 1 });
    t.place(-10, 50); // deep in the yard
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    t.run(15);
    expect(t.shoves.length).toBeGreaterThan(1);
    for (const s of t.shoves) {
      expect(s.hp).toBe(NIP_HP);
      // each push points out, towards the gate: v falls
      const at = worldToYard(t.you.x, t.you.z),
        to = worldToYard(t.you.x + s.dx, t.you.z + s.dz);
      expect(to.v).toBeLessThan(at.v);
    }
    // he is at your heels, and the nips wait their cooldown rather than land every step
    expect(Math.hypot(t.d.dog.x - t.you.x, t.d.dog.z - t.you.z)).toBeLessThan(NIP_M);
    expect(t.shoves.length).toBeLessThan(15);
  });

  it("can't nip a car: he runs beside it", () => {
    const t = yardDog({ stars: 2, riding: true });
    t.place(10, 30);
    t.run(10);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(t.shoves).toEqual([]);
    expect(Math.hypot(t.d.dog.x - t.you.x, t.d.dog.z - t.you.z)).toBeGreaterThan(2.5);
  });

  it('stops at the gate once you are out, and goes back to roaming when your stars are gone', () => {
    const t = yardDog({ stars: 1 });
    t.place(2, 20);
    t.run(STEP_S);
    t.place(2, -6); // just out of the gate
    t.run(8);
    expect(t.d.dog.mode).toBe(DogMode.GUARD);
    const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
    expect(v).toBeGreaterThan(0); // still inside
    expect(v).toBeLessThan(3);
    expect(Math.abs(u - 2)).toBeLessThan(0.5); // level with you
    t.stars = 0;
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.ROAM);
  });

  it('leaves you be when you are wanted but far off', () => {
    const t = yardDog({ stars: 3 });
    t.place(0, -60);
    t.run(5);
    expect(t.d.dog.mode).toBe(DogMode.ROAM);
  });

  it('is sent after you once Plåt-Pelle has run out of patience, and he shouts it once', () => {
    const t = yardDog({ sent: true });
    t.place(-10, 40);
    t.run(5);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(t.said.filter(l => l === SENT_LINE)).toHaveLength(1);
  });

  it('waits for another line to finish before he barks, rather than cover it', () => {
    const t = yardDog({ canSpeak: false });
    t.besideDog(5);
    t.run(1);
    expect(t.said).toEqual([]);
    t.canSpeak = true; // the line is done: his greeting's bark comes now
    t.run(STEP_S);
    expect(t.said).toHaveLength(1);
  });
});

describe('Bulten and what else is being said', () => {
  it('nips whether or not a line is showing, but says nothing over it', () => {
    const t = yardDog({ stars: 1, canSpeak: false });
    t.place(-10, 50);
    t.run(10);
    expect(t.shoves.length).toBeGreaterThan(0);
    expect(t.said).toEqual([]);
  });

  it("sent after you, waits where he is for Plåt-Pelle's word, then goes", () => {
    const t = yardDog({ sent: true, canSpeak: false }); // his last reminder is still on screen
    t.place(-10, 40);
    const { x, z } = t.d.dog;
    t.run(3);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(Math.hypot(t.d.dog.x - x, t.d.dog.z - z)).toBe(0);
    expect(t.shoves).toEqual([]);
    t.canSpeak = true;
    t.run(STEP_S);
    expect(t.said).toEqual([SENT_LINE]);
    t.run(5);
    expect(t.shoves.length).toBeGreaterThan(0);
  });

  it('barks at the gate less and less often while you hang about outside it', () => {
    const t = yardDog({ stars: 1 });
    t.place(2, 20);
    t.run(STEP_S);
    t.place(2, -10);
    t.said.length = 0;
    t.run(120);
    expect(t.d.dog.mode).toBe(DogMode.GUARD);
    // 5, 10, 20, then 40 s apart: about six in two minutes, not 24
    expect(t.said.length).toBeLessThanOrEqual(7);
    expect(t.said.length).toBeGreaterThanOrEqual(4);
  });

  it('growls again soon after you step back in from the gate, however long the gate made him wait', () => {
    const t = yardDog({ stars: 1 });
    t.place(2, 20);
    t.run(STEP_S);
    t.place(2, -10);
    t.run(40); // several barks at the gate: the gap is long by now
    t.said.length = 0;
    t.place(2, 4); // back in
    t.run(6);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(t.said.some(l => l.startsWith('Bulten: '))).toBe(true);
  });

  it("doesn't freeze mid-chase when your stars clear after closing: Plåt-Pelle had no need to send him", () => {
    const t = yardDog({ stars: 1, sent: true, canSpeak: false });
    t.place(-10, 50);
    t.run(3);
    t.stars = 0;
    const { x, z } = t.d.dog;
    t.place(-10, 30);
    t.run(1);
    expect(Math.hypot(t.d.dog.x - x, t.d.dog.z - z)).toBeGreaterThan(1);
  });

  it('drops a greeting bark that never got said, rather than bark it at the next greeting', () => {
    const t = yardDog({ canSpeak: false });
    t.besideDog(5);
    t.run(12); // the whole greeting, trotting over included, with a line showing all the while
    expect(t.d.dog.mode).toBe(DogMode.ROAM);
    t.canSpeak = true;
    t.besideDog(1);
    t.d.pet(); // petting him leads back to a greeting
    t.said.length = 0;
    t.run(4);
    expect(t.said).toEqual([]);
  });

  it('is petted only when he is nearer you than Plåt-Pelle or the car E would get you into', () => {
    const t = yardDog();
    t.besideDog(1);
    expect(t.d.canPet({ x: t.you.x + 2, z: t.you.z }, null)).toBe(true);
    expect(t.d.canPet({ x: t.you.x + 0.5, z: t.you.z })).toBe(false);
  });
});

describe('Bulten along the fence', () => {
  // counts how often his turning changes way, over `s` seconds, while `walk` moves you each step
  const swingsWhile = (t: ReturnType<typeof yardDog>, s: number, walk: (i: number) => void) => {
    let last = 0,
      swings = 0;
    for (let i = 0; i < 60 * s; i++) {
      walk(i);
      const h = t.d.dog.h;
      t.run(STEP_S);
      const turn = Math.atan2(Math.sin(t.d.dog.h - h), Math.cos(t.d.dog.h - h));
      if (Math.abs(turn) < 0.02) continue;
      if (last && Math.sign(turn) !== Math.sign(last)) swings++;
      last = turn;
    }
    return swings;
  };

  it("holding the gate while you walk to and fro outside it, doesn't swing to and fro", () => {
    const t = yardDog({ u: 0, v: 4, stars: 1 });
    t.run(3); // he comes for you in the yard
    t.place(-4, -3);
    t.run(4); // and you step out: he takes the gate
    expect(t.d.dog.mode).toBe(DogMode.GUARD);
    // you stroll along outside the gate, 1 m/s, back and forth over 8 m
    const swings = swingsWhile(t, 16, i => t.place(-4 + 4 * (1 - Math.cos((i / 60) * (Math.PI / 4))), -3));
    expect(swings).toBeLessThan(20); // a turn to go and a turn back to look, every couple of metres: not every few steps
  });

  it('at the gate, walks the way he faces, never crabwise, and stands to look at you between goes', () => {
    const t = yardDog({ u: 0, v: 4, stars: 1 });
    t.run(3);
    t.place(-4, -3);
    t.run(4);
    let moving = 0,
      crab = 0,
      standing = 0;
    for (let i = 0; i < 60 * 16; i++) {
      t.place(-4 + 4 * (1 - Math.cos((i / 60) * (Math.PI / 4))), -3);
      const { x, z } = t.d.dog;
      t.run(STEP_S);
      const dx = t.d.dog.x - x,
        dz = t.d.dog.z - z;
      if (Math.hypot(dx, dz) < 1e-4) {
        standing++;
        continue;
      }
      moving++;
      const off = Math.atan2(dx, -dz) - t.d.dog.h;
      if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 1.1) crab++;
    }
    expect(moving).toBeGreaterThan(30);
    expect(standing).toBeGreaterThan(moving); // mostly he stands and looks
    expect(crab).toBe(0);
  });

  it('chasing you in the yard, keeps his eyes on you', () => {
    const t = yardDog({ u: 10, v: 20, stars: 1 });
    const swings = swingsWhile(t, 8, i => t.place(10 + 3 * Math.sin(i / 60), 20 + (i / 60) * 3));
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(swings).toBeLessThan(6);
  });
});

describe('Bulten and cars', () => {
  // a car `away` m from him, heading straight at him (or `aside` m off his line) at `v` m/s
  function carAt(t: ReturnType<typeof yardDog>, away: number, v: number, aside = 0): DogCar {
    const { x, z } = t.d.dog;
    return { x: x + aside, z: z + away, h: 0, v }; // h = 0 heads towards −z: from +z straight at him
  }

  it('leaps aside, out of the path of a car coming at him, and goes back to roaming', () => {
    const t = yardDog();
    t.run(1);
    const car = carAt(t, 8, 8);
    t.cars.push(car);
    const { x } = t.d.dog;
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.LEAP);
    t.run(0.6);
    expect(Math.abs(t.d.dog.x - x)).toBeGreaterThan(2.2); // out of the car's path, which runs along z
    t.cars.length = 0;
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.ROAM);
  });

  it('ignores a parked car, one driving away, and one that will pass him by', () => {
    const t = yardDog();
    t.run(1);
    t.cars.push(carAt(t, 3, 0), carAt(t, 4, -0.2), carAt(t, -4, 8), carAt(t, 8, 8, 4));
    t.run(1);
    expect(t.d.dog.mode).not.toBe(DogMode.LEAP);
  });

  it('leaps from a car reversing at him too', () => {
    const t = yardDog();
    t.run(1);
    const { x, z } = t.d.dog;
    t.cars.push({ x, z: z - 5, h: 0, v: -4 }); // heads to −z, reversing to +z: back first at him
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.LEAP);
  });

  it('walks on to the spot he was roaming to after a leap, not to where he landed', () => {
    const t = yardDog();
    t.run(1);
    while (t.d.dog.waitS > 0 || Math.hypot(t.d.dog.tx - t.d.dog.x, t.d.dog.tz - t.d.dog.z) < 3) t.run(STEP_S); // on his way
    const { tx, tz } = t.d.dog;
    t.cars.push(carAt(t, 8, 8));
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.LEAP);
    t.cars.length = 0;
    while (t.d.dog.mode === DogMode.LEAP) t.run(STEP_S);
    expect(t.d.dog).toMatchObject({ mode: DogMode.ROAM, tx, tz });
  });

  it('times his hop to land on the last step of his leap', () => {
    const t = yardDog();
    t.run(1);
    t.cars.push(carAt(t, 8, 8));
    t.run(STEP_S);
    t.cars.length = 0;
    let last = -1;
    while (t.d.dog.mode === DogMode.LEAP) {
      last = t.d.dog.modeS;
      t.run(STEP_S);
    }
    expect(t.d.dog.leapS).toBeGreaterThan(0);
    expect(last).toBeCloseTo(t.d.dog.leapS, 6);
  });

  it('picks up his chase after a leap', () => {
    const t = yardDog({ stars: 1 });
    t.place(-10, 50);
    t.run(STEP_S);
    t.cars.push(carAt(t, 6, 8));
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.LEAP);
    t.cars.length = 0;
    t.run(1);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
  });

  it('runs beside a car you drive with room to get out of its way', () => {
    const t = yardDog({ stars: 1, riding: true });
    t.place(10, 30);
    t.run(10);
    expect(Math.hypot(t.d.dog.x - t.you.x, t.d.dog.z - t.you.z)).toBeGreaterThan(4);
  });
});

describe('closing time sends Bulten', () => {
  it('after every one of his lines has been said', () => {
    const said: string[] = [],
      c = new ClosingTime({ isOpen: false, inYard: () => true, canSpeak: true, toast: m => void said.push(m) });
    for (let i = 0; i < LEAVE_LINES.length - 1; i++) {
      c.update(12);
      expect(c.sendsDog).toBe(false);
    }
    c.update(12);
    expect(said).toHaveLength(LEAVE_LINES.length);
    expect(c.sendsDog).toBe(true);
  });

  it('not before his last line is said, when something else was being said as it came due', () => {
    const said: string[] = [],
      g = { isOpen: false, inYard: () => true, canSpeak: true, toast: (m: string) => void said.push(m) },
      c = new ClosingTime(g);
    for (let i = 0; i < LEAVE_LINES.length - 1; i++) c.update(12);
    g.canSpeak = false; // a bark is showing
    c.update(12);
    expect(c.sendsDog).toBe(false);
    g.canSpeak = true;
    c.update(STEP_S);
    expect(said.at(-1)).toContain(LEAVE_LINES.at(-1));
    expect(c.sendsDog).toBe(true);
  });
});

describe('Bulten and your cat', () => {
  // you and your cat by the gate inside the yard, where he notices it
  const withCat = (o: Parameters<typeof yardDog>[0] = {}) => {
    const t = yardDog({ u: 0, v: 3, ...o });
    t.cat = { ...yardToWorld(1, 3), name: 'Misse', dogPals: 0, state: CatState.SIT };
    return t;
  };
  const CAT_MODES: number[] = [DogMode.CAT, DogMode.SNIFF, DogMode.PLAY];
  // runs until he meets the cat, and returns the mode the meeting puts him in
  const nextMeeting = (t: ReturnType<typeof withCat>, beside = true) => {
    for (let i = 0; i < 60 * 40; i++) {
      if (beside) {
        // the cat keeps 3 m from him, towards the yard's middle, so it's in the yard and in his reach
        const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
        Object.assign(t.cat!, yardToWorld(u - Math.sign(u) * 3, v + (v < 10 ? 3 : -3)));
      }
      t.run(STEP_S);
      if (CAT_MODES.includes(t.d.dog.mode)) return t.d.dog.mode;
    }
    throw new Error('never met the cat');
  };
  // and then until the meeting is over
  const endMeeting = (t: ReturnType<typeof withCat>) => {
    for (let i = 0; i < 60 * 20 && CAT_MODES.includes(t.d.dog.mode); i++) t.run(STEP_S);
    expect(CAT_MODES).not.toContain(t.d.dog.mode);
  };

  it('barks at it and scares it on a bad meeting, sniffs it on a good one, and counts them as the colony does', () => {
    const t = withCat();
    const seen = new Set<number>();
    for (let n = 0; n < 12 && t.cat!.dogPals < CAT_DOG_PALS; n++) {
      const before = t.scares.length,
        mode = nextMeeting(t);
      seen.add(mode);
      let closest = Infinity;
      for (let s = 0; s < 60 * 8 && t.d.dog.mode === mode; s++) {
        t.run(STEP_S);
        closest = Math.min(closest, Math.hypot(t.cat!.x - t.d.dog.x, t.cat!.z - t.d.dog.z));
      }
      if (mode === DogMode.CAT) {
        expect(t.meetings.at(-1)).toBe(false);
        expect(t.scares.length).toBeGreaterThan(before); // each bark at it scares it
        expect(t.cat!.dogPals).toBe(0);
      } else if (mode === DogMode.SNIFF) {
        expect(t.meetings.at(-1)).toBe(true);
        expect(t.scares.length).toBe(before);
        expect(closest).toBeLessThan(1.15); // nose to nose
      }
      endMeeting(t);
    }
    expect(seen).toContain(DogMode.CAT);
    expect(seen).toContain(DogMode.SNIFF);
  });

  it('plays with it once they are friends: the meeting that makes them friends, and every one after', () => {
    const t = withCat();
    t.cat!.dogPals = CAT_DOG_PALS - 1;
    let mode = nextMeeting(t);
    while (mode !== DogMode.PLAY) {
      endMeeting(t);
      t.cat!.dogPals = CAT_DOG_PALS - 1;
      mode = nextMeeting(t);
    }
    expect(t.said).toContain('”Nämen titta! Misse å Bulten ä kompisar nu!”');
    t.scares.length = 0; // from the bad meetings before
    t.run(6);
    expect(t.plays).toContain(true); // he chases it
    expect(t.plays).toContain(false); // and it him
    expect(t.d.dog.wagging).toBe(true);
    expect(t.scares).toEqual([]);
    endMeeting(t);
    expect(nextMeeting(t)).toBe(DogMode.PLAY); // friends stay friends: no roll, no count
  });

  it('leaves it be for a while after a meeting', () => {
    const t = withCat();
    nextMeeting(t);
    endMeeting(t);
    t.run(10);
    expect(CAT_MODES).not.toContain(t.d.dog.mode);
  });

  it('with stars, is after you, not your cat', () => {
    const t = withCat({ stars: 1 });
    t.run(3);
    expect(t.d.dog.mode).toBe(DogMode.CHASE);
    expect(t.meetings).toEqual([]);
  });

  it("doesn't notice a cat that isn't out, nor one far off outside the yard", () => {
    const t = yardDog({ u: 0, v: -40 });
    t.run(20);
    expect(t.meetings).toEqual([]);
    t.cat = { ...yardToWorld(0, -40), name: 'Misse', dogPals: 0, state: CatState.SIT };
    t.run(20);
    expect(t.meetings).toEqual([]);
  });

  it('dashes at it, but never out of the yard after it', () => {
    const t = withCat();
    for (let i = 0; i < 6; i++) {
      t.cat = { ...yardToWorld(1, 3), name: 'Misse', dogPals: 0, state: CatState.SIT };
      nextMeeting(t);
      Object.assign(t.cat, yardToWorld(0, -3)); // then it slips out of the gate
      for (let s = 0; s < 60 * 7; s++) {
        t.run(STEP_S);
        expect(worldToYard(t.d.dog.x, t.d.dog.z).v).toBeGreaterThanOrEqual(0);
      }
      endMeeting(t);
    }
  });

  it('holds no meeting with a cat still hiding or cowering from the last, until it has come out', () => {
    for (const state of [CatState.UNDER, CatState.COWER]) {
      const t = withCat();
      nextMeeting(t);
      endMeeting(t);
      t.cat!.state = state;
      for (let i = 0; i < 60 * 40; i++) {
        const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z); // 3 m from him, towards the yard's middle, as nextMeeting keeps it
        Object.assign(t.cat!, yardToWorld(u - Math.sign(u) * 3, v + (v < 10 ? 3 : -3)));
        t.run(STEP_S);
        expect(CAT_MODES, state).not.toContain(t.d.dog.mode);
      }
      t.cat!.state = CatState.SIT;
      nextMeeting(t);
    }
  });

  it("petting him mid-meeting ends it, and the next waits as long as any other: friendship can't be farmed", () => {
    const t = withCat();
    nextMeeting(t);
    Object.assign(t.you, { x: t.d.dog.x + 1, z: t.d.dog.z });
    t.d.pet();
    expect(t.d.dog.mode).toBe(DogMode.PETTED);
    const met = t.meetings.length;
    for (let i = 0; i < 60 * 12; i++) {
      Object.assign(t.cat!, { x: t.d.dog.x + 2, z: t.d.dog.z });
      t.run(STEP_S);
    }
    expect(t.meetings.length).toBe(met);
  });

  it('barks at it through the fence, but a meeting there never counts', () => {
    const t = withCat();
    for (let i = 0; i < 4; i++) {
      // just outside the fence, wherever he is along it
      const at = () => {
        const { u } = worldToYard(t.d.dog.x, t.d.dog.z);
        Object.assign(t.cat!, yardToWorld(u, -2));
      };
      for (let s = 0; s < 60 * 20 && !CAT_MODES.includes(t.d.dog.mode); s++) {
        Object.assign(t.d.dog, yardToWorld(worldToYard(t.d.dog.x, t.d.dog.z).u, 2));
        at();
        t.run(STEP_S);
      }
      expect(t.d.dog.mode).toBe(DogMode.CAT);
      endMeeting(t);
    }
    expect(t.meetings).toEqual([]);
  });

  // runs meetings (with the cat beside him) until one puts him in `mode`
  const meetingIn = (t: ReturnType<typeof withCat>, mode: number) => {
    for (let n = 0; n < 30; n++) {
      if (nextMeeting(t) === mode) return;
      endMeeting(t);
      if (t.cat!.dogPals >= CAT_DOG_PALS && mode !== DogMode.PLAY) t.cat!.dogPals = 0;
    }
    throw new Error('no such meeting');
  };

  it('scares the cat with each bark even while another line is showing, and only the bark waits', () => {
    const t = withCat({ canSpeak: false });
    meetingIn(t, DogMode.CAT);
    t.run(5);
    expect(t.scares.length).toBeGreaterThanOrEqual(2);
    expect(t.said).toEqual([]);
  });

  it('with stars, drops a meeting at once and starts none, even with you far off outside', () => {
    const t = withCat();
    meetingIn(t, DogMode.CAT);
    t.place(0, -60); // far off, outside: not near enough for a chase
    t.stars = 1;
    t.run(STEP_S * 2);
    expect(CAT_MODES).not.toContain(t.d.dog.mode);
    const met = t.meetings.length;
    for (let i = 0; i < 60 * 25; i++) {
      Object.assign(t.cat!, { x: t.d.dog.x + 2, z: t.d.dog.z });
      t.run(STEP_S);
      expect(CAT_MODES).not.toContain(t.d.dog.mode);
    }
    expect(t.meetings.length).toBe(met);
  });

  it('with a friend outside the fence, stands wagging at it rather than play into the fence', () => {
    const t = withCat();
    t.cat!.dogPals = CAT_DOG_PALS;
    for (let s = 0; s < 60 * 20 && !CAT_MODES.includes(t.d.dog.mode); s++) {
      Object.assign(t.d.dog, yardToWorld(worldToYard(t.d.dog.x, t.d.dog.z).u, 2));
      Object.assign(t.cat!, yardToWorld(worldToYard(t.d.dog.x, t.d.dog.z).u, -2));
      t.run(STEP_S);
    }
    expect(t.d.dog.mode).toBe(DogMode.SNIFF);
    t.run(1);
    expect(t.d.dog.speed).toBe(0);
    expect(t.d.dog.wagging).toBe(true);
    expect(t.plays).toEqual([]);
    t.run(4); // and the sniff takes its own time, not the time he'd give pushing at the fence
    expect(t.d.dog.mode).not.toBe(DogMode.SNIFF);
  });

  it('trots up to a friend before the game starts', () => {
    const t = withCat();
    t.cat!.dogPals = CAT_DOG_PALS;
    const { u, v } = worldToYard(t.d.dog.x, t.d.dog.z);
    Object.assign(t.cat!, yardToWorld(u + (u < 0 ? 8 : -8), v)); // 8 m off, in reach
    for (let s = 0; s < 60 * 5 && t.d.dog.mode !== DogMode.PLAY; s++) t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.PLAY);
    while (t.plays.length === 0) {
      expect(Math.hypot(t.cat!.x - t.d.dog.x, t.cat!.z - t.d.dog.z)).toBeGreaterThan(2.5);
      t.run(STEP_S);
    }
    expect(Math.hypot(t.cat!.x - t.d.dog.x, t.cat!.z - t.d.dog.z)).toBeLessThan(2.8);
  });

  it('chased against the fence, runs along it instead of freezing', () => {
    const t = withCat();
    t.cat!.dogPals = CAT_DOG_PALS;
    meetingIn(t, DogMode.PLAY);
    while (t.plays.at(-1) !== false) t.run(STEP_S); // the cat's turn to chase
    Object.assign(t.d.dog, yardToWorld(YARD.uMax - 0.3, 20)); // his back to the side fence
    Object.assign(t.cat!, yardToWorld(YARD.uMax - 2.5, 20)); // the cat coming at him from inside
    const { x, z } = t.d.dog;
    for (let i = 0; i < 18; i++) {
      const was = { x: t.d.dog.x, z: t.d.dog.z, h: t.d.dog.h };
      t.run(STEP_S);
      // one step and one turn a frame, which his speed reports: not a slide with a run on top of it
      const moved = Math.hypot(t.d.dog.x - was.x, t.d.dog.z - was.z);
      expect(moved).toBeLessThan(PLAY_FLEE_MS * STEP_S + 1e-6);
      expect(t.d.dog.speed * STEP_S).toBeCloseTo(moved, 6);
      expect(Math.abs(wrap(t.d.dog.h - was.h))).toBeLessThan(0.21); // 12 rad/s at 60 steps a second, and a little to spare
    }
    expect(Math.hypot(t.d.dog.x - x, t.d.dog.z - z)).toBeGreaterThan(0.5);
  });

  it('after leaping from a car mid-game, plays on where the game was rather than from the start', () => {
    const t = withCat();
    t.cat!.dogPals = CAT_DOG_PALS;
    meetingIn(t, DogMode.PLAY);
    t.run(3);
    const modeS = t.d.dog.modeS;
    const { x, z } = t.d.dog;
    t.cars.push({ x, z: z + 8, h: 0, v: 8 });
    t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.LEAP);
    t.cars.length = 0;
    for (let s = 0; s < 60 && t.d.dog.mode === DogMode.LEAP; s++) t.run(STEP_S);
    expect(t.d.dog.mode).toBe(DogMode.PLAY);
    expect(t.d.dog.modeS).toBeGreaterThanOrEqual(modeS);
  });
});

describe('Bulten playing tag with a real cat', () => {
  it('the cat catches him on its turn and pounces, and he catches up with it on his', () => {
    const t = yardDog({ u: 0, v: 3 }),
      cats = colony();
    cats.c.adopt(cats.cat);
    cats.cat.dogPals = CAT_DOG_PALS;
    expect(dogFriends(cats.cat)).toBe(true);
    Object.assign(cats.player, t.you);
    Object.assign(cats.cat, yardToWorld(-6, 10)); // near his home spot
    const dog = new YardDog({
      inYard: (x, z) => {
        const { u, v } = worldToYard(x, z);
        return u >= YARD.uMin && u <= YARD.uMax && v >= 0 && v <= YARD.depth;
      },
      collide: () => false,
      rnd: makeRnd(1),
      you: t.you,
      owner: t.owner,
      riding: false,
      stars: 0,
      sentAfterYou: false,
      canSpeak: true,
      cars: [],
      get cat() {
        return cats.c.owned;
      },
      metCat: good => cats.c.metDog(good),
      scareCat: from => cats.c.scare(from),
      playCat: (from, chasing) => cats.c.playDog(from, chasing),
      toast: () => {},
      shove: () => true,
    });
    let pounced = false,
      closest = Infinity,
      played = 0;
    for (let i = 0; i < 60 * 20; i++) {
      cats.c.update(cats.player, STEP_S);
      dog.update(STEP_S);
      if (dog.dog.mode !== DogMode.PLAY) continue;
      played++;
      if (cats.cat.state === CatState.HOP) pounced = true;
      closest = Math.min(closest, Math.hypot(cats.cat.x - dog.dog.x, cats.cat.z - dog.dog.z));
    }
    expect(played).toBeGreaterThan(60 * 8);
    expect(pounced).toBe(true);
    expect(closest).toBeLessThan(1.5);
  });

  it('playing by the fence, slides along it and turns smoothly, never snapping round', () => {
    const t = yardDog({ u: YARD.uMax - 3, v: 20 }),
      cats = colony();
    cats.c.adopt(cats.cat);
    cats.cat.dogPals = CAT_DOG_PALS;
    Object.assign(cats.player, t.you);
    Object.assign(cats.cat, yardToWorld(YARD.uMax - 4, 21));
    const inYard = (x: number, z: number) => {
      const { u, v } = worldToYard(x, z);
      return u >= YARD.uMin && u <= YARD.uMax && v >= 0 && v <= YARD.depth;
    };
    const dog = new YardDog({
      inYard,
      collide: () => false,
      rnd: makeRnd(3),
      you: t.you,
      owner: t.owner,
      riding: false,
      stars: 0,
      sentAfterYou: false,
      canSpeak: true,
      cars: [],
      get cat() {
        return cats.c.owned;
      },
      metCat: good => cats.c.metDog(good),
      scareCat: from => cats.c.scare(from),
      playCat: (from, chasing) => cats.c.playDog(from, chasing),
      toast: () => {},
      shove: () => true,
    });
    Object.assign(dog.dog, yardToWorld(YARD.uMax - 1, 18));
    let h = dog.dog.h,
      played = 0;
    for (let i = 0; i < 60 * 40; i++) {
      const { x, z } = dog.dog;
      cats.c.update(cats.player, STEP_S);
      dog.update(STEP_S);
      if (dog.dog.mode === DogMode.PLAY) {
        played++;
        // one step a frame, which his speed reports: never a slide and a run on top of it
        const moved = Math.hypot(dog.dog.x - x, dog.dog.z - z);
        expect(moved).toBeLessThan(PLAY_RUN_MS * STEP_S + 1e-6);
        expect(dog.dog.speed * STEP_S).toBeCloseTo(moved, 6);
      }
      let turn = Math.abs(dog.dog.h - h) % (2 * Math.PI);
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      expect(turn).toBeLessThan(0.21); // 12 rad/s at 60 steps a second, and a little to spare
      expect(inYard(dog.dog.x, dog.dog.z)).toBe(true);
      h = dog.dog.h;
    }
    expect(played).toBeGreaterThan(60 * 8);
  });
});

describe('Bulten’s legs', () => {
  it('come in a gait’s order, front left first: he faces −z, so his left is −x', () => {
    const hips = dogLegs().map(l => l.hip);
    expect(hips.map(h => Math.sign(h.x))).toEqual([-1, 1, -1, 1]);
    expect(hips.map(h => Math.sign(h.z))).toEqual([-1, -1, 1, 1]);
  });

  it('reach from the ground up to their hips, and only the front ones have paws', () => {
    for (const [i, { boxes, hip }] of dogLegs().entries()) {
      const bottom = Math.min(...boxes.map(b => b[4] - b[1] / 2));
      expect(bottom).toBeCloseTo(0, 10);
      expect(Math.max(...boxes.map(b => b[4] + b[1] / 2))).toBeGreaterThan(hip.y);
      expect(boxes.some(b => b[5] !== hip.z)).toBe(i < 2); // a paw reaches forward of its leg
    }
  });
});
