import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { DEFAULT_ROOM_RULES, type RoomRules, registerRoomCommands, rulesFromUrl, ToyHits } from '#game/net/room-rules';
import { INTERP_DELAY_MS } from '#game/net/snapshots';
import {
  DOWN_CREDIT_MS,
  downedLine,
  HIT_CONE_RAD,
  HIT_RANGE_M,
  HITS_KEPT_MS,
  isHitsOn,
  maxHitsPerS,
  SHOTS_SLACK,
  ToyFights,
} from '#game/net/toy-fights';
import type { HitsOn, ToyPlaneState } from '#game/net/toys';
import { AmmoId } from '#game/sim/ammo';
import { RC_PLANE } from '#game/sim/rc-plane';
import { buildToy, DEFAULT_BUILDS, type ToyBuild } from '#game/sim/toy-parts';

/** A plane in the air at (x, y above the ground, z), nose north (−z). */
const planeAt = (x: number, y: number, z: number): ToyPlaneState => ({
  x,
  y,
  z,
  h: 0,
  pitch: 0,
  roll: 0,
  v: 15,
  motor: true,
  broken: false,
  shots: 0,
  wear: 0,
  paint: 0,
  paintAmmo: null,
});

const PANG_PLANE: ToyBuild = { ...DEFAULT_BUILDS.RC_PLANE, ammo: AmmoId.PANG };
/** m/s a toy gun's shot leaves the plane at, on top of the plane's own speed */
const GUN_MS = buildToy(PANG_PLANE).numbers!.guns[0].gun.speedMs;
const RATE = maxHitsPerS(buildToy(PANG_PLANE).numbers!);

/**
 * This player's side of the fights, their plane flying at `mine`, with what it took and the toasts. Shooters `b` and `c`
 * have been seen once with no hits and no shots, unless `fresh`: a shooter's first total is where its count starts.
 */
function fights(mine: ToyPlaneState | null = planeAt(0, 20, 0), damages = true, fresh = false) {
  const struck: { ammo: AmmoId; hits: number; damages: boolean }[] = [],
    toasts: string[] = [];
  let wear = 0;
  const f = new ToyFights({
    me: 'me',
    plane: () => mine && { ...mine, wear: Math.max(mine.wear, wear) },
    struck: (ammo, gun, hits, _seed, d) => {
      struck.push({ ammo: ammo.id, hits, damages: d });
      if (d) wear = Math.min(1, wear + gun.damage * hits);
      return d && wear >= 1 && wear - gun.damage * hits < 1;
    },
    damages: () => damages,
    seatOf: id => (id === 'b' ? 1 : null),
    toast: line => void toasts.push(line),
  });
  const mended = () => {
    wear = 0;
  };
  if (!fresh) for (const id of ['b', 'c']) f.hitBy(id, shooter(0), null, PANG_PLANE, 0);
  return { f, struck, toasts, mended };
}

/**
 * A shooter `b` flying 10 m south of this player's plane, nose towards it: its snapshot, having fired `shots` and landed
 * `n` hits of `ammo` on this player's so far.
 */
const shooter = (n: number, shots = n, ammo: AmmoId = AmmoId.PANG, at = planeAt(0, 20, 10)): ToyPlaneState => ({
  ...at,
  shots,
  hitsOn: n ? { me: { n, ammo } } : undefined,
});

describe('rc plane fights: the shooter counts its hits, in its snapshots', () => {
  it('keeps a running total per victim, sent while the victim was hit in the last HITS_KEPT_MS', () => {
    const { f } = fights();
    expect(f.hitsOn(0)).toBeUndefined();
    expect(f.shot('b', AmmoId.PANG, 0)).toBe(true);
    f.shot('b', AmmoId.PANG, 30);
    f.shot('c', AmmoId.GEGGA, 60);
    expect(f.hitsOn(100)).toEqual({ b: { n: 2, ammo: AmmoId.PANG }, c: { n: 1, ammo: AmmoId.GEGGA } });
    expect(f.hitsOn(60 + HITS_KEPT_MS + 1)).toBeUndefined();
    f.shot('b', AmmoId.PANG, 5000);
    expect(f.hitsOn(5000)).toEqual({ b: { n: 3, ammo: AmmoId.PANG } }); // the total goes on where it was
  });

  it('counts no hit once its own plane is shot down, or gone', () => {
    const down = fights({ ...planeAt(0, 20, 0), wear: 1 });
    expect(down.f.shot('b', AmmoId.PANG, 0)).toBe(false);
    expect(down.f.hitsOn(0)).toBeUndefined();
    expect(fights(null).f.shot('b', AmmoId.PANG, 0)).toBe(false);
  });

  it('forgets a player who left', () => {
    const { f } = fights();
    f.shot('b', AmmoId.PANG, 0);
    f.drop('b');
    expect(f.hitsOn(0)).toBeUndefined();
  });

  it('takes from a peer only totals named as the toys are, no more victims than a room', () => {
    const one = (n: unknown, ammo: unknown = AmmoId.PANG) => ({ me: { n, ammo } });
    expect(isHitsOn(one(3), 8)).toBe(true);
    expect(isHitsOn(one(0), 8)).toBe(true);
    expect(isHitsOn(one(-1), 8)).toBe(false);
    expect(isHitsOn(one(1.5), 8)).toBe(false);
    expect(isHitsOn(one(2e9), 8)).toBe(false);
    expect(isHitsOn(one(1, 'laser'), 8)).toBe(false);
    expect(
      isHitsOn(Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`p${i}`, { n: 1, ammo: AmmoId.PANG }])), 8),
    ).toBe(false);
    expect(isHitsOn([{ n: 1, ammo: AmmoId.PANG }], 8)).toBe(false);
    expect(isHitsOn('me', 8)).toBe(false);
  });
});

