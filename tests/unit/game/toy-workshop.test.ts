import { describe, expect, it } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import {
  DEFAULT_BUILDS,
  TOY_PARTS,
  type ToyBuild,
  ToyMotion,
  type ToyPart,
  ToySlot,
  VARIANT_BUILDS,
} from '#game/sim/toy-parts';
import { specFor } from '#game/sim/vehicle-spec';
import { REFUSAL_TEXT, ToyShelf, ToyTab, ToyWorkshop } from '#game/toy-workshop';

const PLANE = { name: 'RC-plan', motion: ToyMotion.FLIES, build: DEFAULT_BUILDS.RC_PLANE, base: null },
  CAR = { name: 'RC-bil', motion: ToyMotion.ROLLS, build: DEFAULT_BUILDS.RC_CAR, base: specFor('rc') },
  HELI = { name: 'RC-helikopter', motion: ToyMotion.HOVERS, build: DEFAULT_BUILDS.RC_HELI, base: null };

// opened on `toy`, with what Prova puts on it caught in `applied`
function open(toy: typeof PLANE | typeof CAR | typeof HELI = PLANE, parts?: readonly ToyPart[]) {
  const shop = new ToyWorkshop({ parts }),
    applied: ToyBuild[] = [];
  shop.open(toy, b => {
    applied.push(b);
    return true;
  });
  return { shop, applied };
}

describe('toy workshop: the shelves', () => {
  it('opens on the ready-made builds that fly, the plane’s own first and fitted', () => {
    const { shop } = open();
    expect(shop.tab).toBe(ToyTab.BUILDS);
    expect(shop.choices().map(c => c.name)).toEqual(['Standard', 'Unarmed', 'Racer', 'Glider']);
    expect(shop.choices()[0]).toMatchObject({ picked: true, price: 'Fitted' });
    expect(shop.pickedName(ToyShelf.BUILDS)).toBe('Standard');
  });

  it('offers the car the fan buggy, and only chassis that roll', () => {
    const { shop } = open(CAR);
    expect(shop.choices().map(c => c.name)).toEqual(['Standard', 'Fan buggy']);
    shop.setTab(ToyTab.PARTS);
    expect(shop.shelf).toBe(ToyShelf.CHASSIS);
    expect(shop.choices().map(c => c.name)).toEqual(['Buggy']);
    shop.stepShelf(1);
    expect(shop.choices().map(c => c.name)).toEqual(['Can motor', 'Propeller', 'Racing propeller']);
  });

  it('marks what differs from the toy, and names parts that make no ready-made build its own', () => {
    const { shop } = open(CAR);
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.MOTOR);
    shop.pick(2); // the racing propeller
    expect(shop.changed(ToyShelf.MOTOR)).toBe(true);
    expect(shop.changed(ToyShelf.CHASSIS)).toBe(false);
    expect(shop.pickedName(ToyShelf.BUILDS)).toBe('Eget bygge');
  });
});

describe('toy workshop: the guns', () => {
  it('names the guns a ready-made build has in its row', () => {
    const { shop } = open();
    const [standard, unarmed, racer, glider] = shop.choices().map(c => c.help);
    expect(standard).toBe('Trainer · Propeller · 2 × Geggagevär');
    expect(unarmed).toBe('Trainer · Propeller');
    expect(racer).toContain('2 × Geggagevär');
    expect(glider).not.toContain('Geggagevär');
  });

  it('takes the guns off as a chassis with no mounts is picked, rather than refuse the build', () => {
    const { shop } = open();
    shop.setTab(ToyTab.PARTS);
    shop.pick(shop.choices().findIndex(c => c.name === 'Glider'));
    expect(shop.refusal).toBeNull();
    shop.close();
    expect(shop.tryOn()).toContain('Glider');
  });

  it('shows the unarmed trainer climbing faster and stalling slower than the armed one', () => {
    const { shop } = open();
    shop.pick(1); // Unarmed
    const [climb, glide] = shop.stats();
    expect(climb).toMatchObject({ label: 'Climb', better: true });
    expect(Number.parseFloat(climb!.to)).toBeGreaterThan(Number.parseFloat(climb!.from));
    expect(glide!.better).toBe(true);
  });
});

