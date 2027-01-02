import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { GunMuzzle, gunTraits, TYSTA_TORA_BUILD } from '#game/sim/gun-builds';
import {
  aimAt,
  aimAtMoving,
  aimShot,
  assistTarget,
  blastPush,
  firesShot,
  flightPath,
  flyOnThrough,
  GRAVITY_MS2,
  HitKind,
  isAimTarget,
  isLoudShot,
  keepShotBefore,
  knockbackOf,
  knocksDown,
  knocksOut,
  MUZZLE_M,
  muzzleAboveFeetM,
  newHit,
  newShotBefore,
  OPENING_PASS_M,
  onHead,
  SCATTER_LOB_M,
  type Shot,
  ShotStep,
  type ShotWorld,
  scatterSpeed,
  shareOf,
  shotsHome,
  shouldScatter,
  sight,
  slideCar,
  staggers,
  stepShot,
  WEAPONS,
  WeaponId,
  YOU_TARGET,
} from '#game/sim/shots';

// a push this much under a line is under it, and far less than any retune of the line would move it (N·s)
const PUSH_EPSILON_NS = 0.01;
const PICKADOLL = WEAPONS.findIndex(w => w.id === WeaponId.PICKADOLL);
const T = { lengthM: 4.6, widthM: 1.8 };

// flat ground at 0, and one house: everything north of z = -20 between x = -5 and 5
function world(over: Partial<ShotWorld> = {}): ShotWorld {
  return {
    groundAt: () => 0,
    collide: (o, r) => {
      if (o.z > -20 + r || Math.abs(o.x) > 5) return false;
      o.z = -20 + r; // pushed back out of the south wall, as BuildingIndex.collide does
      return true;
    },
    people: [],
    cars: [],
    ...over,
  };
}

// a shot fired north from the origin, level, with no spread
function shot(weapon = PICKADOLL): Shot {
  return {
    x: 0,
    y: MUZZLE_M,
    z: 0,
    ...aimShot(WEAPONS[weapon], 0, 0),
    ageS: 0,
    weapon,
    bounced: 0,
    lifeS: 0,
    lying: false,
  };
}

function fly(s: Shot, w: ShotWorld, dt = 1 / 60) {
  const out = newHit();
  for (let i = 0; i < 600; i++) {
    const step = stepShot(s, dt, w, out);
    if (step !== ShotStep.FLYING) return step === ShotStep.HIT ? out : step;
  }
  throw new Error('still flying after 10 s');
}

describe('the ground as drawn, with a ray cast', () => {
  // a cast that meets ground `belowM` under the drawn ground at the end of every line it is given, as Rapier's
  // coarser ground can lie by the water, or meets whatever `hit` says first
  const deepGround =
    (belowM: number): NonNullable<ShotWorld['cast']> =>
    (_x0, _y0, _z0, x1, y1, z1, out) => {
      if (y1 > -belowM) return null;
      Object.assign(out, { kind: HitKind.GROUND, target: -1, x: x1, y: -belowM, z: z1, nx: 0, ny: 1, nz: 0 });
      return out;
    };

  it("lands a shot on the ground as drawn, not on the cast's ground below it", () => {
    const s = { ...shot(), vy: -60 }; // steep, so one cast step crosses the drawn ground and meets the deeper one
    expect(fly(s, world({ cast: deepGround(0.3) }))).toMatchObject({ kind: 'ground', y: 0 });
  });

  it('stops the line of sight at a rise in the ground as drawn, before what the cast sees beyond it', () => {
    const rise = (_x: number, z: number) => (z < -19 && z > -21 ? 2 : 0);
    const person: NonNullable<ShotWorld['cast']> = (x0, y0, z0, x1, y1, z1, out) => {
      const t = (-50 - z0) / (z1 - z0); // someone the cast sees at z = -50
      if (t < 0 || t > 1) return null;
      Object.assign(out, { kind: HitKind.PERSON, target: 0, x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, z: -50 });
      return out;
    };
    const out = newHit();
    expect(sight(0, 1.2, 0, 0, 0, -1, 0.5, 100, world({ groundAt: rise, cast: person }), out)).toBe(true);
    expect(out.kind).toBe('ground');
    expect(out.z).toBeCloseTo(-19, 1);
  });
});

describe('the car a shot left', () => {
  const own = { x: 0, z: 0, h: 0, T };

  it('passes through it, and hits it once it no longer passes', () => {
    expect(fly(shot(), world({ cars: [own], passCar: own }))).toMatchObject({ kind: 'wall' });
    expect(fly(shot(), world({ cars: [own] }))).toMatchObject({ kind: 'car' });
  });

  it('stops passing through it once the shot has bounced, as a ricochet coming back', () => {
    const back = { ...shot(), bounced: 1 };
    expect(fly(back, world({ cars: [own], passCar: own }))).toMatchObject({ kind: 'car' });
    // and the world still passes through it for the next shot, which hasn't bounced
    expect(fly(shot(), world({ cars: [own], passCar: own }))).toMatchObject({ kind: 'wall' });
  });

  it('is left out of the aim assist', () => {
    const ahead = { x: 0, z: -10, h: 0, T };
    expect(assistTarget(0, 0, 0, world({ cars: [ahead], passCar: ahead }), 0.5, 50)).toBeNull();
    expect(assistTarget(0, 0, 0, world({ cars: [ahead] }), 0.5, 50)).toBe(ahead);
  });
});

describe('aimShot', () => {
  it('fires north at yaw 0 and east at a quarter turn, at the muzzle speed', () => {
    const w = WEAPONS[PICKADOLL];
    expect(aimShot(w, 0, 0)).toEqual({ vx: 0, vy: 0, vz: -w.speedMs });
    const kept = { ...shot(), vx: 1, vy: 2, vz: 3 }; // a shot passed as `out` gets the speed, and nothing new is made
    expect(aimShot(w, 0, 0, 0, 0, kept)).toBe(kept);
    expect(kept).toMatchObject({ vx: 0, vy: 0, vz: -w.speedMs });
    const east = aimShot(w, Math.PI / 2, 0);
    expect(east.vx).toBeCloseTo(w.speedMs);
    expect(east.vz).toBeCloseTo(0);
  });

  it('turns by the spread times what it is given', () => {
    const w = WEAPONS[PICKADOLL],
      v = aimShot(w, 0, 0, 1, 0);
    expect(Math.atan2(v.vx, -v.vz)).toBeCloseTo(w.spreadRad);
  });
});