describe("rc plane fights: the owner takes a shooter's hits from its totals", () => {
  const take = (f: ToyFights, sent: ToyPlaneState, clock: number, build: ToyBuild = PANG_PLANE) =>
    f.hitBy('b', sent, sent, build, clock);

  it('takes the first total it sees of a shooter as where its count starts, and none of it', () => {
    const { f, struck } = fights(planeAt(0, 20, 0), true, true);
    expect(f.hitBy('b', shooter(30), shooter(30), PANG_PLANE, 0)).toBe(0); // hits from before: never taken late
    expect(f.hitBy('b', shooter(32), shooter(32), PANG_PLANE, 100)).toBe(2);
    expect(struck.map(s => s.hits)).toEqual([2]);
  });

  it('takes what the total rose by since the last snapshot, so a lost one loses no hits and a late one adds none', () => {
    const { f, struck } = fights();
    expect(take(f, shooter(2), 0)).toBe(2);
    expect(take(f, shooter(5), 200)).toBe(3); // the snapshot at 3 was lost: its hit still lands
    expect(take(f, shooter(5), 300)).toBe(0); // the same total again: nothing new
    expect(take(f, shooter(4), 400)).toBe(0); // and an older one, came late: nothing either
    expect(struck.map(s => s.hits)).toEqual([2, 3]);
  });

  it('takes no more than the shooter’s shots counter rose by, and SHOTS_SLACK', () => {
    const { f } = fights();
    expect(take(f, shooter(SHOTS_SLACK + 6, 0), 0)).toBe(SHOTS_SLACK); // says it hit with shots it never fired
    expect(take(f, shooter(SHOTS_SLACK + 9, 3), 500)).toBe(3);
  });

  it('takes no more than maxHitsPerS a second, 14 for a pair of gegga guns, refilled as time goes', () => {
    expect(RATE).toBe(14);
    const { f } = fights();
    take(f, shooter(0), 0); // seen first with no hits yet: its counter counts from here
    expect(take(f, shooter(40, 40), 0)).toBe(RATE);
    expect(take(f, shooter(45, 45), 250)).toBe(Math.floor(RATE / 4)); // a quarter of a second's worth
    expect(take(f, shooter(60, 60), 1250)).toBe(RATE); // the bucket holds a second's at most
  });

  it('takes none from a shooter further than HIT_RANGE_M off, about 55 m, as drawn here', () => {
    expect(HIT_RANGE_M).toBeGreaterThan(53);
    expect(HIT_RANGE_M).toBeLessThan(57);
    const far = fights(),
      near = fights();
    expect(
      far.f.hitBy('b', shooter(3), shooter(3, 3, AmmoId.PANG, planeAt(0, 20, HIT_RANGE_M + 1)), PANG_PLANE, 0),
    ).toBe(0);
    expect(
      near.f.hitBy('b', shooter(3), shooter(3, 3, AmmoId.PANG, planeAt(0, 20, HIT_RANGE_M - 1)), PANG_PLANE, 0),
    ).toBe(3);
  });

  it('takes none when this plane is outside HIT_CONE_RAD of the shooter’s nose, as drawn here', () => {
    const turned = (h: number) => ({ ...planeAt(0, 20, 10), h });
    const off = fights(),
      within = fights(),
      behind = fights();
    expect(off.f.hitBy('b', shooter(3), turned(HIT_CONE_RAD + 0.05), PANG_PLANE, 0)).toBe(0);
    expect(within.f.hitBy('b', shooter(3), turned(HIT_CONE_RAD - 0.05), PANG_PLANE, 0)).toBe(3);
    expect(behind.f.hitBy('b', shooter(3), turned(Math.PI), PANG_PLANE, 0)).toBe(0);
  });

  it('takes none while this plane is just thrown, and they use up none of what the shooter may land after', () => {
    let immune = true;
    const mine = planeAt(0, 20, 0),
      f = new ToyFights({
        me: 'me',
        plane: () => ({ ...mine, immune }),
        struck: () => false,
        damages: () => true,
        seatOf: () => null,
        toast: () => {},
      });
    f.hitBy('b', shooter(0), null, PANG_PLANE, 0);
    expect(f.hitBy('b', shooter(RATE, RATE), shooter(RATE, RATE), PANG_PLANE, 1000)).toBe(0);
    immune = false; // the throw's grace is over: a second's worth lands at once
    expect(f.hitBy('b', shooter(2 * RATE, 2 * RATE), shooter(2 * RATE, 2 * RATE), PANG_PLANE, 1000)).toBe(RATE);
  });

  it('takes a fair hit from a shooter chasing it round the tightest turn, drawn behind through the relay', () => {
    // Both planes circle at the same rate at full bank, the shooter inside, its nose (and its shots, straight ahead) on
    // where it drew this plane: this plane as it was LAG_S ago, so it is that far round the circle again by then. The
    // owner checks it a link's delay later against the shooter drawn LAG_S behind, with its own plane where it is now.
    const LINK_S = 0.2,
      LAG_S = INTERP_DELAY_MS / 1000 + LINK_S,
      { GRAVITY_MS2, BANK_MAX_RAD, STALL_MS } = RC_PLANE;
    for (const v of [STALL_MS, 10, 15])
      for (const behind of [2, 3, 5, 10, 20]) {
        const turn = (GRAVITY_MS2 * Math.tan(BANK_MAX_RAD)) / v,
          radius = v / turn;
        if (behind >= radius) continue; // the shooter's circle inside this one's would have no room
        const inner = Math.sqrt(radius * radius - behind * behind),
          ahead = Math.acos(inner / radius), // round the circle from the shooter to where its nose meets this one's
          flight = behind / (GUN_MS + turn * inner),
          now = 10,
          mine = (now * turn) % (2 * Math.PI),
          // the shooter's angle round the circle when it was drawn here: aimed where this plane was drawn, LAG_S behind
          theirs = (now - LAG_S) * turn - ahead - turn * (LAG_S - flight),
          on = (r: number, a: number, h: number) => ({ ...planeAt(r * Math.cos(a), 20, r * Math.sin(a)), h }),
          { f } = fights(on(radius, mine, mine + Math.PI));
        expect(
          f.hitBy('b', shooter(3), on(inner, theirs, theirs + Math.PI), PANG_PLANE, 1000),
          `${v} m/s, ${behind} m behind`,
        ).toBe(3);
      }
  });

  it('takes none from a shooter on its wheels, broken, shot down, or not drawn here yet', () => {
    const { f, struck } = fights();
    expect(f.hitBy('b', shooter(3), planeAt(0, 0.12, 10), PANG_PLANE, 0)).toBe(0);
    expect(f.hitBy('b', shooter(6), { ...planeAt(0, 20, 10), broken: true }, PANG_PLANE, 0)).toBe(0);
    expect(f.hitBy('b', shooter(9), { ...planeAt(0, 20, 10), wear: 1 }, PANG_PLANE, 0)).toBe(0);
    expect(f.hitBy('b', shooter(12), null, PANG_PLANE, 0)).toBe(0);
    expect(f.hitBy('b', shooter(15), planeAt(0, 20, 10), undefined, 0)).toBe(0); // its build not come yet
    expect(struck).toHaveLength(0);
  });

  it("takes none of an ammo the shooter's build doesn't load, or from a build without guns", () => {
    const { f } = fights();
    expect(take(f, shooter(3, 3, AmmoId.GEGGA), 0)).toBe(0); // its build loads pang
    expect(take(f, shooter(6, 6, AmmoId.GEGGA), 100, DEFAULT_BUILDS.RC_PLANE)).toBe(3);
    const unarmed = { chassis: 'trainer', motor: 'propeller', ammo: AmmoId.PANG } as const;
    expect(fights().f.hitBy('c', shooter(3), shooter(3), unarmed, 0)).toBe(0);
  });

  it("takes none from a total on another player's plane, or while this one has none", () => {
    const other: ToyPlaneState = { ...shooter(0), hitsOn: { c: { n: 3, ammo: AmmoId.PANG } } satisfies HitsOn };
    expect(fights().f.hitBy('b', other, other, PANG_PLANE, 0)).toBe(0);
    expect(fights(null).f.hitBy('b', shooter(3), shooter(3), PANG_PLANE, 0)).toBe(0);
  });

  it('says by whom it was shot down while it is down, and tells its owner once', () => {
    const { f, toasts, mended } = fights();
    let n = 0;
    for (let t = 0; t < 6000 && !f.downedBy(); t += 100) {
      n += 2;
      take(f, shooter(n), t);
    }
    expect(f.downedBy()).toBe('b');
    expect(toasts).toEqual(['Pang! Your plane was shot down by player 2.']);
    mended(); // back at its stand
    expect(f.downedBy()).toBeUndefined();
  });
});

