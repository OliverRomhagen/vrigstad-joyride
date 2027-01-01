// Rapier (#54, #751, docs/rapier-trial.md): one Rapier world beside the game's own collisions, which
// stay in charge. The ground and the buildings' walls are fixed shapes; the cars, the player and the people near the
// player are shapes the game moves, so driving and walking feel as they do; street furniture is bodies that a car
// knocks over. Shots find what they hit by its ray casts (castSegment). Pure: no three.js, no DOM. The Rapier module
// is passed in, so the page decides how it is loaded.
import type RAPIER from '@dimforge/rapier3d-compat';
import { type BuildingShape, forEachBuilding } from '#world/buildings';
import type { WorldData } from '#world/data';
import type { Decks } from '#world/decks';
import type { Heightfield } from '#world/heightfield';
import { triangulate } from '#world/polygon';
import { bodyRadius, bodyReach, type CarBody, PERSON_RADIUS_M, spineAhead, spineHalf } from './car-body';
import { STEP_S } from './fixed-step';
import { PHYSICS } from './physics-tunables';

export type Rapier = typeof RAPIER;
type Body = InstanceType<Rapier['RigidBody']>;
type CastHit = NonNullable<ReturnType<RAPIER.World['castRayAndGetNormal']>>;
/** the terrain's elevation grid, which its drawn mesh is built from (src/world/mesh/terrain.ts) */
type Ground = Pick<Heightfield, 'nx' | 'nz' | 'sampleCoordX' | 'sampleCoordZ' | 'sampleHeight' | 'heightAt'> &
  Partial<Pick<Heightfield, 'cellDetail' | 'fineHeight'>>;

/** the walls reach this far below the lowest corner, so nothing slips under one on a slope (m) */
const WALL_FOOT_M = 1;
/** how thick a hedge stands in the sight world (m): enough that a ray along its line meets it */
const SIGHT_WALL_THICK_M = 0.3;
/** a hedge longer than this is boxed in pieces, each on the ground under its own middle, so it follows a slope (m) */
const SIGHT_WALL_PIECE_M = 4;
/** half the height of the player's capsule's straight part: with PERSON_RADIUS_M, a person 1.8 m tall (m) */
const PLAYER_HALF_HEIGHT_M = 0.5;
/** a car or the player that moves further than this in one step was put there, not driven: it jumps, unswept (m) */
const TELEPORT_M = 8;
/**
 * people further than this from the player aren't in the world: past NPC_FAR in pedestrians.ts (250 m), where the
 * crowd ends, so everyone a scope can see (420 m) and a shot can reach is in it; at most 42 people (m)
 */
const PERSON_JOIN_M = 260;
// Rapier's collision groups: the high 16 bits are the groups a collider is in, the low 16 the groups it touches. Every
// other collider keeps Rapier's default, in every group and touching all: those are fixed, or kinematic, and so meet no
// fixed collider anyway. The props, which come loose as dynamic bodies, have groups of their own (PROP_GROUPS)
const PERSON_GROUP = 0x0002,
  CHASSIS_GROUP = 0x0004,
  TERRAIN_GROUP = 0x0008,
  DRIVEN_GROUND_GROUP = 0x0010,
  DRIVEN_OBSTACLE_GROUP = 0x0020,
  JETTY_GROUP = 0x0040,
  CAST_GROUP = 0x0080;
/** a person's capsule: touches everything but the externally driven car's chassis */
const PERSON_GROUPS = (PERSON_GROUP << 16) | (0xffff & ~CHASSIS_GROUP);
/**
 * the terrain from the elevation grid, and the raised ground built for the props: everything touches it but the driven
 * car's chassis, which stands on its own patch of the ground as drawn instead (`followDrivenGround`)
 */
const TERRAIN_GROUPS = (TERRAIN_GROUP << 16) | 0xffff;
/** the driven car's patch of the ground as drawn: what is loose rests on it too, but people walk on their own ground */
const DRIVEN_GROUND_GROUPS = (DRIVEN_GROUND_GROUP << 16) | (0xffff & ~PERSON_GROUP);
/** a jetty's planks (#2602), as any box to everything but the driven car's chassis; their slick copies touch it alone */
const JETTY_GROUPS = (JETTY_GROUP << 16) | (0xffff & ~CHASSIS_GROUP);
/**
 * the externally driven car's chassis, and its wheels' rays (src/game/rapier-drive.ts): they pass through people, as a
 * kinematic capsule would be a wall to the chassis, and the game's own run-over check knocks them down. They pass
 * through the terrain too: the 25 m grid lies up to 2.8 m from the ground as drawn on bridges, roads and rivers (#2166),
 * so the chassis stands on its own patch of the ground as drawn
 */
export const CHASSIS_GROUPS = (CHASSIS_GROUP << 16) | (0xffff & ~PERSON_GROUP & ~TERRAIN_GROUP);
/**
 * what only the externally driven car's chassis meets, as the game's own collide stops everything else at it already:
 * the trunks near it and Skroten's gate (driven-obstacles.ts), the landmarks' and the churchyard's solids
 * (`drivenSolids`), and the people cars stop at, Plåt-Pelle, Galne Gunnar and Pastorn (followSolidPerson). Shots and sight skip
 * it by their CAST_GROUPS and `shotsPass`, and props by PROP_GROUPS
 */
export const DRIVEN_OBSTACLE_GROUPS = (DRIVEN_OBSTACLE_GROUP << 16) | CHASSIS_GROUP;
/**
 * a ray cast's own groups (a shot, the police's sight): it meets everything but the driven car's obstacles, which stand
 * only for its chassis, so a shot or a look stops where the game's own trunks and gate stop it, not at those colliders
 */
const CAST_GROUPS = (CAST_GROUP << 16) | (0xffff & ~DRIVEN_OBSTACLE_GROUP);
/**
 * a prop's colliders, the furniture and fence panels a car knocks loose: in every group, as Rapier's default, but
 * touching nothing of the driven car's obstacles, which stand only for its chassis; a knocked prop meets the game's own
 * trunks and gate no more than it did before them. `>>> 0` keeps the top bit a u32's, not a sign
 */
const PROP_GROUPS = ((0xffff << 16) | (0xffff & ~DRIVEN_OBSTACLE_GROUP)) >>> 0;
/**
 * the props this near the player join the world, anchored, so a shot meets them: a shot further off passes through one
 * no car has been near. Short of the line of sight, as each one joined stays (m)
 */
const PROP_SHOT_JOIN_M = 40;
/** and they are looked for again once the player has gone this far (m) */
const PROP_SHOT_JOIN_EVERY_M = 5;
// gravity, and how near and how far for the props, are in PHYSICS (physics-tunables.ts), so the console can change them
/**
 * a knocked target stands up only once nothing is this near its stand: a car's capsule reaches 2.4 m from its middle,
 * and one put back inside something is thrown out of it (m)
 */
const TARGET_CLEAR_M = 3;
/** nor while another loose prop lies this near (m) */
const TARGET_CLEAR_PROP_M = 1;
/** the knocked props are checked for respawning once every this many steps: a second */
const RESPAWN_CHECK_STEPS = 60;
/**
 * an anchored prop leaves the world again once nothing has been within its join distance and this much more of it:
 * traffic otherwise brings hundreds into the world over a session, and the step grows with them. The margin keeps one
 * at the edge from leaving and joining over and over (m)
 */
const PROP_LEAVE_MARGIN_M = 20;
/**
 * the joined props are checked for leaving a slice at a time, each slice every RESPAWN_CHECK_STEPS / LEAVE_SLICES
 * steps, so each is still checked once a second: all of them in one step took up to 3.5 ms at Torget (#1495)
 */
const LEAVE_SLICES = 4;
/**
 * at most this many props join the world in one step for the cars: a car driving into Torget brings dozens near at
 * once, and joining them all in one step took up to 3 ms (#1495). The rest join over the next steps
 */
const JOINS_PER_STEP = 8;
/**
 * but a prop within a car's reach and this much more joins at once, however many have joined: the car could otherwise
 * reach it before it is in the world, and pass through it. A car at 200 km/h goes under a metre a step (m)
 */
const JOIN_AT_ONCE_M = 5;
/** the externally driven car's body moves, joining and knocking loose what is ahead of it, above this speed (m/s) */
const DYNAMIC_MOVING_MS = 0.05;
/**
 * a standing mover comes loose when its outline comes this near a car, the player or a person, where they'll be at
 * the end of the step: a moose at 4 m/s goes 7 cm a step, and the world's kinematic bodies don't touch each other (m)
 */
const MOVER_TOUCH_M = 0.1;
/** a mover's outline is looked at every this far along it, for what it meets (m) */
const MOVER_SAMPLE_M = 0.25;
/**
 * a knocked prop goes back on its stand only when no car, and no loose prop that stays down, is within this of where it
 * will stand (m)
 */
const STAND_CLEAR_M = 0.5;
/** a `hollow` prop's boxes that start higher than this over its foot go clear over every car: a goal's crossbar (m) */
const FRAME_OVER_CAR_M = 1.9;
/** a car's middle line is looked at in this many pieces, for how near it is to a `hollow` prop's boxes */
const FRAME_SAMPLES = 8;
/** props are found by a grid of cells this size (m) */
const PROP_CELL_M = 16;
/**
 * The ground as drawn rises above the terrain on roads, pavements, bridges and floors: a curb is 15 cm. Rapier gets it
 * only where a knocked prop can land, a cell of the props' grid at a time, sampled every RAISED_STEP_M, and only where
 * it stands more than RAISED_MIN_M above the terrain: the whole village at that step would be millions of triangles.
 */
const RAISED_STEP_M = 0.5,
  RAISED_MIN_M = 0.02,
  /** the cells within this of a prop that comes loose get their raised ground: about as far as a car at 90 km/h throws one (m) */
  RAISED_REACH_M = 20,
  /**
   * after the prop's own cell, which is built at once, the others are built this many a frame (`buildRaisedGround`), so
   * a knock doesn't stall one: a frame on a slow device runs up to four steps
   */
  RAISED_CELLS_PER_FRAME = 1,
  /**
   * only a prop knocked this near the player gets raised ground: traffic knocks props all over the village, and one
   * far off can rest on the terrain unseen until it goes back on its stand (m)
   */
  RAISED_VIEWER_M = 150;
/**
 * The driven car's patch of the ground as drawn: a height field this far each way from its middle, sampled every
 * DRIVEN_GROUND_STEP_M, moved once the car is DRIVEN_GROUND_MOVE_M from its middle along x or z. A car reaches 2.5 m
 * from its centre, and at 200 km/h it goes under a metre a step, so the patch is always under it with room to spare.
 * At that speed it moves about five times a second. Every metre, as a bridge deck drops a few metres at its side edge,
 * just outside the railing: at 2 m the deck sloped down inside the railing. A whole patch is 49 × 49 heights, 5 to 12 ms
 * of groundAt in the village centre, so a move samples only what the last patch doesn't hold, and copies the rest (m)
 */
const DRIVEN_GROUND_HALF_M = 24,
  DRIVEN_GROUND_STEP_M = 1,
  DRIVEN_GROUND_MOVE_M = 12,
  /** in water the wheels' bed is eased in over the water's samples within this many of the shore (samples) */
  DRIVEN_GROUND_SHORE_SAMPLES = 2,
  /**
   * past this from the middle the next patch is sampled ahead, DRIVEN_GROUND_SAMPLES_PER_STEP a step, round a point
   * this far past where the car will be at the move: at 200 km/h it covers the 6 m to the move in seven steps, a patch's new samples in about
   * six. One aimed more than DRIVEN_GROUND_REAIM_M off, as the car turns, starts again (m, samples)
   */
  DRIVEN_GROUND_AHEAD_M = 6,
  DRIVEN_GROUND_SAMPLES_PER_STEP = 160,
  DRIVEN_GROUND_REAIM_M = 4,
  /** the patch it replaced goes this many steps after a move: by then the new one is in the ray casts (steps) */
  DRIVEN_GROUND_OVERLAP_STEPS = 2;

/** the eight samples round one, as (dx, dz) in samples: the diagonals too, for a deck's corners */
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** Points `p` at a patch round (x, z), with nothing sampled yet: its arrays are kept and written over. */
function aimSamples(p: GroundSamples, x: number, z: number) {
  p.x = x;
  p.z = z;
  p.x0 = x - DRIVEN_GROUND_HALF_M;
  p.z0 = z - DRIVEN_GROUND_HALF_M;
  p.filled = 0;
}

/** What is at a patch's sample: dry ground, water, whose bed the wheels sink to, or a bridge deck, which never sinks. */
const Wet = { DRY: 0, WATER: 1, DECK: 2, UNDER_JETTY: 3 } as const; // UNDER_JETTY: the bed under a jetty's planks, unsunk

/** A patch's samples: its middle and corner (m), the ground as drawn and what is there (Wet) at each, column by column. */
interface GroundSamples {
  x: number;
  z: number;
  x0: number;
  z0: number;
  ground: Float32Array;
  wet: Uint8Array;
  /** how many are sampled so far, in order */
  filled: number;
}

/** The driven car's patch of the ground: its samples, its Rapier body and collider, and the height at each sample. */
interface DrivenGround extends GroundSamples {
  body: Body;
  collider: number;
  heights: Float32Array;
  /** the step after which it goes, once a newer patch has replaced it */
  untilStep: number;
}
/** cell keys are numbers: (column + offset) * stride + row + offset, for any column and row within ±offset */
const CELL_OFFSET = 1024,
  CELL_STRIDE = 2048;

/** Something that falls over: a box of its size standing on the ground at (x, z), turned rotationY about the vertical. */
export interface PropSpec {
  x: number;
  z: number;
  /** the height of the ground it stands on, as it is drawn: curbs and road lifts included (m) */
  baseY: number;
  rotationY: number;
  widthM: number;
  depthM: number;
  heightM: number;
  massKg: number;
  /**
   * More boxes on the same body, beside the main one: a lamp's arm. Each is centred (x, y, z) from the main box's middle,
   * in the prop's own frame (z its front, as the model's), half `hx` by `hy` by `hz` across, and weighs `massKg`.
   */
  parts?: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number; massKg: number }[];
  /**
   * An open frame, solid only in its `parts`, and a car knocks it loose where it meets one of them: a football goal,
   * which a car drives into through its mouth. The main box is then only its outline, and holds nothing.
   */
  hollow?: true;
  /**
   * A target at the shooting range (shooting-range.ts): in the world from the start, wherever the cars are, and back on
   * its stand PHYSICS.TARGET_RESET_S after it's knocked, however near the player is.
   */
  isTarget?: boolean;
  /**
   * Round, lying on its side: a cylinder `heightM` across and `widthM` long, its axis along its own x, so it rolls once
   * knocked, slowed by PHYSICS.ROLL_DAMPING_PER_S. A round bale.
   */
  round?: true;
  /**
   * The props it lies on, by index: a bale on a pyramid. It goes back on its stand only with them, or once they're back,
   * as its stand is on top of theirs.
   */
  restsOn?: readonly number[];
  /**
   * It moves while it stands, along a path the caller gives it every step (`moveStanding`): a moving target. In the
   * world from the start, as a target, and anchored to a body the world moves rather than a fixed one.
   */
  moves?: boolean;
}

/** A person the world holds while they're near the player, standing: `scale` is their size, 1 the standard person. */
export interface PersonBody {
  x: number;
  z: number;
  scale: number;
  /** lying on the ground, knocked over: not in the world, as the ragdolls have them */
  down?: boolean;
}

/** What a ray cast can meet: the weapons' hits are the same kinds (HitKind in shots.ts). */
export const SurfaceKind = { GROUND: 'ground', WALL: 'wall', CAR: 'car', PERSON: 'person', PROP: 'prop' } as const;
export type SurfaceKind = (typeof SurfaceKind)[keyof typeof SurfaceKind];

