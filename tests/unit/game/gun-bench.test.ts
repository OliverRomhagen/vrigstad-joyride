import { describe, expect, it } from 'vitest';
import { BenchRefusal, BenchShelf, BenchTab, GunBench, OWN_BUILD_NAME, onBench, wholeBuild } from '#game/gun-bench';
import {
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunFeed,
  GunMuzzle,
  GunPower,
  GunSight,
} from '#game/sim/gun-builds';
import { gunStats } from '#game/sim/gun-stats';
import { WeaponId } from '#game/sim/shots';

const shotgun = GUN_BUILDS[WeaponId.HAGELBOSSA] as GunBuild;

function openBench() {
  const bench = new GunBench(),
    applied: GunBuild[] = [];
  bench.open({ weapon: WeaponId.HAGELBOSSA, name: 'Hagelbössa', build: shotgun }, b => {
    applied.push(b);
    return true;
  });
  return { bench, applied };
}
const pickNamed = (bench: GunBench, name: string) => {
  const i = bench.choices().findIndex(c => c.name === name);
  expect(i, name).toBeGreaterThanOrEqual(0);
  bench.pick(i);
};

describe('the gun bench', () => {
  it('opens on the gun as it is, on its ready-made builds', () => {
    const { bench } = openBench();
    expect(bench.tab).toBe(BenchTab.BUILDS);
    expect(bench.shown).toEqual(shotgun);
    expect(bench.refusal).toBeNull();
    expect(bench.choices().some(c => c.name === 'Ta isär')).toBe(false); // a tool on the screen, not a build
    expect(bench.apart).toBe(false);
    expect(bench.choices().some(c => c.name === 'Trimmaren')).toBe(true);
  });

  it('takes every part but the body off, and can’t be tried until barrel, feed and power are back', () => {
    const { bench } = openBench();
    bench.takeApart();
    expect(bench.apart).toBe(true);
    expect(bench.shown).toMatchObject({ body: GunBody.SMEDJAN, barrel: null, feed: null, power: null });
    expect(bench.missing).toBe(3);
    expect(bench.refusal).toBe(BenchRefusal.NO_BARREL);
    expect(bench.line()).toBe('Start with the barrel.');
    // it moves to the parts, on the barrel
    expect(bench.tab).toBe(BenchTab.PARTS);
    expect(bench.shelf).toBe(BenchShelf.BARREL);
    expect(bench.stats().every(s => s.to === '—')).toBe(true);
  });

  it('moves on to the next slot that’s off as each one is fitted, then can be tried', () => {
    const { bench, applied } = openBench();
    bench.takeApart();
    pickNamed(bench, 'Vent-rib barrel');
    expect(bench.shelf).toBe(BenchShelf.FEED);
    pickNamed(bench, 'Tube');
    expect(bench.shelf).toBe(BenchShelf.POWER);
    pickNamed(bench, 'Gas cartridge');
    expect(bench.missing).toBe(0);
    expect(bench.refusal).toBeNull();
    bench.close();
    expect(bench.tryOn()).toContain('Hagelbössa');
    expect(applied).toEqual([{ ...shotgun, barrel: GunBarrel.VENT_RIB }]);
  });

  it('puts a ready-made build together in one pick, and names it', () => {
    const { bench } = openBench();
    bench.takeApart();
    bench.setTab(BenchTab.BUILDS);
    pickNamed(bench, 'Trimmaren');
    expect(bench.shown).toMatchObject({ body: GunBody.EPA, barrel: GunBarrel.VENT_RIB, ammo: shotgun.ammo });
    expect(bench.pickedName(BenchShelf.BUILDS)).toBe('Trimmaren');
    bench.setTab(BenchTab.PARTS);
    bench.setShelf(BenchShelf.SIGHT);
    pickNamed(bench, 'Holo sight');
    expect(bench.pickedName(BenchShelf.BUILDS)).toBe(OWN_BUILD_NAME);
  });

  it('a new body keeps the parts on the gun', () => {
    const { bench } = openBench();
    bench.setTab(BenchTab.PARTS);
    bench.setShelf(BenchShelf.BODY);
    pickNamed(bench, 'Förrådet’s carbine');
    expect(bench.shown).toMatchObject({ body: GunBody.KARBIN, barrel: shotgun.barrel, feed: shotgun.feed });
  });

  it('closing leaves the gun as it came: Prova after Avbryt’s close does nothing once tried', () => {
    const { bench, applied } = openBench();
    bench.takeApart();
    bench.close();
    expect(bench.tryOn()).toBeNull();
    expect(applied).toEqual([]);
    expect(bench.shown).toBeNull();
  });

  it('every ready-made build, and every part on every body, makes a gun the rules accept', () => {
    const { bench } = openBench();
    for (const c of bench.choices()) {
      bench.pick(bench.choices().indexOf(c));
      const whole = wholeBuild(bench.shown!);
      expect(whole && gunStats(whole).refusal, c.name).toBeNull();
    }
    const bodies = [GunBody.KIOSKEN, GunBody.SKROTEN, GunBody.JAKTLAGET, GunBody.SMEDJAN, GunBody.EPA, GunBody.KARBIN];
    for (const body of bodies)
      for (const barrel of Object.values(GunBarrel).filter(b => b !== GunBarrel.ROTARY))
        for (const feed of Object.values(GunFeed).filter(f => f !== GunFeed.AMMO_CAN))
          for (const power of Object.values(GunPower))
            for (const sight of Object.values(GunSight))
              expect(gunStats({ ...shotgun, body, barrel, feed, power, sight }).refusal).toBeNull();
  });

  it('offers a legendary its own gold build back, but no other gun’s gold', () => {
    const gold = GUN_BUILDS[WeaponId.GULDARTPUFFRA] as GunBuild,
      applied: GunBuild[] = [],
      bench = new GunBench();
    bench.open({ weapon: WeaponId.GULDARTPUFFRA, name: 'Guldärtpuffran', build: gold }, b => {
      applied.push(b);
      return true;
    });
    pickNamed(bench, 'Trimmaren');
    expect(bench.shown).toMatchObject({ gold: false });
    pickNamed(bench, 'Guldärtpuffran as it comes');
    expect(bench.shown).toEqual(gold);
    bench.close();
    expect(bench.tryOn()).not.toBeNull();
    expect(applied).toEqual([gold]);
    // on another gun the Guldärtpuffran's build isn't offered: the bench can't lay its gold
    const { bench: other } = openBench();
    expect(other.choices().some(c => c.name.startsWith('Guldärtpuffran'))).toBe(false);
  });

  it('works on the guns built from parts, but not the minigun or a throwable', () => {
    expect(onBench(WeaponId.HAGELBOSSA)).toBe(true);
    expect(onBench(WeaponId.REPAN)).toBe(true);
    expect(onBench(WeaponId.MINIGUN)).toBe(false);
    expect(onBench(WeaponId.GRANAT)).toBe(false);
  });

  it('fits a suppressor on the muzzle shelf, refuses it on the double barrel, and takes it off with the rest', () => {
    const { bench } = openBench();
    bench.setTab(BenchTab.PARTS);
    expect(bench.shelves()).toContain(BenchShelf.MUZZLE);
    bench.setShelf(BenchShelf.MUZZLE);
    pickNamed(bench, 'Suppressor');
    expect(bench.shown?.muzzle).toBe(GunMuzzle.SUPPRESSOR);
    expect(bench.refusal).toBe(BenchRefusal.WONT_FIT); // the hagelbössa's double barrel
    bench.setShelf(BenchShelf.BARREL);
    pickNamed(bench, 'Vent-rib barrel');
    expect(bench.refusal).toBeNull();
    expect(bench.pickedName(BenchShelf.MUZZLE)).toBe('Suppressor');
    bench.takeApart();
    expect(bench.shown?.muzzle).toBe(GunMuzzle.NONE);
  });
});
