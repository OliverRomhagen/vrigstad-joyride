// Multiplayer prototype (lab: multiplayer, #1305): the shots a player fires, seen by the others in the room. Each shot
// this player fires goes to the room as a `shot-fired` event (sim/events.ts), which the room sends with the snapshots
// by itself (net/room-events.ts); a friend's is drawn here as their shots would be, and harms nobody: each game's
// people, cars and props are its own, and a hit on another player waits for the host to settle it (#1305's next step).
// No three.js or DOM here.
//
// The budget: an automatic weapon fires far more shots a second than the room takes events (the minigun about 33, the
// room 4 a second from each peer, PEER_EVENTS_PER_S). So shots go in stretches: a shot starts one, the shots of the
// next SHOT_EVENT_GAP_MS join it, and it goes as one event once that time is up and the last event went at least as
// long ago: the first, the last and how many, which the others fire evenly between the two. A player then raises at
// most three events a second however fast they fire, or switch weapons, each in three snapshots (EVENT_REPEATS): nine
// of the 120 places a second's snapshots hold, with room left under each peer's cap for their stars and Gripen!. A
// tick with no shots adds nothing, and shots never travel in a message of their own. Each event is a finished
// stretch, not a stream left running: a lost one is a stretch of shots missing, never a gun that goes on firing.
//
// When it shows: every shot, a single one too, waits its stretch before it goes, so each is drawn about the same
// SHOT_EVENT_GAP_MS and a link's delay after it was fired, and a burst plays as evenly as it was fired. That is later
// than the friend's body, drawn INTERP_DELAY_MS and a link's delay behind (session.ts), so a shot isn't placed where it
// left but where the friend is drawn when it is fired here: it carries where it left from the player's snapshot, and a
// shot from a car carries the car's speed as drawn here, as yours carry the speed of the car you fire from.
//
// A shot names its weapon, not its build: the friend's builds come with their snapshots (net/room-guns.ts), and the
// shot is drawn as that build, with its noise, its puff and its streak. So a friend's suppressed gun makes no bang.

import type { Car } from '#game/cars';
import type { AmmoId } from '#game/sim/ammo';
import {
  EventOrigin,
  type GameEvents,
  SHOT_FROM_MAX_M,
  SHOT_SPAN_MAX_MS,
  SHOTS_PER_EVENT_MAX,
  type ShotFired,
} from '#game/sim/events';
import type { WeaponId } from '#game/sim/shots';
import { clamp, wrap } from '#world/math';
import type { DrawnPlayer } from './session';

/**
 * ms: a stretch of shots takes the shots fired this long after its first, and goes once this time is up and the last
 * event went at least as long ago. A third of a second keeps a player to three events a second, under the room's four
 * (PEER_EVENTS_PER_S).
 */
export const SHOT_EVENT_GAP_MS = 334;
/** The most stretches waiting to go: past it, a shot of another weapon or ammo is not sent. Switching this fast is play with the wheel, not a fight. */
const STRETCHES_WAITING_MAX = 4;
/**
 * ms: a stretch still waiting this long after its first shot isn't sent: the frames stopped (a hidden tab, the pause
 * menu), and on return it would be drawn from where the player is now, seconds after it was fired. The longest a
 * stretch waits while the frames run is its own gap and one for each stretch ahead of it.
 */
const STRETCH_STALE_MS = (STRETCHES_WAITING_MAX + 1) * SHOT_EVENT_GAP_MS;
/** The most stretches of friends' shots being drawn at once: past it, the oldest is dropped. */
export const FRIEND_STREAMS_MAX = 16;
/**
 * ms: a friend's shot due longer ago than this isn't drawn, nor the rest of its stretch: the frames stopped (the pause
 * menu, a hidden tab), and a whole stretch fired in one frame on return is a burst nobody fired.
 */
export const FRIEND_SHOT_STALE_MS = 500;
const PITCH_MAX_RAD = Math.PI / 2;

/** One shot as it leaves: where from, from the player (m), and which way (yaw from north, pitch above the horizon, rad). */
interface Aim {
  dx: number;
  dy: number;
  dz: number;
  yaw: number;
  pitch: number;
}

const at01 = (v: number) => Math.round(v * 10) / 10; // to 0.1 m: a shot's start is drawn, not simulated
const at001 = (v: number) => Math.round(v * 1000) / 1000; // to a milliradian: 5 cm off at 50 m
const newAim = (): Aim => ({ dx: 0, dy: 0, dz: 0, yaw: 0, pitch: 0 });

