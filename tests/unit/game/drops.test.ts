import { describe, expect, it } from 'vitest';
import { Drops, type DropsDeps } from '#game/drops';
import { newWallet } from '#game/economy';
import { HP_MAX, newHealth, OSTKAKA_HP } from '#game/health';
import { INTERACTION_RANK, Interactions } from '#game/interactions';
import type { Npc } from '#game/pedestrians';
import { DROPS_MAX, DropKind, gunKeyOf, isLegendary, OSTKAKA_SPOTS, PASTORNS_BIBEL, weaponDrop } from '#game/sim/drops';
import { damageFighter, FIGHTER, newFighter, stepFighter, Team } from '#game/sim/fighter';
import { GUN_BUILDS, type GunBuild } from '#game/sim/gun-builds';
import { WeaponId } from '#game/sim/weapon-id';

const person = (x = 5, z = 5): Npc => ({ x, z, h: 0 }) as Npc;
// a roll that always drops: the first line of each table (money for a village person, an ostkaka for a Halmgubbe)
const always = () => 0;
const never = () => 0.999;

function setUp(rnd = always) {
  const said: string[] = [],
    owned = new Map<string, GunBuild | undefined>(), // the builds of the guns you have, lent or your own, by weapon
    lent = new Set<string>(), // those of them only lent you
    benched = new Map<string, GunBuild>(), // a bench build kept for a gun you don't hold, as Pickadoll's fitted keeps it
    armed: { n: Npc | null; gun: WeaponId } = { n: null, gun: WeaponId.HAGELBOSSA },
    bag = { ostkaka: 0, max: 2, lost: [] as string[] },
    round = { running: false, hearts: 0 };
  const g = {
    health: newHealth(),
    drawHealth: () => {},
    wallet: newWallet(),
    toast: (line: string) => said.push(line),
    groundAt: () => 0,
    player: { x: 100, z: 100, h: 0 },
    feetY: 0 as number,
    canTake: true as boolean,
    heartBack: () => {
      if (!round.running) return false;
      round.hearts++;
      return true;
    },
    yourGunKey: (w: string) => (owned.has(w) ? gunKeyOf(w, owned.get(w)) : null),
    yourBuild: (w: string) => owned.get(w) ?? benched.get(w),
    fitGun: (w: string, build: GunBuild) => {
      if (!owned.has(w)) return false;
      owned.set(w, build);
      return true;
    },
    isOnLoan: (w: string) => lent.has(w) && owned.has(w),
    keepLoaned: (w: string) => {
      lent.delete(w);
    },
    gunOf: (n: Npc) => (n === armed.n ? armed.gun : null),
    giveWeapon: (item: string) => {
      owned.set(item, benched.get(item) ?? GUN_BUILDS[item as WeaponId]);
    },
    roomForOstkaka: () => bag.ostkaka < bag.max,
    bagOstkaka: () => bag.ostkaka++,
    takeOstkaka: () => {
      if (!bag.ostkaka) return false;
      bag.ostkaka--;
      return true;
    },
    owns: (item: string) => bag.lost.includes(item),
    bagLost: (item: string) => bag.lost.push(item),
    nameOf: (item: string) => item,
    weaponIds: [WeaponId.PICKADOLL, WeaponId.HAGELBOSSA],
  } satisfies DropsDeps;
  const drops = new Drops(g, rnd);
  const walkTo = (x: number, z: number) => {
    g.player.x = x;
    g.player.z = z;
    drops.step(1 / 60);
  };
  return { g, drops, said, owned, lent, benched, bag, round, armed, walkTo };
}