describe('stepShot', () => {
  it('drops to the ground where gravity puts it', () => {
    const s = shot(),
      hit = fly(s, world({ collide: () => false }));
    expect(hit).toMatchObject({ kind: 'ground', y: 0, ny: 1 });
    // level from MUZZLE_M: it falls for sqrt(2 h / g) seconds
    const fallS = Math.sqrt((2 * MUZZLE_M) / GRAVITY_MS2);
    expect(-s.z).toBeCloseTo(WEAPONS[PICKADOLL].speedMs * fallS, 0);
    if (hit !== ShotStep.GONE) expect(-hit.z).toBeCloseTo(WEAPONS[PICKADOLL].speedMs * fallS, 0);
  });

  it('hits the wall of a house, and says which way the wall faces', () => {
    const hit = fly(shot(), world());
    expect(hit).toMatchObject({ kind: 'wall', nx: 0, nz: 1 }); // the south wall faces south
    if (hit !== ShotStep.GONE) expect(hit.z).toBeCloseTo(-20); // on the wall's face, not where the shot was noticed inside it
  });

  it('hits a person in the way, not the house behind them', () => {
    const hit = fly(shot(), world({ people: [{ x: 0.1, z: -10, scale: 1 }] }));
    expect(hit).toMatchObject({ kind: 'person', target: 0 });
  });

  it('passes someone who is down, and someone beside the line', () => {
    const people = [
      { x: 0, z: -8, scale: 1, down: true },
      { x: 1.2, z: -10, scale: 1 },
    ];
    expect(fly(shot(), world({ people }))).toMatchObject({ kind: 'wall' });
  });

  it('hits a car across its path on its near side', () => {
    // a car at z = -10 pointing east: its body is 0.9 m either side of its spine
    const hit = fly(shot(), world({ cars: [{ x: 0, z: -10, h: Math.PI / 2, T }] }));
    expect(hit).toMatchObject({ kind: 'car', target: 0 });
    if (hit !== ShotStep.GONE) {
      expect(hit.z).toBeCloseTo(-10 + T.widthM / 2); // on the body's side
      expect(hit.nz).toBeCloseTo(1); // the side that faces the shooter
    }
  });

  it('is gone when it has hit nothing within its range', () => {
    const s: Shot = {
      x: 0,
      y: 500,
      z: 0,
      vx: 0,
      vy: 0,
      vz: -1,
      ageS: 0,
      weapon: PICKADOLL,
      bounced: 0,
      lifeS: 0,
      lying: false,
    };
    expect(fly(s, world({ collide: () => false }))).toBe('gone');
  });

  it('does not skip through a person on a slow frame', () => {
    const s = shot(),
      hit = newHit();
    expect(stepShot(s, 0.25, world({ people: [{ x: 0, z: -9, scale: 1 }] }), hit)).toBe('hit');
    expect(hit).toMatchObject({ kind: 'person' });
  });
});

describe('the weapons', () => {
  it('has a minigun that fires for as long as the trigger is held', () => {
    expect(WEAPONS.find(w => w.id === WeaponId.MINIGUN)).toMatchObject({ auto: true });
  });
});

describe('a shot that bounces', () => {
  const GULD = WEAPONS.findIndex(w => w.id === WeaponId.GULDARTPUFFRA);

  it('comes back off a wall the way it went in, slower, and flies on', () => {
    // aimed a little up: a level pea is on the ground before the wall, 20 m away
    const s: Shot = { ...shot(GULD), ...aimShot(WEAPONS[GULD], 0, 0.2) },
      hit = fly(s, world());
    expect(hit).toMatchObject({ kind: 'wall', fliesOn: true });
    expect(s.vz).toBeGreaterThan(0); // it flew north, and now south
    expect(Math.hypot(s.vx, s.vz)).toBeLessThan(WEAPONS[GULD].speedMs);
    expect(s.bounced).toBe(1);
  });

  it('stops in the end: after its bounces, or when it has lost its speed', () => {
    const s = shot(GULD),
      w = world({ collide: () => false });
    let hits = 0;
    for (let hit = fly(s, w); hit !== ShotStep.GONE && hit.fliesOn; hit = fly(s, w)) hits++;
    expect(hits).toBeGreaterThan(1);
    expect(hits).toBeLessThanOrEqual(WEAPONS[GULD].bounces);
  });

  it('is stopped by a person, and a pickadoll shot never bounces', () => {
    expect(fly(shot(GULD), world({ people: [{ x: 0, z: -10, scale: 1 }] }))).toMatchObject({
      kind: 'person',
      fliesOn: false,
    });
    expect(fly(shot(), world())).toMatchObject({ kind: 'wall', fliesOn: false });
  });
});

describe('a thrown shot with a fuse', () => {
  const GRANAT = WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
    fuseS = WEAPONS[GRANAT].fuseS;

  // steps until it goes off; says how many times it touched something before, and when it went off
  function untilBurst(s: Shot, w: ShotWorld) {
    const out = newHit();
    let touches = 0;
    for (let i = 0; i < 600; i++) {
      const step = stepShot(s, 1 / 60, w, out);
      if (step === ShotStep.GONE) throw new Error('gone before its fuse');
      if (step === ShotStep.FLYING) continue;
      if (out.wentOff) return { touches, hit: out };
      expect(out.fliesOn).toBe(true); // it never stops on what it touches
      touches++;
    }
    throw new Error('never went off');
  }

  it('bounces, comes to rest, and goes off when the fuse runs out, on the ground', () => {
    const s = shot(GRANAT),
      { touches, hit } = untilBurst(s, world({ collide: () => false }));
    expect(touches).toBeGreaterThan(0);
    expect(s.lifeS).toBeCloseTo(fuseS, 1);
    expect(hit).toMatchObject({ kind: 'ground', y: 0, wentOff: true, fliesOn: false });
  });

  it('goes off in the air when the fuse runs out before it lands', () => {
    const s: Shot = { ...shot(GRANAT), ...aimShot(WEAPONS[GRANAT], 0, 1.3) }; // thrown nearly straight up
    const { touches, hit } = untilBurst(s, world({ collide: () => false }));
    expect(touches).toBe(0);
    expect(s.y).toBeGreaterThan(2);
    expect(hit.y).toBe(0); // what it leaves lands on the ground below
  });

  it('goes off at once on a person', () => {
    const hit = fly(shot(GRANAT), world({ people: [{ x: 0, z: -3, scale: 1 }] }));
    expect(hit).toMatchObject({ kind: 'person', fliesOn: false });
  });
});