/** A stretch of this player's shots waiting to go: its weapon, ammo and count, and its first and last shot. */
type Stretch = {
  weapon: WeaponId;
  ammo: AmmoId;
  shots: number;
  firstMs: number;
  lastMs: number;
  first: Aim;
  last: Aim;
};

/** This player's shots, raised as `shot-fired` events in stretches of SHOT_EVENT_GAP_MS. */
export class ShotVolleys {
  private readonly bus: Pick<GameEvents, 'emit'>;
  private lastSentMs = -Infinity;
  private readonly waiting: Stretch[] = [];

  constructor(bus: Pick<GameEvents, 'emit'>) {
    this.bus = bus;
  }

  /**
   * This player fired a pull of `weapon`'s trigger at `nowMs`, from (dx, dy, dz) off where their snapshot puts them
   * (m: east, up from the ground under them, south), along yaw and pitch (rad).
   */
  fired(weapon: WeaponId, ammo: AmmoId, dx: number, dy: number, dz: number, yaw: number, pitch: number, nowMs: number) {
    const open = this.waiting.at(-1);
    if (open && open.weapon === weapon && open.ammo === ammo && nowMs - open.firstMs < SHOT_EVENT_GAP_MS) {
      if (open.shots >= SHOTS_PER_EVENT_MAX) return; // more than drawing needs: the rest of the stretch isn't sent
      open.shots++;
      open.lastMs = nowMs;
      aim(open.last, dx, dy, dz, yaw, pitch);
      return;
    }
    // another weapon or ammo, or a stretch that's over, starts the next, which waits its turn: the gap still holds
    if (this.waiting.length >= STRETCHES_WAITING_MAX) return;
    const stretch: Stretch = { weapon, ammo, shots: 1, firstMs: nowMs, lastMs: nowMs, first: newAim(), last: newAim() };
    aim(stretch.first, dx, dy, dz, yaw, pitch);
    aim(stretch.last, dx, dy, dz, yaw, pitch);
    this.waiting.push(stretch);
  }

  /**
   * Every frame, never on a timer while the frames stop: the oldest stretch goes once it is over and SHOT_EVENT_GAP_MS
   * has passed since the last event. One left waiting past STRETCH_STALE_MS is dropped.
   */
  step(nowMs: number) {
    while (this.waiting.length && nowMs - this.waiting[0].firstMs > STRETCH_STALE_MS) this.waiting.shift();
    const s = this.waiting[0];
    if (!s || nowMs - s.firstMs < SHOT_EVENT_GAP_MS || nowMs - this.lastSentMs < SHOT_EVENT_GAP_MS) return;
    this.waiting.shift();
    this.lastSentMs = nowMs;
    const { first: a, last: b } = s;
    this.bus.emit('shot-fired', {
      weapon: s.weapon,
      ammo: s.ammo,
      shots: s.shots,
      spanMs: Math.min(SHOT_SPAN_MAX_MS, Math.round(s.lastMs - s.firstMs)),
      dx: a.dx,
      dy: a.dy,
      dz: a.dz,
      yaw: a.yaw,
      pitch: a.pitch,
      endDx: b.dx,
      endDy: b.dy,
      endDz: b.dz,
      endYaw: b.yaw,
      endPitch: b.pitch,
    });
  }
}

// within SHOT_FROM_MAX_M, which a peer's read refuses past: a shot from further off (a thrown one from a fast car, say)
// leaves from that far
const from = (v: number) => at01(clamp(v, -SHOT_FROM_MAX_M, SHOT_FROM_MAX_M));

function aim(out: Aim, dx: number, dy: number, dz: number, yaw: number, pitch: number) {
  out.dx = from(dx);
  out.dy = from(dy);
  out.dz = from(dz);
  out.yaw = at001(wrap(yaw));
  out.pitch = at001(clamp(pitch, -PITCH_MAX_RAD, PITCH_MAX_RAD));
}

/**
 * Draws one pull of a friend's trigger: the pellets, puff and sound of `weapon`, its row as their build has it (shots.ts
 * gunAt), from (x, y, z) along yaw and pitch (rad), each pellet carrying (vx, vz) (m/s), through `car`, the car they
 * drive; harming nobody (Pickadoll.fireFriends).
 */
