import { describe, expect, it } from 'vitest';
import { AMMOS, AmmoId, EffectKind, effectOf } from '#game/sim/ammo';
import { RC_PLANE } from '#game/sim/rc-plane';
import { HitKind, knockbackOf, SHOTS_MAX, stumbles, WEAPONS } from '#game/sim/shots';
import { blotPushOf } from '#game/sim/splat';
import {
  aimPoint,
  alongNose,
  type GunShot,
  gunShot,
  HELI_GUNS,
  hasRoomFor,
  newGunTimers,
  OTHERS_SHOTS_MAX,
  PLANE_GUNS,
  sizedShot,
  stepGuns,
  TOY_AMMOS,
  TOY_GUN_FIRES,
  toyShotSeed,
} from '#game/sim/toy-guns';
import { buildToy, DEFAULT_BUILDS, ToySlot } from '#game/sim/toy-parts';

const DT = 1 / 60;
const GUNS = buildToy(DEFAULT_BUILDS.RC_PLANE).numbers?.guns ?? [];
const [LEFT, RIGHT] = GUNS;
const COOL_S = LEFT.gun.coolS;
const noSpread = () => 0.5;
const shotOut = (): GunShot => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
// a plane flying level east at 15 m/s, its wheels' bottom 20 m up
const EAST = { x: 0, y: 20 + RC_PLANE.GEAR_M, z: 0, h: Math.PI / 2, pitch: 0, roll: 0 };
// what a plane at `p` flying `v` m/s along its nose gives its shots
const nose = (v: number, p = EAST) => alongNose(p, v, { x: 0, y: 0, z: 0 });
const MUZZLE_AT = PLANE_GUNS.muzzles;

describe('toy guns: when they fire', () => {
  it('fires the pair in turn, as soon as the trigger is pulled, each at its own rate', () => {
    const timers = newGunTimers(GUNS),
      out: number[] = [],
      fired: { t: number; gun: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const n = stepGuns(timers, GUNS, true, DT, out);
      for (let k = 0; k < n; k++) fired.push({ t: i * DT, gun: out[k] });
    }
    expect(fired[0]).toEqual({ t: 0, gun: 0 }); // the left, at once
    expect(fired[1].gun).toBe(1); // then the right, half a wait behind
    expect(fired[1].t).toBeCloseTo(COOL_S / 2, 1);
    // a second: each gun about 1 / coolS times
    expect(fired.length).toBeGreaterThanOrEqual(Math.floor(2 / COOL_S));
    expect(fired.length).toBeLessThanOrEqual(Math.ceil(2 / COOL_S));
  });

  it('fires nothing with the trigger let go, and gets ready again for the next pull', () => {
    const timers = newGunTimers(GUNS),
      out: number[] = [];
    for (let i = 0; i < 5; i++) stepGuns(timers, GUNS, true, DT, out);
    let n = 0;
    for (let i = 0; i < 30; i++) n += stepGuns(timers, GUNS, false, DT, out);
    expect(n).toBe(0);
    expect(stepGuns(timers, GUNS, true, DT, out)).toBe(1);
    expect(out[0]).toBe(0);
  });
});

