// The empty cans that lie about the village, and the pantmaskin at Hemköp that takes them back (src/game/sim/cans.ts).
// The can is a Smålands Pilsner, the village's own riff on a pilsner can: a short lathe-turned cylinder, its label
// painted once into a small canvas, shared by every can. The machine is boxes, inked as the props are, with a face
// that shows how many cans it has counted. Rendering only.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { CanField, CanSpot } from '#game/sim/cans';
import { PANTMASKIN } from '#world/landmarks';
import { makeRnd } from '#world/random';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxPart, mergeGeo, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** a can's height and radius (m): a 33 cl can, 12 cm by 6.6 cm */
const CAN_H_M = 0.12,
  CAN_R_M = 0.033;
const CAN_SIDES = 14;
// the rings the can is turned from, bottom up, as (radius, height) in m: the domed foot, the body, the shoulder in to
// the neck, the rim and the lid sunk inside it
const CAN_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0.003],
  [0.026, 0],
  [0.031, 0.003],
  [CAN_R_M, 0.009],
  [CAN_R_M, 0.104],
  [0.028, 0.114],
  [0.0272, 0.12],
  [0.0245, 0.12],
  [0, 0.1175],
];
// where the label's print starts and ends up the can's side, as shares of its height: below and above it the can is bare metal
const PRINT_FROM = 0.009 / CAN_H_M,
  PRINT_TO = 0.104 / CAN_H_M;
// the folds are softer than a box's: at 40° only the foot's edge and the rim's top get a line, not each of the 14 sides
// nor the shoulder, which reads by its shading
const CAN_CREASE_DEG = 40;

const LABEL_W = 256,
  LABEL_H = 128;
// the label's pixel sizes were drawn at 512 wide: scaled with it
const PX = LABEL_W / 512;
// the label's colours (sRGB, as the canvas paints them)
const LABEL = {
  NIGHT: '#0b2350', // the deep blue at the top
  GLOW: '#5f9ad8', // the lighter blue glowing at the horizon, behind the forest
  RED: '#c8202b',
  WHITE: '#f7f4ea',
  SPRUCE: '#0a1a24',
  FALU: '#a4282a',
  METAL: '#c9ccd0',
  METAL_DARK: '#8f949a',
} as const;
/** the year on the can: the church's (Scholander, 1865), the oldest year the village's own landmarks give */
const CAN_YEAR = 1865;

// a canvas y for a share of the can's height, measured from its foot
const rowAt = (share: number) => (1 - share) * LABEL_H;

/** Paints the label all the way round: the print twice, so one faces you whichever way the can lies. */
function paintLabel(g: CanvasRenderingContext2D) {
  const top = rowAt(PRINT_TO),
    bottom = rowAt(PRINT_FROM),
    tall = bottom - top;
  // bare metal above and below the print: the shoulder and lid, and the foot
  const metal = g.createLinearGradient(0, 0, 0, LABEL_H);
  metal.addColorStop(0, LABEL.METAL);
  metal.addColorStop(0.5, LABEL.METAL_DARK);
  metal.addColorStop(1, LABEL.METAL);
  g.fillStyle = metal;
  g.fillRect(0, 0, LABEL_W, LABEL_H);
  // the night sky, lighter towards the forest's edge
  const horizon = top + tall * 0.78;
  const sky = g.createLinearGradient(0, top, 0, horizon);
  sky.addColorStop(0, LABEL.NIGHT);
  sky.addColorStop(0.7, '#1d4c8f');
  sky.addColorStop(1, LABEL.GLOW);
  g.fillStyle = sky;
  g.fillRect(0, top, LABEL_W, tall);
  forest(g, horizon, bottom);
  // the two thin red stripes at the top with the strength between them, all the way round
  g.fillStyle = LABEL.RED;
  g.fillRect(0, top + tall * 0.035, LABEL_W, tall * 0.025);
  g.fillRect(0, top + tall * 0.135, LABEL_W, tall * 0.025);
  g.fillStyle = LABEL.WHITE;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const x of [LABEL_W * 0.25, LABEL_W * 0.75]) {
    g.font = `bold ${Math.round(tall * 0.06)}px Helvetica, Arial, sans-serif`;
    g.fillText('ALK. 5,2% VOL.', x, top + tall * 0.098);
    g.font = `bold italic ${Math.round(tall * 0.2)}px Georgia, 'Times New Roman', serif`;
    g.fillText('Smålands', x, top + tall * 0.31);
    g.font = `bold ${Math.round(tall * 0.085)}px Georgia, 'Times New Roman', serif`;
    spaced(g, 'PILSNER', x, top + tall * 0.47, tall * 0.02);
    g.font = `${Math.round(tall * 0.055)}px Georgia, 'Times New Roman', serif`;
    spaced(g, `SEDAN ${CAN_YEAR}`, x, top + tall * 0.57, tall * 0.012);
  }
}

