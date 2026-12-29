// Banknotes that flutter down around you: låt det regna (L), and the big trisslott win.
// main.ts passes in the scene, the camera, the ground, a random stream and the reduced-motion query.
// The notes are after the current Swedish series: each value its own colour and width, with a foil patch that glints
// as the note tumbles. Stylised: a generic silhouette, no real person, no bank's name.
import * as THREE from 'three';
import type { PointXZ } from '#world/buildings';
import { col } from '#world/three-legacy';
import { SUN_DIR } from './stage';

const N = 48,
  CALM_N = 12,
  R_M = 4.5; // notes in the pool; how many with reduced motion; how far around you they fall (m)
const TOP_M = 2.5,
  TOP_SPREAD_M = 2.5; // they start 2.5–5 m above the ground
const FALL_MS = 0.9,
  FALL_SPREAD_MS = 0.6; // and fall at 0.9–1.5 m/s, swaying: down in 2–5 s
const LIE_S = 3,
  FADE_S = 0.8; // s a note lies on the ground, then fades out

const NOTE_H_M = 0.2; // every note is 66 mm tall, so 0.2 m here; widths scale from it (the 100 is about 0.4 m)
const REAL_H_MM = 66;
const TEX_H_PX = 128; // the canvas's height; its width follows the note's
const FOIL_W = 0.15,
  FOIL_H = 0.28; // the foil patch, as shares of the note's width and height
const FOIL_X = 0.36,
  FOIL_Y = 0.08; // its centre from the note's middle, as shares of its width and height (right of the portrait)
const FOIL_LIFT_M = 0.002; // in front of the note on each side, so it draws over it
const GLINT_POW = 24; // how tight the sun's glint is: higher is a shorter flash
const FACING_GLOW = 0.35; // how much the foil brightens just from facing the camera

/**
 * The notes of the current series, smallest first: the value, its colour, the tint of its ground, its width in mm,
 * its value in words, and how often it falls in a shower (the shares add up to 1).
 */
const DENOMINATIONS = [
  { kr: 20, ink: '#7a5a9e', ground: '#c9b6dc', widthMm: 120, words: 'TJUGO KRONOR', share: 0.3 },
  { kr: 50, ink: '#e08a3c', ground: '#f3d39c', widthMm: 126, words: 'FEMTIO KRONOR', share: 0.25 },
  { kr: 100, ink: '#3f73c4', ground: '#a9c2e8', widthMm: 133, words: 'ETT HUNDRA KRONOR', share: 0.22 },
  { kr: 200, ink: '#6aa33a', ground: '#bcd9a0', widthMm: 140, words: 'TVÅ HUNDRA KRONOR', share: 0.13 },
  { kr: 500, ink: '#c8323a', ground: '#e8a6a8', widthMm: 147, words: 'FEM HUNDRA KRONOR', share: 0.07 },
  { kr: 1000, ink: '#b8642a', ground: '#e3b48c', widthMm: 154, words: 'ETT TUSEN KRONOR', share: 0.03 },
] as const;

type Denomination = (typeof DENOMINATIONS)[number];

/** Which note (an index into the series) a roll in [0, 1) gives: small notes fall far more often than big ones. */
export function pickDenomination(roll: number) {
  let sum = 0;
  for (let i = 0; i < DENOMINATIONS.length; i++) {
    sum += DENOMINATIONS[i]!.share;
    if (roll < sum) return i;
  }
  return DENOMINATIONS.length - 1; // a roll of 1, or the shares' rounding
}

const FOIL_DIM = col('#8a5a2c'),
  FOIL_BRIGHT = col('#fff2c8'); // the foil from dull copper to the sun's glint

const _n = new THREE.Vector3(),
  _v = new THREE.Vector3(),
  _r = new THREE.Vector3(),
  _p = new THREE.Vector3();

type Foil = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

type Note = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> & {
  lieT: number; // s on the ground; below 0 while it falls
  vy: number; // m/s down
  sway: number; // m/s sideways
  phase: number; // radians along the sway
  sx: number; // tumble, radians/s about each axis
  sy: number;
  sz: number;
  foils: [Foil, Foil]; // the foil patch on the front and on the back; they share one material
};

/** What the notes read from the rest of the game. */
export interface BanknotesDeps {
  scene: THREE.Scene;
  camera: THREE.Camera; // the foil glints toward it
  glint(): number; // how much sparkle the light gives, 0–1: the sun's by day, the moon's faint one by night (Daylight.glint)
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
  rnd(): number; // their own stream, so they don't shift the world's rolls
  calmMotion: Pick<MediaQueryList, 'matches'>; // fewer notes with reduced motion
}

