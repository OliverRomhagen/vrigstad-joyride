// The drift's sparks in the cel-shaded style (#2788): a spray out of each rear tyre where it meets the road, as the flame
// comes out of the pipe, fanned against the car's travel; a small flash where it starts; sparks that fly off it and skip
// on the road; and their glow. Each part has an ink hull, and the spray takes a new shape on twos (drift-look.ts).
import * as THREE from 'three';
import { makeRnd } from '#world/random';
import { type GlowLook, glowOpacity, inkHull, neverCulled, SPARK_COLS, STEP_S, stepNoise, WARM_AT } from './drift-look';
import { INK_COLOR } from './ink-flag';

const BLADES = 6, // in each tyre's spray
  BLADE_LEN_M = [0.4, 1], // a blade's length, rolled between these each step,
  BLADE_REACH_PER_TIER = 0.3, // and this share longer for each turbo step
  BLADE_THICK_M = [0.05, 0.08], // its width at the root
  BLADE_FAN_RAD = 1.1, // the spray's spread, side to side
  BLADE_TILT_RAD = [0.15, 0.65], // how far each blade tilts up off the road
  HULL_M = 0.02, // the ink hull's margin round a blade
  SPRAY_OUT = 0.6; // the spray turns out to its tyre's own side by this share: straight back, the inner one went under the car
const FLASH_M = [0.07, 0.02]; // the flash's size, and how much more for each turbo step
const SPARKS_MAX = 140,
  SPARKS_PER_S = 55, // off each tyre while it slides
  SPARK_LIFE_S = [0.3, 0.6], // long enough to be seen leaving, in a donut too
  SPARK_MS = [3, 7], // how fast one leaves, against the travel
  SPARK_UP_MS = [1.5, 3.5], // its arc clears the car's body, seen from the chase camera
  SPARK_THICK_M = 0.028,
  SPARK_HULL_M = 0.016, // the same all its life, while the spark thins: the ink is more of it as it leaves
  GRAVITY_MS2 = 9.8,
  SKIP = 0.4; // the share of its fall a spark keeps when it skips off the road
const HALO_M = [0.8, 0.3], // the halo's size, and how much more for each turbo step
  HALO_OPACITY = [0.3, 0.7], // by day, in the dark
  POOL_M = [1.8, 0.6],
  POOL_OPACITY = [0.12, 0.7];

/** Where one rear tyre meets the road, and the ways its sparks go: all in the world, the ways as unit vectors on the ground. */
export interface SparkTyre {
  x: number;
  z: number;
  y: number; // the road's height there
  backX: number; // against the car's travel: where its sparks are left behind
  backZ: number;
  outX: number; // out to this tyre's side of the car
  outZ: number;
}

