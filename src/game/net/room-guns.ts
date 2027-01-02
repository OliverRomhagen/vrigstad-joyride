// A player's own builds of their guns in a room (lab multiplayer): the ones they refitted at the gun bench, so the others
// draw their shots as that gun, with its noise, its puff and its streak, not as the gun as it comes. A build changes only
// at the bench, so it rides the snapshots as the toys' builds do (net/toys.ts BuildSender): the next few after a change,
// again every GUN_BUILDS_REFRESH_MS, and at once for someone new. A gun nobody refitted is its default, and isn't sent.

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
import { fitWeapon, WEAPONS } from '#game/sim/shots';
import type { WeaponId } from '#game/sim/weapon-id';
import { MAX_ROOM } from './relay-protocol';

/** A player's builds as they go out: one pair per gun they refitted, its id and its parts. */
export type SentGunBuilds = readonly (readonly [WeaponId, GunBuild])[];

/** ms between two sends of the builds when none changed: how long a player who just came in may wait for them. */
export const GUN_BUILDS_REFRESH_MS = 2000;
/** Snapshots in a row that carry the builds after they change: one or two may be lost. */
export const GUN_BUILDS_REPEATS = 3;
/**
 * The most builds fitted for one other player while they stay: more than the bench has guns to refit many times over.
 * Past it a new build of theirs is drawn as its gun as it comes, so one peer can't take the whole of FRIEND_ROWS_MAX.
 */
export const FRIEND_BUILDS_MAX = 64;
/**
 * The most rows fitted for the others in a visit, whoever sent them: a full room's FRIEND_BUILDS_MAX. fitWeapon keeps
 * every row it makes, and a player who reconnects comes back with a new id (each page, each relay connection), so only
 * a cap over everyone bounds what a peer sending new builds without end can make this game keep. Past it a build not
 * fitted yet is drawn as its gun as it comes.
 */
export const FRIEND_ROWS_MAX = MAX_ROOM * FRIEND_BUILDS_MAX;

const BUILT_GUNS: ReadonlySet<unknown> = new Set(Object.keys(GUN_BUILDS));
const oneOf = (values: object): ReadonlySet<unknown> => new Set(Object.values(values));
const BODIES = oneOf(GunBody),
  BARRELS = oneOf(GunBarrel),
  FEEDS = oneOf(GunFeed),
  POWERS = oneOf(GunPower),
  SIGHTS = oneOf(GunSight),
  UNDERS = oneOf(GunUnder),
  CHARMS = oneOf(GunCharm),
  MUZZLES = oneOf(GunMuzzle),
  AMMOS = oneOf(AmmoId);

/** `v` as a build, made anew field by field, when each part is one there is; null otherwise. */
function readBuild(v: unknown): GunBuild | null {
  if (typeof v !== 'object' || v === null) return null;
  const b = v as Record<string, unknown>;
  return BODIES.has(b.body) &&
    typeof b.gold === 'boolean' &&
    BARRELS.has(b.barrel) &&
    FEEDS.has(b.feed) &&
    POWERS.has(b.power) &&
    SIGHTS.has(b.sight) &&
    UNDERS.has(b.under) &&
    CHARMS.has(b.charm) &&
    MUZZLES.has(b.muzzle) &&
    AMMOS.has(b.ammo)
    ? ({
        body: b.body,
        gold: b.gold,
        barrel: b.barrel,
        feed: b.feed,
        power: b.power,
        sight: b.sight,
        under: b.under,
        charm: b.charm,
        muzzle: b.muzzle,
        ammo: b.ammo,
      } as GunBuild)
    : null;
}

/**
 * What another player sent as their builds, checked: one pair per gun built from parts, each gun once, each part one
 * there is. Null for anything else, the whole of it: a peer's builds are input from outside.
 */