/** What a line met: the point, the surface's normal there, and what it belongs to. */
export interface SegmentHit {
  kind: SurfaceKind;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  car: CarBody | null;
  person: PersonBody | null;
  /** the prop's index in the world's props, or -1 */
  prop: number;
  /** the handle addBlock gave the box it met, or -1 */
  block: number;
}

export const newSegmentHit = (): SegmentHit => ({
  kind: SurfaceKind.GROUND,
  x: 0,
  y: 0,
  z: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  car: null,
  person: null,
  prop: -1,
  block: -1,
});

/** Where a prop is: its middle and its rotation as a quaternion. */
export interface PropPose {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

export interface PhysicsWorldOptions {
  data: WorldData;
  heightfield: Ground;
  /**
   * The ground as drawn, curbs, pavements and road lifts included, which the people, the cars and the player stand on:
   * up to half a metre above the heightfield on a pavement. Their bodies stand on it, or a shot at a drawn head passes
   * over its capsule. The heightfield's own height without it.
   */
  groundAt?(x: number, z: number): number;
  /**
   * where the driven car's wheels stand lower than the ground as drawn (`followDrivenGround`): in water, `sinkM` down,
   * on the bed the drawn car sits on (m)
   */
  waterBed?: { inWater(x: number, z: number): boolean; sinkM: number };
  /** the bridge decks, which the driven car's patch carries out to its railings (`followDrivenGround`) */
  decks?: { deckAt(x: number, z: number): number | null };
  /**
   * decks over water with no railings, Slättsjön's jetties (#2602): their planks are fixed boxes with real edges, the
   * driven car's patch is the bed under them over the water (`waterBed` must count it as water there), and on dry
   * ground at their shore end it rises to their top a sample out, so a car drives up onto them without a step
   */
  jetties?: Pick<Decks, 'deckAt' | 'boxes'>;
  /** the bridges' railings, as `solids` are given, which stop cars and props but not shots: they are open bars */
  railings?: PhysicsWorldOptions['solids'];
  props: readonly PropSpec[];
  /** more fixed boxes, such as the shooting range's bank: each its middle and half its size (m), turned about the vertical by rotationY (rad) */
  blocks?: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number; rotationY?: number }[];
  /**
   * more fixed shapes, each a convex outline (flat [x, z, ...]) stood up to the height `topY` gives over each corner, from
   * `bottomY`, or from below the ground without it: Skroten's fence, walls, wrecks and heaps (src/game/skroten-yard.ts)
   */
  solids?: readonly { p: readonly number[]; topY: readonly number[]; bottomY?: number }[];
  /**
   * more fixed shapes, as `solids` are given, that only the driven car's chassis meets (DRIVEN_OBSTACLE_GROUPS): the
   * landmarks' tables and stacks and the churchyard's wall and stones, which the game's own collide stops people on foot
   * and drive() at. They stand at a car's height, not as drawn (a low wall, a pool's edge), so shots, sight and the props
   * pass them, as they did before the car drove here
   */
  drivenSolids?: PhysicsWorldOptions['solids'];
  /**
   * boxes in the world (x0, z0, x1, z1) where the ground is built from the heightfield's refined cells, not its coarse
   * grid: hills finer than the grid, such as the shooting range's banks (range-hills.ts), which the coarse grid would
   * leave out between its samples and lean out over the lanes from a sample on top
   */
  fineGround?: readonly (readonly number[])[];
  /** the buildings, by their index in `data.b`, whose walls `solids` builds instead, such as Skroten's workshop with its door */
  passable?: readonly number[];
  /**
   * what only sight meets, beside the houses' roofs, which are always in it: the hedges, each a line (flat [x, z, ...])
   * standing `heightM` over the ground. Nothing else in the game meets them: cars stop at them by their own check
   * (BoundaryIndex), and shots pass through a hedge. A board fence isn't one: its panels are knockable props in this
   * world already, which sight meets as it meets a parked car, and stops meeting once they are knocked down. A box
   * stands on the run's line, the hedge's outer face, which every line through the hedge crosses
   */
  sightWalls?: readonly { p: readonly number[]; heightM: number }[];
}

/**
 * The share of a patch's samples within DRIVEN_GROUND_SHORE_SAMPLES of column c, row r that are water: 1 out on the lake,
 * less near the shore. `wet` is column by column, `side` samples a column.
 */
function wetShare(wet: Uint8Array, side: number, c: number, r: number) {
  const n = side - 1;
  let wetNear = 0,
    near = 0;
  for (let i = Math.max(0, c - DRIVEN_GROUND_SHORE_SAMPLES); i <= Math.min(n, c + DRIVEN_GROUND_SHORE_SAMPLES); i++)
    for (
      let j = Math.max(0, r - DRIVEN_GROUND_SHORE_SAMPLES);
      j <= Math.min(n, r + DRIVEN_GROUND_SHORE_SAMPLES);
      j++, near++
    )
      if (wet[i * side + j] === Wet.WATER) wetNear++;
  return wetNear / near;
}

/**
 * how far from a jetty's planks the wheels' bed in water stays unsunk, as at a shore (samples): about a car's wheelbase
 * and front overhang, where a car whose rear wheels are still on the planks puts its nose down. With the 0.55 m sink
 * there, a car rolled slowly off the end met the bed 2.15 m below the planks with its bumper before its wheels, and hung
 * on the edge with no wheel on anything; from 2 samples it drives away, on or back
 */
const JETTY_SHORE_SAMPLES = 4;

/**
 * The patch's samples with the water within JETTY_SHORE_SAMPLES of a jetty's planks counted as shore, so the wheels'
 * sink eases in beyond it as off any shore (wetShare); the samples themselves when there is no jetty.
 */
function jettyShore(wet: Uint8Array, side: number) {
  if (!wet.includes(Wet.UNDER_JETTY)) return wet;
  const shore = wet.slice();
  for (let c = 0; c < side; c++)
    for (let r = 0; r < side; r++) {
      if (wet[c * side + r] !== Wet.UNDER_JETTY) continue;
      for (let i = Math.max(0, c - JETTY_SHORE_SAMPLES); i <= Math.min(side - 1, c + JETTY_SHORE_SAMPLES); i++)
        for (let j = Math.max(0, r - JETTY_SHORE_SAMPLES); j <= Math.min(side - 1, r + JETTY_SHORE_SAMPLES); j++)
          if (shore[i * side + j] === Wet.WATER) shore[i * side + j] = Wet.UNDER_JETTY;
    }
  return shore;
}

/** a body's turn about the vertical, read from its own +z axis, as `follow` turns a car's capsule (π − the car's heading) */
const bodyYaw = (q: { x: number; y: number; z: number; w: number }) =>
  Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));

/** A car's capsule, for finding the props it is about to hit, and whether the player drives it: part of a Target */
type CarShape = Pick<Target, 'radius' | 'spine' | 'ahead' | 'isDriven'>;

/** Where a car or the player is to be at the end of the next step, and where it was at the end of the last. */
interface Target {
  x: number;
  y: number;
  z: number;
  /** the turn about the vertical; NaN for the player, who isn't turned */
  angle: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  fromAngle: number;
  /** whether it is to move in the next step */
  moving: boolean;
  /** a car's capsule: its radius and half its straight part, for finding the props it is about to hit (m); 0 for the player */
  radius: number;
  spine: number;
  /** how far the middle of a car's capsule lies ahead of its origin, along its length (m): car-body.ts's spineAhead */
  ahead: number;
  /** the car the player drives: what it knocks over stays down (`keptByProp`) */
  isDriven: boolean;
  /** the body it steers, so the loops over the targets need no map entries */
  body: Body;
  /** which way it moves across the ground in this step, a unit vector; 0, 0 when it stands still or only turns */
  dirX: number;
  dirZ: number;
  /** what the props it pushed have pushed back, against its move, since `takePushBack` last read it (N·s) */
  pushBackNs: number;
  /** one of the people, who push what is loose but knock nothing loose, so keep no prop in the world */
  person: boolean;
}

/**
 * A car's speed (m/s) once the props it pushed have pushed back `pushBackNs` against its move (N·s), the car weighing
 * `carKg`: slowed toward a stop, never turned round.
 */
export function speedAfterPushBack(v: number, pushBackNs: number, carKg: number) {
  const slowed = Math.abs(v) - pushBackNs / carKg;
  return slowed <= 0 ? 0 : Math.sign(v) * slowed;
}

// a contact is reported only above this (N), whole force, the vertical part too: a light prop resting on a stopped car
// stays quiet, but a heavy one (a 700 kg bale weighs about 6.9 kN) still reports every step, which `addPushBack` drops
// as the car's direction is 0. A knock at speed is many times this, and one below it would slow a car by under
// 0.006 m/s a step
const PUSH_BACK_THRESHOLD_N = 500;
const _v = { x: 0, y: 0, z: 0 };
const _vel = { x: 0, y: 0, z: 0 }; // a rolling bale's velocity, read and written back each step
const _f = { x: 0, y: 0, z: 0 }; // a contact's force on the car (addPushBack)
/** a quarter turn about z, which lays Rapier's upright cylinder along x */
const Z_TO_X = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const _q = { x: 0, y: 0, z: 0, w: 1 }; // yaw's: Rapier copies a rotation as it's given, so one serves every call
// where a body is and how it is turned, read into these: without one, Rapier makes a new object on every read, and
// these are read every step for every loose prop, and every frame for every one drawn
const _at = { x: 0, y: 0, z: 0 },
  _turn = { x: 0, y: 0, z: 0, w: 1 };

/** Where a range target stands now, and whether it is knocked loose: what a homing shot follows or skips. */
export interface StandingTarget {
  x: number;
  z: number;
  down: boolean;
}

/**
 * One Rapier world for the village. `follow` moves the cars and the player to where the game put them and brings the
 * props near the cars into the world, `step` runs one step of the simulation, and `propPose` reads where a prop has gone.
 */
export class PhysicsWorld {
  /** the props in Rapier's world, by index: the ones a car has come near */
  readonly joined: number[] = [];
  /** the props knocked loose and not yet back on their stands, by index, in the order they came loose */
  readonly loosened: number[] = [];
  /** the loose round props (bales), whose roll across the ground is slowed each step (dampRolls) */
  private readonly rolling: number[] = [];
  /** the spin damping the rolling bales were given, so dampRolls sees when `physics.roll-damping` changes (1/s) */
  private rollDampingSet = PHYSICS.ROLL_DAMPING_PER_S;
  private readonly R: Rapier;
  private readonly rapierWorld: InstanceType<Rapier['World']>;
  /** the ground as drawn, where the people, the cars and the player stand (PhysicsWorldOptions.groundAt) */
  private readonly standAt: (x: number, z: number) => number;
  /**
   * the ground under each car and person where it last stood, looked up again only once it moves: most cars are parked,
   * and the lookup (roads, parking, bridges, the track) ran for every one of them every step. The ground is fixed, as
   * the raised ground's cells built from standAt are
   */
  private readonly groundByMover = new WeakMap<object, { x: number; z: number; y: number }>();
  /** the terrain's own height, which Rapier's ground mesh follows */
  private readonly terrainAt: (x: number, z: number) => number;
  private readonly props: readonly PropSpec[];
  /** each prop's reach from its middle across the ground: half its footprint's diagonal (m) */
  private readonly reachByProp: Float64Array;
  /**
   * how far any corner of each prop's body, its `parts` included, is from its middle (m): what it can reach across the
   * ground whichever way it lies. A 6.5 m lamp on its side reaches over 3 m, where `reachByProp` says 0.14
   */
  private readonly bodyReachByProp: Float64Array;
  private readonly propBodies: (Body | null)[];
  /** whether each prop has been knocked loose: anchored where it stands until a car touches it */
  private readonly looseByProp: Uint8Array;
  /** 1 while `respawnFarAway` holds that the prop may go back, within one check; 0 otherwise */
  private readonly goesBackByProp: Uint8Array;
  /** the step each loose prop was knocked at */
  private readonly looseAtStepByProp: Uint32Array;
  /**
   * 1 for a loose prop the player knocked over: with the car they drive, a shot, or a prop one of those set going. It
   * stays down rather than going back after PHYSICS.PROP_RESPAWN_S, up to PHYSICS.PROPS_KEPT_MAX of them
   */
  private readonly keptByProp: Uint8Array;
  /** each loose prop's pose before the last step, 7 numbers a prop (x, y, z, qx, qy, qz, qw), for drawnPose */
  private readonly prevPose: Float64Array;
  private readonly hasPrev: Uint8Array;
  /**
   * For addPushBack, each prop a car pushed: the step that was, and what of the momentum it took in that step (N·s)
   * its contacts haven't counted yet: a lamp's pole and arm are two contacts, and they share one prop's take
   */
  private readonly pushedAtStepByProp: Float64Array;
  private readonly pushLeftByProp: Float64Array;
  /** each loose prop's horizontal velocity (x, z) just before a step, and the step that was, for addPushBack */
  private readonly preVelByProp: Float64Array;
  private readonly preVelAtStepByProp: Float64Array;
  /**
   * where each prop stands now, 4 numbers a prop (x, the middle's y, z, rotationY): where its spec puts it, or for one
   * that moves, where `moveStanding` last put it
   */
  private readonly stand: Float64Array;
  /** the props that move while they stand, by index */
  private readonly movers: number[] = [];
  /** the targets that stand still, by index: the range's boards, in the order they were added */
  private readonly boards: number[] = [];
  /**
   * each mover's stand at the end of the last step, 4 numbers a prop as in `stand`, which the next step's move starts
   * from
   */
  private readonly standFrom: Float64Array;
  /**
   * how far each mover reaches along its own x, behind and ahead of its middle, 2 numbers a prop (m): a running moose
   * is 3 m long on a post 10 cm wide
   */
  private readonly moverSpan: Float64Array;
  /** each mover's velocity over the last step, 3 numbers a prop (m/s): it keeps it when it's knocked loose */
  private readonly standVelocity: Float64Array;
  /** where the player is, on foot or in a car: a prop in sight of it isn't put back */
  private viewerX = 0;
  private viewerZ = 0;
  /** which prop each joined prop's collider belongs to, by the collider's handle */
  private readonly propByCollider = new Map<number, number>();
  /** the boxes addBlock added: each one's handle by its collider's, and its collider's by its handle */
  private readonly blockByCollider = new Map<number, number>();
  private readonly colliderByBlock = new Map<number, number>();
  private readonly events: InstanceType<Rapier['EventQueue']>;
  /** keeps the slick copies of the jetties' planks to the driven car's chassis (#2602) */
  private readonly hooks: RAPIER.PhysicsHooks | undefined;
  private readonly ray: InstanceType<Rapier['Ray']>;
  private readonly propCells = new Map<number, number[]>();
  private readonly carBodies = new Map<CarBody, Body>();
  /** each car's capsule's handle, for a ray cast to pass through without asking JavaScript */
  private readonly carColliders = new Map<CarBody, number>();
  /** the last ray cast's hit, which the next one writes into instead of making a new one */
  private castHit: CastHit | undefined;
  /**
   * What only sight meets, in a world of its own: the roofs, which the walls in the main world stop under, and the
   * hedges. Kept apart so no shot, wheel or body ever meets them; only `sightBlocked` casts into it, and it is built on
   * its first cast, so a game where nothing looks (no heist, no `?debug=senses`) never pays for it.
   */
  private sightWorld: RAPIER.World | null = null;
  private readonly buildSight: () => RAPIER.World;
  /** the buildings the sight world's roofs are built from: the world's own, then the ones replaceWalls was last given */
  private sightBuildings: Pick<WorldData, 'b'>;
  private sightHit: CastHit | undefined;
  private readonly carByCollider = new Map<number, CarBody>();
  /** the car the player drives, as `follow` was last told; null on foot */
  private yours: CarBody | null = null;
  /**
   * the car whose body is simulated outside this world (the player's dynamic chassis, rapier-drive.ts): `follow` leaves it
   * to its own body instead of making it a kinematic capsule. Null when no car is driven that way.
   */
  private dynamicDriven: CarBody | null = null;
  /** that car's own body (the chassis), and its collider's handle (-1 without one): what it touches comes loose */
  private dynamicBody: Body | null = null;
  private dynamicCollider = -1;
  /** that car's capsule, as a kinematic car's target has it, for finding the props its body is about to hit */
  private readonly dynamicShape = { radius: 0, spine: 0, ahead: 0, isDriven: false };
  private readonly personBodies = new Map<PersonBody, Body>();
  private readonly personByCollider = new Map<number, PersonBody>();
  private readonly playerBody: Body;
  /** followSolidPerson's bodies, by the person's index, each made on its first call */
  private readonly solidPeople: Body[] = [];
  /** those of them parked far under the ground while they're indoors, as the player's body is */
  private readonly solidPeopleAway = new Set<Body>();
  /** the terrain's collider, and the raised ground's built so far: what a shot meets there is the ground */
  private readonly groundColliders = new Set<number>();
  /** the fixed body the ground, the walls and the solids hang on */
  private readonly fixedBody: Body;
  /** the buildings' walls, as one trimesh (wallTriangles), null while there are none; replaceWalls swaps it */
  private wallCollider: InstanceType<Rapier['Collider']> | null = null;
  /** PhysicsWorldOptions.waterBed */
  private readonly waterBed: PhysicsWorldOptions['waterBed'];
  /** the railings' colliders, which a shot passes through */
  private readonly shotsPass = new Set<number>();
  /**
   * the driven car's patch of the ground as drawn, and the one it replaced, which goes DRIVEN_GROUND_OVERLAP_STEPS
   * after: a new collider reaches the ray casts only with the next step, so the wheels stand on the old one until then.
   * Both are sampled on the same grid, so where they overlap they are one surface
   */
  private drivenGround: DrivenGround | null = null;
  private oldDrivenGround: DrivenGround | null = null;
  /** the next patch, sampled a little each step ahead of the car (DRIVEN_GROUND_AHEAD_M) */
  private nextGround: GroundSamples | null = null;
  /** PhysicsWorldOptions.decks */
  private readonly decks: PhysicsWorldOptions['decks'];
  /** PhysicsWorldOptions.jetties */
  private readonly jetties: PhysicsWorldOptions['jetties'];
  /** the cells whose raised ground is built, or queued to be, by cellKey */
  private readonly raisedCells = new Set<number>();
  /** the built ones' bodies and colliders, by cellKey, so a cell no loose prop needs any more can be taken out */
  private readonly raisedBuilt = new Map<number, { body: Body; collider: number }>();
  /** the cells waiting for their raised ground, by cellKey, the nearest to where a prop came loose first */
  private readonly raisedQueue: number[] = [];
  /**
   * whether a knock built its prop's own cell since the last buildRaisedGround, which then leaves the queue for the next
   * frame: the cell and the prop's first fall already take that frame several milliseconds (#1495)
   */
  private builtOwnCell = false;
  /** whether the last buildRaisedGround skipped the queue for a knock: the next doesn't, whatever was knocked */
  private skippedQueue = false;
  /** how many props have joined the world in this step, counted from `follow` (JOINS_PER_STEP) */
  private joinsThisStep = 0;
  /** whether the ground as drawn is the terrain's own, so there is no raised ground to build */
  private readonly flatGround: boolean;
  private readonly seen = new Set<object>();
  /** where the knocked props were at the start of the last leaveFar, x then z, and how many (looseNear) */
  private looseAt = new Float64Array(64);
  private looseAtCount = 0;
  /** the collider a ray cast passes through: the car the shot was fired from */
  private skipCollider = -1;
  /** the cars and people a ray cast may stop at; undefined: all of them */
  private castHittable: ((thing: CarBody | PersonBody) => boolean) | undefined;
  // what a ray cast can meet: not the car fired from, nor someone knocked down since the last step, whose capsule only leaves at
  // the next followPeople (the second pellet of a shotgun's spread would stop at it), nor a car or person castHittable
  // leaves out, so the cast looks past them to what is behind
  private readonly castable = (handle: number) => {
    if (handle === this.skipCollider || this.shotsPass.has(handle)) return false;
    const person = this.personByCollider.get(handle),
      hittable = this.castHittable;
    if (person) return !person.down && (!hittable || hittable(person));
    if (!hittable) return true;
    const car = this.carByCollider.get(handle);
    return !car || hittable(car);
  };
  /** where the props near the player were last looked for */
  private joinedAtX = Number.NaN;
  /** the player is in a car, their body parked under the origin: not near anything there */
  private playerAway = false;
  private joinedAtZ = Number.NaN;
  private readonly targets = new Map<Body, Target>();
  private stepCount = 0;
  private lastStepMs = 0;