describe('a bounce on a slope', () => {
  it('goes on up a hill instead of stopping where it first touches', () => {
    const GULD = WEAPONS.findIndex(w => w.id === WeaponId.GULDARTPUFFRA),
      // the ground rises 1 m for every 2 m north
      w = world({ collide: () => false, groundAt: (_x, z) => -z * 0.5 }),
      s = { ...shot(GULD), ...aimShot(WEAPONS[GULD], 0, 0.5) },
      out = newHit();
    let first: number | null = null;
    for (let i = 0; i < 600 && first === null; i++)
      if (stepShot(s, 1 / 60, w, out) !== ShotStep.FLYING) first = s.bounced;
    expect(first).toBe(1); // it met the slope still rising, and bounced off it
    expect(out.ny).toBeCloseTo(2 / Math.hypot(1, 2)); // the slope's own normal, leaning back south
    expect(out.nz).toBeCloseTo(1 / Math.hypot(1, 2));
  });
});

describe('aimAtMoving', () => {
  it('lands a shot from a car driving east on a target to the north', () => {
    const weapon = WEAPONS[PICKADOLL],
      aim = aimAtMoving(weapon.speedMs, 0, MUZZLE_M, 0, 0, 1, -40, 20, 0, { yaw: 0, pitch: 0 }),
      s = { ...shot(), ...aimShot(weapon, aim.yaw, aim.pitch) };
    s.vx += 20; // the shot keeps the car's speed
    const hit = fly(s, world({ collide: () => false, people: [{ x: 0, z: -40, scale: 1 }] })) as { kind: string };
    expect(hit.kind).toBe('person');
    expect(aim.yaw).toBeLessThan(0); // aimed back, against the drift
  });

  it('is aimAt for a shooter that stands still', () => {
    const a = aimAt(60, 0, 1, 0, 10, 2, -30, { yaw: 0, pitch: 0 }),
      b = aimAtMoving(60, 0, 1, 0, 10, 2, -30, 0, 0, { yaw: 0, pitch: 0 });
    expect(b).toEqual(a);
  });
});

describe('a fast shot', () => {
  const ALG = WEAPONS.findIndex(w => w.id === WeaponId.ALGSTUDSARE);

  it('stops at someone in its way, however far it flies in a frame', () => {
    // 760 m/s is 25 m in one step of 1/30 s: well past a person 0.7 m across
    const people = [{ x: 0, z: -200, scale: 1 }],
      hit = fly({ ...shot(ALG), ...aimShot(WEAPONS[ALG], 0, 0) }, world({ collide: () => false, people }), 1 / 30) as {
        kind: string;
        z: number;
      };
    expect(hit.kind).toBe('person');
    expect(hit.z).toBeGreaterThan(-200.6);
    expect(hit.z).toBeLessThan(-199.4);
  });

  it('lands where a slow frame rate lands it too', () => {
    const land = (dt: number) => {
      const hit = fly({ ...shot(ALG), ...aimShot(WEAPONS[ALG], 0.1, -0.004) }, world({ collide: () => false }), dt);
      return hit as { x: number; z: number };
    };
    const quick = land(1 / 120),
      slow = land(1 / 20);
    expect(Math.hypot(quick.x - slow.x, quick.z - slow.z)).toBeLessThan(1);
  });

  it('hits who it is aimed at 300 m off, the drop allowed for', () => {
    const weapon = WEAPONS[ALG],
      aim = aimAt(weapon.speedMs, 0, MUZZLE_M, 0, 0, 1, -300, { yaw: 0, pitch: 0 }),
      people = [{ x: 0, z: -300, scale: 1 }],
      hit = fly({ ...shot(ALG), ...aimShot(weapon, aim.yaw, aim.pitch) }, world({ collide: () => false, people }));
    expect((hit as { kind: string }).kind).toBe('person');
  });
});

describe('the weapons', () => {
  it('have ids of their own, and a scope only on something you fire', () => {
    expect(new Set(WEAPONS.map(w => w.id)).size).toBe(WEAPONS.length);
    for (const w of WEAPONS) if (w.scope) expect(w.thrown).toBe(false);
  });
});

describe('blastPush', () => {
  it('reaches what stands within the blast, and pushes it away from the middle', () => {
    const out = { dx: 0, dz: 0 };
    expect(blastPush(10, 10, 5, 13, 14, out)).toBe(true); // 5 m off: just in reach
    expect(out.dx).toBeCloseTo(0.6);
    expect(out.dz).toBeCloseTo(0.8);
    expect(blastPush(10, 10, 5, 13, 14.1, out)).toBe(false);
  });

  it('throws who stands at its very middle too', () => {
    const out = { dx: 9, dz: 9 };
    expect(blastPush(2, 3, 5, 2, 3, out)).toBe(true);
    expect(Math.hypot(out.dx, out.dz)).toBe(1);
  });
});

describe('a grenade at rest', () => {
  it('lies on the ground where it stopped, on a slope too', () => {
    const GRANAT = WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
      // a hill that rises to the north and to the east
      w = world({ collide: () => false, groundAt: (x, z) => -z * 0.3 + x * 0.2 }),
      s = { ...shot(GRANAT), vx: 3 },
      out = newHit();
    for (let i = 0; i < 600 && !s.lying; i++) stepShot(s, 1 / 60, w, out);
    expect(s.lying).toBe(true);
    expect(s.y).toBeCloseTo(w.groundAt(s.x, s.z), 6);
  });
});

