import { describe, expect, it } from 'vitest';
import type { Car } from '#game/cars';
import { EVENTS_PER_MESSAGE, RoomEvents, type SentEvent } from '#game/net/room-events';
import {
  FRIEND_SHOT_STALE_MS,
  FRIEND_STREAMS_MAX,
  FriendShots,
  SHOT_EVENT_GAP_MS,
  ShotVolleys,
} from '#game/net/room-shots';
import type { DrawnPlayer } from '#game/net/session';
import { AmmoId } from '#game/sim/ammo';
import { GAME_EVENTS, GameEvents, SHOTS_PER_EVENT_MAX, type ShotFired } from '#game/sim/events';
import { gunAt, WEAPONS, WeaponId } from '#game/sim/shots';

const MINIGUN_COOL_MS = (WEAPONS.find(w => w.id === WeaponId.MINIGUN)?.coolS ?? 0) * 1000;
const FRAME_MS = 1000 / 60;
const SNAPSHOT_MS = 1000 / 15;
const GROUND_M = 100; // the friend's village stands this high everywhere

/** This player's shots as the bus delivers them, raised by ShotVolleys, with when each was raised. */
function shooter() {
  const bus = new GameEvents(),
    raised: ShotFired[] = [],
    raisedAt: number[] = [];
  let nowMs = 0;
  bus.on('shot-fired', e => {
    raised.push(e);
    raisedAt.push(nowMs);
  });
  return {
    bus,
    volleys: new ShotVolleys(bus),
    raised,
    raisedAt,
    // one frame at `ms`: the stretch due goes, and the bus delivers it
    frame(ms: number) {
      nowMs = ms;
      this.volleys.step(ms);
      bus.flush();
    },
  };
}

/** A friend's game: its bus, and every shot it draws, through a stub, with the player it draws them from. */
function friend(at: DrawnPlayer | null = { x: 50, z: -20, v: 0, vh: 0, car: null }) {
  const bus = new GameEvents(),
    drawn: {
      weapon: string;
      row: number;
      x: number;
      y: number;
      yaw: number;
      vx: number;
      car: Car | null;
      at: number;
    }[] = [],
    state = { nowMs: 0, paused: false, at },
    rows = new Map<string, number>(), // `${peer}:${weapon}` to the row a build of theirs was fitted to
    asked: string[] = [];
  const shots = new FriendShots({
    bus,
    draw: (row, _ammo, x, y, _z, yaw, _pitch, vx, _vz, car) =>
      drawn.push({ weapon: gunAt(row)?.id ?? '', row, x, y, yaw, vx, car, at: state.nowMs }),
    weaponOf: (peer, weapon) => {
      asked.push(`${peer}:${weapon}`);
      return rows.get(`${peer}:${weapon}`) ?? WEAPONS.findIndex(w => w.id === weapon);
    },
    clock: () => state.nowMs,
    drawnPlayer: () => state.at,
    groundAt: () => GROUND_M,
    get paused() {
      return state.paused;
    },
  });
  return {
    bus,
    shots,
    drawn,
    state,
    rows,
    asked,
    frame(ms: number) {
      state.nowMs = ms;
      bus.flush();
      shots.step(ms);
    },
  };
}

const minigunShot = (volleys: ShotVolleys, ms: number, dx = 0) =>
  volleys.fired(WeaponId.MINIGUN, AmmoId.GEGGA, dx, 1.4, 0, 0.5, 0, ms);

