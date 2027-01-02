// Pedestrians: walk the streets and footpaths, now and then stop for a while.
// Moved from src/game/main.ts (#177); main.ts passes in what the pedestrians read from the rest of the game.
import type { BuildingIndex } from '#world/buildings';
import { type Label, LabelKind } from '#world/data';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { nodeKey, ROAD_CELL_M as RC, type RoadLine, type RoadNetwork } from '#world/roads';
import { BEACH_LABEL, WAY_IN } from '#world/slattsjon';
import type { Look } from './appearance-colours';
import { BATHER_SPOTS, type Bathe, BatherKind, batherLook, bathersAt, LIE_MIDDLE_M, towelColour } from './bathers';
import { type Car, CarMode } from './cars';
import { type CrowdZone, crowdMultiplierAt, TORGET_CROWD } from './crowd-hours';
import { type Line, pickLine, quoted } from './dialogue/lines';
import {
  BATHER_COURT_LINES,
  BATHER_TOWEL_LINES,
  BATHER_WATER_LINES,
  CHAT_LINES,
  MAD_LINES,
  NIGHT_CHAT_LINES,
  PASSING_LINES,
  SHOVE_LINES,
  TIRED_LINES,
} from './dialogue/pedestrians';
import { bodyRadius, type CarBody, nearestOnSpine, PERSON_RADIUS_M } from './sim/car-body';
import { awaySide, carComing, type DodgeRule, dodgeBy, type Incoming } from './sim/dodge';
import { type Fighter, stepFighter } from './sim/fighter';
import { glanceRangeM } from './sim/raggar';
import { SpeakerKind, type Speech } from './sim/speech';
import { dropWitness, SCARED_RUN_MS, type Witness, WitnessMode, witnessing } from './sim/witness-modes';

// Each 50 m cell gets a density (0..1): how built-up the cell and its neighbours are, plus a boost near named places.
// NPC_ZONES hand-tunes spots on top of that (m multiplies the density within r metres), with hours of their own (#1779).
const _onCar = { x: 0, z: 0 }; // nearestOnSpine writes here: no allocation per walker per car
const _spot = { x: 0, z: 0, dx: 0, dz: 0 }; // pathSpot writes here
const _dir = { x: 0, z: 0 }, // the way someone in swimwear runs back (Crowd.headBack)
  _lie = { x: 0, z: 0 }, // from a sunbather's feet to the middle of their body (Crowd.lyingShift)
  _to = { x: 0, z: 0 }, // where someone running back to their place is going, and where they head next (wayOver)
  _via = { x: 0, z: 0 };
const NPC_ZONES: readonly (CrowdZone & { m: number })[] = [{ x: -8.9, z: 30.1, r: 80, m: 1.8, hours: TORGET_CROWD }]; // Torget
const THIN_MIN_M = 150; // when the area or the hour wants fewer people, one at a time leaves from at least this far away, where few would notice
/** the most pedestrians around the player at once, in the busiest places */
export const NPC_MAX = 42;
const NPC_MAX_COARSE = 26; // on a touch screen
const NPC_NEAR = 200,
  NPC_FAR = 250; // spawn / despawn radius around the player (m)
// Two people standing still close together turn to face each other, as if chatting: paired once, when one of them
// stops, with the nearest one already standing; the pair lasts until either walks on. No rolls, so nothing shifts.
const CHAT_M = 2.5; // how close another standing person must be to pair with (m)
const CHAT_MIN_S = 1; // and how much longer both must still stand, or the pair is over before it shows (s)
const LOST_RUN = 2; // back on their feet off their path, they run back to it at this many times their walking speed
export const LOST_MAX_S = 8; // and if they're not there after this long (s), a house is in the way: they're put on it
const PUSHED_LOST_M = 0.05; // a car pushing someone further than this in a step (m) puts them off their path: they run back as after a fall
const CLEAR_OF_YOU_M = 0.75; // people are kept this far from you on foot, middle to middle (m)
const PUSH_CAR_MIN_MS = 0.1; // only a car moving this fast (m/s) does: one standing on their spot would have them run into it over and over

// A car coming at someone (the yard dog's test, sim/dodge.ts) makes them jump out of its way: they freeze a moment, then dash
// sideways out of its path, and run back to their own afterwards (lost). Nobody rolls for it: everyone tries, and a car fast
// enough still gets them. A car seen DODGE_SEE_M ahead touches them once its rounded nose is there, about 2.8 m from a
// Volvo-size car's middle (4.8 m long); they're out of reach once they have frozen DODGE_REACT_S and dashed the car's half
// width and their own (about 1.3 m) at DODGE_MS, sliding off its rounded nose as they go. So someone dead in its path
// clears a Volvo-size car up to about 15 m/s (55 km/h, measured in the unit tests), and someone off to its side faster ones:
// just above the village's 40–50, on purpose, so driving at people at town speed is dodged and speeding still hits.
const DODGE_MIN_MS = 3, // slower than this (m/s), a car is no threat: they step aside as the push does
  DODGE_WARN_S = 1.3, // it would reach them within this long (s), as for Bulten
  DODGE_SEE_M = 10, // and is no farther ahead than this (m): they notice a car late, which is what lets a fast one through
  DODGE_MARGIN_M = 0.3, // its path is the car's half width, the person's own, and this much more (m)
  DODGE_CLEAR_M = 0.5, // they land this far outside the path (m)
  DODGE_MS = 5, // how fast they dash sideways (m/s)
  DODGE_REACT_S = 0.3, // how long they freeze before they jump (s)
  DODGE_MAX_S = 0.6; // the longest dash (s)
const _dodgeRule: DodgeRule = { minMs: DODGE_MIN_MS, warnS: DODGE_WARN_S, pathHalfM: 0, seeM: DODGE_SEE_M },
  _incoming: Incoming = { fx: 0, fz: 0, ahead: 0, side: 0 }, // carComing writes here: no allocation per walker per car
  _landing = { x: 0, z: 0 }; // where a jump would land, checked against the houses and the water
// After dark people hurry home: they walk faster, stop less often and for less long, and never stand about where it's dark.
// Each scales with the dark (lightLevel's, 0 by day to 1 in full dark), which eases in over dusk and out over dawn, so
// nothing changes at one minute. By day every one is 1, and the crowd walks exactly as it did.
export const NIGHT_PACE_UP = 0.15; // in full dark they walk this much faster (a share of their own speed)
export const NIGHT_STOP_CUT = 0.5; // and stand this much less long at a stop (a share of the stop)
export const NIGHT_WALK_LONGER = 0.5; // and walk this much longer between stops (a share of the walk), so they stop less often
/** how round a villager is to the walls as they walk (m): a little slimmer than to cars (PERSON_RADIUS_M) */
export const PEDESTRIAN_WALL_R_M = 0.35;
export const STAND_MIN_LIGHT = 0.35; // a spot lit less than this (lightAt's, 0 … 1) is too dark to stand in: they walk on
export const DARK_WALK_ON_S = 2; // and look for a spot again this long later (s), so they stop under the next lamp they reach
const SHIRTS = ['#b5463a', '#3f6b8a', '#5c7a4a', '#7a5a8a', '#d8d4c8', '#2b3a55', '#c9862f', '#8c1c1c', '#4d4a48'],
  PANTS = ['#3a3a3a', '#2b3a55', '#4a4038', '#5a6470', '#23272b'],
  HAIR = ['#5a4632', '#2a2320', '#c9a560', '#8a8580', '#7a3f22'];

// Knock someone over with your car (the ragdolls decide what counts) and they come after you once they're up: run you
// down on foot and shove you. Calmed down, they run back to their path as after getting up (lost).
export const MAD_S = 20; // how long they stay angry once they're up after the last hit (s)
const MAD_RUN_MS = 5.5; // their chase speed (m/s): faster than your walk (4.6), slower than your sprint (8)
export const MAD_GIVE_UP_M = 60; // they give up when you get this far away
const SHOVE_REACH_M = 1.1,
  SHOVE_PUSH_M = 1.6,
  SHOVE_COOL_S = 1.5; // on foot within reach: pushes you this far, then waits this long before the next shove
export const SHOVE_HP = 5; // health a shove takes
export const MAD_SHOUT_GAP_S = 6; // the crowd shouts after a knock-down at most this often (s): a car through a group gets one shout, not a queue of them

