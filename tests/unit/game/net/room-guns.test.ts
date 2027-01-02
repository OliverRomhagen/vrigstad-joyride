import { describe, expect, it } from 'vitest';
import {
  FRIEND_BUILDS_MAX,
  FRIEND_ROWS_MAX,
  FriendGunBuilds,
  GUN_BUILDS_REFRESH_MS,
  GUN_BUILDS_REPEATS,
  GunBuildSender,
  readGunBuilds,
} from '#game/net/room-guns';
import { AmmoId } from '#game/sim/ammo';
import {
  buildKey,
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunCharm,
  GunFeed,
  GunMuzzle,
  GunPower,
  GunSight,
  GunUnder,
} from '#game/sim/gun-builds';
import { fitWeapon, gunAt, WEAPONS, WeaponId } from '#game/sim/shots';

function standard(id: WeaponId): GunBuild {
  const b = GUN_BUILDS[id];
  if (!b) throw new Error(`${id} is built from parts`);
  return b;
}
const suppressed = (id: WeaponId): GunBuild => ({ ...standard(id), muzzle: GunMuzzle.SUPPRESSOR });
const rowOf = (id: WeaponId) => WEAPONS.findIndex(w => w.id === id);
// the guns built from parts
const BUILT = Object.keys(GUN_BUILDS) as WeaponId[];
const AMMOS = Object.values(AmmoId);

describe('readGunBuilds', () => {
  it('reads a peer’s builds anew, part by part', () => {
    const sent = JSON.parse(JSON.stringify([[WeaponId.ALGSTUDSARE, suppressed(WeaponId.ALGSTUDSARE)]]));
    sent[0][1].extra = 'left out';
    const read = readGunBuilds(sent);
    expect(read?.get(WeaponId.ALGSTUDSARE)).toEqual(suppressed(WeaponId.ALGSTUDSARE));
    expect(read?.get(WeaponId.ALGSTUDSARE)).not.toHaveProperty('extra');
  });

  it('refuses the whole of it for a part there isn’t, a gun not built from parts, a gun twice or too many', () => {
    const good = [WeaponId.HAGELBOSSA, standard(WeaponId.HAGELBOSSA)];
    expect(readGunBuilds([[WeaponId.HAGELBOSSA, { ...standard(WeaponId.HAGELBOSSA), muzzle: 'cannon' }]])).toBeNull();
    expect(readGunBuilds([good, [WeaponId.ENTRAHAKEN, standard(WeaponId.HAGELBOSSA)]])).toBeNull();
    expect(readGunBuilds([good, good])).toBeNull();
    expect(readGunBuilds(Array.from({ length: BUILT.length + 1 }, () => good))).toBeNull();
    expect(readGunBuilds({ 0: good })).toBeNull();
    expect(readGunBuilds([[WeaponId.HAGELBOSSA]])).toBeNull();
  });
});

describe('GunBuildSender', () => {
  const builds = new Map<WeaponId, GunBuild>([[WeaponId.ALGSTUDSARE, suppressed(WeaponId.ALGSTUDSARE)]]);

  it('sends nothing before a gun is refitted', () => {
    expect(new GunBuildSender().toSend(new Map(), 0)).toBeUndefined();
  });

  it('sends the builds with the next few snapshots, again after a change, and now and then', () => {
    const s = new GunBuildSender(),
      sentAt = (from: number, to: number, b = builds) => {
        const out: number[] = [];
        for (let t = from; t < to; t += 100) if (s.toSend(b, t)) out.push(t);
        return out;
      };
    expect(sentAt(0, GUN_BUILDS_REFRESH_MS)).toHaveLength(GUN_BUILDS_REPEATS);
    expect(sentAt(GUN_BUILDS_REFRESH_MS, 2 * GUN_BUILDS_REFRESH_MS)).toHaveLength(GUN_BUILDS_REPEATS);
    const changed = new Map([...builds, [WeaponId.HAGELBOSSA, standard(WeaponId.HAGELBOSSA)]]);
    const after = 2 * GUN_BUILDS_REFRESH_MS + 500;
    expect(s.toSend(changed, after)).toHaveLength(2);
    expect(sentAt(after + 100, after + 1000, changed)).toHaveLength(GUN_BUILDS_REPEATS - 1);
  });

  it('sends them at once after a refresh, for someone new', () => {
    const s = new GunBuildSender();
    for (let t = 0; t < 1000; t += 100) s.toSend(builds, t);
    expect(s.toSend(builds, 1000)).toBeUndefined();
    s.refresh();
    expect(s.toSend(builds, 1100)).toBeDefined();
  });
});