// letters set a little apart, as small capitals are on a label
function spaced(g: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) {
  const widths = [...text].map(ch => g.measureText(ch).width),
    total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  let at = x - total / 2;
  g.textAlign = 'left';
  for (const [i, ch] of [...text].entries()) {
    g.fillText(ch, at, y);
    at += widths[i]! + gap;
  }
  g.textAlign = 'center';
}

// a cheap repeatable wobble in 0–1, so the trees differ without a random number (the label is the same on every page)
const wobble = (i: number) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/** The dark spruce forest along the foot of the print, two red falu houses and a gärdsgård in front, wrapping seamlessly. */
function forest(g: CanvasRenderingContext2D, horizon: number, bottom: number) {
  const deep = bottom - horizon;
  g.fillStyle = LABEL.SPRUCE;
  g.fillRect(0, horizon + deep * 0.55, LABEL_W, bottom - horizon - deep * 0.55);
  const trees = 26;
  for (let i = 0; i < trees; i++) {
    const x = (i + wobble(i) * 0.6) * (LABEL_W / trees),
      h = deep * (0.75 + wobble(i + 50) * 0.55),
      w = h * 0.36;
    for (const dx of [0, -LABEL_W, LABEL_W]) {
      // a spruce: a narrow triangle in three tiers
      g.beginPath();
      g.moveTo(x + dx, bottom - h);
      g.lineTo(x + dx + w / 2, bottom - deep * 0.15);
      g.lineTo(x + dx - w / 2, bottom - deep * 0.15);
      g.closePath();
      g.fill();
    }
  }
  // two small falu houses, one under each print, in a glade
  for (const cx of [LABEL_W * 0.18, LABEL_W * 0.68]) {
    const w = deep * 0.42,
      h = deep * 0.22,
      y = bottom - deep * 0.12;
    g.fillStyle = LABEL.FALU;
    g.fillRect(cx - w / 2, y - h, w, h);
    g.fillStyle = LABEL.SPRUCE;
    g.beginPath();
    g.moveTo(cx - w / 2 - 2 * PX, y - h);
    g.lineTo(cx, y - h - deep * 0.16);
    g.lineTo(cx + w / 2 + 2 * PX, y - h);
    g.closePath();
    g.fill();
    g.fillStyle = LABEL.WHITE;
    g.fillRect(cx - w * 0.3, y - h * 0.7, w * 0.14, h * 0.35); // a window with white trim
    g.fillRect(cx + w * 0.12, y - h * 0.7, w * 0.14, h * 0.35);
  }
  // the gärdsgård along the bottom: slanted rails between upright pairs of posts, pale against the dark
  g.strokeStyle = '#b9a98a';
  g.lineWidth = 2 * PX;
  const fenceY = bottom - deep * 0.06,
    rail = deep * 0.13,
    step = 9 * PX;
  for (let x = -step; x < LABEL_W + step; x += step) {
    g.beginPath();
    g.moveTo(x, fenceY);
    g.lineTo(x + step, fenceY - rail);
    g.stroke();
  }
  g.lineWidth = 1.5 * PX;
  for (let x = 0; x < LABEL_W; x += step * 3) {
    g.beginPath();
    g.moveTo(x, fenceY + 2 * PX);
    g.lineTo(x, fenceY - rail - 3 * PX);
    g.stroke();
  }
}