describe('ShotVolleys', () => {
  it('sends a single shot once its stretch is over, from where the player stands, rounded', () => {
    const a = shooter();
    a.volleys.fired(WeaponId.ALGSTUDSARE, AmmoId.PANG, 0.44, 1.44, -0.56, 7, 0.0004, 1000);
    a.frame(1000);
    expect(a.raised).toEqual([]); // not at once: every shot waits its stretch, so a burst plays evenly
    a.frame(1000 + SHOT_EVENT_GAP_MS);
    expect(a.raised).toEqual([
      {
        weapon: WeaponId.ALGSTUDSARE,
        ammo: AmmoId.PANG,
        shots: 1,
        spanMs: 0,
        dx: 0.4,
        dy: 1.4,
        dz: -0.6,
        yaw: 0.717, // 7 rad, wrapped into -π..π and rounded
        pitch: 0,
        endDx: 0.4,
        endDy: 1.4,
        endDz: -0.6,
        endYaw: 0.717,
        endPitch: 0,
      },
    ]);
  });

  it('keeps a minigun held for three seconds to one event a stretch, every shot counted, and raises nothing once it stops', () => {
    const a = shooter();
    let fired = 0,
      nextShot = 0;
    for (let ms = 0; ms < 3000; ms += FRAME_MS) {
      while (nextShot <= ms) {
        minigunShot(a.volleys, nextShot);
        fired++;
        nextShot += MINIGUN_COOL_MS;
      }
      a.frame(ms);
    }
    for (let ms = 3000; ms < 6000; ms += FRAME_MS) a.frame(ms);
    expect(a.raised.length).toBeLessThanOrEqual(Math.ceil(3000 / SHOT_EVENT_GAP_MS) + 1);
    for (let i = 1; i < a.raisedAt.length; i++)
      expect(a.raisedAt[i] - a.raisedAt[i - 1]).toBeGreaterThanOrEqual(SHOT_EVENT_GAP_MS);
    expect(a.raised.reduce((n, e) => n + e.shots, 0)).toBe(fired); // none lost: the others draw every shot
    for (const e of a.raised) {
      expect(e.shots).toBeLessThanOrEqual(SHOTS_PER_EVENT_MAX);
      expect(GAME_EVENTS['shot-fired'].read({ ...e })).toStrictEqual(e);
    }
    const n = a.raised.length;
    for (let ms = 6000; ms < 9000; ms += FRAME_MS) a.frame(ms);
    expect(a.raised.length).toBe(n); // a quiet stretch adds nothing
  });

  it('keeps the gap when the weapon or ammo changes: each goes in its own stretch, in turn', () => {
    const a = shooter();
    minigunShot(a.volleys, 0);
    a.volleys.fired(WeaponId.HAGELBOSSA, AmmoId.GEGGA, 0, 0, 0, 0, 0, 20);
    a.volleys.fired(WeaponId.HAGELBOSSA, AmmoId.PANG, 0, 0, 0, 0, 0, 40);
    minigunShot(a.volleys, 60);
    for (let ms = 0; ms < 3000; ms += FRAME_MS) a.frame(ms);
    expect(a.raised.map(e => [e.weapon, e.ammo])).toEqual([
      [WeaponId.MINIGUN, AmmoId.GEGGA],
      [WeaponId.HAGELBOSSA, AmmoId.GEGGA],
      [WeaponId.HAGELBOSSA, AmmoId.PANG],
      [WeaponId.MINIGUN, AmmoId.GEGGA],
    ]);
    for (let i = 1; i < a.raisedAt.length; i++)
      expect(a.raisedAt[i] - a.raisedAt[i - 1]).toBeGreaterThanOrEqual(SHOT_EVENT_GAP_MS);
  });

  it('drops the stretches still waiting when the frames stop, rather than send them seconds late', () => {
    const a = shooter();
    minigunShot(a.volleys, 0);
    a.volleys.fired(WeaponId.HAGELBOSSA, AmmoId.GEGGA, 0, 0, 0, 0, 0, 20);
    a.frame(SHOT_EVENT_GAP_MS); // the minigun's goes
    expect(a.raised).toHaveLength(1);
    // the tab is hidden for three seconds: no frames, and on return the shotgun's stretch is long past
    for (let ms = 3000; ms < 4000; ms += FRAME_MS) a.frame(ms);
    expect(a.raised).toHaveLength(1);
  });
});

describe('a minigun in a room', () => {
  it('fits the room’s budget, and every shot is drawn at the friend’s, evenly, from where the friend is drawn', () => {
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
        minigunShot(a.volleys, nextShot, 0.5);
        fired++;
        nextShot += MINIGUN_COOL_MS;
      }
      a.frame(ms);
      if (ms >= nextSnapshot) {
        nextSnapshot += SNAPSHOT_MS;
        const ev: SentEvent[] | undefined = roomA.toSend();
        if (!ev) emptySnapshots++;
        expect((ev ?? []).length).toBeLessThanOrEqual(EVENTS_PER_MESSAGE);
        roomB.received('a', ev, ms);
      }
      b.frame(ms);
    }
    expect(b.drawn.length).toBe(fired); // none dropped by the friend's cap of the peer's events
    expect(b.drawn.every(s => s.weapon === WeaponId.MINIGUN && s.x === 50.5 && s.y === GROUND_M + 1.4)).toBe(true);
    // evenly: no hole between two shots as long as a stretch, though each comes in its own event
    const gaps = b.drawn.slice(1).map((s, i) => s.at - b.drawn[i].at);
    expect(Math.max(...gaps)).toBeLessThan(SHOT_EVENT_GAP_MS / 2);
    expect(b.shots.drawing).toBe(0); // nothing left firing once it stopped
    expect(emptySnapshots).toBeGreaterThan(10); // the quiet seconds after it add nothing to the snapshots
  });
});

