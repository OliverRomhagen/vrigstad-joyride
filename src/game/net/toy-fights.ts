// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): planes shooting each other. The shooter
// sees its own shots pass another player's plane as it draws it, and counts them: a running total per victim, which
// rides its plane in every snapshot (net/toys.ts, HitsOn), so no hit needs a message of its own, and a lost or late
// snapshot loses none and repeats none. The plane's owner checks the totals against what it sees, and takes the hits
// it hadn't taken yet on its own plane (sim/toy-hits.ts), which only its owner flies. Shot down, its snapshots say by
// whom while it is down, and the shooter is told when the plane as drawn goes down. No three.js or DOM here.
import { AMMOS, type Ammo, type AmmoId } from '#game/sim/ammo';
import { RC_PLANE } from '#game/sim/rc-plane';
import { buildToy, type GunPart, type ToyBuild, type ToyNumbers } from '#game/sim/toy-parts';
import { hash01 } from '#world/random';
import type { HitsOn, ToyPlaneState } from './toys';

/** ms a victim stays in a shooter's snapshots after its last hit: long enough for a lost snapshot or two to be made up */
export const HITS_KEPT_MS = 2000;
/** a running total a peer may send at most: far past any fight, so a total never wraps */
const MAX_HITS_TOTAL = 1e9;
/** m a toy gun's shot can land a hit at: at 45 m/s it takes 0.9 s to fly 40 m, dropping 4 m under its aim */
const GUN_REACH_M = 40;
/** m/s the trainer flies at, flat out: √(thrust / drag) */
const PLANE_TOP_MS = Math.sqrt(RC_PLANE.THRUST_MS2 / RC_PLANE.DRAG_PER_M);
/**
 * s each player's plane is drawn behind where it is, on the other's screen: INTERP_DELAY_MS (0.12 s), a link's delay
 * (about 0.2 s through the relay) and up to a snapshot's period (0.07 s) before the total goes out, rounded up
 */
const HIT_LAG_S = 0.45;
/**
 * m between the two planes, as the owner has them (its own where it is, the shooter's as drawn), past which a shooter's
 * hits aren't taken: the gun's reach, and as far again as both planes can fly flat out while each is drawn behind
 * where it is on the other's screen. About 55 m
 */
export const HIT_RANGE_M = GUN_REACH_M + 2 * PLANE_TOP_MS * HIT_LAG_S;
/**
 * rad off the nose of the shooter as drawn here that the owner's plane may be for its hits to be taken. The guns fire
 * straight ahead, so it is all slack for the shooter turning while it is drawn behind: the owner compares its own plane
 * now with the shooter as it was INTERP_DELAY_MS and a link's delay ago, which aimed at this plane as it was as long
 * again before. In the tightest turn a trainer flies, full bank just above its stall (about 1.8 rad/s), a fair hit
 * from a few metres behind is up to 45° off at 0.2 s through the relay and 52° at 0.25 s; 55° takes both
 */
export const HIT_CONE_RAD = (55 * Math.PI) / 180;
/**
 * ms after this player's last hit on a plane that its going down is still theirs to hear of: a peer's word that this
 * player shot it down (`downedBy`) is taken only then, so a forged one shows nothing
 */
export const DOWN_CREDIT_MS = 4000;
/** hits a shooter may land past the rise in its shots counter: a shot counted in a snapshot that was lost or late */
export const SHOTS_SLACK = 4;
/** m above the ground that a plane counts as flying: a shooter's on its wheels can't have hit anything */
const FLYING_M = 0.3;

const AMMO_IDS: readonly string[] = AMMOS.map(a => a.id);
const isStr = (v: unknown) => typeof v === 'string' && v.length < 80;

/** Whether the totals a peer sends are whole: an object of no more victims than a room holds, each a count and an ammo. */
export const isHitsOn = (v: unknown, maxEntries: number): v is HitsOn => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const entries = Object.entries(v);
  return (
    entries.length <= maxEntries &&
    entries.every(
      ([to, t]) =>
        isStr(to) && !!t && Number.isInteger(t.n) && t.n >= 0 && t.n <= MAX_HITS_TOTAL && AMMO_IDS.includes(t.ammo),
    )
  );
};