describe('toy workshop: the stats', () => {
  it('shows the glider gliding slower than the trainer, which is better', () => {
    const { shop } = open();
    shop.pick(3); // Glider
    const glide = shop.stats().find(s => s.label === 'Slowest glide')!;
    expect(Number.parseFloat(glide.to)).toBeLessThan(Number.parseFloat(glide.from));
    expect(glide.better).toBe(true);
  });

  it('shows the fan buggy’s lower top speed and pull, which are worse', () => {
    const { shop } = open(CAR);
    shop.pick(1);
    const [top, pull] = shop.stats();
    expect(top).toMatchObject({ label: 'Top speed', from: '54 km/h', better: false });
    expect(pull!.better).toBe(false);
  });
});

describe('toy workshop: Prova and refusals', () => {
  it('puts the build you tried on the toy only on Prova, after closing', () => {
    const { shop, applied } = open();
    shop.pick(2); // Racer
    shop.close();
    expect(applied).toEqual([]);
    expect(shop.tryOn()).toContain('Racer');
    expect(applied).toEqual([VARIANT_BUILDS.RACER.build]);
    expect(shop.tryOn()).toBeNull(); // once
  });

  it('says in words why a build can’t be made, and won’t try it', () => {
    const lead: ToyPart = {
      ...(TOY_PARTS.find(p => p.id === 'trainer') as ToyPart),
      id: 'lead',
      name: 'Lead',
      massKg: 3,
    };
    const { shop, applied } = open(PLANE, [...TOY_PARTS, lead]);
    shop.setTab(ToyTab.PARTS);
    shop.pick(shop.choices().findIndex(c => c.name === 'Lead'));
    expect(shop.refusal).toBe('too-heavy');
    expect(shop.line()).toBe(REFUSAL_TEXT['too-heavy']);
    expect(shop.stats().every(s => s.from === s.to)).toBe(true); // what the toy has, unchanged
    expect(shop.pickedName(ToyShelf.CHASSIS)).toBe('Lead'); // kept, so it can be fixed
    shop.close();
    expect(shop.tryOn()).toBeNull();
    expect(applied).toEqual([]);
    expect(DEFAULT_BUILDS.RC_PLANE[ToySlot.CHASSIS]).toBe('trainer');
  });
});