describe('rc plane fights: the shooter hears of a down', () => {
  const plane = (wear: number, downedBy?: string): ToyPlaneState => ({ ...planeAt(0, 20, 0), wear, downedBy });

  it('when the plane as drawn goes down, by this player, once a down', () => {
    const { f, toasts } = fights();
    f.shot('b', AmmoId.PANG, 0);
    f.drawn('b', plane(0.5), 1, 100);
    f.drawn('b', plane(1, 'me'), 1, 200);
    f.drawn('b', plane(1, 'me'), 1, 300);
    expect(toasts).toEqual(["Pang! You shot down player 2's plane."]);
    f.drawn('b', plane(0), 1, 400); // mended, and down again
    f.shot('b', AmmoId.PANG, 500);
    f.drawn('b', plane(1, 'me'), 1, 600);
    expect(toasts).toHaveLength(2);
    f.shot('c', AmmoId.PANG, 600);
    f.drawn('c', plane(1, 'b'), 2, 700); // another's down: not this player's to hear of
    expect(toasts).toHaveLength(2);
  });

  it('only when this player hit that plane within DOWN_CREDIT_MS: a forged downedBy shows nothing', () => {
    const { f, toasts } = fights();
    f.drawn('b', plane(1, 'me'), 1, 100); // never hit it
    f.shot('c', AmmoId.PANG, 0);
    f.drawn('c', plane(1, 'me'), 2, DOWN_CREDIT_MS + 1); // hit it, too long ago
    expect(toasts).toHaveLength(0);
  });
});

