// Pedestrians: walk the streets and footpaths, now and then stop for a while.
// Moved from src/game/main.ts (#177); main.ts passes in what the pedestrians read from the rest of the game.
import type { BuildingIndex } from '#world/buildings';
import type { Label } from '#world/data';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { nodeKey, ROAD_CELL_M as RC, type RoadLine, type RoadNetwork } from '#world/roads';
import type { Look } from './appearance-colours';
import { type CrowdZone, crowdMultiplierAt, TORGET_CROWD } from './crowd-hours';
import { bodyRadius, type CarBody, nearestOnSpine, PERSON_RADIUS_M } from './sim/car-body';

// Each 50 m cell gets a density (0..1): how built-up the cell and its neighbours are, plus a boost near named places.
// NPC_ZONES hand-tunes spots on top of that (m multiplies the density within r metres), with hours of their own (#1779).
const _onCar = { x: 0, z: 0 }; // nearestOnSpine writes here: no allocation per walker per car
const _spot = { x: 0, z: 0 }; // pathSpot writes here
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
const CHAT_MIN_S = 1; // and how much longer they must still stand, or the pair is over before it shows (s)
const LOST_RUN = 2; // back on their feet off their path, they run back to it at this many times their walking speed
export const LOST_MAX_S = 8; // and if they're not there after this long (s), a house is in the way: they're put on it

// After dark people hurry home: they walk faster, stop less often and for less long, and never stand about where it's dark.
// Each scales with the dark (lightLevel's, 0 by day to 1 in full dark), which eases in over dusk and out over dawn, so
// nothing changes at one minute. By day every one is 1, and the crowd walks exactly as it did.
export const NIGHT_PACE_UP = 0.15; // in full dark they walk this much faster (a share of their own speed)
export const NIGHT_STOP_CUT = 0.5; // and stand this much less long at a stop (a share of the stop)
export const NIGHT_WALK_LONGER = 0.5; // and walk this much longer between stops (a share of the walk), so they stop less often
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
const MAD_LINES = [
    '”Aj! Va fan gör du?!”',
    '”Hörru! Kör du på folk, din dåre?!”',
    '”Kom hit, så ska du få se!”',
    '”Ja ska ta dej, din fähund!”',
  ],
  SHOVE_LINES = ['”Ta dä, din bilbuse!”', '”Där fick du!”', '”Lär dej köra, för fan!”'];

// A driver you throw out of their car (#1763) joins the crowd, angry, and rolls their look from a stream of their own
const THROWN_SEED = 1763;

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
}
const pickFrom = <T>(roll: () => number, a: readonly T[]): T => a[Math.floor(roll() * a.length)];

