// Drift effects: sparks out of the rear tyres (white, then blue and orange as the turbo charges), fire out of the exhaust
// while boosting and fireballs as the turbo steps up, skid marks, tyre smoke. The sparks and the fire are cel-shaded, in
// drift-sparks.ts and drift-flame.ts (#2788).
// Moved from src/game/main.ts (#177); main.ts passes in what the effects read from the rest of the game.
import * as THREE from 'three';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { SMOKE_COLOURS } from '#game/sim/parts/smoke';
import { VEHICLE_SPECS, type VehicleSpec } from '#game/sim/vehicle-spec';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
import { DriftFlame, type Exhaust } from './drift-flame';
import { GlowLook } from './drift-look';
import { DriftSparks, type SparkTyre } from './drift-sparks';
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
const EXHAUST_IN_M = 0.12, // the fire's root this far inside the rear bumper, so it comes out of the car
  EXHAUST_Y_M = 0.3,
  EXHAUST_SIDE = 0.25, // the pipe this share of the car's width right of its middle
  SPIT_PER_TIER = 3; // fireballs the exhaust spits as the turbo steps up, and one more each step
// a rear tyre moving at least this fast (m/s) throws its sparks against its own way, not the car's line of travel: in a
// donut the rear swings round far faster than the car goes, and the car's way would throw them under it. A tyre that
// moved more than TYRE_JUMP_M in a frame was moved there (a teleport, a new car), and keeps to the car's way
const TYRE_OWN_WAY_MS = 1,
  TYRE_JUMP_M = 3;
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
  T: Pick<VehicleSpec, 'widthM' | 'lengthM' | 'bodyAheadM'>; // its size: where its rear tyres and bumper are
  wet?: boolean;
  vh?: number; // its line of travel (rad), which in a slide differs from where its nose points (cars.ts)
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
  doc: Pick<Document, 'createElement'>; // for the sparks' flash and the glow, drawn once on canvases
  dark(): number; // how dark it is, 0 by day to 1 at night: the glow shows most in the dark
}

/** The sparks, boost fire, skid marks and tyre smoke of the car the player drives. */
export class DriftFx {
  private readonly g: DriftFxDeps;
  private readonly rnd = makeRnd(4242); // own stream: the smoke rolls every frame
  private readonly sparks: DriftSparks;
  private readonly flame: DriftFlame;
  private readonly tyres: SparkTyre[] = [0, 1].map(() => ({ x: 0, z: 0, y: 0, backX: 0, backZ: 0, outX: 0, outZ: 0 }));
  private readonly exhaust: Exhaust = { x: 0, y: 0, z: 0, h: 0, ground: 0 };
  // where each rear tyre was drawn the frame before, to tell the way it moves; has: whether it was drawn at all
  private readonly tyreWas = [0, 1].map(() => ({ x: 0, z: 0, has: false }));
  private timeS = 0; // the effects' own clock (s), which the fire's and the sparks' steps count
  private tierWas = 0; // the turbo's step last frame: the exhaust spits as it steps up
  private boostWas = false;
  private burstS = 0; // how long the boost has burned (s)
  private warmed = false; // whether the first frame has drawn the sparks and the fire once, unseen (drift-look.ts WARM_AT)
  private readonly skids: THREE.InstancedMesh;
  private readonly skidLast: ({ x: number; z: number } | null)[] = [null, null];
  private skidI = 0;
  private smokeOwed = 0; // puffs owed per wheel, carried between frames