// made once for the page's life and shared by every can, the workbench's too: whatever frees a can's mesh one day must
// leave these be
let canMade: { geo: THREE.BufferGeometry; mat: THREE.MeshLambertMaterial } | null = null;

/** The can's geometry, standing on its foot, and its label material: one of each for every can there is. */
function canModel(doc: Document = document): { geo: THREE.BufferGeometry; mat: THREE.MeshLambertMaterial } {
  if (canMade) return canMade;
  const geo = new THREE.LatheGeometry(
    CAN_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)),
    CAN_SIDES,
  );
  // the label runs up the can by height, not by the profile's points, so the print lands on the straight side
  const pos = geo.getAttribute('position'),
    uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getY(i) / CAN_H_M);
  bakeInkEdges(geo, CAN_CREASE_DEG);
  const canvas = doc.createElement('canvas');
  canvas.width = LABEL_W;
  canvas.height = LABEL_H;
  paintLabel(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: read as linear it would show paler than painted
  map.anisotropy = 4;
  canMade = { geo, mat: new THREE.MeshLambertMaterial({ map }) };
  return canMade;
}

/** How a can lies: on its side, or squashed flat by a foot or a tyre, for variety. */
export const CanPose = { STANDING: 'standing', LYING: 'lying', CRUSHED: 'crushed' } as const;
export type CanPose = (typeof CanPose)[keyof typeof CanPose];
const CRUSH_SQUASH = 0.55; // a crushed can's height across its side, as a share of its round

/** One can at (0, 0, 0) on the ground, its axis along `h` when it lies: for the workbench and a single can. */
export function canMesh(pose: CanPose, h = 0, doc: Document = document): THREE.Object3D {
  const { geo, mat } = canModel(doc),
    mesh = new THREE.Mesh(geo, mat);
  mesh.userData[INK_FLAG] = true;
  mesh.castShadow = true;
  if (pose === CanPose.STANDING) return mesh;
  canMatrix(pose, 0, 0, 0, h, mesh.matrix);
  mesh.matrixAutoUpdate = false;
  mesh.matrixWorldNeedsUpdate = true;
  return mesh;
}

const _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _lie = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2),
  _turn = new THREE.Quaternion(),
  _up = new THREE.Vector3(0, 1, 0),
  _centre = new THREE.Matrix4();

/**
 * Where a can lying at (x, y, z) on the ground goes, its axis along heading `h` (rad): turned onto its side and its middle
 * lifted to its radius, or for a crushed one squashed down across its round; `scale` makes it bigger than life. Writes
 * into `out`.
 */
function canMatrix(pose: CanPose, x: number, y: number, z: number, h: number, out: THREE.Matrix4, scale = 1) {
  if (pose === CanPose.STANDING) return out.makeTranslation(x, y, z);
  const crushed = pose === CanPose.CRUSHED,
    // lying, the model's x is up after the turn, so the squash goes on its x; a crushed can spreads a little sideways
    squash = crushed ? CRUSH_SQUASH : 1;
  _turn.setFromAxisAngle(_up, -h + Math.PI / 2);
  _q.multiplyQuaternions(_turn, _lie);
  _p.set(x, y + CAN_R_M * squash * scale, z);
  _s.set(squash * scale, (crushed ? 0.9 : 1) * scale, (crushed ? 1.18 : 1) * scale);
  out.compose(_p, _q, _s);
  // the model stands on its foot: move it so it turns about its middle
  return out.multiply(_centre.makeTranslation(0, -CAN_H_M / 2, 0));
}

// ---------- the pantmaskin ----------
/** the machine's size (m): its footprint the world's (PANTMASKIN), a head taller than a person, its front to +z */
const PANT_MACHINE = {
  w: PANTMASKIN.u1 - PANTMASKIN.u0,
  h: 1.9,
  d: PANTMASKIN.v1 - PANTMASKIN.v0,
} as const;
const MACHINE = {
  SHELL: '#e3e6e4',
  FRONT: '#cdd2d1',
  HOLE_RIM: '#9aa0a3',
  HOLE: '#121619',
  SLOT: '#23282b',
  PLINTH: '#6c7174',
  GREEN: '#2f8f46',
} as const;
// where the hole is, up its front (m), and its radius
const HOLE_Y_M = 1.02,
  HOLE_R_M = 0.1;
