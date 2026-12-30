import { describe, expect, it } from 'vitest';
import { type Car, NO_FLAT, WHEEL } from '#game/cars';
import { CUSTOM_PAINT_KR, DECAL_KR, fmtKr, RESPRAY_KR, SPECIAL_PAINT_KR, TYRE_KR, UPGRADE_KR } from '#game/economy';
import type { MenuItem } from '#game/pets';
import { CIVILIAN_CAR_TYPES, VEHICLES } from '#game/render/vehicle-registry';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { partsFor, shelfFor } from '#game/sim/car-parts';
import { takesPaint, WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { NEON_IDS } from '#game/sim/parts/neon';
import { RIM_FINISHES } from '#game/sim/parts/rims';
import type { Rideable } from '#game/sim/riding';
import { Keeper } from '#game/sim/riding';
import { noMods } from '#game/sim/upgrades';
import { specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import {
  carsForSale,
  LIFT_JOBS,
  type LiftOffer,
  OWNER_LINES,
  paintName,
  paintsByName,
  Skroten,
  type SkrotenDeps,
} from '#game/skroten';
import { OWNER_UV, type YardCar, yardHeading, yardToWorld } from '#game/skroten-yard';
import { newGameState } from '#game/state';

const LIFT = { x: 50, z: 0 };

// You drive `car` onto Skroten's ring with `stars`; `open` holds the last menu, `choose` picks from it.
function skroten(o: { car?: Partial<Car>; model?: string; stars?: number; kr?: number; isOpen?: boolean } = {}) {
  const calls: string[] = [];
  let open: {
    kind: string;
    title: string;
    items: MenuItem[];
    pick: (k: string) => void;
    stay?: (() => boolean) | null;
  } | null = null;
  const car = {
    type: 'volvo',
    T: specFor('volvo'),
    color: specFor('volvo').cols[0]!,
    mods: noMods(),
    decal: null,
    parts: {},
    dmg: 0,
    flat: NO_FLAT,
    x: 0,
    z: 0,
    v: 0,
    ...o.car,
  } as Car;
  const game = { ...newGameState(), inCar: true, pcar: car as Car | null, ride: car as Rideable | null },
    wallet = { kr: o.kr ?? 0 };
  let onRing = true;
  const g: SkrotenDeps = {
    game,
    player: { x: 0, z: 0 },
    owner: yardToWorld(OWNER_UV.u, OWNER_UV.v), // Plåt-Pelle at his post
    stars: o.stars ?? 0,
    isOpen: o.isOpen ?? true,
    openMenu: (kind, title, items, pick, stay) => {
      open = { kind, title, items, pick, stay };
    },
    toast: m => void calls.push('toast ' + m),
    atSkroten: () => onRing,
    liftAt: LIFT,
    modelId: () => o.model,
    carName: () => 'Volvo 240',
    openGarage: c => void calls.push('garage ' + c.type),
    wallet,
    sellCar: c => {
      calls.push('sold ' + c.type);
      game.inCar = false;
      game.ride = null;
      game.pcar = null;
    },
  };
  return {
    s: new Skroten(g),
    g,
    calls,
    game,
    wallet,
    menu: () => open,
    choose: (k: string) => open!.pick(k),
    leaveRing: () => {
      onRing = false;
    },
    driveOntoLift: () => {
      onRing = false;
      car.x = LIFT.x + 1;
      car.z = LIFT.z;
    },
  };
}

describe('Skroten', () => {
  it('offers a price for the car by its model and damage, and pays it when you sell', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50 } });
    t.s.open();
    expect(t.menu()!.title).toBe('Plåt-Pelle: ”Den där? Ja ger dej 450 riksdaler för den.”');
    t.choose('sell');
    expect(t.wallet.kr).toBe(450);
    expect(t.calls[0]).toBe('sold volvo');
    expect(t.game.inCar).toBe(false);
  });

  it('offers a tyre less for a car with a flat', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50, flat: WHEEL.REAR_LEFT } });
    t.s.open();
    expect(t.menu()!.title).toContain(fmtKr(450 - TYRE_KR));
    t.choose('sell');
    expect(t.wallet.kr).toBe(450 - TYRE_KR);
  });

  it('keeps the car when you say no', () => {
    const t = skroten();
    t.s.open();
    t.choose('no');
    expect(t.wallet.kr).toBe(0);
    expect(t.game.inCar).toBe(true);
  });

  it('refuses with the police after you, and never buys a police car', () => {
    const chased = skroten({ stars: 1 });
    chased.s.open();
    expect(chased.menu()).toBeNull();
    expect(chased.calls[0]).toContain('Inte mä snuten i hälarna!');
    const polis = skroten({ car: { type: 'polis' } });
    polis.s.open();
    expect(polis.menu()).toBeNull();
    expect(polis.calls[0]).toContain('En polisbil?');
  });

  it('never buys the car the donut challenge lent you', () => {
    const loan = skroten({ car: { lent: true } });
    loan.s.open();
    expect(loan.menu()).toBeNull();
    expect(loan.calls[0]).toContain('raggarns');
  });

  it('makes the offer again at the sale: stars that came while the menu was open stop it', () => {
    const t = skroten();
    t.s.open();
    (t.g as { stars: number }).stars = 1;
    t.choose('sell');
    expect(t.wallet.kr).toBe(0);
    expect(t.game.inCar).toBe(true);
  });

  it('keeps the menu open only while that car stands on the ring', () => {
    const t = skroten();
    t.s.open();
    const stay = t.menu()!.stay!;
    expect(stay()).toBe(true);
    t.leaveRing();
    expect(stay()).toBe(false);
  });

  it('lets you talk to Plåt-Pelle on foot beside him, one line after the other', () => {
    const t = skroten(),
      at = yardToWorld(OWNER_UV.u, OWNER_UV.v);
    Object.assign(t.g.player, { x: at.x + 2.9, z: at.z });
    expect(t.s.nearOwner()).toBe(false); // still in the car
    t.game.inCar = false;
    t.game.ride = null;
    expect(t.s.nearOwner()).toBe(true);
    expect(t.s.nearOwner({ x: at.x + 4, z: at.z })).toBe(false); // a car nearer than him: E gets you in
    expect(t.s.nearOwner({ x: at.x + 7, z: at.z })).toBe(true);
    Object.assign(t.g.player, { x: at.x + 3.1 });
    expect(t.s.nearOwner()).toBe(false);
    Object.assign(t.g.player, { x: at.x + 2.9 });
    Object.assign(t.g, { owner: null }); // in his hut: nobody to talk to
    expect(t.s.nearOwner()).toBe(false);
    t.s.talk();
    t.s.talk();
    expect(t.calls).toEqual(['toast Plåt-Pelle: ' + OWNER_LINES[0], 'toast Plåt-Pelle: ' + OWNER_LINES[1]]);
  });

  it('has nothing but a warning for you with the police after you', () => {
    const t = skroten({ stars: 2 });
    t.s.talk();
    expect(t.calls[0]).toContain('Försvinn!');
  });

  it('makes no offer off the ring, and says why when it refuses', () => {
    const off = skroten();
    off.leaveRing();
    expect(off.s.open()).toBe(false);
    expect(off.s.buys()).toBe(false);
    expect(off.calls).toEqual([]);
    const chased = skroten({ stars: 1 });
    expect(chased.s.buys()).toBe(false);
    expect(chased.s.open()).toBe(false);
    expect(chased.calls[0]).toContain('Inte mä snuten');
    const ok = skroten();
    expect(ok.s.buys()).toBe(true);
    expect(ok.s.open()).toBe(true);
  });

  it('does not sell a car that has left the ring or is moving when you pick Sälj', () => {
    const gone = skroten();
    gone.s.open();
    gone.leaveRing();
    gone.choose('sell');
    expect(gone.wallet.kr).toBe(0);
    const moving = skroten({ car: { v: 10 } });
    moving.s.open();
    moving.choose('sell');
    expect(moving.wallet.kr).toBe(0);
    expect(moving.game.inCar).toBe(true);
  });
});

