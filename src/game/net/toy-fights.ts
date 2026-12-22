// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): planes shooting each other. The shooter
// sees its own shots pass another player's plane as it draws it, and tells that player, a batch of hits at a time; the
// plane's owner checks what it is told against what it sees, and takes the hits on its own plane (sim/toy-hits.ts),
// which only its owner flies. When they shoot it down, the owner says who did. No three.js or DOM here.
import { ToyKind } from '#game/rc-lab';
import { AMMOS, type Ammo, AmmoId } from '#game/sim/ammo';
import { buildToy, type GunPart, type ToyBuild } from '#game/sim/toy-parts';
import { hash01 } from '#world/random';
import type { ToyPlaneState } from './toys';

/** Hits on the toy `toy` of the player `to`, by a gun firing `ammo`. */
export interface ToyHit {
  to: string;
  toy: ToyKind;
  ammo: AmmoId;
  hits: number;
}

/** A player's plane was shot down, by `by`, whose last hit on it was of `ammo`. */
export interface Downed {
  by: string;
  ammo: AmmoId;
}

/** What the toys' fights say to the other players, reliably: hits a shooter saw, and a plane shot down. */
export interface ToyFightMessage {
  hit?: ToyHit[];
  downed?: Downed;
}

/** ms a shooter gathers hits before it sends them, in one message */
export const HIT_BATCH_MS = 100;
/** hits a second the owner takes from one shooter at most: past a pair of guns' every shot landing */
export const MAX_HITS_PER_S = 8;
/** hits one entry of a batch may say at most: more can't land in HIT_BATCH_MS, and a peer may say anything */
const MAX_HITS_SENT = 20;
/** m from the owner's plane, as its owner draws the shooter's, past which a shooter's hits aren't taken */
export const HIT_RANGE_M = 40;
/** m above the ground that a plane counts as flying: a shooter's on its wheels can't have hit anything */
const FLYING_M = 0.3;

const AMMO_IDS: readonly string[] = AMMOS.map(a => a.id),
  TOY_KINDS: readonly string[] = Object.values(ToyKind);
const isStr = (v: unknown) => typeof v === 'string' && v.length < 80;

/** Whether a batch of hits from a peer is whole: a list no longer than a room, each entry named as the toys are. */
export const isHits = (v: unknown, maxEntries: number): v is ToyHit[] =>
  Array.isArray(v) &&
  v.length <= maxEntries &&
  v.every(
    (h: ToyHit) =>
      !!h &&
      isStr(h.to) &&
      TOY_KINDS.includes(h.toy) &&
      AMMO_IDS.includes(h.ammo) &&
      Number.isInteger(h.hits) &&
      h.hits > 0 &&
      h.hits <= MAX_HITS_SENT,
  );

/** Whether a word that a plane was shot down is whole. */
export const isDowned = (v: unknown): v is Downed =>
  !!v && isStr((v as Downed).by) && AMMO_IDS.includes((v as Downed).ammo);

/** What the owner sees of a shooter, to check their hits against: their plane as drawn here, and its build. */
export interface Shooter {
  plane: Readonly<ToyPlaneState> | null;
  build: ToyBuild | undefined;
}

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
  send(m: ToyFightMessage): void;
  /** this player's plane was shot down by `by`, with `ammo` */
  shotDown(by: string, ammo: AmmoId): void;
}

type Taken = { since: number; hits: number }; // a shooter's hits taken in the second from `since` (ms)

/** This player's side of the fights: the hits it saw its shots land, and those it is told of on its own plane. */
export class ToyFights {
  private readonly g: ToyFightsDeps;
  private readonly pending = new Map<string, ToyHit>(); // the batch being gathered, by whom and with what
  private batchSince = Number.NEGATIVE_INFINITY; // this clock when the batch's first hit came
  private readonly taken = new Map<string, Taken>();
  private struckN = 0; // hits taken so far, for each one's roll

  constructor(g: ToyFightsDeps) {
    this.g = g;
  }

  /** A shot of this player's plane hit the plane of `to`, as drawn here: one more for the next batch. */
  shot(to: string, ammo: AmmoId, clock: number) {
    if (!this.pending.size) this.batchSince = clock;
    const key = to + '|' + ammo,
      h = this.pending.get(key);
    if (h) h.hits = Math.min(MAX_HITS_SENT, h.hits + 1);
    else this.pending.set(key, { to, toy: ToyKind.PLANE, ammo, hits: 1 });
  }

