// What Conny's moves look like (#1527, ?lab=conny): a puff of olive gas and the word PRUTT under him on a boost, a faint
// ring on the floor below him while he slams down, and a ring of dust spreading where he lands. Subtle first: thin and
// see-through. With less motion asked for, nothing grows or rises: it only fades.
import * as THREE from 'three';
import { col } from '#world/three-legacy';

const GAS = '#7d8a2e'; // Conny's gas: an olive the raggare draft gives his fart
const DUST = '#b8a98a';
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
const DUST_S = 0.45,
  DUST_OPACITY = 0.5;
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
const flatRing = (inner: number, colour: string, opacity: number, always = false) => {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(inner, 1, 48).rotateX(-Math.PI / 2),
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
  private readonly ring = flatRing(0.93, GAS, RING_OPACITY, true);
  private readonly dust: Fading & { r: number };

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
      new THREE.SpriteMaterial({ map: wordTexture('PRUTT'), transparent: true, depthWrite: false }),
    );
    word.scale.set(WORD_W_M, WORD_H_M, 1);
    word.visible = false;
    word.renderOrder = 1;
    g.scene.add(word);
    this.word = { mesh: word, leftS: 0 };
    g.scene.add(this.ring);
    const dust = flatRing(0.8, DUST, DUST_OPACITY);
    g.scene.add(dust);
    this.dust = { mesh: dust, leftS: 0, r: 0 };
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

  /** A slam landed at (x, y, z), reaching `r` m: dust spreads out to it. */
  slam(x: number, y: number, z: number, r: number) {
    this.dust.mesh.position.set(x, y + LIFT_M, z);
    this.dust.r = r;
    this.dust.leftS = DUST_S;
    this.dust.mesh.visible = true;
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
    const d = this.dust;
    if (d.mesh.visible) {
      d.leftS -= dt;
      const t = 1 - Math.max(0, d.leftS) / DUST_S;
      d.mesh.scale.setScalar(calm ? d.r : d.r * (0.3 + 0.7 * Math.sqrt(t)));
      fade(d, DUST_OPACITY * (1 - t));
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