// On the lift, E opens the garage (garage.ts), which shows his offer and asks for each job: tested here through liftOffer and liftJob.
describe('Plåt-Pelle mends the car on the lift', () => {
  const fix = (t: ReturnType<typeof skroten>, kr: number) => t.s.liftJob(t.g.game.pcar!, { kind: LIFT_JOBS.FIX, kr });
  const offer = (t: ReturnType<typeof skroten>) => {
    const o = t.s.liftOffer(t.g.game.pcar!);
    if (typeof o === 'string') throw new Error(o);
    return o;
  };

  it('opens the garage on the lift', () => {
    const t = skroten({ car: { dmg: 50 } });
    t.driveOntoLift();
    expect(t.s.open()).toBe(true);
    expect(t.calls).toEqual(['garage volvo']);
    expect(t.menu()).toBeNull();
  });

  it('names his price for the damage, and mends the car once you pay', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50 }, kr: 500 });
    t.driveOntoLift();
    expect(t.s.liftRepairKr()).toBe(200);
    expect(offer(t).fixKr).toBe(200);
    expect(fix(t, 200)).toBe(true);
    expect(t.g.game.pcar!.dmg).toBe(0);
    expect(t.wallet.kr).toBe(300);
    expect(t.game.inCar).toBe(true);
    expect(offer(t).fixKr).toBe(0);
  });

  it('puts a new tyre on a flat, with or without damage, and the car drives straight again', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 0, flat: 1 }, kr: 500 });
    t.driveOntoLift();
    expect(t.s.liftRepairKr()).toBe(TYRE_KR);
    expect(fix(t, TYRE_KR)).toBe(true);
    expect(t.g.game.pcar!.flat).toBe(NO_FLAT);
    expect(t.wallet.kr).toBe(500 - TYRE_KR);
    const both = skroten({ model: 'volvo240', car: { dmg: 50, flat: 2 }, kr: 1000 });
    both.driveOntoLift();
    expect(both.s.liftRepairKr()).toBe(200 + TYRE_KR);
    expect(fix(both, 200 + TYRE_KR)).toBe(true);
    expect(both.g.game.pcar).toMatchObject({ dmg: 0, flat: NO_FLAT });
    expect(both.wallet.kr).toBe(1000 - 200 - TYRE_KR);
  });

  it('takes nothing when the car took more damage since the price was named', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50 }, kr: 1000 });
    t.driveOntoLift();
    t.g.game.pcar!.dmg = 80; // rammed while you read the bill
    expect(fix(t, 200)).toBe(false);
    expect(t.wallet.kr).toBe(1000);
    expect(t.g.game.pcar!.dmg).toBe(80);
    expect(offer(t).fixKr).toBe(320);
    expect(fix(t, 320)).toBe(true);
    expect(t.wallet.kr).toBe(1000 - 320);
  });

  it('mends nothing once the car rolls off faster than you can get out, or has left the lift', () => {
    const rolling = skroten({ car: { dmg: 50 }, kr: 1000 });
    rolling.driveOntoLift();
    const kr = rolling.s.liftRepairKr()!;
    rolling.g.game.pcar!.v = 5;
    expect(fix(rolling, kr)).toBe(false);
    expect(rolling.g.game.pcar!.dmg).toBe(50);
    const gone = skroten({ car: { dmg: 50 }, kr: 500 });
    gone.driveOntoLift();
    gone.g.game.pcar!.x = LIFT.x + 10;
    expect(gone.s.liftRepairKr()).toBeNull();
    expect(fix(gone, kr)).toBe(false);
    expect(gone.wallet.kr).toBe(500);
  });

  it('keeps the damage and your money when you cannot pay', () => {
    const broke = skroten({ car: { dmg: 50 }, kr: 10 });
    broke.driveOntoLift();
    expect(fix(broke, broke.s.liftRepairKr()!)).toBe(false);
    expect(broke.g.game.pcar!.dmg).toBe(50);
    expect(broke.wallet.kr).toBe(10);
    expect(broke.calls.at(-1)).toContain('Kom tebaks när du har pengarna');
  });

  it('works on nothing for the police or with them after you, and says why for a damaged car', () => {
    for (const [o, says] of [
      [{ car: { dmg: 50, type: 'polis' } }, 'En polisbil?'],
      [{ car: { dmg: 50 }, stars: 1 }, 'Inte mä snuten i hälarna!'],
    ] as const) {
      const t = skroten({ ...o, kr: 1000 } as Parameters<typeof skroten>[0]);
      t.driveOntoLift();
      expect(t.s.liftRepairKr()).toBeNull();
      expect(t.s.liftOffer(t.g.game.pcar!)).toContain(says);
      expect(t.s.open()).toBe(false);
      expect(t.calls).toHaveLength(1);
      expect(t.calls[0]).toContain(says);
    }
  });

  it('opens nothing and says nothing for a whole police car or with the police after you, so E gets you out', () => {
    for (const o of [{ car: { type: 'polis' } }, { stars: 1 }] as const) {
      const t = skroten({ ...o, car: { dmg: 0, ...('car' in o ? o.car : {}) }, kr: 1000 });
      t.driveOntoLift();
      expect(t.s.open()).toBe(false);
      expect(t.calls).toEqual([]);
    }
  });

  it('offers nothing off the lift', () => {
    const t = skroten({ car: { dmg: 50 }, kr: 500 });
    t.leaveRing();
    expect(t.s.liftRepairKr()).toBeNull();
    expect(t.s.open()).toBe(false);
    expect(t.calls).toEqual([]);
  });
});

