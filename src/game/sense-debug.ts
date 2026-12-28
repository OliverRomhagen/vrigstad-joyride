// `?debug=senses` and the console's `senses` (docs/plans/senses.md, "Debugging"): what NPCs can see and hear, drawn
// over the world. Every police car's field of view, clipped by what hides you; every nearby person's and cat's field
// of view as their kind has it; the rays sight cast, where they were stopped; each noise and how far it carries; and
// for one picked NPC, what it can see, how far it hears a shot past the houses, and why it does or doesn't see you
// (`senses why`). Page code: it gathers the game's people and police and hands render/sense-debug-view.ts what to draw.
import { wrap } from '#world/math';
import { command, group, optional, toggle } from './command-args';
import type { Commands } from './commands';
import type { PoliceCar, Wanted } from './police';
import { type SenseDebugView, Shade } from './render/sense-debug-view';
import { newSegmentHit, type PhysicsWorld } from './sim/physics-world';
import { castPastSeeThrough, fillPoliceEye, PoliceMode, policeLightAt } from './sim/police-sight';
import { explainSight, hearingReach, SIGHT_RAY_SHOWN_S, SightRays, viewshed } from './sim/sense-debug';
import {
  type ClearLine,
  type Eye,
  fillEye,
  type Muffle,
  NOISE_HOLD_S,
  NOISE_RADIUS_M,
  NoiseKind,
  NoiseSource,
  type Noises,
  newEye,
  newHeardNoise,
  newSightTarget,
  PLAINLY_SEEN_SHARE,
  SENSES,
  SenseKind,
  type SenseSpec,
  type SightTarget,
  sightRangeM,
  visibleShare,
} from './sim/senses';
import { DEEDS_MAX, type Witness, WitnessMode, witnessing } from './sim/witness-modes';
import type { Deeds } from './sim/witnesses';

/** people and cats further than this from you aren't drawn (m) */
const NEAR_M = 60;
/** the rays across a police car's field of view, and the picked NPC's; a hearing reach's round it */
const POLICE_RAYS = 32,
  PICKED_RAYS = 64,
  HEARING_RAYS = 48;
/** the police cars whose field of view is clipped by what hides you; the rest show it whole */
const POLICE_FANS = 6;
/** a field of view clipped by rays is cast again every this many frames, a car at a time across them */
const FAN_EVERY_FRAMES = 6;
/** the chest and the head a field of view looks for, over the ground (m): a standing person's, as SIGHT_POINTS has
 * them. Filled where it sees a chest (plainly seen), outlined where it sees only a head (a look) */
const CHEST_M = 1.1,
  HEAD_M = 1.6;
/** a deed is drawn this long after it was done (s): the longest call, and a little */
const DEED_SHOWN_S = 9;
/** what each witness mode is drawn in: the police's modes' colours, as they mean the same step towards a star */
const WITNESS_SHADE: Readonly<Record<WitnessMode, Shade>> = {
  [WitnessMode.NONE]: Shade.CONE,
  [WitnessMode.ALARMED]: Shade.SEARCH,
  [WitnessMode.SAW]: Shade.SUSPICIOUS,
  [WitnessMode.CALLING]: Shade.ALERT,
  [WitnessMode.SCARED]: Shade.HEAD,
};
/** `senses pick` takes the NPC least off where you look, within this far (m) … */
const PICK_M = 40;

/** A person or a cat: where it is and where it looks (rad, 0 north), as the crowd and the cats keep them. */
interface Looker {
  readonly x: number;
  readonly z: number;
  readonly h: number;
}

/** A police car as the view looks from it: where, facing where, and how high it is off the ground in a jump (m). */
interface Watcher extends Looker {
  readonly air?: number;
}

