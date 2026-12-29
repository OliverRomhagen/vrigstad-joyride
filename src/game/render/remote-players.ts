// Multiplayer prototype (lab: multiplayer, the design in #1457): the other players on foot, drawn where their
// snapshots say. The car a player drives is a car of the village, moved by net/shared-cars.ts.
import type { RemoteView } from '#game/net/session';
import type { Snapshot } from '#game/net/snapshots';
import { swimmingNow } from '#game/player';
import type { Person } from './models';
import { PlayerPose, SWIM_EASE_PER_S, TREAD_FEET_M } from './player-pose';

/** What the remote players' meshes read from the rest of the game. */
export interface RemotePlayersDeps {
  scene: { add(o: Person): unknown; remove(o: Person): unknown };
  groundAt(x: number, z: number): number;
  /** the water's surface (m) where it is wet, -Infinity where it is dry: where a friend swims, by the same rule as you (#92) */
  waterLevelAt(x: number, z: number): number;
  /** a person; one with arms is posed as the player is, holding a toy's remote while they steer one (lab rc) */
  makePerson(): Person;
  /** the reduced-motion query: a friend treading water doesn't bob either */
  readonly calm: { readonly matches: boolean };
}

/** Owns the mesh of every remote player. */
export class RemotePlayers implements RemoteView {
  private readonly g: RemotePlayersDeps;
  private readonly remotes = new Map<string, Person>();
  private readonly poses = new Map<string, PlayerPose>(); // of the people made with arms
  // whether each swims, how far into it and into the stroke they're drawn, and the snapshot time it was eased to
  private readonly swims = new Map<string, { on: boolean; k: number; stroke: number; t: number }>();

  constructor(g: RemotePlayersDeps) {
    this.g = g;
  }

  /** Draws the player `id` at `s`, making their mesh the first time. A player in a car or a safehouse isn't seen. */
  show(id: string, s: Snapshot) {
    const { g } = this;
    let person = this.remotes.get(id);
    if (!person) {
      person = g.makePerson();
      g.scene.add(person);
      this.remotes.set(id, person);
      if (person.arms) this.poses.set(id, new PlayerPose(person, this.g.calm));
      this.swims.set(id, { on: false, k: 0, stroke: 0, t: s.t });
    }
    person.visible = !s.car && !s.hidden;
    if (!person.visible) return;
    const air = s.on ? s.on.y > 0 : s.y > 0, // on a car's roof is standing, not a jump
      pose = this.poses.get(id),
      ground = g.groundAt(s.x, s.z),
      level = g.waterLevelAt(s.x, s.z),
      w = this.swims.get(id)!,
      ease = Math.min(1, (Math.max(0, s.t - w.t) / 1000) * SWIM_EASE_PER_S);
    // afloat as you would be, with the box person's size (#92); eased in and out by their own clock, as the snapshots go
    w.t = s.t;
    w.on = !s.on && s.y === 0 && swimmingNow(w.on, level - ground, 1);
    w.k = level === -Infinity ? 0 : w.k + ((w.on ? 1 : 0) - w.k) * ease;
    if (w.k < 1e-3) w.k = 0;
    w.stroke += ((s.v > 0 ? 1 : 0) - w.stroke) * ease;
    let lift = 0,
      lean = 0,
      ahead = 0;
    if (pose) {
      const at = w.k
        ? pose.swim(s.phase, s.t / 1000, w.stroke, w.k)
        : s.toys?.remote
          ? pose.remote(s.t / 1000)
          : pose.walk(s.phase, air);
      lift = at.lift;
      lean = at.lean;
      ahead = at.ahead;
    } else {
      const swing = w.k ? 0 : air ? 0.5 : Math.sin(s.phase) * 0.75;
      person.legs[0].rotation.x = swing;
      person.legs[1].rotation.x = -swing;
    }
    const feetY = ground + s.y + (w.k ? (level - TREAD_FEET_M - ground - s.y) * w.k : 0);
    person.blob.position.y = 0.06 - s.y - lift; // the blob shadow stays on the ground
    person.position.set(s.x + Math.sin(s.h) * ahead, feetY + lift, s.z - Math.cos(s.h) * ahead);
    person.rotation.set(lean, -s.h, 0, 'YXZ'); // heading last, so a swimmer's lean is forward whichever way they face
  }

  /** How many other players are drawn on foot now: not in a car, a safehouse or the title screen. */
  get onFoot(): number {
    let n = 0;
    for (const person of this.remotes.values()) if (person.visible) n++;
    return n;
  }

  /** Takes a player who left out of the scene. */
  remove(id: string) {
    const person = this.remotes.get(id);
    if (!person) return;
    this.remotes.delete(id);
    this.poses.delete(id);
    this.swims.delete(id);
    this.g.scene.remove(person);
  }
}
