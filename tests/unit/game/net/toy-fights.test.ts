import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { DEFAULT_ROOM_RULES, type RoomRules, registerRoomCommands, rulesFromUrl, ToyHits } from '#game/net/room-rules';
import {
  downedLine,
  HIT_BATCH_MS,
  HIT_RANGE_M,
  isHits,
  MAX_HITS_PER_S,
  type ToyFightMessage,
  ToyFights,
  type ToyHit,
} from '#game/net/toy-fights';
import type { ToyPlaneState } from '#game/net/toys';
import { ToyKind } from '#game/rc-lab';
import { AmmoId } from '#game/sim/ammo';
import { DEFAULT_BUILDS, type ToyBuild } from '#game/sim/toy-parts';

/** A plane in the air at (x, y above the ground, z). */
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

/** This player's side of the fights, their plane flying at `mine`, with what it was told and what it took. */
function fights(mine: ToyPlaneState | null = planeAt(0, 20, 0), damages = true) {
  const struck: { ammo: AmmoId; hits: number; damages: boolean }[] = [],
    sent: ToyFightMessage[] = [],
    downs: string[] = [];
  let wear = 0;
  const f = new ToyFights({
    me: 'me',
    plane: () => mine,
    struck: (ammo, gun, hits, _seed, d) => {
      struck.push({ ammo: ammo.id, hits, damages: d });
      if (d) wear += gun.damage * hits;
      return wear >= 1;
    },
    damages: () => damages,
    send: m => void sent.push(m),
    shotDown: by => void downs.push(by),
  });
  return { f, struck, sent, downs };
}

const hit = (hits: number, ammo: AmmoId = AmmoId.PANG, to = 'me'): ToyHit[] => [{ to, toy: ToyKind.PLANE, ammo, hits }];
const shooter = (plane: ToyPlaneState | null = planeAt(10, 20, 0), build: ToyBuild | undefined = PANG_PLANE) => ({
  plane,
  build,
});

describe('rc plane fights: the shooter sends its hits in batches', () => {
  it('gathers a batch for HIT_BATCH_MS from its first hit, and sends it in one message', () => {
    const { f } = fights();
    f.shot('b', AmmoId.PANG, 0);
    f.shot('b', AmmoId.PANG, 30);
    f.shot('c', AmmoId.PANG, 60);
    expect(f.batch(HIT_BATCH_MS - 1)).toBeNull();
    expect(f.batch(HIT_BATCH_MS)).toEqual([
      { to: 'b', toy: ToyKind.PLANE, ammo: AmmoId.PANG, hits: 2 },
      { to: 'c', toy: ToyKind.PLANE, ammo: AmmoId.PANG, hits: 1 },
    ]);
    expect(f.batch(HIT_BATCH_MS * 3)).toBeNull(); // nothing more to send
    f.shot('b', AmmoId.PANG, 500);
    expect(f.batch(550)).toBeNull();
    expect(f.batch(600)).toHaveLength(1);
  });

  it('drops the hits on a player who left', () => {
    const { f } = fights();
    f.shot('b', AmmoId.PANG, 0);
    f.drop('b');
    expect(f.batch(HIT_BATCH_MS)).toBeNull();
  });

  it('takes from a peer only a batch named as the toys are, no longer than a room', () => {
    expect(isHits(hit(3), 8)).toBe(true);
    expect(isHits(hit(0), 8)).toBe(false);
    expect(isHits(hit(1000), 8)).toBe(false);
    expect(isHits(hit(1.5), 8)).toBe(false);
    expect(isHits([{ to: 'me', toy: 'boat', ammo: AmmoId.PANG, hits: 1 }], 8)).toBe(false);
    expect(isHits([{ to: 'me', toy: ToyKind.PLANE, ammo: 'laser', hits: 1 }], 8)).toBe(false);
    expect(
      isHits(
        Array.from({ length: 9 }, () => hit(1)[0]),
        8,
      ),
    ).toBe(false);
    expect(isHits({ to: 'me' }, 8)).toBe(false);
  });
});

