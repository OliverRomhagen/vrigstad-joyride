// Drift effects: sparks at the rear wheels (white, then blue and orange as the turbo charges), a flame while boosting, skid marks,
// tyre smoke.
// Moved from src/game/main.ts (#177); main.ts passes in what the effects read from the rest of the game.
import * as THREE from 'three';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { SMOKE_COLOURS } from '#game/sim/parts/smoke';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
import type { PuffLook, PuffPool } from './puffs';
import { puffsOwed } from './puffs';
import type { Pose } from './smoothing';
import { uploadAlso } from './upload-range';

const SKID_N = 600,
  SKID_STEP_M = 0.6; // skid marks kept (the oldest goes first); length of one mark (m)
const TYRE_SMOKE_PER_S = 14, // puffs a second off each sliding rear wheel
  TYRE_SMOKE_LIFE_S = 1.2, // how long a puff hangs about, ±20 %
  TYRE_SMOKE_SPREAD_MS = 0.4; // up to this fast sideways (m/s), each way
const tyreLook: PuffLook = {
  life: 1,
  rise: 0.5,
  vx: 0,
  vz: 0,
  size: 0.4,
  grow: 1.8,
  alpha: 0.45,
  color: col(0xd8d4c8),
}; // life, vx, vz set per puff
const STOCK_SMOKE = tyreLook.color.clone();
const SMOKE_LOOKS = new Map(Object.entries(SMOKE_COLOURS).map(([id, hex]) => [id, col(hex)])); // by option id; read in the loop, so made once
const SPARK_COLS = [col(0xfff2c0), col(0x4aa8ff), col(0xff8a1f)];
const _sp = new THREE.Vector3(),
  _sq = new THREE.Quaternion(),
  _ss = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0),
  _m = new THREE.Matrix4();

/** A car as the drift effects see it. */
export interface DriftCar {
  x: number;
  z: number;
  h: number;
  type: string;
  wet?: boolean;
  drift: number;
  slip: number;
  charge: number;
  boost: number;
  parts?: CarParts; // the smoke's colour comes from the tyre smoke part (#465)
}

/** What the drift effects read from the rest of the game. */
export interface DriftFxDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  profiles: Record<string, { wz: readonly number[] }>; // by car type; wz[1] is the rear axle (m behind the middle)
  turboAt: readonly number[]; // s of sliding for a blue / an orange spark
  puffs: Pick<PuffPool, 'emit'>; // shared with the bonnet smoke (render/puffs.ts), which main.ts ages once a frame
}

/** The sparks, boost flame, skid marks and tyre smoke of the car the player drives. */
export class DriftFx {
  private readonly g: DriftFxDeps;
  private readonly rnd = makeRnd(4242); // own stream: the flicker rolls every frame
  private readonly sparkMat = new THREE.MeshBasicMaterial({ color: SPARK_COLS[0].clone() });
  private readonly sparks: THREE.Mesh[];
  private readonly flame: THREE.Mesh;
  private readonly skids: THREE.InstancedMesh;
  private readonly skidLast: ({ x: number; z: number } | null)[] = [null, null];
  private skidI = 0;
  private smokeOwed = 0; // puffs owed per wheel, carried between frames