  constructor(g: DriftFxDeps) {
    this.g = g;
    const { scene } = g,
      glow = new GlowLook(g.doc);
    this.sparks = new DriftSparks(scene, g.doc, glow);
    this.flame = new DriftFlame(scene, glow);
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

  /** What the test hook reads: the spark blades drawn and whether the fire burns, this frame. */
  get report() {
    return { blades: this.sparks.bladesDrawn, burning: this.flame.burning };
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
    const { groundAt, profiles, turboAt } = this.g;
    this.timeS += dt;
    const on = !!c && !c.wet && (c.drift !== 0 || Math.abs(c.slip) > 0.3),
      profile = c ? profiles[c.type] : undefined,
      back = c ? (c.type === 'traktor' ? 1.5 : (profile?.wz[1] ?? 0)) : 0, // shortcut: a two-wheeler has no profile, so its smoke starts from its middle (#299)
      p = at ?? c;
    const fx = p ? Math.sin(p.h) : 0,
      fz = p ? -Math.cos(p.h) : 0;
    for (let w = 0; w < 2; w++) {
      if (!on || !c) {
        this.skidLast[w] = null;
        continue;
      }
      const side = w ? 0.8 : -0.8,
        x = p!.x - fx * back - fz * side,
        z = p!.z - fz * back + fx * side;
      this.laySkid(w, x, z);
    }
    const tier = c && c.drift !== 0 ? (c.charge > turboAt[1] ? 2 : c.charge > turboAt[0] ? 1 : 0) : 0,
      sliding = on && !!c && c.drift !== 0;
    if (c && p) {
      // the line of travel as drawn: the drawn heading turned by the slide's angle, which the step's pose doesn't carry
      const vh = p.h + ((c.vh ?? c.h) - c.h),
        bx = -Math.sin(vh),
        bz = Math.cos(vh),
        // the motocross has no profile: both its sprays come off its one rear wheel
        bike = c.type === 'crosser',
        half = bike ? 0 : c.T.widthM / 2,
        axle = bike ? VEHICLE_SPECS.crosser.handling.rearAxleM : back;
      for (let w = 0; w < 2; w++) {
        const t = this.tyres[w],
          out = w ? 1 : -1; // the right tyre's side is the car's right: (-fz, fx)
        t.x = p.x - fx * axle - fz * out * half;
        t.z = p.z - fz * axle + fx * out * half;
        t.y = groundAt(t.x, t.z);
        t.backX = bx;
        t.backZ = bz;
        const was = this.tyreWas[w],
          mx = t.x - was.x,
          mz = t.z - was.z,
          moved = Math.hypot(mx, mz);
        if (was.has && dt > 0 && moved / dt >= TYRE_OWN_WAY_MS && moved < TYRE_JUMP_M) {
          t.backX = -mx / moved; // against the tyre's own way
          t.backZ = -mz / moved;
        }
        was.x = t.x;
        was.z = t.z;
        was.has = true;
        t.outX = -fz * out;
        t.outZ = fx * out;
      }
      const rear = c.T.lengthM / 2 - (c.T.bodyAheadM ?? 0),
        e = this.exhaust,
        pipe = bike ? 0 : c.T.widthM * EXHAUST_SIDE;
      e.x = p.x - fx * (rear - EXHAUST_IN_M) - fz * pipe;
      e.z = p.z - fz * (rear - EXHAUST_IN_M) + fx * pipe;
      e.ground = groundAt(e.x, e.z);
      e.y = e.ground + EXHAUST_Y_M;
      e.h = p.h;
    } else for (const was of this.tyreWas) was.has = false; // out of the car: the next one's tyres start afresh
    // the exhaust spits fireballs as the turbo steps up, and its biggest when the boost fires
    if (c && sliding && tier > this.tierWas) this.flame.spit(SPIT_PER_TIER + tier, tier, this.exhaust);
    this.tierWas = sliding ? tier : 0;
    const boosting = !!c && c.boost > 0;
    if (boosting && !this.boostWas) {
      this.burstS = 0;
      this.flame.fire(this.exhaust);
    }
    this.boostWas = boosting;
    this.burstS += dt;
    const dark = this.g.dark();
    this.sparks.update(dt, this.timeS, sliding, tier, this.tyres, dark);
    this.flame.update(dt, this.timeS, boosting ? this.exhaust : null, this.burstS, dark, this.exhaust);
    if (!this.warmed) {
      this.warmed = true;
      this.sparks.warm();
      this.flame.warm();
    }
    // tyre smoke: while the rear wheels slide, puffs off each one, which spread out, rise and fade
    if (!c || c.drift === 0 || c.wet) {
      this.smokeOwed = 0;
      return;
    }
    const { rnd } = this,
      n = puffsOwed(this.smokeOwed, dt, TYRE_SMOKE_PER_S);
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
