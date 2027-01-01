import { describe, expect, it } from 'vitest';
import { EVENT_REPEATS, EVENTS_PER_MESSAGE, RoomEvents, type SentEvent } from '#game/net/room-events';
import { FRIEND_STREAMS_MAX, FriendShots, SHOT_EVENT_GAP_MS, ShotVolleys } from '#game/net/room-shots';
import { AmmoId } from '#game/sim/ammo';
import { GAME_EVENTS, GameEvents, SHOTS_PER_EVENT_MAX, type ShotFired } from '#game/sim/events';
import { WEAPONS, WeaponId } from '#game/sim/shots';

const MINIGUN_COOL_MS = (WEAPONS.find(w => w.id === WeaponId.MINIGUN)?.coolS ?? 0) * 1000;
const FRAME_MS = 1000 / 60;
const SNAPSHOT_MS = 1000 / 15;

/** This player's shots as the bus delivers them, raised by ShotVolleys. */
function shooter() {
  const bus = new GameEvents(),
    raised: ShotFired[] = [];
  bus.on('shot-fired', e => raised.push(e));
  return { bus, volleys: new ShotVolleys(bus), raised };
}

/** A friend's game: its bus, and every shot it draws, through a stub. */
function friend() {
  const bus = new GameEvents(),
    drawn: { weapon: string; x: number; yaw: number }[] = [];
  let nowMs = 0;
  const shots = new FriendShots(
    bus,
    (weapon, _ammo, x, _y, _z, yaw) => drawn.push({ weapon, x, yaw }),
    () => nowMs,
  );
  return {
    bus,
    shots,
    drawn,
    at(ms: number) {
      nowMs = ms;
    },
  };
}

const minigunShot = (volleys: ShotVolleys, ms: number, x = 0) =>
  volleys.fired(WeaponId.MINIGUN, AmmoId.GEGGA, x, 1.4, 0, 0.5, 0, ms);

describe('ShotVolleys', () => {
  it('sends a single shot at once, as one event of one shot', () => {
    const a = shooter();
    a.volleys.fired(WeaponId.ALGSTUDSARE, AmmoId.PANG, 10.04, 1.44, -3.96, 7, 0.0004, 1000);
    a.bus.flush();
    expect(a.raised).toEqual([
      {
        weapon: WeaponId.ALGSTUDSARE,
        ammo: AmmoId.PANG,
        shots: 1,
        spanMs: 0,
        x: 10,
        y: 1.4,
        z: -4,
        yaw: 0.717, // 7 rad, wrapped into -π..π and rounded
        pitch: 0,
        endX: 10,
        endY: 1.4,
        endZ: -4,
        endYaw: 0.717,
        endPitch: 0,
      },
    ]);
  });

  it('keeps a minigun held for three seconds to one event per stretch, every shot counted, and raises nothing once it stops', () => {
    const a = shooter();
    let fired = 0,
      nextShot = 0;
    for (let ms = 0; ms < 3000; ms += FRAME_MS) {
      while (nextShot <= ms) {
        minigunShot(a.volleys, nextShot);
        fired++;
        nextShot += MINIGUN_COOL_MS;
      }
      a.volleys.step(ms);
      a.bus.flush();
    }
    for (let ms = 3000; ms < 6000; ms += FRAME_MS) a.volleys.step(ms);
    a.bus.flush();
    // one a SHOT_EVENT_GAP_MS, about three a second: the first shot's at once, and the last stretch's as it stops
    expect(a.raised.length).toBeLessThanOrEqual(Math.floor(3000 / SHOT_EVENT_GAP_MS) + 2);
    expect(a.raised.reduce((n, e) => n + e.shots, 0)).toBe(fired); // none lost: the others draw every shot
    for (const e of a.raised) {
      expect(e.shots).toBeLessThanOrEqual(SHOTS_PER_EVENT_MAX);
      expect(GAME_EVENTS['shot-fired'].read({ ...e })).toStrictEqual(e);
    }
    const n = a.raised.length;
    for (let ms = 6000; ms < 9000; ms += FRAME_MS) a.volleys.step(ms);
    a.bus.flush();
    expect(a.raised.length).toBe(n); // a quiet stretch adds nothing
  });

  it('ends a stretch when the weapon changes, so each event is one weapon’s', () => {
    const a = shooter();
    minigunShot(a.volleys, 0);
    minigunShot(a.volleys, 30);
    a.volleys.fired(WeaponId.HAGELBOSSA, AmmoId.GEGGA, 0, 0, 0, 0, 0, 60);
    a.volleys.step(1000);
    a.bus.flush();
    expect(a.raised.map(e => [e.weapon, e.shots])).toEqual([
      [WeaponId.MINIGUN, 1],
      [WeaponId.MINIGUN, 1],
      [WeaponId.HAGELBOSSA, 1],
    ]);
  });
});