/**
 * Hits a second the owner takes from a shooter at most: every shot of its guns landing, ceil(guns / cooldown), 14 for a
 * pair of gegga guns. Never reached in a fair fight: a cap against a peer that says more than its guns can fire.
 */
export const maxHitsPerS = (n: Pick<ToyNumbers, 'guns'>) =>
  n.guns.length ? Math.ceil(n.guns.length / n.guns[0].gun.coolS) : 0;

/** What the fights read from the rest of the game. */
export interface ToyFightsDeps {
  me: string;
  /** this player's own plane, as it is sent; null without toys */
  plane(): Readonly<ToyPlaneState> | null;
  /**
   * takes `hits` hits on this player's plane from a gun `gun` firing `ammo`, its damage only when `damages`; returns
   * whether they shot it down
   */
  struck(ammo: Ammo, gun: Pick<GunPart, 'sizeK' | 'damage'>, hits: number, seed: number, damages: boolean): boolean;
  /** whether the room's rule lets hits do damage (ToyHits.DAMAGE) */
  damages(): boolean;
  /** the stand of the player `id`'s toys, which names them until players have names; null when not seen */
  seatOf(id: string): number | null;
  /** tells this player what happened in a fight */
  toast(line: string): void;
}

/** A shooter's running total on one victim, the ammo of its last hit, and when that was (ms, this clock). */
type Total = { n: number; ammo: AmmoId; at: number };

/**
 * What the owner has seen of a shooter: the total of its hits on this player's plane, its shots counter, the hits its
 * shots still allow (the counter's rise, and SHOTS_SLACK), and a bucket of hits refilled at maxHitsPerS, as of `at`.
 */
type Seen = { n: number; shots: number; owed: number; tokens: number; at: number };

/** This player's side of the fights: the hits it saw its shots land, and those it takes on its own plane. */
export class ToyFights {
  private readonly g: ToyFightsDeps;
  private readonly totals = new Map<string, Total>(); // as the shooter: by victim
  private readonly seen = new Map<string, Seen>(); // as the owner: by shooter
  private readonly downSeen = new Set<string>(); // the players whose plane is drawn shot down here, told once a down
  private downer: string | undefined; // who shot this player's plane down, while it is down
  private struckN = 0; // hits taken so far, for each one's roll

  constructor(g: ToyFightsDeps) {
    this.g = g;
  }

  /**
   * A shot of this player's plane hit the plane of `to`, as drawn here: one more on their total. Refused (false) once this
   * player's own plane is shot down, or gone: its shots still in the air hit nobody then.
   */
  shot(to: string, ammo: AmmoId, clock: number): boolean {
    const mine = this.g.plane();
    if (!mine || mine.wear >= 1) return false;
    const t = this.totals.get(to);
    if (t) {
      t.n++;
      t.ammo = ammo;
      t.at = clock;
    } else this.totals.set(to, { n: 1, ammo, at: clock });
    return true;
  }

  /** The totals to send with this player's plane: the victims hit in the last HITS_KEPT_MS; undefined for none. */
  hitsOn(clock: number): HitsOn | undefined {
    let out: HitsOn | undefined;
    for (const [to, t] of this.totals)
      if (clock - t.at <= HITS_KEPT_MS) {
        out ??= {};
        out[to] = { n: t.n, ammo: t.ammo };
      }
    return out;
  }

  /** Who shot this player's plane down, while it is down: sent with it, so the shooter hears; undefined otherwise. */
  downedBy(): string | undefined {
    const mine = this.g.plane();
    if (!mine || mine.wear < 1) this.downer = undefined;
    return this.downer;
  }