/** A ring of notes: `drop` throws a shower of them, `update` lets them fall, lie, glint and fade. */
export class Banknotes {
  private readonly g: BanknotesDeps;
  private readonly notes: Note[];
  private readonly geos: THREE.PlaneGeometry[];
  private readonly maps: THREE.CanvasTexture[];
  private next = 0;

  constructor(g: BanknotesDeps) {
    this.g = g;
    this.geos = DENOMINATIONS.map(d => new THREE.PlaneGeometry(widthM(d), NOTE_H_M));
    this.maps = DENOMINATIONS.map(d => this.texture(d));
    const foilGeo = new THREE.PlaneGeometry(1, 1); // scaled to each note's patch at drop
    this.notes = Array.from({ length: N }, () => {
      const foilMat = new THREE.MeshBasicMaterial({ color: FOIL_DIM, transparent: true, depthWrite: false }),
        front = new THREE.Mesh(foilGeo, foilMat),
        back = new THREE.Mesh(foilGeo, foilMat);
      back.rotation.y = Math.PI; // faces the other way, so each side's patch is front-facing from its side
      // after the notes, which write depth: see-through meshes sort by their centres, and the foil's is off the note's,
      // so sorted with it the foil would draw first in half the poses and the note cover it
      front.renderOrder = back.renderOrder = 1;
      const note = Object.assign(
        new THREE.Mesh(
          this.geos[0]!,
          new THREE.MeshBasicMaterial({
            map: this.maps[0]!,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: true, // so its own foil, drawn after it, shows only in front of it, and a far note's doesn't
          }),
        ),
        { lieT: 0, vy: 0, sway: 0, phase: 0, sx: 0, sy: 0, sz: 0, foils: [front, back] as [Foil, Foil] },
      );
      note.add(front, back);
      note.visible = false;
      g.scene.add(note);
      return note;
    });
  }

  /** Notes in the air or on the ground. */
  get live() {
    return this.notes.filter(note => note.visible).length;
  }

