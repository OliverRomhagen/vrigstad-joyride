import { describe, expect, it } from 'vitest';
import { type Car, NO_FLAT, WHEEL } from '../../../src/game/cars';
import { DECAL_KR, fmtKr, RESPRAY_KR, SPECIAL_PAINT_KR, TYRE_KR, UPGRADE_KR } from '../../../src/game/economy';
import type { MenuItem } from '../../../src/game/pets';
import { CIVILIAN_CAR_TYPES } from '../../../src/game/render/vehicle-registry';
import { WORKSHOP_PAINTS } from '../../../src/game/sim/paint-jobs';
import { noMods } from '../../../src/game/sim/upgrades';
import { specFor, VEHICLE_SPECS } from '../../../src/game/sim/vehicle-spec';
import {
  carsForSale,
  OWNER_LINES,
  paintName,
  paintsByName,
  Skroten,
  type SkrotenDeps,
} from '../../../src/game/skroten';
import { OWNER_UV, type YardCar, yardHeading, yardToWorld } from '../../../src/game/skroten-yard';
import { newGameState } from '../../../src/game/state';

const LIFT = { x: 50, z: 0 };

// You drive `car` onto Skroten's ring with `stars`; `open` holds the last menu, `choose` picks from it.
function skroten(o: { car?: Partial<Car>; model?: string; stars?: number; kr?: number } = {}) {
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
    dmg: 0,
    flat: NO_FLAT,
    x: 0,
    z: 0,
    v: 0,
    ...o.car,
  } as Car;
  const game = { ...newGameState(), inCar: true, pcar: car as Car | null },
    wallet = { kr: o.kr ?? 0 };
  let onRing = true;
  const g: SkrotenDeps = {
    game,
    player: { x: 0, z: 0 },
    stars: o.stars ?? 0,
    openMenu: (kind, title, items, pick, stay) => {
      open = { kind, title, items, pick, stay };
    },
    toast: m => void calls.push('toast ' + m),
    atSkroten: () => onRing,
    liftAt: LIFT,
    modelId: () => o.model,
    carName: () => 'Volvo 240',
    warmPaint: c => void calls.push('warm ' + c.type),
    wallet,
    sellCar: c => {
      calls.push('sold ' + c.type);
      game.inCar = false;
      game.pcar = null;
    },
    getOut: () => {
      calls.push('out');
      game.inCar = false;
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
    expect(t.s.nearOwner()).toBe(true);
    expect(t.s.nearOwner({ x: at.x + 4, z: at.z })).toBe(false); // a car nearer than him: E gets you in
    expect(t.s.nearOwner({ x: at.x + 7, z: at.z })).toBe(true);
    Object.assign(t.g.player, { x: at.x + 3.1 });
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

describe('Plåt-Pelle mends the car on the lift', () => {
  it('names his price for the damage, and mends the car once you pay', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50 }, kr: 500 });
    t.driveOntoLift();
    expect(t.s.liftRepairKr()).toBe(200);
    expect(t.s.open()).toBe(true);
    expect(t.menu()!.kind).toBe('skrot-lift');
    expect(t.menu()!.title).toContain(fmtKr(200));
    t.choose('fix');
    expect(t.g.game.pcar!.dmg).toBe(0);
    expect(t.wallet.kr).toBe(300);
    expect(t.game.inCar).toBe(true);
    expect(t.menu()!.items.map(([k]) => k)).not.toContain('fix'); // the menu comes back, for an upgrade
  });

  it('puts a new tyre on a flat, with or without damage, and the car drives straight again', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 0, flat: 1 }, kr: 500 });
    t.driveOntoLift();
    expect(t.s.liftRepairKr()).toBe(TYRE_KR);
    expect(t.s.open()).toBe(true);
    expect(t.menu()!.title).toContain('däck');
    t.choose('fix');
    expect(t.g.game.pcar!.flat).toBe(NO_FLAT);
    expect(t.wallet.kr).toBe(500 - TYRE_KR);
    const both = skroten({ model: 'volvo240', car: { dmg: 50, flat: 2 }, kr: 1000 });
    both.driveOntoLift();
    expect(both.s.liftRepairKr()).toBe(200 + TYRE_KR);
    both.s.open();
    expect(both.menu()!.title).toContain('tilltufsad, å punka på köpet');
    both.choose('fix');
    expect(both.g.game.pcar).toMatchObject({ dmg: 0, flat: NO_FLAT });
    expect(both.wallet.kr).toBe(1000 - 200 - TYRE_KR);
  });

  it('names the new price instead of taking it when the car took more damage with the menu open', () => {
    const t = skroten({ model: 'volvo240', car: { dmg: 50 }, kr: 1000 });
    t.driveOntoLift();
    t.s.open();
    t.g.game.pcar!.dmg = 80; // rammed while you read the menu
    t.choose('fix');
    expect(t.wallet.kr).toBe(1000);
    expect(t.g.game.pcar!.dmg).toBe(80);
    expect(t.menu()!.title).toContain(fmtKr(320));
    t.choose('fix');
    expect(t.wallet.kr).toBe(1000 - 320);
    expect(t.g.game.pcar!.dmg).toBe(0);
  });

  it('closes the menu once the car rolls off faster than you can get out', () => {
    const t = skroten({ car: { dmg: 50 }, kr: 1000 });
    t.driveOntoLift();
    t.s.open();
    t.g.game.pcar!.v = 5;
    expect(t.menu()!.stay!()).toBe(false);
    t.choose('fix');
    expect(t.g.game.pcar!.dmg).toBe(50);
  });

  it('keeps the damage and your money when you say no, or cannot pay', () => {
    const no = skroten({ car: { dmg: 50 }, kr: 500 });
    no.driveOntoLift();
    no.s.open();
    no.choose('no');
    expect(no.g.game.pcar!.dmg).toBe(50);
    expect(no.wallet.kr).toBe(500);
    const broke = skroten({ car: { dmg: 50 }, kr: 10 });
    broke.driveOntoLift();
    broke.s.open();
    broke.choose('fix');
    expect(broke.g.game.pcar!.dmg).toBe(50);
    expect(broke.wallet.kr).toBe(10);
    expect(broke.calls.at(-1)).toContain('Kom tebaks när du har pengarna');
  });

  it('works on nothing for the police or with them after you', () => {
    for (const [o, says] of [
      [{ car: { dmg: 50, type: 'polis' } }, 'En polisbil?'],
      [{ car: { dmg: 50 }, stars: 1 }, 'Inte mä snuten i hälarna!'],
    ] as const) {
      const t = skroten({ ...o, kr: 1000 } as Parameters<typeof skroten>[0]);
      t.driveOntoLift();
      expect(t.s.liftRepairKr()).toBeNull();
      expect(t.s.open()).toBe(false);
      expect(t.menu()).toBeNull();
      expect(t.calls.at(-1)).toContain(says);
    }
  });

  it('offers nothing off the lift, keeps the menu only while the car stands on it, and mends none that left', () => {
    const t = skroten({ car: { dmg: 50 }, kr: 500 });
    t.leaveRing();
    expect(t.s.liftRepairKr()).toBeNull();
    expect(t.s.open()).toBe(false);
    t.driveOntoLift();
    t.s.open();
    expect(t.menu()!.stay!()).toBe(true);
    t.g.game.pcar!.x = LIFT.x + 10;
    expect(t.menu()!.stay!()).toBe(false);
    t.choose('fix');
    expect(t.g.game.pcar!.dmg).toBe(50);
    expect(t.wallet.kr).toBe(500);
  });
});