describe('toy workshop: the guns’ ammo', () => {
  it('shows an Ammo shelf under the parts while the build has guns, with what the guns fire', () => {
    const { shop } = open();
    shop.setTab(ToyTab.PARTS);
    expect(shop.shelves()).toEqual([
      ToyShelf.CHASSIS,
      ToyShelf.MOTOR,
      ToyShelf.LEFT_MOUNT,
      ToyShelf.RIGHT_MOUNT,
      ToyShelf.AMMO,
    ]);
    shop.setShelf(ToyShelf.AMMO);
    expect(shop.choices().map(c => c.name)).toEqual(['Gegga', 'Pang']); // no fotanglar, nor dans, which does nothing to a plane yet
    expect(shop.choices()[0]).toMatchObject({ picked: true, price: 'Fitted' });
    expect(shop.choices().every(c => c.swatch)).toBe(true);
  });

  it('carries the ammo picked in the build, through a ready-made build picked after, onto the toy', () => {
    const { shop, applied } = open();
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.AMMO);
    shop.pick(1); // Pang
    expect(shop.changed(ToyShelf.AMMO)).toBe(true);
    shop.setTab(ToyTab.BUILDS);
    shop.pick(2); // Racer, guns and all
    expect(shop.pickedName(ToyShelf.BUILDS)).toBe('Racer');
    shop.close();
    expect(shop.tryOn()).toContain('pang');
    expect(applied).toEqual([{ ...VARIANT_BUILDS.RACER.build, ammo: AmmoId.PANG }]);
  });

  it('keeps the stock toy with other ammo as one of yours, and says when it lasts only this visit', () => {
    for (const isSaved of [true, false]) {
      const kept: ToyBuild[] = [],
        shop = new ToyWorkshop({
          keepOwn: build => {
            kept.push(build);
            return { build: { name: 'Mitt bygge 1', build }, kept: isSaved };
          },
        });
      shop.open(PLANE, () => true);
      shop.setTab(ToyTab.PARTS);
      shop.setShelf(ToyShelf.AMMO);
      shop.pick(1); // Pang, on the stock plane's parts
      shop.close();
      expect(shop.tryOn()).toContain(isSaved ? 'Mitt bygge 1, kept,' : 'Mitt bygge 1, kept for this visit,');
      expect(kept).toEqual([{ ...DEFAULT_BUILDS.RC_PLANE, ammo: AmmoId.PANG }]);
    }
  });

  it('picks and names your own stock build with other ammo, not Standard with it', () => {
    const mine = { ...DEFAULT_BUILDS.RC_PLANE, ammo: AmmoId.PANG },
      shop = new ToyWorkshop({ ownBuilds: () => [{ name: 'Mitt bygge 1', build: mine }] });
    shop.open({ ...PLANE, build: mine }, () => true);
    const picked = shop.choices().filter(c => c.picked);
    expect(picked.map(c => c.name)).toEqual(['Mitt bygge 1']);
    expect(
      shop
        .choices()
        .filter(c => c.price === 'Fitted')
        .map(c => c.name),
    ).toEqual(['Mitt bygge 1']);
    expect(shop.pickedName(ToyShelf.BUILDS)).toBe('Mitt bygge 1');
    shop.close();
    expect(shop.tryOn()).toContain('Mitt bygge 1, pang.');
  });

  it('has no Ammo shelf for a build without guns, and drops the ammo with the guns', () => {
    const { shop } = open();
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.AMMO);
    shop.pick(1); // Pang
    shop.setShelf(ToyShelf.CHASSIS);
    shop.pick(shop.choices().findIndex(c => c.name === 'Glider')); // no mounts
    expect(shop.shelves()).toEqual([ToyShelf.CHASSIS, ToyShelf.MOTOR]);
    expect(shop.refusal).toBeNull();
    shop.close();
    expect(shop.tryOn()).not.toContain('pang');
  });
});

describe('toy workshop: the toy as you build it', () => {
  it('shows the build you try as you pick, a new object each pick, and nothing once closed', () => {
    const { shop } = open();
    expect(shop.shown).toEqual(DEFAULT_BUILDS.RC_PLANE);
    const before = shop.shown;
    shop.pick(3); // the glider
    expect(shop.shown).toEqual(VARIANT_BUILDS.GLIDER.build);
    expect(shop.shown).not.toBe(before);
    expect(shop.shown).toBe(shop.shown); // the same object between picks, so the meshes aren't rebuilt every frame
    shop.close();
    expect(shop.shown).toBeNull();
  });

  it('shows a motor you pick on the car before Prova', () => {
    const { shop, applied } = open(CAR);
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.MOTOR);
    shop.pick(1); // the propeller
    expect(shop.shown?.[ToySlot.MOTOR]).toBe('propeller');
    expect(applied).toEqual([]);
  });
});

