// Witnesses (#34; docs/plans/senses.md, "Witnesses"): a crime costs a star only when someone sees or
// hears it. Taking a parked car, knocking someone down and a shot raise a deed; the pedestrians near it and the police
// sense it right then (sim/witnesses.ts), and a pedestrian who saw it shouts, then calls the police, unless you reach
// them first or their nerve fails. A police car that sees it calls at once. A call tells the police where the deed was,
// not where you are now, with lab heist; without it, police sight is off and a call sends them after you (#1727). What the crowd does in each mode is pedestrians.ts's; the ring over a caller is
// witness-hud.ts's. No three.js or DOM here.
import { makeRnd } from '#world/random';
import { choice, command } from './command-args';
import type { Commands } from './commands';
import type { Npc } from './pedestrians';
import { outOfChase, type PoliceCar } from './police';
import { fillPoliceEye, policeLightAt } from './sim/police-sight';
import {
  type ClearLine,
  fillEye,
  newEye,
  newSightTarget,
  PLAINLY_SEEN_SHARE,
  SENSES,
  SenseKind,
  SightPose,
  type SightTarget,
  visibleShare,
} from './sim/senses';
import {
  attentiveness,
  DeedKind,
  dropWitness,
  newWitness,
  noticeS,
  type Witness,
  WitnessMode,
  witnessing,
  witnessSenses,
} from './sim/witness-modes';
import {
  ALARMED_S,
  callsAbout,
  canWitness,
  DECLINED_S,
  type Deed,
  Deeds,
  NoticeLook,
  noticeLook,
  REJUDGE_M,
  REJUDGE_S,
  Sensing,
  senseDeed,
  senseReachM,
  startAlarmed,
  startCalling,
  startNoticing,
  startSaw,
  startVictim,
  stepWitness,
  VICTIM_CALL_S,
  WITNESS_LOOK_S,
  WitnessStep,
} from './sim/witnesses';

/** a deed casts at most this many rays, for the police and then the nearest who might see it (a crowd at Torget would
 * cast 80); so do the looks of those who heard it, in a step */
const RAYS_PER_DEED = 16;
/** the most rays one look casts: a standing person's chest, then their head (senses.ts, SIGHT_POINTS) */
const LOOK_RAYS_MAX = 2;
/** a shout from someone who saw a deed waits at least this long after the last one (s): one shout for a group */
const SHOUT_GAP_S = 3;
/** the stream witnesses roll their nerve and their call's length from: their rolls don't shift the game's */
const WITNESS_SEED = 34;

const PEDESTRIAN = SENSES[SenseKind.PEDESTRIAN],
  POLICE = SENSES[SenseKind.POLICE];

// what someone who saw it shouts, in the local Swedish: a knock-down's lines fit a car's and a melee hit's alike
const SAW_LINES: Readonly<Record<DeedKind, readonly string[]>> = {
  [DeedKind.CAR_TAKEN]: ['”Hallå! Va gör du mä den bilen?!”', '”Dä där ä inte din bil, dä!”'],
  [DeedKind.KNOCK_DOWN]: [
    '”Herregud! Va har du gjort mä’n?!”',
    '”Ja såg dä! Nu ringer ja snuten!”',
    '”Nämen! Ligger han där nu? Ring nån!”',
  ],
  [DeedKind.SHOT]: [
    '”Han skjuter! Ring polisen!”',
    '”Hjälp! Han har en bössa!”',
    '”Va i helvete, skjuter han mitt i byn?!”',
  ],
  [DeedKind.VANDALISM]: ['”Hörru! Va håller du på mä?!”', '”Dä där ä kommunens glas, dä!”'],
};
// what someone shouts who saw or heard a blast of yours (a grenade): a shot deed's, but not a gun's lines
const BLAST_LINES: readonly string[] = [
  '”Va va dä för en smäll?! Ring polisen!”',
  '”Nämen! Han kastar granater mitt i byn!”',
  '”Ja trodde dä va åskan, men dä va han!”',
  '”Dä small så fönstren skallra! Ring snuten!”',
];
// what the toast says as a call gets through
const CALLED: Readonly<Record<DeedKind, string>> = {
  [DeedKind.CAR_TAKEN]: 'Someone saw you take the car and called the police.',
  [DeedKind.KNOCK_DOWN]: 'Someone saw you knock a person down and called the police.',
  [DeedKind.SHOT]: 'Someone saw you shoot and called the police.',
  [DeedKind.VANDALISM]: 'Someone saw you smash public property and called the police.',
};
// what the toast says as a call about a shot deed a blast of yours joined gets through: the same crime, its own words
const CALLED_BLAST = 'Someone saw your grenade go off and called the police.';
const POLICE_SAW = 'A police car saw you.';

