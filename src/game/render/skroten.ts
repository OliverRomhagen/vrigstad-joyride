// Skroten's yard in the scene (#76): gravel, a fence of mismatched sheet metal topped with barbed wire, the gate with its sign, the hut,
// the containers, the cars and the scrap heaps, the arrow signs by the road, and Plåt-Pelle, who turns to watch you come.
// The layout comes from skroten-yard.ts; the static parts are baked into one mesh, so the yard costs a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxPart } from '#game/box-part';
import { PELLE_CUP_ARM, PLAT_PELLE, PLAT_PELLE_WALKING, PLAT_PELLE_WORKING } from '#game/cast/plat-pelle';
import { MARK_COLOUR, MarkPurpose } from '#game/interactions';
import { SKROTEN_HOURS } from '#game/opening-hours';
import {
  CONTAINERS,
  FENCE_PANEL_M,
  floorAt,
  floorLevel,
  HUT,
  hallLevels,
  LEAF_V_M,
  LIFT_RING_M,
  OWNER_UV,
  PROP_SIZE,
  RAMP_M,
  SALE_SIGN_W_M,
  WORKSHOP_DOOR,
  type Workshop,
  type WorkshopProp,
  WorkshopPropKind,
  YARD,
  YARD_GATE,
  YARD_TURN,
  type YardCar,
  type YardCarModel,
  type YardLayout,
  yardFloorAt,
  yardToWorld,
} from '#game/skroten-yard';
import { HUT_DOOR_UV, type Owner, OwnerMode } from '#game/yard-owner';
import { pointInPolygon } from '#world/polygon';
import { makeRnd } from '#world/random';
import { col, srgb } from '#world/three-legacy';
import { oilTexture } from './car-damage';
import { type CastWalker, castPose, castWalker, paintGrimeTogether } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';
import { MARK_RING_WIDTH_M, markRingMaterial } from './ground-ring';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { blob, blobParts, boxGeo, boxPart, cached, carGeo, mergeGeo, paintMat } from './models';
import { smooth } from './pose-blend';
import { HAND_FONT } from './price-tags';
import { type Pose, Smoothing } from './smoothing';
import { INK_CREASE_DEG } from './toon-style';
import { BODY_NODE, CIVILIAN_CAR_TYPES, isPaintedPanel, VEHICLES } from './vehicle-registry';
import { easeHeading } from './watch';

const LIFT_RING_FLOAT_M = 0.02; // the lift's ring stands this far off the floor
const LIFT_OIL_N = 3; // oil pools under the lift, besides the four over the floor
const NEON_PX = { w: 640, h: 200 } as const; // the sign's canvas: the letters at 84 px, with room round them for the glow
const NEON_M_PER_PX = 3.2 / 512; // the letters as wide as the old board's
const NEON_UNLIT = 0.55; // the tubes' brightness unlit, by day: pale glass, not lit pink
const OIL_FLOAT_M = 0.01; // the oil's height over the floor
const NEON_SPILL_M = { across: 5, out: 2.5 } as const; // the pink on the ground before the door, along the wall and out from it
const FENCE_COLOURS = ['#8b8f91', '#9a6a4a', '#6f7c86', '#a3a7a3', '#7e4a30', '#86847a'];
const WIRE_HEIGHTS_M = [2.45, 2.65, 2.85];
const SCRAP_COLOURS = ['#7d3a24', '#8f4f2c', '#6b6f6f', '#9a9a92', '#5c4434', '#a0522d', '#4f5a63'];
const RUST = '#8a4a2a', // the boards
  POST = '#5b4a3a',
  WIRE = '#2e2e2e',
  TYRE = '#1c1c1c',
  CREAM = '#e8e2d2';
const GATE_SIGN_Y_M = 4.85,
  GATE_SIGN_H_M = 2; // the board over the gate: the height of its middle above the ground, and how tall it is
const GATE_POST_H_M = GATE_SIGN_Y_M + GATE_SIGN_H_M / 2 - 0.05; // up to just under the board's top
const GATE_POST_U_M = YARD.gateHalf + 0.6; // the gate's posts stand this far either side of its middle
const SALE_BOARD = { h: 1.7, y: 4 } as const; // the TILL SALU board's height and the height of its middle over the ground (m), up over the tractor's cab (2.8 m); its width is SALE_SIGN_W_M
const LEAF_H_M = 1.9; // the gate's sliding leaf: lower than every fence panel, so it is hidden behind them when open
const OWNER_SEES_M = 30; // he turns to face you inside this distance
const OWNER_TURN_K = 3; // how quickly he turns, per second
// Plåt-Pelle's walk and his work (#449), from the art-director agent's design: a heavy man's plod, belly first, his arms crossed
// until he works. A pedestrian swings 0.6 rad at 2.1 rad a metre; his shorter legs swing less, and more often
// his walk (cast-stride.ts): short steps for short legs, at his pace (WALK_MS in yard-owner.ts), down to 0.6 of a step
// slower, and a stride at most a little over his hurry's 9.1 rad/s (HURRY_MS, 1.6 m/s, back to his post)
const PELLE_STRIDE: Readonly<StrideStyle> = {
  strideM: 0.55,
  legSwingRad: 0.35,
  paceMs: 1,
  shortestStep: 0.6,
  maxStrideRadS: 10,
};
const WADDLE_RAD = 0.06, // he rolls onto each leg as it passes under him: what says heavy from the chase camera
  ARM_SWING_RAD = 0.3, // each arm swings this far either way at a full stride, against the leg on its side
  LEAN_BACK_RAD = 0.04; // leaning back as he walks, so the belly leads
// One throw of plåt onto a heap (s from its start): he bends to pick a sheet up, winds up, heaves it, settles and stands a moment
const THROW_S = 2.6,
  PICK_UP_S = 0.3,
  WIND_UP_S = 0.7,
  HEAVE_S = 0.9,
  LET_GO_S = 0.8,
  SETTLE_S = 1.3,
  FLIGHT_S = 0.6;
const BEND_RAD = 0.3, // bending forward to pick the sheet up
  WIND_UP_RAD = 0.15, // back, to swing it
  HEAVE_RAD = 0.25; // and forward, letting go
// the sheet in his hands, from his hips (m), and how it flies: forward, up onto the heap, over a little arc, tumbling
const SHEET_HELD = { y: 0.3, z: 0.56 } as const,
  SHEET_FLIES = { z: 1.5, rise: 0.3, arc: 0.5, turns: 1.5 } as const;
// His coffee: standing, he lifts the cup to his beard every few seconds (s from the start of each sip). Drinking, his arm
// turns at the shoulder, the elbow and the wrist by SIP_POSE (rad, x y z as three.js turns them): worked out to bring the
// mug's top to the front of his beard, over his mouth, tipped 0.5 rad towards him, with his elbow clear of his belly
const SIP_EVERY_S = 7,
  SIP_FIRST_S = 1.5, // the first, this long after he stops
  SIP_RAISE_S = 0.6,
  SIP_HOLD_S = 1,
  SIP_S = 2 * SIP_RAISE_S + SIP_HOLD_S, // a whole sip: up, drinking and down
  SIP_STILL_PACE = 0.25, // standing: slower than this share of his pace
  SIP_POSE = { shoulder: [-0.72, 0.49, 0.29], elbow: -0.48, wrist: [0.65, -0.17, -0.18] } as const;
const MUG_SIDES = 12; // round enough to read as round, few enough for the cast's blocky look
// His hut's door (#449): its size and its middle along the hut's end (m, from the hut's middle along v), the dark inside
// behind it. It swings out, square to the wall, as far as the rules have it open (yard-owner.ts)
const HUT_DOOR = { w: 0.95, h: 2, y: 1.3, v: HUT_DOOR_UV.v - HUT.v } as const,
  DOOR_OPEN_RAD = 1.6,
  THROUGH_M = 1.1; // he steps this far in from his spot outside the door, through the wall and out of sight
const CAR_DETAIL_M = 150, // the cars wear the game's car models inside this distance of the yard's middle, on a computer
  CAR_LOAD_M = 300; // and the models start loading when you come this close
const WRECK_SINK_M = 0.12; // a wreck's flat tyres
const STACK_SQUASH = 0.8; // a wreck with another on top is pressed this low
const YARD_TEX_PX = 1024; // the dirty asphalt's width in pixels, over the yard's width
const CONTAINER_H_M = 2.6;
// the workshop: a plain shed of ribbed steel sheet, faded green, under a low-pitched roof of rusting sheet. No windows: the inside has
// none to match, and its side towards the lot carries the TILL SALU board
const HALL_WALL_M = 0.25,
  ROOF_PITCH = 0.25, // the roof's rise per metre across (about 14°)
  ROOF_OVER_M = 0.4, // how far the roof reaches past the walls
  RIB_M = 0.5, // the steel sheet's ribs, this far apart
  STEEL = '#7f8c7c',
  RIB = '#5f6b5d',
  TRIM = '#3f4441',
  RUST_ROOF = '#6e3f28',
  CEILING = '#4a4c4e',
  CONCRETE = '#8e8b84',
  ROOF_LIFT_M = 0.08, // the roof stands this far over the walls' top at their middle lines, clear of their outer edges and the trim
  PLINTH_M = 0.1; // the concrete plinth's depth out from the walls
/** The workshop's floor and ramp: drawn over the yard's asphalt (polygonOffset -1/-2) where the two meet, as it stands only a few cm over it. */
const FLOOR_MAT = new THREE.MeshLambertMaterial({
  vertexColors: true,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -4,
});
/**
 * Casts shadow and is never seen: a box filling the workshop into its walls, so everything inside is in its shade. The cel-shaded look
 * lights a face turned from the sun a little (TOON_LEVELS), where its only shade is its own wall, which the shadow map records at that
 * very face, so the inside of the sunny wall and the shelves by it came out in blotches.
 */
const SHADE_INTO_WALL_M = 0.09; // the box's sides reach this far out from the walls' middle lines, short of their outer faces (HALL_WALL_M / 2)
const SHADE_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide });

/** What the yard's meshes read from the rest of the game. */
export interface SkrotenMeshDeps {
  scene: THREE.Scene;
  heightAt(x: number, z: number): number;
  layout: YardLayout;
  coarse: boolean; // a phone: the cars keep their simple shapes, the models cost too many triangles, and nothing casts a shadow
  /** A car model's loaded scene, shared with the cars on the road (VehicleVisuals.template); read, never changed. */
  carModel(definition: { id: string; url: string }): Promise<THREE.Object3D>;
  /**
   * Where Plåt-Pelle stands, in the yard's own metres (u along the road, v into the yard): his place in the game
   * (OWNER_UV) when left out. The wiki's garage stands him right by the ring, where a window of any shape shows him.
   */
  ownerUV?: { u: number; v: number };
  /** Plåt-Pelle as the game's rules move him (yard-owner.ts): when left out, as in the wiki's garage, he stands at `ownerUV` and turns to you. */
  owner?(): Owner;
  /** The game's time as drawn (s), for his steps, with `owner`. */
  now?(): number;
  /** How dark it is outside, 0 by day to 1 at night (main.ts's `dark`): the neon sign lights up with it. */
  nightLevel?: () => number;
  /** prefers-reduced-motion: the neon holds steady instead of buzzing. Steady when left out. */
  calmMotion?: Pick<MediaQueryList, 'matches'>;
}

/** The yard and Plåt-Pelle; `update` turns him towards you. */
export class SkrotenMeshes {
  private readonly owner: THREE.Group;
  private readonly rig: PelleRig;
  private readonly sim: (() => Owner) | null;
  private readonly now: () => number;
  private lastS = -1; // the game's time he was last drawn at (s); −1 before the first frame, which moves nothing
  private readonly smoothing = new Smoothing();
  private drawnOwner: readonly Owner[] = []; // him, as the one thing smoothing remembers: made once, at the first step
  private readonly heightAt: (x: number, z: number) => number;
  private readonly stride: CastStride;
  private readonly nightLevel: () => number;
  private readonly calm: Pick<MediaQueryList, 'matches'>;
  private neon: ((night: number, t: number, steady: boolean) => void) | null = null;
  private readonly leaf = new THREE.Group(); // the gate's, as it stands when shut
  private readonly door = new THREE.Group(); // the hut's, at its hinge
  private readonly doorIn: { x: number; z: number }; // the way into the hut through its door, in the world (a unit vector)
  private sipS = SIP_EVERY_S - SIP_FIRST_S; // his sips' cycle (s)
  private leafDropM = 0; // how much lower the ground lies where the leaf stands open than where it stands shut
  private ownerH = 0;
  private readonly middle = yardToWorld(0, YARD.depth / 2);
  private farCars: THREE.Mesh | null = null; // the detailed cars' simple shapes, until the models load and while you are far
  private nearCars: THREE.Group | null = null;
  private loadNear: (() => void) | null = null; // starts loading the models, once

  constructor(g: SkrotenMeshDeps) {
    const { scene, heightAt, layout } = g,
      rnd = makeRnd(911), // the heaps' and fence's looks: their own stream
      pieces: THREE.BufferGeometry[] = [],
      groundY = (u: number, v: number) => {
        const p = yardToWorld(u, v);
        return heightAt(p.x, p.z);
      },
      // what a car or a prop stands on: the workshop's floor, else the ground
      standY = (u: number, v: number) => {
        const p = yardToWorld(u, v);
        return yardFloorAt(layout, p.x, p.z, heightAt) ?? heightAt(p.x, p.z);
      };
    // places a coloured geometry at (u, y, v) of the yard's frame, turned and tilted
    const put = (
      geo: THREE.BufferGeometry,
      u: number,
      y: number,
      v: number,
      turn = 0,
      tilt = 0,
      into = pieces,
      pitch = 0,
      squash = 1,
    ) => {
      into.push(geo.clone().applyMatrix4(placing(u, y, v, turn, tilt, pitch, squash)));
    };

    // the fence, panel by panel, each on the ground under it
    for (const f of layout.fence) {
      const len = Math.hypot(f.u1 - f.u0, f.v1 - f.v0),
        n = Math.max(1, Math.round(len / FENCE_PANEL_M)),
        step = len / n,
        turn = -Math.atan2(f.v1 - f.v0, f.u1 - f.u0);
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          u = f.u0 + (f.u1 - f.u0) * t,
          v = f.v0 + (f.v1 - f.v0) * t,
          y = groundY(u, v);
        put(boxGeo([[0.12, 3, 0.12, 0, 1.5, 0, POST]]), u, y, v, turn);
        if (i === n) break;
        const mu = f.u0 + (f.u1 - f.u0) * (t + 0.5 / n),
          mv = f.v0 + (f.v1 - f.v0) * (t + 0.5 / n),
          my = groundY(mu, mv),
          h = 2 + rnd() * 0.3;
        put(
          boxGeo([
            [step + 0.02, h, 0.05, 0, h / 2, 0, FENCE_COLOURS[Math.floor(rnd() * FENCE_COLOURS.length)]],
            ...WIRE_HEIGHTS_M.map(wy => [step, 0.025, 0.025, 0, wy, 0, WIRE] as BoxPart),
          ]),
          mu,
          my,
          mv,
          turn,
          (rnd() - 0.5) * 0.03,
        );
      }
    }

    // dirty asphalt over the yard, out to the road, and back to the fence's furthest corner, following the ground
    const uEast = Math.max(...layout.fence.flatMap(f => [f.u0, f.u1])),
      vBack = Math.max(...layout.fence.flatMap(f => [f.v0, f.v1]));
    const gravel = new THREE.MeshLambertMaterial({
      map: dirtyAsphalt(YARD_TEX_PX, Math.round((YARD_TEX_PX * (vBack + 5.5)) / (uEast - YARD.uMin))),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const ground = (u0: number, u1: number, v0: number, v1: number) => {
      const geo = new THREE.PlaneGeometry(u1 - u0, v1 - v0, Math.ceil((u1 - u0) / 3), Math.ceil((v1 - v0) / 3));
      geo.rotateX(-Math.PI / 2).translate((u0 + u1) / 2, 0, (v0 + v1) / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, groundY(pos.getX(i), pos.getZ(i)) + 0.05);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, gravel);
      m.receiveShadow = true;
      return m;
    };

    // the hut by the gate: windows to the road, the door towards the ring
    put(
      boxGeo([
        [HUT.w, 0.3, HUT.d, 0, 0.15, 0, '#3a3a36'],
        [HUT.w, 2.4, HUT.d, 0, 1.5, 0, '#6d8a77'],
        [HUT.w + 0.4, 0.15, HUT.d + 0.4, 0, 2.78, 0, '#3b3b3b'],
        [1.4, 0.9, 0.06, -1.6, 1.7, -HUT.d / 2 - 0.02, '#26323a'],
        [1.4, 0.9, 0.06, 1.2, 1.7, -HUT.d / 2 - 0.02, '#26323a'],
        [0.012, HUT_DOOR.h, HUT_DOOR.w, HUT.w / 2 + 0.004, HUT_DOOR.y, HUT_DOOR.v, '#1c1e1d'], // the dark inside, behind the door
      ]),
      HUT.u,
      groundY(HUT.u, HUT.v),
      HUT.v,
    );

    // two containers, and a third across them
    const { u: cu, v: cv, w: cw, d: cd } = CONTAINERS,
      cy = groundY(cu, cv);
    put(boxGeo(container(cw, cd, '#9b3b2a')), cu, cy, cv - cd / 2);
    put(boxGeo(container(cw, cd, '#2f5a7a')), cu, cy, cv + cd / 2, Math.PI);
    put(boxGeo(container(cw, cd, '#5a6b3a')), cu - 0.4, cy + CONTAINER_H_M, cv, Math.PI / 2 + 0.08);

    // the cars: flat tyres and faded paint, and in the back row one car on another. Those standing alone wear the game's car models
    // near the yard (loadCars), and their simple shapes until then and from afar; stacked cars and tractors keep the simple shapes.
    const detailed = g.coarse ? [] : layout.yardCars.filter(w => w.stack === 0 && w.model !== 'traktor'),
      farPieces: THREE.BufferGeometry[] = [];
    let lowerTop = 0;
    for (const w of layout.yardCars) {
      const geo = carGeo(simpleType(w.model), w.colour),
        y = standY(w.u, w.v) - WRECK_SINK_M, // all wrecks: the cars for sale are fleet cars
        squash = w.stack === 1 ? STACK_SQUASH : 1;
      if (w.stack === 1) {
        geo.computeBoundingBox();
        lowerTop = geo.boundingBox!.max.y * STACK_SQUASH - 0.08; // the next car lies on this one's caved-in roof
      }
      put(
        geo,
        w.u,
        y + (w.stack === 2 ? lowerTop : 0),
        w.v,
        w.turn,
        w.tilt,
        detailed.includes(w) ? farPieces : pieces,
        w.pitch,
        squash,
      );
    }

    // the wheel off the broken tractor, lying flat beside it
    if (layout.looseWheel) {
      const { u, v } = layout.looseWheel;
      put(
        mergeGeo([
          [new THREE.CylinderGeometry(0.8, 0.8, 0.45, 20), TYRE],
          [new THREE.CylinderGeometry(0.42, 0.42, 0.47, 12), '#8a2f2a'],
        ]),
        u,
        groundY(u, v) + 0.22,
        v,
        0,
        0.06,
      );
    }

    // the heaps: a mound of sheet, beams and engine blocks over a solid core of rust, higher in the middle
    for (const h of layout.heaps) {
      const y0 = groundY(h.u, h.v),
        core = new THREE.ConeGeometry(h.r * 0.95, h.r * 0.62, 9, 2),
        cp = core.attributes.position;
      for (let i = 0; i < cp.count; i++) if (cp.getY(i) < h.r * 0.3) cp.setX(i, cp.getX(i) * (0.9 + rnd() * 0.2)); // a lumpy edge
      put(mergeGeo([[core, '#4b3a2c']]), h.u, y0 + h.r * 0.31 - 0.08, h.v, rnd() * Math.PI);
      for (let i = 0; i < h.r * 18; i++) {
        const a = rnd() * Math.PI * 2,
          d = Math.sqrt(rnd()) * h.r,
          w = 0.3 + rnd() * 1.5,
          t = 0.15 + rnd() * 0.5,
          l = 0.3 + rnd() * 1.2,
          y = (1 - d / h.r) * h.r * 0.55 + rnd() * 0.3;
        put(
          boxGeo([[w, t, l, 0, 0, 0, SCRAP_COLOURS[Math.floor(rnd() * SCRAP_COLOURS.length)]]]),
          h.u + Math.sin(a) * d,
          y0 + y,
          h.v + Math.cos(a) * d,
          rnd() * Math.PI,
          (rnd() - 0.5) * 1.2,
        );
      }
    }

    // stacks of old tyres
    const tyre = mergeGeo([[new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14), TYRE]]);
    for (const t of layout.tyres) {
      const y0 = groundY(t.u, t.v);
      for (let i = 0; i < t.n; i++)
        put(
          tyre,
          t.u + (rnd() - 0.5) * 0.08,
          y0 + 0.12 + i * 0.25,
          t.v + (rnd() - 0.5) * 0.08,
          0,
          (rnd() - 0.5) * 0.08,
        );
    }

