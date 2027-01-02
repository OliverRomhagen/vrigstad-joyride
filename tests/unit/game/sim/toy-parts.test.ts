import { describe, expect, it } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import { HeliEvent, newHeli, RC_HELI, stepHeli } from '#game/sim/rc-heli';
import { RC_PLANE } from '#game/sim/rc-plane';
import {
  aimClimbMaxRad,
  buildToy,
  carSpecOf,
  ceilingM,
  climbMs,
  DEFAULT_BUILDS,
  type GunPart,
  heliSpecOf,
  hoverClimbMs,
  MIN_HOVER_CLIMB_MS,
  planeSpecOf,
  TOY_PARTS,
  type ToyBuild,
  ToyMotion,
  type ToyNumbers,
  type ToyPart,
  ToyPartKind,
  ToySlot,
  VARIANT_BUILDS,
} from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';

const numbersOf = (build: ToyBuild, parts?: readonly ToyPart[]): ToyNumbers => {
  const r = buildToy(build, parts);
  if (!r.numbers) throw new Error(r.refusal);
  return r.numbers;
};
// the catalogue with one more part, for builds it has no part for
const withPart = (part: ToyPart) => [...TOY_PARTS, part];
const PLANE = DEFAULT_BUILDS.RC_PLANE,
  // the plane as it was before its guns: the trainer and its propeller
  AIRFRAME: ToyBuild = { [ToySlot.CHASSIS]: 'trainer', [ToySlot.MOTOR]: 'propeller' };
const GUN = TOY_PARTS.find(p => p.id === 'gegga-gun') as GunPart;
// flat ground at 0, no houses, no water
const field = { groundAt: () => 0, roofAbove: () => Number.NEGATIVE_INFINITY, inWater: () => false };

describe('toy parts: the default builds', () => {
  it('give the RC car the numbers it had before parts', () => {
    const car = numbersOf(DEFAULT_BUILDS.RC_CAR),
      spec = carSpecOf(specFor('rc'), car);
    expect(car.motion).toBe(ToyMotion.ROLLS);
    expect(spec.acc).toBeCloseTo(specFor('rc').acc, 10);
    expect(spec.max).toBeCloseTo(specFor('rc').max, 10);
    expect(spec.handling).toBe(specFor('rc').handling); // the chassis's handling stays its own
  });

  it('give the RC plane, without its guns, the numbers it had before parts', () => {
    const plane = numbersOf(AIRFRAME),
      spec = planeSpecOf(plane);
    expect(plane.motion).toBe(ToyMotion.FLIES);
    expect(spec.THRUST_MS2).toBeCloseTo(RC_PLANE.THRUST_MS2, 10);
    expect(spec.DRAG_PER_M).toBeCloseTo(RC_PLANE.DRAG_PER_M, 10);
    expect(spec.STALL_MS).toBeCloseTo(RC_PLANE.STALL_MS, 10);
    expect(spec.BANK_MAX_RAD).toBe(RC_PLANE.BANK_MAX_RAD); // handling is the trainer's
  });

  it('let the mouse aim the plane without guns up to half a radian', () => {
    expect(aimClimbMaxRad(planeSpecOf(numbersOf(AIRFRAME)))).toBeCloseTo(0.5, 2);
  });

  it('arm the plane with a pair of gegga guns, which cost it climb and lift its stall, and the car with none', () => {
    const plane = numbersOf(PLANE),
      spec = planeSpecOf(plane);
    expect(plane.guns.map(g => g.slot)).toEqual([ToySlot.LEFT_MOUNT, ToySlot.RIGHT_MOUNT]);
    expect(plane.massKg).toBeCloseTo(1.12, 10);
    expect(spec.THRUST_MS2).toBeCloseTo(6.25, 2);
    expect(spec.STALL_MS).toBeCloseTo(7.41, 2);
    // the steepest climb the mouse aims: about a quarter less than without them, and still a climb
    expect(aimClimbMaxRad(spec)).toBeCloseTo(0.38, 2);
    expect(numbersOf(DEFAULT_BUILDS.RC_CAR).guns).toEqual([]);
  });

  it('give the RC helicopter the numbers RC_HELI has', () => {
    const heli = numbersOf(DEFAULT_BUILDS.RC_HELI),
      spec = heliSpecOf(heli);
    expect(heli.motion).toBe(ToyMotion.HOVERS);
    expect(spec.THRUST_MS2).toBeCloseTo(RC_HELI.THRUST_MS2, 10);
    expect(spec.DRAG_PER_M).toBeCloseTo(RC_HELI.DRAG_PER_M, 10);
    expect(spec.TILT_MAX_RAD).toBe(RC_HELI.TILT_MAX_RAD); // handling is the toy's
  });

  it('put the rotor only on a chassis that hovers', () => {
    expect(buildToy({ ...AIRFRAME, [ToySlot.MOTOR]: 'rotor' }).refusal).toBe('wrong-slot');
    expect(buildToy({ ...DEFAULT_BUILDS.RC_CAR, [ToySlot.MOTOR]: 'rotor' }).refusal).toBe('wrong-slot');
    expect(buildToy({ ...DEFAULT_BUILDS.RC_HELI, [ToySlot.MOTOR]: 'can-motor' }).refusal).toBeNull();
  });

  it('give each build only the numbers for how it moves', () => {
    expect(() => carSpecOf(specFor('rc'), numbersOf(DEFAULT_BUILDS.RC_HELI))).toThrow();
    expect(() => planeSpecOf(numbersOf(DEFAULT_BUILDS.RC_HELI))).toThrow();
    expect(() => heliSpecOf(numbersOf(PLANE))).toThrow();
  });
});

