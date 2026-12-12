// Drift effects: sparks at the rear wheels (white, then blue and orange as the turbo charges), a flame while boosting, skid marks.
// Moved from src/game/main.ts (#177); main.ts passes in what the effects read from the rest of the game.
import * as THREE from 'three';
import { makeRnd } from '../../world/random';
import { col } from '../../world/three-legacy';
import type { Pose } from './smoothing';

const SKID_N = 600,
  SKID_STEP_M = 0.6; // skid marks kept (the oldest goes first); length of one mark (m)
const SMOKE_N = 48, // puffs in the pool (the oldest goes first)
  SMOKE_LIFE_S = 1.2, // how long a puff hangs about (s)
  SMOKE_RATE = 0.35; // chance per frame, per rear wheel, while sliding: a frame-rate-bound knob, fine for a puff stream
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
}

/** What the drift effects read from the rest of the game. */
export interface DriftFxDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  profiles: Record<string, { wz: readonly number[] }>; // by car type; wz[1] is the rear axle (m behind the middle)
  turboAt: readonly number[]; // s of sliding for a blue / an orange spark
}

// a soft white disc for the tyre smoke
function smokeTexture() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d')!;
  cv.width = cv.height = 64;
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

/** One tyre-smoke puff: where and when it started, and how it drifts from there. */
interface Puff {
  sprite: THREE.Sprite;
  t0: number; // s when it started
  life: number; // s
  x0: number;
  y0: number;
  z0: number;
  vx: number; // m/s
  vz: number;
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
  private readonly smoke: Puff[] = [];
  private smokeI = 0;

  constructor(g: DriftFxDeps) {
    this.g = g;
    const { scene } = g,
      sparkGeo = new THREE.OctahedronGeometry(0.22),
      puffTex = smokeTexture();
    for (let i = 0; i < SMOKE_N; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puffTex,
          color: col(0xd8d4c8),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      sprite.visible = false;
      scene.add(sprite);
      this.smoke.push({ sprite, t0: 0, life: 1, x0: 0, y0: 0, z0: 0, vx: 0, vz: 0 });
    }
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
    this.skidI = (this.skidI + 1) % SKID_N;
    skids.count = Math.min(SKID_N, skids.count + 1); // a ring: the oldest mark goes first
    skids.instanceMatrix.needsUpdate = true;
    l.x = x;
    l.z = z;
  }

  /**
   * c is the car the player drives, or null on foot; `at` is where it is drawn, between two of the game's steps
   * (render/smoothing.ts), so the sparks and the flame stay on the car rather than up to a step ahead of it.
   */
  update(c: DriftCar | null, at: Readonly<Pose> | null = c) {
    const { groundAt, profiles, turboAt } = this.g,
      { sparks, flame, rnd } = this;
    const on = !!c && !c.wet && (c.drift !== 0 || Math.abs(c.slip) > 0.3),
      back = c ? (c.type === 'traktor' ? 1.5 : profiles[c.type].wz[1]) : 0,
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
    // tyre smoke: while the rear wheels are sliding, a few puffs off each one, which spread out, rise and fade
    if (c && c.drift !== 0 && !c.wet)
      for (let w = 0; w < 2; w++) if (rnd() < SMOKE_RATE) this.puff(w ? 0.8 : -0.8, p!, back, fx, fz);
    this.moveSmoke(performance.now() / 1000);
  }

  private puff(side: number, p: Readonly<Pose>, back: number, fx: number, fz: number) {
    const puff = this.smoke[this.smokeI];
    this.smokeI = (this.smokeI + 1) % SMOKE_N;
    puff.x0 = p.x - fx * back - fz * side;
    puff.z0 = p.z - fz * back + fx * side;
    puff.y0 = this.g.groundAt(puff.x0, puff.z0) + 0.2;
    puff.vx = (this.rnd() - 0.5) * 0.8;
    puff.vz = (this.rnd() - 0.5) * 0.8;
    puff.t0 = performance.now() / 1000;
    puff.life = SMOKE_LIFE_S * (0.8 + this.rnd() * 0.4);
    puff.sprite.visible = true;
  }

  private moveSmoke(now: number) {
    for (const puff of this.smoke) {
      if (!puff.sprite.visible) continue;
      const a = now - puff.t0,
        k = a / puff.life;
      if (k >= 1) {
        puff.sprite.visible = false;
        continue;
      }
      puff.sprite.position.set(puff.x0 + puff.vx * a, puff.y0 + 0.5 * a, puff.z0 + puff.vz * a);
      puff.sprite.scale.setScalar(0.4 + k * 1.8);
      puff.sprite.material.opacity = (1 - k) * 0.45;
    }
  }
}