describe('toy workshop: the helicopter’s pods', () => {
  it('opens on the hovering builds, its own first, with its climb and top speed', () => {
    const { shop } = open(HELI);
    expect(shop.choices().map(c => c.name)).toEqual(['Standard', 'Unarmed', 'Rocket pods']);
    expect(shop.stats().map(s => s.label)).toEqual(['Climb', 'Top speed', 'Ceiling', 'Weight']);
  });

  it('has a shelf for each pylon, with the pods and an empty one, and only on a chassis with pylons', () => {
    const { shop, applied } = open(HELI);
    shop.setTab(ToyTab.PARTS);
    expect(shop.shelves()).toContain(ToyShelf.LEFT_PYLON);
    shop.setShelf(ToyShelf.RIGHT_PYLON);
    const names = shop.choices().map(c => c.name);
    expect(names).toEqual(['Tom', 'Raketkapsel', 'Målsökarkapsel']);
    shop.pick(names.indexOf('Raketkapsel'));
    expect(shop.pickedName(ToyShelf.RIGHT_PYLON)).toBe('Raketkapsel');
    expect(shop.pickedName(ToyShelf.BUILDS)).toBe('Rocket pods');
    shop.setShelf(ToyShelf.LEFT_PYLON);
    shop.pick(0); // empty
    expect(shop.pickedName(ToyShelf.LEFT_PYLON)).toBe('Tom');
    expect(shop.refusal).toBeNull();
    shop.close();
    expect(shop.tryOn()).toContain('E to fly it');
    expect(applied[0][ToySlot.LEFT_PYLON]).toBeUndefined();
    expect(applied[0][ToySlot.RIGHT_PYLON]).toBe('rocket-pod');
    const plane = open(PLANE).shop;
    plane.setTab(ToyTab.PARTS);
    expect(plane.shelves()).not.toContain(ToyShelf.LEFT_PYLON);
  });

  it('keeps the Ammo shelf for pods with the guns taken off, as the pods fire the ammo too', () => {
    const { shop, applied } = open(HELI);
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.AMMO);
    shop.pick(1); // Pang
    for (const mount of [ToyShelf.LEFT_MOUNT, ToyShelf.RIGHT_MOUNT]) {
      shop.setShelf(mount);
      shop.pick(0); // empty
    }
    expect(shop.shelves()).toContain(ToyShelf.AMMO);
    shop.setShelf(ToyShelf.AMMO);
    expect(shop.choices().length).toBeGreaterThan(1);
    expect(shop.refusal).toBeNull();
    shop.close();
    shop.tryOn();
    expect(applied[0][ToySlot.LEFT_MOUNT]).toBeUndefined();
    expect(applied[0].ammo).toBe(AmmoId.PANG);
  });
});

describe('toy workshop: the gun mounts', () => {
  it('has a shelf for each mount, with the guns and an empty one, so an unarmed toy can be armed', () => {
    const { shop, applied } = open(HELI);
    shop.pick(shop.choices().findIndex(c => c.name === 'Unarmed'));
    shop.setTab(ToyTab.PARTS);
    expect(shop.shelves()).not.toContain(ToyShelf.AMMO); // no guns, no ammo
    shop.setShelf(ToyShelf.LEFT_MOUNT);
    const names = shop.choices().map(c => c.name);
    expect(names).toEqual(['Tom', 'Geggagevär']);
    expect(shop.pickedName(ToyShelf.LEFT_MOUNT)).toBe('Tom');
    shop.pick(names.indexOf('Geggagevär'));
    expect(shop.shelves()).toContain(ToyShelf.AMMO); // a gun now, and its ammo with it
    expect(shop.refusal).toBeNull();
    shop.close();
    shop.tryOn();
    expect(applied[0][ToySlot.LEFT_MOUNT]).toBe('gegga-gun');
    expect(applied[0][ToySlot.RIGHT_MOUNT]).toBeUndefined();
  });

  it('takes the guns off, and their ammo with the last of them', () => {
    const { shop, applied } = open();
    shop.setTab(ToyTab.PARTS);
    shop.setShelf(ToyShelf.AMMO);
    shop.pick(1); // Pang
    for (const mount of [ToyShelf.LEFT_MOUNT, ToyShelf.RIGHT_MOUNT]) {
      shop.setShelf(mount);
      shop.pick(0); // empty
    }
    expect(shop.shelves()).not.toContain(ToyShelf.AMMO);
    expect(shop.refusal).toBeNull();
    shop.close();
    shop.tryOn();
    expect(applied[0][ToySlot.LEFT_MOUNT]).toBeUndefined();
    expect(applied[0].ammo).toBeUndefined();
  });

  it('shows no mount shelves on a chassis without mounts', () => {
    const { shop } = open(CAR);
    shop.setTab(ToyTab.PARTS);
    expect(shop.shelves()).not.toContain(ToyShelf.LEFT_MOUNT);
  });
});