describe('toy parts: the gegga gun', () => {
  it('weighs and drags a little, and fires small gegga quickly', () => {
    expect(GUN.kind).toBe(ToyPartKind.GUN);
    expect(GUN.massKg).toBe(0.06);
    expect(GUN.dragKgPerM).toBe(0.0015);
    expect(1 / GUN.coolS).toBeCloseTo(6.67, 2); // a second, each gun of a pair
    expect(GUN.speedMs).toBe(45);
    expect(GUN.spreadRad).toBe(0.012);
    expect(GUN.sizeK).toBe(0.45);
  });

  it('goes on either mount, and only on a mount the chassis has', () => {
    const one: ToyPart = {
      ...(TOY_PARTS.find(p => p.id === 'trainer') as ToyPart),
      id: 'one-gun',
      mounts: 1,
    } as ToyPart;
    expect(buildToy({ ...AIRFRAME, [ToySlot.LEFT_MOUNT]: 'gegga-gun' }).refusal).toBeNull();
    expect(buildToy({ ...AIRFRAME, [ToySlot.RIGHT_MOUNT]: 'gegga-gun' }).refusal).toBeNull();
    expect(buildToy({ ...AIRFRAME, [ToySlot.MOTOR]: 'gegga-gun' }).refusal).toBe('wrong-slot');
    expect(buildToy({ ...DEFAULT_BUILDS.RC_CAR, [ToySlot.LEFT_MOUNT]: 'gegga-gun' }).refusal).toBe('no-mount');
    const parts = withPart(one);
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'one-gun' }, parts).refusal).toBe('no-mount');
    expect(
      buildToy({ ...AIRFRAME, [ToySlot.CHASSIS]: 'one-gun', [ToySlot.LEFT_MOUNT]: 'gegga-gun' }, parts).refusal,
    ).toBeNull();
  });
});

describe('toy parts: the guns’ ammo', () => {
  it('loads gegga unless the build names another, and does 0.022 of wear a hit', () => {
    expect(numbersOf(PLANE).ammo).toBe(AmmoId.GEGGA);
    expect(numbersOf({ ...PLANE, ammo: AmmoId.PANG }).ammo).toBe(AmmoId.PANG);
    expect(numbersOf({ ...PLANE, ammo: AmmoId.DANS }).ammo).toBe(AmmoId.DANS);
    expect(GUN.damage).toBe(0.022);
  });

  it('refuses an ammo the guns don’t fire, or one there is none of', () => {
    expect(buildToy({ ...PLANE, ammo: AmmoId.FOTANGLAR }).refusal).toBe('wrong-ammo');
    expect(buildToy({ ...PLANE, ammo: 'laser' as AmmoId }).refusal).toBe('wrong-ammo');
    expect(buildToy({ ...AIRFRAME, ammo: 'laser' as AmmoId }).refusal).toBe('wrong-ammo');
  });
});