export interface WitnessLabDeps {
  crowd: { readonly npcs: readonly Npc[] };
  /** the police cars in the chase: one that sees a deed calls it in at once */
  readonly police: readonly PoliceCar[];
  groundAt(x: number, z: number): number;
  /** how lit the ground at (x, z) is, 0 … 1 (light-at.ts) */
  lightAt(x: number, z: number): number;
  /** how dark it is, lightLevel's 0 day … 1 full dark: at night a police car's beam lights you */
  readonly dark: number;
  /**
   * The line-of-sight ray, looking from `viewer`'s eyes, through their own body (null: a police car's, whose `clearM`
   * clears its bonnet). It must say blocked until the physics world has loaded, or everyone would see through walls.
   */
  clearLineFrom(viewer: Npc | null): ClearLine;
  /** how many houses stand between two spots, up to `max` (BuildingIndex.crossings): what muffles a noise */
  houses(ax: number, az: number, bx: number, bz: number, max: number): number;
  /** writes where you are, and how you stand, into `out`: you are the doer */
  you(out: SightTarget): SightTarget;
  /** a call got through: a star, and the police told the deed's spot (`Wanted.addStar`'s `at`) */
  star(msg: string, at: { x: number; z: number }): void;
  /** someone shouts what they saw: shown at once */
  shout(line: string): void;
  /** `n` began calling the police: a screen reader is told, and where they are */
  calling(n: Npc): void;
}

/** What the test hook and the debug view read of the witnesses. */
export interface WitnessCounts {
  /** deeds raised since the page loaded, a deed going on counted once */
  deeds: number;
  /** people looking for the doer, frozen, calling or running, right now */
  witnessing: number;
  /** of them, those on the phone */
  calling: number;
  /** calls that got through, and police that saw a deed, since the page loaded */
  called: number;
  /**
   * of the last deed asked: how many people saw it, how many began noticing it (saw you far off or in poor light, and
   * watch you a while first), how many heard it, and whether a police car saw it
   */
  lastSaw: number;
  lastNoticing: number;
  lastHeard: number;
  lastPolice: boolean;
}

const _you = newSightTarget(),
  _blastAt = newSightTarget(), // where the last blast went off: blast's, and its victims'
  _deedAt = newSightTarget(), // deedAt's spot
  _eye = newEye(),
  _senses = { ...PEDESTRIAN };

/** `n`'s senses: a pedestrian's, with their own attentiveness (witness-modes.ts), into a reused object */
const sensesOf = (n: Npc) => witnessSenses(_senses, n.witness?.attentiveness ?? attentiveness(n.id));