/** What the senses' debug view reads. Getters are read when used, so main.ts can hand over what it makes later. */
export interface SenseDebugDeps {
  /** the drawing, made on the first call: its buffers are only worth having once someone turns the view on */
  view(): SenseDebugView;
  groundAt(x: number, z: number): number;
  physics(): Pick<PhysicsWorld, 'castSegment' | 'sightBlocked'> | null;
  /** the line of sight, as the police cast it: the car you drive is seen, not cover */
  clearLine: ClearLine;
  /** whether sight passes through prop i, a picket or chain-link fence panel, as the line of sight does */
  seeThrough: (prop: number) => boolean;
  noises: Pick<Noises, 'count' | 'at' | 'timeS' | 'clearestHeard'>;
  muffle: Muffle;
  /** the people near you, with what they witness (lab witnesses) */
  readonly people: readonly (Looker & { readonly witness?: Readonly<Witness> })[];
  /** the deeds witnesses sense, once the lab `witnesses` runs */
  readonly deeds?: Pick<Deeds, 'at' | 'timeS'> | null;
  readonly cats: readonly Looker[];
  wanted: Pick<Wanted, 'police' | 'eyesFor'>;
  /** the night heist's patrols, if it runs */
  readonly patrols: readonly { car: Watcher; mode: PoliceMode }[];
  /** you, as the senses look at you */
  you(out: SightTarget): SightTarget;
  /** how lit the ground at (x, z) is, 0 dark … 1 day (light-at.ts) */
  lightAt(x: number, z: number): number;
  /** how dark it is, lightLevel's 0 day … 1 full dark: at night a police car's beam lights you */
  readonly dark: number;
  /** where you look (rad, 0 north): the camera's yaw */
  readonly facing: number;
}

const PickKind = { PERSON: 'person', CAT: 'cat', POLICE: 'police' } as const;
type PickKind = (typeof PickKind)[keyof typeof PickKind];
const SENSE_OF: Readonly<Record<PickKind, SenseKind>> = {
  [PickKind.PERSON]: SenseKind.PEDESTRIAN,
  [PickKind.CAT]: SenseKind.CAT,
  [PickKind.POLICE]: SenseKind.POLICE,
};

const MODE_SHADE: Readonly<Record<PoliceMode, Shade>> = {
  [PoliceMode.PATROL]: Shade.PATROL,
  [PoliceMode.SUSPICIOUS]: Shade.SUSPICIOUS,
  [PoliceMode.SEARCH]: Shade.SEARCH,
  [PoliceMode.ALERT]: Shade.ALERT,
};