describe('toy parts: what a part changes', () => {
  const BIG_MOTOR: ToyPart = {
    id: 'big-motor',
    kind: ToyPartKind.MOTOR,
    name: 'Big motor',
    massKg: 0.25,
    dragKgPerM: 0.004,
    thrustN: 24,
  };
  const HEAVY_TRAINER: ToyPart = {
    id: 'heavy-trainer',
    kind: ToyPartKind.CHASSIS,
    name: 'Heavy trainer',
    motion: ToyMotion.FLIES,
    massKg: 1.05, // 0.2 kg more than the trainer, as a pair of guns will be
    dragKgPerM: 0.022,
    pylons: 0,
    wingM2: 0.25,
    mounts: 2,
  };

  it('fits a motor to any chassis, and a stronger one speeds both toys up sooner', () => {
    const parts = withPart(BIG_MOTOR),
      car = carSpecOf(specFor('rc'), numbersOf({ ...DEFAULT_BUILDS.RC_CAR, [ToySlot.MOTOR]: 'big-motor' }, parts)),
      plane = planeSpecOf(numbersOf({ ...PLANE, [ToySlot.MOTOR]: 'big-motor' }, parts));
    expect(car.acc).toBeGreaterThan(specFor('rc').acc);
    expect(plane.THRUST_MS2).toBeGreaterThan(RC_PLANE.THRUST_MS2);
    expect(numbersOf({ ...DEFAULT_BUILDS.RC_CAR, [ToySlot.MOTOR]: 'propeller' }).motion).toBe(ToyMotion.ROLLS);
  });

  it('makes a heavier plane slower to speed up, quicker to stall and less steep under the mouse', () => {
    const heavy = planeSpecOf(numbersOf({ ...PLANE, [ToySlot.CHASSIS]: 'heavy-trainer' }, withPart(HEAVY_TRAINER)));
    expect(heavy.THRUST_MS2).toBeLessThan(RC_PLANE.THRUST_MS2);
    expect(heavy.STALL_MS).toBeGreaterThan(RC_PLANE.STALL_MS);
    expect(aimClimbMaxRad(heavy)).toBeLessThan(0.45);
  });
});

describe('toy parts: a heavier helicopter', () => {
  it('climbs slower on the same rotor', () => {
    const heliChassis = TOY_PARTS.find(p => p.id === 'heli') as ToyPart,
      parts = withPart({ ...heliChassis, id: 'heavy-heli', massKg: 0.5 }), // 0.2 kg more, as two more pods and a pair of guns would be
      heavy = heliSpecOf(numbersOf({ ...DEFAULT_BUILDS.RC_HELI, [ToySlot.CHASSIS]: 'heavy-heli' }, parts)),
      climbAfter = (spec: typeof RC_HELI) => {
        const c = newHeli(0, 0, 0, 0);
        for (let t = 0; t < 2; t += 1 / 60)
          expect(stepHeli(c, { lift: 1, forward: 0, side: 0, yaw: 0 }, field, 1 / 60, spec)).not.toBe(
            HeliEvent.CRASHED,
          );
        return c.y;
      };
    expect(heavy.THRUST_MS2).toBeLessThan(RC_HELI.THRUST_MS2);
    expect(climbAfter(heavy)).toBeGreaterThan(0.5); // it still lifts off
    expect(climbAfter(heavy)).toBeLessThan(climbAfter(RC_HELI) - 2);
  });
});

describe('toy parts: the missile pods', () => {
  it('hang on the helicopter’s pylons, a straight pod and a homing one, and on nothing without pylons', () => {
    const heli = numbersOf(DEFAULT_BUILDS.RC_HELI);
    expect(heli.launchers.map(l => [l.slot, !!l.launcher.homing])).toEqual([
      [ToySlot.LEFT_PYLON, false],
      [ToySlot.RIGHT_PYLON, true],
    ]);
    expect(buildToy({ ...PLANE, [ToySlot.LEFT_PYLON]: 'rocket-pod' }).refusal).toBe('no-pylon');
    expect(buildToy({ ...DEFAULT_BUILDS.RC_HELI, [ToySlot.LEFT_PYLON]: 'gegga-gun' }).refusal).toBe('wrong-slot');
    expect(buildToy({ ...DEFAULT_BUILDS.RC_HELI, [ToySlot.LEFT_MOUNT]: 'rocket-pod' }).refusal).toBe('wrong-slot');
  });

  it('cost the helicopter a little climb, as the guns do', () => {
    expect(hoverClimbMs(numbersOf(DEFAULT_BUILDS.RC_HELI))).toBeGreaterThan(3.5);
    expect(hoverClimbMs(numbersOf(VARIANT_BUILDS.BARE_HELI.build))).toBeGreaterThan(
      hoverClimbMs(numbersOf(DEFAULT_BUILDS.RC_HELI)) + 3,
    );
  });
});

