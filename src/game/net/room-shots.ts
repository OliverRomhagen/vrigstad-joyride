// Multiplayer prototype (lab: multiplayer, #1305): the shots a player fires, seen by the others in the room. Each shot
// this player fires goes to the room as a `shot-fired` event (sim/events.ts), which the room sends with the snapshots
// by itself (net/room-events.ts); a friend's is drawn here as their shots would be, and harms nobody: each game's
// people, cars and props are its own, and a hit on another player waits for the host to settle it (#1305's next step).
// No three.js or DOM here.
//
// The budget: an automatic weapon fires far more shots a second than the room takes events (the minigun about 33, the
// room 4 a second from each peer, PEER_EVENTS_PER_S). So a shot is sent at once when none went out in the last
// SHOT_EVENT_GAP_MS, and the shots after it wait and go as one event at the end of that stretch: the first, the last and
// how many, which the others fire evenly between the two. A player then raises at most three events a second however
// fast they fire, each in three snapshots (EVENT_REPEATS): nine of the 120 places a second's snapshots hold, with room
// left under each peer's cap for their stars and Gripen!. A tick with no shots adds nothing, and shots never travel in a
// message of their own. Each event is a finished stretch, not a stream left running: a lost one is a stretch of shots
// missing, never a gun that goes on firing.

import type { AmmoId } from '#game/sim/ammo';
import { EventOrigin, type GameEvents, SHOT_SPAN_MAX_MS, SHOTS_PER_EVENT_MAX, type ShotFired } from '#game/sim/events';
import type { WeaponId } from '#game/sim/shots';
import { clamp, wrap } from '#world/math';

/**
 * ms: a shot goes to the room at once when none went in this long, else with the others fired since, at the end of
 * it. A third of a second keeps a player to three events a second, under the room's four (PEER_EVENTS_PER_S).
 */
export const SHOT_EVENT_GAP_MS = 334;
/** The most stretches of friends' shots being drawn at once: past it, the oldest is finished at once. */
export const FRIEND_STREAMS_MAX = 16;
const PITCH_MAX_RAD = Math.PI / 2;

/** One shot as it leaves: where from and which way (yaw from north, pitch above the horizon, rad). */
interface Aim {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

const at01 = (v: number) => Math.round(v * 10) / 10; // to 0.1 m: a shot's start is drawn, not simulated
const at001 = (v: number) => Math.round(v * 1000) / 1000; // to a milliradian: 5 cm off at 50 m

/** This player's shots, raised as `shot-fired` events in stretches of SHOT_EVENT_GAP_MS. */
export class ShotVolleys {
  private readonly bus: Pick<GameEvents, 'emit'>;
  private lastSentMs = -Infinity;
  // the stretch waiting to go: its weapon, ammo and count, and its first and last shot
  private waiting: { weapon: WeaponId; ammo: AmmoId; shots: number; firstMs: number; lastMs: number } | null = null;
  private readonly first: Aim = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  private readonly last: Aim = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };

  constructor(bus: Pick<GameEvents, 'emit'>) {
    this.bus = bus;
  }

  /** This player fired a pull of `weapon`'s trigger at `nowMs`, from (x, y, z) along yaw and pitch (rad). */
  fired(weapon: WeaponId, ammo: AmmoId, x: number, y: number, z: number, yaw: number, pitch: number, nowMs: number) {
    const w = this.waiting;
    // another weapon or ammo ends the stretch: it goes now, and this shot starts the next
    if (w && (w.weapon !== weapon || w.ammo !== ammo)) this.send(nowMs);
    if (!this.waiting && nowMs - this.lastSentMs >= SHOT_EVENT_GAP_MS) {
      aim(this.first, x, y, z, yaw, pitch);
      aim(this.last, x, y, z, yaw, pitch);
      this.raise(weapon, ammo, 1, 0);
      this.lastSentMs = nowMs;
      return;
    }
    if (!this.waiting) {
      this.waiting = { weapon, ammo, shots: 0, firstMs: nowMs, lastMs: nowMs };
      aim(this.first, x, y, z, yaw, pitch);
    }
    const waiting = this.waiting;
    if (waiting.shots >= SHOTS_PER_EVENT_MAX) return; // more than drawing needs: the rest of the stretch isn't sent
    waiting.shots++;
    waiting.lastMs = nowMs;
    aim(this.last, x, y, z, yaw, pitch);
  }