// Talking (#718): on foot, E beside someone calm gets a line of small talk back. They stop, turn to you and stand a
// while, then walk on. Ask the same person again and again and they tire of you, until they have had time to forget.
// Now and then someone you walk past says something unasked. The lines are rolled in the crowd's own line stream.
/** how close (m) someone must be for E to talk to them: about arm's length and a step */
export const TALK_REACH_M = 2.2;
/** after each line they stand and face you this long (s), then walk on */
export const TALK_STAND_S = 5;
/** after this many lines in a row, the same person only says tired ones */
export const TIRED_AFTER = 3;
/** and forgets how much you have asked once you have left them alone this long (s) */
export const TALK_FORGET_S = 45;
/** from this dark on (lightLevel's 0 … 1), small talk is the night's: they're on their way home */
const NIGHT_TALK_DARK = 0.5;
/** someone this close (m) as you walk past on foot may say something unasked; each person rolls for it once */
export const PASS_M = 4;
/** the share of people passed who say something */
const PASS_CHANCE = 0.3;
/** after one remark, nobody makes another for this long (s), so a walk through Torget isn't a chorus */
export const PASS_GAP_S = 15;
/** whoever makes a remark stops and looks at you this long (s): a walker only faces you while standing */
const PASS_LOOK_S = 1.5;
/** someone tired of you looks at you this long (s) as they say so, then walks on: asking again doesn't hold them there */
export const TIRED_LOOK_S = 1;
/** `go person` prefers someone who will stand at least this much longer (s), time to press E before they walk on */
const VISIT_STANDING_S = 3;
/** and puts you this far from them (m): well inside TALK_REACH_M, clear of the push that keeps people off you (0.75 m) */
export const VISIT_STAND_M = 1.4;

// A driver you throw out of their car (#1763) joins the crowd, angry, and rolls their look from a stream of their own
const THROWN_SEED = 1763;

// Slättsjöbadet's bathers (#2602, bathers.ts) come when you are this near the beach (m), as many as the hour wants, out of
// the crowd's cap: the walkers want no fewer for them, but the two together never pass the cap. Seen from closer than
// the crowd spawns (90 m), a bather arrives through the gap in the fence by the road and runs down to their spot, and
// one leaving runs back up to the road and walks off along it, as anyone; from farther off, they're there, or gone
const BATHE_NEAR_M = 200;
const BATHE_UNSEEN_M = 90;
const BATHE_GATE_CLEAR_M = 30; // nobody arrives through the gap while you stand this near it: they wait until you've moved
// seen from near, one arriving starts out of sight on Slättsjövägen, at least BATHE_UNSEEN_M from you and at most this
// far along it from the gap (m), and walks in; with both ways along it in sight that far, nobody comes until you move
const ROAD_IN_MAX_M = 160,
  ROAD_IN_STEP_M = 5; // the road is looked along in steps this long (m)
// nobody comes to bathe once it's this dark (lightLevel's 0 … 1), and those there pack up and go home as dusk falls
const BATHE_DARK_MAX = 0.25;
// what a bather says, by what they do at their spot
const BATHER_LINES: Readonly<Record<BatherKind, readonly Line[]>> = {
  [BatherKind.WADING]: BATHER_WATER_LINES,
  [BatherKind.JETTY]: BATHER_WATER_LINES,
  [BatherKind.TOWEL]: BATHER_TOWEL_LINES,
  [BatherKind.COURT]: BATHER_COURT_LINES,
};
const BATHE_ASTRAY_M = 0.6;
// on their way back, someone in swimwear whose way there gets no PROGRESS_M shorter than it has been in STUCK_S (s) is
// held up: they step aside for ASIDE_S (s), and after more than STUCK_TRIES of those they stand, and try again after
// RETRY_S (s), or are put on their place once you look away (Crowd.headBack)
const STUCK_S = 2,
  PROGRESS_M = 0.5,
  ASIDE_S = 1.2,
  STUCK_TRIES = 3,
  RETRY_S = 20,
  // a way back longer by JUMP_M (m) than the step before, pushed off a jetty, say, counts afresh JUMPS_MAX times a trip
  JUMP_M = 2,
  JUMPS_MAX = 2;
// going home, through the gap in the fence once this near its middle (m): someone standing in it doesn't stop them
const THROUGH_M = 1.5;
const BATHER_SEED = 2602; // their looks have a stream of their own

type Point = { x: number; z: number };
/** Where a pedestrian is on the walk graph: road ri, from vertex a towards a + dir, t metres along; the same shape as a car's. */
export interface Npc extends Point {
  id: number; // stable while they're in the crowd (an index isn't: removals shift it), for links between people
  ri: number;
  a: number;
  dir: number;
  t: number;
  side: number;
  speed: number;
  idle: number;
  walk: number;
  h: number;
  phase: number;
  first: boolean;
  gawk: number; // s left staring at the player
  mad: number; // s left chasing the player
  cool: number; // s until they can shove again
  look: Look;
  scale: number; // their size: 1 is the standard person; drawn by render/pedestrian-meshes.ts, which owns their model
  down?: boolean; // knocked over: the ragdolls (src/game/ragdolls.ts) move them until they clear this
  lost?: number; // back on their feet off their path: they run back to it rather than snap, for at most this many more seconds
  // Standing together with the person whose id this is, turned to face them (chatH, the heading set when they paired); both
  // are cleared when either walks on. A link to another person is their id, never the object, so the crowd stays plain data
  // that copies to a worker or over the network: later links between people (groups, following) copy this shape.
  chatId?: number;
  chatH?: number;
  dodge?: Dodge; // jumping out of a car's way, while s > 0: made on the first jump and reused after
  // witnessing a crime (sim/witnesses.ts; witness-lab.ts steps it): made the first time and reused after
  witness?: Witness;
  // takes hits as health (sim/fighter.ts): the arena's dummy. The crowd steps their fighter, but where they stand and go is
  // left to whoever added them (addFighter): they don't walk the paths, and are never despawned or thinned out
  fighter?: Fighter;
  // what you have asked them (#718): made the first time you talk to them and reused after
  talk?: Talk;
  remarked?: boolean; // they have rolled for a remark as you passed, whether or not they made one: once each
  // bathing at Slättsjöbadet (#2602): their spot is their place, instead of one on the path, and they don't walk
  bathe?: Bathe;
  swimwear?: boolean; // dressed for the beach: drawn in trunks or a swimsuit (render/person-body.ts's SWIMMER), still on their way home
  towel?: string; // the colour of the towel they lie on at their spot, which they carry when they're off it
  leaving?: boolean; // a bather done for the day, on their way out through the gap in the fence to the road
  comingIn?: Point[]; // a bather arriving: the points along the road and the gap in the fence still to pass, first first
  covered?: boolean; // a sunbather whose place to lie has a car standing on it: they stand (Crowd.lyingShift)
  // in swimwear, running back to their place (Crowd.headBack): the shortest their way there has been, how long it was
  // the step before and how often it got suddenly longer, and how long since it was shortest; how many times they've been held up on the way, how long they still step aside for, and how long they've
  // stood, given up; and the crowd's update they last ran back in
  way?: {
    best: number;
    left: number;
    jumps: number;
    s: number;
    tries: number;
    asideS: number;
    restS: number;
    step: number;
  };
  hasRolledDrop?: boolean; // they have rolled for a drop (sim/drops.ts) the first time you knocked them out, whether or not it gave one: once each
  // where they stood after their last wall check, which the next one checks the move from (BuildingIndex.collide): made the
  // first time and reused after; the ragdolls set it where they get up (ragdolls.ts standUp)
  stood?: Point;
}

/** How much someone has been asked to talk, lately. */
export interface Talk {
  n: number; // lines they have said in a row, without your leaving them alone for TALK_FORGET_S
  forgetS: number; // s until they forget them
  lastId: string; // the line they said last, so the next one asked isn't the same
}

/** Someone jumping out of a car's way: frozen for the first part, then dashing sideways at (vx, vz) for the last dashS. */
export interface Dodge {
  s: number; // seconds left of the whole jump, the freeze included
  dashS: number; // the last this-many seconds of it are the dash
  vx: number; // the dash's velocity (m/s)
  vz: number;
}

/** A car as the crowd sees it: its body, and how it's moving, to tell one coming at someone. */
export type CrowdCar = CarBody & Pick<Car, 'v' | 'vh' | 'mode'> & { readonly T: { readonly toy?: boolean } }; // T.toy: an RC toy, stepped round
/** Whether n is on the phone to the police about something they saw. */
const calling = (n: Npc) => n.witness?.mode === WitnessMode.CALLING;
const pickFrom = <T>(roll: () => number, a: readonly T[]): T => a[Math.floor(roll() * a.length)];