// the face's screen and sign, on a plane over the front panel: where it is and how big (m)
const FACE = { y: 1.48, w: 0.62, h: 0.46 } as const;
const FACE_W = 256,
  FACE_H = 190;

const MACHINE_PARTS: BoxPart[] = [
  // the shell stops under the hood, whose top is the machine's: two tops at one height would fight over the pixels
  [PANT_MACHINE.w, PANT_MACHINE.h - 0.12, PANT_MACHINE.d, 0, 0.08 + (PANT_MACHINE.h - 0.12) / 2, 0, MACHINE.SHELL],
  [PANT_MACHINE.w - 0.04, 0.08, PANT_MACHINE.d - 0.06, 0, 0.04, 0, MACHINE.PLINTH],
  // the front panel, a little proud of the shell, and the hood over it
  [PANT_MACHINE.w - 0.12, 1.32, 0.03, 0, 1.12, PANT_MACHINE.d / 2 + 0.015, MACHINE.FRONT],
  [PANT_MACHINE.w + 0.04, 0.08, PANT_MACHINE.d + 0.08, 0, PANT_MACHINE.h - 0.04, 0.02, MACHINE.SHELL],
  // the receipt slot under the face, and the button beside it
  [0.16, 0.025, 0.03, -0.12, 0.66, PANT_MACHINE.d / 2 + 0.03, MACHINE.SLOT],
  [0.07, 0.07, 0.03, 0.16, 0.66, PANT_MACHINE.d / 2 + 0.035, MACHINE.GREEN],
  // a kick plate at the foot of the front
  [PANT_MACHINE.w - 0.12, 0.3, 0.02, 0, 0.26, PANT_MACHINE.d / 2 + 0.01, '#b9bfbf'],
];

/** The machine's face: a green Pant sign over a small screen with the count of cans fed in. Repainted when it changes. */
export class PantFace {
  readonly texture: THREE.CanvasTexture;
  private readonly g: CanvasRenderingContext2D;
  private shown: string | null = null;

  constructor(doc: Document) {
    const canvas = doc.createElement('canvas');
    canvas.width = FACE_W;
    canvas.height = FACE_H;
    this.g = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.show('0');
  }

  /** What the screen says: the cans counted, or a word such as the opening hour. Only repaints when it changes. */
  show(text: string) {
    if (text === this.shown) return;
    this.shown = text;
    const g = this.g;
    g.fillStyle = MACHINE.FRONT;
    g.fillRect(0, 0, FACE_W, FACE_H);
    g.fillStyle = MACHINE.GREEN;
    g.fillRect(14, 8, FACE_W - 28, 62);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 46px Helvetica, Arial, sans-serif';
    g.fillText('Pant', FACE_W / 2, 41);
    // the screen: green digits on black, in a dark bezel
    g.fillStyle = '#3a4044';
    g.fillRect(40, 84, FACE_W - 80, 94);
    g.fillStyle = '#0c1410';
    g.fillRect(50, 94, FACE_W - 100, 74);
    g.fillStyle = '#7dff9a';
    g.font = `bold ${text.length > 5 ? 28 : 54}px 'Courier New', monospace`;
    g.fillText(text, FACE_W / 2, 132);
    this.texture.needsUpdate = true;
  }
}