describe('FriendGunBuilds', () => {
  it('draws a friend’s gun as their build once it comes, and as it comes before and after they leave', () => {
    const f = new FriendGunBuilds();
    expect(f.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(rowOf(WeaponId.ALGSTUDSARE));
    f.heard('a', [[WeaponId.ALGSTUDSARE, suppressed(WeaponId.ALGSTUDSARE)]]);
    const row = f.weaponOf('a', WeaponId.ALGSTUDSARE);
    expect(row).toBeGreaterThanOrEqual(WEAPONS.length);
    expect(gunAt(row)).toMatchObject({ id: WeaponId.ALGSTUDSARE, suppressed: true });
    expect(f.weaponOf('b', WeaponId.ALGSTUDSARE)).toBe(rowOf(WeaponId.ALGSTUDSARE)); // another player's is theirs
    f.heard('a', 'not builds'); // dropped whole: the last kept stay
    expect(f.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(row);
    f.forget('a');
    expect(f.weaponOf('a', WeaponId.ALGSTUDSARE)).toBe(rowOf(WeaponId.ALGSTUDSARE));
  });

  // builds of the hagelbössa that fit, none its default: more than either cap needs
  function manyBuilds(): GunBuild[] {
    const base = standard(WeaponId.HAGELBOSSA),
      want = FRIEND_ROWS_MAX + FRIEND_BUILDS_MAX + 1,
      out: GunBuild[] = [];
    const slots: [keyof GunBuild, readonly unknown[]][] = [
      ['body', Object.values(GunBody)],
      ['barrel', Object.values(GunBarrel)],
      ['feed', Object.values(GunFeed)],
      ['power', Object.values(GunPower)],
      ['charm', Object.values(GunCharm)],
      ['sight', Object.values(GunSight)],
      ['under', Object.values(GunUnder)],
      ['ammo', AMMOS],
      ['gold', [false, true]],
    ];
    const walk = (k: number, b: GunBuild) => {
      if (out.length >= want) return;
      if (k === slots.length) {
        if (buildKey(b) !== buildKey(base) && fitWeapon(WeaponId.HAGELBOSSA, b) !== null) out.push(b);
        return;
      }
      const [slot, values] = slots[k];
      for (const v of values) walk(k + 1, { ...b, [slot]: v });
    };
    walk(0, base);
    return out;
  }
  const builds = manyBuilds();
  const kept = (f: FriendGunBuilds, peer: string, b: GunBuild) => {
    f.heard(peer, [[WeaponId.HAGELBOSSA, b]]);
    return f.weaponOf(peer, WeaponId.HAGELBOSSA) !== rowOf(WeaponId.HAGELBOSSA);
  };

  it('fits no more than FRIEND_BUILDS_MAX builds for one player while they stay', () => {
    const f = new FriendGunBuilds();
    expect(builds.length).toBeGreaterThan(FRIEND_ROWS_MAX + FRIEND_BUILDS_MAX);
    const fits = builds.slice(0, FRIEND_BUILDS_MAX + 8).filter(b => kept(f, 'a', b)).length;
    expect(fits).toBe(FRIEND_BUILDS_MAX);
    expect(kept(f, 'a', builds[0])).toBe(true); // one fitted before still is
  });

  it('fits no more than FRIEND_ROWS_MAX rows for everyone, however often a player comes back with a new id', () => {
    const f = new FriendGunBuilds();
    let fits = 0;
    builds.slice(0, FRIEND_ROWS_MAX + FRIEND_BUILDS_MAX).forEach((b, i) => {
      const peer = `a${Math.floor(i / FRIEND_BUILDS_MAX)}`; // a new id for each FRIEND_BUILDS_MAX
      if (kept(f, peer, b)) fits++;
      if (i % FRIEND_BUILDS_MAX === FRIEND_BUILDS_MAX - 1) f.forget(peer);
    });
    expect(fits).toBe(FRIEND_ROWS_MAX);
    expect(kept(f, 'new', builds[3])).toBe(true); // a row fitted before is shared
  });
});
