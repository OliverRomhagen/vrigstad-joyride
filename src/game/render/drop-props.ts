// What drops look like (sim/drops.ts), as in GTA Vice City: the thing itself, waist-high, turning slowly inside a soft
// round glow that faces the camera, its colour saying what it is: lingon red an ostkaka, note blue money, warm cream a
// gun and gold a legendary one. The motion says it too, for whoever can't tell the colours apart: money spins fast, an
// ostkaka's glow breathes. A toon halo, not a light: one camera-facing quad, blended normally, one material per colour.
// The models are built here once for the page's life, so the workbench (docs/plans/npc-drafts/preview.html) shows the
// game's own. Rendering only: reads the drops, never changes them.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { DropKind, dropShows, type GroundDrop, isLegendary } from '#game/sim/drops';
import { col } from '#world/three-legacy';
import { lyingGun } from './gun-preview';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxPart, cached, mergeGeo, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** the glows' colours (sRGB): what each drop is, at a glance */
const GlowColour = {
  HEALTH: '#ff4a5a', // lingon red
  MONEY: '#7a96ff', // a lighter note blue than the notes, to read round them
  WEAPON: '#fff0cc', // warm cream: any gun
  LEGENDARY: '#ffc83d', // gold: a gun with gold leaf
} as const;
type GlowColour = (typeof GlowColour)[keyof typeof GlowColour];

/** the item's middle over the ground (m): waist-high, and how far it bobs (m) and how long a bob takes (s) */
const UP_M = 0.9,
  BOB_M = 0.05,
  BOB_S = 3;
/** how long a turn takes (s): a gun and an ostkaka as slowly as the marks' icons turn (mark-meshes.ts), money fast */
const TURN_S = 4.5,
  MONEY_TURN_S = 1.8;
/** an ostkaka's glow breathes: this much wider at its widest, once every BREATHE_S (s) */
const BREATHE_K = 0.08,
  BREATHE_S = 1.6;
/** the glow across an ostkaka or money (m), and round a gun: its bounding sphere's radius times GUN_HALO_K, no smaller */
const HALO_M = 0.8,
  GUN_HALO_K = 1.6;
/** the halo's texture's size (px): small, as it is drawn half a metre across */
const HALO_PX = 128;

// the ostkaka: a round cake of ten sides with one slice gone (mormor got there first), in a white enamel dish with a
// blue rim, a blob of lingon jam and a little cream on top. About 140 triangles
const CAKE_R_M = 0.17,
  CAKE_H_M = 0.07,
  CAKE_SIDES = 10,
  DISH_R_M = 0.19,
  DISH_H_M = 0.04,
  RIM_H_M = 0.008;
const CAKE_SIDE = '#d9a441',
  CAKE_TOP = '#b97a2e',
  DISH = '#eef0ea',
  DISH_RIM = '#2f5fa8',
  JAM = '#c8203a',
  CREAM = '#fbf6ea';
// the money: a bundle of hundreds held with a wooden clothes peg. About 60 triangles
const NOTE_BLUE = '#6f82c2',
  PAPER_EDGE = '#eef1fa',
  PEG_WOOD = '#c9a77a',
  PEG_STEEL = '#8c9399';
const MONEY_PARTS: BoxPart[] = [
  [0.22, 0.05, 0.11, 0, 0, 0, NOTE_BLUE],
  [0.224, 0.012, 0.114, 0, 0, 0, PAPER_EDGE], // the paper's edge, a pale band round the middle of the stack
  [0.016, 0.01, 0.09, 0.05, 0.031, 0.05, PEG_WOOD], // the peg's two slats, over and under the bundle's long edge
  [0.016, 0.01, 0.09, 0.05, -0.031, 0.05, PEG_WOOD],
  [0.02, 0.072, 0.01, 0.05, 0, 0.08, PEG_STEEL], // its spring, joining them past the edge
];

/** The shared halo texture: greyscale, tinted by each colour's material. Drawn once. */
let haloTexture: THREE.CanvasTexture | null = null;
function haloOf(doc: Pick<Document, 'createElement'>): THREE.CanvasTexture {
  if (haloTexture) return haloTexture;
  const cv = doc.createElement('canvas');
  cv.width = cv.height = HALO_PX;
  const x = cv.getContext('2d'),
    r = HALO_PX / 2;
  if (x) {
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    // a flat inner disc, a crisp ring, a thin dark line just outside it, and a soft fade to the edge: stops by share of
    // the radius, two at one place where it steps
    const stops: [number, string][] = [
      [0, 'rgba(255,255,255,.3)'],
      [0.55, 'rgba(255,255,255,.3)'],
      [0.6, 'rgba(255,255,255,.18)'],
      [0.67, 'rgba(255,255,255,.18)'],
      [0.68, 'rgba(255,255,255,.8)'],
      [0.78, 'rgba(255,255,255,.8)'],
      [0.785, 'rgba(26,26,26,.5)'],
      [0.81, 'rgba(26,26,26,.5)'],
      [0.815, 'rgba(255,255,255,.2)'],
      [1, 'rgba(255,255,255,0)'],
    ];
    for (const [at, c] of stops) g.addColorStop(at, c);
    x.fillStyle = g;
    x.fillRect(0, 0, HALO_PX, HALO_PX);
  }
  haloTexture = new THREE.CanvasTexture(cv);
  haloTexture.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: read as linear it would show paler
  return haloTexture;
}