describe('toy parts: builds that are refused', () => {
  it('names the problem: an unknown part, a part in the wrong slot, a missing chassis or motor', () => {
    expect(buildToy({ ...PLANE, [ToySlot.MOTOR]: 'jet' }).refusal).toBe('unknown-part');
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'propeller' }).refusal).toBe('wrong-slot');
    expect(buildToy({ ...PLANE, [ToySlot.LEFT_MOUNT]: 'propeller' }).refusal).toBe('wrong-slot');
    expect(buildToy({ [ToySlot.MOTOR]: 'propeller' }).refusal).toBe('no-chassis');
    expect(buildToy({ [ToySlot.CHASSIS]: 'trainer' }).refusal).toBe('no-motor');
  });

  it('refuses a plane too heavy for its motor, and one with too much drag to glide', () => {
    const lead: ToyPart = { ...(TOY_PARTS.find(p => p.id === 'trainer') as ToyPart), id: 'lead', massKg: 2.5 },
      brick: ToyPart = { ...(TOY_PARTS.find(p => p.id === 'trainer') as ToyPart), id: 'brick', dragKgPerM: 0.05 };
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'lead' }, withPart(lead)).refusal).toBe('too-heavy');
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'brick' }, withPart(brick)).refusal).toBe('no-glide');
  });

  it('refuses a flying chassis with no wings or a wing too small for a throw, and parts with no pull or no drag', () => {
    const trainer = TOY_PARTS.find(p => p.id === 'trainer') as ToyPart,
      motor = TOY_PARTS.find(p => p.id === 'can-motor') as ToyPart,
      parts = [
        ...TOY_PARTS,
        { ...trainer, id: 'wingless', wingM2: 0 },
        { ...trainer, id: 'stubby', wingM2: 0.1, dragKgPerM: 0.008 },
        { ...motor, id: 'dead-motor', thrustN: 0 },
        { ...trainer, id: 'slick', dragKgPerM: 0, motion: ToyMotion.ROLLS },
      ] as ToyPart[];
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'wingless' }, parts).refusal).toBe('no-wings');
    expect(buildToy({ ...PLANE, [ToySlot.CHASSIS]: 'stubby' }, parts).refusal).toBe('too-heavy');
    expect(buildToy({ ...PLANE, [ToySlot.MOTOR]: 'dead-motor' }, parts).refusal).toBe('no-pull');
    expect(buildToy({ [ToySlot.CHASSIS]: 'slick', [ToySlot.MOTOR]: 'can-motor' }, parts).refusal).toBe('unphysical');
  });

  it('refuses a helicopter its rotor barely lifts: one that climbs slower than MIN_HOVER_CLIMB_MS', () => {
    const heliChassis = TOY_PARTS.find(p => p.id === 'heli') as ToyPart,
      parts = [
        ...TOY_PARTS,
        { ...heliChassis, id: 'lead-heli', massKg: 0.58 }, // 0.9 kg on 12 N: thrust 1.36 × its weight, climbing 1.4 m/s
        { ...heliChassis, id: 'stout-heli', massKg: 0.54 }, // 0.86 kg: 1.42 × its weight, climbing 1.7 m/s
      ] as ToyPart[],
      heli = (chassis: string) => ({ ...DEFAULT_BUILDS.RC_HELI, [ToySlot.CHASSIS]: chassis });
    expect(buildToy(heli('lead-heli'), parts).refusal).toBe('too-heavy');
    expect(buildToy(heli('stout-heli'), parts).refusal).toBeNull();
    expect(hoverClimbMs(numbersOf(heli('stout-heli'), parts))).toBeGreaterThanOrEqual(MIN_HOVER_CLIMB_MS);
  });

  it('works out the climb a hovering build holds at full collective, as it flies', () => {
    const numbers = numbersOf(DEFAULT_BUILDS.RC_HELI),
      c = newHeli(0, 0, 0, 0);
    for (let t = 0; t < 3; t += 1 / 60)
      stepHeli(c, { lift: 1, forward: 0, side: 0, yaw: 0 }, field, 1 / 60, { ...heliSpecOf(numbers), CEILING_M: 1e6 });
    expect(c.vy).toBeCloseTo(hoverClimbMs(numbers), 1); // the ceiling out of the way, which fades the climb
  });

  it('refuses none of the parts the toys stand as', () => {
    for (const build of Object.values(DEFAULT_BUILDS)) expect(buildToy(build).refusal).toBeNull();
  });
});