export class WitnessLab {
  private readonly g: WitnessLabDeps;
  /** the ids of the deeds someone in the crowd still needs, into `out`: one running scared from a deed needs it no more */
  private readonly needed = (out: Set<number>): void => {
    for (const n of this.g.crowd.npcs) {
      const w = n.witness;
      if (!w) continue;
      if (w.nextDeedId !== 0) out.add(w.nextDeedId);
      if (w.victimDeedId !== 0) out.add(w.victimDeedId);
      if (witnessing(w) && w.mode !== WitnessMode.SCARED) out.add(w.deedId);
    }
  };
  readonly deeds = new Deeds(this.needed);
  private readonly rnd = makeRnd(WITNESS_SEED);
  private shoutS = 0;
  /** the last person your shot hit, until the knock-down it gives them (knockedByShot) or the next step */
  private shotNpc: Npc | null = null;
  /** how long before it went off the last blast was thrown (s): its victims' deed is done then, as the blast's is */
  private blastThrownAgoS = 0;
  /** who is near enough to sense the deed being asked, nearest first: reused */
  private readonly near: Npc[] = [];
  private readonly nearD2 = new Map<Npc, number>();
  private readonly counts: WitnessCounts = {
    deeds: 0,
    witnessing: 0,
    calling: 0,
    called: 0,
    lastSaw: 0,
    lastNoticing: 0,
    lastHeard: 0,
    lastPolice: false,
  };
  /** rays left for the deed being asked */
  private raysLeft = 0;
  private line: ClearLine = () => false;
  /** the line, cast only while rays are left for the deed: past them, nobody more sees it */
  private readonly budgeted: ClearLine = (ax, ay, az, bx, by, bz) => {
    if (this.raysLeft <= 0) return false;
    this.raysLeft--;
    return this.line(ax, ay, az, bx, by, bz);
  };
  private readonly housesUpTo2 = (ax: number, az: number, bx: number, bz: number) => this.g.houses(ax, az, bx, bz, 2);
  /** the squared distances of `nearestCallers`'s list, in its order: reused */
  private readonly callerD2: number[] = [];
  /** nearest first, but those free to witness before those busy with another deed, who can only notice it */
  private readonly byNear = (a: Npc, b: Npc) =>
    Number(!canWitness(a.witness)) - Number(!canWitness(b.witness)) || this.nearD2.get(a)! - this.nearD2.get(b)!;

  constructor(g: WitnessLabDeps) {
    this.g = g;
  }

  /**
   * You did a deed of `kind` where you stand: the police and the people near sense it now. True when anyone saw or heard
   * it (for the theft's "Nobody noticed."). A deed going on is asked again only every REJUDGE_S, but a knock-down is
   * asked each time. `loud` false makes a shot quiet: a suppressed gun's, heard only close by.
   */
  deed(kind: DeedKind, loud = true): boolean {
    return this.raise(kind, loud, this.g.you(_you), 0, false);
  }

  /**
   * You did a deed of `kind` at (x, z), not where you stand, such as glass a throw or the hook broke: those near it sense
   * it there, heard as its kind is. True when anyone saw or heard it.
   */
  deedAt(kind: DeedKind, x: number, z: number): boolean {
    const at = _deedAt;
    at.x = x;
    at.z = z;
    at.baseY = this.g.groundAt(x, z);
    at.pose = SightPose.STANDING;
    return this.raise(kind, true, at, 0, false);
  }

  /**
   * A blast of yours went off at (x, z) (a grenade), thrown `thrownAgoS` ago: a shot deed, where it went off, so those
   * near the bang see and hear it, heard as far as a shot. It is one crime with the shots and blasts around its throw (a
   * shot, then a grenade thrown at once, whose fuse outlasts DEED_SAME_S), and its call and shouts are its own
   * (CALLED_BLAST, BLAST_LINES). True when anyone saw or heard it.
   */
  blast(x: number, z: number, thrownAgoS: number): boolean {
    const at = _blastAt;
    at.x = x;
    at.z = z;
    at.baseY = this.g.groundAt(x, z);
    at.pose = SightPose.STANDING;
    this.blastThrownAgoS = thrownAgoS;
    return this.raise(DeedKind.SHOT, true, at, thrownAgoS, true);
  }

