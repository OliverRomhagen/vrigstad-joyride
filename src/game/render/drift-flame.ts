// The boost's fire in the cel-shaded style (#2788): three tongues out of the exhaust in hard bands with a dark red rim,
// bent and reshaped on twos; fireballs the exhaust spits as the turbo steps up and when the boost fires, sheer puffs in
// hard bands of opacity that turn to smoke and thin out, so they read as gas rather than something dropped; a ring kicked
// out at the boost; and the fire's glow, faked with a halo and a pool of light rather than a bloom pass (drift-look.ts).
//
// The tongues' material is a node material made here, in TSL: the game draws with three's WebGPURenderer, which can't
// run hand-written GLSL (webgpu-renderer.ts). Its colours are col()'s and it isn't tone-mapped, so the bands show the
// hexes as written, as the draft's shader did.
import * as THREE from 'three';
import {
  abs,
  cameraWorldMatrix,
  ceil,
  clamp,
  cos,
  floor,
  instancedDynamicBufferAttribute,
  normalFlat,
  normalLocal,
  positionGeometry,
  positionLocal,
  positionViewDirection,
  select,
  sin,
  texture,
  uniform,
  userData,
  uv,
  vec3,
} from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import type { TslNode as N } from '#world/mesh/tsl';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
import { type GlowLook, glowOpacity, neverCulled, STEP_S, stepNoise, WARM_AT } from './drift-look';
import { uploadFirst } from './upload-range';

/** The fire's bands, its rim and the fireballs' smoke (sRGB): the rim a dark red, not the ink's blue-black, so it reads as hot. */
const FIRE_HEX = { core: '#fff4c2', mid: '#ffa51f', outer: '#f2401c', rim: '#5a1208', smoke: '#4b4542' } as const;
const CORE = col(FIRE_HEX.core),
  MID = col(FIRE_HEX.mid),
  OUTER = col(FIRE_HEX.outer),
  SMOKE = col(FIRE_HEX.smoke);
const TONGUE_R_M = 0.15, // a tongue's widest, a little way out of the pipe
  TONGUE_SIDES = 7, // faceted, so the bands fall facet by facet
  RIM_M = 0.035, // the rim's width, out along each facet
  // [yaw, pitch (rad), length (m), width (share)]: a long one straight back, two shorter ones splayed out
  TONGUES = [
    [0, -0.04, 1.25, 1],
    [0.42, -0.2, 0.6, 0.75],
    [-0.38, 0.18, 0.5, 0.7],
  ] as const,
  TONGUE_LEN_ROLL = [0.75, 1.25], // each step a tongue's length is this share of its own
  BURST_S = 0.18, // the moment the boost fires, the tongues reach further, for this long,
  BURST_REACH = 0.5, // by this share at first,
  BURST_HEAT = 0.25; // and burn hotter (more of the core band)
const BALLS_MAX = 18,
  BALL_M = [0.08, 0.14], // a fireball's size (radius), rolled between these, a fifth bigger for each turbo step
  BALL_LIFE_S = [0.6, 0.9],
  BALL_MS = [2.5, 5], // how fast one leaves the pipe
  BALL_QUAD = 4, // its puff's side, a share of its radius: the outer third of the soft disc is cut off (BALL_CUT)
  BALL_RISE = [1.2, 1.8], // how fast it rises (m/s²): as fire, then faster as smoke
  // a fireball's colour and opacity by the share of its life gone: the core, orange, red, then smoke that thins out in
  // three steps; steps, not a fade. Sheer throughout, so it reads as gas: none of it is ever drawn solid
  BALL_BANDS = [
    [0.14, CORE, 0.95],
    [0.3, MID, 0.85],
    [0.46, OUTER, 0.7],
    [0.64, SMOKE, 0.5],
    [0.82, SMOKE, 0.32],
    [1, SMOKE, 0.15],
  ] as const,
  FIRE_UNTIL = 0.46, // the share of its life it's fire, before the smoke
  BALL_SOLID = 0.6, // a band this opaque or more is fire, with the dark red rim round its puff
  BALL_STEPS = 3, // the puff's opacity, from its middle out, in this many hard steps: a cel puff, not a blur
  BALL_CUT = 1 / 3; // the soft disc's alpha below which nothing is drawn; the steps share what is above it
const RING_S = 0.28, // the ring the boost kicks out lasts this long,
  RING_M = [0.2, 1.1]; // growing between these (m, radius)
const HALO_M = 1.4,
  HALO_OPACITY = [0.3, 0.75], // by day, in the dark
  POOL_M = 3.6,
  POOL_OPACITY = [0.15, 0.8];

