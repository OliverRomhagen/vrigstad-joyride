// The shop's floating coin, over the kiosk and the pantmaskin at Hemköp, drawn as a Swedish tiokrona: Nordic gold with a raised rim, a profile in relief on its face
// with the legend running round it, and on its back the three crowns over a 10. The icon turns, so both sides show
// (render/mark-meshes.ts). The legend's letters are blocks too small to read, in relief with no ink: inked, fifty of them
// would smudge into a dark band at any distance the icon is seen from.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MARK_COLOUR, MarkPurpose } from '#game/interactions';
import { bakeInkEdges } from './ink-edges';
import { INK_EDGE_ATTRIBUTE } from './ink-flag';
import { INK_CREASE_DEG } from './toon-style';

/** the coin's radius and thickness (m), the rim's width, and how far the relief stands proud of the field (m) */
const RADIUS_M = 0.4,
  THICK_M = 0.12,
  RIM_M = 0.05,
  RIM_PROUD_M = 0.016,
  RELIEF_M = 0.014,
  LETTER_M = 0.009;
/** the legend's ring: its middle's radius and its letters' height (m) */
const LEGEND_R_M = 0.298,
  LETTER_H_M = 0.036;
const SEGMENTS = 40;
/** how far over the face's true middle a design sits (m): a circle's exact middle looks low to the eye */
const OPTICAL_LIFT_M = 0.008;

/** Nordic gold in the shop's colour, the field a shade deeper so the relief reads against it */
const GOLD = MARK_COLOUR[MarkPurpose.SHOP],
  FIELD = '#d4a21e',
  HIGHLIGHT = '#f8d868'; // the relief's top, catching the light as worn brass does

// What the obverse says: along the top clockwise, and along the foot, as the coin does. Blocks, not glyphs: at the size
// of the icon only their rhythm shows. The top is filler in the rhythm of the real coin's: the king's name needs the
// maintainers' go-ahead (#3085)
const LEGEND_TOP = 'XXXX XXI XXXXXX·XXXXIXXX XXXXXX',
  LEGEND_FOOT = 'FÖR SVERIGE I TIDEN';
/** how many letters' steps of blank ring part the top's legend from the foot's, at each end */
const LEGEND_GAP_STEPS = 2;

type Paint = (parts: [THREE.BufferGeometry, string][]) => THREE.BufferGeometry;

/** The tiokrona, its front (the profile) along +z, about 0.8 m across; inked but for its letters. */
export function tiokronaGeometry(mergeGeo: Paint): THREE.BufferGeometry {
  const face = RADIUS_M - RIM_M,
    half = THICK_M / 2,
    up = reverseUpM(),
    inked = mergeGeo([
      [disc(face, THICK_M), FIELD],
      [extruded(ringShape(RADIUS_M, face), THICK_M + 2 * RIM_PROUD_M), GOLD],
      ...proud(profileParts(), half, RELIEF_M),
      ...proud(profileDetails(), half, RELIEF_M * 1.5), // a step prouder than the head they sit on
      ...toBack(proud(reverseParts(), half, RELIEF_M), up),
    ]);
  bakeInkEdges(inked, INK_CREASE_DEG);
  const letters = mergeGeo([...proud(legend(), half, LETTER_M), ...toBack(proud(kronorRow(), half, LETTER_M), up)]);
  letters.setAttribute(INK_EDGE_ATTRIBUTE, noInk(letters.getAttribute('position').count));
  const coin = mergeGeometries([inked, letters]);
  if (!coin) throw new Error('tiokrona: its parts have different attributes');
  return coin;
}

/**
 * How far the reverse's crowns, 10 and KRONOR move up (m) to sit in the middle of the face, a little over it as the eye
 * wants: measured from the shapes, so they stay centred when one changes.
 */
function reverseUpM() {
  let lo = Infinity,
    hi = -Infinity;
  for (const [shape] of [...reverseParts(), ...kronorRow()])
    for (const p of shape.getPoints()) {
      lo = Math.min(lo, p.y);
      hi = Math.max(hi, p.y);
    }
  return OPTICAL_LIFT_M - (lo + hi) / 2;
}

/** the reverse's parts moved `upM` and turned to the back: drawn facing them, they read right from behind */
const toBack = (parts: [THREE.BufferGeometry, string][], upM: number) =>
  parts.map(([g, c]): [THREE.BufferGeometry, string] => [g.translate(0, upM, 0).rotateY(Math.PI), c]);