describe('toy guns: where a shot leaves', () => {
  it('leaves from each gun’s muzzle, under the wing either side, ahead of the plane', () => {
    const l = gunShot(EAST, nose(15), LEFT, noSpread, shotOut()),
      r = gunShot(EAST, nose(15), RIGHT, noSpread, shotOut());
    // flying east, the left wing points north (−z)
    expect(l.z).toBeCloseTo(MUZZLE_AT[ToySlot.LEFT_MOUNT][0], 5);
    expect(r.z).toBeCloseTo(MUZZLE_AT[ToySlot.RIGHT_MOUNT][0], 5);
    expect(l.x).toBeCloseTo(-MUZZLE_AT[ToySlot.LEFT_MOUNT][2], 5);
    expect(l.y).toBeCloseTo(20 + MUZZLE_AT[ToySlot.LEFT_MOUNT][1], 5);
  });

  it('flies along the nose at the gun’s speed plus the plane’s, toed in so the pair meet at the aim', () => {
    const l = gunShot(EAST, nose(15), LEFT, noSpread, shotOut()),
      r = gunShot(EAST, nose(15), RIGHT, noSpread, shotOut());
    expect(l.vx).toBeGreaterThan(LEFT.gun.speedMs + 14);
    expect(l.vy).toBeCloseTo(0, 5);
    expect(l.vz).toBeGreaterThan(0); // the left one, north of the line, heads in towards it
    expect(r.vz).toBeCloseTo(-l.vz, 5);
    // where the left one crosses the plane's line is where the aim's cross is, but for the drop
    const at = aimPoint(EAST, nose(15), LEFT.gun, { x: 0, y: 0, z: 0 }),
      t = (0 - l.z) / l.vz;
    expect(l.x + l.vx * t).toBeCloseTo(at.x, 0);
    expect(at.y).toBeLessThan(l.y);
  });

  it('turns with the plane: climbing, its shots climb', () => {
    const climb = gunShot({ ...EAST, pitch: 0.3 }, nose(15, { ...EAST, pitch: 0.3 }), LEFT, noSpread, shotOut());
    expect(Math.atan2(climb.vy, climb.vx)).toBeCloseTo(0.3, 1);
  });

  it('spreads within the gun’s angle', () => {
    let wide = 0;
    for (const roll of [0, 1]) {
      const s = gunShot(EAST, nose(0), LEFT, () => roll, shotOut()),
        straight = gunShot(EAST, nose(0), LEFT, noSpread, shotOut());
      const cos =
        (s.vx * straight.vx + s.vy * straight.vy + s.vz * straight.vz) /
        (Math.hypot(s.vx, s.vy, s.vz) * Math.hypot(straight.vx, straight.vy, straight.vz));
      wide = Math.max(wide, Math.acos(Math.min(1, cos)));
    }
    expect(wide).toBeGreaterThan(0);
    expect(wide).toBeLessThanOrEqual(LEFT.gun.spreadRad * Math.SQRT2 + 1e-6);
  });
});

describe('toy guns: on the helicopter', () => {
  // hovering 5 m up facing east, drifting south at 3 m/s; its `y` is its skids' bottom
  const HOVER = { x: 0, y: 5, z: 0, h: Math.PI / 2, pitch: 0, roll: 0 },
    drift = { x: 0, y: 0, z: 3 };

  it('leaves from either side of its cabin, over its skids, and carries its drift', () => {
    const l = gunShot(HOVER, drift, LEFT, noSpread, shotOut(), HELI_GUNS),
      still = gunShot(HOVER, { x: 0, y: 0, z: 0 }, LEFT, noSpread, shotOut(), HELI_GUNS);
    expect(l.y).toBeCloseTo(5 + HELI_GUNS.muzzles[ToySlot.LEFT_MOUNT][1], 5);
    expect(l.z).toBeCloseTo(HELI_GUNS.muzzles[ToySlot.LEFT_MOUNT][0], 5); // the left side, north
    expect(l.vx).toBeGreaterThan(LEFT.gun.speedMs - 1);
    expect(l.vz - still.vz).toBeCloseTo(3, 5);
  });

  it('aims where its drifting shots cross its line', () => {
    const at = aimPoint(HOVER, drift, LEFT.gun, { x: 0, y: 0, z: 0 }, HELI_GUNS),
      t = 25 / LEFT.gun.speedMs;
    expect(at.x).toBeCloseTo(25, 0);
    expect(at.z).toBeCloseTo(3 * t, 1);
    expect(at.y).toBeLessThan(5);
  });
});

describe('toy guns: the shot and its splat', () => {
  const pickadoll = WEAPONS.find(w => w.id === TOY_GUN_FIRES) ?? WEAPONS[0];

  it('scales the shot and its splat together, so the splat’s area goes with sizeK squared', () => {
    const k = LEFT.gun.sizeK,
      sized = sizedShot(pickadoll, k);
    expect(sized.shotM).toBeCloseTo(pickadoll.shotM * k, 10);
    expect(sized.splatM).toBeCloseTo(pickadoll.splatM * k, 10);
    expect(sized.splatM / sized.shotM).toBeCloseTo(pickadoll.splatM / pickadoll.shotM, 10);
    expect((sized.splatM / pickadoll.splatM) ** 2).toBeCloseTo(k * k, 10);
    // its push goes with the paint in it, by the splat's own rule: the push of a blot the size of its splat
    expect(sized.pushNs).toBeCloseTo(blotPushOf(sized.splatM), 6);
    expect(sized.pushNs).toBeCloseTo(knockbackOf(pickadoll) * k ** 3, 6);
    // and so does what it does to a car: a twentieth of the push, as every weapon's
    expect(sized.damage).toBeCloseTo(pickadoll.damage * k ** 3, 6);
    expect(sized.damage / sized.pushNs).toBeCloseTo(pickadoll.damage / knockbackOf(pickadoll), 6);
  });

  it('leaves a weapon as it is at sizeK 1', () => {
    const same = sizedShot(pickadoll, 1);
    expect(same.shotM).toBe(pickadoll.shotM);
    expect(same.splatM).toBe(pickadoll.splatM);
    expect(same.pushNs).toBeCloseTo(knockbackOf(pickadoll), 10);
    expect(same.damage).toBeCloseTo(pickadoll.damage, 10);
  });

  it('splats and stares but makes nobody stumble on the body; a headshot does, as every weapon’s whole shot does', () => {
    const pushNs = sizedShot(pickadoll, LEFT.gun.sizeK).pushNs;
    expect(stumbles(pushNs)).toBe(false);
    expect(stumbles(pushNs * 1.5)).toBe(true); // the head's extra (HEAD_THROW_K)
    // every weapon that fires gegga stumbles someone as before, a rain weighed whole
    for (const w of WEAPONS)
      if (knockbackOf(w) > 1 && !('hook' in w)) expect(stumbles(knockbackOf(w)), w.id).toBe(true);
  });
});