/** What the pedestrians read from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface CrowdDeps {
  roads: Pick<RoadNetwork, 'lines' | 'forEachCell'>;
  buildings: Pick<BuildingIndex, 'footprints' | 'collide'>;
  labels: readonly Label[];
  /** how far from road ri's centre line people walk on `side` (-1 left, +1 right of the road's own direction) (m) */
  walkOffset(ri: number, side: -1 | 1): number;
  coarse: boolean; // touch screen: fewer pedestrians
  /** the hour on the game's clock, 0 to 24 (hourOf in day-cycle.ts): how busy the village is follows it */
  readonly hour: number;
  /** how dark it is, 0 by day to 1 in full dark (the street lamps' dark, lightLevel's): how people walk follows it */
  readonly dark: number;
  /** how lit the ground at (x, z) is, 0 … 1 (light-at.ts): nobody stops to stand where it's dark */
  lightAt(x: number, z: number): number;
  /** whether (x, z) is in water: nobody jumps into it */
  inWater(x: number, z: number): boolean;
  /** how deep the water at (x, z) is (m), 0 where it's dry: a chaser wades no deeper after you (#1107) */
  waterDepthAt(x: number, z: number): number;
  /** keeps someone just moved from (x0, z0) off a jetty they can't step up onto from there, wading beside it (Decks.keepOff) */
  offDeck?(o: Point, x0: number, z0: number): boolean;
  /**
   * where to head next from `from` towards `to` (into `out`), over a jetty's planks by its shore end or round them where
   * one is in the way; returns how long the whole way is (m) (Decks.wayOver)
   */
  wayOver?(from: Point, to: Point, out: Point): number;
  rnd(): number; // the game's seeded stream, so the rolls stay in the order they were
  pick<T>(a: readonly T[]): T;
  /** moves a walker on to the next segment at a junction of `graph` */
  advance(n: Npc, graph: Map<string, number[]>): void;
  cars: readonly CrowdCar[];
  /** a car drives into n: true takes n out of the crowd's hands (n.down) instead of pushing them aside. Unset, everyone is pushed. */
  readonly hit?: ((n: Npc, car: Point) => boolean) | null;
  readonly player: Point; // angry pedestrians run at it
  readonly riding: boolean;
  /** what you ride that isn't a car (a horse, lab horses), as round as it is (m): people are kept out of it. Null in a car, which pushes them itself */
  readonly rideRadiusM?: number | null;
  readonly raggar?: number; // the Raggarpoäng of the car you drive (0 on foot): a loud car draws glances from further off
  /** the player is out of reach (before Start, in a safehouse, or on the Gripen! or Däckad! card, put somewhere else after it): angry pedestrians give up */
  readonly outOfReach: boolean;
  /** nobody walks the streets (the arena has the village to itself): everyone but the fighters goes, and nobody new comes */
  readonly emptied?: boolean;
  toast(msg: string): void;
  /** shows a line once the toast on screen has cleared: the shout after a knock-down waits for the police line it would cover */
  sayLater(line: string): void;
  /** what people say over their heads (#213): small talk and remarks. Unset, nobody says anything unasked, and E still talks */
  readonly speech?: Pick<Speech, 'say' | 'hush'> | null;
  /** an angry pedestrian pushes the player (dx, dz) metres and takes hp health; the game keeps the player out of walls,
   * and false is a player it can't reach: up on a car's roof or in the air */
  shove(dx: number, dz: number, hp: number): boolean;
}

/** Whether n is calm: on their feet, not angry, not jumping from a car and not busy with a crime they saw. */
export function calm(n: Npc): boolean {
  return !n.down && n.mad <= 0 && !(n.dodge && n.dodge.s > 0) && !witnessing(n.witness);
}

/** The pedestrians around the player: a crowd as busy as the area, walking the streets and paths. */
export class Crowd {
  /** the live pedestrians, in spawn order */
  readonly npcs: Npc[] = [];
  private readonly g: CrowdDeps;
  private readonly max: number; // count around the player in the busiest places
  private readonly dens = new Map<string, number>(); // 50 m cell -> density (0..1)
  // every road and path is walkable: junction graph plus a grid of segments to spawn on
  private readonly wnodes = new Map<string, number[]>();
  private readonly walkGrid = new Map<string, number[]>();
  private readonly R: RoadLine[];
  private readonly collide: BuildingIndex['collide'];
  private npcT = 0; // s until the next spawn check
  private npcX = 1e9; // where the player was at the last spawn check (m)
  private npcZ = 1e9;
  private readonly lineRnd = makeRnd(2910); // own stream: who shouts what doesn't shift the game's rolls
  private readonly thrownRnd = makeRnd(THROWN_SEED); // own stream: a thrown-out driver's look doesn't shift the game's rolls
  private readonly batherRnd = makeRnd(BATHER_SEED); // own stream: the bathers' looks don't shift the game's rolls
  private shoutT = 0; // s until someone knocked down can shout again
  private passT = 0; // s until someone you pass can make a remark again
  private steps = 0; // updates so far: whether someone running back to their place did so the update before (headBack)
  private nextId = 1; // the id the next person to join the crowd gets
  private seenFrom: Point = { x: 0, z: 0 }; // update's T: you or your car, where headBack's bathers are seen from

  constructor(g: CrowdDeps) {
    this.g = g;
    this.max = g.coarse ? NPC_MAX_COARSE : NPC_MAX;
    this.R = g.roads.lines;
    this.collide = g.buildings.collide.bind(g.buildings);
    const { dens, wnodes, walkGrid } = this,
      cnt = new Map<string, number>();
    for (const b of g.buildings.footprints) {
      const k = Math.floor((b.x0 + b.x1) / 2 / RC) + ',' + Math.floor((b.z0 + b.z1) / 2 / RC);
      cnt.set(k, (cnt.get(k) || 0) + 1);
    }
    g.roads.forEachCell((x, z) => {
      const k = x + ',' + z,
        cx = (x + 0.5) * RC,
        cz = (z + 0.5) * RC;
      let n = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += cnt.get(x + i + ',' + (z + j)) || 0;
      let d = 0.04 + Math.min(1, n / 16) * 0.66;
      for (const l of g.labels)
        if (l.k === LabelKind.PLACE) d += 0.45 * Math.max(0, 1 - Math.hypot(l.x - cx, l.z - cz) / 110);
      for (const o of NPC_ZONES) if (Math.hypot(o.x - cx, o.z - cz) < o.r) d *= o.m;
      dens.set(k, Math.min(1, d));
    });
    this.R.forEach((r, ri) => {
      r.p.forEach((p, vi) => {
        const k = nodeKey(p);
        let l = wnodes.get(k);
        if (!l) {
          l = [];
          wnodes.set(k, l);
        }
        l.push(ri, vi);
        if (!vi) return;
        const q = r.p[vi - 1],
          c = Math.floor((p[0] + q[0]) / 2 / RC) + ',' + Math.floor((p[1] + q[1]) / 2 / RC);
        let s = walkGrid.get(c);
        if (!s) {
          s = [];
          walkGrid.set(c, s);
        }
        s.push(ri, vi - 1);
      });
    });
  }

  private densAt(x: number, z: number) {
    return this.dens.get(Math.floor(x / RC) + ',' + Math.floor(z / RC)) || 0;
  }

  private segLen(r: RoadLine, a: number, b: number) {
    return Math.max(0.01, Math.hypot(r.p[b][0] - r.p[a][0], r.p[b][1] - r.p[a][1]));
  }

  private spawn(T: Point, minD: number) {
    const { rnd, pick } = this.g,
      { R } = this;
    for (let t = 0; t < 12; t++) {
      const ang = rnd() * Math.PI * 2,
        dist = minD + rnd() * (NPC_NEAR - minD),
        x = T.x + Math.sin(ang) * dist,
        z = T.z + Math.cos(ang) * dist;
      const l = this.walkGrid.get(Math.floor(x / RC) + ',' + Math.floor(z / RC));
      if (!l || rnd() > this.densAt(x, z)) continue;
      const i = Math.floor((rnd() * l.length) / 2) * 2,
        ri = l[i],
        fwd = rnd() < 0.5,
        a = fwd ? l[i + 1] : l[i + 1] + 1;
      const n: Npc = {
        ri,
        a,
        dir: fwd ? 1 : -1,
        t: rnd() * this.segLen(R[ri], l[i + 1], l[i + 1] + 1),
        side: rnd() < 0.5 ? 1 : -1,
        speed: 1.05 + rnd() * 0.45,
        idle: rnd() < 0.3 ? 2 + rnd() * 10 : 0,
        walk: 10 + rnd() * 30,
        id: this.nextId++,
        x: 0,
        z: 0,
        h: 0,
        phase: 0,
        first: true,
        gawk: 0,
        mad: 0,
        cool: 0,
        scale: 1,
        look: { shirt: pick(SHIRTS), pants: pick(PANTS), hair: pick(HAIR) },
      };
      n.scale = 0.92 + rnd() * 0.14;
      this.npcs.push(n);
      return;
    }
  }