/** The userData key of a tongue's own seed, which each mesh sets and the material reads (bentTongue). */
const FIRE_SEED = 'fireSeed';

/** A tongue, bent on twos: more towards its tip (z, 0 at the root to 1), each the way its own seed sends it. */
function bentTongue(time: N): N {
  const along = clamp(positionLocal.z, 0, 1),
    t = floor(time.div(STEP_S)).mul(STEP_S),
    seed: N = userData(FIRE_SEED, 'float'), // each tongue's own, from its mesh
    sway = along.mul(along);
  return positionLocal.add(
    vec3(
      sin(along.mul(5).sub(t.mul(23)).add(seed.mul(7))).mul(sway.mul(0.045)), // within the tongue's own width
      cos(along.mul(4).add(t.mul(17)).add(seed.mul(3))).mul(sway.mul(0.035)),
      0,
    ),
  );
}

/** The tongues' two materials: the bands, by how squarely each facet faces you and how far along it is, and the rim behind. */
function fireMaterials(time: N, heat: N) {
  const body = new MeshBasicNodeMaterial({ toneMapped: false, fog: false });
  body.positionNode = bentTongue(time);
  const face = abs(normalFlat.dot(positionViewDirection)),
    level = face
      .mul(1.05)
      .sub(clamp(positionGeometry.z, 0, 1).mul(0.9))
      .add(0.3)
      .add(heat);
  body.colorNode = select(
    level.greaterThan(0.62),
    uniform(CORE),
    select(level.greaterThan(0.28), uniform(MID), uniform(OUTER)),
  );
  const rim = new MeshBasicNodeMaterial({ toneMapped: false, fog: false, side: THREE.BackSide });
  rim.positionNode = bentTongue(time)
    .add(normalLocal.mul(RIM_M))
    .add(vec3(0, 0, RIM_M * 0.8));
  rim.colorNode = uniform(col(FIRE_HEX.rim));
  return { body, rim };
}

/** Where the fire comes out: the pipe's end in the world, and the car's heading (rad, the game's: 0 north). */
export interface Exhaust {
  x: number;
  y: number;
  z: number;
  h: number;
  ground: number; // the road's height under it, where its light lies
}

interface Ball {
  on: boolean;
  age: number;
  life: number;
  size: number;
  p: THREE.Vector3;
  v: THREE.Vector3;
}

/** The boost's fire on the car the player drives. */
export class DriftFlame {
  private readonly rnd = makeRnd(5151); // own stream: the fireballs roll as they're spat
  private readonly time = uniform(0); // the effects' own clock (s): three's `time` runs on while the game is paused
  private readonly heat = uniform(0);
  private readonly flame = new THREE.Group();
  private readonly tongues: THREE.Group[];
  private readonly balls: THREE.InstancedMesh;
  private readonly ballAt: THREE.InstancedBufferAttribute; // each puff's middle (m) and its side (m)
  private readonly ballLook: THREE.InstancedBufferAttribute; // each puff's colour and opacity
  private readonly ballStates: Ball[];
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly halo: THREE.Sprite;
  private readonly pool: THREE.Mesh;
  private nextBall = 0;
  private ringAge = RING_S;