/** One halo material per colour, shared by every drop of it. */
const haloMats = new Map<GlowColour, THREE.SpriteMaterial>();
function haloMat(colour: GlowColour, doc: Pick<Document, 'createElement'>): THREE.SpriteMaterial {
  let m = haloMats.get(colour);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: haloOf(doc),
      color: col(colour),
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    m.toneMapped = false; // the colour as written, not dulled
    haloMats.set(colour, m);
  }
  return m;
}

// an extruded shape's caps and sides as two geometries, to paint apart
function capsAndSides(g: THREE.BufferGeometry): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const flat = g.index ? g.toNonIndexed() : g,
    pos = flat.getAttribute('position'),
    nor = flat.getAttribute('normal'),
    part = (start: number, count: number) => {
      const out = new THREE.BufferGeometry();
      out.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(pos.array.slice(start * 3, (start + count) * 3), 3),
      );
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nor.array.slice(start * 3, (start + count) * 3), 3));
      return out;
    };
  const [caps, sides] = flat.groups; // ExtrudeGeometry's: the caps first, then the sides
  return [part(caps.start, caps.count), part(sides.start, sides.count)];
}

/** The ostkaka's geometry, its middle at the origin, inked. */
function ostkakaGeo(): THREE.BufferGeometry {
  return cached('drop:ostkaka', () => {
    // nine of ten slices, round from the gap, which faces +x
    const shape = new THREE.Shape(),
      slice = (Math.PI * 2) / CAKE_SIDES;
    shape.moveTo(0, 0);
    for (let i = 0; i < CAKE_SIDES; i++) {
      const a = slice * (i + 0.5);
      shape.lineTo(Math.cos(a) * CAKE_R_M, Math.sin(a) * CAKE_R_M);
    }
    shape.closePath(); // back to the middle: the gap's two cut faces
    const cake = new THREE.ExtrudeGeometry(shape, { depth: CAKE_H_M, bevelEnabled: false, curveSegments: 1 });
    cake.rotateX(-Math.PI / 2); // the shape flat, extruded up
    const baseY = -(DISH_H_M + CAKE_H_M) / 2;
    cake.translate(0, baseY + DISH_H_M * 0.6, 0); // sat down into the dish
    const [top, sides] = capsAndSides(cake),
      dish = new THREE.CylinderGeometry(DISH_R_M, DISH_R_M * 0.85, DISH_H_M, CAKE_SIDES).translate(
        0,
        baseY + DISH_H_M / 2,
        0,
      ),
      rim = new THREE.CylinderGeometry(DISH_R_M * 1.02, DISH_R_M * 1.02, RIM_H_M, CAKE_SIDES, 1, true).translate(
        0,
        baseY + DISH_H_M - RIM_H_M / 2,
        0,
      ),
      topY = baseY + DISH_H_M * 0.6 + CAKE_H_M,
      jam = new THREE.CylinderGeometry(0.05, 0.06, 0.02, 6).scale(1, 1, 0.8).translate(-0.03, topY + 0.01, 0.02),
      g = mergeGeo([
        [top, CAKE_TOP],
        [sides, CAKE_SIDE],
        [dish, DISH],
        [rim, DISH_RIM],
        [jam, JAM],
        boxPart([0.04, 0.025, 0.04, -0.04, topY + 0.03, 0.02, CREAM]),
      ]);
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

/** The money's geometry, its middle at the origin, inked. */
function moneyGeo(): THREE.BufferGeometry {
  return cached('drop:money', () => {
    const g = mergeGeo(MONEY_PARTS.map(boxPart));
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

/** A drop's look: the thing, turning and bobbing inside `spin`, and its glow. */
export interface DropLook {
  /** at the drop, on the ground */
  readonly root: THREE.Group;
  /** the item, at its middle; inked */
  readonly spin: THREE.Group;
  readonly halo: THREE.Sprite;
  readonly kind: DropKind;
  /** the item's radius (m): the halo stands this far behind its middle, seen from the camera, so it never covers its front */
  readonly radiusM: number;
  /** the halo across (m) */
  readonly haloM: number;
  /** where its bob and breath start (s), so two side by side don't move as one */
  readonly phaseS: number;
}

/** A new look for a drop of `d`'s kind and item. Its geometry and materials are shared, so it is never disposed. */
export function dropLook(
  d: Pick<GroundDrop, 'kind' | 'item' | 'x' | 'z'>,
  doc: Pick<Document, 'createElement'>,
): DropLook {
  const root = new THREE.Group(),
    spin = new THREE.Group();
  spin.userData[INK_FLAG] = true;
  let radiusM: number, haloM: number, colour: GlowColour;
  if (d.kind === DropKind.WEAPON) {
    const gun = lyingGun(d.item);
    radiusM = gun?.radiusM ?? HALO_M / 2;
    if (gun) spin.add(gun.model);
    haloM = Math.max(HALO_M, radiusM * GUN_HALO_K * 2);
    colour = isLegendary(d) ? GlowColour.LEGENDARY : GlowColour.WEAPON;
  } else {
    const geo = d.kind === DropKind.MONEY ? moneyGeo() : ostkakaGeo();
    spin.add(new THREE.Mesh(geo, paintMat)); // no shadow: a glow's thing floats
    radiusM = geo.boundingSphere?.radius ?? 0.2;
    haloM = HALO_M;
    colour = d.kind === DropKind.MONEY ? GlowColour.MONEY : GlowColour.HEALTH;
  }
  const halo = new THREE.Sprite(haloMat(colour, doc));
  halo.scale.setScalar(haloM);
  halo.raycast = () => {};
  root.add(spin, halo);
  return { root, spin, halo, kind: d.kind, radiusM, haloM, phaseS: Math.abs(d.x * 0.37 + d.z * 0.73) % BOB_S };
}

const _toEye = new THREE.Vector3();
const TAU = Math.PI * 2;

/**
 * Poses a drop's look at time `t` (s): turned, bobbed and its glow breathing, still with `calm` (less motion asked for),
 * and its halo pushed back from `eye` (the camera, in world space) by the item's radius. The root must be placed first.
 */
export function poseDropLook(look: DropLook, t: number, calm: boolean, eye: THREE.Vector3) {
  const { spin, halo, root } = look,
    s = t + look.phaseS;
  spin.position.y = UP_M + (calm ? 0 : Math.sin((s / BOB_S) * TAU) * BOB_M);
  spin.rotation.y = calm ? 0 : (t / (look.kind === DropKind.MONEY ? MONEY_TURN_S : TURN_S)) * TAU;
  const breath = !calm && look.kind === DropKind.HEALTH ? (0.5 - 0.5 * Math.cos((s / BREATHE_S) * TAU)) * BREATHE_K : 0;
  halo.scale.setScalar(look.haloM * (1 + breath));
  // from the item's middle away from the camera; the root has no turn, so the world's way is its own
  _toEye.set(root.position.x, root.position.y + spin.position.y, root.position.z).sub(eye);
  const len = _toEye.length() || 1;
  halo.position.set(
    (_toEye.x / len) * look.radiusM,
    spin.position.y + (_toEye.y / len) * look.radiusM,
    (_toEye.z / len) * look.radiusM,
  );
}

/** What the drops' drawing reads from the rest of the game. */
export interface DropPropsDeps {
  scene: Pick<THREE.Object3D, 'add' | 'remove'>;
  /** for the halo's texture, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  /** the camera's place: the halos stand behind their items from it */
  eye: THREE.Vector3;
  /** true when the player asked for less motion: then nothing turns, bobs, breathes or blinks */
  calm(): boolean;
}

/** The drops in the world: a look for each while it lies there, made when it first shows and dropped when it goes. */
export class DropProps {
  private readonly looks = new Map<GroundDrop, DropLook & { seen: number }>();
  private frame = 0;

  constructor(private readonly g: DropPropsDeps) {}

  /** Each frame, at time `t` (s): each drop in `lists` drawn where it lies, blinking before it goes. */
  draw(lists: readonly (readonly GroundDrop[])[], t: number) {
    const { g } = this,
      calm = g.calm(),
      frame = ++this.frame;
    for (const list of lists)
      for (const d of list) {
        let look = this.looks.get(d);
        if (!look) {
          look = { ...dropLook(d, g.doc), seen: frame };
          look.root.position.set(d.x, d.y, d.z);
          g.scene.add(look.root);
          this.looks.set(d, look);
        }
        look.seen = frame;
        look.root.visible = dropShows(d, calm);
        if (look.root.visible) poseDropLook(look, t, calm, g.eye);
      }
    for (const [d, look] of this.looks) {
      if (look.seen === frame) continue;
      g.scene.remove(look.root);
      this.looks.delete(d);
    }
  }
}
