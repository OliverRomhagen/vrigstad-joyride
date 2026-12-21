// Draws Knallen, Dragen and Draugr (?lab=knallen, src/game/knallen-lab.ts): the drafted three (cast/knallen.ts) as one
// inked mesh each, put where the round and the night put them, drawn between the game's steps as the moose are. Dragen by
// day and Draugr by night are never out together: the one turns into the other at the camp.
import * as THREE from 'three';
import { DRAGEN, DRAUGR, KNALLEN_LANTERN, KNALLEN_LANTERN_GLASS, KnallenCastId, knallen } from '#game/cast/knallen';
import { CAMP, type Draugr, DraugrState, KnallenActivity, LANTERN_SAFE_M, type RoundPose } from '#game/knallen-round';
import { col } from '#world/three-legacy';
import { glowDot } from './car-glow';
import { castMesh } from './cast-mesh';
import { boxGeo, paintMat } from './models';
import { type Pose, Smoothing } from './smoothing';

const FACE_TURN = Math.PI; // the cast faces +z, and a heading of 0 looks along −z
const BOB_M = 0.04, // how far each step lifts them (m)
  STRIDE_M = 0.7; // a step's length (m): two bobs a stride
// Draugr's skulk: hunched forward over his creeping feet, swaying side to side with each step, and dead still when he
// freezes, hunched less, as if listening (rad)
const SKULK_LEAN = 0.16,
  FROZEN_LEAN = 0.07,
  SKULK_SWAY = 0.09,
  SKULK_STRIDE_M = 0.45, // shorter steps than a walk (m)
  SKULK_BOB_M = 0.02,
  SETTLE = 0.2; // the share of the way to his new lean and sway he moves each frame: settled in about a fifth of a second

// Knallen's lantern at night: its glass lit, a soft warm halo round it and a warm pool of light on the ground round the
// camp, as wide as the safe ring Draugr won't come into. No light in the scene, as the street lamps have none
// (street-lights.ts): the glow is drawn, added over what's under it, and costs no shader on anything else.
const LANTERN_WARM = col('#ffb066'), // a kerosene flame, warmer and softer than the street lamps' sodium
  HALO_M = 1.3, // the halo's width (m)
  POOL_STRENGTH = 0.38, // how strongly the pool adds to the ground at its middle: a warm floor, not a spotlight
  POOL_GRID = 12, // the pool's squares a side, draped over the ground
  POOL_LIFT_M = 0.05; // over the ground (m)

/** What drawing the three needs. */
export interface KnallenMeshDeps {
  scene: THREE.Scene;
  /** for the lantern's soft glow, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
  pose: Readonly<RoundPose>;
  draugr: Readonly<Draugr>;
}

const _at: Pose = { x: 0, z: 0, h: 0 };

/** The three meshes, made once. */
export class KnallenMeshes {
  private readonly g: KnallenMeshDeps;
  private readonly smoothing = new Smoothing();
  private readonly meshes: Record<KnallenCastId, THREE.Mesh>;
  private readonly posed: readonly Readonly<Pose>[]; // the three smoothed, made once: the round and Draugr keep their objects
  private readonly lantern = new THREE.Group(); // in Knallen's hand, lit, at night
  private readonly pool: THREE.Mesh; // the lantern's light on the ground round the camp
  private lean = FROZEN_LEAN; // Draugr's lean and sway as drawn, easing to what his creeping wants (rad)
  private sway = 0;
  // whether a frame has drawn the lantern yet: it's shown on the first, by day too, so the ink pass bakes its edges and
  // rebuilds the shared shaders then, at load, and not as a hitch at dusk (toon-style.ts)
  private lanternDrawn = false;

  constructor(g: KnallenMeshDeps) {
    this.g = g;
    this.posed = [g.pose, g.pose.dragen, g.draugr];
    this.meshes = {
      [KnallenCastId.KNALLEN]: castMesh(knallen()),
      [KnallenCastId.DRAGEN]: castMesh(DRAGEN),
      [KnallenCastId.DRAUGR]: castMesh(DRAUGR),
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
    this.lantern.visible = false;
    this.meshes[KnallenCastId.KNALLEN].add(this.lantern);
    this.pool = poolAt(CAMP, g.groundAt, glow);
    this.pool.visible = false;
    g.scene.add(this.pool);
  }

  /** Before each of the game's steps, so they are drawn between where a step starts and where it leaves them. */
  remember = () => this.smoothing.remember(this.posed);

  /** Each frame: `alpha` (0 to 1) of the way through the step after their last. */
  draw = (alpha: number) => {
    const { pose, draugr } = this.g,
      walking = pose.activity === KnallenActivity.WALK;
    this.place(KnallenCastId.KNALLEN, pose, alpha, walking ? pose.walked : 0);
    this.place(KnallenCastId.DRAGEN, pose.dragen, alpha, walking ? pose.walked : 0);
    this.meshes[KnallenCastId.DRAGEN].visible = !pose.night;
    this.lantern.visible = this.pool.visible = pose.night || !this.lanternDrawn;
    this.lanternDrawn = true;
    const out = draugr.state !== DraugrState.AWAY;
    this.meshes[KnallenCastId.DRAUGR].visible = out;
    if (out) this.skulk(alpha);
  };

  // Draugr where he is, hunched and swaying as he creeps, still when he freezes
  private skulk(alpha: number) {
    const { draugr } = this.g,
      m = this.meshes[KnallenCastId.DRAUGR],
      moving = draugr.speed > 0,
      stride = (draugr.walked / SKULK_STRIDE_M) * Math.PI;
    this.smoothing.between(draugr, alpha, _at);
    m.position.set(
      _at.x,
      this.g.groundAt(_at.x, _at.z) + (moving ? Math.abs(Math.sin(stride)) * SKULK_BOB_M : 0),
      _at.z,
    );
    this.lean += ((moving ? SKULK_LEAN : FROZEN_LEAN) - this.lean) * SETTLE;
    this.sway += ((moving ? Math.sin(stride) * SKULK_SWAY : 0) - this.sway) * SETTLE;
    m.rotation.set(this.lean, FACE_TURN - _at.h, this.sway);
  }

  // mesh `id` where `p` is drawn this frame, bobbing with each step while `walked` runs on
  private place(id: KnallenCastId, p: Readonly<Pose>, alpha: number, walked: number) {
    const m = this.meshes[id];
    this.smoothing.between(p, alpha, _at);
    const bob = walked ? Math.abs(Math.sin((walked / STRIDE_M) * Math.PI)) * BOB_M : 0;
    m.position.set(_at.x, this.g.groundAt(_at.x, _at.z) + bob, _at.z);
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
  pool.name = 'knallen-lantern-pool';
  return pool;
}