  constructor(scene: THREE.Object3D, glow: GlowLook) {
    const tongue = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.6, 0.04],
        [0.85, 0.13],
        [0.72, 0.3],
        [0.45, 0.54],
        [0.2, 0.8],
        [0, 1],
      ].map(([r, y]) => new THREE.Vector2(r * TONGUE_R_M, y)),
      TONGUE_SIDES,
    ).rotateX(Math.PI / 2); // its tip along +z: the car's rear, once the group is turned to the car
    const { body, rim } = fireMaterials(this.time, this.heat);
    this.tongues = TONGUES.map(([yaw, pitch], i) => {
      const holder = new THREE.Group();
      holder.rotation.set(pitch, yaw, 0);
      for (const material of [rim, body]) {
        const m = neverCulled(new THREE.Mesh(tongue, material));
        m.userData[FIRE_SEED] = i * 1.7; // read by the material (bentTongue), so the three share it
        holder.add(m);
      }
      this.flame.add(holder);
      return holder;
    });
    this.flame.visible = false;
    scene.add(this.flame);
    this.ballAt = new THREE.InstancedBufferAttribute(new Float32Array(BALLS_MAX * 4), 4);
    this.ballLook = new THREE.InstancedBufferAttribute(new Float32Array(BALLS_MAX * 4), 4);
    this.balls = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      ballMaterial(glow.texture, this.ballAt, this.ballLook),
      BALLS_MAX,
    );
    this.balls.count = 0;
    this.balls.frustumCulled = false;
    this.balls.name = 'boost fireballs';
    scene.add(this.balls);
    this.ballStates = Array.from({ length: BALLS_MAX }, () => ({
      on: false,
      age: 0,
      life: 0,
      size: 0,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
    }));
    this.ring = neverCulled(
      new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.5, 28),
        new THREE.MeshBasicMaterial({
          color: col('#fff0b8'),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
          fog: false, // fog pulls an additive glow toward grey: a far camera would see a smudge
        }),
      ),
    );
    this.halo = glow.halo(col('#ff7a1a'));
    this.pool = glow.pool(col('#ff6a14'));
    for (const o of [this.ring, this.halo, this.pool]) {
      o.visible = false;
      scene.add(o);
    }
  }

  /** The exhaust spits `n` fireballs, a turbo step's (`tier`, 0 to 2) bigger. */
  spit(n: number, tier: number, at: Exhaust) {
    const bx = -Math.sin(at.h),
      bz = Math.cos(at.h); // out of the back
    for (let i = 0; i < n; i++) {
      const b = this.ballStates[this.nextBall];
      this.nextBall = (this.nextBall + 1) % BALLS_MAX;
      const speed = BALL_MS[0] + this.rnd() * (BALL_MS[1] - BALL_MS[0]);
      b.on = true;
      b.age = 0;
      b.life = BALL_LIFE_S[0] + this.rnd() * (BALL_LIFE_S[1] - BALL_LIFE_S[0]);
      b.size = (BALL_M[0] + this.rnd() * (BALL_M[1] - BALL_M[0])) * (1 + tier * 0.2);
      b.p.set(at.x, at.y, at.z);
      b.v.set(bx * speed + (this.rnd() - 0.5) * 1.6, this.rnd() * 1.3, bz * speed + (this.rnd() - 0.5) * 1.6);
    }
  }

  /** The boost fires: the ring kicks out, and the exhaust spits its biggest fireballs. */
  fire(at: Exhaust) {
    this.ringAge = 0;
    this.spit(6, 2, at);
  }

  /**
   * `at` is the exhaust, or null when the boost isn't burning; `burstS` how long it has burned (s); `timeS` the
   * effects' own clock (s); `dark` how dark it is (0 day to 1 night). dt: s since the last frame.
   */
  update(dt: number, timeS: number, at: Exhaust | null, burstS: number, dark: number, lastAt: Exhaust) {
    this.time.value = timeS;
    const burning = at !== null;
    this.flame.visible = this.halo.visible = this.pool.visible = burning;
    if (at) {
      this.flame.position.set(at.x, at.y, at.z);
      this.flame.rotation.set(0, -at.h, 0); // the tongues' +z turned to the car's rear
      const burst = Math.max(0, 1 - burstS / BURST_S),
        step = Math.floor(timeS / STEP_S);
      this.heat.value = burst * BURST_HEAT;
      for (let i = 0; i < this.tongues.length; i++) {
        const [, , len, wide] = TONGUES[i],
          roll = TONGUE_LEN_ROLL[0] + stepNoise(step, i * 3) * (TONGUE_LEN_ROLL[1] - TONGUE_LEN_ROLL[0]);
        this.tongues[i].scale.set(
          wide * (0.9 + stepNoise(step, i * 3 + 1) * 0.25),
          wide * (0.9 + stepNoise(step, i * 3 + 2) * 0.25),
          len * roll * (1 + burst * BURST_REACH),
        );
      }
      // the halo halfway down the long tongue, flickering with it, and the light it throws on the road
      const flick = 0.85 + stepNoise(step, 40) * 0.3,
        bx = -Math.sin(at.h) * 0.45,
        bz = Math.cos(at.h) * 0.45;
      this.halo.position.set(at.x + bx, at.y, at.z + bz);
      this.halo.scale.setScalar(HALO_M * flick);
      this.halo.material.opacity = glowOpacity(dark, HALO_OPACITY[0], HALO_OPACITY[1]);
      this.pool.position.set(at.x + bx, at.ground + 0.03, at.z + bz);
      this.pool.scale.setScalar(POOL_M * flick);
      (this.pool.material as THREE.MeshBasicMaterial).opacity = glowOpacity(dark, POOL_OPACITY[0], POOL_OPACITY[1]);
    }
    this.ringAge += dt;
    this.ring.visible = this.ringAge < RING_S;
    if (this.ring.visible) {
      const t = this.ringAge / RING_S;
      this.ring.position.set(lastAt.x, lastAt.y, lastAt.z);
      this.ring.rotation.set(0, -lastAt.h, 0); // facing out of the back, as the tongues point
      this.ring.scale.setScalar((RING_M[0] + t * (RING_M[1] - RING_M[0])) * 2);
      this.ring.material.opacity = 0.6 * (1 - t);
    }
    this.flyBalls(dt);
  }

  /** Whether the boost's tongues are drawn this frame. */
  get burning() {
    return this.flame.visible;
  }

  /** Draws every part once under the ground, unseen, so their shaders are built now: see WARM_AT. Only for one frame. */
  warm() {
    this.ballAt.setXYZW(0, WARM_AT.x, WARM_AT.y, WARM_AT.z, 1);
    this.ballLook.setXYZW(0, 0, 0, 0, 0); // clear
    this.ballAt.needsUpdate = this.ballLook.needsUpdate = true;
    this.balls.count = 1;
    for (const o of [this.flame, this.ring, this.halo, this.pool]) {
      o.position.copy(WARM_AT);
      o.visible = true;
    }
    this.halo.material.opacity = this.ring.material.opacity = 0; // clear: drawn nearer the camera (nearerEye), the halo could reach out of the ground, and the ring is additive
  }

  // ages the fireballs: they slow, rise, swell, step from fire to smoke, and spread and thin out as smoke does
  private flyBalls(dt: number) {
    let k = 0;
    for (let i = 0; i < BALLS_MAX; i++) {
      const b = this.ballStates[i];
      if (!b.on) continue;
      b.age += dt;
      const t = b.age / b.life;
      if (t >= 1) {
        b.on = false;
        continue;
      }
      const fire = t < FIRE_UNTIL;
      b.v.multiplyScalar(Math.exp(-4 * dt));
      b.v.y += BALL_RISE[fire ? 0 : 1] * dt; // hot: it rises
      b.p.addScaledVector(b.v, dt);
      const grow = fire ? 0.9 + (t / FIRE_UNTIL) * 0.5 : 1.4 + ((t - FIRE_UNTIL) / (1 - FIRE_UNTIL)) * 1.2,
        band = ballBand(t),
        c = BALL_BANDS[band][1];
      this.ballAt.setXYZW(k, b.p.x, b.p.y, b.p.z, b.size * grow * BALL_QUAD);
      this.ballLook.setXYZW(k, c.r, c.g, c.b, BALL_BANDS[band][2]);
      k++;
    }
    this.balls.count = k;
    if (k) {
      uploadFirst(this.ballAt, k * 4);
      uploadFirst(this.ballLook, k * 4);
    }
  }
}

