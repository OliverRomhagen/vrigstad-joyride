// Draws Knallen, Dragen and Draugr (?lab=knallen, src/game/knallen-lab.ts): the drafted three (cast/knallen.ts) inked,
// walking on legs drawn apart so they swing (castWalker) and sat at the camp as one mesh each, put where the round and the
// night put them, drawn between the game's steps as the moose are. Dragen by day and Draugr by night are never out
// together: the one turns into the other at the camp.
import * as THREE from 'three';
import {
  DRAGEN,
  DRAGEN_AT_CAMP_SAT,
  DRAGEN_BLOCK,
  DRAUGR,
  FIRE_FLAMES,
  FIREPLACE,
  KNALLEN_CRATE,
  KNALLEN_LANTERN,
  KNALLEN_LANTERN_GLASS,
  KnallenCastId,
  knallen,
  knallenAtCamp,
  LANTERN_ON_GROUND,
} from '#game/cast/knallen';
import {
  CAMP,
  CAMP_H,
  DRAGEN_AT_CAMP,
  type Draugr,
  DraugrState,
  FIRE_AT_CAMP,
  KNALLEN_AT_CAMP,
  KnallenActivity,
  LANTERN_SAFE_M,
  type RoundPose,
} from '#game/knallen-round';
import { col } from '#world/three-legacy';
import { glowDot } from './car-glow';
import { type CastWalker, castMesh, castWalker, swingLegs } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';
import { DraugrDisguise } from './draugr-disguise';
import type { DrawnTree } from './drawn-trees';
import { boxGeo, paintMat } from './models';
import { type Pose, Smoothing } from './smoothing';

const FACE_TURN = Math.PI; // the cast faces +z, and a heading of 0 looks along −z
// Knallen's and Dragen's walk: a 0.7 m step at his pace (WALK_MS in knallen-round.ts), shortening down to 0.6 of it at
// an amble about a stop, and a stride at most a little over that pace's 4.9 rad/s
const ROUND_STRIDE: Readonly<StrideStyle> = {
  strideM: 0.7,
  legSwingRad: 0.35,
  paceMs: 1.1,
  shortestStep: 0.6,
  maxStrideRadS: 6,
};
// Draugr's skulk: hunched forward over his creeping feet, swaying side to side with each step, and dead still when he
// freezes, hunched less, as if listening (rad)
const SKULK_LEAN = 0.16,
  FROZEN_LEAN = 0.07,
  SKULK_SWAY = 0.09,
  SKULK_STRIDE_M = 0.45, // shorter steps than a walk (m)
  SKULK_LEG_SWING_RAD = 0.22, // his creeping legs swing this far either way: short steps
  SETTLE_PER_S = 13; // how fast he eases to his new lean and sway (1/s): most of the way there in about a fifth of a second

// Knallen's lantern at night: its glass lit, a soft warm halo round it and a warm pool of light on the ground round the
// camp, as wide as the safe ring Draugr won't come into. No light in the scene, as the street lamps have none
// (street-lights.ts): the glow is drawn, added over what's under it, and costs no shader on anything else.
const LANTERN_WARM = col('#ffb066'), // a kerosene flame, warmer and softer than the street lamps' sodium
  HALO_M = 1.3, // the halo's width (m)
  POOL_STRENGTH = 0.38, // how strongly the pool adds to the ground at its middle: a warm floor, not a spotlight
  POOL_GRID = 12, // the pool's squares a side, draped over the ground
  POOL_LIFT_M = 0.05; // over the ground (m)
// the camp fire at night: a flicker of its flames' height and its glow, from two slow waves (no randomness: render
// only), and its glow's width (m)
const FIRE_WARM = col('#ff9a4a'),
  FIRE_HALO_M = 2.2,
  FLICKER = 0.18,
  FLICKER_RAD_PER_S = 12.6; // how fast the first wave runs

/** The scene names of what's drawn beside the three: their seats at the camp, the fire and the lantern's pool. */
export const KnallenPropName = {
  KNALLEN_SAT: 'knallen-sat',
  DRAGEN_SAT: 'dragen-sat',
  FIRE: 'knallen-fire',
  LANTERN_POOL: 'knallen-lantern-pool',
} as const;

