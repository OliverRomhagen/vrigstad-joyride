import { describe, expect, it } from 'vitest';
import { GUN_BUILDS, GunBarrel, GunBody, type GunBuild, GunSight } from '#game/sim/gun-builds';
import { fitWeapon, gunAt, shotsHome, WEAPONS, WeaponId } from '#game/sim/shots';

const shotgun = GUN_BUILDS[WeaponId.HAGELBOSSA] as GunBuild;
const standard = WEAPONS.findIndex(w => w.id === WeaponId.HAGELBOSSA);

describe('a player’s own build of a gun', () => {
  it('is the gun’s own row when it is the default build', () => {
    expect(fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun })).toBe(standard);
  });

  it('gets a row of its own past the weapons, made once, with its name and ammo rule kept', () => {
    const build = { ...shotgun, barrel: GunBarrel.LONG };
    const index = fitWeapon(WeaponId.HAGELBOSSA, build);
    expect(index).not.toBeNull();
    expect(index).toBeGreaterThanOrEqual(WEAPONS.length);
    expect(fitWeapon(WeaponId.HAGELBOSSA, { ...build })).toBe(index);
    const row = gunAt(index as number);
    expect(row.id).toBe(WeaponId.HAGELBOSSA);
    expect(row.name).toBe('Hagelbössa');
    // one blot where the double barrel fires eight, at the long barrel's speed
    expect(row.pellets).toBe(1);
    expect(row.speedMs).toBeGreaterThan(WEAPONS[standard].speedMs);
  });

  it('drops the two hands its gun needed when its own parts need one', () => {
    const index = fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun, body: GunBody.KIOSKEN, barrel: GunBarrel.SHORT });
    expect('twoHanded' in WEAPONS[standard]).toBe(true);
    expect('twoHanded' in gunAt(index as number)).toBe(false);
  });

  it('homes when its parts home', () => {
    const index = fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun, sight: GunSight.SUPER });
    expect(shotsHome(index as number)).toBe(true);
    expect(shotsHome(standard)).toBe(false);
  });

  it('is refused for a build whose parts don’t go together, and for a weapon not built from parts', () => {
    expect(fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun, barrel: GunBarrel.ROTARY })).toBeNull();
    expect(fitWeapon(WeaponId.GRANAT, shotgun)).toBeNull();
  });
});