describe('toy parts: the ready-made builds', () => {
  const car = (b: ToyBuild) => carSpecOf(specFor('rc'), numbersOf(b)),
    plane = (b: ToyBuild) => planeSpecOf(numbersOf(b));

  it('all build, none refused', () => {
    for (const { build } of Object.values(VARIANT_BUILDS)) expect(buildToy(build).refusal).toBeNull();
  });

  it('pulls the fan buggy along slower than the can motor, and to a lower top speed', () => {
    const fan = car(VARIANT_BUILDS.FAN_BUGGY.build),
      stock = car(DEFAULT_BUILDS.RC_CAR);
    expect(fan.acc).toBeLessThan(stock.acc);
    expect(fan.max).toBeLessThan(stock.max);
  });

  it('climbs faster on the racing propeller, guns and all', () => {
    expect(climbMs(plane(VARIANT_BUILDS.RACER.build))).toBeGreaterThan(climbMs(plane(PLANE)));
    expect(numbersOf(VARIANT_BUILDS.RACER.build).guns.map(g => g.gun.id)).toEqual(['gegga-gun', 'gegga-gun']);
  });

  it('flies the unarmed trainer as the plane flew before its guns, and none other is armed but the racer', () => {
    const unarmed = numbersOf(VARIANT_BUILDS.UNARMED.build);
    expect(VARIANT_BUILDS.UNARMED.build).toEqual(AIRFRAME);
    expect(unarmed.guns).toEqual([]);
    expect(aimClimbMaxRad(planeSpecOf(unarmed))).toBeCloseTo(0.5, 2);
    expect(numbersOf(VARIANT_BUILDS.GLIDER.build).guns).toEqual([]);
  });

  it('stalls slower on the glider, and still glides with the motor off', () => {
    const glider = plane(VARIANT_BUILDS.GLIDER.build);
    expect(glider.STALL_MS).toBeLessThan(plane(PLANE).STALL_MS);
    expect(numbersOf(VARIANT_BUILDS.GLIDER.build).motion).toBe(ToyMotion.FLIES);
  });
});

describe('toy parts: how high a build climbs', () => {
  const ceil = (b: ToyBuild) => ceilingM(buildToy(b).numbers!);

  it("keeps the standard plane's and helicopter's ceilings, and none for the car", () => {
    expect(ceil(DEFAULT_BUILDS.RC_PLANE)).toBeCloseTo(RC_PLANE.CEILING_M);
    expect(ceil(DEFAULT_BUILDS.RC_HELI)).toBeCloseTo(RC_HELI.CEILING_M);
    expect(ceil(DEFAULT_BUILDS.RC_CAR)).toBe(0);
  });

  it('lets the light, big-winged glider climb highest, and a lighter helicopter higher', () => {
    expect(ceil(VARIANT_BUILDS.GLIDER.build)).toBeGreaterThan(ceil(VARIANT_BUILDS.RACER.build));
    expect(ceil(VARIANT_BUILDS.GLIDER.build)).toBeGreaterThan(RC_PLANE.CEILING_M * 1.5);
    expect(ceil(VARIANT_BUILDS.BARE_HELI.build)).toBeGreaterThan(RC_HELI.CEILING_M);
  });

  it('puts the ceiling on the flight models, where the motor runs out of pull', () => {
    const glider = buildToy(VARIANT_BUILDS.GLIDER.build).numbers!;
    expect(planeSpecOf(glider).CEILING_M).toBe(ceilingM(glider));
    const bare = buildToy(VARIANT_BUILDS.BARE_HELI.build).numbers!;
    expect(heliSpecOf(bare).CEILING_M).toBe(ceilingM(bare));
  });
});