describe('a shot flying on through an opening (#3057)', () => {
  it('flies on as its step began, past the frame, its bounce and its new target undone', () => {
    const s: Shot = { ...shot(), home: null },
      before = newShotBefore();
    keepShotBefore(s, before);
    const v = { vx: s.vx, vy: s.vy, vz: s.vz };
    // the step bounced it back off the frame and locked a homing pea onto something new
    Object.assign(s, { vz: -s.vz, bounced: 1, ageS: 0, home: { x: 1, z: -9 } });
    flyOnThrough(s, before, { x: 0, y: 1, z: -10 });
    expect({ vx: s.vx, vy: s.vy, vz: s.vz }).toEqual(v);
    expect(s.bounced).toBe(0);
    expect(s.home).toBeNull();
    expect(Math.hypot(s.x, s.y - 1, s.z + 10)).toBeCloseTo(OPENING_PASS_M, 9); // along its way, past the frame
    expect(s.z).toBeLessThan(-10);
  });
});

describe('flightPath', () => {
  it('ends where the shot itself lands, with the points on its way there', () => {
    const w = world({ collide: () => false }),
      points: number[] = [],
      end = newHit(),
      n = flightPath(shot(), w, 1 / 20, 64, points, end),
      hit = fly(shot(), w) as { z: number };
    expect(n).toBeGreaterThan(2);
    expect(points.slice(0, 3)).toEqual([0, MUZZLE_M, 0]); // it starts at the muzzle
    expect(points[(n - 1) * 3 + 2]).toBeCloseTo(hit.z, 0);
    expect(points[(n - 1) * 3 + 1]).toBe(0); // and ends on the ground
  });

  it('follows a grenade through its bounces to where it comes to rest', () => {
    const GRANAT = WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
      points: number[] = [],
      end = newHit(),
      n = flightPath(shot(GRANAT), world({ collide: () => false }), 1 / 20, 64, points, end);
    // thrown level at 15 m/s from 1.35 m, it first lands about 7.9 m out, and rests further on
    expect(-points[(n - 1) * 3 + 2]).toBeGreaterThan(7.9);
    expect(-points[(n - 1) * 3 + 2]).toBeLessThan(14);
  });

  // a shelter's frame across the way north, at z = −5, from 0.2 m to 2.2 m up: a prop to the ray cast
  const frame: NonNullable<ShotWorld['cast']> = (x0, y0, z0, x1, y1, z1, out) => {
    if (!(z0 > -5 && z1 <= -5)) return null;
    const t = (z0 + 5) / (z0 - z1),
      y = y0 + (y1 - y0) * t;
    if (y < 0.2 || y > 2.2) return null;
    Object.assign(out, { kind: HitKind.PROP, target: 0, x: x0 + (x1 - x0) * t, y, z: -5, nx: 0, ny: 0, nz: 1 });
    return out;
  };

  it("shows a throw flying on through a shelter's opening, and bouncing off its frame elsewhere (#3057)", () => {
    const GRANAT = WEAPONS.findIndex(w => w.id === WeaponId.GRANAT),
      endOf = (opening?: ShotWorld['opening']) => {
        const points: number[] = [],
          n = flightPath(
            shot(GRANAT),
            world({ collide: () => false, cast: frame, opening }),
            1 / 20,
            64,
            points,
            newHit(),
          );
        return -points[(n - 1) * 3 + 2];
      };
    expect(endOf()).toBeLessThan(5); // off the frame, back the way it came
    expect(endOf(() => false)).toBeLessThan(5);
    expect(endOf(hit => hit.kind === HitKind.PROP)).toBeGreaterThan(7.9); // through, to where it lands beyond
  });

  it('never gives more points than asked for', () => {
    const points: number[] = [];
    expect(flightPath(shot(), world({ collide: () => false }), 1 / 200, 10, points, newHit())).toBeLessThanOrEqual(10);
  });
});

describe('someone lying on the ground', () => {
  // knocked over across the way north, 8 m off: head to the west, feet to the east, their middle 0.12 m up
  const people = [{ x: 0, z: -8, scale: 1, down: true }],
    lying = [{ person: 0, headX: -0.9, headY: 0.12, headZ: -8, feetX: 0.9, feetY: 0.12, feetZ: -8, radiusM: 0.22 }];

  it('is met by a line of sight looking down at them, and passed over by one looking level', () => {
    const out = newHit(),
      len = Math.hypot(8, 1.5 - 0.12);
    expect(sight(0, 1.5, 0, 0, -(1.5 - 0.12) / len, -8 / len, 0, 100, world({ people, lying }), out)).toBe(true);
    expect(out).toMatchObject({ kind: 'person', target: 0 });
    expect(out.z).toBeCloseTo(-8, 0);
    sight(0, 1.5, 0, 0, 0, -1, 0, 100, world({ people, lying }), out);
    expect(out.kind).toBe('wall');
  });

  it('is not met where nothing says how they lie, as before', () => {
    const out = newHit(),
      len = Math.hypot(8, 1.5 - 0.12);
    sight(0, 1.5, 0, 0, -(1.5 - 0.12) / len, -8 / len, 0, 100, world({ people }), out);
    expect(out.kind).not.toBe('person');
  });

  it('stops a shot that crosses them, before the wall beyond', () => {
    const s = shot(),
      low = [{ ...lying[0], headY: s.y, feetY: s.y }]; // on a table at the muzzle's height: in a level shot's way
    const hit = fly(s, world({ people, lying: low }));
    // where it goes into them, on the near side, facing back at the shooter
    expect(hit).toMatchObject({ kind: 'person', target: 0, z: expect.closeTo(-8 + 0.22, 1) });
    expect(typeof hit === 'object' && hit.nz).toBeGreaterThan(0.9);
  });

  it('lets a grenade by, to lie on the ground past them', () => {
    const s = shot(WEAPONS.findIndex(w => w.id === WeaponId.GRANAT)),
      low = [{ ...lying[0], headY: s.y, feetY: s.y }];
    expect(fly(s, world({ people, lying: low }))).not.toMatchObject({ kind: 'person' });
  });
});