/** The pantmaskin, standing on (0, 0, 0) with its front to +z: its boxes, the hole cans go in, and its face. */
export function pantMachineMesh(face: PantFace): THREE.Group {
  const group = new THREE.Group();
  // the round hole: a dark disc in a grey rim, turned to face out of the front, in the boxes' one geometry
  const rim = new THREE.CylinderGeometry(HOLE_R_M + 0.03, HOLE_R_M + 0.03, 0.04, 16)
      .rotateX(Math.PI / 2)
      .translate(0, HOLE_Y_M, PANT_MACHINE.d / 2 + 0.03),
    // a thin dark disc on the rim's face, its front 2 mm proud of it
    hole = new THREE.CylinderGeometry(HOLE_R_M, HOLE_R_M, 0.004, 16)
      .rotateX(Math.PI / 2)
      .translate(0, HOLE_Y_M, PANT_MACHINE.d / 2 + 0.05);
  const geo = mergeGeo([...MACHINE_PARTS.map(boxPart), [rim, MACHINE.HOLE_RIM], [hole, MACHINE.HOLE]]);
  bakeInkEdges(geo, INK_CREASE_DEG);
  const body = new THREE.Mesh(geo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(FACE.w, FACE.h),
    new THREE.MeshLambertMaterial({ map: face.texture }),
  );
  facePlane.position.set(0, FACE.y, PANT_MACHINE.d / 2 + 0.032);
  facePlane.receiveShadow = true; // or the sign would glow in the house's shade
  // the boxes inked as the props are; the face is printed on the panel, with no line round it
  body.userData[INK_FLAG] = true;
  group.add(body, facePlane);
  return group;
}

// ---------- in the village ----------
/**
 * how much bigger than life a can lies in the village: at 12 cm it was a few pixels from a step away, and a player has to
 * spot one from 10 to 15 m. The workbench shows it life-size
 */
const CAN_SHOWN_SCALE = 2.8;
// the glint: the sun off a can's metal, a short sparkle now and then, the only tell where one lies. Finding them is the
// game, so no glow: none at night, and none at all for someone who asked for less motion
const GLINT = {
  SIZE_M: 0.5, // across, at its brightest
  LIFT_M: 0.06, // above the can's top, so it isn't buried in it
  FLASH_S: 0.25, // how long a flash lasts
  EVERY_MIN_S: 6, // each can flashes once every 6 to 10 s, its own gap and moment, seeded
  EVERY_MAX_S: 10,
  SEED: 0x91a7,
} as const;
const GLINT_TEXELS = 64;
const _m = new THREE.Matrix4(),
  _glintPos = new THREE.Vector3(),
  _glintScale = new THREE.Vector3();

