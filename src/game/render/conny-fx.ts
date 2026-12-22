// What Conny's moves look like (#1527, ?character=conny): a puff of olive gas and the word PRUTT under him on a boost, a faint
// ring on the floor below him while he slams down, and where he lands three shockwaves of his gas rolling out over the
// ground, a step apart, with a burst of cartoon stars: the gross with something fun, and the stars are what a daze will
// look like once a slam dazes people. Subtle first: thin and see-through. With less motion asked for, nothing grows,
// flies or spins: it only fades.
import * as THREE from 'three';
import { col } from '#world/three-legacy';

const GAS = '#7d8a2e'; // Conny's gas: an olive the raggare draft gives his fart
/** A little brighter than the puffs, so the waves read on grass, and the gas meter's fill (conny-lab.ts) 3:1 on its plate. */
export const WAVE_GAS = '#9cb43c';
const STAR = '#ffd84a';
const PUFFS_MAX = 6, // boosts close together share the pool: the oldest puff goes first
  PUFF_S = 0.6, // how long a puff lasts (s)
  PUFF_FROM_M = 0.25,
  PUFF_TO_M = 0.7, // its radius as it comes and as it goes
  PUFF_OPACITY = 0.45;
const WORD_S = 0.4, // the word is gone fast: it marks the boost, it doesn't sit on the screen
  WORD_RISE_M = 0.3,
  WORD_W_M = 1.1,
  WORD_H_M = 0.35;
const RING_OPACITY = 0.3; // where a slam will land
const WAVES = 3,
  WAVE_GAP_S = 0.09, // things that arrive together step in, about 100 ms apart
  WAVE_S = 0.55,
  WAVE_FROM = 0.15, // a share of the slam's reach a wave starts at
  WAVE_PAST = 0.3, // each wave reaches this share of the reach further than the one before
  WAVE_OPACITY = 0.55;
const STARS = 7,
  STAR_S = 0.8,
  STAR_M = 0.32, // a star's size
  STAR_POP_S = 0.08, // it pops to its size this fast, and shrinks away in the last quarter
  STAR_UP_M = 0.9, // they burst from his waist
  STAR_OUT_MS = 3,
  STAR_RISE_MS = 2.6,
  STAR_FALL_MS2 = 7,
  STAR_SPIN_RADS = 7,
  STAR_CALM_M = 1.2; // with less motion asked for, they show this far out, still
const LIFT_M = 0.04; // the rings sit this far above what they lie on, so they don't flicker in it

/** What the effects draw into. */
export interface ConnyFxDeps {
  scene: THREE.Scene;
  /** prefers-reduced-motion: reduce */
  calmMotion: { readonly matches: boolean };
}

interface Fading {
  mesh: THREE.Mesh | THREE.Sprite;
  leftS: number;
}

// `always`: drawn over what stands in front, as a guide that must show even where the ground slopes up through it
const ringGeo = (inner: number) => new THREE.RingGeometry(inner, 1, 48).rotateX(-Math.PI / 2);
const flatRing = (geo: THREE.BufferGeometry, colour: string, opacity: number, always = false) => {
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: col(colour),
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: !always,
    }),
  );
  mesh.visible = false;
  mesh.renderOrder = 1;
  return mesh;
};

/** Conny's puffs, word and rings. */
export class ConnyFx {
  private readonly puffs: Fading[] = [];
  private nextPuff = 0;
  private readonly word: Fading;
  private readonly wordFromY = { y: 0 };
  private readonly ring = flatRing(ringGeo(0.93), GAS, RING_OPACITY, true);
  private readonly waves: (Fading & { r: number; delayS: number })[] = [];
  private readonly stars: (Fading & { vx: number; vy: number; vz: number; spin: number })[] = [];