  /**
   * A fighter (sim/fighter.ts) joins the crowd at (x, z), facing h, in `look`: hit, stared at and knocked over as anyone
   * is, but standing where they're put. Whoever adds them moves them, and takes them away again (removeFighter).
   */
  addFighter(x: number, z: number, h: number, look: Look, fighter: Fighter): Npc {
    const at = this.nearestSegment(x, z),
      n: Npc = {
        id: this.nextId++,
        ri: at.ri,
        a: at.a,
        dir: 1,
        t: at.t,
        side: at.side,
        speed: 0,
        idle: 0,
        walk: 0,
        x,
        z,
        h,
        phase: 0,
        first: true,
        gawk: 0,
        mad: 0,
        cool: 0,
        scale: 1,
        look,
        fighter,
      };
    this.npcs.push(n);
    return n;
  }

  /** Takes the fighter n out of the crowd. */
  removeFighter(n: Npc) {
    const i = this.npcs.indexOf(n);
    if (i >= 0) this.remove(i);
  }

  /**
   * A driver thrown out of their car (#1763) joins the crowd at (x, z), facing h, and is angry: once the ragdolls have
   * them back on their feet they glare, and come after you on foot. Their place on the path is the nearest walk segment,
   * which they run back to once they calm down.
   */
  addThrown(x: number, z: number, h: number): Npc {
    const roll = this.thrownRnd,
      at = this.nearestSegment(x, z),
      n: Npc = {
        id: this.nextId++,
        ri: at.ri,
        a: at.a,
        dir: 1,
        t: at.t,
        side: at.side,
        speed: 1.05 + roll() * 0.45,
        idle: 0,
        walk: 10 + roll() * 30,
        x,
        z,
        h,
        phase: 0,
        first: true,
        gawk: 0,
        mad: MAD_S,
        cool: 0,
        scale: 0.92 + roll() * 0.14,
        look: { shirt: pickFrom(roll, SHIRTS), pants: pickFrom(roll, PANTS), hair: pickFrom(roll, HAIR) },
      };
    this.npcs.push(n);
    return n;
  }

  /**
   * Brings Slättsjöbadet's bathers up or down to as many as the hour wants while T is near the beach, none otherwise:
   * all at once after a jump, else one a check. Returns how many there are now.
   */
  private bathers(T: Point, jump: boolean): number {
    const { npcs } = this,
      near = Math.hypot(T.x - BEACH_LABEL.x, T.z - BEACH_LABEL.z) < BATHE_NEAR_M,
      want = this.g.emptied || !near || this.g.dark >= BATHE_DARK_MAX ? 0 : bathersAt(this.g.hour);
    let have = 0;
    for (const n of npcs) if (n.bathe) have++;
    // the spots fill in their order, so the first free one below `want` is the next to take
    for (let spot = 0; spot < want && have < want; spot++) {
      if (this.batherAt(spot)) continue;
      const s = BATHER_SPOTS[spot],
        seen = !jump && Math.hypot(s.x - T.x, s.z - T.z) < BATHE_UNSEEN_M;
      if (seen && Math.hypot(WAY_IN.x - T.x, WAY_IN.z - T.z) < BATHE_GATE_CLEAR_M) break;
      const road = seen ? this.roadIn(T) : null;
      if (seen && !road) break;
      this.addBather(spot, road?.shift() ?? s, road ?? undefined); // from the road's far end, then along it
      have++;
      if (!jump) break;
    }
    if (have > want) {
      // the last spot to fill is the first to leave: someone calm, unseen from far off, else up the road, if need be
      // turning back on the way down to the water
      for (let spot = BATHER_SPOTS.length - 1; spot >= 0; spot--) {
        const n = this.batherAt(spot);
        if (!n || !calm(n)) continue;
        if (Math.hypot(n.x - T.x, n.z - T.z) > THIN_MIN_M) this.remove(npcs.indexOf(n));
        else this.sendHome(n);
        have--;
        break;
      }
    }
    return have;
  }

  private batherAt(spot: number): Npc | null {
    for (const n of this.npcs) if (n.bathe?.spot === spot) return n;
    return null;
  }

  // a bather for `spot` turns up at `from`: at the spot itself, or out of sight on the road, and runs down to it (lost)
  // past the points of `comingIn`, the last of them the gap in the fence
  private addBather(spot: number, from: Point, comingIn?: Point[]) {
    const roll = this.batherRnd,
      s = BATHER_SPOTS[spot],
      n: Npc = {
        id: this.nextId++,
        ri: 0, // not on a path: their spot is their place (placeOf)
        a: 0,
        dir: 1,
        t: 0,
        side: 1,
        speed: 1.05 + roll() * 0.45,
        idle: 0,
        walk: 10 + roll() * 30,
        x: from.x,
        z: from.z,
        h: s.h,
        phase: 0,
        first: true,
        gawk: 0,
        mad: 0,
        cool: 0,
        scale: 0.92 + roll() * 0.14, // as anyone's
        look: batherLook(roll, HAIR),
        bathe: { spot },
        swimwear: true,
        towel: s.kind === BatherKind.TOWEL ? towelColour(roll) : undefined,
        comingIn,
      };
    if (from !== s) n.lost = Math.max(LOST_MAX_S, Math.hypot(s.x - from.x, s.z - from.z) / (n.speed * LOST_RUN) + 2);
    this.npcs.push(n);
  }

  /**
   * The way in for a bather who comes while you're near (T): from a place on Slättsjövägen out of your sight, along the
   * road to the gap in the fence. Its points, the first where they start and the last the gap; null when the road stays
   * in sight for ROAD_IN_MAX_M both ways. Once per arrival, not per frame.
   */
  private roadIn(T: Point): Point[] | null {
    const at = this.nearestSegment(WAY_IN.x, WAY_IN.z),
      p = this.R[at.ri].p;
    let best: Point[] | null = null,
      bestM = Infinity;
    for (const dir of [1, -1]) {
      const way: Point[] = [WAY_IN];
      let prevX = WAY_IN.x,
        prevZ = WAY_IN.z,
        along = 0;
      // from the gap onto the road, then from vertex to vertex away from it
      for (let i = dir > 0 ? at.a + 1 : at.a; i >= 0 && i < p.length && along < ROAD_IN_MAX_M; i += dir) {
        const [vx, vz] = p[i],
          L = Math.hypot(vx - prevX, vz - prevZ);
        let found = false;
        for (let u = Math.min(ROAD_IN_STEP_M, L); u <= L && along + u < ROAD_IN_MAX_M; u += ROAD_IN_STEP_M) {
          const x = prevX + ((vx - prevX) * u) / L,
            z = prevZ + ((vz - prevZ) * u) / L;
          if (Math.hypot(x - T.x, z - T.z) > BATHE_UNSEEN_M) {
            way.push({ x, z });
            if (along + u < bestM) {
              best = way;
              bestM = along + u;
            }
            found = true;
            break;
          }
        }
        if (found) break;
        way.push({ x: vx, z: vz });
        along += L;
        prevX = vx;
        prevZ = vz;
      }
    }
    return best ? best.reverse() : null;
  }

  // a bather done for the day goes back to the road through the gap in the fence and walks off along it, still in swimwear
  private sendHome(n: Npc) {
    const from = n.comingIn ? n : WAY_IN, // still out on the road: they walk off from there, not in to the gap first
      at = this.nearestSegment(from.x, from.z);
    n.bathe = undefined;
    n.leaving = !n.comingIn;
    n.comingIn = undefined;
    n.way = undefined; // a way of its own: how near they got to their spot counts for nothing on the way to the gap
    n.ri = at.ri;
    n.a = at.a;
    n.t = at.t;
    n.side = at.side;
    n.dir = 1;
    n.idle = 0;
    const { x, z } = this.pathSpot(n);
    n.lost = Math.max(LOST_MAX_S, Math.hypot(x - n.x, z - n.z) / (n.speed * LOST_RUN) + 2);
  }