export type DrawFriendShot = (
  weapon: number,
  ammo: AmmoId,
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  vx: number,
  vz: number,
  car: Car | null,
) => void;

export interface FriendShotsDeps {
  bus: Pick<GameEvents, 'on'>;
  draw: DrawFriendShot;
  /** the row (shots.ts gunAt) of `peer`'s build of `weapon`: their own, once they sent it, else the gun as it comes */
  weaponOf: (peer: string, weapon: WeaponId) => number;
  /** ms, the clock the stretches run on (performance.now) */
  clock: () => number;
  /** where this frame draws the player `peer`, or null while they aren't drawn: their shots aren't either */
  drawnPlayer: (peer: string) => Readonly<DrawnPlayer> | null;
  groundAt: (x: number, z: number) => number;
  /** the game is paused: a friend's stretch that comes in now is dropped, not fired all at once on return */
  readonly paused: boolean;
}

/** A friend's stretch of shots being drawn: whose, from when it arrived, and how many of its shots have been fired here. */
type Stream = { shot: ShotFired; peer: string; startMs: number; drawn: number };

/** The others' shots, drawn here as each `shot-fired` says: its shots evenly over its stretch, from its first to its last. */
export class FriendShots {
  private readonly g: FriendShotsDeps;
  private readonly streams: Stream[] = [];
  private readonly off: () => void;

  constructor(g: FriendShotsDeps) {
    this.g = g;
    this.off = g.bus.on(
      'shot-fired',
      (shot, origin, peer) => {
        // this player's own were drawn as they fired; a friend's while paused would all be due at once on return
        if (origin !== EventOrigin.PEER || peer === undefined || g.paused) return;
        if (this.streams.length >= FRIEND_STREAMS_MAX) this.streams.shift();
        this.streams.push({ shot, peer, startMs: g.clock(), drawn: 0 });
      },
      { peers: true },
    );
  }

  /** How many stretches are being drawn. */
  get drawing(): number {
    return this.streams.length;
  }

  /**
   * Every frame: fires each stretch's shots that are due by `nowMs`, and drops a stretch once all are fired, or once
   * its next shot is more than FRIEND_SHOT_STALE_MS late.
   */
  step(nowMs: number) {
    for (let i = this.streams.length - 1; i >= 0; i--) {
      const s = this.streams[i],
        { shots } = s.shot;
      while (s.drawn < shots && s.startMs + offsetMs(s.shot, s.drawn) <= nowMs) {
        if (nowMs - (s.startMs + offsetMs(s.shot, s.drawn)) > FRIEND_SHOT_STALE_MS) {
          s.drawn = shots; // the frames stopped: the rest of the stretch is dropped
          break;
        }
        this.fire(s);
      }
      if (s.drawn >= shots) this.streams.splice(i, 1);
    }
  }

  // the stream's next shot, where it stands between the first and the last, from where the friend is drawn now
  private fire(s: Stream) {
    const p = s.shot,
      k = p.shots === 1 ? 0 : s.drawn / (p.shots - 1),
      at = this.g.drawnPlayer(s.peer);
    s.drawn++;
    if (!at) return; // not drawn here: nothing to fire it from
    const x = at.x + p.dx + (p.endDx - p.dx) * k,
      z = at.z + p.dz + (p.endDz - p.dz) * k,
      // a car's speed, which its shots keep; on foot none, as your own shots keep none of your walk
      v = at.car ? at.v : 0;
    this.g.draw(
      this.g.weaponOf(s.peer, p.weapon),
      p.ammo,
      x,
      this.g.groundAt(at.x, at.z) + p.dy + (p.endDy - p.dy) * k,
      z,
      // the short way round from the first aim to the last: a turn past half a circle within one stretch, or a sweep
      // there and back, is drawn as the short straight sweep between its ends
      p.yaw + wrap(p.endYaw - p.yaw) * k,
      p.pitch + (p.endPitch - p.pitch) * k,
      Math.sin(at.vh) * v,
      -Math.cos(at.vh) * v,
      at.car,
    );
  }

  /** Stops drawing the others' shots. */
  stop() {
    this.off();
    this.streams.length = 0;
  }
}

// ms from a stretch's first shot to its shot `i`: evenly over its span
const offsetMs = (p: ShotFired, i: number) => (p.shots === 1 ? 0 : (i * p.spanMs) / (p.shots - 1));