describe('Plåt-Pelle upgrades and paints the car on the lift', () => {
  const onLift = (o: Parameters<typeof skroten>[0]) => {
    const t = skroten(o);
    t.driveOntoLift();
    return { ...t, car: t.g.game.pcar! };
  };

  it('offers every upgrade, his paints and decals, and nothing to mend on a whole car', () => {
    const t = onLift({}),
      o = t.s.liftOffer(t.car);
    if (typeof o === 'string') throw new Error(o);
    expect(o.fixKr).toBe(0);
    expect(o.upgrades.map(u => [u.upgrade, u.kr, u.fitted])).toEqual([
      ['engine', UPGRADE_KR.engine, false],
      ['springs', UPGRADE_KR.springs, false],
      ['body', UPGRADE_KR.body, false],
    ]);
    expect(o.paints.filter(p => !p.special).map(p => p.paint)).toEqual(specFor('volvo').cols);
    expect(o.paints.filter(p => p.special).map(p => p.name)).toEqual(WORKSHOP_PAINTS.map(p => p.name));
    expect(o.decals.map(d => d.decal)).toEqual(['flames', 'stripes', 'rally-number']);
  });

  it('offers the motocross none of the cars upgrades, and refuses one asked for', () => {
    const t = onLift({ car: { type: 'crosser' }, kr: 5000 }),
      o = t.s.liftOffer(t.car);
    if (typeof o === 'string') throw new Error(o);
    expect(o.upgrades).toEqual([]);
    expect(o.parts.map(p => p.slot)).toEqual([
      'brakes',
      'bike-suspension',
      'sprocket',
      'bike-tyres',
      'pipe',
      'neon',
      'plastics',
      'graphics',
      'number',
      'bike-rims',
    ]); // neon fits the bike too
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(t.wallet.kr).toBe(5000);
  });

  it('fits an upgrade once you pay, once', () => {
    const t = onLift({ kr: 2000 });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(true);
    expect(t.car.mods).toEqual({ engine: true, springs: false, body: false });
    expect(t.wallet.kr).toBe(2000 - UPGRADE_KR.engine);
    expect(t.calls.at(-1)).toContain('Nu går ho!');
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(t.wallet.kr).toBe(2000 - UPGRADE_KR.engine);
  });

  it('fits nothing once the police are after you', () => {
    const t = onLift({ kr: 2000 });
    (t.g as { stars: number }).stars = 1; // they come while the garage is open
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(t.car.mods.engine).toBe(false);
    expect(t.wallet.kr).toBe(2000);
    expect(t.calls.at(-1)).toContain('Inte mä snuten i hälarna!');
  });

  it('has a word for tuning an EPA-traktor', () => {
    const t = onLift({ car: { type: 'epa', T: specFor('epa'), color: specFor('epa').cols[0]! }, kr: 2000 });
    t.s.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' });
    expect(t.calls.at(-1)).toContain('En trimmad EPA?');
  });

  it('fits nothing you cannot pay for, nor on a car that left the lift', () => {
    const broke = onLift({ kr: 100 });
    expect(broke.s.liftJob(broke.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(broke.car.mods.engine).toBe(false);
    expect(broke.wallet.kr).toBe(100);
    const gone = onLift({ kr: 2000 });
    gone.car.x = LIFT.x + 10; // drove off with the garage's bill still up
    expect(gone.s.liftJob(gone.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(gone.car.mods.engine).toBe(false);
    expect(gone.wallet.kr).toBe(2000);
  });

  it("resprays the car in one of its type's other colours", () => {
    const t = onLift({ kr: 500 }),
      cols = specFor('volvo').cols;
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: cols[1]! })).toBe(true);
    expect(t.car.color).toBe(cols[1]);
    expect(t.wallet.kr).toBe(500 - RESPRAY_KR);
  });

  it('mixes any colour to order for its own price, and refuses what is not a colour or is short', () => {
    const t = onLift({ kr: 1000 });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.CUSTOM_PAINT, paint: 'red' })).toBe(false);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.CUSTOM_PAINT, paint: t.car.color })).toBe(false);
    expect(t.wallet.kr).toBe(1000);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.CUSTOM_PAINT, paint: '#3a7f9c' })).toBe(true);
    expect(t.car.color).toBe('#3a7f9c');
    expect(t.wallet.kr).toBe(1000 - CUSTOM_PAINT_KR);
    const broke = onLift({ kr: CUSTOM_PAINT_KR - 1 }),
      own = broke.car.color;
    expect(broke.s.liftJob(broke.car, { kind: LIFT_JOBS.CUSTOM_PAINT, paint: '#3a7f9c' })).toBe(false);
    expect(broke.car.color).toBe(own);
  });

  it('sprays one of his special paints, and resprays a specially painted car in a stock colour', () => {
    const t = onLift({ kr: 1000 }),
      special = WORKSHOP_PAINTS[0]!;
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: special.paint })).toBe(true);
    expect(t.car.color).toBe(special.paint);
    expect(t.wallet.kr).toBe(1000 - SPECIAL_PAINT_KR);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: specFor('volvo').cols[0]! })).toBe(true);
    expect(t.car.color).toBe(specFor('volvo').cols[0]);
    expect(t.wallet.kr).toBe(1000 - SPECIAL_PAINT_KR - RESPRAY_KR);
  });

  it('paints a decal on, swaps it for another, and takes it off for free', () => {
    const t = onLift({ kr: 2000 });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'flames' })).toBe(true);
    expect(t.car.decal).toBe('flames');
    expect(t.wallet.kr).toBe(2000 - DECAL_KR);
    expect(t.calls.at(-1)).toContain('Flammor!');
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'flames' })).toBe(false); // it has them
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'stripes' })).toBe(true);
    expect(t.car.decal).toBe('stripes');
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: null })).toBe(true);
    expect(t.car.decal).toBeNull();
    expect(t.calls.at(-1)).not.toContain('riksdaler'); // free: no −0 riksdaler
    expect(t.wallet.kr).toBe(2000 - 2 * DECAL_KR);
  });

  it('paints a tractor and gives it a special paint, but no decal: it has no panels for one (#1065)', () => {
    const t = onLift({ car: { type: 'traktor', T: specFor('traktor'), color: specFor('traktor').cols[0]! }, kr: 2000 }),
      o = t.s.liftOffer(t.car);
    if (typeof o === 'string') throw new Error(o);
    expect(o.decals).toEqual([]);
    expect(o.paints.some(p => p.special)).toBe(true);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'flames' })).toBe(false);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: specFor('traktor').cols[1]! })).toBe(true);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: WORKSHOP_PAINTS[0]!.paint })).toBe(true);
    expect(t.car.color).toBe(WORKSHOP_PAINTS[0]!.paint);
  });

  it('offers the crosser its own parts, and no car decal or respray (#1784, #1814)', () => {
    const t = onLift({ car: { type: 'crosser', T: specFor('crosser'), color: specFor('crosser').cols[0]! }, kr: 2000 }),
      o = t.s.liftOffer(t.car);
    if (typeof o === 'string') throw new Error(o);
    expect(o.decals).toEqual([]);
    expect(o.paints).toEqual([]);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'flames' })).toBe(false);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: WORKSHOP_PAINTS[0]!.paint })).toBe(false);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.CUSTOM_PAINT, paint: '#123456' })).toBe(false);
    expect(t.wallet.kr).toBe(2000);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.BIKE_PLASTICS, id: 'orange' })).toBe(true);
    expect(t.car.parts[PART_SLOTS.BIKE_PLASTICS]).toBe('orange');
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: 'gold' })).toBe(false); // the cars' rims
  });

  it('resprays every kind of vehicle but those with the paint baked into the model', () => {
    for (const v of VEHICLES) expect(takesPaint(v.archetype), v.id).toBe(!('bakedPaint' in v));
  });

  it('paints nothing you cannot pay for', () => {
    const t = onLift({ kr: 100 });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.DECAL, decal: 'flames' })).toBe(false);
    expect(t.car.decal).toBeNull();
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: WORKSHOP_PAINTS[0]!.paint })).toBe(false);
    expect(t.wallet.kr).toBe(100);
  });
});