/** What the pedestrians read from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface CrowdDeps {
  roads: Pick<RoadNetwork, 'lines' | 'grid'>;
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
  rnd(): number; // the game's seeded stream, so the rolls stay in the order they were
  pick<T>(a: readonly T[]): T;
  /** moves a walker on to the next segment at a junction of `graph` */
  advance(n: Npc, graph: Map<string, number[]>): void;
  cars: readonly CarBody[];
  /** a car drives into n: true takes n out of the crowd's hands (n.down) instead of pushing them aside. Unset, everyone is pushed. */
  readonly hit?: ((n: Npc, car: Point) => boolean) | null;
  readonly player: Point; // angry pedestrians run at it
  readonly inCar: boolean;
  /** the player is out of reach (in a safehouse, or on the Gripen! or Däckad! card, put somewhere else after it): angry pedestrians give up */
  readonly outOfReach: boolean;
  toast(msg: string): void;
  /** shows a line once the toast on screen has cleared: the shout after a knock-down waits for the police line it would cover */
  sayLater(line: string): void;
  /** an angry pedestrian pushes the player (dx, dz) metres and takes hp health; the game keeps the player out of walls,
   * and false is a player it can't reach: up on a car's roof or in the air */
  shove(dx: number, dz: number, hp: number): boolean;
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
  private shoutT = 0; // s until someone knocked down can shout again
  private nextId = 1; // the id the next person to join the crowd gets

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
    for (const k of g.roads.grid.keys()) {
      const [x, z] = k.split(',').map(Number),
        cx = (x + 0.5) * RC,
        cz = (z + 0.5) * RC;
      let n = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += cnt.get(x + i + ',' + (z + j)) || 0;
      let d = 0.04 + Math.min(1, n / 16) * 0.66;
      for (const l of g.labels) if (l.k === 'p') d += 0.45 * Math.max(0, 1 - Math.hypot(l.x - cx, l.z - cz) / 110);
      for (const o of NPC_ZONES) if (Math.hypot(o.x - cx, o.z - cz) < o.r) d *= o.m;
      dens.set(k, Math.min(1, d));
    }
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

  private line(lines: readonly string[]): string {
    return lines[Math.floor(this.lineRnd() * lines.length)];
  }

  private updateNpc(n: Npc, dt: number) {
    if (n.down) {
      if (n.chatId !== undefined) this.unpair(n); // knocked over: the one they stood with faces their own way again
      return;
    }
    const { rnd, advance, cars, hit, player, inCar, outOfReach, walkOffset, toast, sayLater, shove } = this.g,
      { R } = this;
    const d0 = this.densAt(n.x, n.z),
      mad = n.mad > 0;
    let stopped = false; // stopped walking this step: they pair up once they're where they'll stand
    if (n.gawk > 0) n.gawk -= dt;
    if (n.chatId !== undefined && (mad || n.idle <= 0)) this.unpair(n); // walked on, or after the player
    if (mad) {
      // chasing: their place on the path waits for them
      n.mad -= dt;
      n.cool -= dt;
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
    const A = r.p[n.a],
      B = r.p[n.a + n.dir],
      dx = (B[0] - A[0]) / L,
      dz = (B[1] - A[1]) / L,
      off = r.c <= 3 ? walkOffset(n.ri, (n.side * n.dir) as -1 | 1) * n.side : 0; // side of travel times direction: the road's own side
    const k = n.first ? 1 : Math.min(1, dt * 4),
      px = A[0] + dx * n.t - dz * off,
      pz = A[1] + dz * n.t + dx * off; // their place on the path: keep in step with pathSpot
    let rx = 0,
      rz = 0;
    if (mad) {
      const ex = player.x - n.x,
        ez = player.z - n.z,
        d = Math.hypot(ex, ez);
      if (d > MAD_GIVE_UP_M || outOfReach) n.mad = 0;
      // in a car you're out of their hands: they wait where they are, glaring, rather than run into it (and get knocked down again)
      else if (d > SHOVE_REACH_M && !inCar) {
        const run = Math.min(d - SHOVE_REACH_M, MAD_RUN_MS * dt),
          s = run / d;
        n.x += ex * s;
        n.z += ez * s;
        n.phase += run * 2.1;
      } else {
        n.phase *= 0.8; // standing in reach, or waiting you out in your car: the legs settle, as when idle
        if (!inCar && n.cool <= 0 && d > 0.01) {
          n.cool = SHOVE_COOL_S;
          if (shove((ex / d) * SHOVE_PUSH_M, (ez / d) * SHOVE_PUSH_M, SHOVE_HP)) toast(this.line(SHOVE_LINES));
        }
      }
      // a chase can take them far from their place on the path: time enough to run all the way back, as after getting up
      if (n.mad <= 0) n.lost = Math.max(LOST_MAX_S, Math.hypot(px - n.x, pz - n.z) / (n.speed * LOST_RUN) + 2);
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
    } else {
      n.x += (px - n.x) * k;
      n.z += (pz - n.z) * k;
    }
    // from (px, pz), not n.x/n.z: they still trail their place on the path and ease the rest of the way after stopping
    if (stopped) this.pairUp(n, px, pz);
    for (const c of cars) {
      if (Math.abs(n.x - c.x) > c.T.lengthM || Math.abs(n.z - c.z) > c.T.lengthM) continue;
      nearestOnSpine(c, n.x, n.z, _onCar);
      const ex = n.x - _onCar.x,
        ez = n.z - _onCar.z,
        d = Math.hypot(ex, ez),
        apart = bodyRadius(c) + PERSON_RADIUS_M;
      if (d < apart && d > 0.01) {
        if (hit?.(n, c)) {
          // knocked over by your car: angry once they're up (another hit starts the time again)
          if (n.mad <= 0 && this.shoutT <= 0) {
            sayLater(this.line(MAD_LINES));
            this.shoutT = MAD_SHOUT_GAP_S;
          }
          n.mad = MAD_S;
          n.down = true;
          return;
        }
        n.x += (ex / d) * (apart - d);
        n.z += (ez / d) * (apart - d);
      }
    }
    if (!inCar) {
      const ex = n.x - player.x,
        ez = n.z - player.z,
        d = Math.hypot(ex, ez);
      if (d < 0.75 && d > 0.01) {
        n.x += (ex / d) * (0.75 - d);
        n.z += (ez / d) * (0.75 - d);
      }
    }
    this.collide(n, 0.35);
    // walking: face the way along the path; standing around: glance at the player when they come close, or stare while gawking,
    // else face whoever they stand with; angry: glare at the player
    const ph = Math.hypot(player.x - n.x, player.z - n.z),
      want =
        n.mad > 0
          ? Math.atan2(player.x - n.x, -(player.z - n.z))
          : rx || rz
            ? Math.atan2(rx, -rz)
            : n.idle > 0
              ? ph < 8 || n.gawk > 0
                ? Math.atan2(player.x - n.x, -(player.z - n.z))
                : (n.chatH ?? n.h)
              : Math.atan2(dx, -dz);
    n.h = n.first ? want : wrap(n.h + wrap(want - n.h) * Math.min(1, dt * 5));
    n.first = false; // drawn by render/pedestrian-meshes.ts, between this step and the last
  }

  /** n has just stopped, to stand at (x, z): pairs them with the nearest other person standing within CHAT_M for at least CHAT_MIN_S more, who isn't paired yet. */
  private pairUp(n: Npc, x: number, z: number) {
    let best: Npc | null = null,
      bestD = CHAT_M,
      bx = 0,
      bz = 0;
    for (const m of this.npcs) {
      if (m === n || m.chatId !== undefined || m.down || m.mad > 0 || m.lost || m.idle < CHAT_MIN_S) continue;
      // where m stands once settled: one who stopped a moment ago still trails it
      const at = this.pathSpot(m),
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

  /** n's place on the path, where a calm person eases to (as updateNpc places them), into a shared scratch point. */
  private pathSpot(n: Npc) {
    const r = this.R[n.ri],
      L = this.segLen(r, n.a, n.a + n.dir),
      A = r.p[n.a],
      B = r.p[n.a + n.dir],
      dx = (B[0] - A[0]) / L,
      dz = (B[1] - A[1]) / L,
      off = r.c <= 3 ? this.g.walkOffset(n.ri, (n.side * n.dir) as -1 | 1) * n.side : 0;
    _spot.x = A[0] + dx * n.t - dz * off;
    _spot.z = A[1] + dz * n.t + dx * off;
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
    this.npcs.splice(i, 1);
  }

  /** Everyone within r metres of o stops and stares at the player for s seconds; anyone knocked over is busy getting up, and anyone angry is already after you. True when anyone saw. */
  stare(o: Point, r: number, s: number) {
    let seen = false;
    for (const n of this.npcs)
      if (!n.down && n.mad <= 0 && Math.hypot(n.x - o.x, n.z - o.z) < r) {
        n.gawk = s;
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
      if (!n.down && n.mad <= 0 && Math.hypot(n.x - T.x, n.z - T.z) > THIN_MIN_M) {
        this.remove(i);
        return;
      }
    }
  }

  /** Keeps a crowd around the player that matches how busy the area is, refilling everything after a teleport, and moves everyone; T is where the player (or their car) is. */
  update(T: Point, dt: number) {
    const { npcs } = this;
    this.npcT -= dt;
    this.shoutT -= dt;
    if (this.npcT <= 0) {
      this.npcT = 0.4;
      const jump = Math.hypot(T.x - this.npcX, T.z - this.npcZ) > 120;
      this.npcX = T.x;
      this.npcZ = T.z;
      for (let i = npcs.length - 1; i >= 0; i--)
        if (Math.hypot(npcs[i].x - T.x, npcs[i].z - T.z) > NPC_FAR) this.remove(i);
      let s = 0;
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) s += this.densAt(T.x + i * RC, T.z + j * RC);
      const want = Math.round(
        this.max * Math.min(1, (s / 81) * 2.2 * crowdMultiplierAt(NPC_ZONES, T.x, T.z, this.g.hour)),
      );
      for (let i = 0; i < (jump ? 60 : 3) && npcs.length < want; i++) this.spawn(T, jump ? 0 : 90);
      if (npcs.length > want) this.thinOut(T);
    }
    for (const n of npcs) this.updateNpc(n, dt);
  }
}