  constructor(
    R: Rapier,
    {
      data,
      heightfield,
      groundAt,
      waterBed,
      decks,
      jetties,
      props,
      blocks = [],
      solids = [],
      drivenSolids = [],
      railings = [],
      passable = [],
      sightWalls = [],
      fineGround = [],
    }: PhysicsWorldOptions,
  ) {
    this.R = R;
    this.standAt = groundAt ?? ((x, z) => heightfield.heightAt(x, z));
    this.waterBed = waterBed;
    this.decks = decks;
    this.jetties = jetties;
    this.terrainAt = (x, z) => heightfield.heightAt(x, z);
    this.flatGround = !groundAt;
    this.props = props;
    this.reachByProp = Float64Array.from(props, p => Math.hypot(p.widthM, p.depthM) / 2);
    this.bodyReachByProp = Float64Array.from(props, p => {
      let reach = Math.hypot(p.widthM, p.heightM, p.depthM) / 2;
      for (const part of p.parts ?? [])
        reach = Math.max(
          reach,
          Math.hypot(Math.abs(part.x) + part.hx, Math.abs(part.y) + part.hy, Math.abs(part.z) + part.hz),
        );
      return reach;
    });
    this.propBodies = props.map(() => null);
    this.looseByProp = new Uint8Array(props.length);
    this.prevPose = new Float64Array(props.length * 7);
    this.hasPrev = new Uint8Array(props.length);
    this.pushedAtStepByProp = new Float64Array(props.length).fill(-2);
    this.preVelByProp = new Float64Array(props.length * 2);
    this.preVelAtStepByProp = new Float64Array(props.length).fill(-2);
    this.pushLeftByProp = new Float64Array(props.length);
    this.goesBackByProp = new Uint8Array(props.length);
    this.looseAtStepByProp = new Uint32Array(props.length);
    this.keptByProp = new Uint8Array(props.length);
    this.stand = new Float64Array(props.length * 4);
    this.standFrom = new Float64Array(props.length * 4);
    this.standVelocity = new Float64Array(props.length * 3);
    this.moverSpan = new Float64Array(props.length * 2);
    props.forEach((p, i) => {
      const k = i * 4;
      this.stand[k] = this.standFrom[k] = p.x;
      this.stand[k + 1] = this.standFrom[k + 1] = p.baseY + p.heightM / 2;
      this.stand[k + 2] = this.standFrom[k + 2] = p.z;
      this.stand[k + 3] = this.standFrom[k + 3] = p.rotationY;
      if (p.isTarget && !p.moves) this.boards.push(i);
      if (p.moves) {
        this.movers.push(i);
        let back = p.widthM / 2,
          ahead = p.widthM / 2;
        for (const part of p.parts ?? []) {
          back = Math.max(back, part.hx - part.x);
          ahead = Math.max(ahead, part.x + part.hx);
        }
        this.moverSpan[i * 2] = back;
        this.moverSpan[i * 2 + 1] = ahead;
        return; // not in the grid, which is for finding props by where they stand for good
      }
      const key = cellKey(Math.floor(p.x / PROP_CELL_M), Math.floor(p.z / PROP_CELL_M)),
        cell = this.propCells.get(key);
      if (cell) cell.push(i);
      else this.propCells.set(key, [i]);
    });
    this.rapierWorld = new R.World({ x: 0, y: -PHYSICS.GRAVITY, z: 0 });
    this.rapierWorld.timestep = STEP_S;
    this.events = new R.EventQueue(true);
    this.ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    this.fixedBody = this.rapierWorld.createRigidBody(R.RigidBodyDesc.fixed());
    const fixed = this.fixedBody;
    const ground = groundTriangles(heightfield, fineGround);
    this.groundColliders.add(
      this.rapierWorld.createCollider(
        R.ColliderDesc.trimesh(ground.vertices, ground.indices).setCollisionGroups(TERRAIN_GROUPS),
        fixed,
      ).handle,
    );
    this.sightBuildings = data;
    this.replaceWalls(data, passable);
    this.playerBody = this.rapierWorld.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -1000, 0), // out of the way until `follow` places it
    );
    this.rapierWorld.createCollider(R.ColliderDesc.capsule(PLAYER_HALF_HEIGHT_M, PERSON_RADIUS_M), this.playerBody);
    const box = (b: NonNullable<PhysicsWorldOptions['blocks']>[number]) => {
      const half = (b.rotationY ?? 0) / 2;
      return R.ColliderDesc.cuboid(b.hx, b.hy, b.hz)
        .setTranslation(b.x, b.y, b.z)
        .setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) });
    };
    for (const b of blocks) this.rapierWorld.createCollider(box(b), fixed);
    // each plank box twice: as any box to all but the driven car's chassis, and slick to that chassis alone
    // (the hook drops its contacts with anything else), so a car whose wheels have run off the planks slides off them
    // rather than hanging on its belly (#2602)
    const slick = new Set<number>();
    for (const b of jetties?.boxes() ?? []) {
      this.rapierWorld.createCollider(box(b).setCollisionGroups(JETTY_GROUPS), fixed);
      const c = this.rapierWorld.createCollider(
        box(b)
          .setFriction(0)
          .setFrictionCombineRule(R.CoefficientCombineRule.Min)
          .setActiveHooks(R.ActiveHooks.FILTER_CONTACT_PAIRS),
        fixed,
      );
      slick.add(c.handle);
    }
    this.hooks = slick.size
      ? {
          // the chassis is the driven body's one collider (setDynamicDriven); the world can't be read mid-step
          filterContactPair: (c1, c2) =>
            (slick.has(c1) ? c2 : c1) === this.dynamicCollider ? R.SolverFlags.COMPUTE_IMPULSE : null,
          filterIntersectionPair: () => true,
        }
      : undefined;
    for (const s of solids) {
      const hull = R.ColliderDesc.convexHull(solidPoints(s, heightfield));
      if (hull) this.rapierWorld.createCollider(hull, fixed);
    }
    for (const s of drivenSolids) {
      const hull = R.ColliderDesc.convexHull(solidPoints(s, heightfield));
      if (hull) this.rapierWorld.createCollider(hull.setCollisionGroups(DRIVEN_OBSTACLE_GROUPS), fixed);
    }
    for (const s of railings) {
      const hull = R.ColliderDesc.convexHull(solidPoints(s, heightfield));
      if (hull) this.shotsPass.add(this.rapierWorld.createCollider(hull, fixed).handle);
    }
    props.forEach((p, i) => {
      if (p.isTarget || p.moves) this.join(i);
    });
    this.rapierWorld.step(); // ray casts read the broad phase, which a step builds: one now, so they work before the first frame
    this.buildSight = () => buildSightWorld(R, this.sightBuildings, heightfield, this.standAt, sightWalls);
  }

  /**
   * Builds the buildings' walls again from `data.b`, but the `passable` ones (by their index there): for the builder's
   * houses, added, moved or removed after the world was built (#779). Seen by the cars and ray casts from the next step.
   * Their roofs, which only sight meets, are built again from them on the next `sightBlocked`.
   */
  replaceWalls(data: Pick<WorldData, 'b'>, passable: readonly number[]) {
    this.sightBuildings = data;
    this.sightWorld?.free();
    this.sightWorld = null;
    this.sightHit = undefined; // a hit of the world just freed
    if (this.wallCollider) this.rapierWorld.removeCollider(this.wallCollider, true); // waking what leant on the old walls
    this.wallCollider = null;
    const walls = wallTriangles(data, { heightAt: this.terrainAt }, new Set(passable));
    if (walls.indices.length)
      this.wallCollider = this.rapierWorld.createCollider(
        this.R.ColliderDesc.trimesh(walls.vertices, walls.indices),
        this.fixedBody,
      );
  }

  /** the time the last step took (ms) */
  get stepMs() {
    return this.lastStepMs;
  }

  /** how many steps have run since the world was built */
  get steps() {
    return this.stepCount;
  }

  /** the Rapier world itself, for code that builds its own bodies in it (rapier-drive.ts) */
  get world(): InstanceType<Rapier['World']> {
    return this.rapierWorld;
  }

  /**
   * Adds a fixed box after the world is built: the centre of its foot at (x, y, z), half extents (m), turned by `yaw`
   * about the vertical, its own x axis towards (cos yaw, sin yaw) in x and z. It reaches WALL_FOOT_M below its foot, as
   * the walls do, so on a slope no shot passes under its raised end. Shots stop at it as at a wall, and a cast says which
   * box it met (SegmentHit.block). Returns its handle, for removeBlock: the arena's straw bales and walls, placed and taken
   * away while you play.
   */
  // called through ArenaDeps (arena.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  addBlock(b: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }): number {
    const half = -b.yaw / 2, // a turn about +y by θ takes x to (cos θ, -sin θ): -yaw takes it to (cos yaw, sin yaw)
      body = this.rapierWorld.createRigidBody(
        this.R.RigidBodyDesc.fixed()
          .setTranslation(b.x, b.y + b.hy - WALL_FOOT_M / 2, b.z)
          .setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }),
      ),
      collider = this.rapierWorld.createCollider(
        this.R.ColliderDesc.cuboid(b.hx, b.hy + WALL_FOOT_M / 2, b.hz),
        body,
      ).handle;
    this.blockByCollider.set(collider, body.handle);
    this.colliderByBlock.set(body.handle, collider);
    return body.handle;
  }

  /** Takes out a box addBlock added, by its handle. */
  // called through ArenaDeps (arena.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  removeBlock(handle: number) {
    const body = this.rapierWorld.getRigidBody(handle);
    if (body) this.rapierWorld.removeRigidBody(body); // and its collider with it
    this.blockByCollider.delete(this.colliderByBlock.get(handle) ?? -1);
    this.colliderByBlock.delete(handle);
  }

  /** The car whose body `colliderHandle` is, or null: what the player's dynamic chassis hit, for its crash. */
  // called through DriveHost (rapier-drive.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  carOfCollider(colliderHandle: number): CarBody | null {
    return this.carByCollider.get(colliderHandle) ?? null;
  }

  /**
   * Marks `car` as simulated outside this world by `body` (the player's dynamic chassis, made in this world), so `follow`
   * leaves it to that body, or null to let it be a kinematic capsule again. A kinematic body already made for it is
   * removed. The anchored props the body is about to hit, or touches, come loose, as a kinematic car knocks them. The
   * body's collider is the car's, as a capsule's is: a shot or a look that meets it meets that car, and one from inside
   * the car looks past it.
   */
  setDynamicDriven(car: CarBody | null, body: Body | null = null) {
    if (this.dynamicCollider >= 0) {
      this.carByCollider.delete(this.dynamicCollider);
      if (this.dynamicDriven) this.carColliders.delete(this.dynamicDriven);
    }
    this.dynamicBody = car ? body : null;
    this.dynamicCollider =
      this.dynamicBody && this.dynamicBody.numColliders() > 0 ? this.dynamicBody.collider(0).handle : -1;
    if (car) {
      const shape = this.dynamicShape;
      shape.radius = bodyRadius(car);
      shape.spine = Math.max(0.01, spineHalf(car));
      shape.ahead = spineAhead(car);
    }
    if (car !== this.dynamicDriven) {
      this.dynamicDriven = car;
      const kinematic = car ? this.carBodies.get(car) : undefined;
      if (car && kinematic) {
        this.carByCollider.delete(kinematic.collider(0).handle);
        this.rapierWorld.removeRigidBody(kinematic);
        this.carBodies.delete(car);
        this.carColliders.delete(car);
        this.targets.delete(kinematic);
      }
    }
    if (car && this.dynamicCollider >= 0) {
      this.carByCollider.set(this.dynamicCollider, car);
      this.carColliders.set(car, this.dynamicCollider);
    }
    if (!car) {
      this.dropGround(this.drivenGround);
      this.dropGround(this.oldDrivenGround);
      this.drivenGround = this.oldDrivenGround = null;
      this.nextGround = null;
    }
  }

  /**
   * Keeps the driven car's patch of the ground as drawn under (x, z), the car's centre: the ground its chassis and
   * wheels stand on, as they pass through the terrain (CHASSIS_GROUPS). Moves it once the car nears its edge; call it
   * before the car's wheels are cast, each step and wherever the car is put.
   */
  // called through DriveHost (rapier-drive.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  followDrivenGround(x: number, z: number) {
    this.dropReplacedGround();
    if (this.sampleAhead(x, z)) return;
    const samples = this.samplesRound(x, z);
    this.layGround(samples, this.bedHeights(samples));
  }

  /** The patch a move replaced goes once its overlap with the new one is over. */
  private dropReplacedGround() {
    const old = this.oldDrivenGround;
    if (old && this.stepCount > old.untilStep) {
      this.dropGround(old);
      this.oldDrivenGround = null;
    }
  }

  /**
   * While the car at (x, z) is well inside the current patch: past DRIVEN_GROUND_AHEAD_M from its middle, samples the
   * next patch a little, ahead of the car the way it is going, so the move has little left to sample (a whole patch at
   * once would stall a step), and says true. False when the car needs a patch round it now.
   */
  private sampleAhead(x: number, z: number): boolean {
    const g = this.drivenGround;
    if (!g || Math.abs(x - g.x) >= DRIVEN_GROUND_MOVE_M || Math.abs(z - g.z) >= DRIVEN_GROUND_MOVE_M) return false;
    const step = DRIVEN_GROUND_STEP_M,
      dx = x - g.x,
      dz = z - g.z,
      d = Math.hypot(dx, dz);
    if (d < DRIVEN_GROUND_AHEAD_M) return true;
    // from the middle, not the car, so the aim holds still while the car drives straight on: the car will be about
    // DRIVEN_GROUND_MOVE_M out at the move, and the new patch's middle as far again past it
    const out = DRIVEN_GROUND_MOVE_M + DRIVEN_GROUND_AHEAD_M,
      ax = Math.round((g.x + (dx / d) * out) / step) * step,
      az = Math.round((g.z + (dz / d) * out) / step) * step,
      next = this.nextGround;
    if (!next) this.nextGround = this.newSamples(ax, az);
    else if (Math.hypot(next.x - ax, next.z - az) > DRIVEN_GROUND_REAIM_M) aimSamples(next, ax, az); // its arrays kept: a car going round re-aims often
    this.fillSamples(this.nextGround as GroundSamples, DRIVEN_GROUND_SAMPLES_PER_STEP);
    return true;
  }

  /** The patch sampled ahead if the car at (x, z) is well inside it, else one round the car now, sampled whole. */
  private samplesRound(x: number, z: number): GroundSamples {
    const step = DRIVEN_GROUND_STEP_M,
      ahead = this.nextGround,
      samples =
        ahead && Math.abs(x - ahead.x) < DRIVEN_GROUND_MOVE_M && Math.abs(z - ahead.z) < DRIVEN_GROUND_MOVE_M
          ? ahead
          : this.newSamples(Math.round(x / step) * step, Math.round(z / step) * step);
    this.nextGround = null;
    this.fillSamples(samples, Infinity);
    return samples;
  }

  /**
   * The heights the wheels stand on over a sampled patch. In water they stand on the bed, eased in over the water's
   * samples nearest the shore: a sudden 0.55 m step there would catch the chassis's nose as it drives out. Dry ground
   * keeps its height, so a road along a lake doesn't lean the car toward the water.
   */
  private bedHeights(samples: GroundSamples): Float32Array {
    const { ground, wet } = samples,
      n = Math.round((2 * DRIVEN_GROUND_HALF_M) / DRIVEN_GROUND_STEP_M),
      side = n + 1,
      heights = new Float32Array(side * side),
      bed = this.waterBed,
      shore = jettyShore(wet, side);
    for (let c = 0, k = 0; c <= n; c++)
      for (let r = 0; r <= n; r++, k++)
        heights[k] = ground[k] - (bed && shore[k] === Wet.WATER ? bed.sinkM * wetShare(shore, side, c, r) : 0);
    return heights;
  }

  /**
   * Makes the patch's height field and puts it under the car, in place of the last: that one stays a few steps, until the
   * new one is in the ray casts, and the one before it, if two moves came that close, goes now.
   */
  private layGround(samples: GroundSamples, heights: Float32Array) {
    const n = Math.round((2 * DRIVEN_GROUND_HALF_M) / DRIVEN_GROUND_STEP_M),
      g = this.drivenGround,
      // Rapier's height field: n cells a side, its heights column by column, columns along x and rows along z, round its body
      R = this.R,
      body = this.rapierWorld.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(samples.x, 0, samples.z)),
      collider = this.rapierWorld.createCollider(
        R.ColliderDesc.heightfield(
          n,
          n,
          heights,
          { x: 2 * DRIVEN_GROUND_HALF_M, y: 1, z: 2 * DRIVEN_GROUND_HALF_M },
          R.HeightFieldFlags.FIX_INTERNAL_EDGES,
        ).setCollisionGroups(DRIVEN_GROUND_GROUPS),
        body,
      ).handle;
    this.groundColliders.add(collider);
    this.dropGround(this.oldDrivenGround);
    if (g) g.untilStep = this.stepCount + DRIVEN_GROUND_OVERLAP_STEPS;
    this.oldDrivenGround = g;
    this.drivenGround = { ...samples, body, collider, heights, untilStep: Infinity };
  }

  /** An empty set of samples for a patch round (x, z), on the patches' grid. */
  private newSamples(x: number, z: number): GroundSamples {
    const side = Math.round((2 * DRIVEN_GROUND_HALF_M) / DRIVEN_GROUND_STEP_M) + 1,
      p = { x, z, x0: 0, z0: 0, ground: new Float32Array(side * side), wet: new Uint8Array(side * side), filled: 0 };
    aimSamples(p, x, z);
    return p;
  }

  /**
   * Samples up to `most` more of `p`, column by column: what the current patch holds is on the same grid, so it is
   * copied, and only the rest costs a groundAt. A sample just off a bridge deck takes the deck's height: the railing
   * stops a car short of it, and the ground falling away to the channel between it and the deck's last sample would
   * slope the deck down inside the railing.
   */
  private fillSamples(p: GroundSamples, most: number) {
    const step = DRIVEN_GROUND_STEP_M,
      side = Math.round((2 * DRIVEN_GROUND_HALF_M) / step) + 1,
      g = this.drivenGround,
      bed = this.waterBed,
      decks = this.decks,
      jetties = this.jetties;
    let sampled = 0;
    for (; p.filled < side * side && sampled < most; p.filled++) {
      const k = p.filled,
        c = Math.floor(k / side),
        r = k % side,
        px = p.x0 + c * step,
        pz = p.z0 + r * step,
        oc = g ? Math.round((px - g.x0) / step) : -1,
        or = g ? Math.round((pz - g.z0) / step) : -1;
      if (g && oc >= 0 && oc < side && or >= 0 && or < side) {
        p.ground[k] = g.ground[oc * side + or];
        p.wet[k] = g.wet[oc * side + or];
        continue;
      }
      sampled++;
      let h = this.standAt(px, pz),
        onDeck = decks?.deckAt(px, pz) != null;
      let wet = !!bed?.inWater(px, pz),
        under = false;
      if (jetties) {
        // under a jetty's planks over the water, the bed, unsunk, as at a shore: its boxes are the planks, and its end is
        // where a car leaves them for the water, as it leaves a shore. On dry ground a sample out from one, its top, as a
        // bridge's end is carried, so a car drives up onto it without a step; never over the water beside it
        if (wet && jetties.deckAt(px, pz) !== null) {
          h = this.terrainAt(px, pz);
          wet = false;
          under = true;
        } else if (!wet)
          for (const [ox, oz] of NEIGHBOURS) {
            const qx = px + ox * step,
              qz = pz + oz * step,
              top = jetties.deckAt(qx, qz);
            if (top !== null && top > h && !bed?.inWater(qx, qz)) h = top;
          }
      }
      if (decks && !onDeck)
        for (const [ox, oz] of NEIGHBOURS) {
          const deck = decks.deckAt(px + ox * step, pz + oz * step);
          if (deck !== null && deck >= h) {
            h = deck;
            onDeck = true;
          }
        }
      p.ground[k] = h;
      p.wet[k] = onDeck ? Wet.DECK : under ? Wet.UNDER_JETTY : wet ? Wet.WATER : Wet.DRY;
    }
  }

  /**
   * The height of the driven car's patch at (x, z), where its wheels stand, between its samples; NaN off it. What a car
   * put there is set down on, after `followDrivenGround`.
   */
  // called through DriveHost (rapier-drive.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  drivenGroundAt(x: number, z: number) {
    const top = this.jetties?.deckAt(x, z) ?? null;
    if (top !== null) return top; // on a jetty's planks, which are boxes over the patch
    const g = this.drivenGround;
    if (!g) return Number.NaN;
    const step = DRIVEN_GROUND_STEP_M,
      n = Math.round((2 * DRIVEN_GROUND_HALF_M) / step),
      u = (x - g.x0) / step,
      v = (z - g.z0) / step;
    if (!(u >= 0 && u <= n && v >= 0 && v <= n)) return Number.NaN;
    const c = Math.min(n - 1, Math.floor(u)),
      r = Math.min(n - 1, Math.floor(v)),
      fu = u - c,
      fv = v - r,
      side = n + 1,
      h = g.heights,
      k = c * side + r;
    return (h[k] * (1 - fv) + h[k + 1] * fv) * (1 - fu) + (h[k + side] * (1 - fv) + h[k + side + 1] * fv) * fu;
  }

  private dropGround(g: { body: Body; collider: number } | null) {
    if (!g) return;
    this.groundColliders.delete(g.collider);
    this.rapierWorld.removeRigidBody(g.body);
  }

  /**
   * Moves the cars and the player to where the game put them this step, and brings the props near the cars into the
   * world. The player pushes what is loose but knocks nothing loose: walking past a mailbox leaves it standing. What
   * `driven`, the car the player drives, knocks over stays down (`keptByProp`). It is required, with `null` on foot,
   * so a caller that forgets it fails the typecheck instead of silently keeping nothing.
   */
  follow(
    cars: readonly (CarBody & { readonly air?: number })[], // air: m off the ground, off a lip (#117 part 3)
    player: { x: number; z: number } | null,
    viewer: { x: number; z: number },
    driven: CarBody | null,
  ) {
    const { R, seen } = this;
    this.viewerX = viewer.x;
    this.viewerZ = viewer.z;
    seen.clear();
    this.joinsThisStep = 0;
    this.yours = driven;
    for (const car of cars) {
      if (car === this.dynamicDriven) {
        this.joinNearDynamic(car); // its own dynamic body is the car, not a kinematic capsule
        continue;
      }
      seen.add(car);
      let body = this.carBodies.get(car);
      // the capsule the game's own collisions give the car (car-body.ts), so the two agree on where its body is
      const r = bodyRadius(car),
        half = Math.max(0.01, spineHalf(car)),
        ahead = spineAhead(car);
      if (!body) {
        body = this.rapierWorld.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased().setTranslation(
            car.x,
            this.standAt(car.x, car.z) + (car.air ?? 0) + r,
            car.z,
          ),
        );
        // a capsule lies along the body's z, and the body turns so that z points where the car does; a model whose body
        // sits off its origin has its capsule that far along z too
        const collider = this.rapierWorld.createCollider(
          R.ColliderDesc.capsule(half, r)
            .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
            .setTranslation(0, 0, ahead)
            // the props it pushes report how hard they push back (addPushBack); only a car's contacts, so a prop resting
            // on the ground or on another prop costs no event a step
            .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
            .setContactForceEventThreshold(PUSH_BACK_THRESHOLD_N),
          body,
        );
        this.carBodies.set(car, body);
        this.carColliders.set(car, collider.handle);
        this.carByCollider.set(collider.handle, car);
      }
      // the game's heading h points the car at (sin h, -cos h); a turn of π - h about y takes z there. A car in the air
      // takes its body up with it, so it flies over what it passes above
      const target = this.aim(body, car.x, this.groundUnder(car) + (car.air ?? 0) + r, car.z, Math.PI - car.h);
      target.radius = r;
      target.spine = half;
      target.ahead = ahead;
      target.isDriven = car === this.yours;
      // a parked car has joined what is near it already. Near is from the car's body, not its middle: a long car's
      // nose would otherwise be past a prop before a short join distance brought it into the world
      if (target.moving) {
        const reach = bodyReach(car);
        this.joinNear(car.x, car.z, PHYSICS.PROP_JOIN_M + reach, reach + JOIN_AT_ONCE_M);
      }
    }
    for (const car of this.carBodies.keys()) {
      const body = this.carBodies.get(car);
      if (body && !seen.has(car)) {
        this.carByCollider.delete(body.collider(0).handle);
        this.rapierWorld.removeRigidBody(body);
        this.carBodies.delete(car);
        this.carColliders.delete(car);
        this.targets.delete(body);
      }
    }
    if (player) {
      const y = this.standAt(player.x, player.z) + PERSON_RADIUS_M + PLAYER_HALF_HEIGHT_M;
      this.aim(this.playerBody, player.x, y, player.z, Number.NaN);
    } else this.aim(this.playerBody, 0, -1000, 0, Number.NaN); // in a car: out of the way
    this.playerAway = !player;
  }

  /** The ground under a car or a person, from groundByMover while it hasn't moved. */
  private groundUnder(mover: { x: number; z: number }) {
    const known = this.groundByMover.get(mover);
    if (known && known.x === mover.x && known.z === mover.z) return known.y;
    const y = this.standAt(mover.x, mover.z);
    if (known) {
      known.x = mover.x;
      known.z = mover.z;
      known.y = y;
    } else this.groundByMover.set(mover, { x: mover.x, z: mover.z, y });
    return y;
  }

  /**
   * Moves the people within PERSON_JOIN_M of `near` (the player) to where the game put them, as capsules of their size,
   * so a shot can hit them. Like the player, they push what is loose but knock nothing loose. One knocked down leaves.
   * The props within PROP_SHOT_JOIN_M of `near` join the world too, for the shots.
   */
  followPeople(people: readonly PersonBody[], near: { x: number; z: number }) {
    const { R, seen } = this;
    // the first time, joinedAt is NaN, and a NaN distance is never near: they're looked for
    if (!(Math.hypot(near.x - this.joinedAtX, near.z - this.joinedAtZ) < PROP_SHOT_JOIN_EVERY_M)) {
      this.joinNear(near.x, near.z, PROP_SHOT_JOIN_M);
      this.joinedAtX = near.x;
      this.joinedAtZ = near.z;
    }
    seen.clear();
    for (const p of people) {
      if (p.down || Math.hypot(p.x - near.x, p.z - near.z) > PERSON_JOIN_M) continue;
      seen.add(p);
      const y = this.groundUnder(p) + (PERSON_RADIUS_M + PLAYER_HALF_HEIGHT_M) * p.scale;
      let body = this.personBodies.get(p);
      if (!body) {
        body = this.rapierWorld.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, y, p.z));
        const collider = this.rapierWorld.createCollider(
          R.ColliderDesc.capsule(PLAYER_HALF_HEIGHT_M * p.scale, PERSON_RADIUS_M * p.scale).setCollisionGroups(
            PERSON_GROUPS,
          ),
          body,
        );
        this.personBodies.set(p, body);
        this.personByCollider.set(collider.handle, p);
      }
      this.aim(body, p.x, y, p.z, Number.NaN, true);
    }
    for (const p of this.personBodies.keys()) {
      const body = this.personBodies.get(p);
      if (body && !seen.has(p)) {
        this.personByCollider.delete(body.collider(0).handle);
        this.rapierWorld.removeRigidBody(body);
        this.personBodies.delete(p);
        this.targets.delete(body);
      }
    }
  }

  /**
   * Moves one of the people cars stop at as at a wall, Plåt-Pelle (#2041) or Galne Gunnar, by their index `k`, to where
   * the game put them: a capsule of radius `r` (m) that only the driven car's chassis meets (DRIVEN_OBSTACLE_GROUPS);
   * shots and sight pass it. Null puts it far under the ground, out of the way. Each index keeps its first call's `r`.
   */
  followSolidPerson(k: number, at: { x: number; z: number } | null, r: number) {
    let body = this.solidPeople[k];
    if (!body) {
      body = this.rapierWorld.createRigidBody(
        this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -1000, 0),
      );
      const collider = this.rapierWorld.createCollider(
        this.R.ColliderDesc.capsule(PLAYER_HALF_HEIGHT_M, r).setCollisionGroups(DRIVEN_OBSTACLE_GROUPS),
        body,
      );
      this.shotsPass.add(collider.handle);
      this.solidPeople[k] = body;
    }
    if (at) {
      this.solidPeopleAway.delete(body);
      this.aim(body, at.x, this.groundUnder(at) + r + PLAYER_HALF_HEIGHT_M, at.z, Number.NaN, true);
    } else {
      this.solidPeopleAway.add(body);
      this.aim(body, 0, -1000, 0, Number.NaN, true);
    }
  }

  // a body parked far under the ground, the player's or a solid person's, which the loops that compare positions across
  // the ground alone would see standing at (0, 0)
  private isParked(body: Body) {
    return (body === this.playerBody && this.playerAway) || this.solidPeopleAway.has(body);
  }

  /** how many people the world holds */
  get people() {
    return this.personBodies.size;
  }

  /**
   * Moves prop i's stand to (x, z), on ground at `baseY`, turned `rotationY`: for a prop that `moves`, once a step
   * before `step`. While it stands, the next step takes it there, so a shot
   * meets it where it is drawn; knocked loose, it falls from where it was, and it is put back where its stand is then.
   */
  moveStanding(i: number, x: number, baseY: number, z: number, rotationY: number) {
    const k = i * 4;
    this.stand[k] = x;
    this.stand[k + 1] = baseY + this.props[i].heightM / 2;
    this.stand[k + 2] = z;
    this.stand[k + 3] = rotationY;
    const from = this.standFrom;
    if (Math.hypot(x - from[k], z - from[k + 2]) <= TELEPORT_M) return;
    // put there, not moved: it jumps, as a car does (`aim`), rather than sweep through what is between
    from[k] = x;
    from[k + 1] = this.stand[k + 1];
    from[k + 2] = z;
    from[k + 3] = rotationY;
    const body = this.propBodies[i];
    if (!body || this.looseByProp[i]) return;
    _v.x = x;
    _v.y = from[k + 1];
    _v.z = z;
    body.setTranslation(_v, true);
    body.setRotation(yaw(rotationY), true);
  }

  /**
   * Runs one step of STEP_S, the game's own (fixed-step.ts): the game runs it at the end of each of its steps, once its
   * rules have moved the cars and the people and `follow` has told the world where they are. One clock for both, so a
   * car meets a prop in the same step its rules moved it.
   */
  step(now: () => number = () => 0) {
    const t0 = now();
    if (this.rapierWorld.gravity.y !== -PHYSICS.GRAVITY) {
      this.rapierWorld.gravity = { x: 0, y: -PHYSICS.GRAVITY, z: 0 };
      // a change of gravity wakes nothing by itself: a prop asleep in mid-air at zero gravity would stay there
      for (const i of this.loosened) this.propBodies[i]?.wakeUp();
    }
    this.loosenMoversMeeting();
    // which way each car moves in this step, for what the props it pushes push back against (addPushBack)
    for (const t of this.targets.values()) {
      const dx = t.moving ? t.x - t.fromX : 0,
        dz = t.moving ? t.z - t.fromZ : 0,
        d = Math.hypot(dx, dz);
      t.dirX = d > 0 ? dx / d : 0;
      t.dirZ = d > 0 ? dz / d : 0;
    }
    for (const t of this.targets.values()) {
      if (!t.moving) continue;
      const { body } = t;
      _v.x = t.x;
      _v.y = t.y;
      _v.z = t.z;
      body.setNextKinematicTranslation(_v);
      if (Number.isNaN(t.angle)) continue;
      body.setNextKinematicRotation(yaw(t.angle));
      // a prop this step's move takes the car into comes loose first, so the car pushes it rather than meeting an
      // anchored box it is already inside of, which Rapier pushes out sideways: at speed, or a glancing hit, it passed through
      this.loosenAhead(t.x, t.z, t.angle, t, Math.hypot(t.x - t.fromX, t.z - t.fromZ));
    }
    this.loosenAheadOfDynamic();
    for (const i of this.movers) this.moveMover(i);
    for (const i of this.loosened) {
      this.keepPrev(i);
      this.keepPreVel(i);
    }
    this.rapierWorld.step(this.events, this.hooks);
    this.dampRolls();
    this.events.drainCollisionEvents(this.loosenTouched);
    this.events.drainContactForceEvents(this.addPushBack);
    if (++this.stepCount % RESPAWN_CHECK_STEPS === 0) {
      this.freeRaisedCells();
      this.respawnFarAway();
    }
    // a slice of the joined props at a time, between the respawn checks, so no step pays for all of them
    const leaveEvery = RESPAWN_CHECK_STEPS / LEAVE_SLICES;
    if (this.stepCount % leaveEvery === Math.floor(leaveEvery / 2))
      this.leaveFar(Math.floor(this.stepCount / leaveEvery) % LEAVE_SLICES);
    this.endMoverSteps();
    for (const t of this.targets.values())
      if (t.moving) {
        t.moving = false;
        t.fromX = t.x;
        t.fromY = t.y;
        t.fromZ = t.z;
        t.fromAngle = t.angle;
      }
    this.lastStepMs = now() - t0;
  }

  /**
   * Builds the next of the raised ground's cells a knock has queued: once a frame, not a step, so a slow frame that runs
   * four steps doesn't build four cells and stall. Not in a frame whose steps built a knocked prop's own cell, unless
   * the frame before skipped too: knocks in new cells frame after frame would otherwise hold the queue back for good.
   */
  buildRaisedGround() {
    const skip = this.builtOwnCell && !this.skippedQueue;
    this.builtOwnCell = false;
    this.skippedQueue = skip;
    if (skip) return;
    for (let k = 0; k < RAISED_CELLS_PER_FRAME && this.raisedQueue.length; k++)
      this.buildRaisedCell(this.raisedQueue.shift()!);
  }

  /** How many props are awake: moving, or settling. */
  get awakeProps() {
    let n = 0;
    for (const i of this.loosened) if (this.isAwake(i)) n++;
    return n;
  }

  /** Whether prop i is one of the shooting range's targets, standing or moving. */
  isTarget(i: number) {
    return !!this.props[i]?.isTarget;
  }

  /**
   * How hard the props `car` pushed have pushed back against its move since this was last asked, and forgets it (N·s):
   * the impulse it handed them, along its way. Rapier moves the cars as the game says, so the game takes this off its speed.
   * Never below 0: a prop that hits the car from behind doesn't speed it up.
   */
  takePushBack(car: CarBody) {
    const body = this.carBodies.get(car),
      t = body && this.targets.get(body);
    if (!t) return 0;
    const ns = Math.max(0, t.pushBackNs);
    t.pushBackNs = 0;
    return ns;
  }

  /**
   * Where each prop that moves stands now, in the order they were added (the range's MOVING_TARGETS), and whether it is
   * knocked loose, written to `out`, one entry a mover: what a homing shot follows.
   */
  moversNow(out: StandingTarget[]) {
    this.standingNow(this.movers, out);
  }

  /**
   * Where each target that stands still stands, in the order they were added (the range's boards, as rangeTargets()
   * has them), and whether it is knocked loose, written to `out`, one entry a board: a homing shot skips one that is down.
   */
  boardsNow(out: StandingTarget[]) {
    this.standingNow(this.boards, out);
  }

  /** writes where each prop of `props` stands and whether it is loose into `out`, reusing its entries */
  private standingNow(props: readonly number[], out: StandingTarget[]) {
    for (let k = 0; k < props.length; k++) {
      const i = props[k];
      if (!out[k]) out[k] = { x: 0, z: 0, down: false };
      const m = out[k];
      m.x = this.stand[i * 4];
      m.z = this.stand[i * 4 + 2];
      m.down = this.looseByProp[i] === 1;
    }
    out.length = props.length;
  }

  /** Whether prop i has been knocked loose and isn't back on its stand. Until then it stands, anchored, where it is drawn. */
  isLoose(i: number) {
    return this.looseByProp[i] === 1;
  }

  /** Whether prop i is loose and awake: moving, or settling. A sleeping prop stays where it last came to rest. */
  isAwake(i: number) {
    const body = this.propBodies[i];
    return !!body && this.looseByProp[i] === 1 && !body.isSleeping(); // an anchored body never says it sleeps
  }

  /** Writes where prop i is into `out`: where Rapier has it, or where it stands if it hasn't joined. */
  propPose(i: number, out: PropPose) {
    const body = this.propBodies[i];
    if (!body) {
      const s = this.stand,
        k = i * 4,
        q = yaw(s[k + 3]);
      out.x = s[k];
      out.y = s[k + 1];
      out.z = s[k + 2];
      out.qx = q.x;
      out.qy = q.y;
      out.qz = q.z;
      out.qw = q.w;
      return out;
    }
    const t = body.translation(_at),
      q = body.rotation(_turn);
    out.x = t.x;
    out.y = t.y;
    out.z = t.z;
    out.qx = q.x;
    out.qy = q.y;
    out.qz = q.z;
    out.qw = q.w;
    return out;
  }

  /**
   * Where to draw prop i this frame: for a loose one, between its pose before the last step and its pose now, `alpha`
   * (0 to 1) of the way, as far as the frame is into the next step (FixedStep.alpha). Physics steps at 60 Hz; on a
   * 120 Hz screen a falling prop would otherwise move every other frame. It is drawn up to one step behind Rapier. A
   * mover that stands is drawn where Rapier has it, not blended, as a shot meets it there: on a 120 Hz screen it moves
   * every other frame.
   */
  drawnPose(i: number, alpha: number, out: PropPose) {
    this.propPose(i, out);
    if (!this.looseByProp[i] || !this.hasPrev[i]) return out;
    const a = alpha,
      b = 1 - a,
      p = this.prevPose,
      k = i * 7;
    out.x = p[k] * b + out.x * a;
    out.y = p[k + 1] * b + out.y * a;
    out.z = p[k + 2] * b + out.z * a;
    // the short way round: q and -q are the same turn
    const s = p[k + 3] * out.qx + p[k + 4] * out.qy + p[k + 5] * out.qz + p[k + 6] * out.qw < 0 ? -1 : 1;
    let qx = p[k + 3] * b + out.qx * a * s,
      qy = p[k + 4] * b + out.qy * a * s,
      qz = p[k + 5] * b + out.qz * a * s,
      qw = p[k + 6] * b + out.qw * a * s;
    const n = Math.hypot(qx, qy, qz, qw) || 1;
    qx /= n;
    qy /= n;
    qz /= n;
    qw /= n;
    out.qx = qx;
    out.qy = qy;
    out.qz = qz;
    out.qw = qw;
    return out;
  }

  /** The first thing along a line from (x, y, z) in direction (dx, dy, dz), up to `maxM`: how far along it is (m), or null. */
  castRay(x: number, y: number, z: number, dx: number, dy: number, dz: number, maxM: number) {
    const { ray } = this;
    ray.origin.x = x;
    ray.origin.y = y;
    ray.origin.z = z;
    ray.dir.x = dx;
    ray.dir.y = dy;
    ray.dir.z = dz;
    const hit = this.rapierWorld.castRay(ray, maxM, true, undefined, CAST_GROUPS);
    return hit ? hit.timeOfImpact : null;
  }

  /**
   * What the line from (x0, y0, z0) to (x1, y1, z1) meets first, written to `out`; false when it meets nothing. The
   * player is passed through, and so is `skip`, the car a shot is fired from, and any car or person `hittable` says
   * no to. Reads the world as the last step left it.
   */
  castSegment(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    skip: CarBody | null,
    out: SegmentHit,
    hittable?: (thing: CarBody | PersonBody) => boolean,
  ) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0,
      len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return false;
    const { ray } = this;
    ray.origin.x = x0;
    ray.origin.y = y0;
    ray.origin.z = z0;
    ray.dir.x = dx / len;
    ray.dir.y = dy / len;
    ray.dir.z = dz / len;
    this.skipCollider = (skip && this.carColliders.get(skip)) ?? -1;
    this.castHittable = hittable;
    // Through the broad phase, not World.castRayAndGetNormal: that one hands Rapier a new JavaScript closure on every
    // cast, filter or not, which it then calls for every collider it considers. Here Rapier's own exclusions leave out
    // the player and the car fired from, and the hit is written into the last one. Only when the first thing met is to
    // be looked past (someone down, or not in the caller's lists), which is rare, is the cast run again with the filter
    const { world } = this,
      player = this.playerBody.handle,
      skipped = this.skipCollider < 0 ? undefined : this.skipCollider;
    let hit = world.broadPhase.castRayAndGetNormal(
      world.narrowPhase,
      world.bodies,
      world.colliders,
      ray,
      len,
      true,
      undefined,
      CAST_GROUPS,
      skipped,
      player,
      undefined,
      this.castHit,
    );
    if (hit && !this.castable(hit.collider.handle))
      hit = world.broadPhase.castRayAndGetNormal(
        world.narrowPhase,
        world.bodies,
        world.colliders,
        ray,
        len,
        true,
        undefined,
        CAST_GROUPS,
        skipped,
        player,
        this.castable,
        this.castHit,
      );
    if (hit) this.castHit = hit;
    if (!hit) return false;
    const t = hit.timeOfImpact,
      h = hit.collider.handle;
    out.x = x0 + ray.dir.x * t;
    out.y = y0 + ray.dir.y * t;
    out.z = z0 + ray.dir.z * t;
    out.nx = hit.normal.x;
    out.ny = hit.normal.y;
    out.nz = hit.normal.z;
    out.car = this.carByCollider.get(h) ?? null;
    out.person = this.personByCollider.get(h) ?? null;
    out.prop = this.propByCollider.get(h) ?? -1;
    out.block = this.blockByCollider.get(h) ?? -1;
    out.kind = this.surfaceOfCollider(h);
    return true;
  }

  /**
   * Builds what only sight meets (every roof, a box per piece of hedge) now, if it isn't built: called in an idle moment
   * once the world has loaded, so the first look (a theft's witnesses, a chase) doesn't stop a step to build it.
   */
  prepareSight(): void {
    if (!this.sightWorld) this.sightWorld = this.buildSight();
  }

  /**
   * Whether the line from (x0, y0, z0) to (x1, y1, z1) meets what only sight meets (a roof, a hedge),
   * written to `out` as a wall; false when it meets none. With `castSegment`, which meets everything else, it is the
   * whole line of sight.
   */
  sightBlocked(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, out: SegmentHit) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0,
      len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return false;
    if (!this.sightWorld) this.sightWorld = this.buildSight();
    const { ray } = this,
      w = this.sightWorld;
    ray.origin.x = x0;
    ray.origin.y = y0;
    ray.origin.z = z0;
    ray.dir.x = dx / len;
    ray.dir.y = dy / len;
    ray.dir.z = dz / len;
    const hit = w.broadPhase.castRayAndGetNormal(
      w.narrowPhase,
      w.bodies,
      w.colliders,
      ray,
      len,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      this.sightHit,
    );
    if (!hit) return false;
    this.sightHit = hit;
    const t = hit.timeOfImpact;
    out.x = x0 + ray.dir.x * t;
    out.y = y0 + ray.dir.y * t;
    out.z = z0 + ray.dir.z * t;
    out.nx = hit.normal.x;
    out.ny = hit.normal.y;
    out.nz = hit.normal.z;
    out.car = null;
    out.person = null;
    out.prop = -1;
    out.kind = SurfaceKind.WALL;
    return true;
  }

  /** What the collider `h` is: a car, a person, a prop, the ground or, for anything else fixed, a wall. */
  surfaceOfCollider(h: number): SurfaceKind {
    return this.carByCollider.has(h)
      ? SurfaceKind.CAR
      : this.personByCollider.has(h)
        ? SurfaceKind.PERSON
        : this.propByCollider.has(h)
          ? SurfaceKind.PROP
          : this.groundColliders.has(h)
            ? SurfaceKind.GROUND
            : SurfaceKind.WALL;
  }

  /** Knocks prop i loose, if it isn't, and gives it the impulse (ix, iy, iz) at (x, y, z): a shot's hit (N·s). */
  knockProp(i: number, x: number, y: number, z: number, ix: number, iy: number, iz: number) {
    const body = this.propBodies[i];
    if (!body) return;
    // the player's shot: it stays down, and one traffic knocked over becomes yours, as once you drive into it
    if (this.looseByProp[i]) this.keep(i);
    else this.setLoose(i, true);
    body.applyImpulseAtPoint({ x: ix, y: iy, z: iz }, { x, y, z }, true);
  }

  dispose() {
    this.events.free(); // the queue is Rapier's memory too, and the world doesn't own it
    this.rapierWorld.free();
    this.sightWorld?.free();
  }

  /**
   * Where `body` is to be at the end of the next step; `angle` about the vertical, NaN to leave it unturned. One that
   * hasn't moved stays still, and one moved further than TELEPORT_M jumps there at once: swept over the step, a respawn
   * would cross the village at thousands of m/s and launch whatever it touched. One told of for the first time
   * is put there for the same reason: the player's body waits far below the ground until then.
   */
  private aim(body: Body, x: number, y: number, z: number, angle: number, person = false) {
    let t = this.targets.get(body);
    if (!t) {
      t = {
        x,
        y,
        z,
        angle,
        fromX: x,
        fromY: y,
        fromZ: z,
        fromAngle: angle,
        moving: false,
        radius: 0,
        spine: 0,
        ahead: 0,
        isDriven: false,
        body,
        dirX: 0,
        dirZ: 0,
        pushBackNs: 0,
        person,
      };
      this.targets.set(body, t);
      _v.x = x;
      _v.y = y;
      _v.z = z;
      body.setTranslation(_v, true);
      // turned as it starts: it only turns as it moves after this, so a parked car would keep a capsule along z
      if (!Number.isNaN(angle)) body.setRotation(yaw(angle), true);
      return t;
    }
    if (Math.hypot(x - t.fromX, y - t.fromY, z - t.fromZ) > TELEPORT_M) {
      _v.x = x;
      _v.y = y;
      _v.z = z;
      body.setTranslation(_v, true);
      if (!Number.isNaN(angle)) body.setRotation(yaw(angle), true);
      t.fromX = t.x = x;
      t.fromY = t.y = y;
      t.fromZ = t.z = z;
      t.fromAngle = t.angle = angle;
      t.moving = false;
      return t;
    }
    t.moving = x !== t.fromX || y !== t.fromY || z !== t.fromZ || (!Number.isNaN(angle) && angle !== t.fromAngle);
    t.x = x;
    t.y = y;
    t.z = z;
    t.angle = angle;
    return t;
  }

  /**
   * Brings every prop within `join` of (x, z) into the world. Given `atOnce`, a car's: past JOINS_PER_STEP in this step,
   * only the props within `atOnce`, and the others at the car's next steps.
   */
  private joinNear(x: number, z: number, join: number, atOnce = Number.POSITIVE_INFINITY) {
    const c0 = Math.floor((x - join) / PROP_CELL_M),
      c1 = Math.floor((x + join) / PROP_CELL_M),
      r0 = Math.floor((z - join) / PROP_CELL_M),
      r1 = Math.floor((z + join) / PROP_CELL_M);
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++) {
        const cell = this.propCells.get(cellKey(c, r));
        if (!cell) continue;
        for (const i of cell) {
          const p = this.props[i];
          if (this.propBodies[i]) continue;
          const d = Math.hypot(p.x - x, p.z - z);
          if (d >= join || (d >= atOnce && this.joinsThisStep >= JOINS_PER_STEP)) continue;
          this.join(i);
          this.joinsThisStep++;
        }
      }
  }

  /** The externally driven car's body, while it moves, brings the props near it into the world, as `follow` does a car's. */
  private joinNearDynamic(car: CarBody) {
    const body = this.dynamicBody;
    if (!body) return;
    const v = body.linvel(_vel);
    if (Math.hypot(v.x, v.z) < DYNAMIC_MOVING_MS) return;
    const at = body.translation(_at),
      reach = bodyReach(car);
    this.joinNear(at.x, at.z, PHYSICS.PROP_JOIN_M + reach, reach + JOIN_AT_ONCE_M);
  }

  /**
   * Knocks loose the anchored props the externally driven car's body is about to hit in this step, as `loosenAhead` does
   * for a kinematic car: otherwise its chassis meets them as fixed walls and bounces off. Its move is its speed over a step.
   */
  private loosenAheadOfDynamic() {
    const body = this.dynamicBody;
    if (!body) return;
    const v = body.linvel(_vel),
      speed = Math.hypot(v.x, v.z);
    if (speed < DYNAMIC_MOVING_MS) return;
    const at = body.translation(_at),
      q = body.rotation(_turn),
      shape = this.dynamicShape;
    // the body's own +z, its forward, as loosenAhead's turn about the vertical: z turned by angle is (sin angle, cos angle)
    const angle = bodyYaw(q);
    shape.isDriven = this.dynamicDriven !== null && this.dynamicDriven === this.yours;
    this.loosenAhead(at.x, at.z, angle, shape, speed * STEP_S);
  }

  /**
   * Knocks loose every anchored prop the car's capsule, at (x, z) turned `angle`, comes within `margin` of: the car's
   * move in one step, so the prop is loose the step before the car reaches it.
   */
  private loosenAhead(x: number, z: number, angle: number, car: CarShape, margin: number) {
    // the capsule's z axis, turned by `angle` about the vertical, is (sin angle, cos angle); its middle is `ahead` along it
    const ux = Math.sin(angle),
      uz = Math.cos(angle),
      reach = car.spine + car.radius + margin;
    x += ux * car.ahead;
    z += uz * car.ahead;
    const c0 = Math.floor((x - reach - 2) / PROP_CELL_M),
      c1 = Math.floor((x + reach + 2) / PROP_CELL_M),
      r0 = Math.floor((z - reach - 2) / PROP_CELL_M),
      r1 = Math.floor((z + reach + 2) / PROP_CELL_M);
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++) {
        const cell = this.propCells.get(cellKey(c, r));
        if (!cell) continue;
        for (const i of cell) this.loosenIfNear(i, x, z, ux, uz, car, margin);
      }
    for (const i of this.movers) this.loosenIfNear(i, x, z, ux, uz, car, margin);
  }

  /** Knocks prop i loose if it's anchored and within `margin` of the car's capsule at (x, z), along (ux, uz). */
  private loosenIfNear(i: number, x: number, z: number, ux: number, uz: number, car: CarShape, margin: number) {
    if (!this.propBodies[i] || this.looseByProp[i]) return;
    if (this.gapToCar(i, x, z, ux, uz, car) < margin) this.setLoose(i, car.isDriven);
  }

  /** Takes standing mover i to its stand now, over the next step. */
  private moveMover(i: number) {
    const body = this.propBodies[i];
    if (!body || this.looseByProp[i]) return;
    const s = this.stand,
      k = i * 4;
    _v.x = s[k];
    _v.y = s[k + 1];
    _v.z = s[k + 2];
    body.setNextKinematicTranslation(_v);
    body.setNextKinematicRotation(yaw(s[k + 3]));
  }

  /**
   * Knocks loose each standing mover whose outline, where this step takes it, meets a car, the player or a person
   * where this step takes them, moving or still. Kinematic bodies don't touch each other, and `loosenAhead` only runs
   * for what moves: without this, a moose would slide through a parked car. Its outline is a line along its own x, as
   * long as its boxes reach, looked at every MOVER_SAMPLE_M.
   */
  private loosenMoversMeeting() {
    const s = this.stand;
    for (const i of this.movers) {
      if (!this.propBodies[i] || this.looseByProp[i]) continue;
      const k = i * 4,
        ax = Math.cos(s[k + 3]), // the mover's own x, turned about the vertical
        az = -Math.sin(s[k + 3]),
        back = this.moverSpan[i * 2],
        ahead = this.moverSpan[i * 2 + 1],
        samples = Math.ceil((back + ahead) / MOVER_SAMPLE_M);
      meeting: for (const t of this.targets.values()) {
        if (this.isParked(t.body)) continue;
        const person = Number.isNaN(t.angle), // the player or a person: a capsule standing up
          radius = person ? PERSON_RADIUS_M : t.radius,
          spine = person ? 0 : t.spine,
          ux = person ? 0 : Math.sin(t.angle),
          uz = person ? 0 : Math.cos(t.angle),
          // the middle of a car's capsule, which lies `ahead` along its length from its origin (0 for a person)
          tx = t.x + ux * t.ahead,
          tz = t.z + uz * t.ahead;
        for (let n = 0; n <= samples; n++) {
          const along = -back + ((back + ahead) * n) / samples,
            px = s[k] + ax * along,
            pz = s[k + 2] + az * along,
            on = Math.max(-spine, Math.min(spine, (px - tx) * ux + (pz - tz) * uz));
          if (Math.hypot(px - (tx + ux * on), pz - (tz + uz * on)) - radius < MOVER_TOUCH_M) {
            // the player's only while their car moves: a moose that walks into it parked isn't their doing
            this.setLoose(i, t.isDriven && t.moving);
            break meeting;
          }
        }
      }
    }
  }

  /** After a step: each mover's velocity over it, and where the next step's move starts from. */
  private endMoverSteps() {
    const s = this.stand,
      from = this.standFrom,
      v = this.standVelocity,
      dt = STEP_S;
    for (const i of this.movers) {
      const k = i * 4,
        j = i * 3;
      for (let a = 0; a < 3; a++) v[j + a] = this.looseByProp[i] ? 0 : (s[k + a] - from[k + a]) / dt;
      for (let a = 0; a < 4; a++) from[k + a] = s[k + a];
    }
  }

  /**
   * How far prop i's stand is from a car's capsule across the ground (m), below zero when they overlap: the capsule's
   * middle at (x, z), its length along (ux, uz).
   */
  private gapToCar(i: number, x: number, z: number, ux: number, uz: number, car: Pick<CarShape, 'radius' | 'spine'>) {
    if (this.props[i].hollow) return this.gapToFrame(i, x, z, ux, uz, car);
    const px = this.stand[i * 4],
      pz = this.stand[i * 4 + 2],
      along = Math.max(-car.spine, Math.min(car.spine, (px - x) * ux + (pz - z) * uz));
    return Math.hypot(px - (x + ux * along), pz - (z + uz * along)) - car.radius - this.reachByProp[i];
  }

  /** gapToCar for a `hollow` prop: to the nearest of its boxes that a car can reach, not one it drives under. */
  private gapToFrame(i: number, x: number, z: number, ux: number, uz: number, car: Pick<CarShape, 'radius' | 'spine'>) {
    const k = i * 4,
      c = Math.cos(this.stand[k + 3]),
      s = Math.sin(this.stand[k + 3]),
      { heightM, parts = [] } = this.props[i];
    let gap = Number.POSITIVE_INFINITY;
    for (let n = 0; n <= FRAME_SAMPLES; n++) {
      const along = car.spine * ((2 * n) / FRAME_SAMPLES - 1),
        dx = x + ux * along - this.stand[k],
        dz = z + uz * along - this.stand[k + 2],
        // the point of the car's middle line in the prop's own frame
        px = dx * c - dz * s,
        pz = dx * s + dz * c;
      for (const p of parts) {
        if (heightM / 2 + p.y - p.hy > FRAME_OVER_CAR_M) continue;
        const outX = Math.max(0, Math.abs(px - p.x) - p.hx),
          outZ = Math.max(0, Math.abs(pz - p.z) - p.hz);
        gap = Math.min(gap, Math.hypot(outX, outZ) - car.radius);
      }
    }
    return gap;
  }

  /**
   * Whether no car's body is within STAND_CLEAR_M of where prop i will stand: anchored inside a car's capsule it would be
   * thrown out when the car next moves.
   */
  private standIsClearOfCars(i: number) {
    for (const t of this.targets.values()) {
      // the player, whose distance respawnFarAway has checked, and the people, who a prop anchored among them doesn't push
      if (Number.isNaN(t.angle)) continue;
      // where the car is to be at the end of this step, as loosenAhead reads its capsule
      const ux = Math.sin(t.angle),
        uz = Math.cos(t.angle);
      if (this.gapToCar(i, t.x + ux * t.ahead, t.z + uz * t.ahead, ux, uz, t) < STAND_CLEAR_M) return false;
    }
    // the externally driven car's own body, which isn't a target: a prop put back inside a parked one comes loose again
    const body = this.dynamicBody;
    if (body) {
      const at = body.translation(_at),
        angle = bodyYaw(body.rotation(_turn)),
        ux = Math.sin(angle),
        uz = Math.cos(angle),
        shape = this.dynamicShape;
      if (this.gapToCar(i, at.x + ux * shape.ahead, at.z + uz * shape.ahead, ux, uz, shape) < STAND_CLEAR_M)
        return false;
    }
    return true;
  }

  /**
   * Whether no loose prop that stays down lies within STAND_CLEAR_M of where prop i will stand: touching one, it would be
   * knocked loose again at once. One that goes back in the same check (`goesBackByProp`) is out of the way by then.
   */
  private standIsClearOfProps(i: number) {
    const x = this.stand[i * 4],
      top = this.stand[i * 4 + 1] + this.props[i].heightM / 2,
      z = this.stand[i * 4 + 2];
    for (const j of this.loosened) {
      const other = j === i || this.goesBackByProp[j] ? null : this.propBodies[j];
      if (!other) continue;
      const at = other.translation(_at);
      // across the ground and up: one lying on a roof over the stand isn't in its way. The loose one by all its body may
      // reach from its middle, as it lies any way round: a fallen lamp's pole can lie across a stand 3 m from its middle.
      // That takes in stands beside it that it doesn't touch, which then wait for it for nothing
      if (
        Math.hypot(at.x - x, at.z - z) < this.reachByProp[i] + this.bodyReachByProp[j] + STAND_CLEAR_M &&
        at.y - this.bodyReachByProp[j] < top + STAND_CLEAR_M
      )
        return false;
    }
    return true;
  }

  /**
   * Puts prop i in the world, anchored exactly where it is drawn, as a mailbox on its post: fixed, so it neither settles
   * nor tips on a slope, until a car reaches it (`loosenAhead`) or a loose prop touches it (`loosenTouched`). One that
   * `moves` is anchored to a kinematic body instead, which the world takes along its path (`moveMover`).
   */
  private join(i: number) {
    const { R } = this,
      p = this.props[i];
    const s = this.stand,
      k = i * 4;
    const body = this.rapierWorld.createRigidBody(
      (p.moves ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed())
        .setTranslation(s[k], s[k + 1], s[k + 2])
        .setRotation(yaw(s[k + 3])),
    );
    if (!p.hollow) {
      const collider = this.rapierWorld.createCollider(
        (p.round
          ? R.ColliderDesc.cylinder(p.widthM / 2, p.heightM / 2).setRotation(Z_TO_X) // Rapier's cylinder stands along y
          : R.ColliderDesc.cuboid(p.widthM / 2, p.heightM / 2, p.depthM / 2)
        )
          .setMass(p.massKg)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setCollisionGroups(PROP_GROUPS),
        body,
      );
      this.propByCollider.set(collider.handle, i);
    }
    for (const part of p.parts ?? []) {
      const extra = this.rapierWorld.createCollider(
        R.ColliderDesc.cuboid(part.hx, part.hy, part.hz)
          .setTranslation(part.x, part.y, part.z)
          .setMass(part.massKg)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setCollisionGroups(PROP_GROUPS),
        body,
      );
      this.propByCollider.set(extra.handle, i);
    }
    this.propBodies[i] = body;
    this.joined.push(i);
  }

  /** A touch began between two colliders: an anchored prop among them that a loose prop knocked comes loose too. */
  private readonly loosenTouched = (a: number, b: number, started: boolean) => {
    if (!started) return;
    const i = this.propByCollider.get(a),
      j = this.propByCollider.get(b);
    if (i !== undefined && j !== undefined) {
      // one the player set going passes that on: a lamp they knocked into a mailbox lays it down for good too
      if (this.looseByProp[i]) this.setLoose(j, this.keptByProp[i] === 1);
      else if (this.looseByProp[j]) this.setLoose(i, this.keptByProp[j] === 1);
      return;
    }
    if (i !== undefined) this.carTouched(i, b);
    else if (j !== undefined) this.carTouched(j, a);
  };

  /**
   * Prop i began to touch `collider`. The externally driven car's body knocks an anchored prop loose, as a kinematic car
   * does ahead of it (`loosenAhead`), and the player's keeps it while moving; any other car is `keepIfDrivenCarMoving`'s.
   */
  private carTouched(i: number, collider: number) {
    if (collider !== this.dynamicCollider || !this.dynamicBody) {
      this.keepIfDrivenCarMoving(i, collider);
      return;
    }
    const v = this.dynamicBody.linvel(_vel),
      byPlayer =
        this.dynamicDriven !== null && this.dynamicDriven === this.yours && Math.hypot(v.x, v.z) >= DYNAMIC_MOVING_MS;
    if (!this.looseByProp[i]) this.setLoose(i, byPlayer);
    else if (byPlayer) this.keep(i);
  }

  /**
   * A car and a prop pushed on each other this step: what the prop pushed back on the car, against the car's move, is
   * held for the car. Rapier lists the force as acting on the second collider, so which of the two is the car gives its
   * sign. Each contact counts only when it opposes the move: one that would speed the car up counts for nothing.
   *
   * It counts no more than the momentum the prop took along the car's way in this step: its speed now against its speed
   * just before the step (`preVelByProp`), whether or not a contact was reported then. A prop pinned against the ground or a wall, or one already
   * pushed along at the car's speed, takes next to none, and the solver's push to part them, which grows for as long as
   * the car drives into it, isn't the car's loss: otherwise a car pushing a fallen lamp post stops dead with its foot
   * down. And as the car is kinematic, Rapier hands the prop the impulse of a car that weighs without end: shared as
   * momentum is, the car keeps M / (M + m) of it.
   */
  private readonly addPushBack = (e: InstanceType<Rapier['TempContactForceEvent']>) => {
    const a = e.collider1(),
      b = e.collider2(),
      car = this.carByCollider.get(a) ?? this.carByCollider.get(b),
      i = this.propByCollider.get(a) ?? this.propByCollider.get(b),
      body = car && this.carBodies.get(car),
      t = body && this.targets.get(body),
      prop = i === undefined ? null : this.propBodies[i];
    if (!t || !prop || i === undefined || (t.dirX === 0 && t.dirZ === 0)) return;
    const f = e.totalForce(_f),
      onCar = this.carByCollider.has(b) ? 1 : -1,
      against = -onCar * (f.x * t.dirX + f.z * t.dirZ) * STEP_S;
    if (against <= 0) return;
    const m = prop.mass();
    if (this.pushedAtStepByProp[i] !== this.stepCount) {
      // the prop's first contact this step: what it took since the step before, which its contacts share
      const vel = prop.linvel(_vel),
        speed = vel.x * t.dirX + vel.z * t.dirZ,
        had = this.preVelAtStepByProp[i] === this.stepCount,
        before = had ? this.preVelByProp[i * 2]! * t.dirX + this.preVelByProp[i * 2 + 1]! * t.dirZ : 0;
      this.pushedAtStepByProp[i] = this.stepCount;
      this.pushLeftByProp[i] = m * Math.max(0, speed - before);
    }
    const counted = Math.min(against, this.pushLeftByProp[i]!),
      carKg = PHYSICS.CAR_MASS_KG;
    this.pushLeftByProp[i]! -= counted;
    t.pushBackNs += (counted * carKg) / (carKg + m);
  };

  /**
   * A loose prop the player's car runs into is theirs from then on: one traffic knocked over that they throw on, and
   * what it lays down after. Not while the car stands: a prop thrown against it parked isn't the player's doing.
   */
  private keepIfDrivenCarMoving(prop: number, carCollider: number) {
    if (!this.yours || this.carByCollider.get(carCollider) !== this.yours) return;
    const body = this.carBodies.get(this.yours);
    if (body && this.targets.get(body)?.moving) this.keep(prop);
  }

  /**
   * Puts back on its stand, anchored, every prop knocked PHYSICS.PROP_RESPAWN_S ago that the player didn't knock over
   * (`keptByProp`), that the player is far from and whose stand is free of cars and of the loose props that stay down,
   * and every target knocked PHYSICS.TARGET_RESET_S ago with nothing near its stand (`standClear`); one that isn't put
   * back is tried again at the next check. Props that lie on each other's stands go back together: waiting for each
   * other, they never would. A bale on a pyramid waits for the ones under it (`restsOn`), or it would be
   * anchored in the air above where they lie.
   */
  private respawnFarAway() {
    const { R, loosened, goesBackByProp } = this,
      due = this.stepCount - PHYSICS.PROP_RESPAWN_S / STEP_S,
      targetDue = this.stepCount - PHYSICS.TARGET_RESET_S / STEP_S,
      far = PHYSICS.PROP_RESPAWN_M;
    this.keepNewestKept();
    // first the ones that may go back, whatever lies on their stands
    let goingBack = 0;
    for (const i of loosened) {
      const body = this.propBodies[i],
        p = this.props[i];
      if (!body || this.looseAtStepByProp[i] > (p.isTarget ? targetDue : due)) continue;
      if (p.isTarget) {
        if (!this.standClear(i)) continue; // tried again a second later
      } else {
        if (this.keptByProp[i]) continue; // the player knocked it over: it stays down
        const t = body.translation(_at);
        if (Math.hypot(t.x - this.viewerX, t.z - this.viewerZ) < far) continue;
        if (Math.hypot(p.x - this.viewerX, p.z - this.viewerZ) < far) continue; // nor where it reappears
        if (!this.standIsClearOfCars(i)) continue; // nor inside a car that is on its stand
      }
      goesBackByProp[i] = 1;
      goingBack++;
    }
    // then not the ones with a prop that stays down on their stand, or under them; each one that stays may hold back
    // another. Not the targets: `standClear` has found no loose prop near theirs, going back or not
    for (let held = true; held && goingBack > 0; ) {
      held = false;
      for (const i of loosened)
        if (
          goesBackByProp[i] &&
          !this.props[i].isTarget &&
          (!this.standIsClearOfProps(i) || this.restsOnOneStayingDown(i))
        ) {
          goesBackByProp[i] = 0;
          goingBack--;
          held = true;
        }
    }
    if (!goingBack) return;
    for (let k = loosened.length - 1; k >= 0; k--) {
      const i = loosened[k],
        body = this.propBodies[i],
        p = this.props[i];
      if (!body || !goesBackByProp[i]) continue;
      goesBackByProp[i] = 0;
      // back on its stand: one that moves, where its path has got to, and on along it from the next step
      body.setBodyType(p.moves ? R.RigidBodyType.KinematicPositionBased : R.RigidBodyType.Fixed, false);
      const s = this.stand,
        sk = i * 4;
      _v.x = s[sk];
      _v.y = s[sk + 1];
      _v.z = s[sk + 2];
      body.setTranslation(_v, false);
      body.setRotation(yaw(s[sk + 3]), false);
      this.looseByProp[i] = 0;
      this.keptByProp[i] = 0;
      this.hasPrev[i] = 0;
      loosened.splice(k, 1);
    }
  }

  /**
   * Hands the oldest props the player knocked over back to the rule traffic's follow, once more than
   * PHYSICS.PROPS_KEPT_MAX lie down: each is a draw call or two of its own, so what stays down has a limit. Those then
   * go back as traffic's do, out of the player's sight.
   */
  private keepNewestKept() {
    const { keptByProp, looseAtStepByProp } = this;
    let count = 0;
    for (const i of this.loosened) count += keptByProp[i];
    if (count <= PHYSICS.PROPS_KEPT_MAX) return;
    // once a second, and only past the limit: sorted once, so a limit lowered in the console by hundreds costs no more
    const kept = this.loosened.filter(i => keptByProp[i]).sort((x, y) => looseAtStepByProp[x] - looseAtStepByProp[y]);
    for (let k = 0; k < kept.length - PHYSICS.PROPS_KEPT_MAX; k++) keptByProp[kept[k]] = 0;
  }

  /** Whether a prop that prop i lies on is knocked and stays down in this check: anchored or going back, it holds i up. */
  private restsOnOneStayingDown(i: number) {
    for (const j of this.props[i].restsOn ?? []) if (this.looseByProp[j] && !this.goesBackByProp[j]) return true;
    return false;
  }

  /** Whether prop i's stand is free of the cars, the player, the people and the other loose props. */
  private standClear(i: number) {
    const x = this.stand[i * 4],
      z = this.stand[i * 4 + 2],
      // a mover's body reaches past its post along its rail, the moose's 1.5 m, and turns: by its longer side, all round
      clearPropM =
        TARGET_CLEAR_PROP_M + (this.props[i].moves ? Math.max(this.moverSpan[i * 2], this.moverSpan[i * 2 + 1]) : 0);
    for (const t of this.targets.values()) {
      if (this.isParked(t.body)) continue;
      if (Math.hypot(t.x - x, t.z - z) < TARGET_CLEAR_M) return false;
    }
    for (const j of this.loosened) {
      const body = this.propBodies[j];
      if (j === i || !body) continue;
      const at = body.translation(_at);
      if (Math.hypot(at.x - x, at.z - z) < clearPropM) return false;
    }
    return true;
  }

  /** Keeps prop i's velocity before the step about to run, for addPushBack. */
  private keepPreVel(i: number) {
    const body = this.propBodies[i];
    if (!body) return;
    const v = body.linvel(_vel);
    this.preVelByProp[i * 2] = v.x;
    this.preVelByProp[i * 2 + 1] = v.z;
    this.preVelAtStepByProp[i] = this.stepCount;
  }

  /** Keeps prop i's pose before the step about to run, for drawnPose. */
  private keepPrev(i: number) {
    const body = this.propBodies[i];
    if (!body) return;
    if (body.isSleeping()) {
      this.hasPrev[i] = 0; // at rest: drawn where it lies, and nothing read from Rapier for it
      return;
    }
    const t = body.translation(_at),
      q = body.rotation(_turn),
      k = i * 7,
      p = this.prevPose;
    p[k] = t.x;
    p[k + 1] = t.y;
    p[k + 2] = t.z;
    p[k + 3] = q.x;
    p[k + 4] = q.y;
    p[k + 5] = q.z;
    p[k + 6] = q.w;
    this.hasPrev[i] = 1;
  }

  /**
   * Takes out of the world every anchored prop that nothing is near any more: back to data, standing where it is drawn,
   * until a car comes near again. Knocked ones stay until they're back on their stand, and the targets always. Only the
   * props in `slice`: those whose index is that, counted round LEAVE_SLICES.
   */
  private leaveFar(slice: number) {
    const { joined, props } = this,
      keepM = PHYSICS.PROP_JOIN_M + PROP_LEAVE_MARGIN_M,
      shotKeepM = PROP_SHOT_JOIN_M + PROP_LEAVE_MARGIN_M,
      forShots = !Number.isNaN(this.joinedAtX); // the weapons keep the props near the player in the world
    this.readLooseAt();
    for (let k = joined.length - 1; k >= 0; k--) {
      const i = joined[k],
        p = props[i],
        body = this.propBodies[i];
      if (i % LEAVE_SLICES !== slice || !body || p.isTarget || p.moves || this.looseByProp[i]) continue;
      if (this.looseNear(p.x, p.z)) continue; // a knocked prop beside it would slide through where it stood
      if (forShots && Math.hypot(p.x - this.viewerX, p.z - this.viewerZ) < shotKeepM) continue;
      let near = false;
      for (const t of this.targets.values())
        if (!t.person && !this.isParked(t.body) && Math.hypot(t.x - p.x, t.z - p.z) < keepM) {
          near = true;
          break;
        }
      if (near) continue;
      for (let c = 0; c < body.numColliders(); c++) this.propByCollider.delete(body.collider(c).handle);
      this.rapierWorld.removeRigidBody(body);
      this.propBodies[i] = null;
      this.hasPrev[i] = 0;
      joined[k] = joined[joined.length - 1];
      joined.pop();
    }
  }

  /** Reads where each knocked prop is into looseAt, x then z, once for a whole leaveFar: not once per joined prop. */
  private readLooseAt() {
    let n = 0;
    if (this.looseAt.length < this.loosened.length * 2) this.looseAt = new Float64Array(this.loosened.length * 4);
    for (const j of this.loosened) {
      const body = this.propBodies[j];
      if (!body) continue;
      const at = body.translation(_at);
      this.looseAt[n++] = at.x;
      this.looseAt[n++] = at.z;
    }
    this.looseAtCount = n / 2;
  }

  /** Whether a knocked prop lies within PHYSICS.PROP_JOIN_M of (x, z), as readLooseAt last found them. */
  private looseNear(x: number, z: number) {
    const at = this.looseAt;
    for (let k = 0; k < this.looseAtCount; k++)
      if (Math.hypot(at[k * 2] - x, at[k * 2 + 1] - z) < PHYSICS.PROP_JOIN_M) return true;
    return false;
  }

  /** Makes loose prop i one the player knocked over, so it stays down, counted from now as their newest. */
  private keep(i: number) {
    if (!this.looseByProp[i] || this.keptByProp[i] || this.props[i].isTarget) return;
    this.keptByProp[i] = 1;
    this.looseAtStepByProp[i] = this.stepCount;
  }

  /**
   * Slows each rolling bale's speed across the ground by PHYSICS.ROLL_DAMPING_PER_S, not its fall: Rapier's linear damping
   * would slow that too, so a pyramid's upper bales would float down. Rapier has no rolling resistance, and spin damping
   * alone lets a bale slide on for 60 m. A bale back on its stand drops out. A change to the damping (`tune set`) reaches
   * the spin of those rolling already, as their speed.
   */
  private dampRolls() {
    const damping = PHYSICS.ROLL_DAMPING_PER_S,
      k = Math.exp(-damping * STEP_S),
      retuned = damping !== this.rollDampingSet;
    this.rollDampingSet = damping;
    for (let n = this.rolling.length - 1; n >= 0; n--) {
      const i = this.rolling[n]!,
        body = this.propBodies[i];
      if (!body || !this.looseByProp[i]) {
        this.rolling[n] = this.rolling[this.rolling.length - 1]!;
        this.rolling.pop();
        continue;
      }
      if (retuned) body.setAngularDamping(damping);
      if (body.isSleeping()) continue;
      const v = body.linvel(_vel);
      v.x *= k;
      v.z *= k;
      body.setLinvel(v, false);
    }
  }

  /**
   * Builds the raised ground of the cell under (x, z) now, before the prop there falls through it, and queues the cells
   * within RAISED_REACH_M, nearest first.
   */
  private raiseGroundAround(x: number, z: number) {
    if (this.flatGround || Math.hypot(x - this.viewerX, z - this.viewerZ) > RAISED_VIEWER_M) return;
    const c0 = Math.floor(x / PROP_CELL_M),
      r0 = Math.floor(z / PROP_CELL_M),
      own = cellKey(c0, r0);
    // built now even when an earlier knock nearby queued it: the queue builds one cell a frame, and the prop falls first
    this.raisedCells.add(own);
    const built = this.raisedBuilt.size;
    this.buildRaisedCell(own);
    if (this.raisedBuilt.size > built) this.builtOwnCell = true;
    const near: { key: number; d: number }[] = [];
    for (
      let c = Math.floor((x - RAISED_REACH_M) / PROP_CELL_M);
      c <= Math.floor((x + RAISED_REACH_M) / PROP_CELL_M);
      c++
    )
      for (
        let r = Math.floor((z - RAISED_REACH_M) / PROP_CELL_M);
        r <= Math.floor((z + RAISED_REACH_M) / PROP_CELL_M);
        r++
      ) {
        const key = cellKey(c, r);
        if (this.raisedCells.has(key)) continue;
        this.raisedCells.add(key);
        near.push({ key, d: Math.hypot(c - c0, r - r0) });
      }
    near.sort((a, b) => a.d - b.d);
    for (const n of near) this.raisedQueue.push(n.key);
  }

  /** Puts the ground as drawn in one cell into the world, where it stands above the terrain. */
  private buildRaisedCell(key: number) {
    if (!this.raisedCells.has(key) || this.raisedBuilt.has(key)) return; // freed while it waited, or built already
    const c = Math.floor(key / CELL_STRIDE) - CELL_OFFSET,
      r = (key % CELL_STRIDE) - CELL_OFFSET,
      tri = raisedTriangles(c * PROP_CELL_M, r * PROP_CELL_M, this.standAt, this.terrainAt);
    if (!tri) return;
    const body = this.rapierWorld.createRigidBody(this.R.RigidBodyDesc.fixed()),
      collider = this.rapierWorld.createCollider(
        this.R.ColliderDesc.trimesh(tri.vertices, tri.indices).setCollisionGroups(TERRAIN_GROUPS),
        body,
      ).handle;
    this.groundColliders.add(collider);
    this.raisedBuilt.set(key, { body, collider });
  }

  /**
   * Takes out the raised ground of the cells no loose prop lies within RAISED_REACH_M of, so it doesn't pile up over a
   * session: once a knocked prop is back on its stand, nothing needs its cell. Built again on the next knock there.
   */
  private freeRaisedCells() {
    if (!this.raisedCells.size) return;
    const needed = new Set<number>();
    for (const i of this.loosened) {
      const body = this.propBodies[i];
      if (!body) continue;
      const { x, z } = body.translation(_at);
      for (
        let c = Math.floor((x - RAISED_REACH_M) / PROP_CELL_M);
        c <= Math.floor((x + RAISED_REACH_M) / PROP_CELL_M);
        c++
      )
        for (
          let r = Math.floor((z - RAISED_REACH_M) / PROP_CELL_M);
          r <= Math.floor((z + RAISED_REACH_M) / PROP_CELL_M);
          r++
        )
          needed.add(cellKey(c, r));
    }
    for (const key of this.raisedCells) {
      if (needed.has(key)) continue;
      this.raisedCells.delete(key);
      const built = this.raisedBuilt.get(key);
      if (!built) continue; // still queued: built, then freed at the next check
      this.groundColliders.delete(built.collider);
      this.rapierWorld.removeRigidBody(built.body); // and its collider with it
      this.raisedBuilt.delete(key);
    }
  }

  /** Knocks prop i loose; `byPlayer` when the player did it, so it stays down (`keptByProp`). */
  private setLoose(i: number, byPlayer = false) {
    if (this.looseByProp[i]) return;
    this.looseByProp[i] = 1;
    this.keptByProp[i] = byPlayer && !this.props[i].isTarget ? 1 : 0; // a target stands up by its own rule
    this.hasPrev[i] = 0; // its first step starts from where it stood
    this.looseAtStepByProp[i] = this.stepCount;
    this.loosened.push(i);
    const body = this.propBodies[i];
    if (!body) return;
    const at = body.translation(_at); // where it is: a moving target is somewhere along its rail
    this.raiseGroundAround(at.x, at.z);
    body.setBodyType(this.R.RigidBodyType.Dynamic, true);
    if (this.props[i].round) {
      // a car moved by the game can't be pushed back, so it hands a bale its own speed; this lets it roll a few metres, slowly
      body.setAngularDamping(PHYSICS.ROLL_DAMPING_PER_S);
      if (!this.rolling.includes(i)) this.rolling.push(i);
    }
    if (this.props[i].moves) {
      // it goes on as it was moving: a running moose falls forward
      const v = this.standVelocity,
        j = i * 3;
      _v.x = v[j];
      _v.y = v[j + 1];
      _v.z = v[j + 2];
      body.setLinvel(_v, true);
      // but not its turn: knocked at the end of its run as it turns about, it would fall spinning
      _v.x = _v.y = _v.z = 0;
      body.setAngvel(_v, true);
    }
    body.enableCcd(true); // thrown at 20 to 40 m/s, it would pass through a wall, which is one triangle thick
  }
}