describe('paintName', () => {
  it('names the paints as Plåt-Pelle would', () => {
    expect(['#27406b', '#7a2530', '#c9bd9c', '#e6e4dc', '#2f5a41', '#8a8f93'].map(paintName)).toEqual([
      'Mörkblå',
      'Vinröd',
      'Beige',
      'Vit',
      'Mörkgrön',
      'Grå',
    ]);
    expect(['#1d1d1f', '#e8a020', '#c8372d', '#2a5fa0'].map(paintName)).toEqual(['Svart', 'Orange', 'Röd', 'Blå']);
  });
});

describe('Skroten sells the cars on its lot', () => {
  // you stand on foot `away` m from a Volvo on the lot that costs 2 000, with `kr` in your pocket
  function lot(o: { kr?: number; stars?: number; away?: number } = {}) {
    const t = skroten({ kr: o.kr ?? 5000, stars: o.stars }),
      car = {
        type: 'volvo',
        x: 0,
        z: 0,
        saleKr: 2000,
        keeper: Keeper.VILLAGE,
        bought: false,
        dmg: 0,
        flat: NO_FLAT,
      } as Car;
    t.game.inCar = false;
    t.game.ride = null;
    t.game.pcar = null;
    Object.assign(t.g.player, { x: o.away ?? 2, z: 0 });
    return { ...t, car };
  }

  it('sells nothing to someone who walked off, and closes the menu once the police are after you', () => {
    const away = lot();
    away.s.offerCar(away.car);
    Object.assign(away.g.player, { x: 50 }); // walked off before choosing
    away.choose('buy');
    expect(away.wallet.kr).toBe(5000);
    expect(away.car.keeper).toBe('village');
    const chased = lot();
    chased.s.offerCar(chased.car);
    expect(chased.menu()!.stay!()).toBe(true);
    (chased.g as { stars: number }).stars = 1;
    expect(chased.menu()!.stay!()).toBe(false);
  });

  it('names its price, and the car is yours once you pay it', () => {
    const t = lot();
    t.s.offerCar(t.car);
    expect(t.menu()!.title).toBe('Plåt-Pelle: ”Den där Volvo 240? ' + fmtKr(2000) + ', å den ä din.”');
    t.choose('buy');
    expect(t.wallet.kr).toBe(3000);
    expect(t.car.keeper).toBe('player');
    expect(t.car.bought).toBe(true); // pruneAbandoned keeps it
    expect(t.car.saleKr).toBe(0);
    expect(t.calls[0]).toContain('Den ä din nu');
  });

  it('keeps the car and your money when you say no, or cannot pay', () => {
    const no = lot();
    no.s.offerCar(no.car);
    no.choose('no');
    expect(no.wallet.kr).toBe(5000);
    expect(no.car.keeper).toBe('village');
    expect(no.car.bought).toBe(false);
    const broke = lot({ kr: 1999 });
    broke.s.offerCar(broke.car);
    broke.choose('buy');
    expect(broke.wallet.kr).toBe(1999);
    expect(broke.car.keeper).toBe('village');
    expect(broke.car.bought).toBe(false);
    expect(broke.calls[0]).toContain('Kom tebaks när du har pengarna');
  });

  it('sells nothing with the police after you, even when they come while the menu is open', () => {
    const chased = lot({ stars: 1 });
    chased.s.offerCar(chased.car);
    expect(chased.menu()).toBeNull();
    expect(chased.calls[0]).toContain('Inte mä snuten');
    const late = lot();
    late.s.offerCar(late.car);
    (late.g as { stars: number }).stars = 1;
    late.choose('buy');
    expect(late.wallet.kr).toBe(5000);
    expect(late.car.keeper).toBe('village');
    expect(late.car.bought).toBe(false);
  });

  it('keeps his price on the plate only while you stand by the car on foot', () => {
    const t = lot();
    t.s.offerCar(t.car);
    const stay = t.menu()!.stay!;
    expect(stay()).toBe(true);
    Object.assign(t.g.player, { x: 6 });
    expect(stay()).toBe(false);
  });

  it("turns the yard's cars for sale into cars in the world, priced by model, leaving out models with no type", () => {
    const spot = (model: YardCar['model'], u: number): YardCar => ({
      u,
      v: 30,
      turn: Math.PI,
      tilt: 0,
      pitch: 0,
      model,
      colour: '#1f3b6a',
      stack: 0,
    });
    const types: Record<string, 'volvo' | 'saab'> = { volvo240: 'volvo', saab900: 'saab', impala1970: 'volvo' },
      cars = carsForSale(
        [spot('volvo240', 16), spot('saab900', 19), spot('impala1970', 21), spot('micra-k11', 24)],
        id => types[id],
      );
    expect(cars.map(c => [c.model, c.type, c.kr])).toEqual([
      ['volvo240', 'volvo', 2000],
      ['saab900', 'saab', 2500],
      ['impala1970', 'volvo', 4000],
    ]);
    const at = yardToWorld(16, 30);
    expect(cars[0]).toMatchObject({ x: at.x, z: at.z, h: yardHeading(Math.PI), colour: '#1f3b6a' });
  });
});