describe('Drops: who drops what', () => {
  it('lets a village person drop only the first time you knock them out', () => {
    const { drops } = setUp();
    const n = person();
    drops.downedByYou(n);
    drops.downedByYou(n);
    expect(drops.list).toHaveLength(1);
    expect(drops.list[0].kind).toBe(DropKind.MONEY);
    expect(drops.list[0]).toMatchObject({ x: 5, z: 5 });
    expect(n.hasRolledDrop).toBe(true);
  });

  it('marks one who rolled nothing as done too', () => {
    const { drops } = setUp(never);
    const n = person();
    drops.downedByYou(n);
    expect(drops.list).toHaveLength(0);
    expect(n.hasRolledDrop).toBe(true);
  });

  it('lets a Halmgubbe drop each time you floor him, not when he is pushed over again while still utslagen', () => {
    const { drops } = setUp();
    const n = person();
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n);
    expect(drops.list.map(d => d.kind)).toEqual([DropKind.HEALTH]);
    stepFighter(n.fighter, 1);
    drops.downedByYou(n); // up from the ragdoll, still utslagen, and knocked over again
    expect(drops.list).toHaveLength(1);
    stepFighter(n.fighter, FIGHTER.UTSLAGEN_S);
    drops.step(FIGHTER.UTSLAGEN_S); // whole again
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n);
    expect(drops.list).toHaveLength(2);
  });

  it('drops once for one floor-down, however often it is told in that step', () => {
    const { drops, armed } = setUp(never);
    const n = person();
    armed.n = n;
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n);
    drops.downedByYou(n);
    expect(drops.list).toHaveLength(1);
  });

  it('lets a Halmgubbe who holds a gun always drop it, once each floor-down, with the roll on top', () => {
    const { drops, armed } = setUp(never);
    const n = person();
    armed.n = n;
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n);
    stepFighter(n.fighter, 1);
    drops.downedByYou(n); // pushed over again while still utslagen: the same floor-down, no second gun
    expect(drops.list.map(d => [d.kind, d.item])).toEqual([[DropKind.WEAPON, WeaponId.HAGELBOSSA]]);
    expect(drops.list[0].gunKey).toBe(gunKeyOf(WeaponId.HAGELBOSSA, GUN_BUILDS[WeaponId.HAGELBOSSA]));
    stepFighter(n.fighter, FIGHTER.UTSLAGEN_S);
    drops.step(FIGHTER.UTSLAGEN_S);
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n); // he kept his gun, and drops it again
    expect(drops.list.filter(d => d.kind === DropKind.WEAPON)).toHaveLength(2);
  });
});