/** What drawing the three needs. */
export interface KnallenMeshDeps {
  scene: THREE.Scene;
  /** for the lantern's soft glow, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
  pose: Readonly<RoundPose>;
  draugr: Readonly<Draugr>;
  /** the game's time as this frame draws it (s), so the flicker and Draugr's lean run by time, not by frames */
  now(): number;
  /** every tree drawn, for the one Draugr stands as (draugr-disguise.ts) */
  trees: readonly DrawnTree[];
  /** whether the player asked for less motion: his turning back from a tree is then a cut */
  calmMotion: { readonly matches: boolean };
}

const _at: Pose = { x: 0, z: 0, h: 0 };
const _pop = { y: 1, xz: 1 };
/** The two who walk the round by day, their legs swung by `walk`. */
type Walking = typeof KnallenCastId.KNALLEN | typeof KnallenCastId.DRAGEN;

/** The three meshes, made once. */
export class KnallenMeshes {
  private readonly g: KnallenMeshDeps;
  private readonly smoothing = new Smoothing();
  private readonly walkers: Record<KnallenCastId, CastWalker>; // the three standing, their legs apart so they swing
  private readonly meshes: Record<KnallenCastId, THREE.Group>; // and each one's root, turned, leant and lowered as their legs swing
  private readonly posed: readonly Readonly<Pose>[]; // the three smoothed, made once: the round and Draugr keep their objects
  private readonly lantern = new THREE.Group(); // at Knallen's feet as he sits by the fire, lit, at night
  private readonly knallenSat: THREE.Mesh; // the two sat at the camp: Knallen on his crate,
  private readonly dragenSat: THREE.Mesh; // and Dragen on his block, in the morning; at night the block is empty
  private readonly fire = new THREE.Group(); // the flames and their glow, lit at night
  private flicker = 0;
  private readonly pool: THREE.Mesh; // the lantern's light on the ground round the camp
  private lean = FROZEN_LEAN; // Draugr's lean and sway as drawn, easing to what his creeping wants (rad)
  private sway = 0;
  private skulkSwing = 0; // his legs' swing as drawn (rad), easing as his sway does, so a freeze stops them softly
  private readonly strideById: Record<Walking, CastStride>; // Knallen's and Dragen's, easing to standing when a walk ends
  private lastS = -1; // the game's time the last frame was drawn at (s); −1 before the first, which moves nothing
  // whether a frame has drawn them yet: everything is shown on the first, by day too, so the ink pass bakes their edges and
  // rebuilds the shared shaders then, at load, and not as a hitch at dusk (toon-style.ts)
  private drawnOnce = false;
  private readonly disguise: DraugrDisguise;