  /**
   * deed's and blast's asking, of a deed done at `at`, `agoS` ago (its throw's, for a blast): `isBlast` marks the deed
   * as one a blast joined
   */
  private raise(kind: DeedKind, loud: boolean, at: SightTarget, agoS: number, isBlast: boolean): boolean {
    const g = this.g,
      { deed, fresh } = this.deeds.raise(kind, at, agoS);
    if (fresh) this.counts.deeds++;
    if (isBlast) deed.isBlast = true;
    // a deed going on is asked again only every REJUDGE_S, or once it has moved REJUDGE_M; a knock-down and a blast
    // are asked every time: each knock-down is another person, maybe in someone's view, and each blast another bang
    if (
      !fresh &&
      !isBlast &&
      kind !== DeedKind.KNOCK_DOWN &&
      this.deeds.timeS - deed.judgedAtS < REJUDGE_S &&
      (deed.judgedLoud || !loud) &&
      (deed.x - deed.judgedX) ** 2 + (deed.z - deed.judgedZ) ** 2 <= REJUDGE_M * REJUDGE_M
    )
      return deed.witnessed;
    deed.judgedAtS = this.deeds.timeS;
    deed.judgedLoud = loud;
    deed.judgedX = deed.x;
    deed.judgedZ = deed.z;
    const light = g.lightAt(at.x, at.z),
      counts = this.counts;
    counts.lastSaw = counts.lastNoticing = counts.lastHeard = 0;
    counts.lastPolice = false;
    this.raysLeft = RAYS_PER_DEED; // shared by the police and the people
    if (!deed.called && this.policeSaw(deed, at, light)) {
      counts.lastPolice = true;
      deed.called = deed.witnessed = true;
      this.counts.called++;
      g.star(POLICE_SAW, deed);
      return true;
    }
    if (deed.called) return deed.witnessed;
    let shouted = false,
      willCall = false; // someone who saw it calls about it, or runs scared: not one who only heard it, or is noticing
    for (const n of this.nearby(kind, at, loud)) {
      if (n.witness?.nextDeedId === deed.id) continue; // already saw it, and will call about it
      if (n.witness?.declinedKind === kind && this.deeds.timeS < n.witness.declinedUntilS) continue; // they let this kind be
      // already saw it, and still busy with it: one who went back about their day (a caller you reached) keeps its id, and
      // sees it go on afresh (#2740)
      if (witnessing(n.witness) && n.witness.deedId === deed.id && n.witness.mode !== WitnessMode.ALARMED) continue;
      const busy = !canWitness(n.witness);
      if (busy && willCall) continue; // a free witness, or one busy witness, who saw it is enough
      this.line = g.clearLineFrom(n);
      const spec = sensesOf(n);
      fillEye(_eye, spec, n.x, n.z, n.h, g.groundAt(n.x, n.z));
      const sensed = senseDeed(_eye, spec, kind, at, light, this.budgeted, this.housesUpTo2, loud);
      if (sensed === Sensing.NOTHING) continue;
      if (busy) {
        // frozen, calling or running about another deed: they stay with it, and one who sees this too calls about it
        // once that call ends (unless they already have a second deed to call about, or run)
        if (sensed !== Sensing.SAW) continue;
        counts.lastSaw++;
        deed.witnessed = true;
        if (n.witness!.nextDeedId === 0 && n.witness!.mode !== WitnessMode.SCARED) {
          n.witness!.nextDeedId = deed.id;
          willCall = true;
        }
        continue;
      }
      deed.witnessed = true;
      n.witness ??= newWitness(attentiveness(n.id)); // made the first time, reused after
      if (sensed === Sensing.SAW) {
        // seen near, or in good light not far off: at once; past that, they watch you a while first
        const needS = noticeS(_eye, spec, at, light);
        if (needS > 0) {
          counts.lastNoticing++;
          startNoticing(n.witness, deed, needS, at.x, at.z);
          continue;
        }
        counts.lastSaw++;
        willCall = true;
        startSaw(n.witness, deed, at.x, at.z);
        if (!shouted) shouted = this.shout(deed);
      } else {
        counts.lastHeard++;
        if (n.witness.mode === WitnessMode.ALARMED && n.witness.deedId === deed.id) {
          n.witness.s = ALARMED_S; // heard again, in a burst: they keep looking rather than walk on and stop again,
          n.witness.lookX = deed.x; // towards the latest shot, which a burst from a car has moved on
          n.witness.lookZ = deed.z;
        } else {
          startAlarmed(n.witness, deed);
          n.witness.lookS = WITNESS_LOOK_S * this.rnd(); // their first looks spread over a look's time, not all one step
        }
      }
    }
    return deed.witnessed;
  }