  constructor(g: DriftFxDeps) {
    this.g = g;
    const { scene } = g,
      sparkGeo = new THREE.OctahedronGeometry(0.22);
    this.sparks = [0, 1].map(() => {
      const m = new THREE.Mesh(sparkGeo, this.sparkMat);
      m.visible = false;
      scene.add(m);
      return m;
    });
    this.flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5),
      new THREE.MeshBasicMaterial({ color: col(0xffb347) }),
    );
    this.flame.visible = false;
    scene.add(this.flame);
    this.skids = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.24, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      new THREE.MeshBasicMaterial({
        color: 0x111111,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      }),
      SKID_N,
    );
    this.skids.count = 0;
    this.skids.frustumCulled = false;
    scene.add(this.skids);
  }

  private laySkid(w: number, x: number, z: number) {
    const { skids, skidLast } = this,
      l = skidLast[w];
    if (!l) {
      skidLast[w] = { x, z };
      return;
    }
    const dx = x - l.x,
      dz = z - l.z,
      L = Math.hypot(dx, dz);
    if (L < SKID_STEP_M) return;
    _sp.set(l.x, this.g.groundAt(l.x, l.z) + 0.02, l.z);
    _sq.setFromAxisAngle(_up, Math.atan2(dx, dz));
    _ss.set(1, 1, L);
    skids.setMatrixAt(this.skidI, _m.compose(_sp, _sq, _ss));
    uploadAlso(skids.instanceMatrix, this.skidI * 16, 16); // only the new mark, not all SKID_N
    this.skidI = (this.skidI + 1) % SKID_N;
    skids.count = Math.min(SKID_N, skids.count + 1); // a ring: the oldest mark goes first
    l.x = x;
    l.z = z;
  }

  /**
   * c is the car the player drives, or null on foot; `at` is where it is drawn, between two of the game's steps
   * (render/smoothing.ts), so the sparks and the flame stay on the car rather than up to a step ahead of it. dt: s since the last frame.
   */
  update(dt: number, c: DriftCar | null, at: Readonly<Pose> | null = c) {
    const { groundAt, profiles, turboAt } = this.g,
      { sparks, flame, rnd } = this;
    const on = !!c && !c.wet && (c.drift !== 0 || Math.abs(c.slip) > 0.3),
      back = c ? (c.type === 'traktor' ? 1.5 : (profiles[c.type]?.wz[1] ?? 0)) : 0, // shortcut: a two-wheeler has no profile, so its smoke starts from its middle (#299)
      p = at ?? c;
    const fx = p ? Math.sin(p.h) : 0,
      fz = p ? -Math.cos(p.h) : 0;
    for (let w = 0; w < 2; w++) {
      if (!on || !c) {
        sparks[w].visible = false;
        this.skidLast[w] = null;
        continue;
      }
      const side = w ? 0.8 : -0.8,
        x = p!.x - fx * back - fz * side,
        z = p!.z - fz * back + fx * side;
      this.laySkid(w, x, z);
      const sx = x - fx * 0.45,
        sz = z - fz * 0.45; // just behind the tyre, which would hide it
      const tier = c.charge > turboAt[1] ? 2 : c.charge > turboAt[0] ? 1 : 0,
        sp = sparks[w];
      sp.visible = c.drift !== 0;
      sp.position.set(sx, groundAt(sx, sz) + 0.18, sz);
      sp.scale.setScalar((0.6 + tier * 0.35) * (0.6 + rnd() * 0.8));
      sp.rotation.set(rnd() * 3, rnd() * 3, 0);
      if (!w) this.sparkMat.color.copy(SPARK_COLS[tier]);
    }
    flame.visible = !!c && c.boost > 0;
    if (c && flame.visible) {
      const x = p!.x - fx * (back + 0.95),
        z = p!.z - fz * (back + 0.95);
      flame.position.set(x, groundAt(x, z) + 0.45, z);
      flame.rotation.set(0, -p!.h, 0);
      flame.scale.set(1, 1, 0.7 + rnd() * 0.8);
    } // the cone's tip is local +Z, which -h turns to the car's rear
    // tyre smoke: while the rear wheels slide, puffs off each one, which spread out, rise and fade
    if (!c || c.drift === 0 || c.wet) {
      this.smokeOwed = 0;
      return;
    }
    const n = puffsOwed(this.smokeOwed, dt, TYRE_SMOKE_PER_S);
    this.smokeOwed += dt * TYRE_SMOKE_PER_S - n;
    tyreLook.color = SMOKE_LOOKS.get(c.parts?.[PART_SLOTS.SMOKE] ?? '') ?? STOCK_SMOKE;
    for (let i = 0; i < n; i++)
      for (let w = 0; w < 2; w++) {
        const side = w ? 0.8 : -0.8,
          x = p!.x - fx * back - fz * side,
          z = p!.z - fz * back + fx * side;
        tyreLook.vx = (rnd() * 2 - 1) * TYRE_SMOKE_SPREAD_MS;
        tyreLook.vz = (rnd() * 2 - 1) * TYRE_SMOKE_SPREAD_MS;
        tyreLook.life = TYRE_SMOKE_LIFE_S * (0.8 + rnd() * 0.4);
        this.g.puffs.emit(x, groundAt(x, z) + 0.2, z, tyreLook);
      }
  }
}