const cellKey = (c: number, r: number) => (c + CELL_OFFSET) * CELL_STRIDE + r + CELL_OFFSET;

/** A turn of `angle` about the vertical, as a quaternion: the one scratch quaternion, used up by the next call. */
function yaw(angle: number) {
  _q.y = Math.sin(angle / 2);
  _q.w = Math.cos(angle / 2);
  return _q;
}

/**
 * The terrain as one triangle mesh, from the elevation grid, split along the same diagonal as its drawn mesh
 * (src/world/mesh/terrain.ts): about 15,000 triangles. The drawn mesh also refines the cells by the water, which would
 * take it to 230,000 triangles and Rapier's memory from 10 MB to 48 MB, so by the water Rapier's ground is the coarser one.
 * In the cells that touch a `fineBoxes` box and were refined, it is the refined cell's samples, as the drawn mesh has
 * them: a hill there stands as it is drawn.
 */
function groundTriangles(field: Ground, fineBoxes: readonly (readonly number[])[]) {
  const { nx, nz } = field,
    vertices: number[] = [],
    indices: number[] = [];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) vertices.push(field.sampleCoordX(i), field.sampleHeight(i, j), field.sampleCoordZ(j));
  const fineDetail = (i: number, j: number) => {
    if (!field.cellDetail || !field.fineHeight) return 0;
    const x0 = field.sampleCoordX(i),
      x1 = field.sampleCoordX(i + 1),
      z0 = field.sampleCoordZ(j),
      z1 = field.sampleCoordZ(j + 1),
      touches = fineBoxes.some(([bx0, bz0, bx1, bz1]) => x0 < bx1! && x1 > bx0! && z0 < bz1! && z1 > bz0!);
    return touches ? field.cellDetail(i, j) : 0;
  };
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const m = fineDetail(i, j);
      if (m < 2) {
        const k = j * nx + i;
        indices.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
        continue;
      }
      const first = vertices.length / 3,
        x0 = field.sampleCoordX(i),
        z0 = field.sampleCoordZ(j),
        sx = field.sampleCoordX(i + 1) - x0,
        sz = field.sampleCoordZ(j + 1) - z0;
      for (let b = 0; b <= m; b++)
        for (let a = 0; a <= m; a++)
          vertices.push(
            x0 + (sx * a) / m,
            (field.fineHeight as Heightfield['fineHeight'])(i, j, a, b),
            z0 + (sz * b) / m,
          );
      for (let b = 0; b < m; b++)
        for (let a = 0; a < m; a++) {
          const k = first + b * (m + 1) + a;
          indices.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
        }
    }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