  /**
   * A newer snapshot of the player `from`'s plane, `sent`, came: the hits on this player's plane that its total has
   * risen by since the last are taken, after the checks, against `drawn`, their plane as drawn here, and `build`, its
   * build. Only while this plane takes hits (not `immune`, as just after it is thrown); only from a shooter whose
   * plane flies, within HIT_RANGE_M and with this plane inside HIT_CONE_RAD of its nose; only of the ammo its build
   * loads, with its build's gun; and no more than its shots counter rose by (and SHOTS_SLACK), nor than maxHitsPerS
   * refills. Hits refused are never taken later. Returns the hits taken.
   */
  hitBy(
    from: string,
    sent: Readonly<ToyPlaneState>,
    drawn: Readonly<ToyPlaneState> | null,
    build: ToyBuild | undefined,
    clock: number,
  ): number {
    const numbers = build ? buildToy(build).numbers : null,
      rate = numbers ? maxHitsPerS(numbers) : 0;
    let s = this.seen.get(from);
    if (!s) {
      // its first total seen is where its count starts: hits from before this player saw it aren't taken late
      s = { n: sent.hitsOn?.[this.g.me]?.n ?? 0, shots: sent.shots, owed: SHOTS_SLACK, tokens: rate, at: clock };
      this.seen.set(from, s);
    }
    // a counter that went back is a player who reloaded: it counts from there
    if (sent.shots > s.shots) s.owed += sent.shots - s.shots;
    s.shots = sent.shots;
    s.owed = Math.min(s.owed, rate + SHOTS_SLACK);
    s.tokens = Math.min(rate, s.tokens + (rate * Math.max(0, clock - s.at)) / 1000);
    s.at = clock;
    const total = sent.hitsOn?.[this.g.me];
    if (!total) return 0;
    const fresh = total.n - s.n;
    s.n = total.n; // and a total that went back is one that reloaded too
    if (fresh <= 0 || !numbers || !this.fair(drawn, numbers, total.ammo)) return 0;
    const ammo = AMMOS.find(a => a.id === total.ammo)!,
      n = Math.min(fresh, Math.floor(s.tokens), s.owed);
    if (n <= 0) return 0;
    s.tokens -= n;
    s.owed -= n;
    if (this.g.struck(ammo, numbers.guns[0].gun, n, hash01(from, this.struckN++), this.g.damages())) {
      this.downer = from;
      this.g.toast(downedLine(false, this.g.seatOf(from)));
    }
    return n;
  }

  // whether hits of `ammo` from a shooter drawn at `they`, built as `numbers`, can have landed on this player's plane
  private fair(they: Readonly<ToyPlaneState> | null, numbers: ToyNumbers, ammo: AmmoId) {
    const mine = this.g.plane();
    if (!mine || !they || !numbers.guns.length || ammo !== numbers.ammo) return false;
    if (mine.immune) return false; // just thrown: none would land, so none use up the shooter's allowance either
    if (they.broken || they.wear >= 1 || they.y < FLYING_M) return false;
    // the heights are above the ground under each, which is near enough the same ground this close
    const dx = mine.x - they.x,
      dy = mine.y - they.y,
      dz = mine.z - they.z,
      d = Math.hypot(dx, dy, dz);
    if (d > HIT_RANGE_M) return false;
    if (d < 1) return true; // as good as touching: any way it points
    const cp = Math.cos(they.pitch),
      ahead = (Math.sin(they.h) * cp * dx + Math.sin(they.pitch) * dy - Math.cos(they.h) * cp * dz) / d;
    return ahead >= Math.cos(HIT_CONE_RAD);
  }

  /**
   * The plane of the player `id` is drawn here as `plane` this frame, at the stand `seat`: the first frame it is drawn
   * shot down, by this player, says so, once a down; only when this player hit it within DOWN_CREDIT_MS of `clock`.
   */
  drawn(id: string, plane: Readonly<ToyPlaneState>, seat: number, clock: number) {
    if (plane.wear < 1) {
      this.downSeen.delete(id);
      return;
    }
    if (this.downSeen.has(id)) return;
    this.downSeen.add(id);
    const hit = this.totals.get(id);
    if (plane.downedBy === this.g.me && hit && clock - hit.at <= DOWN_CREDIT_MS) this.g.toast(downedLine(true, seat));
  }

  /** Forgets a player who left. */
  drop(peer: string) {
    this.totals.delete(peer);
    this.seen.delete(peer);
    this.downSeen.delete(peer);
  }
}

/** A player's name for now: the stand their toys belong to, counted from 1, or someone not seen. */
const nameOf = (seat: number | null) => (seat === null ? 'someone' : `player ${seat + 1}`);

/**
 * The toast for a plane shot down: to its shooter (`shooter`), or to whose it was, naming the other by their stand,
 * `seat`, until players have names; null for one not seen. Only pang shoots a plane down.
 */
export function downedLine(shooter: boolean, seat: number | null) {
  const name = nameOf(seat);
  return shooter ? `Pang! You shot down ${name}'s plane.` : `Pang! Your plane was shot down by ${name}.`;
}