  /**
   * Your shot hit `n`: they know who did it, whatever they faced, and call the police about the shot, quicker than one
   * who saw it, unless you reach them first (startVictim). A shot of a burst is that burst's deed, so it is still one
   * star. They see to it in the next step, once the shot has knocked them over or not: one knocked over calls once they
   * are up, and one it knocked out never does (knockedOut). Needs no line of sight, but main.ts asks it only once the
   * physics world has loaded, as every deed: before, a crime costs what it did without witnesses. `ofBlast`: the last
   * blast (blast(), just before) hit them, not a gun's shot, which can land in the same step.
   */
  victim(n: Npc, ofBlast = false): void {
    // an arena dummy stands to be shot at; one already mad at you is busy with you: flooring them stays a knock-down
    if (n.fighter || n.mad > 0) return;
    this.shotHit(n);
    // a blast's victim: its deed is where it went off, done when it was thrown
    const at = ofBlast ? _blastAt : this.g.you(_you),
      { deed, fresh } = this.deeds.raise(DeedKind.SHOT, at, ofBlast ? this.blastThrownAgoS : 0);
    if (fresh) this.counts.deeds++;
    deed.witnessed = true;
    if (deed.called) return;
    n.witness ??= newWitness(attentiveness(n.id));
    const w = n.witness;
    if (w.victimDeedId === deed.id) return; // hit again in the same burst: their call isn't started over
    w.victimDeedId = deed.id;
  }

  /**
   * Your shot knocked `n` out (sim/shots.ts knocksOut): they come to knowing nothing of who did it, so they call about
   * nothing. Only someone who saw it reports the shot.
   */
  knockedOut(n: Npc): void {
    if (!n.witness) return;
    dropWitness(n.witness);
    n.witness.victimDeedId = 0;
  }

  /** `w`, shot in `w.victimDeedId` and standing, sees to it: they freeze and then call, or keep at the call they make. */
  private victimUp(w: Witness): void {
    const id = w.victimDeedId,
      deed = this.deeds.byId(id);
    if (!deed || deed.called) {
      w.victimDeedId = 0;
      return;
    }
    if ((w.mode === WitnessMode.SAW || w.mode === WitnessMode.CALLING) && w.deedId === id) {
      if (w.isVictim) return; // already a victim's call: asked every step, it is cut short only once
      // they saw the burst before it hit them (or called it next): now they don't lose their nerve, and their call is a
      // victim's. One already on the phone has the rest cut to a victim's call, and the ring fills on from what it showed
      w.isVictim = true;
      if (w.mode === WitnessMode.CALLING && w.s > VICTIM_CALL_S) {
        w.callS -= w.s - VICTIM_CALL_S;
        w.s = VICTIM_CALL_S;
      }
      return;
    }
    if (w.mode === WitnessMode.SAW || w.mode === WitnessMode.CALLING) {
      // busy with another deed: this one is their next call. `victimDeedId` stays, so a knock-down that drops the next
      // call doesn't lose it, and one who already has another next call reports this after that one
      if (w.nextDeedId === 0) w.nextDeedId = id;
      return;
    }
    const you = this.g.you(_you);
    startVictim(w, deed, you.x, you.z); // a scared one too: being shot, they call
    this.shout(deed);
  }

  /**
   * Your shot hit `n`, in a crime's place or a free one (the range's firing line, the arena): if it knocks them over,
   * that knock-down is no crime of its own (knockedByShot). victim does it too, for any but one it leaves out.
   */
  shotHit(n: Npc): void {
    this.shotNpc = n;
  }

  /**
   * You knocked `n` over: true when the shot that just hit them did it, which is no crime of its own (its victim reports
   * the shot, or it was where shooting is free), and then a later knock-down of them is asked again. False for one your
   * car, a swing or a shove gave, which is a knock-down deed.
   */
  knockedByShot(n: Npc): boolean {
    if (n !== this.shotNpc) return false;
    this.shotNpc = null;
    return true;
  }