  /** The batch to send now, once HIT_BATCH_MS has passed since its first hit; null while there is none to send. */
  batch(clock: number): ToyHit[] | null {
    if (!this.pending.size || clock - this.batchSince < HIT_BATCH_MS) return null;
    const out = [...this.pending.values()];
    this.pending.clear();
    return out;
  }

  /**
   * Hits `from` says it landed: those on this player's plane are taken, after the checks. Only as many a second as
   * MAX_HITS_PER_S; only from a shooter whose plane flies, within HIT_RANGE_M of this one, as drawn here; only of the
   * ammo its build loads, with its build's gun. What the plane is immune to (sim/toy-hits.ts) doesn't land. Returns the
   * hits taken.
   */
  hitBy(from: string, hits: readonly ToyHit[], shooter: Shooter, clock: number): number {
    const mine = this.g.plane(),
      they = shooter.plane,
      numbers = shooter.build && buildToy(shooter.build).numbers;
    if (!mine || !they || !numbers?.guns.length) return 0;
    if (they.broken || they.wear >= 1 || they.y < FLYING_M) return 0;
    if (Math.hypot(they.x - mine.x, they.y - mine.y, they.z - mine.z) > HIT_RANGE_M) return 0;
    const ammo = AMMOS.find(a => a.id === numbers.ammo),
      { gun } = numbers.guns[0];
    let n = 0;
    for (const h of hits) {
      if (h.to !== this.g.me || h.toy !== ToyKind.PLANE || h.ammo !== numbers.ammo || !ammo) continue;
      n += this.take(from, ammo, gun, h.hits, clock);
    }
    return n;
  }

  // takes up to `hits` of the shooter's, within their rate. The hit that shoots the plane down is the last on it, so its
  // shooter is who shot it down: everyone is told
  private take(from: string, ammo: Ammo, gun: GunPart, hits: number, clock: number) {
    let t = this.taken.get(from);
    if (!t || clock - t.since >= 1000) {
      t = { since: clock, hits: 0 };
      this.taken.set(from, t);
    }
    const n = Math.min(hits, MAX_HITS_PER_S - t.hits);
    if (n <= 0) return 0;
    t.hits += n;
    if (this.g.struck(ammo, gun, n, hash01(from, this.struckN++), this.g.damages())) {
      this.g.send({ downed: { by: from, ammo: ammo.id } });
      this.g.shotDown(from, ammo.id);
    }
    return n;
  }

  /** Forgets a player who left. */
  drop(peer: string) {
    this.taken.delete(peer);
    for (const [key, h] of this.pending) if (h.to === peer) this.pending.delete(key);
  }
}

/**
 * What a plane shot down says, to whoever shot it (`shooter`) or whose it was, naming the other: by their stand, `seat`,
 * until players have names; null for one not seen. In local Swedish, the verb the ammo's.
 */
const DOWN_LINES: Readonly<
  Partial<Record<AmmoId, { shooter: (whose: string) => string; victim: (who: string) => string }>>
> = {
  [AmmoId.GEGGA]: { shooter: whose => `Du geggade ner ${whose} plan!`, victim: who => `Nedgeggad av ${who}!` },
  [AmmoId.PANG]: { shooter: whose => `Du pangade ner ${whose} plan!`, victim: who => `Nedpangad av ${who}!` },
};

/** A player's name for now: the stand their toys belong to, counted from 1, or someone not seen. */
const nameOf = (seat: number | null) => (seat === null ? 'någon' : `spelare ${seat + 1}`);
/** "spelare 2:s", "någons": a name's genitive, with a colon after a number as Swedish writes it. */
const genitive = (name: string) => (/\d$/.test(name) ? `${name}:s` : `${name}s`);

/** The toast for a plane shot down with `ammo`: to its shooter (`shooter`), or to whose it was, naming the other by `seat`. */
export function downedLine(ammo: AmmoId, shooter: boolean, seat: number | null) {
  const lines = DOWN_LINES[ammo] ?? DOWN_LINES[AmmoId.PANG]!,
    name = nameOf(seat);
  return shooter ? lines.shooter(genitive(name)) : lines.victim(name);
}