describe('Plåt-Pelle upgrades the car on the lift', () => {
  const keys = (t: ReturnType<typeof skroten>) => t.menu()!.items.map(([k]) => k);

  it('lists the upgrades and a respray for a whole car, and nothing to mend', () => {
    const t = skroten({ kr: 0 });
    t.driveOntoLift();
    expect(t.s.liftRepairKr()).toBe(0);
    expect(t.s.open()).toBe(true);
    expect(t.menu()!.title).toBe('Plåt-Pelle: ”Fin Volvo 240! Va ska ja göra mä den?”');
    expect(keys(t)).toEqual(['engine', 'springs', 'body', 'paint', 'special', 'decal', 'out', 'no']);
  });

  it('opens nothing and says nothing for a whole police car or with the police after you, so E gets you out', () => {
    for (const o of [{ car: { type: 'polis' } }, { stars: 1 }] as const) {
      const t = skroten({ ...o, car: { dmg: 0, ...('car' in o ? o.car : {}) }, kr: 1000 });
      t.driveOntoLift();
      expect(t.s.liftRepairKr()).toBeNull();
      expect(t.s.open()).toBe(false);
      expect(t.menu()).toBeNull();
      expect(t.calls).toEqual([]);
    }
  });

  it('gets you out from the menu, since E on the lift opens it instead', () => {
    const t = skroten({ kr: 0 });
    t.driveOntoLift();
    t.s.open();
    t.choose('out');
    expect(t.calls).toEqual(['out']);
    expect(t.game.inCar).toBe(false);
    const rolling = skroten({ kr: 0 });
    rolling.driveOntoLift();
    rolling.s.open();
    rolling.g.game.pcar!.v = 10; // picked before the menu noticed the car moving
    rolling.choose('out');
    expect(rolling.calls).toEqual([]);
  });

  it('fits an upgrade once you pay, and leaves it off the menu after', () => {
    const t = skroten({ kr: 2000 });
    t.driveOntoLift();
    t.s.open();
    t.choose('engine');
    expect(t.g.game.pcar!.mods).toEqual({ engine: true, springs: false, body: false });
    expect(t.wallet.kr).toBe(2000 - UPGRADE_KR.engine);
    expect(t.calls.at(-1)).toContain('Nu går ho!');
    expect(keys(t)).toEqual(['springs', 'body', 'paint', 'special', 'decal', 'out', 'no']);
    t.choose('body');
    t.choose('springs');
    expect(t.g.game.pcar!.mods).toEqual({ engine: true, springs: true, body: true });
    expect(keys(t)).toEqual(['paint', 'special', 'decal', 'out', 'no']);
  });

  it('fits nothing once the police are after you, and closes the menu after a refused job', () => {
    const t = skroten({ kr: 2000 });
    t.driveOntoLift();
    t.s.open();
    (t.g as { stars: number }).stars = 1; // they come while the menu is open
    t.choose('engine');
    expect(t.g.game.pcar!.mods.engine).toBe(false);
    expect(t.wallet.kr).toBe(2000);
    expect(t.calls.at(-1)).toContain('Inte mä snuten i hälarna!');
    const before = t.menu();
    t.choose('springs'); // the same, stale menu: nothing reopened it
    expect(t.menu()).toBe(before);
  });

  it('has a word for tuning an EPA-traktor', () => {
    const t = skroten({ car: { type: 'epa', T: specFor('epa'), color: specFor('epa').cols[0]! }, kr: 2000 });
    t.driveOntoLift();
    t.s.open();
    t.choose('engine');
    expect(t.calls.at(-1)).toContain('En trimmad EPA?');
  });

  it('fits nothing you cannot pay for, nor on a car that left the lift', () => {
    const broke = skroten({ kr: 100 });
    broke.driveOntoLift();
    broke.s.open();
    broke.choose('engine');
    expect(broke.g.game.pcar!.mods.engine).toBe(false);
    expect(broke.wallet.kr).toBe(100);
    const gone = skroten({ kr: 2000 });
    gone.driveOntoLift();
    gone.s.open();
    gone.g.game.pcar!.x = LIFT.x + 10;
    gone.choose('engine');
    expect(gone.g.game.pcar!.mods.engine).toBe(false);
    expect(gone.wallet.kr).toBe(2000);
  });

  it("resprays the car in one of its type's other colours", () => {
    const t = skroten({ kr: 500 }),
      cols = specFor('volvo').cols;
    t.driveOntoLift();
    t.s.open();
    t.choose('paint');
    expect(t.menu()!.kind).toBe('skrot-paint');
    expect(t.menu()!.items).toHaveLength(cols.length); // every other colour, and no
    expect(t.menu()!.items[0]![1]).toContain(cols[1]!);
    t.choose('p0');
    expect(t.g.game.pcar!.color).toBe(cols[1]);
    expect(t.wallet.kr).toBe(500 - RESPRAY_KR);
    expect(t.menu()!.kind).toBe('skrot-lift');
  });
});