/** flat shapes on the face, pushed out from it by `depthM`, each in its colour */
function proud(parts: [THREE.Shape, string][], faceZ: number, depthM: number): [THREE.BufferGeometry, string][] {
  return parts.map(([shape, colour]) => [
    new THREE.ExtrudeGeometry(shape, { depth: depthM, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, faceZ),
    colour,
  ]);
}

/** every edge of every triangle without ink, as bakeInkEdges marks a triangle none of whose edges it inks */
function noInk(corners: number) {
  const edge = new Uint8Array(corners * 4);
  for (let i = 0; i < corners; i++) edge.set([255, 255, 255, 0], i * 4);
  return new THREE.BufferAttribute(edge, 4, true);
}

const disc = (r: number, depthM: number) => new THREE.CylinderGeometry(r, r, depthM, SEGMENTS).rotateX(Math.PI / 2);

const extruded = (shape: THREE.Shape, depthM: number) =>
  new THREE.ExtrudeGeometry(shape, { depth: depthM, bevelEnabled: false, curveSegments: SEGMENTS / 4 }).translate(
    0,
    0,
    -depthM / 2,
  );

function ringShape(outer: number, inner: number) {
  const s = new THREE.Shape().absarc(0, 0, outer, 0, 2 * Math.PI, false),
    hole = new THREE.Path().absarc(0, 0, inner, 0, 2 * Math.PI, true);
  s.holes.push(hole);
  return s;
}

const ellipse = (x: number, y: number, rx: number, ry: number) =>
  new THREE.Shape().absellipse(x, y, rx, ry, 0, 2 * Math.PI, false, 0);

/**
 * A man's head in profile, looking left with a short curly crop, cut off at the neck as a coin's portrait is. Drawn as a
 * type, not a likeness: the nose, the lips, the chin and the curls say "a king on a coin" at the icon's size.
 */
function profileParts(): [THREE.Shape, string][] {
  const head = new THREE.Shape(),
    front: [number, number][] = [
      [-0.045, -0.215], // the neck's cut, at its front
      [-0.055, -0.13], // the throat
      [-0.085, -0.095],
      [-0.125, -0.088], // under the chin
      [-0.14, -0.065], // the chin
      [-0.132, -0.047],
      [-0.146, -0.036], // the lower lip
      [-0.138, -0.024],
      [-0.15, -0.012], // the upper lip
      [-0.148, 0.002],
      [-0.186, 0.018], // the tip of the nose
      [-0.152, 0.068], // its bridge
      [-0.158, 0.088], // the brow
      [-0.146, 0.124], // the forehead
      [-0.126, 0.152], // the hairline
    ];
  head.moveTo(0.105, -0.215);
  for (const [x, y] of front) head.lineTo(x, y);
  // the crop: an arc over the skull from the hairline to the nape, rippled into curls
  const cx = 0.0,
    cy = 0.045,
    from = Math.atan2(0.152 - cy, -0.126 - cx),
    to = Math.atan2(-0.06 - cy, 0.118 - cx), // the nape, clockwise round over the top
    steps = 44;
  for (let i = 1; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps,
      curl = 0.007 * Math.abs(Math.sin(i * 1.7)),
      r = 0.158 + curl;
    head.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  head.lineTo(0.098, -0.12); // the back of the neck
  head.closePath();
  return [[head, GOLD]];
}

/** the curls and the ear on the head */
function profileDetails(): [THREE.Shape, string][] {
  const curls = [
    [-0.06, 0.15],
    [-0.01, 0.17],
    [0.04, 0.16],
    [0.085, 0.12],
    [0.12, 0.045], // clear of its neighbours: two curls overlapping at one height would flicker
    [0.02, 0.115],
    [0.07, 0.075],
    [-0.04, 0.105],
  ].map(([x, y]): [THREE.Shape, string] => [ellipse(x, y, 0.024, 0.017), HIGHLIGHT]);
  return [[ellipse(0.045, 0.005, 0.022, 0.034), HIGHLIGHT], ...curls];
}

/** The reverse: the three crowns, two over one, over a large 10, as the coin has. Drawn facing it; turned to the back after. */
function reverseParts(): [THREE.Shape, string][] {
  return [
    [crown(-0.1, 0.13), GOLD],
    [crown(0.1, 0.13), GOLD],
    [crown(0, 0.02), GOLD],
    [one(-0.075, -0.14), GOLD],
    [zero(0.055, -0.14), GOLD],
  ];
}

/** one crown, its band's middle at (x, y): a band with three points, the middle one tallest */
function crown(x: number, y: number) {
  const w = 0.065,
    h = 0.095,
    s = new THREE.Shape();
  s.moveTo(x - w, y - h / 2);
  s.lineTo(x + w, y - h / 2);
  s.lineTo(x + w, y - h * 0.1);
  s.lineTo(x + w * 1.2, y + h / 2); // the right point
  s.lineTo(x + w * 0.5, y + h * 0.08);
  s.lineTo(x, y + h * 0.62); // the middle point
  s.lineTo(x - w * 0.5, y + h * 0.08);
  s.lineTo(x - w * 1.2, y + h / 2); // the left point
  s.lineTo(x - w, y - h * 0.1);
  s.closePath();
  return s;
}

/** a 1 centred at (x, y), 0.16 m tall */
function one(x: number, y: number) {
  const s = new THREE.Shape(),
    w = 0.02,
    h = 0.08;
  s.moveTo(x - w, y - h);
  s.lineTo(x + w, y - h);
  s.lineTo(x + w, y + h);
  s.lineTo(x - w * 0.4, y + h);
  s.lineTo(x - w * 2.6, y + h * 0.62); // its flag
  s.lineTo(x - w * 2.2, y + h * 0.42);
  s.lineTo(x - w, y + h * 0.62);
  s.closePath();
  return s;
}

/** a 0 centred at (x, y), as tall as the 1 */
function zero(x: number, y: number) {
  const s = ellipse(x, y, 0.06, 0.08);
  s.holes.push(new THREE.Path().absellipse(x, y, 0.03, 0.05, 0, 2 * Math.PI, true, 0));
  return s;
}

/**
 * Where the legend's two arcs run (degrees from +x, counterclockwise), from the first letter's middle to the last's: the
 * top clockwise over 90°, the foot counterclockwise under 270°, both at one step a letter, so the two fill the ring with
 * the same rhythm and a gap of `LEGEND_GAP_STEPS` steps between them at each end.
 */
export function legendArcs() {
  const topSteps = [...LEGEND_TOP].length - 1,
    footSteps = [...LEGEND_FOOT].length - 1,
    stepDeg = 360 / (topSteps + footSteps + 2 * LEGEND_GAP_STEPS),
    topHalf = (topSteps * stepDeg) / 2,
    footHalf = (footSteps * stepDeg) / 2;
  return {
    stepDeg,
    top: { fromDeg: 90 + topHalf, toDeg: 90 - topHalf },
    foot: { fromDeg: 270 - footHalf, toDeg: 270 + footHalf },
  };
}

/** the legend, a block for each letter round the rim: the top reads clockwise from the left, the foot along the bottom */
function legend(): [THREE.Shape, string][] {
  const { top, foot } = legendArcs();
  return [
    ...arcOfBlocks(LEGEND_TOP, top.fromDeg, top.toDeg),
    ...arcOfBlocks(LEGEND_FOOT, foot.fromDeg, foot.toDeg),
  ].map(s => [s, GOLD]);
}

/** "KRONOR" under the 10 on the reverse, in a straight row as the coin's value */
function kronorRow(): [THREE.Shape, string][] {
  const word = 'KRONOR',
    step = 0.034,
    y = -0.262;
  return [...word].map((_, i): [THREE.Shape, string] => {
    const x = (i - (word.length - 1) / 2) * step;
    return [block(x, y, Math.PI / 2, step * 0.62, LETTER_H_M * 0.8), GOLD]; // upright
  });
}

/** a letter's width, as a share of its step: narrow ones narrow, the dot a speck */
const widthOf = (ch: string) => (ch === 'I' ? 0.28 : ch === '·' ? 0.3 : ch === 'M' || ch === 'W' ? 0.8 : 0.62);

/** one block per letter of `text`, spaced evenly from `fromDeg` to `toDeg` (degrees from +x, counterclockwise) */
function arcOfBlocks(text: string, fromDeg: number, toDeg: number) {
  const out: THREE.Shape[] = [],
    chars = [...text],
    stepDeg = (toDeg - fromDeg) / (chars.length - 1),
    stepM = Math.abs(THREE.MathUtils.degToRad(stepDeg)) * LEGEND_R_M;
  chars.forEach((ch, i) => {
    if (ch === ' ') return;
    const a = THREE.MathUtils.degToRad(fromDeg + stepDeg * i),
      h = ch === '·' ? LETTER_H_M * 0.3 : LETTER_H_M;
    out.push(block(LEGEND_R_M * Math.cos(a), LEGEND_R_M * Math.sin(a), a, stepM * widthOf(ch), h));
  });
  return out;
}

/** a rectangle `w` along and `h` across, centred at (x, y), its height along the angle `a` (radians) from the middle */
function block(x: number, y: number, a: number, w: number, h: number) {
  const radial = new THREE.Vector2(Math.cos(a), Math.sin(a)),
    along = new THREE.Vector2(-radial.y, radial.x),
    s = new THREE.Shape(),
    corner = (u: number, v: number) =>
      new THREE.Vector2(x + along.x * u + radial.x * v, y + along.y * u + radial.y * v);
  const pts = [corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2)];
  s.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) s.lineTo(p.x, p.y);
  s.closePath();
  return s;
}