describe('a minigun in a room', () => {
  it('fits the room’s budget, one message a snapshot, and every shot is drawn at the friend’s', () => {
    const a = shooter(),
      roomA = new RoomEvents(a.bus, line => {
        throw new Error(line);
      }),
      b = friend(),
      roomB = new RoomEvents(b.bus, line => {
        throw new Error(line);
      });
    let fired = 0,
      nextShot = 0,
      nextSnapshot = 0,
      emptySnapshots = 0;
    for (let ms = 0; ms < 5000; ms += FRAME_MS) {
      while (ms < 3000 && nextShot <= ms) {
        minigunShot(a.volleys, nextShot, nextShot / 100);
        fired++;
        nextShot += MINIGUN_COOL_MS;
      }
      a.volleys.step(ms);
      a.bus.flush();
      if (ms >= nextSnapshot) {
        nextSnapshot += SNAPSHOT_MS;
        const ev: SentEvent[] | undefined = roomA.toSend();
        if (!ev) emptySnapshots++;
        expect((ev ?? []).length).toBeLessThanOrEqual(EVENTS_PER_MESSAGE);
        roomB.received('a', ev, ms);
      }
      b.at(ms);
      b.bus.flush();
      b.shots.step(ms);
    }
    expect(b.drawn.length).toBe(fired); // none dropped by the friend's cap of the peer's events
    expect(b.drawn.every(s => s.weapon === WeaponId.MINIGUN)).toBe(true);
    expect(b.drawn[0].x).toBe(0);
    expect(b.drawn.at(-1)?.x).toBeCloseTo((nextShot - MINIGUN_COOL_MS) / 100, 1); // the last where it left
    expect(b.shots.drawing).toBe(0); // nothing left firing once it stopped
    expect(emptySnapshots).toBeGreaterThan(10); // the two quiet seconds after it add nothing to the snapshots
  });
});

describe('FriendShots', () => {
  const stretch = (shots: number, spanMs: number): ShotFired => ({
    weapon: WeaponId.REPAN,
    ammo: AmmoId.GEGGA,
    shots,
    spanMs,
    x: 0,
    y: 1,
    z: 0,
    yaw: 3,
    pitch: 0,
    endX: 10,
    endY: 1,
    endZ: 0,
    endYaw: -3, // the short way round, across ±π
    endPitch: 0,
  });

  it('draws a friend’s stretch evenly over its time, from its first shot to its last, then stops', () => {
    const b = friend();
    b.bus.receive('a', 'shot-fired', stretch(5, 200));
    b.bus.flush();
    expect(b.drawn.map(s => s.x)).toEqual([0]); // the first at once
    b.at(100);
    b.shots.step(100);
    expect(b.drawn.map(s => s.x)).toEqual([0, 2.5, 5]);
    b.shots.step(250);
    expect(b.drawn.map(s => s.x)).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(b.drawn[2].yaw).toBeCloseTo(Math.PI, 5); // halfway from 3 to -3 the short way is π, not 0
    b.shots.step(10_000);
    expect(b.drawn).toHaveLength(5);
    expect(b.shots.drawing).toBe(0);
  });

  it('draws nothing of this player’s own, which were drawn as they fired', () => {
    const b = friend();
    b.bus.emit('shot-fired', stretch(1, 0));
    b.bus.flush();
    expect(b.drawn).toEqual([]);
  });

  it('keeps no stretch running when a stretch never arrives: a lost event is shots missing, not a gun left firing', () => {
    const b = friend();
    b.bus.receive('a', 'shot-fired', stretch(3, 300));
    b.bus.flush();
    // the next stretch is lost in every one of its EVENT_REPEATS snapshots
    expect(EVENT_REPEATS).toBeGreaterThan(1);
    b.shots.step(5000);
    expect(b.drawn).toHaveLength(3);
    expect(b.shots.drawing).toBe(0);
  });

  it('finishes the oldest stretch at once past FRIEND_STREAMS_MAX', () => {
    const b = friend();
    for (let i = 0; i <= FRIEND_STREAMS_MAX; i++) b.bus.receive(`p${i}`, 'shot-fired', stretch(4, 1000));
    b.bus.flush();
    expect(b.shots.drawing).toBe(FRIEND_STREAMS_MAX);
    expect(b.drawn).toHaveLength(FRIEND_STREAMS_MAX + 1 + 3); // each one's first, and the oldest's other three
  });
});
