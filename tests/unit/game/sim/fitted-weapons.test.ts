import { describe, expect, it } from 'vitest';
import { GUN_BUILDS, GunBarrel, GunBody, type GunBuild, GunCharm, GunMuzzle, GunSight } from '#game/sim/gun-builds';
import { GUN_HEAT } from '#game/sim/gun-heat';
import { fitWeapon, gunAt, isLoudShot, shotsHome, WEAPONS, WeaponId, weaponIn } from '#game/sim/shots';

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

  it('keeps its gun’s id, which its heat is found by, so a refitted minigun still spins up and overheats', () => {
    const minigun = GUN_BUILDS[WeaponId.MINIGUN] as GunBuild,
      index = fitWeapon(WeaponId.MINIGUN, { ...minigun, charm: GunCharm.DUCK_CALL }) as number;
    expect(index).toBeGreaterThanOrEqual(WEAPONS.length);
    expect(GUN_HEAT[gunAt(index).id]).toBe(GUN_HEAT[WeaponId.MINIGUN]);
    expect(GUN_HEAT[WeaponId.MINIGUN]).toBeDefined();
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

  it('is the row a pick by its id finds once fitted, not the stock one', () => {
    const arsenal = WEAPONS.map((_w, i) => i);
    expect(weaponIn(arsenal, WeaponId.HAGELBOSSA)).toBe(standard);
    const index = fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun, barrel: GunBarrel.LONG }) as number;
    arsenal[standard] = index; // as fit puts it in place of the stock row
    expect(weaponIn(arsenal, WeaponId.HAGELBOSSA)).toBe(index);
    expect(gunAt(weaponIn(arsenal, WeaponId.HAGELBOSSA) as number).pellets).toBe(1);
    expect(weaponIn(arsenal.slice(0, standard), WeaponId.HAGELBOSSA)).toBeUndefined();
  });

  it('is quiet with a suppressor on its barrel, slower in flight and to fire again, without a streak', () => {
    const rifle = GUN_BUILDS[WeaponId.ALGSTUDSARE] as GunBuild,
      club = WEAPONS.findIndex(w => w.id === WeaponId.ALGSTUDSARE),
      quiet = gunAt(fitWeapon(WeaponId.ALGSTUDSARE, { ...rifle, muzzle: GunMuzzle.SUPPRESSOR }) as number);
    expect(isLoudShot(WEAPONS[club])).toBe(true);
    expect(isLoudShot(quiet)).toBe(false);
    expect(quiet.streakM).toBe(0);
    expect(quiet.speedMs).toBeLessThan(WEAPONS[club].speedMs);
    expect(quiet.coolS).toBeCloseTo(WEAPONS[club].coolS * 1.3);
    expect(quiet.coolS).toBe(WEAPONS.find(w => w.id === WeaponId.TYSTA_TORA)?.coolS); // Tora's beat comes from its parts
    // a pistol's short barrel takes one too
    const pistol = GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild;
    expect(
      isLoudShot(gunAt(fitWeapon(WeaponId.PICKADOLL, { ...pistol, muzzle: GunMuzzle.SUPPRESSOR }) as number)),
    ).toBe(false);
  });

  it('can’t have a suppressor on the double barrel', () => {
    expect(fitWeapon(WeaponId.HAGELBOSSA, { ...shotgun, muzzle: GunMuzzle.SUPPRESSOR })).toBeNull();
  });
});