describe('Drops: walking over them', () => {
  it('heals with an ostkaka, and leaves it lying at full health, saying so once', () => {
    const { g, drops, said, walkTo } = setUp();
    drops.dropAhead('ostkaka');
    const { x, z } = drops.list[0];
    walkTo(x, z);
    walkTo(x, z);
    expect(drops.list).toHaveLength(1);
    expect(said).toHaveLength(1); // once, though you stood on it two steps
    g.health.hp = 30;
    walkTo(x + 5, z); // stepped off
    walkTo(x, z);
    expect(drops.list).toHaveLength(0);
    expect(g.health.hp).toBe(30 + OSTKAKA_HP);
  });

  it('gives back a heart in an arena round instead', () => {
    const { g, drops, round, walkTo } = setUp();
    round.running = true;
    g.health.hp = 40;
    drops.dropAhead('ostkaka');
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(round.hearts).toBe(1);
    expect(g.health.hp).toBe(40); // the arena's heartBack heals, not the drop
  });

  it('puts money in your wallet', () => {
    const { g, drops, walkTo } = setUp();
    const before = g.wallet.kr;
    drops.dropAhead('money', 70);
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(g.wallet.kr).toBe(before + 70);
    expect(drops.list).toHaveLength(0);
  });

  it('puts a lost thing in your bag, and leaves a second one lying while you carry it, saying so once', () => {
    const { drops, bag, said, walkTo } = setUp();
    drops.dropAhead('bibel');
    expect(drops.list[0]).toMatchObject({ kind: DropKind.LOST, item: PASTORNS_BIBEL.id });
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(bag.lost).toEqual([PASTORNS_BIBEL.id]);
    expect(drops.list).toHaveLength(0);
    drops.dropAhead('bibel');
    walkTo(drops.list[0].x, drops.list[0].z);
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(bag.lost).toHaveLength(1);
    expect(drops.list).toHaveLength(1);
    expect(said.filter(l => l.includes('already'))).toHaveLength(1);
  });

  it('gives you a gun, and leaves the exact same gun lying once you own it, saying so once', () => {
    const { drops, owned, said, walkTo } = setUp();
    drops.dropAhead(WeaponId.PICKADOLL);
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(owned.has(WeaponId.PICKADOLL)).toBe(true);
    drops.dropAhead(WeaponId.PICKADOLL);
    const { x, z } = drops.list[0];
    walkTo(x, z);
    walkTo(x, z);
    expect(drops.list).toHaveLength(1);
    expect(said.at(-1)).toContain('this');
    expect(said).toHaveLength(2);
  });

  describe('another build of a gun you own', () => {
    // your own build, off the bench: the default Pickadoll with gold leaf
    const yours = { ...(GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild), gold: true };
    const standOnOther = () => {
      const t = setUp();
      t.owned.set(WeaponId.PICKADOLL, yours);
      t.drops.dropAhead(WeaponId.PICKADOLL); // the default build
      t.walkTo(t.drops.list[0].x, t.drops.list[0].z);
      return t;
    };

    it('leaves it lying, silent, with E offering the swap', () => {
      const { drops, owned, said } = standOnOther();
      expect(drops.list).toHaveLength(1);
      expect(owned.get(WeaponId.PICKADOLL)).toBe(yours);
      expect(said).toHaveLength(0);
      expect(drops.swapInteraction.offer()).toMatchObject({ run: 'swap-gun' });
    });

    it('swaps it for yours, which lies in its place in its own glow: both builds kept, none doubled', () => {
      const { drops, owned } = standOnOther();
      const [lying] = drops.list;
      expect(drops.swapGun()).toEqual(expect.any(String));
      expect(owned.get(WeaponId.PICKADOLL)).toBe(GUN_BUILDS[WeaponId.PICKADOLL]);
      expect(drops.list).toHaveLength(1);
      expect(drops.list[0]).toMatchObject({ x: lying.x, z: lying.z, build: yours, ageS: 0 });
      expect(drops.list[0].gunKey).toBe(gunKeyOf(WeaponId.PICKADOLL, yours));
      expect(isLegendary(drops.list[0])).toBe(true); // yours had gold leaf: it glows gold
    });

    it('swaps back, and takes nothing on walking while standing there', () => {
      const { drops, owned, said, walkTo } = standOnOther();
      drops.swapGun();
      walkTo(drops.list[0].x, drops.list[0].z);
      expect(drops.list).toHaveLength(1);
      expect(said).toHaveLength(1);
      expect(drops.swapGun()).toEqual(expect.any(String));
      expect(said).toHaveLength(2); // a line for each swap, none for standing there
      expect(owned.get(WeaponId.PICKADOLL)).toBe(yours);
      expect(drops.list[0].build).toBe(GUN_BUILDS[WeaponId.PICKADOLL]);
    });

    it('offers no swap, and refuses one, off it, in a car, or at the same build', () => {
      const { g, drops, owned } = standOnOther();
      g.canTake = false;
      expect(drops.swapInteraction.offer()).toBeNull();
      expect(drops.swapGun()).toMatchObject({ ok: false });
      g.canTake = true;
      owned.set(WeaponId.PICKADOLL, GUN_BUILDS[WeaponId.PICKADOLL]);
      expect(drops.swapInteraction.offer()).toBeNull();
      g.player.x += 5;
      owned.set(WeaponId.PICKADOLL, yours);
      expect(drops.swapInteraction.offer()).toBeNull();
      expect(drops.list).toHaveLength(1);
    });

    it('keeps the gun you swapped away: it doesn’t age, go with the arena’s grounds, or make room for new drops', () => {
      const { drops, walkTo } = standOnOther();
      drops.swapGun();
      const [yoursLying] = drops.list;
      expect(yoursLying.isKept).toBe(true);
      walkTo(500, 500); // off it, and well past its life
      for (let i = 0; i < 40 * 60; i++) drops.step(1 / 60);
      drops.clear(); // the arena's grounds laid anew
      for (let i = 0; i < DROPS_MAX; i++) drops.dropAhead('money');
      expect(drops.list).toContain(yoursLying);
      expect(drops.list.filter(d => !d.isKept)).toHaveLength(DROPS_MAX - 1);
    });

    it('leaves both as they were when the build won’t fit', () => {
      const { g, drops, owned } = standOnOther();
      g.fitGun = () => false;
      expect(drops.swapGun()).toMatchObject({ ok: false });
      expect(owned.get(WeaponId.PICKADOLL)).toBe(yours);
      expect(drops.list[0].build).toBe(GUN_BUILDS[WeaponId.PICKADOLL]);
    });
  });

  it('gives you a gun as the build it was dropped as, not your default', () => {
    const { drops, owned, walkTo } = setUp();
    const gilded = { ...(GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild), gold: true };
    drops.list.push({ ...weaponDrop(WeaponId.PICKADOLL, gilded), x: 0, y: 0, z: 0, ageS: 0, isKept: false });
    walkTo(0, 0);
    expect(drops.list).toHaveLength(0);
    expect(owned.get(WeaponId.PICKADOLL)).toBe(gilded);
  });

  describe('a bench build of yours that the drop would replace', () => {
    // made at the gun bench on a gun you were lent: the default Hagelbössa with gold leaf
    const bench = { ...(GUN_BUILDS[WeaponId.HAGELBOSSA] as GunBuild), gold: true };
    const benchKey = gunKeyOf(WeaponId.HAGELBOSSA, bench);

    it('lays it where the drop lay, kept, when you walk over the default of a gun you don’t hold', () => {
      const { drops, owned, benched, said, walkTo } = setUp();
      benched.set(WeaponId.HAGELBOSSA, bench); // the loan went back, the build stayed
      drops.list.push({ ...weaponDrop(WeaponId.HAGELBOSSA), x: 0, y: 0, z: 0, ageS: 0, isKept: false });
      walkTo(0, 0);
      expect(owned.get(WeaponId.HAGELBOSSA)).toBe(GUN_BUILDS[WeaponId.HAGELBOSSA]); // as it was dropped
      expect(drops.list).toHaveLength(1);
      expect(drops.list[0]).toMatchObject({ gunKey: benchKey, build: bench, isKept: true, x: 0, z: 0 });
      expect(said).toHaveLength(1);
      expect(drops.swapInteraction.offer()).toMatchObject({ run: 'swap-gun' }); // and E swaps back to it
      drops.swapGun();
      expect(owned.get(WeaponId.HAGELBOSSA)).toBe(bench);
    });

    it('lays it too while the gun is still on loan', () => {
      const { drops, owned, lent, walkTo } = setUp();
      owned.set(WeaponId.HAGELBOSSA, bench);
      lent.add(WeaponId.HAGELBOSSA);
      drops.list.push({ ...weaponDrop(WeaponId.HAGELBOSSA), x: 0, y: 0, z: 0, ageS: 0, isKept: false });
      walkTo(0, 0);
      expect(lent.size).toBe(0);
      expect(owned.get(WeaponId.HAGELBOSSA)).toBe(GUN_BUILDS[WeaponId.HAGELBOSSA]);
      expect(drops.list).toEqual([expect.objectContaining({ gunKey: benchKey, isKept: true })]);
    });

    it('lays nothing when the build you had was the default', () => {
      const { drops, owned, walkTo } = setUp();
      const gilded = { ...(GUN_BUILDS[WeaponId.HAGELBOSSA] as GunBuild), gold: true };
      drops.list.push({ ...weaponDrop(WeaponId.HAGELBOSSA, gilded), x: 0, y: 0, z: 0, ageS: 0, isKept: false });
      walkTo(0, 0);
      expect(owned.get(WeaponId.HAGELBOSSA)).toBe(gilded);
      expect(drops.list).toHaveLength(0);
    });
  });

  describe('a gun you’re only lent', () => {
    it('lets you keep the lent one, walking over the same gun: no second one, no swap', () => {
      const { drops, owned, lent, walkTo } = setUp();
      owned.set(WeaponId.PICKADOLL, GUN_BUILDS[WeaponId.PICKADOLL]);
      lent.add(WeaponId.PICKADOLL);
      drops.dropAhead(WeaponId.PICKADOLL);
      walkTo(drops.list[0].x, drops.list[0].z);
      expect(drops.list).toHaveLength(0);
      expect(lent.has(WeaponId.PICKADOLL)).toBe(false); // yours now: the loan won't take it back
      expect(owned.get(WeaponId.PICKADOLL)).toBe(GUN_BUILDS[WeaponId.PICKADOLL]);
    });

    it('keeps it as the other build, offering no swap and laying nothing for the loan’s build', () => {
      const { drops, owned, lent, walkTo } = setUp();
      const gilded = { ...(GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild), gold: true };
      owned.set(WeaponId.PICKADOLL, GUN_BUILDS[WeaponId.PICKADOLL]);
      lent.add(WeaponId.PICKADOLL);
      drops.list.push({ ...weaponDrop(WeaponId.PICKADOLL, gilded), x: 0, y: 0, z: 0, ageS: 0, isKept: false });
      expect(drops.swapInteraction.offer()).toBeNull();
      walkTo(0, 0);
      expect(drops.list).toHaveLength(0);
      expect(owned.get(WeaponId.PICKADOLL)).toBe(gilded);
      expect(lent.size).toBe(0);
    });
  });

  it('offers the swap before the arena’s Play again, which a round’s end offers where its guns lie', () => {
    const { drops, owned, walkTo } = setUp();
    owned.set(WeaponId.PICKADOLL, { ...(GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild), gold: true });
    drops.dropAhead(WeaponId.PICKADOLL);
    walkTo(drops.list[0].x, drops.list[0].z);
    const list = new Interactions({ canReach: () => true });
    list.add({
      rank: INTERACTION_RANK.ARENA_AGAIN,
      reaches: true,
      offer: () => ({ label: 'Play again', run: 'arena setup' }),
    });
    list.add(drops.swapInteraction);
    expect(list.top?.run).toBe('swap-gun');
  });

  it('takes a refused ostkaka once you can, without saying no again', () => {
    const { g, drops, said, walkTo } = setUp();
    drops.dropAhead('ostkaka');
    const { x, z } = drops.list[0];
    walkTo(x, z);
    walkTo(x, z);
    expect(said).toHaveLength(1);
    g.health.hp = 50; // hurt while standing on it
    walkTo(x, z);
    expect(drops.list).toHaveLength(0);
    expect(g.health.hp).toBe(50 + OSTKAKA_HP);
  });

  it('doesn’t let a refused drop hide a placed ostkaka under it', () => {
    const { drops, bag, walkTo } = setUp();
    const [spot] = OSTKAKA_SPOTS;
    drops.list.push({
      kind: DropKind.HEALTH,
      item: 'ostkaka',
      kr: 0,
      gunKey: '',
      build: undefined,
      x: spot.x,
      y: 0,
      z: spot.z,
      ageS: 0,
      isKept: false,
    });
    walkTo(spot.x, spot.z); // full health: the dropped one stays
    expect(drops.list).toHaveLength(1);
    expect(bag.ostkaka).toBe(1);
  });

  it('takes nothing from a roof over it', () => {
    const { g, drops, walkTo } = setUp();
    drops.dropAhead('money');
    g.feetY = 4;
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(drops.list).toHaveLength(1);
  });

  it('drops no gun you can’t have', () => {
    const { drops, armed } = setUp(never);
    const n = person();
    armed.n = n;
    armed.gun = WeaponId.TYSTA_TORA; // not among weaponIds: another character's own
    n.fighter = newFighter(Team.TARGETS, FIGHTER.DUMMY_HP);
    damageFighter(n.fighter, FIGHTER.DUMMY_HP);
    drops.downedByYou(n);
    expect(drops.list).toHaveLength(0);
  });

  it('refuses an amount for anything but money in `drop`', () => {
    const { drops } = setUp();
    expect(drops.dropAhead('ostkaka', 80)).toMatchObject({ ok: false });
    expect(drops.list).toHaveLength(0);
  });

  it('takes nothing while you drive', () => {
    const { g, drops, walkTo } = setUp();
    drops.dropAhead('money');
    g.canTake = false;
    walkTo(drops.list[0].x, drops.list[0].z);
    expect(drops.list).toHaveLength(1);
  });

  it('lays drops from `drop` side by side, not on top of each other', () => {
    const { drops } = setUp();
    drops.dropAhead('ostkaka');
    drops.dropAhead('money');
    const [a, b] = drops.list;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.9);
  });
});