  // the walk segment closest to (x, z), from the cells around it, or from every road when none is near: once per thrown driver, not per frame
  private nearestSegment(x: number, z: number) {
    const { R } = this,
      best = { ri: 0, a: 0, t: 0, side: 1, d: Infinity },
      cx = Math.floor(x / RC),
      cz = Math.floor(z / RC);
    const tryOne = (ri: number, a: number) => {
      const A = R[ri].p[a],
        B = R[ri].p[a + 1],
        L = this.segLen(R[ri], a, a + 1),
        dx = (B[0] - A[0]) / L,
        dz = (B[1] - A[1]) / L,
        t = Math.max(0, Math.min(L, (x - A[0]) * dx + (z - A[1]) * dz)),
        ex = x - (A[0] + dx * t),
        ez = z - (A[1] + dz * t),
        d = Math.hypot(ex, ez);
      if (d >= best.d) return;
      best.ri = ri;
      best.a = a;
      best.t = t;
      best.d = d;
      best.side = -dz * ex + dx * ez < 0 ? -1 : 1; // the side of the segment they stand on: walkOffset's side, for dir 1
    };
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const l = this.walkGrid.get(cx + i + ',' + (cz + j));
        if (l) for (let k = 0; k < l.length; k += 2) tryOne(l[k], l[k + 1]);
      }
    if (best.d === Infinity)
      for (let ri = 0; ri < R.length; ri++) for (let a = 0; a < R[ri].p.length - 1; a++) tryOne(ri, a);
    return best;
  }

  private line(lines: readonly Line[]): Line {
    return pickLine(this.lineRnd, lines);
  }

  /** Whether n can be talked to: calm and on their feet, not chasing you, jumping from a car or busy with a crime they saw. */
  canTalk(n: Npc): boolean {
    return !n.fighter && calm(n) && !n.lost;
  }

  /** The nearest person within TALK_REACH_M of (x, z) who can be talked to, or null. */
  nearestToTalk(x: number, z: number): Npc | null {
    let best: Npc | null = null,
      bestD = TALK_REACH_M;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestD && this.canTalk(n)) {
        best = n;
        bestD = d;
      }
    }
    return best;
  }

  /**
   * You talk to n: they stop, turn to you and say a line of small talk (the night's after dark), or, asked too often,
   * a tired one. The line is said over their head when the crowd has speech; null when n can't talk now.
   */
  talkTo(n: Npc): Line | null {
    if (!this.canTalk(n)) return null;
    n.talk ??= { n: 0, forgetS: 0, lastId: '' }; // made the first time, reused after
    const talk = n.talk;
    let line: Line;
    if (talk.n >= TIRED_AFTER) line = TIRED_LINES[Math.min(talk.n - TIRED_AFTER, TIRED_LINES.length - 1)]!;
    else {
      const pool = n.bathe
        ? BATHER_LINES[BATHER_SPOTS[n.bathe.spot].kind]
        : this.g.dark >= NIGHT_TALK_DARK
          ? NIGHT_CHAT_LINES
          : CHAT_LINES;
      line = this.line(pool);
      if (line.id === talk.lastId) line = this.line(pool); // once more, so asking twice seldom gets the same line
    }
    const tired = talk.n >= TIRED_AFTER;
    talk.n++;
    talk.forgetS = TALK_FORGET_S;
    talk.lastId = line.id;
    if (tired) {
      // a look as they say it, then on their way: a stand under way is cut short, never made longer, so pressing E
      // again can't keep them standing there
      n.idle = n.idle > 0 ? Math.min(n.idle, TIRED_LOOK_S) : TIRED_LOOK_S;
      n.gawk = n.idle;
    } else {
      // standing, they face you while they gawk; after dark less long, as their line says they're on their way home
      const standS = TALK_STAND_S * (1 - NIGHT_STOP_CUT * this.g.dark);
      n.idle = Math.max(n.idle, standS);
      n.gawk = Math.max(n.gawk, standS);
    }
    n.remarked = true; // spoken to, they don't also greet you as you leave
    this.g.speech?.say({ kind: SpeakerKind.PEDESTRIAN, id: n.id }, line, { asked: true });
    return line;
  }

  /**
   * The nearest person anywhere who can be talked to, someone standing still before anyone walking, as they stay put:
   * whom `go person` takes you to. Null when nobody can be.
   */
  nearestToVisit(x: number, z: number): Npc | null {
    let best: Npc | null = null,
      bestD = Infinity;
    for (const n of this.npcs) {
      if (!this.canTalk(n)) continue;
      const d = Math.hypot(n.x - x, n.z - z) + (n.idle > VISIT_STANDING_S ? 0 : 1e6); // anyone standing beats anyone walking
      if (d < bestD) {
        best = n;
        bestD = d;
      }
    }
    return best;
  }

  /** The person whose id this is, or null when they have left the crowd. */
  byId(id: number): Npc | null {
    for (const n of this.npcs) if (n.id === id) return n;
    return null;
  }

  // the nearest calm person you pass on foot, who hasn't yet, rolls for a remark: once a spawn check, after the last
  // remark's gap
  private remark() {
    const { player, riding, outOfReach, speech } = this.g;
    if (!speech || riding || outOfReach || this.passT > 0) return;
    let best: Npc | null = null,
      bestD = PASS_M;
    for (const n of this.npcs) {
      if (n.remarked) continue;
      const d = Math.hypot(n.x - player.x, n.z - player.z);
      if (d < bestD && this.canTalk(n)) {
        best = n;
        bestD = d;
      }
    }
    if (!best) return;
    best.remarked = true;
    if (this.lineRnd() >= PASS_CHANCE) return;
    best.gawk = Math.max(best.gawk, PASS_LOOK_S);
    best.idle = Math.max(best.idle, PASS_LOOK_S); // facing you counts only while they stand
    speech.say({ kind: SpeakerKind.PEDESTRIAN, id: best.id }, this.line(PASSING_LINES));
    this.passT = PASS_GAP_S;
  }

  private updateNpc(n: Npc, dt: number) {
    if (n.down) {
      if (n.chatId !== undefined) this.unpair(n); // knocked over: the one they stood with faces their own way again
      // knocked over mid-jump, by a car or a shot: the jump is over, so it mustn't resume along the old car's line once they're up
      if (n.dodge) n.dodge.s = 0;
      if (n.witness) dropWitness(n.witness); // and a call they were making is dropped
      this.g.speech?.hush(SpeakerKind.PEDESTRIAN, n.id); // and a line they were saying is cut off
      return;
    }
    if (n.talk && n.talk.n > 0) {
      n.talk.forgetS -= dt;
      if (n.talk.forgetS <= 0) n.talk.n = 0; // left alone long enough, they'll chat again
    }
    const { rnd, advance, player, riding, outOfReach, toast, shove } = this.g,
      { R } = this,
      x0 = n.x,
      z0 = n.z;
    const d0 = this.densAt(n.x, n.z),
      mad = n.mad > 0;
    let stopped = false; // stopped walking this step: they pair up once they're where they'll stand
    if (n.gawk > 0) n.gawk -= dt;
    // a jump is over once they're angry: chasing you beats it, and it mustn't wait to resume along an old car's line
    if (mad && n.dodge) n.dodge.s = 0;
    else if (!mad && !(n.dodge && n.dodge.s > 0)) {
      // a sunbather is judged where their body lies, not at their feet
      this.lyingShift(n);
      n.x += _lie.x;
      n.z += _lie.z;
      this.spotCar(n);
      n.x -= _lie.x;
      n.z -= _lie.z;
    }
    const dodge = !mad && n.dodge && n.dodge.s > 0 ? n.dodge : null;
    // witnessing a crime: looking, calling or running, unless a chase or a car's jump comes first
    const watch = !mad && !dodge && witnessing(n.witness) ? n.witness : null;
    if (n.chatId !== undefined && (mad || dodge || watch || n.idle <= 0)) this.unpair(n); // walked on, after the player or jumped from a car
    if (mad) {
      // chasing: their place on the path waits for them
      n.mad -= dt;
      n.cool -= dt;
    } else if (dodge) {
      // jumping out of a car's way: their place on the path waits for them, as in a chase
    } else if (watch) {
      // witnessing: their place on the path waits for them too
      if (watch.mode !== WitnessMode.SCARED) n.phase *= 0.8;
    } else if (n.bathe) {
      // at their spot, or on their way back to it: they don't walk a path, but stand still for a talk all the same
      if (n.idle > 0) n.idle -= dt;
      if (!n.lost) n.phase *= 0.8;
    } else if (n.swimwear && n.lost) {
      // a bather on their way home to the road: their place on it waits for them, or they'd be put on it far along
    } else if (n.idle > 0) {
      n.idle -= dt;
      n.phase *= 0.8;
    } else {
      const dark = this.g.dark,
        pace = 1 + NIGHT_PACE_UP * dark;
      n.t += n.speed * pace * dt;
      n.phase += n.speed * pace * dt * 2.1;
      n.walk -= dt;
      if (n.walk <= 0) {
        // each stop rolls the same two numbers by day and by night; a walker in the dark rolls nothing until they reach light
        if (dark > 0 && this.g.lightAt(n.x, n.z) < STAND_MIN_LIGHT) n.walk = DARK_WALK_ON_S;
        else {
          n.idle = (3 + rnd() * 12) * (1 - NIGHT_STOP_CUT * dark);
          n.walk = (12 + rnd() * 40 * (1.2 - d0)) * (1 + NIGHT_WALK_LONGER * dark); // busy places: shorter walks between stops
          stopped = !n.lost; // not while running back to their path
        }
      }
    }
    let r = R[n.ri],
      L = this.segLen(r, n.a, n.a + n.dir);
    for (let g = 0; n.t >= L && g < 8; g++) {
      n.t -= L;
      advance(n, this.wnodes);
      r = R[n.ri];
      L = this.segLen(r, n.a, n.a + n.dir);
    }
    const { x: px, z: pz, dx, dz } = this.placeOf(n); // their place on the path or their spot, and the way along it
    const k = n.first ? 1 : Math.min(1, dt * 4);
    let rx = 0,
      rz = 0,
      placed = false;
    if (mad) {
      const ex = player.x - n.x,
        ez = player.z - n.z,
        d = Math.hypot(ex, ez),
        run = Math.min(d - SHOVE_REACH_M, MAD_RUN_MS * dt),
        s = run / d;
      if (d > MAD_GIVE_UP_M || outOfReach) n.mad = 0;
      // riding, you're out of their hands: they wait where they are, glaring, rather than run into it (and get knocked
      // down again); nor do they go into the water after you, or deeper into it, but wait until they give up (#1107)
      else if (
        d > SHOVE_REACH_M &&
        !riding &&
        this.g.waterDepthAt(n.x + ex * s, n.z + ez * s) <= this.g.waterDepthAt(n.x, n.z)
      ) {
        n.x += ex * s;
        n.z += ez * s;
        n.phase += run * 2.1;
      } else {
        n.phase *= 0.8; // standing in reach, or waiting you out as you ride or in the water: the legs settle, as when idle
        if (!riding && d <= SHOVE_REACH_M && n.cool <= 0 && d > 0.01) {
          n.cool = SHOVE_COOL_S;
          if (shove((ex / d) * SHOVE_PUSH_M, (ez / d) * SHOVE_PUSH_M, SHOVE_HP)) toast(quoted(this.line(SHOVE_LINES)));
        }
      }
      // a chase can take them far from their place on the path: time enough to run all the way back, as after getting up
      if (n.mad <= 0) n.lost = Math.max(LOST_MAX_S, Math.hypot(px - n.x, pz - n.z) / (n.speed * LOST_RUN) + 2);
    } else if (dodge) {
      const was = dodge.s;
      dodge.s -= dt;
      // the dash: sideways out of the car's path, legs going; the freeze before it stands them still. s is how much of this
      // step falls in the dash
      const s = Math.min(was, dodge.dashS) - Math.max(dodge.s, 0);
      if (s > 0) {
        n.x += dodge.vx * s;
        n.z += dodge.vz * s;
        rx = dodge.vx / DODGE_MS;
        rz = dodge.vz / DODGE_MS;
        n.phase += DODGE_MS * s * 2.1;
      }
      if (dodge.s <= 0) {
        dodge.s = 0;
        n.lost = Math.max(LOST_MAX_S, Math.hypot(px - n.x, pz - n.z) / (n.speed * LOST_RUN) + 2); // back to the path, as after a fall
      }
    } else if (watch?.mode === WitnessMode.SCARED) {
      // running from where they last saw you (the crowd's player is where you got out of a car, not the car), straight
      // away; the walls stop them as walking does. Back to their path afterwards, as after a fall
      const ex = n.x - watch.lookX,
        ez = n.z - watch.lookZ,
        d = Math.hypot(ex, ez);
      if (d > 0.01) {
        rx = ex / d;
        rz = ez / d;
        const s = SCARED_RUN_MS * dt;
        n.x += rx * s;
        n.z += rz * s;
        n.phase += s * 2.1;
      }
      n.lost = Math.max(LOST_MAX_S, Math.hypot(px - n.x, pz - n.z) / (n.speed * LOST_RUN) + 2);
    } else if (watch) {
      // standing where they saw it: frozen, or on the phone
    } else if (n.lost && n.swimwear) {
      placed = this.headBack(n, px, pz, dt);
      rx = _dir.x;
      rz = _dir.z;
    } else if (n.lost) {
      const ex = px - n.x,
        ez = pz - n.z,
        d = Math.hypot(ex, ez),
        s = n.speed * LOST_RUN * dt;
      n.lost -= dt;
      if (d <= s || n.lost <= 0) {
        n.lost = 0;
        n.x = px;
        n.z = pz;
      } else {
        rx = ex / d;
        rz = ez / d;
        n.x += rx * s;
        n.z += rz * s;
        n.phase += s * 2.1;
      }
    } else if (n.bathe && Math.hypot(px - n.x, pz - n.z) > BATHE_ASTRAY_M) {
      // shoved off their spot (off the jetty into the pool, say): they walk back to it rather than glide
      n.lost = Math.max(LOST_MAX_S, Math.hypot(px - n.x, pz - n.z) / (n.speed * LOST_RUN) + 2);
    } else {
      n.x += (px - n.x) * k;
      n.z += (pz - n.z) * k;
    }
    // from (px, pz), not n.x/n.z: they still trail their place on the path and ease the rest of the way after stopping
    if (stopped) this.pairUp(n, px, pz);
    if (this.standClear(n, true)) return;
    if (!placed) this.g.offDeck?.(n, x0, z0); // put on their place, up on a jetty from the water: not pushed back off it
    // walking: face the way along the path; standing around: glance at the player when they come close, or stare while gawking,
    // else face whoever they stand with; angry: glare at the player
    const ph = Math.hypot(player.x - n.x, player.z - n.z),
      want =
        n.mad > 0
          ? Math.atan2(player.x - n.x, -(player.z - n.z))
          : rx || rz
            ? Math.atan2(rx, -rz)
            : watch
              ? Math.atan2(watch.lookX - n.x, -(watch.lookZ - n.z)) // at the noise, or at you once they saw you
              : dodge
                ? n.h // startled by a car: frozen as they were, for a moment
                : n.idle > 0
                  ? ph < glanceRangeM(this.g.riding ? (this.g.raggar ?? 0) : 0) || n.gawk > 0
                    ? Math.atan2(player.x - n.x, -(player.z - n.z))
                    : (n.chatH ?? n.h)
                  : Math.atan2(dx, -dz);
    n.h = n.first ? want : wrap(n.h + wrap(want - n.h) * Math.min(1, dt * 5));
    n.first = false; // drawn by render/pedestrian-meshes.ts, between this step and the last
  }

  /**
   * A bather, or one in swimwear going home, runs back to their place (px, pz) one step (dt), the way they run into
   * `_dir`: round a jetty's planks or over them by its shore end, and out through the gap in the fence first when going
   * home. However long it takes: not put there while you watch. Whatever holds them up (you, a car, a fence), after
   * STUCK_S without getting nearer they step aside and try again; after STUCK_TRIES of those they stand still, trying
   * again now and then, and are put on their place once you're out of sight. True when put there so.
   */
  private headBack(n: Npc, px: number, pz: number, dt: number): boolean {
    n.way ??= { best: Infinity, left: Infinity, jumps: 0, s: 0, tries: 0, asideS: 0, restS: 0, step: 0 }; // made once a way back
    const way = n.way;
    if (way.step !== this.steps - 1) {
      // a way back of its own, after a chase, a car's jump or a fall: how far they got on the last one counts for nothing
      way.best = Infinity;
      way.left = Infinity; // so the first step of it never reads as a push-off
      way.jumps = 0;
      way.s = 0;
      way.tries = 0;
      way.asideS = 0;
      way.restS = 0;
    }
    way.step = this.steps;
    const unseen =
      Math.hypot(n.x - this.seenFrom.x, n.z - this.seenFrom.z) > BATHE_UNSEEN_M &&
      Math.hypot(px - this.seenFrom.x, pz - this.seenFrom.z) > BATHE_UNSEEN_M;
    _dir.x = 0;
    _dir.z = 0;
    n.lost = Math.max((n.lost ?? 0) - dt, dt); // on their way until there, as long as it takes
    // through the gap once near it, round anyone standing in it
    if (n.leaving && Math.hypot(n.x - WAY_IN.x, n.z - WAY_IN.z) < THROUGH_M) {
      n.leaving = undefined;
      way.best = Infinity; // on to the road: a way of its own
      way.left = Infinity;
    }
    // coming in, along the road and through the gap, one point after the next
    const next = n.comingIn?.[0];
    if (next && Math.hypot(n.x - next.x, n.z - next.z) < THROUGH_M) {
      n.comingIn!.shift();
      if (!n.comingIn!.length) n.comingIn = undefined;
      way.best = Infinity; // on to the next: a way of its own
      way.left = Infinity;
    }
    const via0 = n.comingIn?.[0];
    if (unseen && way.tries > 0) {
      this.backAt(n, px, pz); // held up where you can't see: there already
      return true;
    }
    if (way.tries > STUCK_TRIES) {
      n.phase *= 0.8; // given up: standing, waiting for you to look away
      way.restS += dt;
      if (way.restS >= RETRY_S) {
        // and now and then trying again: what was in the way may have gone
        way.tries = 0;
        way.best = Infinity;
        way.restS = 0;
        way.s = 0;
      }
      return false;
    }
    _to.x = n.leaving ? WAY_IN.x : (via0?.x ?? px);
    _to.z = n.leaving ? WAY_IN.z : (via0?.z ?? pz);
    let via: Point = _to,
      left = Math.hypot(_to.x - n.x, _to.z - n.z); // the way still to go
    if (this.g.wayOver) {
      left = this.g.wayOver(n, _to, _via);
      via = _via;
    }
    // pushed off the planks on the way, the way is suddenly longer: it counts afresh, the first JUMPS_MAX times a trip
    if (left > way.left + JUMP_M && way.jumps < JUMPS_MAX) {
      way.best = left;
      way.jumps++;
    }
    way.left = left;
    // getting somewhere is the way still to go getting shorter than it ever was: not where they are, as someone
    // pushed back off a jetty each time they reach the car on it gets about, but never nearer
    if (left < way.best - PROGRESS_M) {
      way.best = left;
      way.s = 0;
    } else {
      way.s += dt;
      if (way.s >= STUCK_S) {
        way.s = 0;
        way.tries++;
        way.asideS = ASIDE_S;
      }
    }
    const ex = via.x - n.x,
      ez = via.z - n.z,
      d = Math.hypot(ex, ez),
      s = n.speed * LOST_RUN * dt;
    if (d <= s) {
      n.x = via.x;
      n.z = via.z;
      if (!n.leaving && !n.comingIn && via.x === px && via.z === pz) this.backAt(n, px, pz);
      return false;
    }
    _dir.x = ex / d;
    _dir.z = ez / d;
    if (way.asideS > 0) {
      // aside, to the left one try and the right the next, then on again
      way.asideS -= dt;
      const k = way.tries % 2 ? 1 : -1,
        ax = -_dir.z * k;
      _dir.z = _dir.x * k;
      _dir.x = ax;
    }
    n.x += _dir.x * s;
    n.z += _dir.z * s;
    n.phase += s * 2.1;
    return false;
  }

  // n is back at their place (px, pz): no longer lost, nor held up
  private backAt(n: Npc, px: number, pz: number) {
    n.x = px;
    n.z = pz;
    n.lost = 0;
    n.leaving = undefined;
    n.comingIn = undefined;
    n.way = undefined;
  }

  /**
   * Pushes n out of the cars, out of your way on foot and out of the house walls. `knocks`: a car that can (CrowdDeps.hit)
   * knocks them over instead, and they're angry once up; a fighter is only pushed, as a hit costs a star. True when knocked over.
   */
  private standClear(n: Npc, knocks: boolean): boolean {
    const { cars, hit, player, riding, rideRadiusM, sayLater } = this.g;
    this.lyingShift(n); // a sunbather meets a car where their body lies, not at their feet
    for (const c of cars) {
      const bx = n.x + _lie.x,
        bz = n.z + _lie.z;
      if (Math.abs(bx - c.x) > c.T.lengthM || Math.abs(bz - c.z) > c.T.lengthM) continue;
      nearestOnSpine(c, bx, bz, _onCar);
      const ex = bx - _onCar.x,
        ez = bz - _onCar.z,
        d = Math.hypot(ex, ez),
        apart = bodyRadius(c) + PERSON_RADIUS_M;
      if (d < apart && d > 0.01) {
        if (knocks && hit?.(n, c)) {
          // knocked over by your car: angry once they're up (another hit starts the time again)
          if (n.mad <= 0 && this.shoutT <= 0) {
            sayLater(quoted(this.line(MAD_LINES)));
            this.shoutT = MAD_SHOUT_GAP_S;
          }
          n.mad = MAD_S;
          n.down = true;
          return true;
        }
        // pushed aside: their legs go as they're shoved, and they run back to their path after, rather than glide there
        n.x += (ex / d) * (apart - d);
        n.z += (ez / d) * (apart - d);
        if (Math.abs(c.v) < PUSH_CAR_MIN_MS) continue;
        n.phase += (apart - d) * 2.1;
        if (knocks && n.mad <= 0 && !n.lost && apart - d > PUSHED_LOST_M) n.lost = LOST_MAX_S; // a fighter has no path to go back to
      }
    }
    // out of your way on foot, or of the horse you ride, which stands where you sit
    const clearM = !riding ? CLEAR_OF_YOU_M : rideRadiusM ? rideRadiusM + PERSON_RADIUS_M : 0;
    if (clearM > 0) {
      const ex = n.x - player.x,
        ez = n.z - player.z,
        d = Math.hypot(ex, ez);
      if (d < clearM && d > 0.01) {
        n.x += (ex / d) * (clearM - d);
        n.z += (ez / d) * (clearM - d);
      }
    }
    // from where they stood after their last collide, so whatever moved them since (their own steps, a shove, a step
    // back from a shot, a stumble) goes into a room only through its door
    let stood = n.stood;
    if (!stood) {
      stood = { x: n.x, z: n.z };
      n.stood = stood;
    }
    this.collide(n, PEDESTRIAN_WALL_R_M, undefined, stood);
    stood.x = n.x;
    stood.z = n.z;
    return false;
  }

  /** n has just stopped, to stand at (x, z): pairs them with the nearest other person standing within CHAT_M, who isn't paired yet. Both must stand at least CHAT_MIN_S more. */
  private pairUp(n: Npc, x: number, z: number) {
    if (n.idle < CHAT_MIN_S) return; // today's shortest stop (1.5 s, at night) is longer, but a shorter one would pair for a blink
    let best: Npc | null = null,
      bestD = CHAT_M,
      bx = 0,
      bz = 0;
    for (const m of this.npcs) {
      if (m === n || m.chatId !== undefined || !calm(m) || m.lost || m.idle < CHAT_MIN_S) continue;
      // where m stands once settled: one who stopped a moment ago still trails it
      const at = this.placeOf(m),
        d = Math.hypot(at.x - x, at.z - z);
      if (d < bestD) {
        best = m;
        bestD = d;
        bx = at.x;
        bz = at.z;
      }
    }
    if (!best) return;
    // they stand still while paired, so each faces where the other will stand
    n.chatId = best.id;
    n.chatH = Math.atan2(bx - x, -(bz - z));
    best.chatId = n.id;
    best.chatH = Math.atan2(x - bx, -(z - bz));
  }

  /** n's place on the path, where a calm person eases to, and the unit direction along it, into a shared scratch point: read it before the next call. */
  private pathSpot(n: Npc) {
    const r = this.R[n.ri],
      L = this.segLen(r, n.a, n.a + n.dir),
      A = r.p[n.a],
      B = r.p[n.a + n.dir],
      dx = (B[0] - A[0]) / L,
      dz = (B[1] - A[1]) / L,
      off = r.c <= 3 ? this.g.walkOffset(n.ri, (n.side * n.dir) as -1 | 1) * n.side : 0; // side of travel times direction: the road's own side
    _spot.x = A[0] + dx * n.t - dz * off;
    _spot.z = A[1] + dz * n.t + dx * off;
    _spot.dx = dx;
    _spot.dz = dz;
    return _spot;
  }

  /**
   * Into _lie, from n's feet to the middle of their body when they lie on their towel (LIE_MIDDLE_M towards the head),
   * else nothing; true when they lie there. As render/bather-meshes.ts lays them: calm, at their spot, not lost and not
   * covered: a standing car where their body would lie keeps them up (n.covered), or they'd be pushed off, run back and lie
   * down into it over and over.
   */
  private lyingShift(n: Npc): boolean {
    _lie.x = 0;
    _lie.z = 0;
    n.covered = false;
    if (!n.bathe || !n.towel || n.lost || !calm(n)) return false;
    const s = BATHER_SPOTS[n.bathe.spot];
    if (s.kind !== BatherKind.TOWEL || Math.hypot(n.x - s.x, n.z - s.z) > BATHE_ASTRAY_M) return false;
    const k = s.front ? LIE_MIDDLE_M : -LIE_MIDDLE_M; // on their front the head is the way they face
    _lie.x = Math.sin(s.h) * k;
    _lie.z = -Math.cos(s.h) * k;
    for (const c of this.g.cars) {
      if (Math.abs(c.v) >= PUSH_CAR_MIN_MS) continue;
      nearestOnSpine(c, s.x + _lie.x, s.z + _lie.z, _onCar);
      if (Math.hypot(s.x + _lie.x - _onCar.x, s.z + _lie.z - _onCar.z) < bodyRadius(c) + PERSON_RADIUS_M) {
        n.covered = true;
        _lie.x = 0;
        _lie.z = 0;
        return false;
      }
    }
    return true;
  }

  /** n's place, as pathSpot's: a bather's spot, facing its way (dx, dz along it), or their place on the path. */
  private placeOf(n: Npc) {
    if (!n.bathe) return this.pathSpot(n);
    const s = BATHER_SPOTS[n.bathe.spot];
    _spot.x = s.x;
    _spot.z = s.z;
    _spot.dx = Math.sin(s.h);
    _spot.dz = -Math.cos(s.h);
    return _spot;
  }

  /** Ends n's pair, for both of them: a scan of the crowd, only when a pair ends. */
  private unpair(n: Npc) {
    for (const m of this.npcs)
      if (m !== n && m.id === n.chatId && m.chatId === n.id) {
        m.chatId = undefined;
        m.chatH = undefined;
      }
    n.chatId = undefined;
    n.chatH = undefined;
  }

  /** Takes npcs[i] out of the crowd, ending any pair they were in. */
  private remove(i: number) {
    this.unpair(this.npcs[i]);
    this.g.speech?.hush(SpeakerKind.PEDESTRIAN, this.npcs[i].id);
    this.npcs.splice(i, 1);
  }

  // A car coming at n starts a jump out of its way, to the side of its path they're on. Traffic is left out: it keeps to its
  // lane and never aims at anyone, so on a narrow street people would jump from every car that passes. Parked and slow cars
  // are no threat (DODGE_MIN_MS), and the push in updateNpc moves people round them as before.
  private spotCar(n: Npc) {
    for (const c of this.g.cars) {
      if (c.mode === CarMode.AI || c.mode === CarMode.CREW) continue; // a crew's car keeps to its lap as traffic does
      if (c.T.toy) continue; // an RC toy weighs two kilos: stepped round, not jumped from (Lillebror's waits for them)
      const pathHalfM = bodyRadius(c) + PERSON_RADIUS_M + DODGE_MARGIN_M;
      _dodgeRule.pathHalfM = pathHalfM;
      if (!carComing(n, c.x, c.z, c.vh, c.v, _dodgeRule, _incoming)) continue;
      // to the side of its path they're on, or the other side when that would land them in a house or in water (checked
      // once, as Bulten checks his fence): the dash still stops at a wall it meets, as walking does. With water on the
      // other side too they don't jump. A bather is dressed for it, and the lake by the beach is shallow: water is no
      // reason for them not to jump (#2015's exception)
      const away = awaySide(_incoming),
        dry = !n.bathe;
      let by = dodgeBy(_incoming, away, pathHalfM, DODGE_CLEAR_M); // across its path, right of it positive
      if ((this.landsWet(n, by) && dry) || this.collide(_landing, PERSON_RADIUS_M)) {
        by = dodgeBy(_incoming, -away, pathHalfM, DODGE_CLEAR_M);
        if (this.landsWet(n, by) && dry) continue;
      }
      const dashS = Math.min(DODGE_MAX_S, Math.abs(by) / DODGE_MS),
        s = Math.sign(by) * DODGE_MS;
      n.dodge ??= { s: 0, dashS: 0, vx: 0, vz: 0 }; // made on the first jump, reused after
      const d = n.dodge;
      d.dashS = dashS;
      d.s = DODGE_REACT_S + dashS;
      d.vx = -_incoming.fz * s; // the right of its path, as it goes, is (-fz, fx)
      d.vz = _incoming.fx * s;
      return;
    }
  }

  /** Whether a jump `by` metres across _incoming's path ends in water; leaves where it ends in _landing. */
  private landsWet(n: Npc, by: number) {
    const m = Math.sign(by) * Math.min(Math.abs(by), DODGE_MS * DODGE_MAX_S); // the longest dash can fall short of `by`
    _landing.x = n.x - _incoming.fz * m;
    _landing.z = n.z + _incoming.fx * m;
    return this.g.inWater(_landing.x, _landing.z);
  }

  /** Everyone within r metres of o stops and stares at the player for s seconds; anyone knocked over is busy getting up, anyone angry is already after you, and a witness is busy with what they saw. True when anyone saw. */
  stare(o: Point, r: number, s: number) {
    let seen = false;
    for (const n of this.npcs)
      if (!n.down && n.mad <= 0 && !witnessing(n.witness) && Math.hypot(n.x - o.x, n.z - o.z) < r) {
        n.gawk = Math.max(n.gawk, s); // a shorter look doesn't cut a longer one short
        n.idle = Math.max(n.idle, s);
        seen = true;
      }
    return seen;
  }

  /** One person walks out of the crowd when the hour wants fewer: someone calm, well away from the player. */
  private thinOut(T: Point) {
    const { npcs } = this;
    for (let i = npcs.length - 1; i >= 0; i--) {
      const n = npcs[i];
      if (
        !n.down &&
        !n.fighter &&
        !n.bathe &&
        n.mad <= 0 &&
        !calling(n) &&
        Math.hypot(n.x - T.x, n.z - T.z) > THIN_MIN_M
      ) {
        this.remove(i);
        return;
      }
    }
  }

  /** Keeps a crowd around the player that matches how busy the area is, refilling everything after a teleport, and moves everyone; T is where the player (or their car) is. */
  update(T: Point, dt: number) {
    const { npcs } = this;
    this.steps++;
    this.seenFrom = T;
    this.npcT -= dt;
    this.shoutT -= dt;
    this.passT -= dt;
    if (this.npcT <= 0) {
      this.npcT = 0.4;
      this.remark();
      const jump = Math.hypot(T.x - this.npcX, T.z - this.npcZ) > 120;
      this.npcX = T.x;
      this.npcZ = T.z;
      // emptied, everyone goes at once, wherever they are: the arena's quiet is seen from it
      // someone on the phone to the police stays until the call ends: outrunning them mustn't stop it
      for (let i = npcs.length - 1; i >= 0; i--)
        if (
          !npcs[i].fighter &&
          (this.g.emptied || (!calling(npcs[i]) && Math.hypot(npcs[i].x - T.x, npcs[i].z - T.z) > NPC_FAR))
        )
          this.remove(i);
      let s = 0;
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) s += this.densAt(T.x + i * RC, T.z + j * RC);
      const bathers = this.bathers(T, jump),
        want = this.g.emptied
          ? 0
          : Math.min(
              this.max - bathers, // the bathers come out of the cap
              Math.round(this.max * Math.min(1, (s / 81) * 2.2 * crowdMultiplierAt(NPC_ZONES, T.x, T.z, this.g.hour))),
            );
      let others = bathers; // a fighter or a bather isn't one of the walkers the area wants
      for (const n of npcs) if (n.fighter) others++;
      for (let i = 0; i < (jump ? 60 : 3) && npcs.length - others < want; i++) this.spawn(T, jump ? 0 : 90);
      if (npcs.length - others > want) this.thinOut(T);
    }
    for (const n of npcs)
      if (!n.fighter) this.updateNpc(n, dt);
      else {
        stepFighter(n.fighter, dt);
        if (!n.down) this.standClear(n, false);
      }
  }
}