/** A fireball's band by the share of its life gone (0 to 1): an index in BALL_BANDS, the fire's in steps, then smoke's. */
function ballBand(t: number) {
  for (let i = 0; i < BALL_BANDS.length; i++) if (t < BALL_BANDS[i][0]) return i; // by index: it runs per ball per frame
  return BALL_BANDS.length - 1;
}

/** A fireball's colour by the share of its life gone (0 to 1): the fire's bands in steps, then smoke. */
export const ballColour = (t: number): THREE.Color => BALL_BANDS[ballBand(t)][1];

/** A fireball's opacity by the share of its life gone (0 to 1): sheer throughout, and thinner in steps as smoke. */
export const ballOpacity = (t: number): number => BALL_BANDS[ballBand(t)][2];

/**
 * The fireballs' material: each instance a puff facing the camera, at its own middle and size (`at`), in its own colour
 * and opacity (`look`). Its opacity falls off from the middle in BALL_STEPS hard steps, with the fire's dark red rim in
 * the outermost while it's fire. Placed from `at`, not the instance matrix: three applies a mesh's instancing before a
 * material's positionNode, so the puff is turned to the camera here, from the camera's own right and up.
 */
function ballMaterial(tex: THREE.Texture, at: THREE.InstancedBufferAttribute, look: THREE.InstancedBufferAttribute) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false }),
    where: N = instancedDynamicBufferAttribute(at, 'vec4'),
    shade: N = instancedDynamicBufferAttribute(look, 'vec4'),
    right: N = (cameraWorldMatrix as N).element(0).xyz, // a column of the camera's world matrix: its right, in the world
    up: N = (cameraWorldMatrix as N).element(1).xyz;
  m.positionNode = where.xyz.add(right.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(where.w));
  const soft: N = texture(tex, uv()).a,
    banded = ceil(clamp(soft.sub(BALL_CUT).div(1 - BALL_CUT), 0, 1).mul(BALL_STEPS)).div(BALL_STEPS),
    rim = banded.lessThan(1.5 / BALL_STEPS).and(shade.w.greaterThanEqual(BALL_SOLID));
  m.colorNode = select(rim, uniform(col(FIRE_HEX.rim)), shade.xyz);
  m.opacityNode = banded.mul(shade.w);
  return m;
}