/**
 * A solid's outline stood up as the corners of a prism, for Rapier to wrap in a convex hull: to its top over each corner,
 * from its bottom, or from below its lowest corner on the ground, so nothing slips under it on a slope.
 */
function solidPoints(
  { p, topY, bottomY }: { p: readonly number[]; topY: readonly number[]; bottomY?: number },
  ground: Pick<Heightfield, 'heightAt'>,
) {
  let bottom = bottomY ?? Infinity;
  if (bottomY === undefined)
    for (let i = 0; i < p.length; i += 2) bottom = Math.min(bottom, ground.heightAt(p[i]!, p[i + 1]!) - WALL_FOOT_M);
  const points = new Float32Array(p.length * 3);
  for (let i = 0, k = 0; i < p.length; i += 2, k += 6)
    points.set([p[i]!, bottom, p[i + 1]!, p[i]!, topY[i / 2]!, p[i + 1]!], k);
  return points;
}

/**
 * The ground as drawn in the cell from (x0, z0), sampled every RAISED_STEP_M, as a triangle mesh of the squares where it
 * stands above the terrain; null where it is the terrain throughout. A square that rises on one side only, at a curb,
 * keeps its low corners, so a prop rolls off the curb rather than meeting a wall.
 */
function raisedTriangles(
  x0: number,
  z0: number,
  groundAt: (x: number, z: number) => number,
  terrainAt: (x: number, z: number) => number,
) {
  const n = Math.round(PROP_CELL_M / RAISED_STEP_M) + 1,
    heights = new Float32Array(n * n),
    raised = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + i * RAISED_STEP_M,
        z = z0 + j * RAISED_STEP_M,
        h = groundAt(x, z);
      heights[j * n + i] = h;
      raised[j * n + i] = h - terrainAt(x, z) > RAISED_MIN_M ? 1 : 0;
    }
  const indices: number[] = [];
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const k = j * n + i;
      if (raised[k] | raised[k + 1] | raised[k + n] | raised[k + n + 1])
        indices.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
  if (!indices.length) return null;
  const vertices = new Float32Array(n * n * 3);
  for (let j = 0, v = 0; j < n; j++)
    for (let i = 0; i < n; i++, v += 3) {
      vertices[v] = x0 + i * RAISED_STEP_M;
      vertices[v + 1] = heights[j * n + i];
      vertices[v + 2] = z0 + j * RAISED_STEP_M;
    }
  return { vertices, indices: new Uint32Array(indices) };
}