  /** Whether a police car in the chase plainly sees you do it. */
  private policeSaw(deed: Deed, you: SightTarget, light: number): boolean {
    const g = this.g;
    this.line = g.clearLineFrom(null);
    for (const p of g.police) {
      if (outOfChase(p)) continue;
      const dx = p.x - deed.x,
        dz = p.z - deed.z;
      if (dx * dx + dz * dz > POLICE.sightM * POLICE.sightM) continue;
      fillPoliceEye(_eye, p, g.groundAt(p.x, p.z));
      // its beam lights you at night, as the police's own eyes take it (stepPoliceEyes)
      const lit = policeLightAt(_eye, you.x, you.z, light, g.dark);
      if (visibleShare(_eye, POLICE, you, lit, this.budgeted) >= PLAINLY_SEEN_SHARE) return true;
    }
    return false;
  }

  /** The people who could sense a deed of `kind` done by `you`, into `near`, in `byNear`'s order; `loud` as deed's. */
  private nearby(kind: DeedKind, you: SightTarget, loud: boolean): readonly Npc[] {
    const { near, nearD2 } = this,
      reach = senseReachM(PEDESTRIAN, kind, loud);
    near.length = 0;
    nearD2.clear();
    for (const n of this.g.crowd.npcs) {
      if (n.down || n.mad > 0 || n.fighter) continue; // an arena dummy stands to be shot at: it sees no crime
      const dx = n.x - you.x,
        dz = n.z - you.z,
        d2 = dx * dx + dz * dz;
      if (d2 > reach * reach) continue;
      near.push(n);
      nearD2.set(n, d2);
    }
    return near.sort(this.byNear);
  }

  /** Someone shouts what they saw, unless someone just did: true when they did. */
  private shout(deed: Readonly<Deed>): boolean {
    if (this.shoutS > 0) return false;
    this.shoutS = SHOUT_GAP_S;
    const lines = deed.isBlast ? BLAST_LINES : SAW_LINES[deed.kind];
    this.g.shout(lines[Math.floor(this.rnd() * lines.length)]!);
    return true;
  }

  /** One step (`dt`, s): each witness looks, calls or runs, and a call that gets through gives its deed's star. */
  step(dt: number): void {
    const g = this.g,
      counts = this.counts;
    this.deeds.step(dt);
    this.shoutS = Math.max(0, this.shoutS - dt);
    this.shotNpc = null; // a shot that didn't knock them over: a later knock-down of them is a deed
    counts.witnessing = counts.calling = 0;
    this.raysLeft = RAYS_PER_DEED; // the looks of those alarmed, in a step: past it, a look sees nothing, and the next is 0.25 s on
    let you: SightTarget | null = null;
    for (const n of g.crowd.npcs) {
      const w = n.witness;
      if (w && w.victimDeedId !== 0 && !n.down && n.mad <= 0) this.victimUp(w); // up again after the shot knocked them over
      if (!witnessing(w)) continue;
      you ??= g.you(_you);
      const deedId = w.deedId,
        deed = this.deeds.byId(deedId);
      if (w.mode === WitnessMode.SAW || w.mode === WitnessMode.CALLING || w.mode === WitnessMode.NOTICING) {
        w.lookX = you.x; // they keep their eyes on you
        w.lookZ = you.z;
      }
      const r = stepWitness(w, dt, Math.hypot(you.x - n.x, you.z - n.z), deed, this.rnd);
      // a look past the step's rays is skipped: for one noticing, it neither adds to what they watched nor drains it.
      // A look can take two rays (chest, then head over a hedge), so it waits for two
      if (r === WitnessStep.LOOK && deed && !deed.called && this.raysLeft >= LOOK_RAYS_MAX) {
        this.line = g.clearLineFrom(n);
        const spec = sensesOf(n),
          light = g.lightAt(you.x, you.z);
        fillEye(_eye, spec, n.x, n.z, Math.atan2(w.lookX - n.x, -(w.lookZ - n.z)), g.groundAt(n.x, n.z));
        const isSeen = visibleShare(_eye, spec, you, light, this.budgeted) >= PLAINLY_SEEN_SHARE,
          needS = noticeS(_eye, spec, you, light);
        if (w.mode === WitnessMode.NOTICING) {
          if (noticeLook(w, isSeen, needS) === NoticeLook.SAW) {
            startSaw(w, deed, you.x, you.z);
            this.shout(deed);
          }
        } else if (isSeen && needS > 0) startNoticing(w, deed, needS, you.x, you.z);
        else if (isSeen) {
          startSaw(w, deed, you.x, you.z);
          this.shout(deed);
        }
      } else if (r === WitnessStep.CALLING) g.calling(n);
      else if (r === WitnessStep.DECLINED && deed) this.decline(w, deed.kind);
      else if (r === WitnessStep.CALLED && deed && !deed.called) {
        deed.called = true;
        counts.called++;
        g.star(deed.isBlast ? CALLED_BLAST : CALLED[deed.kind], deed);
      }
      // a victim's call ended (got through, or you reached them): their part in it is done
      if ((r === WitnessStep.CALLED || r === WitnessStep.DROPPED) && deedId === w.victimDeedId) w.victimDeedId = 0;
      // a call ended (got through, or someone else's did): one who saw a second deed meanwhile calls about it now
      if (
        (r === WitnessStep.CALLED || r === WitnessStep.DROPPED || r === WitnessStep.DECLINED) &&
        w.nextDeedId !== 0 &&
        this.callNext(w)
      )
        g.calling(n);
      if (witnessing(w)) counts.witnessing++;
      if (w.mode === WitnessMode.CALLING) counts.calling++;
    }
  }