describe('Drops: the ostkaka set out in the village', () => {
  it('puts one in your bag once, and doesn’t heal', () => {
    const { g, drops, bag, walkTo } = setUp();
    g.health.hp = 30;
    const [spot] = OSTKAKA_SPOTS;
    walkTo(spot.x, spot.z);
    expect(bag.ostkaka).toBe(1);
    expect(g.health.hp).toBe(30);
    expect(drops.placed).toHaveLength(OSTKAKA_SPOTS.length - 1);
    walkTo(spot.x + 5, spot.z);
    walkTo(spot.x, spot.z);
    expect(bag.ostkaka).toBe(1);
  });

  it('leaves it lying when your bag is full', () => {
    const { drops, bag, said, walkTo } = setUp();
    bag.ostkaka = bag.max;
    const [spot] = OSTKAKA_SPOTS;
    walkTo(spot.x, spot.z);
    expect(drops.placed).toHaveLength(OSTKAKA_SPOTS.length);
    expect(said).toHaveLength(1);
  });

  it('never ages them away', () => {
    const { drops } = setUp();
    for (let i = 0; i < 100; i++) drops.step(1);
    expect(drops.placed).toHaveLength(OSTKAKA_SPOTS.length);
    expect(HP_MAX).toBeGreaterThan(OSTKAKA_HP);
  });
});