describe('sight', () => {
  it('finds the wall a level line of sight meets, on its face', () => {
    const out = newHit();
    expect(sight(0, 1.5, 0, 0, 0, -1, 0, 100, world(), out)).toBe(true);
    expect(out).toMatchObject({ kind: 'wall' });
    expect(out.z).toBeCloseTo(-20);
  });

  it('starts looking where it is told to, past what stands nearer', () => {
    const people = [{ x: 0, z: -3, scale: 1 }],
      out = newHit();
    sight(0, 1.5, 0, 0, 0, -1, 0, 100, world({ people }), out);
    expect(out.kind).toBe('person');
    sight(0, 1.5, 0, 0, 0, -1, 5, 100, world({ people }), out);
    expect(out.kind).toBe('wall');
  });

  it('names who it meets among many, and none of those beside the line', () => {
    const people = [
        { x: 3, z: -6, scale: 1 }, // beside the line
        { x: 0, z: -40, scale: 1 }, // behind the wall
        { x: 0.2, z: -9, scale: 1 }, // on it
        { x: 0, z: -4, scale: 1, down: true }, // lying down: looked over
      ],
      cars = [{ x: 9, z: -8, h: 0, T }], // parked well to the side
      out = newHit();
    expect(sight(0, 1.5, 0, 0, 0, -1, 0, 100, world({ people, cars }), out)).toBe(true);
    expect(out).toMatchObject({ kind: 'person', target: 2 });
    people[2].x = 1; // step aside, and the line goes on to the wall
    sight(0, 1.5, 0, 0, 0, -1, 0, 100, world({ people, cars }), out);
    expect(out.kind).toBe('wall');
  });

  it('gives its far end when it meets nothing', () => {
    const out = newHit();
    expect(sight(0, 1.5, 0, 1, 0, 0, 0, 50, world(), out)).toBe(false);
    expect(out).toMatchObject({ x: 50, y: 1.5, z: 0 });
  });
});

describe('aimAt', () => {
  it('sends a shot through the point it is aimed at, drop and all', () => {
    for (const weapon of [PICKADOLL, WEAPONS.findIndex(w => w.id === WeaponId.GULDARTPUFFRA)]) {
      // a point on the house's south wall, 3 m up and a little to the east
      const { yaw, pitch } = aimAt(WEAPONS[weapon].speedMs, 0, MUZZLE_M, 0, 2, 3, -20, { yaw: 0, pitch: 0 });
      const hit = fly(
        {
          x: 0,
          y: MUZZLE_M,
          z: 0,
          ...aimShot(WEAPONS[weapon], yaw, pitch),
          ageS: 0,
          weapon,
          bounced: 0,
          lifeS: 0,
          lying: false,
        },
        world(),
      );
      expect(hit).toMatchObject({ kind: 'wall' });
      if (hit !== ShotStep.GONE) {
        expect(hit.x).toBeCloseTo(2, 0);
        expect(hit.y).toBeCloseTo(3, 0);
      }
    }
  });

  it('fires as far as it can at a point out of reach, so aiming farther never lands nearer', () => {
    // 10 m/s reaches about 10 m on level ground: at 500 m, or 50 m, it goes at 45°, the pitch that carries farthest
    expect(aimAt(10, 0, 0, 0, 0, 0, -500, { yaw: 0, pitch: 0 }).pitch).toBeCloseTo(Math.PI / 4);
    expect(aimAt(10, 0, 0, 0, 0, 0, -50, { yaw: 0, pitch: 0 }).pitch).toBeCloseTo(Math.PI / 4);
    // 3 m below, the farthest-carrying pitch is flatter: tan θ = v / √(v² + 2g·3)
    expect(aimAt(10, 0, 0, 0, 0, -3, -500, { yaw: 0, pitch: 0 }).pitch).toBeCloseTo(
      Math.atan(10 / Math.sqrt(100 + 2 * 9.8 * 3)),
    );
    // high above, out of reach too: along the line to it
    expect(aimAt(10, 0, 0, 0, 0, 400, -500, { yaw: 0, pitch: 0 }).pitch).toBeCloseTo(Math.atan2(400, 500));
  });

  it('throws a slow shot out of reach from a fast car forwards, not back over your shoulder', () => {
    // 11 m/s from a car at 20 m/s north, at the ground 60 m ahead: far out of reach, and the lead would flip the aim
    const a = aimAtMoving(11, 0, 1, 0, 0, 0, -60, 0, -20, { yaw: 0, pitch: 0 });
    expect(Math.abs(a.yaw)).toBeLessThan(0.01);
  });

  it("doesn't jump as the point crosses the edge of reach", () => {
    // 26 m/s reaches about 69 m on level ground; the pitch changes little either side of it
    const pitchAt = (m: number) => aimAt(26, 0, 0, 0, 0, 0, -m, { yaw: 0, pitch: 0 }).pitch,
      edgeM = (26 * 26) / 9.8;
    expect(Math.abs(pitchAt(edgeM + 0.5) - pitchAt(edgeM - 0.5))).toBeLessThan(0.1);
  });
});

describe('assistTarget', () => {
  const people = [
    { x: 2, z: -20, scale: 1 }, // a little right of north
    { x: -20, z: 0, scale: 1 }, // due west
  ];

  it('is who you look most nearly at, not who stands nearest', () => {
    const near = { x: 1.2, z: -5, scale: 1 }, // 5 m off, well to the side
      far = { x: 2, z: -40, scale: 1 }; // 40 m off, nearly dead ahead
    expect(assistTarget(0, 0, 0, { people: [near, far], cars: [] }, 0.3, 45)).toBe(far);
  });

  it('is the target inside the cone', () => {
    expect(assistTarget(0, 0, 0, { people, cars: [] }, 0.3, 45)).toBe(people[0]);
  });

  it('is nobody when nobody is inside the cone or the range', () => {
    expect(assistTarget(0, 0, Math.PI, { people, cars: [] }, 0.3, 45)).toBeNull();
    expect(assistTarget(0, 0, 0, { people, cars: [] }, 0.3, 10)).toBeNull();
  });
});