describe('paints by name, for the car command', () => {
  it('names the stock colours as Plåt-Pelle would, groups the ones that share a name, and adds his special paints', () => {
    const names = paintsByName(['#c8372d', '#b8372d', '#1f3b6a']);
    expect(paintName('#b8372d')).toBe(paintName('#c8372d')); // two reds, one name
    expect(names.get(paintName('#c8372d').toLowerCase())).toEqual(['#c8372d', '#b8372d']);
    expect(names.get(paintName('#1f3b6a').toLowerCase())).toEqual(['#1f3b6a']);
    for (const { name, paint } of WORKSHOP_PAINTS) expect(names.get(name.toLowerCase())).toEqual([paint]);
    for (const key of names.keys()) expect(key).toBe(key.toLowerCase());
  });

  it('shares no name with a car model, so the car command can tell which one a word is', () => {
    const names = paintsByName(Object.values(VEHICLE_SPECS).flatMap(s => s.cols)),
      models = [...CIVILIAN_CAR_TYPES.keys()].map(id => id.toLowerCase());
    for (const id of models) expect(names.has(id), id).toBe(false);
  });
});

describe('closed', () => {
  const CLOSED = 'toast Plåt-Pelle: ”Dä ä stängt. Ja har öppet 8 te 17.”';
  const close = (t: ReturnType<typeof skroten>) => {
    (t.g as { isOpen: boolean }).isOpen = false;
  };

  it('buys nothing, and says when it opens', () => {
    const t = skroten({ isOpen: false });
    expect(t.s.buys()).toBe(false);
    expect(t.s.open()).toBe(false);
    expect(t.menu()).toBe(null);
    expect(t.calls).toEqual([CLOSED]);
  });

  it('stops a sale when it closes while the menu is open', () => {
    const t = skroten();
    t.s.open();
    expect(t.menu()!.stay!()).toBe(true);
    close(t);
    expect(t.menu()!.stay!()).toBe(false);
    t.choose('sell');
    expect(t.calls).toEqual([CLOSED]);
    expect(t.wallet.kr).toBe(0);
  });

  it('works on nothing on the lift, and charges nothing when it closes while the garage is open', () => {
    const t = skroten({ kr: 5000, car: { dmg: 50 } });
    t.driveOntoLift();
    const { fixKr } = t.s.liftOffer(t.game.pcar!) as LiftOffer;
    close(t);
    expect(t.s.liftJob(t.game.pcar!, { kind: LIFT_JOBS.FIX, kr: fixKr })).toBe(false);
    expect(t.s.open()).toBe(false);
    expect(t.calls).toEqual([CLOSED, CLOSED]);
    expect(t.wallet.kr).toBe(5000);
    expect(t.game.pcar!.dmg).toBe(50);
    expect(t.s.liftRepairKr()).toBe(null);
    expect(t.s.liftOffer(t.game.pcar!)).toBe(CLOSED.slice('toast '.length));
  });

  it('sells no car on the lot', () => {
    const t = skroten({ kr: 5000, car: { saleKr: 2000 } }),
      c = t.game.pcar!;
    t.game.inCar = false;
    t.game.ride = null;
    t.s.offerCar(c);
    expect(t.menu()!.stay!()).toBe(true);
    close(t);
    expect(t.s.deals()).toBe(false);
    expect(t.menu()!.stay!()).toBe(false);
    t.choose('buy');
    t.s.offerCar(c);
    expect(t.calls).toEqual([CLOSED, CLOSED]);
    expect(t.wallet.kr).toBe(5000);
    expect(c.saleKr).toBe(2000);
  });

  it('says so when you talk to him, but the police come first', () => {
    const t = skroten({ isOpen: false });
    t.s.talk();
    expect(t.calls).toEqual([CLOSED]);
    const chased = skroten({ isOpen: false, stars: 1 });
    chased.s.open();
    expect(chased.calls[0]).toContain('Inte mä snuten i hälarna!');
  });
});