describe('Drops: eating an ostkaka from your bag (#2819)', () => {
  it('gives the health one off the ground does, and takes one from the bag', () => {
    const { g, drops, bag, said } = setUp();
    g.health.hp = 20;
    bag.ostkaka = 2;
    drops.eatOstkaka();
    expect([g.health.hp, bag.ostkaka]).toEqual([20 + OSTKAKA_HP, 1]);
    expect(said).toHaveLength(1);
  });

  it('is refused at full health, and the slice stays in the bag', () => {
    const { drops, bag } = setUp();
    bag.ostkaka = 1;
    expect(drops.eatOstkaka()).toMatchObject({ ok: false, code: 'full-health' });
    expect(bag.ostkaka).toBe(1);
  });

  it('is refused with none in the bag', () => {
    const { g, drops } = setUp();
    g.health.hp = 20;
    expect(drops.eatOstkaka()).toMatchObject({ ok: false, code: 'no-ostkaka' });
    expect(g.health.hp).toBe(20);
  });

  it('is refused while you lie at no health, as in the arena, and the slice stays', () => {
    const { g, drops, bag } = setUp();
    g.health.hp = 0;
    bag.ostkaka = 1;
    expect(drops.eatOstkaka()).toMatchObject({ ok: false, code: 'down' });
    expect([g.health.hp, bag.ostkaka]).toEqual([0, 1]);
  });

  it('gives a lost heart back in an arena round', () => {
    const { g, drops, bag, round } = setUp();
    g.health.hp = 20;
    bag.ostkaka = 1;
    round.running = true;
    drops.eatOstkaka();
    expect([round.hearts, g.health.hp, bag.ostkaka]).toEqual([1, 20, 0]);
  });
});
