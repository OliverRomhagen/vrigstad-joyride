// `?debug=senses` and the console's `senses` (docs/plans/senses.md, "Debugging"): what NPCs can see and hear, drawn
// over the world. Every police car's field of view, cell by cell where it would see you; every nearby person's and cat's field
// of view as their kind has it; the rays sight cast, where they were stopped; each noise and how far it carries; and
// for one picked NPC, what it can see, how far it hears a shot past the houses, and why it does or doesn't see you
// (`senses why`). Page code: it gathers the game's people and police and hands render/sense-debug-view.ts what to draw.
import { wrap } from '#world/math';
import { command, group, optional, toggle } from './command-args';
import type { Commands } from './commands';
import type { PoliceCar, Wanted } from './police';
import { type SenseDebugView, Shade } from './render/sense-debug-view';
import { fillPoliceEye, PoliceMode, policeLightAt } from './sim/police-sight';
import {
  explainSight,
  hearingReach,
  SIGHT_RAY_SHOWN_S,
  SightRays,
  viewCellM,
  viewCells,
  viewCellsPerRay,
} from './sim/sense-debug';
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
import {
  attentiveness,
  DEEDS_MAX,
  noticeS,
  type Witness,
  WitnessMode,
  witnessing,
  witnessSenses,
} from './sim/witness-modes';
import type { Deeds } from './sim/witnesses';

/** people and cats further than this from you aren't drawn (m) */
const NEAR_M = 60;
/** the rays across a police car's field of view, and the picked NPC's; a hearing reach's round it */
const POLICE_RAYS = 32,
  PICKED_RAYS = 64,
  HEARING_RAYS = 48;
/** the police cars whose field of view is cut into cells where it would see you; the rest show it whole */
const POLICE_FANS = 6;
/**
 * a field of view's cells are cast again every this many frames, and only one field is cast in a frame, the picked
 * NPC's first: a police car's is 768 cells, up to two rays each. One frame for each police car's field and one for the
 * picked NPC's, so each gets its turn
 */
const FAN_EVERY_FRAMES = POLICE_FANS + 1;
/** the picked NPC's hearing reach is worked out again every this many frames */
const HEARING_EVERY_FRAMES = 10;
const POLICE_CELLS = viewCellsPerRay(SENSES[SenseKind.POLICE]),
  // the picked one can be of any kind: room for the one that sees furthest
  PICKED_CELLS = Math.max(...Object.values(SENSES).map(viewCellsPerRay));