describe('FriendShots', () => {
  const stretch = (shots: number, spanMs: number): ShotFired => ({
    weapon: WeaponId.REPAN,
    ammo: AmmoId.GEGGA,
    shots,
    spanMs,
    dx: 0,
    dy: 1,
    dz: 0,
    yaw: 3,
    pitch: 0,
    endDx: 10,
    endDy: 1,
    endDz: 0,
    endYaw: -3, // the short way round, across ±π
    endPitch: 0,
  });
  const at = (x: number): DrawnPlayer => ({ x, z: 0, v: 0, vh: 0, car: null });

  it('draws a friend’s shots as their own build of the gun: the row it was fitted to for them', () => {
    const b = friend(at(0)),
      row = WEAPONS.length + 3; // a fitted build's row, past WEAPONS (shots.ts fitWeapon)
    b.rows.set(`a:${WeaponId.REPAN}`, row);
    b.bus.receive('a', 'shot-fired', stretch(1, 0));
    b.bus.receive('c', 'shot-fired', stretch(1, 0));
    b.frame(0);
    expect(b.asked.sort()).toEqual([`a:${WeaponId.REPAN}`, `c:${WeaponId.REPAN}`]);
    expect(b.drawn.map(s => s.row).sort((x, y) => x - y)).toEqual([
      WEAPONS.findIndex(w => w.id === WeaponId.REPAN),
      row,
    ]);
  });

  it('draws a friend’s stretch evenly over its time, from its first shot to its last, then stops', () => {
    const b = friend(at(0));
    b.bus.receive('a', 'shot-fired', stretch(5, 200));
    b.frame(0);
    expect(b.drawn.map(s => s.x)).toEqual([0]);
    b.frame(100);
    expect(b.drawn.map(s => s.x)).toEqual([0, 2.5, 5]);
    b.frame(250);
    expect(b.drawn.map(s => s.x)).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(b.drawn[2].yaw).toBeCloseTo(Math.PI, 5); // halfway from 3 to -3 the short way is π, not 0
    b.frame(10_000);
    expect(b.drawn).toHaveLength(5);
    expect(b.shots.drawing).toBe(0);
  });

  it('fires from where the friend is drawn now, with the speed of the car they drive, through it', () => {
    const car = { id: 'volvo' } as unknown as Car,
      b = friend({ x: 20, z: 0, v: 10, vh: Math.PI / 2, car });
    b.bus.receive('a', 'shot-fired', stretch(1, 0));
    b.frame(0);
    expect(b.drawn).toHaveLength(1);
    expect(b.drawn[0].x).toBe(20);
    expect(b.drawn[0].vx).toBeCloseTo(10); // east, as the car goes
    expect(b.drawn[0].car).toBe(car);
  });

  it('draws nothing of a friend it doesn’t draw, and nothing of this player’s own', () => {
    const b = friend(null);
    b.bus.receive('a', 'shot-fired', stretch(3, 100));
    b.bus.emit('shot-fired', stretch(1, 0));
    for (let ms = 0; ms < 500; ms += FRAME_MS) b.frame(ms);
    expect(b.drawn).toEqual([]);
    expect(b.shots.drawing).toBe(0);
  });

  it('drops a stretch that comes while paused, and one whose shots are long past when the frames come back', () => {
    const b = friend();
    b.state.paused = true;
    b.bus.receive('a', 'shot-fired', stretch(3, 300));
    b.frame(0);
    b.state.paused = false;
    b.frame(100);
    expect(b.shots.drawing).toBe(0);
    // a hidden tab: the stretch came in, then no frame for a second
    b.bus.receive('a', 'shot-fired', stretch(8, 300));
    b.bus.flush();
    b.frame(100 + FRIEND_SHOT_STALE_MS + 400);
    expect(b.drawn).toEqual([]); // not eight at once
    expect(b.shots.drawing).toBe(0);
  });

  it('keeps no stretch running when none comes after it: a lost event is shots missing, not a gun left firing', () => {
    const b = friend();
    b.bus.receive('a', 'shot-fired', stretch(3, 300));
    for (let ms = 0; ms < 5000; ms += FRAME_MS) b.frame(ms);
    expect(b.drawn).toHaveLength(3);
    expect(b.shots.drawing).toBe(0);
  });

  it('drops the oldest stretch past FRIEND_STREAMS_MAX, rather than fire it all at once', () => {
    const b = friend();
    for (let i = 0; i <= FRIEND_STREAMS_MAX; i++) b.bus.receive(`p${i}`, 'shot-fired', stretch(4, 1000));
    b.bus.flush();
    expect(b.shots.drawing).toBe(FRIEND_STREAMS_MAX);
    expect(b.drawn).toHaveLength(0);
    b.frame(0);
    expect(b.drawn).toHaveLength(FRIEND_STREAMS_MAX); // each one's first, the dropped one's none
  });
});
