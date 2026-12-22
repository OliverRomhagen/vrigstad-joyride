import { describe, expect, it } from 'vitest';
import { type Car, NO_FLAT } from '#game/cars';
import { CUSTOM_PAINT_KR, DECAL_KR, fmtKr, RESPRAY_KR, SPECIAL_PAINT_KR, UPGRADE_KR } from '#game/economy';
import { GARAGE_SHELVES, GARAGE_TAB_IDS, GARAGE_TABS, Garage, SHELF_VIEWS } from '#game/garage';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { shelfFor } from '#game/sim/car-parts';
import { WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { RIM_FINISHES } from '#game/sim/parts/rims';
import { SHOWROOM_VIEW_TABLE, SHOWROOM_VIEWS, turnFor } from '#game/sim/showroom-views';
import { noMods } from '#game/sim/upgrades';
import { type CarType, specFor } from '#game/sim/vehicle-spec';
import { LIFT_JOBS, Skroten } from '#game/skroten';
import { newGameState } from '#game/state';

const LIFT = { x: 50, z: 0 };

// You drive `car` onto the workshop's lift with `kr` in your pocket; E there opens the garage.
function onLift(o: { type?: CarType; car?: Partial<Car>; kr?: number; calm?: boolean } = {}) {
  const type = o.type ?? 'volvo',
    toasts: string[] = [],
    police = { stars: 0 };
  const car = {
    type,
    T: specFor(type),
    color: specFor(type).cols[0]!,
    mods: noMods(),
    decal: null,
    parts: {},
    limiterOff: false,
    dmg: 0,
    flat: NO_FLAT,
    x: LIFT.x + 1,
    z: LIFT.z,
    v: 0,
    ...o.car,
  } as Car;
  const game = { ...newGameState(), inCar: true, pcar: car as Car | null },
    wallet = { kr: o.kr ?? 0 };
  const hours = { isOpen: true };
  const skroten: Skroten = new Skroten({
    game,
    player: { x: 0, z: 0 },
    owner: { x: 1000, z: 1000 }, // Plåt-Pelle, out of the way
    get stars() {
      return police.stars;
    },
    get isOpen() {
      return hours.isOpen;
    },
    openMenu: () => {
      throw new Error('a menu opened on the lift instead of the garage');
    },
    toast: m => void toasts.push(m),
    atSkroten: () => false,
    liftAt: LIFT,
    modelId: () => undefined,
    carName: () => 'Volvo 240',
    wallet,
    sellCar: () => {},
    openGarage: c => void garage.open(c),
  });
  const recent = {
    saved: [] as string[],
    list: () => recent.saved,
    add: (hex: string) => void recent.saved.unshift(hex),
  };
  const garage = new Garage({
    skroten,
    game,
    wallet,
    carName: () => 'Volvo 240',
    recentColours: recent,
    calmMotion: () => !!o.calm,
  });
  // picks the choice named `name` on shelf `cat`
  const pick = (cat: Parameters<Garage['setShelf']>[0], name: string) => {
    garage.setTab(GARAGE_TABS.find(t => t.shelves.includes(cat))!.id);
    garage.setShelf(cat);
    const i = garage.choices().findIndex(c => c.name === name);
    expect(i, name + ' on ' + cat).toBeGreaterThanOrEqual(0);
    garage.pick(i);
  };
  return { skroten, garage, car, game, wallet, toasts, police, hours, pick, recent };
}

describe("Plåt-Pelle's garage", () => {
  it('opens when you press E on the lift, on the shelf to mend a damaged car', () => {
    const t = onLift({ car: { dmg: 40 } });
    expect(t.skroten.open()).toBe(true);
    expect(t.garage.isOpen).toBe(true);
    expect(t.garage.car).toBe(t.car);
    expect(t.garage.shelf).toBe('fix');
    expect(t.garage.choices().map(c => c.name)).toEqual(['Som den ä', 'Laga']);
  });

  it('tries a paint on, and puts the car’s own paint back when you leave without paying', () => {
    const t = onLift(),
      own = t.car.color,
      other = specFor('volvo').cols[1]!;
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.PAINT);
    t.garage.setShelf(GARAGE_SHELVES.PAINT);
    t.garage.pick(t.garage.choices().findIndex(c => c.swatch === other));
    expect(t.car.color).toBe(other);
    expect(t.garage.bill()).toEqual({ jobs: 1, kr: RESPRAY_KR });
    t.garage.close();
    expect(t.car.color).toBe(own);
    expect(t.wallet.kr).toBe(0);
  });

  it('names a flat tyre on the mending shelf, alone or with the damage', () => {
    const flat = onLift({ car: { dmg: 0, flat: 1 } });
    flat.skroten.open();
    expect(flat.garage.line()).toContain('Punka, va?');
    const both = onLift({ car: { dmg: 40, flat: 2 } });
    both.skroten.open();
    expect(both.garage.line()).toContain('tilltufsad, å punka på köpet');
    const dented = onLift({ car: { dmg: 40 } });
    dented.skroten.open();
    expect(dented.garage.line()).not.toContain('punka');
  });

  it('shows the car mended once Laga is picked, while its damage and the bill stay until you pay', () => {
    const t = onLift({ car: { dmg: 40 }, kr: 5000 }),
      other = onLift({ car: { dmg: 40 } }).car;
    t.skroten.open();
    expect(t.garage.showsMended(t.car)).toBe(false);
    t.pick(GARAGE_SHELVES.FIX, 'Laga');
    expect(t.garage.showsMended(t.car)).toBe(true);
    expect(t.garage.showsMended(other)).toBe(false); // only the car on the lift
    expect(t.car.dmg).toBe(40);
    const { kr } = t.garage.bill();
    expect(kr).toBeGreaterThan(0);
    t.garage.undo();
    expect(t.garage.showsMended(t.car)).toBe(false);
    t.pick(GARAGE_SHELVES.FIX, 'Laga');
    t.garage.close();
    expect(t.garage.showsMended(t.car)).toBe(false); // left without paying: the damage shows again
    t.skroten.open();
    t.pick(GARAGE_SHELVES.FIX, 'Laga');
    expect(t.garage.pay()).toBe(true);
    expect(t.wallet.kr).toBe(5000 - kr);
    expect(t.car.dmg).toBe(0);
    expect(t.garage.showsMended(t.car)).toBe(false); // mended for real, with nothing left to pick
  });

  it('pays one bill for every pick, and Plåt-Pelle does each job', () => {
    const t = onLift({ kr: 5000 }),
      special = WORKSHOP_PAINTS[0]!;
    t.skroten.open();
    t.pick('engine', 'Trimma motorn');
    t.pick('springs', 'Sportfjädring');
    t.pick(GARAGE_SHELVES.SPECIAL, special.name);
    t.pick(GARAGE_SHELVES.DECAL, 'Flammor');
    const kr = UPGRADE_KR.engine + UPGRADE_KR.springs + SPECIAL_PAINT_KR + DECAL_KR;
    expect(t.garage.bill()).toEqual({ jobs: 4, kr });
    expect(t.garage.pay()).toBe(true);
    expect(t.wallet.kr).toBe(5000 - kr);
    expect(t.car.mods).toEqual({ engine: true, springs: true, body: false });
    expect(t.car.color).toBe(special.paint);
    expect(t.car.decal).toBe('flames');
    expect(t.garage.bill().jobs).toBe(0);
    t.garage.setTab(GARAGE_TAB_IDS.WORK);
    t.garage.setShelf('engine');
    expect(t.garage.choices()[0]).toMatchObject({ name: 'Standard', locked: true }); // an upgrade doesn't come off again
    expect(t.garage.choices()[1]!.price).toBe('Fitted');
  });

  it('does nothing and takes nothing when the bill is more than you have', () => {
    const t = onLift({ kr: 100 });
    t.skroten.open();
    t.pick('engine', 'Trimma motorn');
    expect(t.garage.line()).toContain('Kom tebaks när du har pengarna');
    expect(t.garage.pay()).toBe(false);
    expect(t.wallet.kr).toBe(100);
    expect(t.car.mods.engine).toBe(false);
  });

  it('keeps the car’s own look when E opens it again while it’s open', () => {
    const t = onLift(),
      own = t.car.color,
      other = specFor('volvo').cols[1]!;
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.PAINT);
    t.garage.setShelf(GARAGE_SHELVES.PAINT);
    t.garage.pick(t.garage.choices().findIndex(c => c.swatch === other));
    expect(t.skroten.open()).toBe(true); // E again, through the lift
    t.garage.close();
    expect(t.car.color).toBe(own);
  });

  it('shows the new price, and takes nothing, when the car is knocked while the garage is open', () => {
    const t = onLift({ car: { dmg: 40 }, kr: 5000 });
    t.skroten.open();
    t.pick(GARAGE_SHELVES.FIX, 'Laga');
    const billed = t.garage.bill().kr;
    t.car.dmg = 80;
    expect(t.garage.pay()).toBe(false);
    expect(t.wallet.kr).toBe(5000);
    expect(t.car.dmg).toBe(80);
    const rebilled = t.garage.bill().kr;
    expect(rebilled).toBeGreaterThan(billed); // the bill now says what it costs
    expect(t.garage.line()).toContain('smäll till'); // and he says why, rather than nothing happening
    expect(t.garage.pay()).toBe(true);
    expect(t.wallet.kr).toBe(5000 - rebilled);
    expect(t.car.dmg).toBe(0);
  });

  it('pays the rest of the bill when the car is knocked but the repair isn’t on it', () => {
    const t = onLift({ car: { dmg: 40 }, kr: 5000 });
    t.skroten.open();
    t.pick('engine', 'Trimma motorn');
    t.car.dmg = 80;
    expect(t.garage.pay()).toBe(true);
    expect(t.wallet.kr).toBe(5000 - UPGRADE_KR.engine);
    expect(t.car.mods.engine).toBe(true);
    expect(t.car.dmg).toBe(80);
  });

  it('takes every pick back off with Ångra', () => {
    const t = onLift();
    t.skroten.open();
    t.pick(GARAGE_SHELVES.DECAL, 'Rallyränder');
    t.pick('engine', 'Trimma motorn');
    t.garage.undo();
    expect(t.car.decal).toBe(null);
    expect(t.garage.bill().jobs).toBe(0);
  });

  it('closes when the car leaves the lift, the police come or Skroten closes, and puts its look back', () => {
    const t = onLift();
    t.skroten.open();
    t.pick(GARAGE_SHELVES.DECAL, 'Flammor');
    t.car.x = 0;
    t.garage.settle();
    expect(t.garage.isOpen).toBe(false);
    expect(t.car.decal).toBe(null);

    const u = onLift();
    u.skroten.open();
    u.police.stars = 1;
    u.garage.settle();
    expect(u.garage.isOpen).toBe(false);

    const v = onLift();
    v.skroten.open();
    v.pick(GARAGE_SHELVES.DECAL, 'Flammor');
    v.hours.isOpen = false;
    v.garage.settle();
    expect(v.garage.isOpen).toBe(false);
    expect(v.car.decal).toBe(null);
  });

  it('charges nothing when you pay just as Skroten closes', () => {
    const t = onLift({ kr: 5000 });
    t.skroten.open();
    t.pick('engine', 'Trimma motorn');
    t.pick(GARAGE_SHELVES.DECAL, 'Flammor');
    t.hours.isOpen = false;
    expect(t.garage.pay()).toBe(false);
    expect(t.garage.isOpen).toBe(false);
    expect(t.wallet.kr).toBe(5000);
    expect(t.car.mods.engine).toBe(false);
    expect(t.car.decal).toBe(null);
  });

  it('shows what the picks do to the car before you pay', () => {
    const t = onLift();
    t.skroten.open();
    t.pick('engine', 'Trimma motorn');
    t.pick('body', 'Förstärkt kaross');
    const stats = t.garage.stats(),
      [top, crash] = ['Toppfart', 'Krockskada'].map(label => stats.find(r => r.label === label));
    const kmh = specFor('volvo').max * 3.6;
    expect(top).toMatchObject({ from: Math.round(kmh) + ' km/h', to: Math.round(kmh * 1.15) + ' km/h', better: true });
    expect(crash).toMatchObject({ from: '100 %', to: '50 %', better: true });
  });

  it('shows the Raggarpoäng a pick would give, 0 to 10', () => {
    const t = onLift({ kr: 5000 });
    t.skroten.open();
    t.pick(GARAGE_SHELVES.DECAL, 'Flammor');
    const row = t.garage.stats().find(r => r.label === 'Raggarpoäng');
    expect(row).toMatchObject({ from: '0.0', better: true });
    expect(Number(row?.to)).toBeGreaterThan(0);
    expect(row?.toShare).toBeGreaterThan(row?.fromShare ?? 1);
  });

  it('shows the bike’s tyres off the road and on the track as the driving model counts them', () => {
    const rows = (name: string) => {
      const t = onLift({ type: 'crosser' });
      t.skroten.open();
      t.pick(PART_SLOTS.BIKE_TYRES, name);
      const stats = t.garage.stats();
      return ['Grepp i terrängen', 'Grepp på banan'].map(label => stats.find(r => r.label === label));
    };
    const [knobblyOffroad, knobblyTrack] = rows('Knobbiga'),
      [supermotoOffroad, supermotoTrack] = rows('Supermoto');
    expect(knobblyOffroad).toMatchObject({ from: '100 %', to: '120 %', better: true });
    expect(knobblyTrack).toMatchObject({ from: '80 %', to: '96 %', better: true });
    expect(supermotoOffroad).toMatchObject({ from: '100 %', to: '88 %', better: false });
    expect(supermotoTrack).toMatchObject({ from: '80 %', to: '70 %', better: false });
  });

  it('shows how hard the bike’s landings hit, and no landing row for a car', () => {
    const bike = onLift({ type: 'crosser' });
    bike.skroten.open();
    bike.pick(PART_SLOTS.BIKE_SUSPENSION, 'Långslagsfjädring');
    expect(bike.garage.stats().find(r => r.label === 'Landning')).toMatchObject({
      from: '100 %',
      to: '70 %',
      better: true,
    });
    const car = onLift();
    car.skroten.open();
    expect(car.garage.stats().find(r => r.label === 'Landning')).toBeUndefined();
  });

  it('turns the car’s model on the turntable as you drag, but not the car, and faces it the way it came when it closes', () => {
    const t = onLift({ car: { h: 1 } });
    t.garage.spin(100); // nothing to turn before it opens
    expect(t.garage.turn).toBe(0);
    t.skroten.open();
    const start = t.garage.turn; // the first shelf's view
    t.garage.spin(100);
    expect(t.garage.turn - start).toBeGreaterThan(0.5);
    expect(t.car.h).toBe(1);
    t.garage.spin(-100);
    expect(t.garage.turn).toBeCloseTo(start);
    t.garage.spin(1000); // past a full round, it stays an angle
    expect(Math.abs(t.garage.turn)).toBeLessThanOrEqual(Math.PI);
    t.garage.close();
    expect(t.garage.turn).toBe(0);
  });

  it('tells a tuned EPA-traktor about its limiter switch', () => {
    const t = onLift({ type: 'epa' });
    t.skroten.open();
    expect(t.garage.note()).toBe(null);
    t.pick('engine', 'Trimma motorn');
    expect(t.garage.note()).toMatchObject({ text: expect.stringContaining('limiter'), key: 'T' });
  });

  it('offers a tractor no decals, which has no panels for one', () => {
    const t = onLift({ type: 'traktor' });
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.PAINT);
    t.garage.setShelf(GARAGE_SHELVES.DECAL);
    expect(t.garage.choices().map(c => c.name)).toEqual(['Ingen']);
  });

  it('offers a tractor its special paints, as its model has a paint part (#1065)', () => {
    const t = onLift({ type: 'traktor' });
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.PAINT);
    t.garage.setShelf(GARAGE_SHELVES.SPECIAL);
    expect(t.garage.choices().map(c => c.name)).toEqual([...WORKSHOP_PAINTS.map(p => p.name), 'Egen färg']);
  });
});