/** the picked NPC's line to you ends this high over what you stand on (m): a standing person's chest, as SIGHT_POINTS has it */
const CHEST_M = 1.1;
/** a deed is drawn this long after it was done (s): the longest call, and a little */
const DEED_SHOWN_S = 9;
/** what each witness mode is drawn in: the police's modes' colours, as they mean the same step towards a star */
const WITNESS_SHADE: Readonly<Record<WitnessMode, Shade>> = {
  [WitnessMode.NONE]: Shade.CONE,
  [WitnessMode.ALARMED]: Shade.SEARCH,
  [WitnessMode.NOTICING]: Shade.NOTICING,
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

/** A field of view's cells as last cast (`viewCells`), with the eye they were cast from, which they are drawn from. */
interface CellCast {
  readonly seen: Uint8Array;
  /** the ground's height at the cells' corners, as the view keeps them between casts (SenseDebugView.cells) */
  readonly heights: Float32Array;
  /** the frame whose cast `heights` were filled for, or -1 before the first */
  heightsFrame: number;
  /** whom they were cast for, or null before the first cast */
  of: Looker | null;
  x: number;
  z: number;
  h: number;
  /** the frame they were cast in */
  frame: number;
}

const newCellCast = (rays: number, perRay: number): CellCast => ({
  seen: new Uint8Array(rays * perRay),
  heights: new Float32Array((rays + 1) * (perRay + 1)),
  heightsFrame: -1,
  of: null,
  x: 0,
  z: 0,
  h: 0,
  frame: 0,
});

/** A person near you, with their crowd id (for their attentiveness) and what they witness. */
type Person = Looker & { readonly id: number; readonly witness?: Readonly<Witness> };

/** A police car as the view looks from it: where, facing where, and how high it is off the ground in a jump (m). */
interface Watcher extends Looker {
  readonly air?: number;
}

/** What the senses' debug view reads. Getters are read when used, so main.ts can hand over what it makes later. */
export interface SenseDebugDeps {
  /** the drawing, made on the first call: its buffers are only worth having once someone turns the view on */
  view(): SenseDebugView;
  groundAt(x: number, z: number): number;
  /**
   * the line of sight, as the police cast it: the car you drive is seen, not cover, and a picket or chain-link fence
   * is seen through. The fields of view are cast with it too, so they show what the check would find. From `person`'s
   * eyes it passes through their own body, as a witness's does (null: a police car's, or a cat's)
   */
  clearLineFrom(person: Looker | null): ClearLine;
  noises: Pick<Noises, 'count' | 'at' | 'timeS' | 'clearestHeard'>;
  muffle: Muffle;
  /** the people near you, with what they witness */
  readonly people: readonly Person[];
  /** the deeds witnesses sense */
  readonly deeds?: Pick<Deeds, 'at' | 'timeS'> | null;
  readonly cats: readonly Looker[];
  wanted: Pick<Wanted, 'police' | 'eyesFor'>;
  /** the night heist's patrols, if it runs */
  readonly patrols: readonly { car: Watcher; mode: PoliceMode }[];
  /** you, as the senses look at you */
  you(out: SightTarget): SightTarget;
  /** how much higher or lower the police look for you than anyone else does (m): less your crouch, while you crouch */
  readonly policeLiftM: number;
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
  /** whether the picked NPC's hearing reach is still to be worked out: just picked */
  private pickedIsNew = false;
  private frame = 0;
  /** whether a field of view may still be cast this frame */
  private mayCast = false;
  /** while the fields of view are cast: their thousands of rays aren't logged, only the senses' own */
  private castingCells = false;
  private readonly eye = newEye();
  private readonly target = newSightTarget();
  private readonly policeTarget = newSightTarget();
  private readonly fans = Array.from({ length: POLICE_FANS }, () => newCellCast(POLICE_RAYS, POLICE_CELLS));
  private readonly pickedCells = newCellCast(PICKED_RAYS, PICKED_CELLS);
  /** how lit (x, z) is to a police car at `this.eye`, its beam included at night; and to anyone else */
  private readonly policeLight = (x: number, z: number) =>
    policeLightAt(this.eye, x, z, this.g.lightAt(x, z), this.g.dark);
  private readonly plainLight = (x: number, z: number) => this.g.lightAt(x, z);
  private readonly hearing = new Float32Array(HEARING_RAYS * 2);
  private readonly cone = new Float32Array(16 * 2);
  /** a person's senses with their attentiveness: reused */
  private readonly scaledSenses = { ...SENSES[SenseKind.PEDESTRIAN] };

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
    return this.on && !this.castingCells ? this.rays : null;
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
    this.mayCast = true;
    this.drawPicked(light);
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
      this.drawCone(p.x, p.z, p.h, this.personSenses(p), light, shade);
      if (!witnessing(w)) continue;
      const y = g.groundAt(p.x, p.z) + 2.2;
      v.cross(p.x, y, p.z, 0.8, shade);
      v.line(p.x, y, p.z, w.lookX, g.groundAt(w.lookX, w.lookZ) + 1.1, w.lookZ, shade, 0.6);
      // one noticing you: a faint ring round them, and over it an arc that fills as they watch, full when they count
      // as having seen it
      if (w.mode === WitnessMode.NOTICING && w.needS > 0) {
        v.ring(p.x, p.z, 1.2, shade, 0.3);
        v.ring(p.x, p.z, 1.2, shade, 1, w.seenS / w.needS);
      }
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
   * Police car number `i` in this frame's order: its field of view, cut into cells where it would see you for the first
   * few. `youLight` is how lit you are, which its beam raises at night.
   */
  private drawPolice(i: number, car: Watcher, mode: PoliceMode, youLight: number) {
    const { g, eye, target } = this,
      v = g.view(),
      spec = SENSES[SenseKind.POLICE];
    fillPoliceEye(eye, car, g.groundAt(car.x, car.z));
    const light = policeLightAt(car, target.x, target.z, youLight, g.dark);
    if (i < POLICE_FANS) {
      const fan = this.fans[i]!;
      this.castCells(car, spec, this.policeLight, POLICE_RAYS, fan, this.g.clearLineFrom(null), g.policeLiftM);
      // a car new to this slot shows only its outline until its cells are cast
      if (fan.of === car) this.drawCells(spec, POLICE_RAYS, POLICE_CELLS, fan, MODE_SHADE[mode]);
    }
    this.drawCone(eye.x, eye.z, eye.h, spec, light, MODE_SHADE[mode]);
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
    const { g, eye } = this,
      v = g.view(),
      spec = this.sensesOf(p),
      seen = this.seenBy(p.kind);
    this.eyeOf(p, eye);
    const light = this.lightFor(p, eye, youLight),
      isNew = this.pickedIsNew;
    this.pickedIsNew = false;
    const cells = this.pickedCells;
    this.castCells(
      p.it,
      spec,
      p.kind === PickKind.POLICE ? this.policeLight : this.plainLight,
      PICKED_RAYS,
      cells,
      this.lineOf(p),
      p.kind === PickKind.POLICE ? g.policeLiftM : 0,
    );
    if (cells.of === p.it) this.drawCells(spec, PICKED_RAYS, viewCellsPerRay(spec), cells, Shade.SIGHT);
    this.drawCone(eye.x, eye.z, eye.h, spec, light, Shade.SIGHT);
    v.ring(p.it.x, p.it.z, spec.nearSenseM, Shade.SIGHT);
    if (isNew || this.frame % HEARING_EVERY_FRAMES === 0)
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
    const share = visibleShare(eye, spec, seen, light, this.lineOf(p)),
      shade = share >= PLAINLY_SEEN_SHARE ? Shade.CLEAR : share > 0 ? Shade.HEAD : Shade.BLOCKED;
    v.line(eye.x, eye.y, eye.z, seen.x, seen.baseY + CHEST_M, seen.z, shade);
    v.cross(p.it.x, eye.y + 0.6, p.it.z, 0.8, Shade.SIGHT);
  }

  /**
   * Casts the cells of `of`'s field of view, from `this.eye`, of kind `spec`, with the real line of sight, into `out`:
   * when they were cast for someone else or are FAN_EVERY_FRAMES old, and no other field was cast this frame.
   */
  private castCells(
    of: Looker,
    spec: Readonly<SenseSpec>,
    lightAt: (x: number, z: number) => number,
    rays: number,
    out: CellCast,
    line: ClearLine,
    liftM: number,
  ) {
    if (!this.mayCast || (out.of === of && this.frame - out.frame < FAN_EVERY_FRAMES)) return;
    const { g, eye, target } = this;
    this.mayCast = false;
    this.castingCells = true;
    try {
      viewCells(eye, spec, lightAt, rays, target.pose, line, g.groundAt, out.seen, liftM);
    } finally {
      this.castingCells = false;
    }
    out.of = of;
    out.x = eye.x;
    out.z = eye.z;
    out.h = eye.h;
    out.frame = this.frame;
  }

  /** Draws cells cast by `castCells`, from where they were cast: where it sees you plainly in `shade`, only your head in HEAD. */
  private drawCells(spec: Readonly<SenseSpec>, rays: number, perRay: number, cells: CellCast, shade: Shade) {
    this.g
      .view()
      .cells(
        cells.x,
        cells.z,
        cells.h - spec.sightHalfAngleRad,
        (2 * spec.sightHalfAngleRad) / Math.max(1, rays - 1),
        rays,
        viewCellM(spec),
        perRay,
        cells.seen,
        cells.heights,
        cells.heightsFrame !== cells.frame,
        shade,
        Shade.HEAD,
      );
    cells.heightsFrame = cells.frame;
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

  /** You as a `kind` looks at you: the police look lower while you crouch. */
  private seenBy(kind: PickKind): Readonly<SightTarget> {
    if (kind !== PickKind.POLICE) return this.target;
    const t = Object.assign(this.policeTarget, this.target);
    t.baseY += this.g.policeLiftM;
    return t;
  }

  /** `p`'s senses: a person's own attentiveness while the witnesses run, otherwise their kind's */
  private sensesOf(p: { kind: PickKind; it: Looker }): Readonly<SenseSpec> {
    return p.kind === PickKind.PERSON ? this.personSenses(p.it as Person) : SENSES[SENSE_OF[p.kind]];
  }

  /** A person's senses: their attentiveness scales their sight while the witnesses run, as the witnesses' check does. */
  private personSenses(p: Person): Readonly<SenseSpec> {
    if (!this.g.deeds) return SENSES[SenseKind.PEDESTRIAN];
    return witnessSenses(this.scaledSenses, p.witness?.attentiveness ?? attentiveness(p.id));
  }

  /** The line of sight from `p`'s eyes: through their own body when they are a person. */
  private lineOf(p: { kind: PickKind; it: Looker }): ClearLine {
    return this.g.clearLineFrom(p.kind === PickKind.PERSON ? p.it : null);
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
    if (p.kind === PickKind.PERSON) return g.people.includes(p.it as Person);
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
    this.pickedIsNew = true;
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
      spec = this.sensesOf(p),
      eye = this.eyeOf(p);
    g.you(target);
    const light = this.lightFor(p, eye, g.lightAt(target.x, target.z));
    const lines = [`The ${p.kind}, its eyes ${spec.eyeHeightM} m over the ground:`];
    if (p.kind === PickKind.PERSON && g.deeds) {
      const person = p.it as Person,
        a = person.witness?.attentiveness ?? attentiveness(person.id);
      lines.push(`  attentiveness ${a.toFixed(2)}: sees ${spec.sightM.toFixed(1)} m by day`);
      const needS = noticeS(eye, spec, target, light);
      lines.push(
        needS > 0
          ? `  seeing you here plainly counts after ${needS.toFixed(2)} s of watching`
          : '  seeing you here plainly counts at once',
      );
    }
    if (p.kind === PickKind.POLICE && g.policeLiftM < 0)
      lines.push(`  you're crouched: it looks ${(-g.policeLiftM).toFixed(1)} m lower`);
    lines.push(...explainSight(eye, spec, this.seenBy(p.kind), light, this.lineOf(p)).map(l => `  ${l}`));
    const heard = newHeardNoise();
    if (g.noises.clearestHeard(p.it.x, p.it.z, spec.hearScale, NoiseSource.NONE, heard))
      lines.push(
        `  hears a ${heard.kind} ${Math.hypot(heard.x - p.it.x, heard.z - p.it.z).toFixed(0)} m off, past ${heard.houses} house${heard.houses === 1 ? '' : 's'}, ${heard.marginM.toFixed(1)} m inside its reach`,
      );
    else lines.push(`  hears nothing of the ${g.noises.count} noise${g.noises.count === 1 ? '' : 's'} now`);
    const w = p.kind === PickKind.PERSON ? (p.it as { witness?: Witness }).witness : undefined;
    if (witnessing(w)) lines.push(`  witnessing deed ${w.deedId}: ${w.mode}, ${w.s.toFixed(1)} s left in it`);
    if (w?.mode === WitnessMode.NOTICING)
      lines.push(`  noticing: watched you ${w.seenS.toFixed(2)} of ${w.needS.toFixed(2)} s`);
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
        "senses on draws every police car's field of view, filled where it would see you, the people and cats near you, the rays sight casts and each noise. senses pick takes whoever is least off where you look and draws what it sees and how far it hears a shot; senses why says, step by step, what it makes of you; senses drop lets it go.",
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