describe('rc plane fights: the room’s rule', () => {
  const take = (f: ToyFights, n: number, clock: number) => f.hitBy('b', shooter(n), shooter(n), PANG_PLANE, clock);

  it('lets pang do damage in a room that does damage, the default', () => {
    expect(DEFAULT_ROOM_RULES.toyHits).toBe(ToyHits.DAMAGE);
    const { f, struck } = fights(planeAt(0, 20, 0), true);
    for (let t = 0; t < 6000; t += 100) take(f, t / 50, t);
    expect(struck.every(s => s.damages)).toBe(true);
    expect(f.downedBy()).toBe('b');
  });

  it('lets no hit do damage in a room where hits only paint', () => {
    const { f, struck, toasts } = fights(planeAt(0, 20, 0), false);
    for (let t = 0; t < 6000; t += 100) take(f, t / 50, t);
    expect(struck.length).toBeGreaterThan(10);
    expect(struck.every(s => !s.damages)).toBe(true);
    expect(f.downedBy()).toBeUndefined();
    expect(toasts).toHaveLength(0);
  });

  it('reads the rule from the address, and the default for a word it doesn’t know', () => {
    expect(rulesFromUrl(new URLSearchParams('toy-hits=paint')).toyHits).toBe(ToyHits.PAINT);
    expect(rulesFromUrl(new URLSearchParams('toy-hits=damage')).toyHits).toBe(ToyHits.DAMAGE);
    expect(rulesFromUrl(new URLSearchParams('toy-hits=lasers')).toyHits).toBe(ToyHits.DAMAGE);
    expect(rulesFromUrl(new URLSearchParams('')).toyHits).toBe(ToyHits.DAMAGE);
  });

  it('is set from the console by the host only, and shown to anyone', () => {
    const commands = new Commands(),
      book = {
        hosting: true,
        rules: { ...DEFAULT_ROOM_RULES },
        setRules(r: RoomRules) {
          this.rules = r;
        },
      };
    registerRoomCommands(commands, book);
    expect(commands.execute('room toy-hits paint', 'test').ok).toBe(true);
    expect(book.rules.toyHits).toBe(ToyHits.PAINT);
    book.hosting = false;
    const refused = commands.execute('room toy-hits damage', 'test');
    expect(refused).toMatchObject({ ok: false, code: 'not-host' });
    expect(book.rules.toyHits).toBe(ToyHits.PAINT);
    expect(commands.execute('room toy-hits', 'test')).toMatchObject({ ok: true });
  });
});

describe('rc plane fights: what a plane shot down says', () => {
  it('names the other player by their stand, in English UI text', () => {
    expect(downedLine(true, 1)).toBe("Pang! You shot down player 2's plane.");
    expect(downedLine(false, 0)).toBe('Pang! Your plane was shot down by player 1.');
    expect(downedLine(true, null)).toBe("Pang! You shot down someone's plane.");
    expect(downedLine(false, null)).toBe('Pang! Your plane was shot down by someone.');
  });
});