const _p = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(),
  _d = new THREE.Vector3(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _m = new THREE.Matrix4(),
  _z = new THREE.Vector3(0, 0, 1);

interface Spark {
  on: boolean;
  age: number;
  life: number;
  tier: number;
  roadY: number; // the road's height where it left the tyre
  p: THREE.Vector3;
  v: THREE.Vector3;
}

// a four-pointed star in ink with a white middle, tinted by its sprite to the spark's colour; drawn once on a canvas
function starTexture(doc: Pick<Document, 'createElement'>, ink: boolean) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d')!;
  const star = (r: number, inner: number) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2,
        rr = i % 2 ? inner : r;
      g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr);
    }
    g.fill();
  };
  if (ink) {
    g.fillStyle = `#${INK_COLOR.toString(16).padStart(6, '0')}`; // the ink as written (a canvas is sRGB); the tint leaves it dark
    star(31, 10);
    g.fillStyle = '#ffffff';
    star(24, 7);
  } else {
    g.fillStyle = '#ffffff';
    star(11, 3.5); // the white core, untinted
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The sparks off the rear tyres of the car the player drives. */
export class DriftSparks {
  private readonly rnd = makeRnd(9191); // own stream: the sparks roll every frame
  private readonly blades: THREE.InstancedMesh;
  private readonly bladeHulls: THREE.InstancedMesh;
  private readonly bladeMat = new THREE.MeshBasicMaterial({
    color: SPARK_COLS[0].clone(),
    toneMapped: false,
    fog: false,
  });
  private readonly flashes: THREE.Sprite[];
  private readonly cores: THREE.Sprite[];
  private readonly flying: THREE.InstancedMesh;
  private readonly flyingHulls: THREE.InstancedMesh;
  private readonly sparks: Spark[];
  private readonly halos: THREE.Sprite[];
  private readonly pools: THREE.Mesh[];
  private nextSpark = 0;
  private owed = 0; // sparks owed per tyre, carried between frames

  constructor(scene: THREE.Object3D, doc: Pick<Document, 'createElement'>, glow: GlowLook) {
    // thickest at the root, so a blade reads as coming out of the tyre: a cone along +z, its base at the root
    const blade = new THREE.ConeGeometry(1, 1, 4).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.blades = new THREE.InstancedMesh(blade, this.bladeMat, BLADES * 2);
    this.bladeHulls = new THREE.InstancedMesh(blade, inkHull(), BLADES * 2);
    const diamond = new THREE.OctahedronGeometry(1, 0);
    this.flying = new THREE.InstancedMesh(
      diamond,
      new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }),
      SPARKS_MAX,
    );
    this.flyingHulls = new THREE.InstancedMesh(diamond, inkHull(), SPARKS_MAX);
    this.flying.setColorAt(0, SPARK_COLS[0]); // made now: made later, it changes the shader the renderer built
    for (const m of [this.bladeHulls, this.blades, this.flyingHulls, this.flying]) {
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
    }
    const starTex = starTexture(doc, true),
      coreTex = starTexture(doc, false);
    const sprite = (map: THREE.Texture) => {
      const s = neverCulled(
        new THREE.Sprite(
          new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
        ),
      );
      s.visible = false;
      scene.add(s);
      return s;
    };
    this.flashes = [sprite(starTex), sprite(starTex)];
    this.cores = [sprite(coreTex), sprite(coreTex)];
    this.sparks = Array.from({ length: SPARKS_MAX }, () => ({
      on: false,
      age: 0,
      life: 0,
      tier: 0,
      roadY: 0,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
    }));
    this.halos = [glow.halo(SPARK_COLS[0].clone()), glow.halo(SPARK_COLS[0].clone())];
    this.pools = [glow.pool(SPARK_COLS[0].clone()), glow.pool(SPARK_COLS[0].clone())];
    for (const o of [...this.halos, ...this.pools]) {
      o.visible = false;
      scene.add(o);
    }
  }

  /**
   * `sliding`: whether the rear tyres slide, `tier` the turbo's step (0 to 2), `tyres` the two rear tyres, `timeS` the
   * effects' own clock (s), which sets the step, `dark` how dark it is (0 day to 1 night), and `glow` whether the halos and
   * pools are drawn. dt: s since the last frame.
   */
  update(
    dt: number,
    timeS: number,
    sliding: boolean,
    tier: number,
    tyres: readonly SparkTyre[],
    dark: number,
    glow: boolean,
  ) {
    const step = Math.floor(timeS / STEP_S),
      colour = SPARK_COLS[tier];
    this.bladeMat.color.copy(colour);
    let b = 0;
    const n = sliding ? Math.floor(this.owed + dt * SPARKS_PER_S) : 0;
    this.owed = sliding ? this.owed + dt * SPARKS_PER_S - n : 0;
    for (let w = 0; w < tyres.length; w++) {
      const t = tyres[w],
        flash = this.flashes[w],
        core = this.cores[w],
        halo = this.halos[w],
        pool = this.pools[w];
      flash.visible = core.visible = sliding;
      halo.visible = pool.visible = sliding && glow;
      if (!sliding) continue;
      // the spray: blades from where the tyre meets the road, fanned against the travel and a little out to its side
      _d.set(t.backX + t.outX * SPRAY_OUT, 0, t.backZ + t.outZ * SPRAY_OUT);
      const yaw = Math.atan2(_d.x, _d.z),
        reach = 1 + tier * BLADE_REACH_PER_TIER;
      _p.set(t.x, t.y + 0.03, t.z);
      for (let i = 0; i < BLADES; i++, b++) {
        const part = w * BLADES + i,
          len = (BLADE_LEN_M[0] + stepNoise(step, part * 4) * (BLADE_LEN_M[1] - BLADE_LEN_M[0])) * reach,
          thick = BLADE_THICK_M[0] + stepNoise(step, part * 4 + 1) * (BLADE_THICK_M[1] - BLADE_THICK_M[0]);
        _e.set(
          -(BLADE_TILT_RAD[0] + stepNoise(step, part * 4 + 2) * (BLADE_TILT_RAD[1] - BLADE_TILT_RAD[0])),
          yaw + (stepNoise(step, part * 4 + 3) - 0.5) * BLADE_FAN_RAD,
          0,
        );
        _q.setFromEuler(_e);
        this.blades.setMatrixAt(b, _m.compose(_p, _q, _s.set(thick, thick, len)));
        // the hull starts a little behind the root, so the ink closes the blade's base too
        _d.set(0, 0, -HULL_M).applyQuaternion(_q).add(_p);
        this.bladeHulls.setMatrixAt(b, _m.compose(_d, _q, _s.set(thick + HULL_M, thick + HULL_M, len + HULL_M * 2.5)));
      }
      // the flash where they start, on the road at the tyre's edge, turned a little each step
      const size = (FLASH_M[0] + tier * FLASH_M[1]) * (0.75 + stepNoise(step, 90 + w) * 0.5);
      flash.position.set(t.x, t.y + 0.02 + size * 0.4, t.z);
      flash.scale.setScalar(size * 2);
      flash.material.rotation = stepNoise(step, 92 + w) * 1.5;
      flash.material.color.copy(colour);
      flash.material.opacity = core.material.opacity = 1; // the first frame's warming left them clear
      core.position.copy(flash.position);
      core.scale.copy(flash.scale);
      core.material.rotation = flash.material.rotation;
      // sparks that fly off: against the travel, a little out to the side, and up
      for (let i = 0; i < n; i++) {
        const sp = this.sparks[this.nextSpark];
        this.nextSpark = (this.nextSpark + 1) % SPARKS_MAX;
        sp.on = true;
        sp.age = 0;
        sp.life = SPARK_LIFE_S[0] + this.rnd() * (SPARK_LIFE_S[1] - SPARK_LIFE_S[0]);
        sp.tier = tier;
        sp.roadY = t.y;
        const speed = SPARK_MS[0] + this.rnd() * (SPARK_MS[1] - SPARK_MS[0]),
          out = this.rnd() * 1.2;
        sp.p.set(t.x, t.y + 0.03, t.z);
        sp.v.set(
          t.backX * speed + t.outX * out,
          SPARK_UP_MS[0] + this.rnd() * (SPARK_UP_MS[1] - SPARK_UP_MS[0]),
          t.backZ * speed + t.outZ * out,
        );
      }
      // the glow: a halo a little behind the tyre, and its light on the road
      halo.position.set(t.x + t.backX * 0.3, t.y + 0.15, t.z + t.backZ * 0.3);
      halo.scale.setScalar(HALO_M[0] + tier * HALO_M[1]);
      halo.material.color.copy(colour);
      halo.material.opacity = glowOpacity(dark, HALO_OPACITY[0], HALO_OPACITY[1]);
      pool.position.set(t.x + t.backX * 0.4, t.y + 0.03, t.z + t.backZ * 0.4);
      pool.scale.setScalar(POOL_M[0] + tier * POOL_M[1]);
      (pool.material as THREE.MeshBasicMaterial).color.copy(colour);
      (pool.material as THREE.MeshBasicMaterial).opacity = glowOpacity(dark, POOL_OPACITY[0], POOL_OPACITY[1]);
    }
    this.blades.count = this.bladeHulls.count = b;
    if (b) this.blades.instanceMatrix.needsUpdate = this.bladeHulls.instanceMatrix.needsUpdate = true;
    this.flySparks(dt);
  }

  /** How many of the sprays' blades are drawn this frame: 0 unless the rear tyres slide. */
  get bladesDrawn() {
    return this.blades.count;
  }

  /** Draws every part once under the ground, unseen, so their shaders are built now: see WARM_AT. Only for one frame. */
  warm() {
    _m.makeTranslation(WARM_AT);
    for (const m of [this.blades, this.bladeHulls, this.flying, this.flyingHulls]) {
      m.setMatrixAt(0, _m);
      m.count = 1;
      m.instanceMatrix.needsUpdate = true;
    }
    for (const s of [...this.flashes, ...this.cores, ...this.halos]) {
      s.position.copy(WARM_AT);
      s.material.opacity = 0; // clear: drawn nearer the camera (nearerEye), a halo could reach out of the ground
      s.visible = true;
    }
    for (const pool of this.pools) {
      pool.position.copy(WARM_AT);
      pool.visible = true;
    }
  }

  // ages the flying sparks, and draws those still alive, each a streak along its flight
  private flySparks(dt: number) {
    let k = 0;
    for (let i = 0; i < SPARKS_MAX; i++) {
      const sp = this.sparks[i];
      if (!sp.on) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.on = false;
        continue;
      }
      sp.v.y -= GRAVITY_MS2 * dt;
      sp.p.addScaledVector(sp.v, dt);
      if (sp.p.y < sp.roadY + 0.02) {
        sp.p.y = sp.roadY + 0.02;
        sp.v.y *= -SKIP;
      }
      const left = 1 - sp.age / sp.life,
        thick = SPARK_THICK_M * (0.7 + left * 0.3),
        len = 0.06 + sp.v.length() * 0.015; // half its length: longer the faster it goes
      _q.setFromUnitVectors(_z, _d.copy(sp.v).normalize());
      this.flying.setMatrixAt(k, _m.compose(sp.p, _q, _s.set(thick, thick, len)));
      this.flyingHulls.setMatrixAt(
        k,
        _m.compose(sp.p, _q, _s.set(thick + SPARK_HULL_M, thick + SPARK_HULL_M, len + SPARK_HULL_M * 1.3)),
      );
      // a blue or orange spark cools to orange in the second half of its life, as hot metal does
      this.flying.setColorAt(k, left > 0.5 || sp.tier === 0 ? SPARK_COLS[sp.tier] : SPARK_COLS[2]);
      k++;
    }
    this.flying.count = this.flyingHulls.count = k;
    if (k) {
      this.flying.instanceMatrix.needsUpdate = this.flyingHulls.instanceMatrix.needsUpdate = true;
      this.flying.instanceColor!.needsUpdate = true;
    }
  }
}
