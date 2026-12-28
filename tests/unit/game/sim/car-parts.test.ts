import { describe, expect, it } from 'vitest';
import { PART_EFFECTS, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import {
  effectOf,
  isPartSlot,
  optionOf,
  PART_SHELVES,
  partOf,
  partsFor,
  roofRiseOf,
  shelfFor,
} from '#game/sim/car-parts';
import { ARCHES, HOODS } from '#game/sim/parts/body-kit';
import { HORN_TYPES } from '#game/sim/parts/horn';
import { NEON_IDS } from '#game/sim/parts/neon';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { typeHasHorn } from '#game/sim/sounds/library';
import { accelOf, damageShare, flipNeon, gripShare, noMods, topSpeedOf } from '#game/sim/upgrades';
import { specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const TYPES = Object.keys(VEHICLE_SPECS) as (keyof typeof VEHICLE_SPECS)[];

describe('the car parts catalogue', () => {
  it('has one shelf per slot, in a known tab and showroom view', () => {
    expect(PART_SHELVES.map(s => s.slot).sort()).toEqual(Object.values(PART_SLOTS).sort());
    for (const s of PART_SHELVES) {
      expect(Object.values(PART_TABS)).toContain(s.tab);
      expect(Object.values(SHOWROOM_VIEWS)).toContain(s.view);
      expect(s.pelle.length).toBeGreaterThan(0);
      expect(s.stock.name.length).toBeGreaterThan(0);
    }
  });

  it('gives every option a unique kebab-case id, a price and 0 to 3 style points', () => {
    for (const s of PART_SHELVES) {
      const ids = s.options.map(o => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const o of s.options) {
        expect(o.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(o.kr).toBeGreaterThanOrEqual(s.free ? 0 : 1); // the tuning bench is free, a free shelf's options are all 0
        if (s.free) expect(o.kr).toBe(0);
        expect(o.raggar).toBeGreaterThanOrEqual(0);
        expect(o.raggar).toBeLessThanOrEqual(3);
      }
    }
  });

  it('fits rims on the Volvo, the Saab and the EPA-traktor, and not on the police car, the tractor or the crosser', () => {
    const fits = TYPES.filter(t => partsFor(t).some(s => s.slot === PART_SLOTS.RIMS));
    expect(fits).toEqual(['volvo', 'saab', 'epa']);
    expect(partsFor('polis')).toEqual([]);
  });

  it('fits spoilers and roof parts on the same cars as rims, on the body tab', () => {
    for (const slot of [PART_SLOTS.SPOILER, PART_SLOTS.ROOF]) {
      expect(TYPES.filter(t => partsFor(t).some(s => s.slot === slot))).toEqual(['volvo', 'saab', 'epa']);
      expect(shelfFor(slot)!.tab).toBe(PART_TABS.BODY);
    }
    expect(shelfFor(PART_SLOTS.SPOILER)!.view).toBe(SHOWROOM_VIEWS.REAR);
    expect(shelfFor(PART_SLOTS.ROOF)!.view).toBe(SHOWROOM_VIEWS.FRONT_HIGH);
  });

  it('prices the spoilers and the roof parts', () => {
    const list = (slot: string) => shelfFor(slot)!.options.map(o => [o.id, o.name, o.kr, o.raggar]);
    expect(list(PART_SLOTS.SPOILER)).toEqual([
      ['lip', 'Läppspoiler', 250, 1],
      ['welded-wing', 'Hemsvetsad vinge', 600, 2],
      ['big-wing', 'Stor vinge', 1100, 3],
    ]);
    expect(list(PART_SLOTS.ROOF)).toEqual([
      ['roof-box', 'Takbox', 450, 1],
      ['scoop', 'Takskopa', 300, 1],
      ['light-bar', 'Extraljusramp', 900, 3],
    ]);
  });

  it('prices the exhausts, fitted on the same cars, looking at the rear', () => {
    expect(TYPES.filter(t => partsFor(t).some(s => s.slot === PART_SLOTS.EXHAUST))).toEqual(['volvo', 'saab', 'epa']);
    expect(shelfFor(PART_SLOTS.EXHAUST)!.view).toBe(SHOWROOM_VIEWS.REAR_LOW);
    expect(shelfFor(PART_SLOTS.EXHAUST)!.options.map(o => [o.id, o.name, o.kr, o.raggar])).toEqual([
      ['chrome-tip', 'Kromspets', 150, 1],
      ['twin', 'Dubbla rör', 500, 2],
      ['side', 'Sidorör', 800, 3],
      ['kanon', 'Kanonrör', 1000, 3],
    ]);
  });

  it('only a roof box raises the roof, and none changes the numbers', () => {
    expect(roofRiseOf({ roof: 'roof-box' })).toBeCloseTo(0.22);
    expect(roofRiseOf({ roof: 'scoop', spoiler: 'big-wing' })).toBe(0);
    expect(roofRiseOf(undefined)).toBe(0);
    expect(effectOf({ roof: 'roof-box', spoiler: 'big-wing' }, PART_EFFECTS.TOP_SPEED)).toBe(1);
    expect(effectOf({ roof: 'roof-box', spoiler: 'big-wing' }, PART_EFFECTS.GRIP)).toBe(1);
  });

  it('fits tint, headlights and tail lights on the Volvo, the Saab and the EPA-traktor, each on its own shelf', () => {
    for (const slot of [PART_SLOTS.TINT, PART_SLOTS.HEADLIGHTS, PART_SLOTS.TAIL_LIGHTS])
      expect(TYPES.filter(t => partsFor(t).some(s => s.slot === slot))).toEqual(['volvo', 'saab', 'epa']);
    expect([PART_SLOTS.HEADLIGHTS, PART_SLOTS.TAIL_LIGHTS].map(s => shelfFor(s)!.tab)).toEqual([
      PART_TABS.BODY,
      PART_TABS.BODY,
    ]);
  });

  it('fits neon on every type but the police car, in the special tab', () => {
    const neon = shelfFor(PART_SLOTS.NEON)!;
    expect(neon.tab).toBe(PART_TABS.SPECIAL);
    expect(TYPES.filter(t => neon.fits(t)).sort()).toEqual(['crosser', 'epa', 'saab', 'traktor', 'volvo']);
    expect(neon.options.map(o => [o.id, o.name])).toEqual([
      ['blue', 'Blått neon'],
      ['pink', 'Rosa neon'],
      ['green', 'Grönt neon'],
    ]);
  });

  it('fits a horn on every type that has one but the police car, in the special tab, priced', () => {
    const horn = shelfFor(PART_SLOTS.HORN)!;
    expect(horn.tab).toBe(PART_TABS.SPECIAL);
    expect(TYPES.filter(t => horn.fits(t)).sort()).toEqual(['epa', 'saab', 'traktor', 'volvo']);
    // the shelf's own list, held to the sound library's horns, which it can't import
    expect([...HORN_TYPES].sort()).toEqual(TYPES.filter(t => t !== 'polis' && typeHasHorn(t)).sort());
    expect(horn.options.map(o => [o.id, o.kr, o.raggar])).toEqual([
      ['cucaracha', 800, 3],
      ['cow', 350, 2],
    ]);
  });

  it('switches neon off and on again with N, and does nothing in a car without it', () => {
    const lit = { parts: { [PART_SLOTS.NEON]: NEON_IDS.GREEN }, neonOff: false };
    expect(flipNeon(lit)).toContain('Mörkt');
    expect(lit.neonOff).toBe(true);
    expect(flipNeon(lit)).toContain('lyser');
    expect(lit.neonOff).toBe(false);
    const plain = { parts: {}, neonOff: false };
    expect(flipNeon(plain)).toBeNull();
    expect(plain.neonOff).toBe(false);
    expect(flipNeon(null)).toBeNull();
  });

  it('prices rims by their finish', () => {
    const rims = shelfFor(PART_SLOTS.RIMS)!;
    expect(rims.options.map(o => [o.id, o.name, o.kr, o.raggar])).toEqual([
      ['chrome', 'Krom', 350, 2],
      ['gold', 'Guld', 500, 3],
      ['black', 'Svart', 250, 1],
    ]);
  });

  it('looks options and slots up', () => {
    expect(isPartSlot('rims')).toBe(true);
    expect(isPartSlot('fix')).toBe(false);
    expect(shelfFor('nope')).toBeUndefined();
    const rims = shelfFor('rims')!;
    expect(optionOf(rims, 'gold')?.name).toBe('Guld');
    expect(optionOf(rims, undefined)).toBeUndefined();
    expect(partOf({ parts: { rims: 'black' } }, 'rims')?.name).toBe('Svart');
    expect(partOf({ parts: {} }, 'rims')).toBeUndefined();
  });
});

// a shelf of its own, since no real part changes the numbers yet
const TURBO: PartShelf = {
  slot: PART_SLOTS.RIMS,
  label: 'Test',
  tab: PART_TABS.WORK,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '',
  stock: { name: 'Stock', help: '' },
  options: [
    {
      id: 'fast',
      name: 'Fast',
      help: '',
      kr: 1,
      raggar: 0,
      effects: { [PART_EFFECTS.TOP_SPEED]: 1.1, [PART_EFFECTS.GRIP]: 0.9 },
    },
    { id: 'plain', name: 'Plain', help: '', kr: 1, raggar: 0 },
  ],
  fits: () => true,
};

describe('part effects', () => {
  it('multiplies the numbers an option names, and leaves the rest', () => {
    const parts = { rims: 'fast' };
    expect(effectOf(parts, PART_EFFECTS.TOP_SPEED, [TURBO])).toBeCloseTo(1.1);
    expect(effectOf(parts, PART_EFFECTS.GRIP, [TURBO])).toBeCloseTo(0.9);
    expect(effectOf(parts, PART_EFFECTS.ACCEL, [TURBO])).toBe(1);
    expect(effectOf({ rims: 'plain' }, PART_EFFECTS.TOP_SPEED, [TURBO])).toBe(1);
    expect(effectOf({}, PART_EFFECTS.TOP_SPEED, [TURBO])).toBe(1);
    expect(effectOf(undefined, PART_EFFECTS.TOP_SPEED, [TURBO])).toBe(1);
  });

  it('changes nothing for the rims, which are for looks', () => {
    const car = { type: 'volvo', T: specFor('volvo'), mods: noMods(), limiterOff: false, parts: { rims: 'gold' } };
    const stock = { ...car, parts: {} };
    expect(topSpeedOf(car)).toBe(topSpeedOf(stock));
    expect(accelOf(car)).toBe(accelOf(stock));
    expect(gripShare(car.mods, car.parts)).toBe(gripShare(stock.mods));
    expect(damageShare(car.mods, car.parts)).toBe(damageShare(stock.mods));
  });

  it('fits the crosser alone with plastics, graphics, a start number and rims of its own', () => {
    const bike = [PART_SLOTS.BIKE_PLASTICS, PART_SLOTS.BIKE_GRAPHICS, PART_SLOTS.BIKE_NUMBER, PART_SLOTS.BIKE_RIMS];
    expect(partsFor('crosser').map(s => s.slot)).toEqual([
      PART_SLOTS.BRAKES,
      PART_SLOTS.BIKE_SUSPENSION,
      PART_SLOTS.SPROCKET,
      PART_SLOTS.BIKE_TYRES,
      PART_SLOTS.PIPE,
      PART_SLOTS.NEON,
      ...bike,
    ]); // brakes, its own performance parts, neon and its looks, in shelf order
    for (const t of TYPES.filter(t => t !== 'crosser'))
      for (const slot of bike) expect(partsFor(t).map(s => s.slot)).not.toContain(slot);
    expect(shelfFor(PART_SLOTS.BIKE_NUMBER)!.options.map(o => o.id)).toEqual([
      'nr-7',
      'nr-13',
      'nr-22',
      'nr-69',
      'nr-99',
    ]);
    for (const slot of bike) expect(shelfFor(slot)!.tab).toBe(PART_TABS.PAINT);
  });
});

describe('the body kit (#457)', () => {
  const SLOTS = [
    PART_SLOTS.FRONT_BUMPER,
    PART_SLOTS.REAR_BUMPER,
    PART_SLOTS.MOOSE_BAR,
    PART_SLOTS.SKIRTS,
    PART_SLOTS.DIFFUSER,
    PART_SLOTS.HOOD,
    PART_SLOTS.ARCHES,
  ];
  it('has a shelf for each kind of part, on the body tab, on the cars that have a kit and not the tractor or the police car', () => {
    for (const slot of SLOTS) {
      const shelf = shelfFor(slot)!;
      expect(shelf.tab).toBe(PART_TABS.BODY);
      expect(shelf.fits('volvo') && shelf.fits('saab') && shelf.fits('epa')).toBe(true);
      expect(shelf.fits('polis') || shelf.fits('traktor') || shelf.fits('crosser')).toBe(false);
    }
    expect(SLOTS.map(s => shelfFor(s)!.options.length)).toEqual([2, 2, 1, 2, 1, 2, 1]);
  });

  it('prices the parts in riksdaler like the rims, and changes no number of the car', () => {
    for (const slot of SLOTS) {
      for (const o of shelfFor(slot)!.options) {
        expect(o.kr).toBeGreaterThanOrEqual(150);
        expect(o.kr).toBeLessThanOrEqual(1200);
        expect(o.effects).toBeUndefined(); // the wide arches add no grip
        expect(o.roofRiseM).toBeUndefined();
      }
    }
    expect(effectOf({ arches: ARCHES.WIDE, hood: HOODS.MATT }, PART_EFFECTS.GRIP)).toBe(1);
  });
});

describe('the showcar extras (#465)', () => {
  it('colours the tyre smoke by option, one colour per option', async () => {
    const { SMOKE, SMOKE_COLOURS } = await import('#game/sim/parts/smoke');
    expect(SMOKE.options.map(o => o.id).sort()).toEqual(Object.keys(SMOKE_COLOURS).sort());
    expect(new Set(Object.values(SMOKE_COLOURS)).size).toBe(SMOKE.options.length);
  });

  it('fits the smoke and the engine light on the Volvo, the Saab and the EPA only, in the special tab', () => {
    for (const slot of [PART_SLOTS.SMOKE, PART_SLOTS.UNDERHOOD]) {
      expect(TYPES.filter(t => partsFor(t).some(s => s.slot === slot))).toEqual(['volvo', 'saab', 'epa']);
      expect(shelfFor(slot)?.tab).toBe(PART_TABS.SPECIAL);
    }
  });
});