    // the gate's posts
    for (const u of [-GATE_POST_U_M, GATE_POST_U_M])
      put(boxGeo([[0.3, GATE_POST_H_M, 0.3, 0, GATE_POST_H_M / 2, 0, POST]]), u, groundY(u, 0), 0);

    // inside the workshop, on its floor: the bench, shelves, the tyre rack and the lift's posts
    for (const pr of layout.workshop?.props ?? []) put(propGeo(pr), pr.u, standY(pr.u, pr.v), pr.v, pr.turn);

    const yard = new THREE.Group();
    yard.position.set(YARD_GATE.x, 0, YARD_GATE.z);
    yard.rotation.y = YARD_TURN;
    const baked = new THREE.Mesh(bake(pieces), paintMat);
    baked.castShadow = baked.receiveShadow = true;
    yard.add(baked, ground(YARD.uMin, uEast, -5.5, vBack));

    // the boards: the yard's name and opening hours over the gate, BILAR KÖPES on the fence towards the plot's east corner and SÄLJER
    // BILAR on the fence towards the workshop
    const around = ['Plåt-Pelles', 'ÖPPET ' + SKROTEN_HOURS.opensH + '–' + SKROTEN_HOURS.closesH] as const;
    const gate = board(2 * GATE_POST_U_M + 0.7, GATE_SIGN_H_M, 'SKROT OCH SKIT', null, around); // across both posts, fixed to their road side
    gate.position.set(0, groundY(0, 0) + GATE_SIGN_Y_M, -0.2);
    const buys = board(4, 1, 'BILAR KÖPES', null);
    buys.position.set(-13, groundY(-13, 0) + 1.3, -0.08);
    const sells = board(4, 1, 'SÄLJER BILAR', null),
      sellsU = (YARD.gateHalf + YARD.uMax) / 2; // in the middle of the fence's run
    sells.position.set(sellsU, groundY(sellsU, 0) + 1.3, -0.08);
    gate.rotation.y = buys.rotation.y = sells.rotation.y = Math.PI; // their fronts face the road
    yard.add(gate, buys, sells);
    // the leaf that shuts the gate, STÄNGT on its road side
    const closed = board(3, 1, 'STÄNGT', null);
    closed.position.set(0, groundY(0, 0) + 1.25, LEAF_V_M - 0.1);
    closed.rotation.y = Math.PI;
    this.leaf.add(leafMesh(groundY), closed);
    this.leafDropM = groundY(0, LEAF_V_M) - groundY(-2 * YARD.gateHalf, LEAF_V_M);
    this.leaf.visible = false;
    yard.add(this.leaf);
    // the hut's door, hinged on its side towards the road, its knob on the other: open, it stands clear of him on the side
    // he never comes from
    const door = new THREE.Mesh(
      boxGeo([
        [0.06, HUT_DOOR.h, HUT_DOOR.w, 0, HUT_DOOR.y, HUT_DOOR.w / 2, '#4a3a2a'],
        [0.1, 0.1, 0.1, 0.05, HUT_DOOR.y, HUT_DOOR.w - 0.125, '#c8c8c0'],
      ]),
      paintMat,
    );
    door.castShadow = door.receiveShadow = true;
    this.door.position.set(HUT.u + HUT.w / 2 + 0.02, groundY(HUT.u, HUT.v), HUT.v + HUT_DOOR.v - HUT_DOOR.w / 2);
    this.door.add(door);
    yard.add(this.door);
    // TILL SALU flat on the workshop's wall that faces the cars for sale, just off its face and clear of its plinth
    const { saleSign } = g.layout;
    if (saleSign) {
      const { u, v, turn } = saleSign,
        off = HALL_WALL_M / 2 + PLINTH_M + 0.02,
        su = u + Math.sin(turn) * off,
        sv = v + Math.cos(turn) * off,
        sale = board(SALE_SIGN_W_M, SALE_BOARD.h, 'TILL SALU', null);
      sale.position.set(su, groundY(su, sv) + SALE_BOARD.y, sv);
      sale.rotation.y = turn;
      yard.add(sale);
    }
    if (farPieces.length) {
      this.farCars = new THREE.Mesh(bake(farPieces), paintMat);
      this.farCars.castShadow = this.farCars.receiveShadow = true;
      yard.add(this.farCars);
      this.loadNear = () => void this.loadCars(detailed, yard, standY, g.carModel);
    }
    const built: THREE.Object3D[] = [yard, signMeshes(heightAt, layout.signs)];
    if (layout.workshop) built.push(hallMeshes(heightAt, layout.workshop, g.coarse), liftRing(layout.workshop));
    // on a phone nothing here casts a shadow, as the cars on the road don't (VehicleVisuals); the yard's models are skipped there anyway
    if (g.coarse)
      for (const b of built)
        b.traverse(o => {
          o.castShadow = false;
        });
    scene.add(...built);
    this.nightLevel = g.nightLevel ?? (() => 0);
    this.calm = g.calmMotion ?? { matches: true };
    if (layout.workshop) {
      oilStains(scene, layout.workshop);
      this.neon = neonSign(scene, layout.workshop, heightAt);
    }