/** Every building's walls as one triangle mesh, from below its lowest corner up to its roof's edge, but the `passable` ones. */
function wallTriangles(
  data: Pick<WorldData, 'b'>,
  heightfield: Pick<Heightfield, 'heightAt'>,
  passable: ReadonlySet<number>,
) {
  const vertices: number[] = [],
    indices: number[] = [];
  let index = -1;
  forEachBuilding(data, heightfield, ({ ring, yAt, base }: BuildingShape) => {
    index++;
    if (passable.has(index)) return;
    const m = ring.length;
    for (let i = 0; i < m; i++) {
      const a = ring[i],
        d = ring[(i + 1) % m],
        k = vertices.length / 3;
      vertices.push(a.x, base - WALL_FOOT_M, a.z, d.x, base - WALL_FOOT_M, d.z, d.x, yAt(d), d.z, a.x, yAt(a), a.z);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  });
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

/**
 * The world only sight casts into (PhysicsWorld.sightBlocked): every building's roof, a passable one's too (only its
 * walls are built elsewhere), and the `walls` (the hedges) as thin boxes, one per
 * piece of line, from below the ground at its middle up to its height.
 */
function buildSightWorld(
  R: Rapier,
  data: Pick<WorldData, 'b'>,
  heightfield: Pick<Heightfield, 'heightAt'>,
  groundAt: (x: number, z: number) => number,
  walls: NonNullable<PhysicsWorldOptions['sightWalls']>,
): RAPIER.World {
  const world = new R.World({ x: 0, y: 0, z: 0 }),
    fixed = world.createRigidBody(R.RigidBodyDesc.fixed()),
    roofs = roofTriangles(data, heightfield);
  if (roofs.indices.length) world.createCollider(R.ColliderDesc.trimesh(roofs.vertices, roofs.indices), fixed);
  for (const wall of walls)
    for (let i = 0; i + 3 < wall.p.length; i += 2) {
      const ax = wall.p[i],
        az = wall.p[i + 1],
        dx = wall.p[i + 2] - ax,
        dz = wall.p[i + 3] - az,
        len = Math.hypot(dx, dz);
      if (len < 1e-3) continue;
      // a turn about y that lays the box's x along the piece: (1, 0, 0) turned by a goes to (cos a, 0, −sin a)
      const half = Math.atan2(-dz, dx) / 2,
        n = Math.ceil(len / SIGHT_WALL_PIECE_M);
      for (let k = 0; k < n; k++) {
        const mx = ax + (dx * (k + 0.5)) / n,
          mz = az + (dz * (k + 0.5)) / n,
          ground = groundAt(mx, mz),
          foot = ground - WALL_FOOT_M,
          top = ground + wall.heightM;
        world.createCollider(
          R.ColliderDesc.cuboid(len / n / 2, (top - foot) / 2, SIGHT_WALL_THICK_M / 2)
            .setTranslation(mx, (top + foot) / 2, mz)
            .setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }),
          fixed,
        );
      }
    }
  world.step(); // its casts read the broad phase, which a step builds
  return world;
}

/** Every building's roof faces as one triangle mesh: flat roofs at the walls' top, pitched halves up to the ridge. */
function roofTriangles(data: Pick<WorldData, 'b'>, heightfield: Pick<Heightfield, 'heightAt'>) {
  const vertices: number[] = [],
    indices: number[] = [];
  forEachBuilding(data, heightfield, ({ sides, roofY }: BuildingShape) => {
    for (const side of sides) {
      const k = vertices.length / 3,
        flat: number[] = [];
      for (const v of side) {
        vertices.push(v.x, roofY(v), v.z);
        flat.push(v.x, v.z);
      }
      for (const i of triangulate(flat)) indices.push(k + i);
    }
  });
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