describe('isAimTarget', () => {
  const lying = [{ person: 0 }]; // the crowd's first person lies on the ground

  it('is a car, or a person standing', () => {
    expect(isAimTarget({ kind: HitKind.CAR, target: 0 }, lying)).toBe(true);
    expect(isAimTarget({ kind: HitKind.PERSON, target: 1 }, lying)).toBe(true);
    expect(isAimTarget({ kind: HitKind.PERSON, target: 0 }, undefined)).toBe(true);
  });

  it('is not someone lying on the ground, nor a wall', () => {
    expect(isAimTarget({ kind: HitKind.PERSON, target: 0 }, lying)).toBe(false);
    expect(isAimTarget({ kind: HitKind.WALL, target: -1 }, lying)).toBe(false);
  });

  it('lets the assist look past a fighter lying under the crosshair for one standing in the cone', () => {
    const down = { x: 0, z: -10, scale: 1, down: true }, // dead ahead, utslagen
      standing = { x: 2, z: -25, scale: 1 }, // a little right of north, inside the cone
      people = [down, standing];
    const onTarget = isAimTarget({ kind: HitKind.PERSON, target: 0 }, lying);
    expect(onTarget).toBe(false);
    expect(assistTarget(0, 0, 0, { people, cars: [] }, 0.3, 45)).toBe(standing);
  });
});

describe('knocksOut', () => {
  it("is a heavy gun's shot on the head: not on the body, nor a light one on the head", () => {
    expect(knocksOut(true, 300)).toBe(true); // the Älgstudsare's 200 N·s, with the headshot's extra
    expect(knocksOut(false, 300)).toBe(false);
    expect(knocksOut(true, 60)).toBe(false); // the Pickadoll's 40 N·s on the head
  });
});

describe('onHead', () => {
  it('takes the top of a person for their head, by their size', () => {
    expect(onHead(1.6, 0, 1)).toBe(true);
    expect(onHead(1.4, 0, 1)).toBe(false);
    expect(onHead(1.6, 0, 1.1)).toBe(false); // a tall person's head is higher up
    expect(onHead(1.6, 0.3, 1)).toBe(false); // at head height, but past the shoulder
  });
});

describe('knockbackOf', () => {
  it('pushes by what the shot weighs times its speed, so a faster weapon pushes harder', () => {
    expect(knockbackOf({ shotMassKg: 0.5, speedMs: 80 })).toBe(40);
    expect(knockbackOf({ shotMassKg: 0.5, speedMs: 160 })).toBe(80);
  });

  it("keeps the pushes the weapons' power gave: 40 N·s a point", () => {
    const by = (id: WeaponId) => knockbackOf(WEAPONS.find(w => w.id === id)!);
    expect(by(WeaponId.PICKADOLL)).toBeCloseTo(40, 0);
    expect(by(WeaponId.ALGSTUDSARE)).toBeCloseTo(200, 0);
  });
});

describe('slideCar', () => {
  it('slides a parked car along a push that beats its brakes', () => {
    const c = { x: 10, z: 5, mode: CarMode.PARKED };
    expect(slideCar(c, 0, -1, 120)).toBe(true);
    expect(c.x).toBe(10);
    expect(c.z).toBeCloseTo(5 - 120 * 0.0035); // 0.0035 m an N·s
  });

  it("holds a parked car against a pistol's push: the shot only marks it", () => {
    const c = { x: 10, z: 5, mode: CarMode.PARKED };
    const pickadoll = WEAPONS.find(w => w.id === WeaponId.PICKADOLL)!;
    expect(slideCar(c, 0, -1, knockbackOf(pickadoll))).toBe(false);
    expect(c).toEqual({ x: 10, z: 5, mode: 'parked' });
  });

  it('leaves a car that drives where its driving puts it', () => {
    const c = { x: 10, z: 5, mode: CarMode.AI };
    expect(slideCar(c, 1, 0, 500)).toBe(false);
    expect(c).toMatchObject({ x: 10, z: 5 });
  });
});

describe("the Ärtpuffra's scatter", () => {
  const PEA = WEAPONS.findIndex(w => w.id === WeaponId.ARTPUFFRA);
  // a pea that has flown 16 m at 32 m/s, past the reach where one by a person or a car may split
  const pea = (over: Partial<Shot> = {}): Shot => ({ ...shot(PEA), lifeS: 0.5, ...over });

  it('splits a pea near a person standing, and not one far off or lying down', () => {
    const near = world({ people: [{ x: 0, z: -2, scale: 1 }] });
    expect(shouldScatter(pea(), near, 1 / 60)).toBe(true);
    expect(shouldScatter(pea(), world({ people: [{ x: 0, z: -9, scale: 1 }] }), 1 / 60)).toBe(false);
    expect(shouldScatter(pea(), world({ people: [{ x: 0, z: -2, scale: 1, down: true }] }), 1 / 60)).toBe(false);
  });

  it('splits a pea at the top of a lob, but not a flat shot at the top of its own small arc', () => {
    const top = { vy: -0.05, y: SCATTER_LOB_M + 1 };
    expect(shouldScatter(pea(top), world(), 1 / 60)).toBe(true);
    expect(shouldScatter(pea({ vy: -0.05 }), world(), 1 / 60)).toBe(false); // at the muzzle's height
    expect(shouldScatter(pea({ vy: -3, y: SCATTER_LOB_M + 1 }), world(), 1 / 60)).toBe(false); // long past the top
  });

  it("never splits again, nor splits any other weapon's shot", () => {
    const near = world({ people: [{ x: 0, z: -2, scale: 1 }] });
    expect(shouldScatter(pea({ scattered: true }), near, 1 / 60)).toBe(false);
    expect(shouldScatter(shot(), near, 1 / 60)).toBe(false);
  });

  it('splits a pea near a car, but not one higher up than a rain would reach', () => {
    const car = world({ cars: [{ x: 0, z: -3, h: 0, T }] });
    expect(shouldScatter(pea(), car, 1 / 60)).toBe(true);
    expect(shouldScatter(pea({ y: 8, vy: -5 }), car, 1 / 60)).toBe(false); // 8 m up, falling fast: not the top of a lob
  });

  it('flies on from the car it was fired from, and splits by it once it has bounced back', () => {
    const own = { x: 0, z: 0, h: 0, T };
    expect(shouldScatter(pea(), world({ cars: [own], passCar: own }), 1 / 60)).toBe(false);
    expect(shouldScatter(pea({ bounced: 1 }), world({ cars: [own], passCar: own }), 1 / 60)).toBe(true);
  });

  it('flies on from the muzzle beside a parked car or a person, and splits by them once it has flown 7 m', () => {
    const parked = world({ cars: [{ x: 0, z: -2, h: 0, T }] }),
      beside = world({ people: [{ x: 1, z: -1, scale: 1 }] });
    expect(shouldScatter(pea({ lifeS: 0.1 }), parked, 1 / 60)).toBe(false); // 3.2 m out
    expect(shouldScatter(pea({ lifeS: 0.1 }), beside, 1 / 60)).toBe(false);
    expect(shouldScatter(pea({ lifeS: 0.25 }), parked, 1 / 60)).toBe(true); // 8 m out
  });

  it('never splits a pea lying still', () => {
    expect(shouldScatter(pea({ lying: true }), world({ people: [{ x: 0, z: -2, scale: 1 }] }), 1 / 60)).toBe(false);
  });

  it('gives the smaller ones a share of the push and damage, so the rain hits as one pea', () => {
    const { scatterInto } = WEAPONS[PEA];
    expect(shareOf(pea())).toBe(1);
    expect(shareOf(pea({ scattered: true })) * scatterInto).toBeCloseTo(1);
  });

  it('sends the smaller ones on slower, spread out and never up', () => {
    const rolls = [0, 1, 0.5, 1, 0];
    for (const roll of rolls) {
      const v = scatterSpeed({ vx: 0, vy: 4, vz: -30 }, () => roll, { vx: 0, vy: 0, vz: 0 });
      expect(v.vy).toBeLessThanOrEqual(0);
      expect(v.vz).toBeGreaterThan(-30);
      expect(Math.abs(v.vx)).toBeLessThanOrEqual(3);
    }
  });
});