    this.rig = pelleRig();
    this.stride = new CastStride(this.rig.walker, PELLE_STRIDE);
    this.sim = g.owner ?? null;
    this.now = g.now ?? (() => 0);
    this.heightAt = heightAt;
    const owner = this.rig.group;
    const { u, v } = g.ownerUV ?? OWNER_UV;
    const at = yardToWorld(u, v);
    owner.position.set(at.x, heightAt(at.x, at.z), at.z);
    const road = yardToWorld(u, v - 1);
    this.ownerH = Math.atan2(road.x - at.x, at.z - road.z); // looks towards the road until you come
    owner.rotation.y = -this.ownerH;
    scene.add(owner);
    this.owner = owner;
    const out = yardToWorld(HUT_DOOR_UV.u, HUT_DOOR_UV.v),
      into = yardToWorld(HUT_DOOR_UV.lookU, HUT_DOOR_UV.lookV),
      d = Math.hypot(into.x - out.x, into.z - out.z);
    this.doorIn = { x: (into.x - out.x) / d, z: (into.z - out.z) / d };
  }

  // the game's car models for the cars standing alone: one model loaded per kind, its paint and the rest each drawn as one instanced
  // mesh, so the paint takes each wreck's colour. A model that fails to load leaves the simple shapes up.
  private async loadCars(
    list: YardCar[],
    parent: THREE.Group,
    standY: (u: number, v: number) => number,
    carModel: SkrotenMeshDeps['carModel'],
  ) {
    const group = new THREE.Group(),
      byModel = new Map<YardCarModel, YardCar[]>(),
      paint = new THREE.MeshLambertMaterial({ vertexColors: true }),
      colour = new THREE.Color();
    for (const w of list) byModel.set(w.model, [...(byModel.get(w.model) ?? []), w]);
    try {
      await Promise.all(
        [...byModel].map(async ([id, yardCars]) => {
          const def = VEHICLES.find(v => v.id === id);
          if (!def) throw new Error('no model ' + id);
          const parts = flatten((await carModel(def)).clone(true)); // flatten updates its matrices: leave the shared one be
          // every one a wreck (the cars for sale are fleet cars): its paint patched with rust and dirtier low down
          const body = new THREE.InstancedMesh(rusted(parts.paint), paint, yardCars.length),
            trim = new THREE.InstancedMesh(parts.rest, paintMat, yardCars.length);
          yardCars.forEach((w, i) => {
            const m = placing(w.u, standY(w.u, w.v) - WRECK_SINK_M, w.v, w.turn, w.tilt, w.pitch);
            body.setMatrixAt(i, m);
            trim.setMatrixAt(i, m);
            body.setColorAt(i, colour.set(w.colour).convertSRGBToLinear());
          });
          // the painted body is the wrecks' shadow: the trim (glass, interior, wheels, bumpers) adds a draw and triangles to the shadow pass for nothing a player sees (#557)
          body.castShadow = body.receiveShadow = trim.receiveShadow = true;
          trim.castShadow = false;
          group.add(body, trim);
        }),
      );
    } catch (e) {
      console.warn('Skroten: the cars keep their simple shapes:', e);
      return;
    }
    group.visible = false; // update shows it when you are near
    parent.add(group);
    this.nearCars = group;
  }

  /**
   * Turns Plåt-Pelle towards you while you are near, swaps the yard's cars for their models as you come, and slides the gate's leaf:
   * `closedShare` is how far the gate has slid across: 0 open (the leaf is put away), 1 shut.
   */
  update(dt: number, you: { x: number; z: number }, closedShare = 0) {
    this.leaf.visible = closedShare > 0;
    this.leaf.position.x = -2 * YARD.gateHalf * (1 - closedShare);
    this.leaf.position.y = -this.leafDropM * (1 - closedShare); // the ground slopes evenly along the fence
    this.neon?.(this.nightLevel(), performance.now() / 1000, this.calm.matches);
    const fromMiddle = Math.hypot(you.x - this.middle.x, you.z - this.middle.z);
    if (this.loadNear && fromMiddle < CAR_LOAD_M) {
      this.loadNear();
      this.loadNear = null;
    }
    if (this.nearCars && this.farCars) {
      const near = fromMiddle < CAR_DETAIL_M;
      this.nearCars.visible = near;
      this.farCars.visible = !near;
    }
    if (this.sim) return; // drawOwner places him, each frame
    const n = this.owner,
      dx = you.x - n.position.x,
      dz = you.z - n.position.z;
    if (Math.hypot(dx, dz) > OWNER_SEES_M) return;
    this.ownerH = easeHeading(this.ownerH, Math.atan2(dx, -dz), dt, OWNER_TURN_K);
    n.rotation.y = -this.ownerH;
  }

  /** Before each of the game's steps, so Plåt-Pelle is drawn between where it starts and where it leaves him. */
  rememberOwner = () => {
    // not in the constructor: main.ts builds the yard before his rules, so `owner` can only be read once the steps run
    if (this.sim && !this.drawnOwner.length) this.drawnOwner = [this.sim()];
    this.smoothing.remember(this.drawnOwner);
  };

  /** Each frame, where the game's rules move him: `alpha` (0 to 1) of the way through the step after his last. */
  drawOwner = (alpha: number) => {
    if (!this.sim) return;
    const t = this.now(),
      dt = this.lastS < 0 ? 0 : Math.max(0, t - this.lastS),
      o = this.sim();
    this.lastS = t;
    this.smoothing.between(o, alpha, _drawnAt);
    this.moveOwner(o, _drawnAt, dt);
  };

  // Plåt-Pelle where the rules have him, drawn at `at`, his legs swinging as he walks, throwing plåt as he works, going
  // through his hut's door, and sipping his coffee
  private moveOwner(o: Owner, at: Readonly<Pose>, dt: number) {
    const { rig, owner: n } = this,
      { walker, hips, sheet } = rig,
      // in the door: stepping through it, in from his spot outside, at a walk
      through = o.mode === OwnerMode.INSIDE && o.indoors > 0 && o.indoors < 1,
      x = at.x + this.doorIn.x * o.indoors * THROUGH_M,
      z = at.z + this.doorIn.z * o.indoors * THROUGH_M;
    n.visible = o.indoors < 1;
    n.position.set(x, this.heightAt(x, z), z);
    n.rotation.y = -at.h;
    this.door.rotation.y = DOOR_OPEN_RAD * smooth(o.door); // out, towards the yard
    // lowered as his legs swing, so a foot stays on the ground; his blob shadow, on `n`, stays where it is. Through his
    // door, he steps where he's drawn, in from his spot outside
    _stepAt.x = x;
    _stepAt.z = z;
    walker.root.position.y = -this.stride.step(_stepAt, dt);
    hips.rotation.z = WADDLE_RAD * this.stride.roll;
    let pitch = -LEAN_BACK_RAD * this.stride.pace,
      working = false;
    sheet.visible = false;
    if (o.mode === OwnerMode.WORK) {
      const t = o.modeS % THROW_S;
      working = t < SETTLE_S;
      if (working) pitch = throwPitch(t);
    }
    hips.rotation.x = pitch;
    if (o.mode === OwnerMode.WORK) {
      // the sheet is in his cast's frame, not his hips': held, it follows his hips; let go, it flies on from where he let
      // go of it, and his settling back no longer swings it
      const t = o.modeS % THROW_S,
        flown = (t - LET_GO_S) / FLIGHT_S;
      if (t < LET_GO_S) {
        sheet.visible = true;
        sheet.position.set(0, SHEET_HELD.y, SHEET_HELD.z).applyEuler(hips.rotation).add(hips.position);
        sheet.rotation.copy(hips.rotation);
      } else if (flown < 1) {
        const letGo = throwPitch(LET_GO_S);
        sheet.visible = true;
        sheet.position
          .set(0, SHEET_HELD.y, SHEET_HELD.z)
          .applyEuler(_e.set(letGo, 0, 0)) // only x: the shared order doesn't matter
          .add(hips.position);
        sheet.position.y += SHEET_FLIES.rise * flown + 4 * SHEET_FLIES.arc * flown * (1 - flown);
        sheet.position.z += SHEET_FLIES.z * flown;
        sheet.rotation.set(letGo + flown * SHEET_FLIES.turns * Math.PI * 2, 0, 0);
      }
    }
    // his arms swing while he walks, against his legs; standing, he crosses them again, unless he holds his coffee, in
    // place of his right arm
    const free = !working && (o.mode === OwnerMode.WALK || through || o.cup),
      arm = (ARM_SWING_RAD * walker.legs[0].rotation.x) / PELLE_STRIDE.legSwingRad; // as far through its swing as the legs, easing with them
    rig.arms[0].rotation.x = -arm;
    rig.arms[1].rotation.x = arm;
    rig.arms[0].visible = free && !o.cup;
    rig.arms[1].visible = free;
    rig.cupArm.visible = free && o.cup;
    walker.body.visible = !working && !free;
    rig.walking.visible = free;
    rig.working.visible = working;
    // a sip now and then, standing; the first a while after he stops
    // a sip begun plays out, even if he sets off or is called away mid-sip, so his arm never drops in one frame
    const sipping = this.sipS % SIP_EVERY_S < SIP_S;
    if (o.cup && (this.stride.pace < SIP_STILL_PACE || sipping)) this.sipS += dt;
    else this.sipS = SIP_EVERY_S - SIP_FIRST_S;
    const lift = sipLift(this.sipS % SIP_EVERY_S);
    const { shoulder: sh, elbow, wrist: wr } = SIP_POSE;
    rig.cupArm.rotation.set(sh[0] * lift, sh[1] * lift, sh[2] * lift);
    rig.cupElbow.rotation.x = elbow * lift;
    rig.cupWrist.rotation.set(wr[0] * lift, wr[1] * lift, wr[2] * lift);
  }
}

// how far he has lifted his cup to his beard, t s into a sip: 0 at his belly, 1 drinking
function sipLift(t: number) {
  if (t < SIP_RAISE_S) return smooth(t / SIP_RAISE_S);
  if (t < SIP_RAISE_S + SIP_HOLD_S) return 1;
  if (t < SIP_S) return 1 - smooth((t - SIP_RAISE_S - SIP_HOLD_S) / SIP_RAISE_S);
  return 0;
}

// how far he leans forward in a throw, t s from its start (rad; back is negative): bending to pick the sheet up, winding up,
// heaving it and settling back
function throwPitch(t: number) {
  if (t < PICK_UP_S) return BEND_RAD * Math.sin((Math.PI * t) / PICK_UP_S);
  if (t < WIND_UP_S) return -WIND_UP_RAD * smooth((t - PICK_UP_S) / (WIND_UP_S - PICK_UP_S));
  if (t < HEAVE_S) return -WIND_UP_RAD + (WIND_UP_RAD + HEAVE_RAD) * smooth((t - WIND_UP_S) / (HEAVE_S - WIND_UP_S));
  if (t < SETTLE_S) return HEAVE_RAD * (1 - smooth((t - HEAVE_S) / (SETTLE_S - HEAVE_S)));
  return 0;
}

