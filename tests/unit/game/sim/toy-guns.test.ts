import { describe, expect, it } from 'vitest';
import { RC_PLANE } from '#game/sim/rc-plane';
import { knockbackOf, WEAPONS } from '#game/sim/shots';
import {
  aimPoint,
  type GunShot,
  gunShot,
  MUZZLE_AT,
  newGunTimers,
  sizedShot,
  stepGuns,
  TOY_GUN_FIRES,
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
    const l = gunShot(EAST, 15, LEFT, noSpread, shotOut()),
      r = gunShot(EAST, 15, RIGHT, noSpread, shotOut());
    // flying east, the left wing points north (−z)
    expect(l.z).toBeCloseTo(MUZZLE_AT[ToySlot.LEFT_MOUNT][0], 5);
    expect(r.z).toBeCloseTo(MUZZLE_AT[ToySlot.RIGHT_MOUNT][0], 5);
    expect(l.x).toBeCloseTo(-MUZZLE_AT[ToySlot.LEFT_MOUNT][2], 5);
    expect(l.y).toBeCloseTo(20 + MUZZLE_AT[ToySlot.LEFT_MOUNT][1], 5);
  });

  it('flies along the nose at the gun’s speed plus the plane’s, toed in so the pair meet at the aim', () => {
    const l = gunShot(EAST, 15, LEFT, noSpread, shotOut()),
      r = gunShot(EAST, 15, RIGHT, noSpread, shotOut());
    expect(l.vx).toBeGreaterThan(LEFT.gun.speedMs + 14);
    expect(l.vy).toBeCloseTo(0, 5);
    expect(l.vz).toBeGreaterThan(0); // the left one, north of the line, heads in towards it
    expect(r.vz).toBeCloseTo(-l.vz, 5);
    // where the left one crosses the plane's line is where the aim's cross is, but for the drop
    const at = aimPoint(EAST, 15, LEFT.gun, { x: 0, y: 0, z: 0 }),
      t = (0 - l.z) / l.vz;
    expect(l.x + l.vx * t).toBeCloseTo(at.x, 0);
    expect(at.y).toBeLessThan(l.y);
  });

  it('turns with the plane: climbing, its shots climb', () => {
    const climb = gunShot({ ...EAST, pitch: 0.3 }, 15, LEFT, noSpread, shotOut());
    expect(Math.atan2(climb.vy, climb.vx)).toBeCloseTo(0.3, 1);
  });

  it('spreads within the gun’s angle', () => {
    let wide = 0;
    for (const roll of [0, 1]) {
      const s = gunShot(EAST, 0, LEFT, () => roll, shotOut()),
        straight = gunShot(EAST, 0, LEFT, noSpread, shotOut());
      const cos =
        (s.vx * straight.vx + s.vy * straight.vy + s.vz * straight.vz) /
        (Math.hypot(s.vx, s.vy, s.vz) * Math.hypot(straight.vx, straight.vy, straight.vz));
      wide = Math.max(wide, Math.acos(Math.min(1, cos)));
    }
    expect(wide).toBeGreaterThan(0);
    expect(wide).toBeLessThanOrEqual(LEFT.gun.spreadRad * Math.SQRT2 + 1e-6);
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
    // its push goes with the paint in it: a toy's hit makes someone stumble, not fly
    expect(sized.pushNs).toBeCloseTo(knockbackOf(pickadoll) * k ** 3, 10);
    expect(sized.pushNs).toBeLessThan(5);
  });

  it('leaves a weapon as it is at sizeK 1', () => {
    const same = sizedShot(pickadoll, 1);
    expect(same).toEqual({ shotM: pickadoll.shotM, splatM: pickadoll.splatM, pushNs: knockbackOf(pickadoll) });
  });
});