describe('Skroten.liftJob', () => {
  it('sprays no paint off his menus, and none the car already has', () => {
    const t = onLift({ kr: 1000 });
    expect(t.skroten.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: '#123456' })).toBe(false);
    expect(t.skroten.liftJob(t.car, { kind: LIFT_JOBS.PAINT, paint: t.car.color })).toBe(false);
    expect(t.wallet.kr).toBe(1000);
  });

  it('works on nothing with the police after you', () => {
    const t = onLift({ kr: 1000 });
    t.police.stars = 2;
    expect(t.skroten.liftOffer(t.car)).toContain('snuten');
    expect(t.skroten.liftJob(t.car, { kind: LIFT_JOBS.UPGRADE, upgrade: 'engine' })).toBe(false);
    expect(t.car.mods.engine).toBe(false);
  });

  describe('own colour (the colour picker, #1044)', () => {
    const MINE = '#3a7f9c';
    const openPicker = (o: Parameters<typeof onLift>[0] = {}) => {
      const t = onLift(o);
      t.skroten.open();
      t.pick(GARAGE_SHELVES.SPECIAL, 'Egen färg');
      return t;
    };

    it('is the last choice on the special paint shelf, and opens the picker from the paint it wants now', () => {
      const t = openPicker();
      expect(t.garage.choices().at(-1)).toMatchObject({
        name: 'Egen färg',
        picked: true,
        price: fmtKr(CUSTOM_PAINT_KR),
      }); // not Fitted: the car's colour is a stock one
      expect(t.garage.customOpen).toBe(true);
      expect(t.garage.customColour).toBe(t.car.color);
      expect(t.garage.bill()).toEqual({ jobs: 0, kr: 0 }); // nothing to pay until the colour moves
      t.garage.setShelf(GARAGE_SHELVES.PAINT);
      expect(t.garage.customOpen).toBe(false);
      expect(t.garage.choices().some(c => c.name === 'Egen färg')).toBe(false);
    });

    it('tries a colour on live and puts it on the bill at its own price', () => {
      const t = openPicker({ kr: 1000 }),
        v = t.garage.version;
      t.garage.setCustomColour(MINE);
      expect(t.car.color).toBe(MINE);
      expect(t.garage.bill()).toEqual({ jobs: 1, kr: CUSTOM_PAINT_KR });
      expect(CUSTOM_PAINT_KR).toBeGreaterThan(RESPRAY_KR);
      expect(t.garage.version).toBeGreaterThan(v); // the bill changed: drawn again
      const drawn = t.garage.version;
      t.garage.setCustomColour('#3a7f9d'); // a drag within: no redraw to cut it
      expect(t.garage.version).toBe(drawn);
      expect(t.car.color).toBe('#3a7f9d');
      expect(t.garage.changed(GARAGE_SHELVES.SPECIAL)).toBe(true); // a mixed colour is one of his specials
      expect(t.garage.changed(GARAGE_SHELVES.PAINT)).toBe(false);
      expect(t.garage.pickedName(GARAGE_SHELVES.SPECIAL)).toBe('Egen färg');
    });

    it('ignores what is not a colour', () => {
      const t = openPicker(),
        own = t.car.color;
      t.garage.setCustomColour('red');
      expect(t.car.color).toBe(own);
    });

    it('is paid through Plåt-Pelle, painted for real and remembered as a recent colour', () => {
      const t = openPicker({ kr: 1000 });
      t.garage.setCustomColour(MINE);
      expect(t.garage.pay()).toBe(true);
      expect(t.car.color).toBe(MINE);
      expect(t.wallet.kr).toBe(1000 - CUSTOM_PAINT_KR);
      expect(t.recent.saved).toEqual([MINE]);
      expect(t.garage.choices().at(-1)).toMatchObject({ name: 'Egen färg', picked: true, price: 'Fitted' }); // now the car's own
      expect(t.garage.bill()).toEqual({ jobs: 0, kr: 0 });
    });

    it('is refused when you are short, and nothing is painted or remembered', () => {
      const t = openPicker({ kr: CUSTOM_PAINT_KR - 1 }),
        own = t.car.color;
      t.garage.setCustomColour(MINE);
      expect(t.garage.pay()).toBe(false);
      expect(t.wallet.kr).toBe(CUSTOM_PAINT_KR - 1);
      expect(t.recent.saved).toEqual([]);
      t.garage.close();
      expect(t.car.color).toBe(own);
    });

    it('comes off again on Ångra and when you leave', () => {
      const t = openPicker({ kr: 1000 }),
        own = t.car.color;
      t.garage.setCustomColour(MINE);
      t.garage.undo();
      expect(t.car.color).toBe(own);
      expect(t.garage.customOpen).toBe(false);
      expect(t.garage.bill()).toEqual({ jobs: 0, kr: 0 });
      t.pick(GARAGE_SHELVES.SPECIAL, 'Egen färg');
      t.garage.setCustomColour(MINE);
      t.garage.close();
      expect(t.car.color).toBe(own);
    });

    it('prices a stock paint chosen in the picker as that paint, not as a mixed one', () => {
      const t = openPicker({ kr: 1000 }),
        other = specFor('volvo').cols[1]!;
      t.garage.setCustomColour(other);
      expect(t.garage.bill()).toEqual({ jobs: 1, kr: RESPRAY_KR });
      expect(t.garage.changed(GARAGE_SHELVES.PAINT)).toBe(true); // and its dot is on Lack, where that paint is listed
      expect(t.garage.changed(GARAGE_SHELVES.SPECIAL)).toBe(false);
    });

    it('redraws when a mixed colour gives way to a stock paint, as the bill changes', () => {
      const t = openPicker({ kr: 1000 });
      t.garage.setCustomColour(MINE);
      const before = t.garage.version;
      t.garage.setCustomColour(specFor('volvo').cols[1]!);
      expect(t.garage.version).toBeGreaterThan(before);
    });

    it('redraws when a mixed colour gives way to a special paint, and keeps the dot on Speciallack', () => {
      const t = openPicker({ kr: 1000 });
      t.garage.setCustomColour(MINE);
      const before = t.garage.version;
      t.garage.setCustomColour(WORKSHOP_PAINTS[0]!.paint);
      expect(t.garage.version).toBeGreaterThan(before);
      expect(t.garage.changed(GARAGE_SHELVES.SPECIAL)).toBe(true);
      expect(t.garage.changed(GARAGE_SHELVES.PAINT)).toBe(false);
    });

    it('keeps the screen while a drag moves between mixed colours', () => {
      const t = openPicker({ kr: 1000 });
      t.garage.setCustomColour(MINE);
      const before = t.garage.version;
      t.garage.setCustomColour('#3a7f9d');
      expect(t.garage.version).toBe(before);
    });

    it('leaves a picked stock paint to its own choice, and the picker shut', () => {
      const t = openPicker({ kr: 1000 }),
        other = specFor('volvo').cols[1]!;
      t.garage.setCustomColour(MINE);
      t.garage.setShelf(GARAGE_SHELVES.PAINT);
      t.garage.pick(t.garage.choices().findIndex(c => c.swatch === other));
      expect(t.garage.customOpen).toBe(false);
      expect(t.car.color).toBe(other);
      expect(t.garage.bill()).toEqual({ jobs: 1, kr: RESPRAY_KR });
    });

    it('offers the paints, then the recent colours, as presets', () => {
      const t = openPicker();
      t.recent.saved.push(MINE, specFor('volvo').cols[0]!);
      const presets = t.garage.pickerPresets();
      expect(presets.filter(p => p.recent).map(p => p.hex)).toEqual([MINE]); // a stock colour isn't offered twice
      expect(presets.length).toBeGreaterThan(5);
    });

    it('shows a car already in a mixed colour as having it, fitted and free', () => {
      const t = onLift({ kr: 1000 });
      t.car.color = MINE;
      t.skroten.open();
      t.garage.setShelf(GARAGE_SHELVES.SPECIAL);
      expect(t.garage.choices().at(-1)).toMatchObject({
        name: 'Egen färg',
        picked: true,
        price: 'Fitted',
        swatch: MINE,
      });
      expect(t.garage.pickedName(GARAGE_SHELVES.SPECIAL)).toBe('Egen färg');
      expect(t.garage.customOpen).toBe(true);
      expect(t.garage.changed(GARAGE_SHELVES.SPECIAL)).toBe(false);
      expect(t.garage.bill()).toEqual({ jobs: 0, kr: 0 });
      t.garage.setCustomColour('#3a7f9d'); // mixed again: priced as a new mix
      expect(t.garage.bill()).toEqual({ jobs: 1, kr: CUSTOM_PAINT_KR });
      expect(t.garage.choices().at(-1)?.price).not.toBe('Fitted');
    });

    it('tells Plåt-Pelle’s line', () => {
      const t = openPicker();
      expect(t.garage.line()).toContain('Ja blandar själv');
    });
  });
});