  // one note of the series, drawn once: tinted ground, numeral, silhouette, words, value box with crowns, foil patch
  private texture(d: Denomination) {
    const cv = this.g.doc.createElement('canvas'),
      H = TEX_H_PX,
      W = Math.round((H * d.widthMm) / REAL_H_MM);
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d')!;
    c.fillStyle = d.ground;
    c.fillRect(0, 0, W, H);
    // faint fine diagonal lines over the ground
    c.save();
    c.globalAlpha = 0.25;
    c.strokeStyle = d.ink;
    c.lineWidth = 1;
    c.beginPath();
    for (let x = -H; x < W; x += 5) {
      c.moveTo(x, H);
      c.lineTo(x + H, 0);
    }
    c.stroke();
    c.restore();
    // a soft head and shoulders in a darker tint, in the middle: nobody in particular
    c.save();
    c.globalAlpha = 0.45;
    c.fillStyle = d.ink;
    const px = W * 0.42;
    c.beginPath();
    c.ellipse(px, H * 0.42, H * 0.15, H * 0.19, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(px, H * 1.02, H * 0.34, H * 0.36, 0, Math.PI, 0);
    c.fill();
    c.restore();
    // a thin frame in the note's colour
    c.strokeStyle = d.ink;
    c.globalAlpha = 0.5;
    c.lineWidth = 2;
    c.strokeRect(4, 4, W - 8, H - 8);
    c.globalAlpha = 1;
    // the big numeral, top left
    c.fillStyle = d.ink;
    c.textBaseline = 'top';
    c.textAlign = 'left';
    c.font = 'bold 40px sans-serif';
    c.fillText(String(d.kr), 12, 10);
    // the value in words, top right
    c.textAlign = 'right';
    c.font = 'bold 11px sans-serif';
    c.fillText(d.words, W - 12, 12);
    // the foil patch, upper right (the glinting plane goes over it; this is what shows at its edges)
    const fw = W * FOIL_W,
      fh = H * FOIL_H,
      fx = W * (0.5 + FOIL_X) - fw / 2,
      fy = H * (0.5 - FOIL_Y) - fh / 2;
    c.fillStyle = '#b07a3a';
    c.fillRect(fx, fy, fw, fh);
    // the value box, bottom right, with three small crowns above it
    const bw = 62,
      bh = 30,
      bx = W - bw - 10,
      by = H - bh - 10;
    c.fillStyle = d.ink;
    c.fillRect(bx, by, bw, bh);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 22px sans-serif';
    c.fillText(String(d.kr), bx + bw / 2, by + bh / 2 + 1);
    c.fillStyle = d.ink;
    for (let i = 0; i < 3; i++) crown(c, bx + bw / 2 + (i - 1) * 13, by - 4);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** A shower of notes around a spot. */
  drop(around: PointXZ) {
    const { groundAt, rnd, calmMotion } = this.g,
      n = calmMotion.matches ? CALM_N : N;
    for (let i = 0; i < n; i++) {
      const note = this.notes[this.next]!;
      this.next = (this.next + 1) % N; // a ring: the oldest note goes first
      const k = pickDenomination(rnd()),
        w = widthM(DENOMINATIONS[k]!);
      note.geometry = this.geos[k]!;
      note.material.map = this.maps[k]!;
      for (const [s, foil] of note.foils.entries()) {
        foil.position.set(w * FOIL_X, NOTE_H_M * FOIL_Y, s === 0 ? FOIL_LIFT_M : -FOIL_LIFT_M);
        foil.scale.set(w * FOIL_W, NOTE_H_M * FOIL_H, 1);
      }
      const a = rnd() * Math.PI * 2,
        d = Math.sqrt(rnd()) * R_M, // sqrt: evenly over the disc
        x = around.x + Math.sin(a) * d,
        z = around.z + Math.cos(a) * d;
      note.position.set(x, groundAt(x, z) + TOP_M + rnd() * TOP_SPREAD_M, z);
      note.rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3);
      note.vy = FALL_MS + rnd() * FALL_SPREAD_MS;
      note.sway = 0.4 + rnd() * 0.5;
      note.phase = rnd() * 6.3;
      note.sx = (rnd() - 0.5) * 6;
      note.sy = (rnd() - 0.5) * 4;
      note.sz = (rnd() - 0.5) * 6;
      note.lieT = -1;
      note.material.opacity = 1;
      note.foils[0].material.opacity = 1;
      note.visible = true;
    }
  }

  update(dt: number) {
    const { groundAt } = this.g;
    this.g.camera.getWorldPosition(_p); // once a frame, for every note's glint
    for (const note of this.notes) {
      if (!note.visible) continue;
      if (note.lieT < 0) {
        note.phase += dt * 2.2;
        note.position.x += Math.cos(note.phase) * note.sway * dt;
        note.position.z += Math.sin(note.phase * 0.7) * note.sway * dt;
        note.position.y -= note.vy * dt;
        note.rotation.x += note.sx * dt;
        note.rotation.y += note.sy * dt;
        note.rotation.z += note.sz * dt;
        const g = groundAt(note.position.x, note.position.z) + 0.02;
        if (note.position.y <= g) {
          note.position.y = g;
          note.rotation.set(-Math.PI / 2, 0, note.rotation.z); // lands flat, turned whichever way it fell
          note.lieT = 0;
        }
      } else {
        note.lieT += dt;
        const f = note.lieT - LIE_S;
        if (f >= FADE_S) note.visible = false;
        else {
          note.material.opacity = f > 0 ? 1 - f / FADE_S : 1;
          note.foils[0].material.opacity = note.material.opacity;
        }
      }
      if (note.visible) this.glint(note);
    }
  }

  // brightens the foil by how nearly it mirrors the sun into the camera, and a little by how squarely it faces it
  private glint(note: Note) {
    _n.set(0, 0, 1).applyQuaternion(note.quaternion);
    _v.copy(_p).sub(note.position).normalize();
    let facing = _n.dot(_v);
    const back = facing < 0;
    if (back) {
      _n.negate(); // the back is foiled too
      facing = -facing;
    }
    // only the side you see: the other is culled anyway, and would still cost a draw call
    note.foils[0].visible = !back;
    note.foils[1].visible = back;
    _r.copy(_n)
      .multiplyScalar(2 * facing)
      .sub(_v); // the view ray mirrored off the note
    // SUN_DIR is the moon's by night, so the light's own sparkle scales the flash, as it does the water's
    const light = this.g.glint(),
      spec = Math.max(0, _r.dot(SUN_DIR)) ** GLINT_POW * light,
      k = Math.min(1, spec + FACING_GLOW * facing * Math.min(1, 0.3 + light));
    note.foils[0].material.color.lerpColors(FOIL_DIM, FOIL_BRIGHT, k);
  }
}

/** A note's width in the world (m), from its real width: the series is one height and grows wider with its value. */
function widthM(d: Denomination) {
  return (NOTE_H_M * d.widthMm) / REAL_H_MM;
}

// a small crown, centred on (x, y) at its base
function crown(c: CanvasRenderingContext2D, x: number, y: number) {
  c.beginPath();
  c.moveTo(x - 5, y);
  c.lineTo(x - 5, y - 6);
  c.lineTo(x - 2.5, y - 3);
  c.lineTo(x, y - 8);
  c.lineTo(x + 2.5, y - 3);
  c.lineTo(x + 5, y - 6);
  c.lineTo(x + 5, y);
  c.closePath();
  c.fill();
}