describe('toy guns: other players’ shots', () => {
  it('fills no more than their own share of the shots in the air, and leaves the rest for yours', () => {
    let inAir = 0,
      others = 0;
    while (hasRoomFor(inAir, others, false, SHOTS_MAX)) {
      inAir++;
      others++;
    }
    expect(others).toBe(OTHERS_SHOTS_MAX);
    let mine = 0;
    while (hasRoomFor(inAir, others, true, SHOTS_MAX)) {
      inAir++;
      mine++;
    }
    expect(mine).toBe(SHOTS_MAX - OTHERS_SHOTS_MAX);
    expect(hasRoomFor(inAir, others, true, SHOTS_MAX)).toBe(false); // the pool is full all the same
  });

  it('gives a shot the same colour roll on every screen, from its stand and its number, each its own', () => {
    expect(toyShotSeed(1, 7)).toBe(toyShotSeed(1, 7));
    const seeds = new Set<number>();
    for (let seat = 0; seat < 4; seat++) for (let n = 0; n < 50; n++) seeds.add(toyShotSeed(seat, n));
    expect(seeds.size).toBe(200);
    for (const v of seeds) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('rc toy guns: toys hurt nobody', () => {
  const toy = (id: AmmoId) => TOY_AMMOS.find(a => a.id === id)!;

  it('keeps each ammo in its place, so a shot’s ammo index reads the same in both', () => {
    expect(TOY_AMMOS.map(a => a.id)).toEqual(AMMOS.map(a => a.id));
  });

  it('throws or knocks nobody down with a toy’s pang or gegga, but still splats them', () => {
    for (const id of [AmmoId.PANG, AmmoId.GEGGA]) {
      expect(effectOf(toy(id), EffectKind.THROW)).toBeUndefined();
      expect(effectOf(toy(id), EffectKind.KNOCK)).toBeUndefined();
      expect(effectOf(toy(id), EffectKind.SPLAT)).toBeDefined();
    }
    expect(effectOf(toy(AmmoId.GEGGA), EffectKind.STARE)).toBeDefined(); // they still look round
  });

  it('sets nobody dancing with dans, should a toy’s gun be given it', () => {
    expect(effectOf(toy(AmmoId.DANS), EffectKind.DANCE)).toBeUndefined();
    expect(effectOf(toy(AmmoId.DANS), EffectKind.SPLAT)).toBeDefined();
    expect(effectOf(AMMOS.find(a => a.id === AmmoId.DANS)!, EffectKind.DANCE)).toBeDefined(); // the player's own still does
  });

  it('never reaches you on foot: a shot hits no player, and a toy drops no spikes', () => {
    expect(Object.values(HitKind)).toEqual(['ground', 'wall', 'car', 'person', 'prop']); // `person` is the crowd's
    for (const a of TOY_AMMOS) expect(effectOf(a, EffectKind.SPIKES)).toBeUndefined();
  });

  it('dents, punctures and shoves no car with a toy’s pang', () => {
    const pang = toy(AmmoId.PANG);
    expect(effectOf(pang, EffectKind.DAMAGE)).toBeUndefined();
    expect(effectOf(pang, EffectKind.PUNCTURE)).toBeUndefined();
    expect(effectOf(pang, EffectKind.SHOVE)).toBeUndefined();
    // the player's own pang keeps them all
    const own = AMMOS.find(a => a.id === AmmoId.PANG)!;
    expect(
      [EffectKind.DAMAGE, EffectKind.PUNCTURE, EffectKind.SHOVE, EffectKind.THROW].every(k => effectOf(own, k)),
    ).toBe(true);
  });
});