describe('a light throw', () => {
  const push = (id: WeaponId) => knockbackOf(WEAPONS.find(w => w.id === id) ?? WEAPONS[0]);

  it("staggers with the Ärtpuffra's pea, its headshot too, and throws with the Minigun, the Guldärtpuffran and anything heavier", () => {
    expect(staggers(push(WeaponId.ARTPUFFRA))).toBe(true);
    expect(staggers(push(WeaponId.ARTPUFFRA) * 1.5)).toBe(true); // a headshot throws half as hard again
    expect(staggers(push(WeaponId.MINIGUN))).toBe(false);
    expect(staggers(push(WeaponId.GULDARTPUFFRA))).toBe(false);
    expect(staggers(push(WeaponId.PICKADOLL))).toBe(false);
  });

  it("staggers with the Luftgevär's body hit, and throws with its headshot", () => {
    expect(staggers(push(WeaponId.LUFTGEVAR))).toBe(true);
    expect(staggers(push(WeaponId.LUFTGEVAR) * 1.5)).toBe(false);
  });
});

describe('a knock', () => {
  const push = (id: WeaponId) => knockbackOf(WEAPONS.find(w => w.id === id) ?? WEAPONS[0]);

  it('sits people down only from a heavy gun, never from the Pickadoll, even on the head', () => {
    expect(knocksDown(push(WeaponId.PICKADOLL) * 1.5)).toBe(false); // a headshot pushes half as hard again
    expect(knocksDown(push(WeaponId.MINIGUN))).toBe(false);
    expect(knocksDown(push(WeaponId.ALGSTUDSARE))).toBe(true);
  });

  // a made-up shot's push, not a real gun's, so taking a gun out can't leave the line untested (#2468); the line is
  // written out, not read from the module, so moving it fails this
  it('sits people down from 100 N·s, and not from just under it', () => {
    expect(knocksDown(100 - PUSH_EPSILON_NS)).toBe(false);
    expect(knocksDown(100)).toBe(true);
  });
});

describe('Tysta Tora, Kaparen’s rifle', () => {
  const byId = (id: WeaponId) => WEAPONS.find(w => w.id === id)!;

  it('hits as hard as the Älgstudsare it was made from, its shot slower for its suppressor, slower to fire again', () => {
    const tora = byId(WeaponId.TYSTA_TORA),
      club = byId(WeaponId.ALGSTUDSARE);
    expect(tora.damage).toBe(club.damage);
    expect(tora.shotMassKg * tora.speedMs).toBeCloseTo(club.shotMassKg * club.speedMs); // the same push
    expect(tora.speedMs).toBeCloseTo(club.speedMs * 0.8, 0);
    expect(tora.coolS).toBeCloseTo(club.coolS * 1.3);
  });

  it('leaves no streak and is suppressed, so nobody sees where the shot came from', () => {
    const tora = byId(WeaponId.TYSTA_TORA);
    expect(tora.streakM).toBe(0);
    expect('suppressed' in tora && tora.suppressed).toBe(true);
  });

  it('is quiet for the suppressor on its barrel, not for being his', () => {
    expect(TYSTA_TORA_BUILD.muzzle).toBe(GunMuzzle.SUPPRESSOR);
    expect(gunTraits(TYSTA_TORA_BUILD).suppressed).toBe(true);
    expect(isLoudShot(byId(WeaponId.TYSTA_TORA))).toBe(false);
  });
});

describe('where a shot leaves a shooter', () => {
  it('leaves a grown-up at the shoulder, and a smaller body at its own, lower shoulder', () => {
    expect(muzzleAboveFeetM(1)).toBe(MUZZLE_M);
    // EPA-lillebror on foot, drawn at 0.66 of a grown-up (KID_SCALE): his gun 0.46 m lower, at his own drawn shoulder
    expect(muzzleAboveFeetM(0.66)).toBeCloseTo(0.891);
    expect(muzzleAboveFeetM(0.66)).toBeLessThan(MUZZLE_M);
  });
});