// the sparkle: a soft dot with four thin rays, white on black, added onto what's behind it
function glintTexture(doc: Document): THREE.CanvasTexture {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = GLINT_TEXELS;
  const g = canvas.getContext('2d')!,
    c = GLINT_TEXELS / 2;
  const dot = g.createRadialGradient(c, c, 0, c, c, c * 0.35);
  dot.addColorStop(0, '#ffffff');
  dot.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = dot;
  g.fillRect(0, 0, GLINT_TEXELS, GLINT_TEXELS);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
  ]) {
    const ray = g.createLinearGradient(c - dx * c, c - dy * c, c + dx * c, c + dy * c);
    ray.addColorStop(0, 'rgba(255,255,255,0)');
    ray.addColorStop(0.5, '#ffffff');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ray;
    if (dx) g.fillRect(0, c - 1, GLINT_TEXELS, 2);
    else g.fillRect(c - 1, 0, 2, GLINT_TEXELS);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/**
 * The day's cans where they lie (sim/cans.ts): one instanced draw for them all, rewritten only when one is taken or laid
 * or a day turns, and a glint over each, one more instanced draw of small squares turned to the camera (a point has no
 * size on WebGPU).
 */
export class CanProps {
  private readonly mesh: THREE.InstancedMesh;
  private readonly glints: THREE.InstancedMesh;
  private readonly spots: readonly CanSpot[];
  private readonly groundBySpot: number[];
  // by spot: how often its can glints (s) and when in that gap, so no two flash together
  private readonly glintEveryBySpot: Float32Array;
  private readonly glintAtBySpot: Float32Array;
  // by drawn can, the spot it lies at and where its glint hangs
  private readonly spotByGlint: Int16Array;
  private readonly glintAt: Float32Array;
  private drawnVersion = -1;

  constructor(
    scene: THREE.Scene,
    spots: readonly CanSpot[],
    groundAt: (x: number, z: number) => number,
    doc: Document,
  ) {
    const { geo, mat } = canModel(doc);
    this.spots = spots;
    this.groundBySpot = spots.map(s => groundAt(s.x, s.z));
    const rnd = makeRnd(GLINT.SEED);
    this.glintEveryBySpot = new Float32Array(spots.length);
    this.glintAtBySpot = new Float32Array(spots.length);
    for (let i = 0; i < spots.length; i++) {
      const every = GLINT.EVERY_MIN_S + rnd() * (GLINT.EVERY_MAX_S - GLINT.EVERY_MIN_S);
      this.glintEveryBySpot[i] = every;
      this.glintAtBySpot[i] = rnd() * every;
    }
    this.spotByGlint = new Int16Array(spots.length);
    this.glintAt = new Float32Array(spots.length * 3);
    this.mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    this.mesh.count = 0;
    this.mesh.receiveShadow = true; // no shadow of its own: a can's is under a shadow map's texel
    // spread over the whole village: three works out an instanced mesh's bounds once, at its first cull, so cans laid
    // after that would be culled by bounds that don't hold them
    this.mesh.frustumCulled = false;
    this.mesh.userData[INK_FLAG] = true; // its outline helps it read as a can from afar
    this.glints = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(GLINT.SIZE_M, GLINT.SIZE_M),
      new THREE.MeshBasicMaterial({
        map: glintTexture(doc),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending, // light added onto what's behind it, so its black corners show nothing
        toneMapped: false,
        fog: true,
      }),
      spots.length,
    );
    this.glints.count = 0;
    this.glints.frustumCulled = false;
    scene.add(this.mesh, this.glints);
  }

  /**
   * Each frame: the cans lying now, and the glints flashing at `timeS` on the drawn clock, facing the camera (its world
   * rotation), only while the sun is up and never when `calm`.
   */
  draw(field: Readonly<CanField>, timeS: number, calm: boolean, sunUp: boolean, facing: THREE.Quaternion) {
    if (field.version !== this.drawnVersion) this.lay(field);
    this.glints.visible = sunUp && !calm;
    if (!this.glints.visible) return;
    const n = this.mesh.count;
    for (let k = 0; k < n; k++) {
      const spot = this.spotByGlint[k]!,
        every = this.glintEveryBySpot[spot]!,
        into = (((timeS - this.glintAtBySpot[spot]!) % every) + every) % every;
      // a flash swells and fades in FLASH_S; between flashes it has no size, so nothing is drawn
      _glintScale.setScalar(into < GLINT.FLASH_S ? Math.sin((into / GLINT.FLASH_S) * Math.PI) : 0);
      _glintPos.fromArray(this.glintAt, k * 3);
      _m.compose(_glintPos, facing, _glintScale);
      this.glints.setMatrixAt(k, _m);
    }
    this.glints.count = n;
    this.glints.instanceMatrix.needsUpdate = true;
  }

  private lay(field: Readonly<CanField>) {
    this.drawnVersion = field.version;
    let n = 0;
    for (let i = 0; i < this.spots.length; i++) {
      if (!field.lyingBySpot[i]) continue;
      const s = this.spots[i]!,
        y = this.groundBySpot[i]!,
        crushed = field.crushedBySpot[i];
      canMatrix(crushed ? CanPose.CRUSHED : CanPose.LYING, s.x, y, s.z, s.h, _m, CAN_SHOWN_SCALE);
      this.mesh.setMatrixAt(n, _m);
      this.glintAt[n * 3] = s.x;
      this.glintAt[n * 3 + 1] = y + 2 * CAN_R_M * CAN_SHOWN_SCALE * (crushed ? CRUSH_SQUASH : 1) + GLINT.LIFT_M;
      this.glintAt[n * 3 + 2] = s.z;
      this.spotByGlint[n++] = i;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Puts the pantmaskin by Hemköp's door, on the ground at `at`, its face turned by `turnRad` (the house's frame). */
export function placePantMachine(
  scene: THREE.Scene,
  face: PantFace,
  at: { readonly x: number; readonly z: number; readonly turnRad: number },
  groundAt: (x: number, z: number) => number,
) {
  const machine = pantMachineMesh(face);
  machine.position.set(at.x, groundAt(at.x, at.z), at.z);
  machine.rotation.y = -at.turnRad; // the frame's (u, v) turned by its angle into the world's (x, z)
  scene.add(machine);
  return machine;
}