describe("rc plane fights: the owner checks a shooter's hits", () => {
  it('takes at most MAX_HITS_PER_S a second from one shooter', () => {
    const { f, struck } = fights();
    expect(f.hitBy('b', hit(20), shooter(), 0)).toBe(MAX_HITS_PER_S);
    expect(f.hitBy('b', hit(5), shooter(), 900)).toBe(0);
    expect(f.hitBy('c', hit(5), shooter(), 900)).toBe(5); // another shooter has a rate of their own
    expect(f.hitBy('b', hit(5), shooter(), 1000)).toBe(5);
    expect(struck.map(s => s.hits)).toEqual([MAX_HITS_PER_S, 5, 5]);
  });

  it('takes none from a shooter further than HIT_RANGE_M off, as drawn here', () => {
    const { f } = fights();
    expect(f.hitBy('b', hit(3), shooter(planeAt(HIT_RANGE_M + 1, 20, 0)), 0)).toBe(0);
    expect(f.hitBy('b', hit(3), shooter(planeAt(0, 20 + HIT_RANGE_M - 1, 0)), 0)).toBe(3);
  });

  it('takes none from a shooter on its wheels, broken, shot down, or not drawn here yet', () => {
    const { f, struck } = fights();
    expect(f.hitBy('b', hit(3), shooter(planeAt(5, 0.12, 0)), 0)).toBe(0);
    expect(f.hitBy('b', hit(3), shooter({ ...planeAt(5, 20, 0), broken: true }), 0)).toBe(0);
    expect(f.hitBy('b', hit(3), shooter({ ...planeAt(5, 20, 0), wear: 1 }), 0)).toBe(0);
    expect(f.hitBy('b', hit(3), shooter(null), 0)).toBe(0);
    expect(f.hitBy('b', hit(3), { plane: planeAt(5, 20, 0), build: undefined }, 0)).toBe(0); // its build not come yet
    expect(struck).toHaveLength(0);
  });

  it("takes none of an ammo the shooter's build doesn't load, or from a build without guns", () => {
    const { f } = fights();
    expect(f.hitBy('b', hit(3, AmmoId.GEGGA), shooter(), 0)).toBe(0); // its build loads pang
    expect(f.hitBy('b', hit(3, AmmoId.GEGGA), shooter(planeAt(5, 20, 0), DEFAULT_BUILDS.RC_PLANE), 0)).toBe(3);
    const unarmed = { chassis: 'trainer', motor: 'propeller', ammo: AmmoId.PANG } as const;
    expect(f.hitBy('c', hit(3), shooter(planeAt(5, 20, 0), unarmed), 0)).toBe(0);
  });

  it("takes none on another player's plane, or on this one while it has none", () => {
    expect(fights().f.hitBy('b', hit(3, AmmoId.PANG, 'c'), shooter(), 0)).toBe(0);
    expect(fights(null).f.hitBy('b', hit(3), shooter(), 0)).toBe(0);
  });

  it('says who shot the plane down, to everyone, with the ammo of their hit', () => {
    const { f, sent, downs } = fights();
    for (let s = 0; s < 3; s++) f.hitBy('b', hit(MAX_HITS_PER_S), shooter(), s * 1000);
    expect(sent).toEqual([{ downed: { by: 'b', ammo: AmmoId.PANG } }]);
    expect(downs).toEqual(['b']);
  });
});

describe('rc plane fights: the room’s rule', () => {
  it('lets pang do damage in a room that does damage, the default', () => {
    expect(DEFAULT_ROOM_RULES.toyHits).toBe(ToyHits.DAMAGE);
    const { f, struck, sent } = fights(planeAt(0, 20, 0), true);
    for (let s = 0; s < 3; s++) f.hitBy('b', hit(MAX_HITS_PER_S), shooter(), s * 1000);
    expect(struck.every(s => s.damages)).toBe(true);
    expect(sent).toHaveLength(1);
  });

  it('lets no hit do damage in a room where hits only paint', () => {
    const { f, struck, sent } = fights(planeAt(0, 20, 0), false);
    for (let s = 0; s < 5; s++) f.hitBy('b', hit(MAX_HITS_PER_S), shooter(), s * 1000);
    expect(struck).toHaveLength(5);
    expect(struck.every(s => !s.damages)).toBe(true);
    expect(sent).toHaveLength(0);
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
  it('names the other player by their stand, in Swedish, the verb the ammo’s', () => {
    expect(downedLine(AmmoId.PANG, true, 1)).toBe('Du pangade ner spelare 2:s plan!');
    expect(downedLine(AmmoId.PANG, false, 0)).toBe('Nedpangad av spelare 1!');
    expect(downedLine(AmmoId.GEGGA, true, 2)).toBe('Du geggade ner spelare 3:s plan!');
    expect(downedLine(AmmoId.PANG, false, null)).toBe('Nedpangad av någon!');
  });
});