  /**
   * `w`'s call ended: they call about the second deed they saw, if nobody has called it in and it isn't forgotten. True
   * when they do.
   */
  private callNext(w: Witness): boolean {
    const next = this.deeds.byId(w.nextDeedId);
    w.nextDeedId = 0;
    w.isVictim = false; // the second deed is one they only saw
    if (!next || next.called) return false;
    // they let this kind be a moment ago: no second roll for it, as raise skips them for a new deed of it
    if (w.declinedKind === next.kind && this.deeds.timeS < w.declinedUntilS) return false;
    if (!callsAbout(next.kind, this.rnd)) {
      this.decline(w, next.kind);
      return false;
    }
    startCalling(w, next, this.rnd);
    return true;
  }

  /** `w` let a deed of `kind` be: they let that kind be for DECLINED_S. */
  private decline(w: Witness, kind: DeedKind) {
    w.declinedKind = kind;
    w.declinedUntilS = this.deeds.timeS + DECLINED_S;
  }

  /** The callers nearest (x, z), at most `max`, into `out`, nearest first: the ones whose ring shows. */
  nearestCallers(x: number, z: number, max: number, out: Npc[]): Npc[] {
    const d2s = this.callerD2;
    out.length = 0;
    for (const n of this.g.crowd.npcs) {
      if (n.witness?.mode !== WitnessMode.CALLING) continue;
      const d2 = (n.x - x) ** 2 + (n.z - z) ** 2;
      let i = out.length;
      while (i > 0 && d2s[i - 1]! > d2) i--;
      if (i >= max) continue;
      // moved along by hand, not spliced: this runs every frame, and splice makes an array
      if (out.length < max) out.length++;
      for (let j = out.length - 1; j > i; j--) {
        out[j] = out[j - 1]!;
        d2s[j] = d2s[j - 1]!;
      }
      out[i] = n;
      d2s[i] = d2;
    }
    return out;
  }

  /** You were put back somewhere safe (Gripen!, R, knocked out): every witness drops what they were doing about you. */
  forget(): void {
    for (const n of this.g.crowd.npcs)
      if (n.witness) {
        dropWitness(n.witness);
        n.witness.victimDeedId = 0;
      }
  }

  /** What the test hook and the debug view read. */
  get state(): Readonly<WitnessCounts> {
    return this.counts;
  }

  /** The dev console's `deed <kind>`: does a deed where you stand, for trying who sees it. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    const kinds = Object.values(DeedKind);
    commands.register(
      'deed',
      command({
        help: 'do a crime where you stand: who sees or hears it may call the police',
        examples: ['deed shot', 'deed car-taken'],
        args: [choice('kind', kinds)],
        run: ({ kind }) => {
          if (!this.deed(kind)) return 'Nobody saw or heard it.';
          const c = this.counts;
          return c.lastPolice ? POLICE_SAW : `Saw it: ${c.lastSaw}. Heard it: ${c.lastHeard}.`;
        },
      }),
    );
  }
}