  constructor(private readonly g: ConnyFxDeps) {
    const ball = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < PUFFS_MAX; i++) {
      const mesh = new THREE.Mesh(
        ball,
        new THREE.MeshBasicMaterial({ color: col(GAS), transparent: true, opacity: 0, depthWrite: false }),
      );
      mesh.visible = false;
      mesh.renderOrder = 1; // sorted among the rings, which draw after the rest of the scene
      g.scene.add(mesh);
      this.puffs.push({ mesh, leftS: 0 });
    }
    const word = new THREE.Sprite(
      // out of the tone mapping and the fog, as the stars are
      new THREE.SpriteMaterial({
        map: wordTexture('PRUTT'),
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    word.scale.set(WORD_W_M, WORD_H_M, 1);
    word.visible = false;
    word.renderOrder = 1;
    g.scene.add(word);
    this.word = { mesh: word, leftS: 0 };
    g.scene.add(this.ring);
    const waveGeo = ringGeo(0.86);
    for (let i = 0; i < WAVES; i++) {
      // drawn over the ground, as the aim ring is: a flat disc at the landing's height sinks into a road's ribbon, which
      // stands 0.25 m proud, and its uphill half into a slope (24 cm on a 5 % one at its widest)
      const mesh = flatRing(waveGeo, WAVE_GAS, WAVE_OPACITY, true);
      g.scene.add(mesh);
      this.waves.push({ mesh, leftS: 0, r: 0, delayS: 0 });
    }
    const star = starTexture();
    for (let i = 0; i < STARS; i++) {
      // a material each, as each fades and spins on its own; out of the tone mapping and the fog, so the yellow stays as bright
      // as it's drawn, as the sun's disc does
      const mesh = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
      );
      mesh.visible = false;
      mesh.renderOrder = 1;
      g.scene.add(mesh);
      this.stars.push({ mesh, leftS: 0, vx: 0, vy: 0, vz: 0, spin: 0 });
    }
  }

  /** A boost at (x, y, z), his feet: a puff, and the word just under it, sinking. */
  boost(x: number, y: number, z: number) {
    const puff = this.puffs[this.nextPuff];
    this.nextPuff = (this.nextPuff + 1) % PUFFS_MAX;
    puff.mesh.position.set(x, y, z);
    puff.leftS = PUFF_S;
    puff.mesh.visible = true;
    this.word.mesh.position.set(x, y - WORD_H_M, z);
    this.wordFromY.y = y - WORD_H_M;
    this.word.leftS = WORD_S;
    this.word.mesh.visible = true;
  }

  /** Where a slam will land, `r` m round (x, y, z), drawn while he falls; null hides it. */
  aim(x: number, y: number, z: number, r: number): void;
  aim(at: null): void;
  aim(x: number | null, y = 0, z = 0, r = 1) {
    this.ring.visible = x !== null;
    if (x === null) return;
    this.ring.position.set(x, y + LIFT_M, z);
    this.ring.scale.setScalar(r);
  }

  /** A slam landed at (x, y, z), his feet, reaching `r` m: the shockwaves roll out, and the stars burst. */
  slam(x: number, y: number, z: number, r: number) {
    this.waves.forEach((w, i) => {
      w.mesh.position.set(x, y + LIFT_M, z);
      w.r = r * (1 + i * WAVE_PAST);
      w.delayS = i * WAVE_GAP_S;
      w.leftS = WAVE_S;
      w.mesh.scale.setScalar(0.001);
      w.mesh.visible = true;
      fade(w, 0);
    });
    const calm = this.g.calmMotion.matches;
    this.stars.forEach((s, i) => {
      // all round him, a little uneven, so they don't read as a wheel
      const a = (i / STARS) * Math.PI * 2 + (i % 2) * 0.35,
        out = STAR_OUT_MS * (0.75 + 0.25 * ((i * 3) % 4) * 0.33);
      s.vx = Math.cos(a) * out;
      s.vz = Math.sin(a) * out;
      s.vy = STAR_RISE_MS * (0.8 + 0.2 * (i % 3));
      s.spin = (i % 2 ? 1 : -1) * STAR_SPIN_RADS;
      s.mesh.position.set(
        x + (calm ? Math.cos(a) * STAR_CALM_M : 0),
        y + STAR_UP_M,
        z + (calm ? Math.sin(a) * STAR_CALM_M : 0),
      );
      s.mesh.scale.setScalar(calm ? STAR_M : 0.001);
      s.leftS = STAR_S;
      s.mesh.visible = true;
    });
  }

  /** Grows and fades what is showing, by `dt` seconds. */
  update(dt: number) {
    const calm = this.g.calmMotion.matches;
    for (const p of this.puffs) {
      if (!p.mesh.visible) continue;
      p.leftS -= dt;
      const t = 1 - Math.max(0, p.leftS) / PUFF_S;
      p.mesh.scale.setScalar(calm ? PUFF_TO_M : PUFF_FROM_M + (PUFF_TO_M - PUFF_FROM_M) * t);
      fade(p, PUFF_OPACITY * (1 - t));
    }
    const w = this.word;
    if (w.mesh.visible) {
      w.leftS -= dt;
      const t = 1 - Math.max(0, w.leftS) / WORD_S;
      if (!calm) w.mesh.position.y = this.wordFromY.y - WORD_RISE_M * t;
      fade(w, 1 - t * t);
    }
    for (const w of this.waves) {
      if (!w.mesh.visible) continue;
      if (w.delayS > 0) {
        w.delayS -= dt; // waiting for its step
        continue;
      }
      w.leftS -= dt;
      const t = 1 - Math.max(0, w.leftS) / WAVE_S,
        out = 1 - (1 - t) ** 3; // fast out of the slam, slowing as it spreads
      w.mesh.scale.setScalar(calm ? w.r : w.r * (WAVE_FROM + (1 - WAVE_FROM) * out));
      fade(w, WAVE_OPACITY * (1 - t));
    }
    for (const s of this.stars) {
      if (!s.mesh.visible) continue;
      s.leftS -= dt;
      const age = STAR_S - Math.max(0, s.leftS),
        t = age / STAR_S,
        mat = s.mesh.material as THREE.SpriteMaterial;
      if (!calm) {
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.vy -= STAR_FALL_MS2 * dt;
        s.vx *= 1 - Math.min(1, 2.5 * dt); // they slow as they fly, so the burst hangs a moment
        s.vz *= 1 - Math.min(1, 2.5 * dt);
        mat.rotation += s.spin * dt;
        const pop = Math.min(1, age / STAR_POP_S),
          shrink = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
        s.mesh.scale.setScalar(STAR_M * pop * shrink);
      }
      fade(s, 1 - t * t);
    }
  }
}

// sets a fading thing's opacity, and hides it once it has run out
function fade(f: Fading, opacity: number) {
  if (f.leftS <= 0) {
    f.mesh.visible = false;
    return;
  }
  (f.mesh.material as THREE.MeshBasicMaterial | THREE.SpriteMaterial).opacity = opacity;
}

// a five-pointed cartoon star, yellow with the word's dark edge
function starTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 12 : 27;
      ctx.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2b2a1c';
    ctx.stroke();
    ctx.fillStyle = STAR;
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// the word, in the game's comic lettering: pale with a dark edge, so it reads on sky and on roofs
function wordTexture(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = '900 60px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#2b2a1c';
    ctx.strokeText(text, 128, 42);
    ctx.fillStyle = '#e8e4b0';
    ctx.fillText(text, 128, 42);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