export class SenseDebug {
  /** the sight rays cast while the view is on, which `physicsClearLine` writes to */
  readonly rays = new SightRays();
  private on = false;
  private built = false;
  private picked: { kind: PickKind; it: Looker } | null = null;
  private frame = 0;
  private readonly eye = newEye();
  private readonly target = newSightTarget();
  private readonly hit = newSegmentHit();
  private readonly fans = Array.from({ length: POLICE_FANS }, () => new Float32Array(POLICE_RAYS * 2));
  private readonly headFans = Array.from({ length: POLICE_FANS }, () => new Float32Array(POLICE_RAYS * 2));
  private readonly fanCars: (Watcher | null)[] = new Array(POLICE_FANS).fill(null);
  private readonly pickedFan = new Float32Array(PICKED_RAYS * 2);
  private readonly pickedHeadFan = new Float32Array(PICKED_RAYS * 2);
  private readonly hearing = new Float32Array(HEARING_RAYS * 2);
  private readonly cone = new Float32Array(16 * 2);
  private readonly reach = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    const world = this.g.physics();
    if (!world) return 1;
    const len = Math.hypot(bx - ax, by - ay, bz - az) || 1;
    let t = 1;
    if (castPastSeeThrough(world, ax, ay, az, bx, by, bz, null, this.g.seeThrough, this.hit))
      t = Math.hypot(this.hit.x - ax, this.hit.y - ay, this.hit.z - az) / len;
    if (world.sightBlocked(ax, ay, az, bx, by, bz, this.hit))
      t = Math.min(t, Math.hypot(this.hit.x - ax, this.hit.y - ay, this.hit.z - az) / len);
    return t;
  };

  constructor(private readonly g: SenseDebugDeps) {}

  /** Whether the view is on: the rays are logged only then. */
  get shown(): boolean {
    return this.on;
  }

  set shown(on: boolean) {
    this.on = on;
    if (on || this.built) {
      this.g.view().visible = on;
      this.built = true;
    }
  }

  /** The ray log while the view is on, for `physicsClearLine`; null otherwise, so nothing is logged. */
  get rayLog(): SightRays | null {
    return this.on ? this.rays : null;
  }

  /** One frame, at the clock's `nowS` (s): draws what the senses see and hear, while the view is on. */
  update(nowS: number): void {
    if (!this.on) return;
    const { g, target } = this,
      v = g.view();
    this.rays.nowS = nowS;
    this.frame++;
    g.you(target);
    const light = g.lightAt(target.x, target.z);
    v.begin();
    // the police: each car's field of view, clipped by what hides you, cast again a car at a time; the chase's cars
    // first, then the heist's patrols, whose mode is their marker's
    const chase = g.wanted.police;
    for (let i = 0; i < chase.length; i++) {
      const car = chase[i]!,
        eyes = g.wanted.eyesFor(car);
      this.drawPolice(i, car, eyes?.mode ?? PoliceMode.ALERT, light);
      if (eyes?.mem.known)
        v.cross(eyes.mem.x, g.groundAt(eyes.mem.x, eyes.mem.z) + 1, eyes.mem.z, 1.5, MODE_SHADE[eyes.mode]);
    }
    // a patrol that has joined the chase is drawn with it already
    let n = chase.length;
    for (const p of g.patrols) if (!chase.includes(p.car as PoliceCar)) this.drawPolice(n++, p.car, p.mode, light);
    // the people and cats near you: their kind's field of view, unclipped
    // a witness, in their mode's colour, with a line to what they look at: the noise, or you
    for (const p of g.people) {
      if (!near(p, target)) continue;
      const w = p.witness,
        shade = witnessing(w) ? WITNESS_SHADE[w.mode] : Shade.CONE;
      this.drawCone(p.x, p.z, p.h, SENSES[SenseKind.PEDESTRIAN], light, shade);
      if (!witnessing(w)) continue;
      const y = g.groundAt(p.x, p.z) + 2.2;
      v.cross(p.x, y, p.z, 0.8, shade);
      v.line(p.x, y, p.z, w.lookX, g.groundAt(w.lookX, w.lookZ) + 1.1, w.lookZ, shade, 0.6);
    }
    // the deeds of the last few seconds: red once called in
    const deeds = g.deeds;
    if (deeds)
      for (let i = 0; i < DEEDS_MAX; i++) {
        const d = deeds.at(i),
          age = deeds.timeS - d.atS;
        if (d.id === 0 || age > DEED_SHOWN_S) continue;
        const shade = d.called ? Shade.ALERT : d.witnessed ? Shade.SUSPICIOUS : Shade.PATROL;
        v.ring(d.x, d.z, 2, shade, 1 - age / DEED_SHOWN_S);
        v.cross(d.x, d.baseY + 1, d.z, 1.5, shade);
      }
    for (const c of g.cats) if (near(c, target)) this.drawCone(c.x, c.z, c.h, SENSES[SenseKind.CAT], light, Shade.CONE);
    this.drawPicked(light);
    // the noises, fading over their hold
    const noises = g.noises;
    for (let i = 0; i < noises.count; i++) {
      const n = noises.at(i),
        k = 1 - (noises.timeS - n.raisedAtS) / NOISE_HOLD_S;
      v.ring(n.x, n.z, n.radiusM, Shade.NOISE, Math.max(0.2, k));
      v.cross(n.x, g.groundAt(n.x, n.z) + 0.5, n.z, 1, Shade.NOISE);
    }
    // the rays sight cast, fading out
    const r = this.rays,
      d = r.data,
      f = SightRays.fields;
    for (let i = 0; i < r.count; i++) {
      const age = r.ageS(i);
      if (age > SIGHT_RAY_SHOWN_S) continue;
      const k = i * f,
        clear = d[k + 9] === 1,
        fade = 1 - age / SIGHT_RAY_SHOWN_S;
      v.line(d[k]!, d[k + 1]!, d[k + 2]!, d[k + 6]!, d[k + 7]!, d[k + 8]!, clear ? Shade.CLEAR : Shade.BLOCKED, fade);
      if (!clear) v.cross(d[k + 6]!, d[k + 7]!, d[k + 8]!, 0.6, Shade.BLOCKED, fade);
    }
    v.end();
  }

  /**
   * Police car number `i` in this frame's order: its field of view, a fan clipped by rays for the first few. `youLight`
   * is how lit you are, which its beam raises at night.
   */
  private drawPolice(i: number, car: Watcher, mode: PoliceMode, youLight: number) {
    const { g, eye, target } = this,
      v = g.view(),
      spec = SENSES[SenseKind.POLICE];
    fillPoliceEye(eye, car, g.groundAt(car.x, car.z));
    const light = policeLightAt(car, target.x, target.z, youLight, g.dark);
    if (i < POLICE_FANS) {
      if (this.fanCars[i] !== car || (this.frame + i) % FAN_EVERY_FRAMES === 0) {
        viewshed(eye, spec, light, POLICE_RAYS, this.reach, g.groundAt, CHEST_M, this.fans[i]!);
        viewshed(eye, spec, light, POLICE_RAYS, this.reach, g.groundAt, HEAD_M, this.headFans[i]!);
        this.fanCars[i] = car;
      }
      v.fan(car.x, car.z, this.headFans[i]!, POLICE_RAYS, false, Shade.HEAD, false);
      v.fan(car.x, car.z, this.fans[i]!, POLICE_RAYS, false, MODE_SHADE[mode]);
    } else this.drawCone(eye.x, eye.z, eye.h, spec, light, MODE_SHADE[mode]);
    v.ring(car.x, car.z, spec.nearSenseM, MODE_SHADE[mode]);
  }

  /** The picked NPC: what it sees, how far it hears a shot, and its line to you, coloured by how much of you it sees. */
  private drawPicked(youLight: number) {
    const p = this.picked;
    if (!p) return;
    if (!this.stillHere(p)) {
      this.picked = null;
      return;
    }
    const { g, eye, target } = this,
      v = g.view(),
      spec = SENSES[SENSE_OF[p.kind]];
    this.eyeOf(p, eye);
    const light = this.lightFor(p, eye, youLight);
    if (this.frame % 3 === 0) {
      viewshed(eye, spec, light, PICKED_RAYS, this.reach, g.groundAt, CHEST_M, this.pickedFan);
      viewshed(eye, spec, light, PICKED_RAYS, this.reach, g.groundAt, HEAD_M, this.pickedHeadFan);
    }
    v.fan(p.it.x, p.it.z, this.pickedHeadFan, PICKED_RAYS, false, Shade.HEAD, false);
    v.fan(p.it.x, p.it.z, this.pickedFan, PICKED_RAYS, false, Shade.SIGHT);
    v.ring(p.it.x, p.it.z, spec.nearSenseM, Shade.SIGHT);
    if (this.frame % 10 === 0)
      hearingReach(
        p.it.x,
        p.it.z,
        NOISE_RADIUS_M[NoiseKind.SHOT],
        spec.hearScale,
        g.muffle,
        HEARING_RAYS,
        this.hearing,
      );
    v.fan(p.it.x, p.it.z, this.hearing, HEARING_RAYS, true, Shade.HEARING, false);
    const share = visibleShare(eye, spec, target, light, g.clearLine),
      shade = share >= PLAINLY_SEEN_SHARE ? Shade.CLEAR : share > 0 ? Shade.HEAD : Shade.BLOCKED;
    v.line(eye.x, eye.y, eye.z, target.x, target.baseY + CHEST_M, target.z, shade);
    v.cross(p.it.x, eye.y + 0.6, p.it.z, 0.8, Shade.SIGHT);
  }

  private drawCone(x: number, z: number, h: number, spec: Readonly<SenseSpec>, light: number, shade: Shade) {
    const n = this.cone.length / 2,
      rangeM = sightRangeM(spec, light);
    for (let i = 0; i < n; i++) {
      const a = h - spec.sightHalfAngleRad + (i * 2 * spec.sightHalfAngleRad) / (n - 1);
      this.cone[i * 2] = x + Math.sin(a) * rangeM;
      this.cone[i * 2 + 1] = z - Math.cos(a) * rangeM;
    }
    this.g.view().fan(x, z, this.cone, n, false, shade, false);
  }

  private eyeOf(p: { kind: PickKind; it: Looker }, out = this.eye) {
    const { g } = this;
    if (p.kind === PickKind.POLICE) return fillPoliceEye(out, p.it as Watcher, g.groundAt(p.it.x, p.it.z));
    return fillEye(out, SENSES[SENSE_OF[p.kind]], p.it.x, p.it.z, p.it.h, g.groundAt(p.it.x, p.it.z));
  }

  /** How lit you are to the picked NPC, whose `eye` it is: `youLight`, or a police car's beam's at night, as stepPoliceEyes takes it. */
  private lightFor(p: { kind: PickKind }, eye: Readonly<Eye>, youLight: number) {
    const { target } = this;
    return p.kind === PickKind.POLICE ? policeLightAt(eye, target.x, target.z, youLight, this.g.dark) : youLight;
  }

  private stillHere(p: { kind: PickKind; it: Looker }) {
    const { g } = this;
    if (p.kind === PickKind.PERSON) return g.people.includes(p.it);
    if (p.kind === PickKind.CAT) return g.cats.includes(p.it);
    return g.wanted.police.includes(p.it as PoliceCar) || g.patrols.some(q => q.car === p.it);
  }

  /** Picks the person, cat or police car least off where you look, within `PICK_M`; null when there is none. */
  pick(): string {
    const { g } = this,
      you = g.you(this.target);
    let best: { kind: PickKind; it: Looker } | null = null,
      bestOff = Number.POSITIVE_INFINITY;
    const consider = (kind: PickKind, it: Looker) => {
      const dx = it.x - you.x,
        dz = it.z - you.z,
        d = Math.hypot(dx, dz);
      if (d > PICK_M || d < 0.5) return;
      const off = Math.abs(wrap(Math.atan2(dx, -dz) - g.facing));
      if (off < bestOff) {
        bestOff = off;
        best = { kind, it };
      }
    };
    for (const p of g.people) consider(PickKind.PERSON, p);
    for (const c of g.cats) consider(PickKind.CAT, c);
    for (const c of g.wanted.police) consider(PickKind.POLICE, c);
    for (const p of g.patrols) consider(PickKind.POLICE, p.car);
    this.picked = best;
    if (!this.on) this.shown = true;
    const chosen = this.picked as { kind: PickKind; it: Looker } | null;
    return chosen
      ? `Picked the ${chosen.kind} ${Math.hypot(chosen.it.x - you.x, chosen.it.z - you.z).toFixed(0)} m off: senses why says what it makes of you.`
      : `Nobody within ${PICK_M} m to pick.`;
  }

  /** Why the picked NPC does or doesn't see you, and which noises it hears, step by step. */
  why(): string {
    const p = this.picked;
    if (!p || !this.stillHere(p)) return 'Pick someone first: senses pick takes whoever is least off where you look.';
    const { g, target } = this,
      spec = SENSES[SENSE_OF[p.kind]],
      eye = this.eyeOf(p);
    g.you(target);
    const lines = [`The ${p.kind}, its eyes ${spec.eyeHeightM} m over the ground:`];
    const light = this.lightFor(p, eye, g.lightAt(target.x, target.z));
    lines.push(...explainSight(eye, spec, target, light, g.clearLine).map(l => `  ${l}`));
    const heard = newHeardNoise();
    if (g.noises.clearestHeard(p.it.x, p.it.z, spec.hearScale, NoiseSource.NONE, heard))
      lines.push(
        `  hears a ${heard.kind} ${Math.hypot(heard.x - p.it.x, heard.z - p.it.z).toFixed(0)} m off, past ${heard.houses} house${heard.houses === 1 ? '' : 's'}, ${heard.marginM.toFixed(1)} m inside its reach`,
      );
    else lines.push(`  hears nothing of the ${g.noises.count} noise${g.noises.count === 1 ? '' : 's'} now`);
    const w = p.kind === PickKind.PERSON ? (p.it as { witness?: Witness }).witness : undefined;
    if (witnessing(w)) lines.push(`  witnessing deed ${w.deedId}: ${w.mode}, ${w.s.toFixed(1)} s left in it`);
    return lines.join('\n');
  }

  /** Drops the picked NPC. */
  drop(): string {
    this.picked = null;
    return 'Dropped.';
  }
}