export function readGunBuilds(v: unknown): Map<WeaponId, GunBuild> | null {
  if (!Array.isArray(v) || v.length > BUILT_GUNS.size) return null;
  const out = new Map<WeaponId, GunBuild>();
  for (const pair of v) {
    if (!Array.isArray(pair) || pair.length !== 2 || !BUILT_GUNS.has(pair[0]) || out.has(pair[0])) return null;
    const build = readBuild(pair[1]);
    if (!build) return null;
    out.set(pair[0] as WeaponId, build);
  }
  return out;
}

/** Which of this player's builds go out with a snapshot (GUN_BUILDS_REPEATS, GUN_BUILDS_REFRESH_MS). */
export class GunBuildSender {
  private key = '';
  private left = 0; // snapshots that still carry the builds
  private sentAt = Number.NEGATIVE_INFINITY;
  private sent: SentGunBuilds = [];

  /** sends the builds with the next GUN_BUILDS_REPEATS snapshots */
  refresh() {
    this.sentAt = Number.NEGATIVE_INFINITY;
  }

  /** The builds to send with the snapshot at `clock` (ms), or undefined when this one goes without them. */
  toSend(builds: ReadonlyMap<WeaponId, GunBuild>, clock: number): SentGunBuilds | undefined {
    if (!builds.size) return undefined; // nothing refitted yet; a build, once fitted, stays
    if (clock - this.sentAt >= GUN_BUILDS_REFRESH_MS) {
      this.sentAt = clock;
      this.left = GUN_BUILDS_REPEATS;
    }
    // 15 times a second over a handful of guns: cheap, and a build changed in place still counts
    let key = '';
    for (const [id, b] of builds) key += `${id}:${buildKey(b)};`;
    if (key !== this.key) {
      this.key = key;
      this.sent = [...builds].map(([id, b]) => [id, b] as const);
      this.left = GUN_BUILDS_REPEATS;
    }
    if (this.left <= 0) return undefined;
    this.left--;
    return this.sent;
  }
}

/**
 * The other players' builds, as they last sent them, each as the row it was fitted to once (fitWeapon, shots.ts gunAt),
 * and a player's builds go when they leave. At most FRIEND_BUILDS_MAX fitted for one player while they stay, and
 * FRIEND_ROWS_MAX for everyone in the visit.
 */
export class FriendGunBuilds {
  private readonly byPeer = new Map<string, Map<WeaponId, number>>();
  private readonly fittedByPeer = new Map<string, Set<string>>(); // `${id}:${buildKey}` of each build fitted for them
  private readonly rows = new Set<string>(); // the same, for everyone: the rows fitted for the others this visit

  /**
   * The builds `peer` sent with a snapshot newer than any before it (Session.snapshot, which knows a reload's from a
   * late one's). A build whose parts refuse to go together, or one past FRIEND_BUILDS_MAX or FRIEND_ROWS_MAX, is left
   * out, and that gun is drawn as it comes. Builds that don't read are dropped whole, and the last kept stay.
   */
  heard(peer: string, sent: unknown) {
    const builds = readGunBuilds(sent);
    if (!builds) return;
    let fitted = this.fittedByPeer.get(peer);
    if (!fitted) {
      fitted = new Set();
      this.fittedByPeer.set(peer, fitted);
    }
    const kept = new Map<WeaponId, number>();
    for (const [id, b] of builds) {
      const key = `${id}:${buildKey(b)}`;
      if (!fitted.has(key) && fitted.size >= FRIEND_BUILDS_MAX) continue;
      if (!this.rows.has(key) && this.rows.size >= FRIEND_ROWS_MAX) continue;
      const index = fitWeapon(id, b);
      if (index === null) continue;
      fitted.add(key);
      this.rows.add(key);
      kept.set(id, index);
    }
    this.byPeer.set(peer, kept);
  }

  /** The row (shots.ts gunAt) `peer`'s shots of `weapon` are drawn as: their build of it, else the gun as it comes. */
  weaponOf(peer: string, weapon: WeaponId): number {
    return this.byPeer.get(peer)?.get(weapon) ?? WEAPONS.findIndex(w => w.id === weapon);
  }

  /** forgets the builds of a player who left */
  forget(peer: string) {
    this.byPeer.delete(peer);
    this.fittedByPeer.delete(peer);
  }
}