  /** Every frame: the stretch waiting goes once SHOT_EVENT_GAP_MS has passed since the last event. */
  step(nowMs: number) {
    if (this.waiting && nowMs - this.lastSentMs >= SHOT_EVENT_GAP_MS) this.send(nowMs);
  }

  private send(nowMs: number) {
    const w = this.waiting;
    if (!w) return;
    this.waiting = null;
    this.raise(w.weapon, w.ammo, w.shots, Math.min(SHOT_SPAN_MAX_MS, Math.round(w.lastMs - w.firstMs)));
    this.lastSentMs = nowMs;
  }

  private raise(weapon: WeaponId, ammo: AmmoId, shots: number, spanMs: number) {
    const { first: a, last: b } = this;
    this.bus.emit('shot-fired', {
      weapon,
      ammo,
      shots,
      spanMs,
      x: a.x,
      y: a.y,
      z: a.z,
      yaw: a.yaw,
      pitch: a.pitch,
      endX: b.x,
      endY: b.y,
      endZ: b.z,
      endYaw: b.yaw,
      endPitch: b.pitch,
    });
  }
}

function aim(out: Aim, x: number, y: number, z: number, yaw: number, pitch: number) {
  out.x = at01(x);
  out.y = at01(y);
  out.z = at01(z);
  out.yaw = at001(wrap(yaw));
  out.pitch = at001(clamp(pitch, -PITCH_MAX_RAD, PITCH_MAX_RAD));
}

/** Draws one pull of a friend's trigger: its weapon's pellets, puff and sound, harming nobody (Pickadoll.fireFriends). */
export type DrawFriendShot = (
  weapon: WeaponId,
  ammo: AmmoId,
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
) => void;

/** A friend's stretch of shots being drawn: from when it arrived, and how many of its shots have been fired here. */
type Stream = { shot: ShotFired; startMs: number; drawn: number };

/** The others' shots, drawn here as each `shot-fired` says: its shots evenly over its stretch, from its first to its last. */
export class FriendShots {
  private readonly streams: Stream[] = [];
  private readonly off: () => void;
  private readonly draw: DrawFriendShot;

  /** `clock` is the ms the streams run on (performance.now). */
  constructor(bus: Pick<GameEvents, 'on'>, draw: DrawFriendShot, clock: () => number) {
    this.draw = draw;
    this.off = bus.on('shot-fired', (shot, origin) => {
      if (origin !== EventOrigin.PEER) return; // this player's own were drawn as they fired
      if (this.streams.length >= FRIEND_STREAMS_MAX) this.finish(this.streams.shift() as Stream);
      this.streams.push({ shot, startMs: clock(), drawn: 0 });
      this.step(clock()); // a single shot, or a stretch's first, at once
    });
  }

  /** How many stretches are being drawn. */
  get drawing(): number {
    return this.streams.length;
  }

  /** Every frame: fires each stretch's shots that are due by `nowMs`, and drops a stretch once all are fired. */
  step(nowMs: number) {
    for (let i = this.streams.length - 1; i >= 0; i--) {
      const s = this.streams[i],
        { shots, spanMs } = s.shot,
        due =
          shots === 1 || spanMs === 0
            ? shots
            : Math.min(shots, 1 + Math.floor(((nowMs - s.startMs) / spanMs) * (shots - 1)));
      while (s.drawn < due) this.fire(s);
      if (s.drawn >= shots) this.streams.splice(i, 1);
    }
  }

  private finish(s: Stream) {
    while (s.drawn < s.shot.shots) this.fire(s);
  }

  // the stream's next shot, where it stands between the first and the last
  private fire(s: Stream) {
    const p = s.shot,
      k = p.shots === 1 ? 0 : s.drawn / (p.shots - 1);
    s.drawn++;
    this.draw(
      p.weapon,
      p.ammo,
      p.x + (p.endX - p.x) * k,
      p.y + (p.endY - p.y) * k,
      p.z + (p.endZ - p.z) * k,
      p.yaw + wrap(p.endYaw - p.yaw) * k, // the short way round
      p.pitch + (p.endPitch - p.pitch) * k,
    );
  }

  /** Stops drawing the others' shots. */
  stop() {
    this.off();
    this.streams.length = 0;
  }
}