const near = (a: Looker, b: { x: number; z: number }) => Math.abs(a.x - b.x) < NEAR_M && Math.abs(a.z - b.z) < NEAR_M;

/** The console's `senses`: `senses on|off` shows or hides the view; `senses pick`, `senses why` and `senses drop`. */
export function registerSenseCommands(commands: Pick<Commands, 'register'>, debug: SenseDebug): void {
  commands.register(
    'senses',
    group({
      help: "show what NPCs see and hear, or pick one and ask why it does or doesn't see you",
      details:
        "senses on draws every police car's field of view clipped by what hides you, the people and cats near you, the rays sight casts and each noise. senses pick takes whoever is least off where you look and draws what it sees and how far it hears a shot; senses why says, step by step, what it makes of you; senses drop lets it go.",
      examples: ['senses on', 'senses pick', 'senses why', 'senses drop', 'senses off'],
      args: [optional(toggle('shown'))],
      run: ({ shown }) => {
        debug.shown = shown ?? !debug.shown;
        return debug.shown ? 'Senses shown.' : 'Senses hidden.';
      },
      subcommands: {
        pick: command({ help: 'pick whoever is least off where you look', args: [], run: () => debug.pick() }),
        why: command({ help: "say why the picked one does or doesn't see you", args: [], run: () => debug.why() }),
        drop: command({ help: 'let the picked one go', args: [], run: () => debug.drop() }),
      },
    }),
  );
}