describe('Skroten fits parts on the lift', () => {
  const rims = (id: string) => shelfFor(PART_SLOTS.RIMS)!.options.find(o => o.id === id)!;
  const onLift = (o: Parameters<typeof skroten>[0]) => {
    const t = skroten(o);
    t.driveOntoLift();
    return { ...t, car: t.g.game.pcar! };
  };

  it('offers the shelves that fit the car, with their prices and what it wears', () => {
    const t = onLift({ kr: 1000, car: { parts: { rims: RIM_FINISHES.GOLD } } }),
      o = t.s.liftOffer(t.car);
    if (typeof o === 'string') throw new Error(o);
    expect(o.parts.map(p => p.slot)).toEqual(partsFor(t.car.type).map(s => s.slot)); // only what fits the car
    expect(
      o.parts.filter(p =>
        [
          PART_SLOTS.RIMS,
          PART_SLOTS.SPOILER,
          PART_SLOTS.ROOF,
          PART_SLOTS.EXHAUST,
          PART_SLOTS.SUSPENSION,
          PART_SLOTS.NEON,
        ].some(slot => slot === p.slot),
      ),
    ).toEqual([
      {
        slot: 'rims',
        fitted: 'gold',
        options: [
          { id: 'chrome', kr: 350 },
          { id: 'gold', kr: 500 },
          { id: 'black', kr: 250 },
        ],
      },
      {
        slot: 'spoiler',
        fitted: null,
        options: [
          { id: 'lip', kr: 250 },
          { id: 'welded-wing', kr: 600 },
          { id: 'big-wing', kr: 1100 },
        ],
      },
      {
        slot: 'roof',
        fitted: null,
        options: [
          { id: 'roof-box', kr: 450 },
          { id: 'scoop', kr: 300 },
          { id: 'light-bar', kr: 900 },
        ],
      },
      {
        slot: 'exhaust',
        fitted: null,
        options: [
          { id: 'chrome-tip', kr: 150 },
          { id: 'twin', kr: 500 },
          { id: 'side', kr: 800 },
          { id: 'kanon', kr: 1000 },
        ],
      },
      {
        slot: 'suspension',
        fitted: null,
        options: [
          { id: 'lowered', kr: 300 },
          { id: 'hydraulics', kr: 1100 },
        ],
      },
      {
        slot: 'neon',
        fitted: null,
        options: [
          { id: 'blue', kr: 600 },
          { id: 'pink', kr: 700 },
          { id: 'green', kr: 650 },
        ],
      },
    ]);
  });

  it('fits an option once you pay, giving the car a new parts object', () => {
    const t = onLift({ kr: 1000 }),
      before = t.car.parts;
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: RIM_FINISHES.CHROME })).toBe(true);
    expect(t.car.parts).toEqual({ rims: 'chrome' });
    expect(t.car.parts).not.toBe(before);
    expect(t.wallet.kr).toBe(1000 - rims(RIM_FINISHES.CHROME).kr);
    expect(t.calls.at(-1)).toContain('Nya skor');
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: RIM_FINISHES.CHROME })).toBe(false); // it has them
    expect(t.wallet.kr).toBe(1000 - rims(RIM_FINISHES.CHROME).kr);
  });

  it('switches neon on when it is fitted, even after N had switched the old one off', () => {
    const t = onLift({ kr: 1000, car: { parts: { neon: NEON_IDS.BLUE }, neonOff: true } });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.NEON, id: NEON_IDS.PINK })).toBe(true);
    expect(t.car.parts).toEqual({ neon: 'pink' });
    expect(t.car.neonOff).toBe(false);
  });

  it('puts the stock part back for free', () => {
    const t = onLift({ kr: 10, car: { parts: { rims: RIM_FINISHES.GOLD } } });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: null })).toBe(true);
    expect(t.car.parts).toEqual({});
    expect(t.wallet.kr).toBe(10);
    expect(t.calls.at(-1)).not.toContain('riksdaler');
  });

  it('fits nothing you cannot pay for, nor an unknown option', () => {
    const t = onLift({ kr: 100 });
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: RIM_FINISHES.GOLD })).toBe(false);
    expect(t.s.liftJob(t.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: 'nope' })).toBe(false);
    expect(t.car.parts).toEqual({});
    expect(t.wallet.kr).toBe(100);
  });

  it('turns a police car away, and fits nothing a type has no use for', () => {
    const polis = onLift({ kr: 1000, car: { type: 'polis' } });
    expect(typeof polis.s.liftOffer(polis.car)).toBe('string');
    expect(polis.s.liftJob(polis.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: RIM_FINISHES.GOLD })).toBe(
      false,
    );
    const tractor = onLift({ kr: 1000, car: { type: 'traktor', T: specFor('traktor') } });
    expect(tractor.s.liftJob(tractor.car, { kind: LIFT_JOBS.PART, slot: PART_SLOTS.RIMS, id: RIM_FINISHES.GOLD })).toBe(
      false,
    );
    expect(tractor.wallet.kr).toBe(1000);
  });
});