describe('shotsHome', () => {
  const indexOf = (id: WeaponId) => WEAPONS.findIndex(w => w.id === id);

  it('is true for the Guldärtpuffran, whose build has the super scope, and not for a plain gun', () => {
    expect(shotsHome(indexOf(WeaponId.GULDARTPUFFRA))).toBe(true);
    expect(shotsHome(indexOf(WeaponId.PICKADOLL))).toBe(false);
  });
});

describe('firesShot', () => {
  // the throws and the grappling hook are no shot; every gun's is, the suppressed Tysta Tora's too, for whoever sees it
  const NO_SHOT: readonly WeaponId[] = [WeaponId.GRANAT, WeaponId.FOTANGLAR, WeaponId.ENTRAHAKEN];

  it.each(WEAPONS.map(w => [w.id, w] as const))('%s fires a shot only if it is a gun', (id, weapon) => {
    expect(firesShot(weapon)).toBe(!NO_SHOT.includes(id));
  });
});

describe('isLoudShot', () => {
  // the throws, the grappling hook and the suppressed Tysta Tora make no bang; every other weapon is loud
  const QUIET: readonly WeaponId[] = [WeaponId.GRANAT, WeaponId.FOTANGLAR, WeaponId.ENTRAHAKEN, WeaponId.TYSTA_TORA];

  it.each(WEAPONS.map(w => [w.id, w] as const))('%s is loud only if it is a gun without a suppressor', (id, weapon) => {
    expect(isLoudShot(weapon)).toBe(!QUIET.includes(id));
  });
});

describe('a shot that can hit you', () => {
  const you = (z: number) => ({ x: 0, z, baseY: 0, tallM: 1.8, radiusM: 0.35 });

  it('meets you where it first comes within your radius', () => {
    const hit = fly(shot(), world({ you: you(-10) }));
    expect(hit).toMatchObject({ kind: 'person', target: YOU_TARGET, fliesOn: false });
    expect(typeof hit === 'object' && hit.z).toBeCloseTo(-9.65, 1);
  });

  it('meets a wall first when you stand behind it, without a ray cast and with one', () => {
    expect(fly(shot(), world({ you: you(-25) }))).toMatchObject({ kind: 'wall' }); // the house at z = -20
    // a ray cast that finds a wall across the way at z = -5, and you at -10 behind it
    const cast: NonNullable<ShotWorld['cast']> = (x0, y0, z0, x1, y1, z1, out) => {
      if (z1 > -5) return null;
      const t = (-5 - z0) / (z1 - z0);
      Object.assign(out, { kind: HitKind.WALL, target: -1, x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, z: -5 });
      Object.assign(out, { nx: 0, ny: 0, nz: 1, dx: 0, dz: -1 });
      return out;
    };
    expect(fly(shot(), world({ you: you(-10), cast }))).toMatchObject({ kind: 'wall' });
    expect(fly(shot(), world({ you: you(-3), cast }))).toMatchObject({ target: YOU_TARGET }); // you before the wall
  });

  it('meets a body lying between first, and you when you stand before it (#2825)', () => {
    const s = shot(),
      people = [{ x: 0, z: -5, scale: 1, down: true }],
      // lying across the way 5 m off, on a table at the muzzle's height: in a level shot's way
      lying = [{ person: 0, headX: -0.9, headY: s.y, headZ: -5, feetX: 0.9, feetY: s.y, feetZ: -5, radiusM: 0.22 }],
      // a ray cast that meets nothing: the shot flies in its long pieces, and you just past the body share one with
      // it on a slow frame
      cast: NonNullable<ShotWorld['cast']> = () => null;
    for (const z of [-5.7, -10])
      expect(fly(shot(), world({ you: you(z), people, lying, cast }), 1 / 10)).toMatchObject({
        kind: 'person',
        target: 0,
      });
    expect(fly(shot(), world({ you: you(-3), people, lying, cast }), 1 / 10)).toMatchObject({ target: YOU_TARGET });
  });

  it('meets you at once when its step starts inside you, and not when it flies away or stops short', () => {
    const inside = shot();
    inside.z = -10;
    expect(fly(inside, world({ you: you(-10.1) }))).toMatchObject({ target: YOU_TARGET });
    const away = shot();
    away.vz = -away.vz; // south, away from you
    expect(fly(away, world({ you: you(-3), collide: () => false }))).not.toMatchObject({ target: YOU_TARGET });
    const s = shot(),
      out = newHit();
    expect(stepShot(s, 1 / 60, world({ you: you(-30) }), out)).toBe(ShotStep.FLYING); // you far beyond this step
  });

  it('passes over your head', () => {
    const s = shot();
    s.y = 2.5;
    s.vy = 0;
    const hit = fly(s, world({ you: you(-10) }));
    expect(typeof hit === 'object' && hit.target).not.toBe(YOU_TARGET);
  });
});

describe('a missile from an RC toy (its own homing and motor)', () => {
  // a pickadoll shot fired east from 3 m up, slowly, as a toy's missile leaves
  const missile = (over: Partial<Shot> = {}): Shot => ({ ...shot(), x: 0, y: 3, z: 0, vx: 20, vy: 0, vz: 0, ...over });
  const open = world({ collide: () => false });

  it('flies level while its motor burns, then falls as a shot does', () => {
    const m = missile({ burnS: 1 }),
      out = newHit();
    for (let i = 0; i < 54; i++) stepShot(m, 1 / 60, open, out);
    expect(m.y).toBeCloseTo(3, 5);
    expect(m.vy).toBe(0);
    for (let i = 0; i < 12; i++) stepShot(m, 1 / 60, open, out);
    expect(m.vy).toBeLessThan(0);
  });

  it('homes on its own spec, though its weapon’s shots don’t', () => {
    const someone = world({ collide: () => false, people: [{ x: 30, z: 6, scale: 1 }] }),
      homing = { turnRadS: 2.5, coneRad: 0.5, reachM: 80, armedM: 3 };
    expect(shotsHome(PICKADOLL)).toBe(false);
    expect(fly(missile({ burnS: 3, homing }), someone)).toMatchObject({ kind: 'person', target: 0 });
    expect(fly(missile({ burnS: 3 }), someone)).not.toMatchObject({ kind: 'person' });
  });
});