describe('the garage turning the car to the shelf', () => {
  it('sets a goal when a shelf is picked, by shelf or tab or step, and not at first', () => {
    const t = onLift({ kr: 1000 });
    t.skroten.open();
    expect(t.garage.turnGoal).toBeNull();
    t.garage.setTab(GARAGE_TAB_IDS.WORK);
    t.garage.setShelf('springs');
    expect(t.garage.turnGoal).toBeCloseTo(turnFor(SHELF_VIEWS.springs));
    expect(t.garage.pitchGoal).toBe(SHOWROOM_VIEW_TABLE[SHELF_VIEWS.springs].pitch);
    t.garage.stepShelf(-1);
    expect(t.garage.turnGoal).toBeCloseTo(turnFor(SHELF_VIEWS.engine));
  });

  it('eases the turntable toward the goal the shorter way round, and stops there', () => {
    const t = onLift();
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.WORK);
    t.garage.setShelf('springs');
    const goal = t.garage.turnGoal!,
      before = Math.abs(Math.atan2(Math.sin(goal - t.garage.turn), Math.cos(goal - t.garage.turn)));
    t.garage.glide(1 / 60);
    const after = Math.abs(Math.atan2(Math.sin(goal - t.garage.turn), Math.cos(goal - t.garage.turn)));
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) t.garage.glide(1 / 60);
    expect(t.garage.turn).toBeCloseTo(goal);
    expect(t.garage.turnGoal).toBeNull();
  });

  it('is frame-rate independent', () => {
    const a = onLift(),
      b = onLift();
    for (const t of [a, b]) {
      t.skroten.open();
      t.garage.setShelf('springs');
    }
    for (let i = 0; i < 30; i++) a.garage.glide(1 / 60);
    for (let i = 0; i < 15; i++) b.garage.glide(1 / 30);
    expect(a.garage.turn).toBeCloseTo(b.garage.turn, 5);
  });

  it('stops at a drag, which keeps the player in charge', () => {
    const t = onLift();
    t.skroten.open();
    t.garage.setShelf('springs');
    t.garage.spin(10);
    expect(t.garage.turnGoal).toBeNull();
    expect(t.garage.pitchGoal).toBeNull();
    const turn = t.garage.turn;
    t.garage.glide(1);
    expect(t.garage.turn).toBe(turn);
  });

  it('jumps straight to the view for reduced motion', () => {
    const t = onLift({ calm: true });
    t.skroten.open();
    t.garage.setShelf('springs');
    t.garage.glide(1 / 60);
    expect(t.garage.turn).toBeCloseTo(turnFor(SHELF_VIEWS.springs));
    expect(t.garage.turnGoal).toBeNull();
  });

  it('shows the headlights from the front and the tail lights from behind, each on its own shelf', () => {
    const t = onLift();
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.BODY);
    expect(t.garage.shelves()).toEqual(expect.arrayContaining([PART_SLOTS.HEADLIGHTS, PART_SLOTS.TAIL_LIGHTS]));
    t.garage.setShelf(PART_SLOTS.HEADLIGHTS);
    expect(t.garage.turnGoal).toBeCloseTo(turnFor(SHOWROOM_VIEWS.FRONT));
    t.garage.setShelf(PART_SLOTS.TAIL_LIGHTS);
    expect(t.garage.turnGoal).toBeCloseTo(turnFor(SHOWROOM_VIEWS.REAR));
    expect(t.garage.pitchGoal).toBe(SHOWROOM_VIEW_TABLE[SHOWROOM_VIEWS.REAR].pitch);
  });

  it('fits yellow headlights and smoked tail lights in one visit, on one bill', () => {
    const t = onLift({ kr: 1000 }),
      kr = (slot: typeof PART_SLOTS.HEADLIGHTS | typeof PART_SLOTS.TAIL_LIGHTS) => shelfFor(slot)!.options[0].kr;
    t.skroten.open();
    t.pick(PART_SLOTS.HEADLIGHTS, 'Gula strålkastare');
    t.pick(PART_SLOTS.TAIL_LIGHTS, 'Mörka bakljus');
    expect(t.car.parts).toEqual({ headlights: 'yellow', 'tail-lights': 'smoked' });
    expect(t.garage.bill()).toEqual({ jobs: 2, kr: kr(PART_SLOTS.HEADLIGHTS) + kr(PART_SLOTS.TAIL_LIGHTS) });
    expect(t.garage.pay()).toBe(true);
    expect(t.car.parts).toEqual({ headlights: 'yellow', 'tail-lights': 'smoked' });
    expect(t.wallet.kr).toBe(1000 - kr(PART_SLOTS.HEADLIGHTS) - kr(PART_SLOTS.TAIL_LIGHTS));
  });
});