describe("Plåt-Pelle's limited paint jobs", () => {
  const onLift = (kr: number) => {
    const t = skroten({ kr });
    t.driveOntoLift();
    t.s.open();
    return t;
  };

  it('sprays one of his special paints, which no car comes in', () => {
    const t = onLift(1000);
    t.choose('special');
    expect(t.calls).toContain('warm volvo'); // the drawing gets ready while he offers them
    expect(t.menu()!.kind).toBe('skrot-special');
    expect(t.menu()!.items.map(([, label]) => label.replace(/<[^>]+>/g, ''))).toEqual([
      ...WORKSHOP_PAINTS.map(p => p.name),
      'Nä, inte idag',
    ]);
    t.choose('p0');
    expect(t.g.game.pcar!.color).toBe(WORKSHOP_PAINTS[0]!.paint);
    expect(t.wallet.kr).toBe(1000 - SPECIAL_PAINT_KR);
    expect(t.menu()!.kind).toBe('skrot-lift');
    t.choose('special');
    expect(t.menu()!.items).toHaveLength(WORKSHOP_PAINTS.length); // the paint it has is left out
  });

  it('resprays a specially painted car in any of its stock colours, which takes the special paint off', () => {
    const t = onLift(1000);
    t.choose('special');
    t.choose('p0');
    t.choose('paint');
    expect(t.menu()!.items).toHaveLength(specFor('volvo').cols.length + 1); // every stock colour, and no
    t.choose('p0');
    expect(t.g.game.pcar!.color).toBe(specFor('volvo').cols[0]);
  });

  it('paints a decal on, swaps it for another, and takes it off for free', () => {
    const t = onLift(2000);
    t.choose('decal');
    expect(t.menu()!.items.map(([k]) => k)).toEqual(['flames', 'stripes', 'rally-number', 'no']);
    t.choose('flames');
    expect(t.g.game.pcar!.decal).toBe('flames');
    expect(t.wallet.kr).toBe(2000 - DECAL_KR);
    expect(t.calls.at(-1)).toContain('Flammor!');
    t.choose('decal');
    expect(t.menu()!.items.map(([k]) => k)).toEqual(['stripes', 'rally-number', 'off', 'no']);
    t.choose('stripes');
    expect(t.g.game.pcar!.decal).toBe('stripes');
    t.choose('decal');
    t.choose('off');
    expect(t.g.game.pcar!.decal).toBeNull();
    expect(t.calls.at(-1)).not.toContain('riksdaler'); // free: no −0 riksdaler
    expect(t.wallet.kr).toBe(2000 - 2 * DECAL_KR);
  });

  it('paints no decal on a tractor, which has no panels for one', () => {
    const t = skroten({
      car: { type: 'traktor', T: specFor('traktor'), color: specFor('traktor').cols[0]! },
      kr: 2000,
    });
    t.driveOntoLift();
    t.s.open();
    expect(t.menu()!.items.map(([k]) => k)).not.toContain('decal');
    expect(t.menu()!.items.map(([k]) => k)).toContain('special');
  });

  it('goes back to the lift menu when you say no in a paint menu', () => {
    for (const sub of ['paint', 'special', 'decal']) {
      const t = onLift(1000);
      t.choose(sub);
      t.choose('no');
      expect(t.menu()!.kind).toBe('skrot-lift');
      expect(t.wallet.kr).toBe(1000);
    }
  });

  it('paints nothing you cannot pay for', () => {
    const t = onLift(100);
    t.choose('decal');
    t.choose('flames');
    expect(t.g.game.pcar!.decal).toBeNull();
    t.s.open();
    t.choose('special');
    t.choose('p0');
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
      car = { type: 'volvo', x: 0, z: 0, saleKr: 2000, owned: false, dmg: 0, flat: NO_FLAT } as Car;
    t.game.inCar = false;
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
    expect(away.car.owned).toBe(false);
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
    expect(t.car.owned).toBe(true);
    expect(t.car.saleKr).toBe(0);
    expect(t.calls[0]).toContain('Den ä din nu');
  });

  it('keeps the car and your money when you say no, or cannot pay', () => {
    const no = lot();
    no.s.offerCar(no.car);
    no.choose('no');
    expect(no.wallet.kr).toBe(5000);
    expect(no.car.owned).toBe(false);
    const broke = lot({ kr: 1999 });
    broke.s.offerCar(broke.car);
    broke.choose('buy');
    expect(broke.wallet.kr).toBe(1999);
    expect(broke.car.owned).toBe(false);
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
    expect(late.car.owned).toBe(false);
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