// dark oil on the workshop's floor: a few soft pools, spread by their own stream and kept inside the hall (the floor's outline), and
// more between the lift's posts, where the cars drip most
function oilStains(scene: THREE.Scene, ws: Workshop) {
  const rnd = makeRnd(313),
    mat = new THREE.MeshBasicMaterial({
      map: oilTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
    { x0, x1, z0, z1 } = ws.bounds,
    outline = [...ws.outline],
    pieces: THREE.BufferGeometry[] = [];
  // a pool s across, its middle at x, z, if it lies on the floor
  const pool = (x: number, z: number, s: number) => {
    const h = s / 2,
      corners = [
        [x - h, z - h],
        [x + h, z - h],
        [x + h, z + h],
        [x - h, z + h],
      ];
    if (!corners.every(([cx, cz]) => pointInPolygon(outline, cx, cz))) return false;
    const geo = new THREE.PlaneGeometry(s, s)
        .rotateZ(rnd() * Math.PI * 2) // each turned its own way, so the shine doesn't look stamped
        .rotateX(-Math.PI / 2)
        .translate(x, 0, z),
      pos = geo.getAttribute('position');
    // each corner on the floor, which slopes (some 8 %): a level pool would float at its downhill edge
    for (let i = 0; i < pos.count; i++) pos.setY(i, floorLevel(ws, pos.getX(i), pos.getZ(i)) + OIL_FLOAT_M);
    pieces.push(geo);
    return true;
  };
  for (let placed = 0, tries = 0; placed < 4 && tries < 80; tries++)
    if (pool(x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd(), 0.9 + rnd() * 1.2)) placed++;
  // under the lift: inside its ring, so between the posts
  for (let i = 0; i < LIFT_OIL_N; i++) {
    const a = rnd() * Math.PI * 2,
      d = Math.sqrt(rnd()) * LIFT_RING_M * 0.7;
    pool(ws.bay.x + Math.cos(a) * d, ws.bay.z + Math.sin(a) * d, 1.2 + rnd() * 1.0);
  }
  if (!pieces.length) return;
  const pools = new THREE.Mesh(mergeGeometries(pieces), mat);
  // drawn before the other see-through things: under the lift's ring, which they cross, whichever is nearer the camera
  pools.renderOrder = -1;
  scene.add(pools);
}

// a neon sign over the workshop's door, its tubes pink. By day it is dim; at night it lights, spills pink on the ground before the door,
// and now and then a tube buzzes (not for players who asked for less motion). The returned function sets it from the night (0–1), the
// time (s) and whether to hold it steady.
function neonSign(scene: THREE.Scene, ws: Workshop, heightAt: SkrotenMeshDeps['heightAt']) {
  const { doorWall: w, doorFrom, doorTo } = ws,
    mid = (doorFrom + doorTo) / 2,
    x = w.x0 + w.ux * mid,
    z = w.z0 + w.uz * mid,
    y = floorLevel(ws, x, z) + WORKSHOP_DOOR.h + 0.7,
    plane = new THREE.PlaneGeometry(NEON_PX.w * NEON_M_PER_PX, NEON_PX.h * NEON_M_PER_PX),
    // the tubes, pale glass by day: drawn as usual
    tubes = new THREE.MeshBasicMaterial({
      map: neonTexture(false),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    // the glow round them and the haze on the wall: added light, so by day (black) it adds nothing rather than darkening the steel
    glow = new THREE.MeshBasicMaterial({
      map: neonTexture(true),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
    sign = new THREE.Mesh(plane, tubes),
    halo = new THREE.Mesh(plane, glow);
  const off = HALL_WALL_M / 2 + 0.02; // just off the steel's outer face
  sign.position.set(x + w.nx * off, y, z + w.nz * off); // facing out to the yard
  sign.lookAt(sign.position.x + w.nx, y, sign.position.z + w.nz);
  halo.position.copy(sign.position);
  halo.quaternion.copy(sign.quaternion);
  halo.renderOrder = 1; // over the tubes
  scene.add(sign, halo);
  // the spill on the ground before the door, lit only at night: a grid laid on the ramp and the ground beyond it, as the ramp is built
  const spillGeo = new THREE.PlaneGeometry(1, 1, 6, 4),
    pos = spillGeo.attributes.position!,
    s0 = mid - NEON_SPILL_M.across / 2;
  for (let i = 0; i < pos.count; i++) {
    // the plane's x runs along the wall, its y from the yard (-0.5) to the wall (0.5), where the texture's bright top edge is
    const along = s0 + (pos.getX(i) + 0.5) * NEON_SPILL_M.across,
      out = (0.5 - pos.getY(i)) * NEON_SPILL_M.out,
      px = w.x0 + w.ux * along + w.nx * out,
      pz = w.z0 + w.uz * along + w.nz * out;
    pos.setXYZ(i, px, (floorAt(ws, px, pz, heightAt) ?? heightAt(px, pz)) + 0.03, pz);
  }
  spillGeo.computeBoundingSphere();
  const spill = new THREE.Mesh(
    spillGeo,
    new THREE.MeshBasicMaterial({
      map: neonSpillTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide, // its faces turn up or down with the wall's direction, as the grid is laid in world space
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  scene.add(spill); // always drawn, black (adding nothing) by day, so it isn't first built at dusk, in the middle of play
  const spillMat = spill.material;
  return (night: number, t: number, steady: boolean) => {
    const buzz = !steady && night > 0.5 && Math.sin(t * 17) * Math.sin(t * 5.3) > 0.85 ? 0.35 : 1;
    tubes.color.setScalar(NEON_UNLIT + (1 - NEON_UNLIT) * night * buzz);
    glow.color.setScalar(night * buzz);
    spillMat.color.setScalar(night * buzz);
  };
}

// the sign's canvas: either its pale tubes (the glyphs' outlines stroked round, so the letters read as bent tubes), or the glow round
// them with a faint haze on the wall, an ellipse that fades out inside the canvas, so the sign's edges never show
function neonTexture(glow: boolean) {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d')!;
  cv.width = NEON_PX.w;
  cv.height = NEON_PX.h;
  const cx = NEON_PX.w / 2,
    cy = NEON_PX.h / 2;
  c.font = '600 84px "Arial Rounded MT Bold", "Varela Round", "Nunito", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = c.lineCap = 'round';
  if (glow) {
    const haze = c.createRadialGradient(0, 0, 0, 0, 0, cx);
    haze.addColorStop(0, 'rgba(255,95,162,0.22)');
    haze.addColorStop(1, 'rgba(255,95,162,0)');
    c.save();
    c.translate(cx, cy);
    c.scale(1, cy / cx);
    c.fillStyle = haze;
    c.fillRect(-cx, -cx, NEON_PX.w, NEON_PX.w);
    c.restore();
    c.shadowColor = '#ff5fa2';
    c.strokeStyle = 'rgba(255,95,162,0.8)';
    c.shadowBlur = 40;
    c.lineWidth = 9;
    c.strokeText('VERKSTAN', cx, cy + 2);
    c.shadowBlur = 14;
  }
  c.lineWidth = 5; // thick enough to stay letters, not a pink smear, from across the yard
  c.strokeStyle = '#ffe2f0';
  c.strokeText('VERKSTAN', cx, cy + 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// the neon's pink on the ground: brightest at the wall, fading out into the yard and to the sides
function neonSpillTexture() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d')!;
  cv.width = 128;
  cv.height = 64;
  const g = c.createRadialGradient(64, 0, 4, 64, 0, 64);
  g.addColorStop(0, 'rgba(255,95,162,0.35)');
  g.addColorStop(1, 'rgba(255,95,162,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// the gate's leaf, shut: sheets of steel between two rails, each on the ground under it
function leafMesh(groundY: (u: number, v: number) => number) {
  const pieces: THREE.BufferGeometry[] = [],
    n = Math.round((2 * YARD.gateHalf) / FENCE_PANEL_M),
    w = (2 * YARD.gateHalf) / n;
  for (let i = 0; i < n; i++) {
    const u = -YARD.gateHalf + w * (i + 0.5),
      geo = boxGeo([
        [w, LEAF_H_M, 0.05, 0, LEAF_H_M / 2 + 0.05, 0, FENCE_COLOURS[(i * 2) % FENCE_COLOURS.length]!],
        [w, 0.12, 0.1, 0, 0.2, 0, POST],
        [w, 0.12, 0.1, 0, LEAF_H_M, 0, POST],
        [0.1, LEAF_H_M, 0.1, -w / 2 + 0.05, LEAF_H_M / 2, 0, POST],
      ]);
    pieces.push(geo.applyMatrix4(placing(u, groundY(u, LEAF_V_M), LEAF_V_M, 0, 0, 0, 1)));
  }
  const mesh = new THREE.Mesh(bake(pieces), paintMat);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// an orange mark ring on the workshop's floor round the lift's bay, like the one on the yard (render/ground-ring.ts), so you can see where to park to have the car
// mended; inside the lift's posts
function liftRing(ws: Workshop) {
  const geo = new THREE.RingGeometry(LIFT_RING_M - MARK_RING_WIDTH_M, LIFT_RING_M, 40),
    { x, z } = ws.bay,
    { a, bx, cz } = ws.floor;
  geo.rotateX(-Math.PI / 2);
  // each corner on the floor, which slopes (some 8 % along the bay): a flat ring would sink in at one end and float at the other
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, bx * pos.getX(i) + cz * pos.getZ(i) + LIFT_RING_FLOAT_M);
  geo.computeVertexNormals();
  const ring = new THREE.Mesh(geo, markRingMaterial(MARK_COLOUR[MarkPurpose.CARS]));
  ring.position.set(x, a + bx * x + cz * z, z);
  ring.castShadow = ring.receiveShadow = false;
  return ring;
}

/**
 * Plåt-Pelle, as the cast's builder draws him (#game/cast/plat-pelle.ts): arms crossed over his belly, a patch on his
 * cap. Standing at the origin, facing −z, as the yard places him.
 */
export function platPelle(): THREE.Group {
  return pelleRig().group;
}

/** Plåt-Pelle's parts that move: his body turns about his hips, his legs swing, and a sheet of plåt is in his hands as he works. */
interface PelleRig {
  group: THREE.Group;
  walker: CastWalker;
  /** his body, at his hips: it leans, waddles and heaves from there */
  hips: THREE.Group;
  /** his body with his arms uncrossed, while he walks, and the arms that then swing from his shoulders. Each pose's body
   * is a mesh of its own, not a swapped geometry, as the WebGL fallback's ink lines are made once per mesh, from the
   * geometry it has when first seen */
  walking: THREE.Mesh;
  arms: [THREE.Mesh, THREE.Mesh];
  /** his body as he throws, in place of `walker.body` */
  working: THREE.Mesh;
  /** his right arm holding his coffee, in place of the free one, pivoted at the shoulder, and its forearm at the elbow */
  cupArm: THREE.Group;
  cupElbow: THREE.Group;
  cupWrist: THREE.Group;
  /** the sheet he throws, in his cast's frame, so it flies on its own once he lets go */
  sheet: THREE.Mesh;
}

const SHEET_PARTS: BoxPart[] = [
  [0.6, 0.45, 0.02, 0, 0, 0, '#9aa0a3'], // a sheet of galvanised plåt,
  [0.6, 0.04, 0.024, 0, -0.2, 0, '#8a4f2e'], // with a rusty edge
];

// his hand round his mug: the mug a cylinder, the one round thing on the cast, with a rim and a disc of coffee on top. Sides
// of MUG_SIDES are a crease apart under INK_CREASE_DEG, so only its top and bottom edges are inked, not every side
function cupHandGeo() {
  const { hand, mug: m } = PELLE_CUP_ARM,
    top = m.y + m.h / 2,
    cyl = (r: number, h: number, y: number) => new THREE.CylinderGeometry(r, r, h, MUG_SIDES).translate(m.x, y, m.z);
  return mergeGeo([
    ...hand.map(boxPart),
    [cyl(m.r, m.h, m.y), m.body],
    [cyl(m.r + 0.003, 0.012, top - 0.006), m.rim],
    [cyl(m.r - 0.012, 0.004, top + 0.001), m.coffee],
  ]);
}

function pelleRig(): PelleRig {
  const walker = castWalker(PLAT_PELLE),
    { hipY } = PLAT_PELLE.body,
    hips = new THREE.Group(),
    sheet = new THREE.Mesh(
      cached('skroten-sheet', () => boxGeo(SHEET_PARTS)), // cached as the rest of him: the wiki's garage frees none of him
      paintMat,
    );
  const { body: walking, arms: walkingArms } = castPose(PLAT_PELLE_WALKING),
    arms = walkingArms!,
    working = castPose(PLAT_PELLE_WORKING).body;
  // the toon style bakes a mesh's ink the first frame it shows, and rebuilds the shared paint's shaders to read it: baked
  // now, the bodies he walks and throws in come in with their ink, without a hitch
  for (const m of [walking, working, ...arms]) bakeInkEdges(m.geometry, INK_CREASE_DEG);
  hips.position.y = hipY;
  walker.body.position.y = -hipY;
  hips.add(walker.body, walking, working, ...arms); // the arms swing from his shoulders, and lean and waddle with his body
  for (const m of [walking, working]) {
    m.position.y = -hipY;
    m.visible = false;
  }
  for (const a of arms) {
    a.position.y -= hipY;
    a.visible = false;
  }
  // his right arm with his coffee, at the free right arm's shoulder: upper arm, forearm and hand, each turning at its joint,
  // grimed as one where each sits on the arm
  const { shoulderY, x: shoulderX } = PLAT_PELLE_WALKING.body.arms!,
    { elbow, wrist } = PELLE_CUP_ARM,
    [upperGeo, foreGeo] = (['upper', 'forearm'] as const).map(k =>
      cached(`pelle-cup-arm:${k}`, () => boxGeo(PELLE_CUP_ARM[k])),
    ),
    handGeo = cached('pelle-cup-arm:hand', cupHandGeo);
  if (!handGeo.userData.grimed) {
    handGeo.userData.grimed = true;
    const y = shoulderY + elbow.y;
    paintGrimeTogether(
      [
        { geo: upperGeo, at: { x: -shoulderX, y: shoulderY, z: 0 } },
        { geo: foreGeo, at: { x: -shoulderX, y, z: elbow.z } },
        { geo: handGeo, at: { x: -shoulderX, y, z: elbow.z + wrist.z } },
      ],
      PLAT_PELLE.grime,
      PLAT_PELLE.id.length,
    );
    for (const g of [upperGeo, foreGeo, handGeo]) bakeInkEdges(g, INK_CREASE_DEG);
  }
  const cupArm = new THREE.Group(),
    cupElbow = new THREE.Group(),
    cupWrist = new THREE.Group();
  const limb = (geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, paintMat);
    m.castShadow = true;
    m.userData[INK_FLAG] = true;
    return m;
  };
  cupWrist.position.z = wrist.z;
  cupWrist.add(limb(handGeo));
  cupElbow.position.set(0, elbow.y, elbow.z);
  cupElbow.add(limb(foreGeo), cupWrist);
  cupArm.add(limb(upperGeo), cupElbow);
  cupArm.position.set(-shoulderX, shoulderY - hipY, 0);
  cupArm.visible = false;
  hips.add(cupArm);
  walker.root.add(hips, sheet);
  sheet.visible = false;
  sheet.castShadow = true;
  sheet.userData[INK_FLAG] = true;
  return {
    group: platPelleAround(walker.root),
    walker,
    hips,
    walking,
    arms,
    working,
    cupArm,
    cupElbow,
    cupWrist,
    sheet,
  };
}

function platPelleAround(cast: THREE.Group): THREE.Group {
  const owner = new THREE.Group(),
    // a real shadow, unlike the pedestrians: he stands close up, among things that all cast one
    body = cast;
  body.rotation.y = Math.PI; // the cast faces +z
  owner.add(body);
  blob(owner, blobParts.personBlobM, blobParts.personBlobM); // and the blob everyone has
  return owner;
}

const _drawnAt: Pose = { x: 0, z: 0, h: 0 }; // Plåt-Pelle where he is drawn this frame
const _stepAt = { x: 0, z: 0 }; // where he steps this frame: there, or in his hut's door
// the matrix that places a model at (x, y, z), turned about y, then tilted about its length
const _q = new THREE.Quaternion(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _scale = new THREE.Vector3();
function placing(x: number, y: number, z: number, turn = 0, tilt = 0, pitch = 0, squash = 1) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    _q.setFromEuler(_e.set(pitch, turn, tilt)),
    _scale.set(1, squash, 1),
  );
}

// the simple shape a wreck's model falls back to: its kind of car in models.ts
function simpleType(m: YardCarModel) {
  return CIVILIAN_CAR_TYPES.get(m) ?? 'volvo';
}

// a model's paint (white, for the instance colour) with patches of rust and a dirty lower body: rust is the colour the paint is multiplied
// by where a little noise over the model's surface rises above a threshold, so every wreck rusts in the same places but in its own paint
function rusted(paint: THREE.BufferGeometry) {
  const g = paint.clone(),
    pos = g.attributes.position!,
    col = g.attributes.color!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      n = Math.sin(x * 4.1 + Math.sin(z * 3.3)) * Math.sin(z * 3.7 + y * 5.3) * Math.sin(y * 4.9 + x * 2.1 + z * 1.3),
      low = y < 0.6 ? 0.72 : 1; // road dirt along the sills
    if (n > 0.22) col.setXYZ(i, 0.95 * low, 0.5 * low, 0.3 * low);
    else col.setXYZ(i, 0.85 * low, 0.83 * low, 0.8 * low); // faded
  }
  return g;
}

// the yard's asphalt, worn and dirty: specks, patches of dirt and gravel, oil stains and tyre tracks, w × h pixels over the whole yard
function dirtyAsphalt(w: number, h: number) {
  const rnd = makeRnd(77),
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!,
    blot = (x: number, y: number, r: number, colour: string, alpha: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, colour);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = alpha;
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * Math.PI, 0, Math.PI * 2);
      c.fill();
    };
  c.fillStyle = '#4e4c48';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    c.globalAlpha = 0.25 + rnd() * 0.3;
    c.fillStyle = rnd() < 0.5 ? '#3c3a37' : '#66635c';
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  for (let i = 0; i < 70; i++) blot(rnd() * w, rnd() * h, 20 + rnd() * 70, '#6b5a43', 0.35 + rnd() * 0.3); // dirt
  for (let i = 0; i < 25; i++) blot(rnd() * w, rnd() * h, 15 + rnd() * 40, '#7d7566', 0.3); // spilt gravel
  for (let i = 0; i < 45; i++) blot(rnd() * w, rnd() * h, 4 + rnd() * 11, '#1e1d1b', 0.4 + rnd() * 0.25); // oil
  c.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x0 = rnd() * w,
      y0 = rnd() * h,
      x1 = rnd() * w,
      y1 = rnd() * h,
      mx = rnd() * w,
      my = rnd() * h;
    c.globalAlpha = 0.18;
    c.strokeStyle = '#2b2a27';
    c.lineWidth = 5;
    for (const off of [0, 14]) {
      c.beginPath();
      c.moveTo(x0 + off, y0);
      c.quadraticCurveTo(mx + off, my, x1 + off, y1);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// an sRGB colour darkened by k
function shade(hex: string, k: number) {
  return '#' + srgb(hex).multiplyScalar(k).getHexString();
}

// a shipping container, length w along x and width d along z, standing on y = 0: corrugated sides, corner posts and rails, and at +x
// its double doors with their four locking bars
function container(w: number, d: number, colour: string): BoxPart[] {
  const h = CONTAINER_H_M,
    rib = shade(colour, 0.78),
    frame = shade(colour, 0.55),
    steel = '#8c8f90',
    parts: BoxPart[] = [[w - 0.1, h - 0.1, d - 0.1, 0, h / 2, 0, colour]];
  for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.28)
    for (const s of [-1, 1]) parts.push([0.13, h - 0.35, 0.05, x, h / 2, s * (d / 2 - 0.03), rib]);
  for (let x = -w / 2 + 0.4; x < w / 2 - 0.3; x += 0.3) parts.push([0.12, 0.05, d - 0.3, x, h - 0.03, 0, rib]); // the roof's ribs, across it
  for (let y = 0.4; y < h - 0.3; y += 0.35) parts.push([0.05, 0.12, d - 0.3, -w / 2 - 0.01, y, 0, rib]);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) parts.push([0.16, h, 0.16, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08), frame]);
  for (const y of [0.08, h - 0.08]) {
    for (const sz of [-1, 1]) parts.push([w, 0.16, 0.14, 0, y, sz * (d / 2 - 0.07), frame]);
    for (const sx of [-1, 1]) parts.push([0.14, 0.16, d, sx * (w / 2 - 0.07), y, 0, frame]);
  }
  parts.push(
    [0.04, h - 0.3, d - 0.3, w / 2 - 0.01, h / 2, 0, rib],
    [0.05, h - 0.3, 0.03, w / 2 + 0.01, h / 2, 0, frame],
  );
  for (const k of [-0.75, -0.35, 0.35, 0.75]) {
    parts.push([0.05, h - 0.2, 0.05, w / 2 + 0.04, h / 2, (k * d) / 2, steel]);
    parts.push([0.14, 0.05, 0.05, w / 2 + 0.08, 1.2, (k * d) / 2, steel]);
  }
  return parts;
}

// a workshop prop, standing on y = 0, its length along x. The oil drum and the stack of tyres are round, like the yard's tyre stacks
function propGeo(p: WorkshopProp) {
  const { w, h } = PROP_SIZE[p.kind],
    r = w / 2;
  if (p.kind === WorkshopPropKind.DRUM)
    return mergeGeo([
      [new THREE.CylinderGeometry(r, r, h, 16).translate(0, h / 2, 0), '#2d5a8c'], // a blue drum
      [new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.08, 16).translate(0, h * 0.7, 0), '#1f3f63'], // its rolled band
      [new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.02, 12).translate(0, h + 0.01, 0), '#1a1a1a'], // its lid, dark with grime
    ]);
  if (p.kind === WorkshopPropKind.STACK) {
    // four tyres one on another, each with a lighter hub showing at the top and bottom
    const tyre = new THREE.CylinderGeometry(r, r, 0.24, 14),
      hub = new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.25, 12);
    return mergeGeo(
      [0, 1, 2, 3].flatMap(i => [
        [tyre.clone().translate(0, 0.12 + i * 0.25, 0), TYRE] as [THREE.BufferGeometry, string],
        [hub.clone().translate(0, 0.12 + i * 0.25, 0), '#4a4a4f'] as [THREE.BufferGeometry, string],
      ]),
    );
  }
  return boxGeo(propParts(p));
}
function propParts(p: WorkshopProp): BoxPart[] {
  const { w, d, h } = PROP_SIZE[p.kind];
  if (p.kind === WorkshopPropKind.BENCH)
    return [
      [w, 0.06, d, 0, h, 0, '#7a5a3a'],
      [w - 0.1, 0.04, d - 0.1, 0, 0.25, 0, '#5b4a3a'],
      ...[-1, 1].flatMap(sx =>
        [-1, 1].map(sz => [0.07, h, 0.07, sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.08), '#3f4244'] as BoxPart),
      ),
      [0.25, 0.18, 0.15, w / 2 - 0.4, h + 0.12, 0, '#2f4f7f'], // a vice
      [w, 0.9, 0.04, 0, h + 0.75, -d / 2 + 0.02, '#a8a090'], // the tool board on the wall
    ];
  if (p.kind === WorkshopPropKind.SHELF) {
    const parts: BoxPart[] = [];
    for (const sx of [-1, 1]) parts.push([0.06, h, d, sx * (w / 2 - 0.03), h / 2, 0, '#3a6ea5']);
    for (let y = 0.15; y < h; y += 0.5) {
      parts.push([w, 0.04, d, 0, y, 0, '#9a9a92']);
      parts.push([0.5, 0.3, 0.4, -0.6 + ((y * 7) % 1.2), y + 0.17, 0, y % 1 < 0.5 ? '#8a6a3a' : '#7d3a24']); // boxes and cans
    }
    return parts;
  }
  if (p.kind === WorkshopPropKind.RACK) {
    const parts: BoxPart[] = [];
    for (const sx of [-1, 0, 1]) parts.push([0.06, h, d, (sx * (w - 0.06)) / 2, h / 2, 0, '#c8372d']);
    for (const y of [0.2, 1.1]) {
      parts.push([w, 0.05, d, 0, y, 0, '#5a5d5f']);
      for (let x = -w / 2 + 0.35; x < w / 2 - 0.2; x += 0.28) parts.push([0.22, 0.62, 0.62, x, y + 0.34, 0, '#1c1c1c']);
    }
    return parts;
  }
  // a lift post, yellow, with its arm reaching in under the car
  return [
    [w, h, d, 0, h / 2, 0, '#d9b628'],
    [w + 0.2, 0.06, d + 0.2, 0, 0.03, 0, '#3f4244'],
    [0.12, 0.1, 1.2, 0, 0.45, 0, '#3f4244'],
  ];
}

// triangles of flat colour with their own normals, gathered into one geometry
class Surfaces {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly _a = new THREE.Vector3();
  private readonly _b = new THREE.Vector3();
  private readonly _k = new THREE.Color();
  /** A triangle, seen from the side its corners run counter-clockwise; `both` adds its back too. */
  tri(a: number[], b: number[], c: number[], hex: string, both = false) {
    const k = this._k.set(hex).convertSRGBToLinear(), // colour management is off (three-legacy), as in mergeGeo
      n = this._a
        .set(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!)
        .cross(this._b.set(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!))
        .normalize();
    this.pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) {
      this.nor.push(n.x, n.y, n.z);
      this.col.push(k.r, k.g, k.b);
    }
    if (both) this.tri(a, c, b, hex);
  }
  quad(a: number[], b: number[], c: number[], d: number[], hex: string, both = false) {
    this.tri(a, b, c, hex, both);
    this.tri(a, c, d, hex, both);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

type WallT = Workshop['doorWall'];
// a box along wall w from s0 to s1 metres, between heights y0 and y1, `out` metres out from its line and `thick` deep
function wallBox(w: WallT, s0: number, s1: number, y0: number, y1: number, out: number, thick: number, c: string) {
  const s = (s0 + s1) / 2;
  return boxGeo([[s1 - s0, y1 - y0, thick, 0, (y0 + y1) / 2, 0, c]]).applyMatrix4(
    placing(w.x0 + w.ux * s + w.nx * out, 0, w.z0 + w.uz * s + w.nz * out, -Math.atan2(w.uz, w.ux)),
  );
}
const lowestUnder = (p: readonly number[], heightAt: SkrotenMeshDeps['heightAt']) => {
  let lo = Infinity;
  for (let i = 0; i < p.length; i += 2) lo = Math.min(lo, heightAt(p[i]!, p[i + 1]!));
  return lo;
};

// the arrow signs by the road, out on Växjövägen in world coordinates: a board on a post behind it
function signMeshes(heightAt: SkrotenMeshDeps['heightAt'], signs: YardLayout['signs']) {
  const g = new THREE.Group(),
    post = boxGeo([[0.1, 2.6, 0.1, 0, 1.3, 0, '#9a9a92']]),
    posts: THREE.BufferGeometry[] = [];
  for (const s of signs) {
    const y = heightAt(s.x, s.z),
      b = board(2.4, 1, 'SKROTEN', s.facing);
    b.position.set(s.x, y + 2.2, s.z);
    b.rotation.y = s.turn;
    posts.push(
      post.clone().applyMatrix4(placing(s.x - Math.sin(s.turn) * 0.1, y, s.z - Math.cos(s.turn) * 0.1, s.turn)),
    );
    g.add(b);
  }
  const m = new THREE.Mesh(bake(posts), paintMat);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return g;
}

// the workshop in world coordinates, a rectangle with its garage door in the middle of its end towards the road: walls of ribbed steel
// sheet up to a level top, gable ends under a roof whose ridge runs from the door to the back, a door
// beside the garage door, the garage door's opening with its door rolled up inside, and a concrete floor with a ramp down from the door
function hallMeshes(heightAt: SkrotenMeshDeps['heightAt'], ws: Workshop, coarse: boolean) {
  const pieces: THREE.BufferGeometry[] = [],
    p = ws.outline,
    level = (x: number, z: number) => floorLevel(ws, x, z),
    base = lowestUnder(p, heightAt) - 0.5;
  const { doorWall: dw, doorFrom, doorTo } = ws,
    { doorFoot, doorTop, top } = hallLevels(ws), // top: the walls' level top, the eaves
    inX = ws.bay.inX,
    inZ = ws.bay.inZ,
    wide = dw.len,
    deep = Math.max(...ws.walls.filter(w => w !== dw && Math.abs(w.ux * dw.ux + w.uz * dw.uz) < 0.3).map(w => w.len)),
    eaves = top + ROOF_LIFT_M, // the roof's height over the side walls' middle lines
    ridge = eaves + (wide / 2) * ROOF_PITCH,
    half = HALL_WALL_M / 2,
    // a point `s` along the door wall, `d` in from it, at height y
    at = (s: number, d: number, y: number) => [dw.x0 + dw.ux * s + inX * d, y, dw.z0 + dw.uz * s + inZ * d];
  // a door for people beside the garage door, towards the yard's gate
  const pd = ws.peopleDoor,
    pdY = level(dw.x0 + dw.ux * pd, dw.z0 + dw.uz * pd);
  for (const w of ws.walls) {
    const front = w === dw,
      spans: [number, number][] = front
        ? [
            [-half, doorFrom],
            [doorTo, w.len + half],
          ]
        : [[-half, w.len + half]];
    for (const [s0, s1] of spans) pieces.push(wallBox(w, s0, s1, base, top, 0, HALL_WALL_M, STEEL));
    // the plinth, outside the wall, round its corners
    pieces.push(
      wallBox(w, -half - PLINTH_M, w.len + half + PLINTH_M, base, base + 0.75, half + PLINTH_M / 2, PLINTH_M, CONCRETE),
    );
    pieces.push(wallBox(w, -half - 0.1, w.len + half + 0.1, top - 0.2, top, half + 0.05, 0.1, TRIM)); // the trim under the eaves
    // the sheet's ribs, from the plinth to the trim, but over the garage door and round the people's door
    for (let s = RIB_M / 2; s < w.len; s += RIB_M) {
      if (front && s > doorFrom - 0.2 && s < doorTo + 0.2) continue;
      const gaps: [number, number][] = [];
      if (front && Math.abs(s - pd) < 0.65) gaps.push([base, pdY + 2.2]);
      let y0 = base + 0.75;
      for (const [g0, g1] of gaps.sort((a, b) => a[0] - b[0])) {
        if (g0 > y0) pieces.push(wallBox(w, s - 0.03, s + 0.03, y0, g0, half + 0.02, 0.04, RIB));
        y0 = Math.max(y0, g1);
      }
      if (top - 0.2 > y0) pieces.push(wallBox(w, s - 0.03, s + 0.03, y0, top - 0.2, half + 0.02, 0.04, RIB));
    }
  }
  pieces.push(wallBox(dw, doorFrom, doorTo, doorTop, top, 0, HALL_WALL_M, STEEL)); // over the door
  pieces.push(wallBox(dw, doorFrom - 0.15, doorFrom, doorFoot - 0.3, doorTop, 0.05, HALL_WALL_M + 0.12, TRIM)); // its frame
  pieces.push(wallBox(dw, doorTo, doorTo + 0.15, doorFoot - 0.3, doorTop, 0.05, HALL_WALL_M + 0.12, TRIM));
  pieces.push(wallBox(dw, doorFrom - 0.15, doorTo + 0.15, doorTop, doorTop + 0.15, 0.05, HALL_WALL_M + 0.12, TRIM));
  pieces.push(wallBox(dw, doorFrom, doorTo, doorTop - 0.5, doorTop, -0.35, 0.45, '#4a4d50')); // rolled up inside, under the lintel
  pieces.push(wallBox(dw, pd - 0.55, pd + 0.55, pdY - 0.3, pdY + 2.15, half, 0.06, TRIM));
  pieces.push(wallBox(dw, pd - 0.45, pd + 0.45, pdY, pdY + 2.05, half + 0.02, 0.06, '#3c4a5a'));

  // the roof from both eaves up to the ridge, lifted clear of the walls and the trim, and the gable ends on the walls' outer faces; its
  // underside, and the ceiling under it, is what you see from inside
  const sf = new Surfaces(),
    o = ROOF_OVER_M,
    drop = o * ROOF_PITCH;
  sf.quad(
    at(-o, -o, eaves - drop),
    at(wide / 2, -o, ridge),
    at(wide / 2, deep + o, ridge),
    at(-o, deep + o, eaves - drop),
    RUST_ROOF,
    true,
  );
  sf.quad(
    at(wide / 2, -o, ridge),
    at(wide + o, -o, eaves - drop),
    at(wide + o, deep + o, eaves - drop),
    at(wide / 2, deep + o, ridge),
    RUST_ROOF,
    true,
  );
  // the gable ends: up from the walls' top to under the roof's edge at their outer faces, then up to the ridge
  const under = eaves - half * ROOF_PITCH;
  for (const d of [-half, deep + half]) {
    sf.quad(at(-half, d, top), at(wide + half, d, top), at(wide + half, d, under), at(-half, d, under), STEEL, true);
    sf.tri(at(-half, d, under), at(wide + half, d, under), at(wide / 2, d, ridge), STEEL, true);
  }
  sf.quad(at(0, 0, top), at(wide, 0, top), at(wide, deep, top), at(0, deep, top), CEILING, true);
  pieces.push(sf.geometry());
  const m = new THREE.Mesh(bake(pieces), paintMat);
  m.castShadow = m.receiveShadow = true;

  // the even floor (main.ts stands everyone on it), and the ramp down from the door, drawn over the yard's asphalt where they meet
  const fl = new Surfaces(),
    flat: THREE.Vector2[] = [];
  for (let i = 0; i < p.length; i += 2) flat.push(new THREE.Vector2(p[i]!, p[i + 1]!));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const F = (k: number) => [flat[k]!.x, level(flat[k]!.x, flat[k]!.y), flat[k]!.y];
    fl.tri(F(a!), F(b!), F(c!), CONCRETE, true);
  }
  const ramp = (s: number, out: number) => {
    const x = dw.x0 + dw.ux * s + dw.nx * out,
      z = dw.z0 + dw.uz * s + dw.nz * out;
    return [x, (floorAt(ws, x, z, heightAt) ?? heightAt(x, z)) + 0.02, z];
  };
  for (let out = 0; out < RAMP_M - 0.01; out += RAMP_M / 4)
    fl.quad(
      ramp(doorFrom, out),
      ramp(doorTo, out),
      ramp(doorTo, out + RAMP_M / 4),
      ramp(doorFrom, out + RAMP_M / 4),
      CONCRETE,
      true,
    );
  const floor = new THREE.Mesh(fl.geometry(), FLOOR_MAT);
  floor.receiveShadow = true;

  // the VERKSTAN sign over the garage door is the neon one (neonSign)
  const g = new THREE.Group();
  g.add(m, floor);
  // the shade inside, its top just under the ceiling, its sides SHADE_INTO_WALL_M out from the walls' middle: inside their outer faces,
  // so the sun still lights those. Left out on a phone, where nothing here casts a shadow
  if (!coarse) {
    const lowFloor = Math.min(...[0, 2, 4, 6].map(i => level(p[i]!, p[i + 1]!))),
      shadeH = top - 0.02 - (lowFloor - 0.3),
      shade = new THREE.Mesh(
        new THREE.BoxGeometry(wide + 2 * SHADE_INTO_WALL_M, shadeH, deep + 2 * SHADE_INTO_WALL_M),
        SHADE_ONLY,
      ),
      [sx, , sz] = at(wide / 2, deep / 2, 0);
    shade.position.set(sx!, lowFloor - 0.3 + shadeH / 2, sz!);
    shade.rotation.y = -Math.atan2(dw.uz, dw.ux);
    shade.castShadow = true;
    g.add(shade);
  }
  return g;
}

// the model's meshes in one geometry each for its paint (white, for the instance colour) and the rest (its materials' colours)
function flatten(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const body = root.getObjectByName(BODY_NODE),
    paint: THREE.BufferGeometry[] = [],
    rest: THREE.BufferGeometry[] = [],
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    white = col(0xffffff);
  const under = (n: THREE.Object3D, a: THREE.Object3D) => {
    for (let o: THREE.Object3D | null = n; o; o = o.parent) if (o === a) return true;
    return false;
  };
  root.traverse(n => {
    if (!(n instanceof THREE.Mesh)) return;
    const isPaint = !!body && under(n, body) && isPaintedPanel(n.name), // as VehicleVisuals.paint picks it
      src = n.geometry as THREE.BufferGeometry,
      idx = src.index,
      P = src.attributes.position!,
      N = src.attributes.normal,
      count = idx ? idx.count : P.count,
      pos = new Float32Array(count * 3),
      nor = new Float32Array(count * 3),
      col = new Float32Array(count * 3),
      mats = (Array.isArray(n.material) ? n.material : [n.material]) as THREE.MeshStandardMaterial[],
      groups = src.groups.length ? src.groups : [{ start: 0, count, materialIndex: 0 }];
    nm.getNormalMatrix(n.matrixWorld);
    for (let i = 0; i < count; i++) {
      const k = idx ? idx.getX(i) : i; // read through the accessors: the models' attributes are quantized
      v.fromBufferAttribute(P, k)
        .applyMatrix4(n.matrixWorld)
        .toArray(pos, i * 3);
      if (N)
        v.fromBufferAttribute(N, k)
          .applyMatrix3(nm)
          .normalize()
          .toArray(nor, i * 3);
    }
    for (const gr of groups) {
      const c = isPaint ? white : (mats[gr.materialIndex ?? 0]?.color ?? white);
      for (let i = gr.start; i < Math.min(count, gr.start + gr.count); i++) c.toArray(col, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!N) g.computeVertexNormals();
    (isPaint ? paint : rest).push(g);
  });
  return { paint: bake(paint), rest: bake(rest) };
}

// one geometry from coloured, non-indexed pieces with the same attributes
function bake(pieces: THREE.BufferGeometry[]) {
  const names = ['position', 'normal', 'color'] as const,
    out = new THREE.BufferGeometry();
  for (const name of names) {
    const arrays = pieces.map(p => p.attributes[name]!.array as Float32Array),
      all = new Float32Array(arrays.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of arrays) {
      all.set(a, o);
      o += a.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  for (const p of pieces) p.dispose();
  return out;
}

// a rusty board with white lettering on its front (+z), and an arrow under the text when `arrow` is given (1 right, -1 left);
// with `around`, the text is big, with a small handwritten line above it from its left end and a small one below it to its right end
export function board(
  w: number,
  h: number,
  text: string,
  arrow: 1 | -1 | null,
  around?: readonly [above: string, below: string],
) {
  const cv = document.createElement('canvas'),
    px = 64; // canvas pixels per metre
  cv.width = Math.round(w * px);
  cv.height = Math.round(h * px);
  const c = cv.getContext('2d')!,
    W = cv.width,
    H = cv.height;
  c.fillStyle = RUST;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = CREAM;
  c.lineWidth = 4;
  c.strokeRect(5, 5, W - 10, H - 10);
  c.fillStyle = CREAM;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let fontPx = Math.round(H * (arrow ? 0.36 : around ? 0.43 : 0.55));
  c.font = 'bold ' + fontPx + 'px sans-serif';
  const fits = (W - 24) / c.measureText(text).width; // the text is shrunk to fit inside the frame, with a margin
  if (fits < 1) {
    fontPx = Math.floor(fontPx * fits);
    c.font = 'bold ' + fontPx + 'px sans-serif';
  }
  c.fillText(text, W / 2, H * (arrow ? 0.32 : around ? 0.55 : 0.54));
  if (around) {
    const half = c.measureText(text).width / 2, // the small lines keep to the big one's ends
      room = W / 2 + half - 12; // from either end to the far side of the frame, with the big text's margin
    // a small line longer than the room it has, such as longer hours, is shrunk to fit as the big one is
    const fitted = (line: string, px: number, family: string) => {
      c.font = 'bold ' + px + 'px ' + family;
      const fits = room / c.measureText(line).width;
      if (fits < 1) c.font = 'bold ' + Math.floor(px * fits) + 'px ' + family;
    };
    fitted(around[0], Math.round(H * 0.21), HAND_FONT);
    c.textAlign = 'left';
    c.fillText(around[0], W / 2 - half, H * 0.235);
    fitted(around[1], Math.round(H * 0.17), 'sans-serif');
    c.textAlign = 'right';
    c.fillText(around[1], W / 2 + half, H * 0.825);
  }
  if (arrow) {
    const y = H * 0.7,
      half = W * 0.28,
      tip = W / 2 + arrow * half;
    c.lineWidth = H * 0.1;
    c.beginPath();
    c.moveTo(W / 2 - arrow * half, y);
    c.lineTo(tip - arrow * H * 0.12, y);
    c.stroke();
    c.beginPath();
    c.moveTo(tip, y);
    c.lineTo(tip - arrow * H * 0.2, y - H * 0.16);
    c.lineTo(tip - arrow * H * 0.2, y + H * 0.16);
    c.closePath();
    c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  // one material, so one draw call: every face but the front reads the canvas's plain rust corner, outside the frame
  const geo = new THREE.BoxGeometry(w, h, 0.08),
    uv = geo.attributes.uv!,
    FRONT = 4, // BoxGeometry's faces: +x, -x, +y, -y, +z, -z, four corners each
    corner = 1 / Math.max(W, H);
  for (let i = 0; i < uv.count; i++) if (Math.floor(i / 4) !== FRONT) uv.setXY(i, corner, corner);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
  m.castShadow = true;
  return m;
}