describe('parts in the garage', () => {
  it('opens a bike, which has no engine shelf, on the first shelf it is offered', () => {
    const t = onLift({ type: 'crosser' });
    t.skroten.open();
    expect(t.garage.shelves()).not.toContain('engine');
    expect(t.garage.shelves()).toContain(t.garage.shelf);
    expect(t.garage.choices().length).toBeGreaterThan(0);
  });

  const rimKr = (id: string) => shelfFor(PART_SLOTS.RIMS)!.options.find(o => o.id === id)!.kr;
  const openRims = (t: ReturnType<typeof onLift>) => {
    t.skroten.open();
    t.garage.setTab(GARAGE_TAB_IDS.PAINT);
    t.garage.setShelf(PART_SLOTS.RIMS);
  };

  it('lists the rims after the decals, stock first, with prices', () => {
    const t = onLift();
    openRims(t);
    expect(t.garage.shelves()).toEqual(['paint', 'special', 'decal', 'rims', 'finish', 'vinyl', 'sticker', 'tint']);
    expect(t.garage.choices().map(c => [c.name, c.price, c.picked])).toEqual([
      ['Original', 'Fitted', true],
      ['Krom', fmtKr(rimKr(RIM_FINISHES.CHROME)), false],
      ['Guld', fmtKr(rimKr(RIM_FINISHES.GOLD)), false],
      ['Svart', fmtKr(rimKr(RIM_FINISHES.BLACK)), false],
    ]);
    expect(t.garage.line()).toBe(shelfFor(PART_SLOTS.RIMS)!.pelle);
  });

  it('tries rims on as a new object, bills them, and puts the car’s own back on leaving', () => {
    const t = onLift({ kr: 1000 }),
      own = t.car.parts;
    openRims(t);
    t.pick(PART_SLOTS.RIMS, 'Guld');
    expect(t.car.parts).toEqual({ rims: 'gold' });
    expect(t.car.parts).not.toBe(own);
    expect(own).toEqual({}); // the car's own object is never edited
    expect(t.garage.changed(PART_SLOTS.RIMS)).toBe(true);
    expect(t.garage.bill()).toEqual({ jobs: 1, kr: rimKr(RIM_FINISHES.GOLD) });
    t.garage.close();
    expect(t.car.parts).toBe(own);
    expect(t.wallet.kr).toBe(1000);
  });

  it('takes the pick back with Ångra', () => {
    const t = onLift({ kr: 1000 });
    openRims(t);
    t.pick(PART_SLOTS.RIMS, 'Krom');
    t.garage.undo();
    expect(t.car.parts).toEqual({});
    expect(t.garage.bill().jobs).toBe(0);
  });

  it('pays for rims, keeps them after paying and closing, and bills stock free', () => {
    const t = onLift({ kr: 1000 });
    openRims(t);
    t.pick(PART_SLOTS.RIMS, 'Svart');
    expect(t.garage.pay()).toBe(true);
    expect(t.car.parts).toEqual({ rims: 'black' });
    expect(t.wallet.kr).toBe(1000 - rimKr(RIM_FINISHES.BLACK));
    expect(t.garage.choices()[3]!.price).toBe('Fitted');
    expect(t.garage.choices()[0]!.price).toBe('Free');
    t.pick(PART_SLOTS.RIMS, 'Original');
    expect(t.garage.bill()).toEqual({ jobs: 1, kr: 0 });
    t.garage.pay();
    expect(t.car.parts).toEqual({});
    expect(t.wallet.kr).toBe(1000 - rimKr(RIM_FINISHES.BLACK));
    t.garage.close();
    expect(t.car.parts).toEqual({});
  });

  it('bills the rims with the paint on one bill', () => {
    const t = onLift({ kr: 1000 });
    openRims(t);
    t.pick(PART_SLOTS.RIMS, 'Krom');
    t.garage.setShelf(GARAGE_SHELVES.PAINT);
    t.garage.pick(t.garage.choices().findIndex(c => !c.picked));
    expect(t.garage.bill()).toEqual({ jobs: 2, kr: rimKr(RIM_FINISHES.CHROME) + RESPRAY_KR });
  });

  it('shows only the tabs that have a shelf for the car, and no rims on a car they do not fit', () => {
    const volvo = onLift();
    volvo.skroten.open();
    expect(volvo.garage.tabs().map(t => t.id)).toEqual(['work', 'paint', 'body', 'special', 'tuning']);
    const bike = onLift({ type: 'crosser' });
    bike.skroten.open();
    const paint = bike.garage.tabs().find(t => t.id === 'paint')!;
    // no Lack, Speciallack or Dekor: its paint is part of its model (#1814)
    expect(paint.shelves).toEqual([
      PART_SLOTS.BIKE_PLASTICS,
      PART_SLOTS.BIKE_GRAPHICS,
      PART_SLOTS.BIKE_NUMBER,
      PART_SLOTS.BIKE_RIMS,
    ]);
    const tractor = onLift({ type: 'traktor' });
    tractor.skroten.open();
    expect(tractor.garage.tabs().find(t => t.id === 'paint')!.shelves).not.toContain(PART_SLOTS.RIMS);
    expect(tractor.garage.bill().jobs).toBe(0);
  });

  it('has the bench on its own tab: the stock step in the middle, free, and a preset sets the four shelves', () => {
    const t = onLift();
    t.skroten.open();
    t.garage.setTab('tuning');
    t.garage.setShelf(PART_SLOTS.TUNE_SPRINGS);
    expect(t.garage.choices().map(c => c.name)).toEqual(['Mjuk', 'Mjukare', 'Normal', 'Hårdare', 'Hård']);
    expect(t.garage.choices().map(c => c.price)).toEqual(['Free', 'Free', 'Fitted', 'Free', 'Free']);
    t.pick(PART_SLOTS.TUNE_PRESET, 'Polisjakt');
    expect(t.car.parts).toEqual({
      [PART_SLOTS.TUNE_SPRINGS]: 'more',
      [PART_SLOTS.TUNE_GEARING]: 'min',
      [PART_SLOTS.TUNE_BRAKES]: 'min',
      [PART_SLOTS.TUNE_STEERING]: 'max',
    });
    expect(t.garage.pickedName(PART_SLOTS.TUNE_PRESET)).toBe('Polisjakt');
    expect(t.garage.changed(PART_SLOTS.TUNE_PRESET)).toBe(true); // the shelf you picked it on shows its dot, as the four it set do
    expect(t.garage.changed(PART_SLOTS.RIMS)).toBe(false);
    t.pick(PART_SLOTS.TUNE_STEERING, 'Normal');
    expect(t.garage.pickedName(PART_SLOTS.TUNE_PRESET)).toBe('');
    expect(t.garage.bill().kr).toBe(0);
    expect(t.garage.pay()).toBe(true);
    expect(t.car.parts[PART_SLOTS.TUNE_GEARING]).toBe('min');
  });

  it('shows a preset the car wears as fitted, and Normal while it wears no setting', () => {
    const t = onLift();
    t.skroten.open();
    t.garage.setTab('tuning');
    t.garage.setShelf(PART_SLOTS.TUNE_PRESET);
    const priceOf = (name: string) => t.garage.choices().find(c => c.name === name)!.price;
    expect(priceOf('Normal')).toBe('Fitted');
    t.pick(PART_SLOTS.TUNE_PRESET, 'Polisjakt');
    expect(t.garage.pay()).toBe(true);
    t.skroten.open();
    t.garage.setTab('tuning');
    t.garage.setShelf(PART_SLOTS.TUNE_PRESET);
    expect(priceOf('Polisjakt')).toBe('Fitted');
    expect(priceOf('Normal')).toBe('Free');
  });

  it('shows how quick the steering is, which the bench changes', () => {
    const t = onLift();
    t.skroten.open();
    t.pick(PART_SLOTS.TUNE_STEERING, 'Snabb');
    expect(t.garage.stats().find(r => r.label === 'Styrning')).toMatchObject({
      from: '100 %',
      to: '109 %',
      better: true,
    });
  });

  it('tells an EPA-traktor that its limiter holds what long gearing would add, but not one with its limiter off', () => {
    const epa = onLift({ type: 'epa' });
    epa.skroten.open();
    epa.pick(PART_SLOTS.TUNE_GEARING, 'Kort');
    expect(epa.garage.note()).toBe(null); // a short gearing lowers the top speed, which the limiter lets through
    epa.pick(PART_SLOTS.TUNE_GEARING, 'Lång');
    expect(epa.garage.note()).toMatchObject({ text: expect.stringContaining('is lost'), key: null });
    epa.pick(PART_SLOTS.TURBO, 'Liten turbo'); // it pulls harder, and what it adds to the top speed is lost too
    expect(epa.garage.note()).toMatchObject({ text: expect.stringContaining('is lost') });
    const turbo = onLift({ type: 'epa', car: { parts: { [PART_SLOTS.TURBO]: 'small' } } });
    turbo.skroten.open();
    turbo.garage.setTab(GARAGE_TAB_IDS.PAINT);
    expect(turbo.garage.note()).toBe(null); // not on every shelf for a turbo it already wears
    const free = onLift({ type: 'epa', car: { mods: { ...noMods(), engine: true }, limiterOff: true } });
    free.skroten.open();
    free.pick(PART_SLOTS.TUNE_GEARING, 'Lång');
    expect(free.garage.note()).toBe(null);
    const volvo = onLift();
    volvo.skroten.open();
    volvo.pick(PART_SLOTS.TUNE_GEARING, 'Lång');
    expect(volvo.garage.note()).toBe(null);
  });
});