  constructor(g: KnallenMeshDeps) {
    this.g = g;
    this.posed = [g.pose, g.pose.dragen, g.draugr];
    this.walkers = {
      [KnallenCastId.KNALLEN]: castWalker(knallen()),
      [KnallenCastId.DRAGEN]: castWalker(DRAGEN),
      [KnallenCastId.DRAUGR]: castWalker(DRAUGR),
    };
    this.strideById = {
      [KnallenCastId.KNALLEN]: new CastStride(this.walkers[KnallenCastId.KNALLEN], ROUND_STRIDE),
      [KnallenCastId.DRAGEN]: new CastStride(this.walkers[KnallenCastId.DRAGEN], ROUND_STRIDE),
    };
    this.meshes = {
      [KnallenCastId.KNALLEN]: this.walkers[KnallenCastId.KNALLEN].root,
      [KnallenCastId.DRAGEN]: this.walkers[KnallenCastId.DRAGEN].root,
      [KnallenCastId.DRAUGR]: this.walkers[KnallenCastId.DRAUGR].root,
    };
    for (const [id, m] of Object.entries(this.meshes)) {
      m.name = id;
      m.rotation.order = 'YXZ'; // turned first, then leant and swayed about his own axes
      g.scene.add(m);
    }
    const glow = glowDot(g.doc),
      glass = new THREE.Mesh(
        boxGeo([KNALLEN_LANTERN_GLASS]),
        new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      ),
      halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glow,
          color: LANTERN_WARM,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
          fog: false, // an added glow fogged adds the fog's colour: a pale disc seen from far off
        }),
      );
    halo.position.set(KNALLEN_LANTERN_GLASS[3], KNALLEN_LANTERN_GLASS[4], KNALLEN_LANTERN_GLASS[5]);
    halo.scale.setScalar(HALO_M);
    this.lantern.add(new THREE.Mesh(boxGeo(KNALLEN_LANTERN), paintMat), glass, halo);
    this.lantern.position.set(LANTERN_ON_GROUND.x, LANTERN_ON_GROUND.y, LANTERN_ON_GROUND.z);
    this.knallenSat = castMesh(knallenAtCamp());
    this.knallenSat.name = KnallenPropName.KNALLEN_SAT;
    this.knallenSat.add(this.lantern);
    this.dragenSat = castMesh(DRAGEN_AT_CAMP_SAT);
    this.dragenSat.name = KnallenPropName.DRAGEN_SAT;
    g.scene.add(this.knallenSat, this.dragenSat);
    // the camp, there all day: the crate, the block and the fireplace, turned to face the village
    for (const [parts, at] of [
      [KNALLEN_CRATE, KNALLEN_AT_CAMP],
      [DRAGEN_BLOCK, DRAGEN_AT_CAMP],
      [FIREPLACE, FIRE_AT_CAMP],
    ] as const) {
      const prop = new THREE.Mesh(boxGeo([...parts]), paintMat);
      prop.position.set(at.x, g.groundAt(at.x, at.z), at.z);
      prop.rotation.y = FACE_TURN - CAMP_H;
      prop.castShadow = true;
      g.scene.add(prop);
    }
    const fireHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: FIRE_WARM,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false, // as the lantern's
      }),
    );
    fireHalo.position.y = 0.3;
    fireHalo.scale.setScalar(FIRE_HALO_M);
    this.fire.add(
      new THREE.Mesh(boxGeo(FIRE_FLAMES), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
      fireHalo,
    );
    this.fire.position.set(FIRE_AT_CAMP.x, g.groundAt(FIRE_AT_CAMP.x, FIRE_AT_CAMP.z), FIRE_AT_CAMP.z);
    this.fire.rotation.y = FACE_TURN - CAMP_H;
    this.fire.name = KnallenPropName.FIRE;
    g.scene.add(this.fire);
    this.disguise = new DraugrDisguise({
      scene: g.scene,
      trees: g.trees,
      groundAt: g.groundAt,
      calmMotion: g.calmMotion,
    });
    this.pool = poolAt(CAMP, g.groundAt, glow);
    this.pool.visible = false;
    g.scene.add(this.pool);
  }

  /** Before each of the game's steps, so they are drawn between where a step starts and where it leaves them. */
  remember = () => this.smoothing.remember(this.posed);

  /** Each frame: `alpha` (0 to 1) of the way through the step after their last. */
  draw = (alpha: number) => {
    const { pose, draugr } = this.g,
      atCamp = pose.activity === KnallenActivity.CAMP,
      all = !this.drawnOnce, // the first frame shows everything (drawnOnce)
      out = draugr.state !== DraugrState.AWAY && draugr.state !== DraugrState.GONE,
      t = this.g.now(),
      dt = this.lastS < 0 ? 0 : Math.max(0, t - this.lastS);
    this.lastS = t;
    this.drawnOnce = true;
    this.walk(KnallenCastId.KNALLEN, pose, alpha, dt);
    this.walk(KnallenCastId.DRAGEN, pose.dragen, alpha, dt);
    this.place(this.knallenSat, pose, alpha);
    this.place(this.dragenSat, pose.dragen, alpha);
    this.meshes[KnallenCastId.KNALLEN].visible = all || !atCamp;
    this.knallenSat.visible = all || atCamp;
    this.meshes[KnallenCastId.DRAGEN].visible = all || (!atCamp && !pose.night);
    this.dragenSat.visible = all || (atCamp && !pose.night);
    this.lantern.visible = this.pool.visible = this.fire.visible = all || pose.night;
    if (this.fire.visible) this.flickerFire(dt);
    const bolt = draugr.state === DraugrState.STARTLE; // walked at: the tree turns back into him; any other way, a cut
    this.disguise.draw(out ? draugr.disguise : -1, draugr.x, draugr.z, draugr.h, dt, bolt);
    this.meshes[KnallenCastId.DRAUGR].visible = all || (out && this.disguise.himself);
    if (out || all) this.skulk(alpha, dt);
  };

  // Draugr where he is, hunched and swaying as he creeps, still when he freezes
  private skulk(alpha: number, dt: number) {
    const { draugr } = this.g,
      m = this.meshes[KnallenCastId.DRAUGR],
      moving = draugr.speed > 0,
      stride = (draugr.walked / SKULK_STRIDE_M) * Math.PI;
    this.smoothing.between(draugr, alpha, _at);
    const settle = 1 - Math.exp(-dt * SETTLE_PER_S); // the share of the way there this frame, the same at any frame rate
    this.lean += ((moving ? SKULK_LEAN : FROZEN_LEAN) - this.lean) * settle;
    // rolled onto each leg as it passes under him, a quarter step after it's furthest out
    this.sway += ((moving ? Math.cos(stride) * SKULK_SWAY : 0) - this.sway) * settle;
    this.skulkSwing += ((moving ? Math.sin(stride) * SKULK_LEG_SWING_RAD : 0) - this.skulkSwing) * settle;
    const drop = swingLegs(this.walkers[KnallenCastId.DRAUGR], this.skulkSwing);
    m.position.set(_at.x, this.g.groundAt(_at.x, _at.z) - drop, _at.z);
    m.rotation.set(this.lean, FACE_TURN - _at.h, this.sway);
    this.disguise.popScale(_pop); // popping up out of a tree he was, stretched, and settling
    m.scale.set(_pop.xz, _pop.y, _pop.xz);
  }

  // the fire's flames rising and falling, and its glow with them
  private flickerFire(dt: number) {
    this.flicker += dt * FLICKER_RAD_PER_S;
    const t = this.flicker,
      f = 1 + FLICKER * Math.sin(t) * Math.sin(t * 0.37 + 1.3),
      flames = this.fire.children[0],
      halo = this.fire.children[1];
    flames.scale.set(1, f, 1);
    halo.scale.setScalar(FIRE_HALO_M * (0.9 + 0.1 * f));
  }

  // Knallen or Dragen where `p` is drawn this frame, their legs swinging by how far that has moved them (cast-stride.ts),
  // Dragen's coming round to Knallen's side and his ambles about a stop included
  private walk(id: Walking, p: Readonly<Pose>, alpha: number, dt: number) {
    const m = this.meshes[id];
    this.smoothing.between(p, alpha, _at);
    const drop = this.strideById[id].step(_at, dt);
    m.position.set(_at.x, this.g.groundAt(_at.x, _at.z) - drop, _at.z);
    m.rotation.y = FACE_TURN - _at.h;
  }

  // `m`, still, where `p` is drawn this frame
  private place(m: THREE.Object3D, p: Readonly<Pose>, alpha: number) {
    this.smoothing.between(p, alpha, _at);
    m.position.set(_at.x, this.g.groundAt(_at.x, _at.z), _at.z);
    m.rotation.y = FACE_TURN - _at.h;
  }
}

// the lantern's warm pool on the ground at `at`, draped over it: the camp is where Knallen is at night, so it's built once
function poolAt(at: { x: number; z: number }, groundAt: (x: number, z: number) => number, glow: THREE.Texture) {
  const size = 2 * LANTERN_SAFE_M,
    geo = new THREE.PlaneGeometry(size, size, POOL_GRID, POOL_GRID).rotateX(-Math.PI / 2),
    pos = geo.attributes.position,
    y0 = groundAt(at.x, at.z);
  for (let i = 0; i < pos.count; i++) pos.setY(i, groundAt(at.x + pos.getX(i), at.z + pos.getZ(i)) - y0 + POOL_LIFT_M);
  geo.computeBoundingSphere();
  const pool = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      map: glow,
      color: LANTERN_WARM.clone().multiplyScalar(POOL_STRENGTH),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false, // as the halo's
      polygonOffset: true, // in front of the ground it lies on
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  pool.position.set(at.x, y0, at.z);
  pool.name = KnallenPropName.LANTERN_POOL;
  return pool;
}
