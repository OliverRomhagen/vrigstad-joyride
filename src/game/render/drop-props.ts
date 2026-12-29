// What drops look like (sim/drops.ts), as in GTA Vice City: the thing itself, waist-high, turning slowly inside a soft
// round glow that faces the camera, its colour saying what it is: heal green an ostkaka, note blue money, warm cream a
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
  HEALTH: '#5fd38a', // heal green: red would say danger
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
/** a halo's foot stays this far over the ground at least (m): a big gun floats higher for it */
const HALO_CLEAR_M = 0.05;
/** the halo's texture's size (px): a power of two for its mipmaps, big enough that its ring stays smooth filling a third of a screen */
const HALO_PX = 256;

// the ostkaka: a thick wedge of småländsk ostkaka, the curd cake, about 1.4 times life: pale cream inside, baked golden
// on top with a few darker patches, strawberry jam spilling down one cut side and a dollop of whipped cream, on a white plate with
// a few blue dabs by its rim. About 260 triangles
const WEDGE_R_M = 0.2,
  WEDGE_RAD = (55 * Math.PI) / 180,
  WEDGE_ARC_STEPS = 4, // under 14° between the curved side's faces, well under the ink's crease (INK_CREASE_DEG 34)
  BODY_H_M = 0.058, // the cream inside
  BAKED_H_M = 0.012, // the golden top, which shows as a band down the sides too
  PLATE_R_M = 0.15,
  PLATE_H_M = 0.01,
  PLATE_SIDES = 12; // 30° between faces, under the ink's crease: no ink line down every seam
const CURD = '#f3e8c8',
  CURD_GRAIN = '#e8d9b0',
  BAKED = '#d9a441',
  BAKED_DARK = '#b97a2e',
  JAM = '#c8243a', // strawberry jam: glossy, by a lighter blob, and a few darker bits of berry
  JAM_SHINE = '#e8495a',
  JAM_BERRY = '#8a1424',
  CREAM = '#fbf6ea',
  PLATE = '#f4f4f0',
  PLATE_BLUE = '#2f5fa8';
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

/** The shared halo texture: greyscale, tinted by each colour's material. Drawn once. The cans (can-meshes.ts) wear it too. */
let haloTexture: THREE.CanvasTexture | null = null;
export function haloOf(doc: Pick<Document, 'createElement'>): THREE.CanvasTexture {
  if (haloTexture) return haloTexture;
  const cv = doc.createElement('canvas');
  cv.width = cv.height = HALO_PX;
  const x = cv.getContext('2d'),
    r = HALO_PX / 2;
  if (x) {
    // the soft parts as a gradient: a flat inner disc, a faint gap, and a fade out to the edge
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    const stops: [number, string][] = [
      [0, 'rgba(255,255,255,.3)'],
      [0.55, 'rgba(255,255,255,.3)'],
      [0.62, 'rgba(255,255,255,.18)'],
      [0.82, 'rgba(255,255,255,.2)'],
      [1, 'rgba(255,255,255,0)'],
    ];
    for (const [at, c] of stops) g.addColorStop(at, c);
    x.fillStyle = g;
    x.fillRect(0, 0, HALO_PX, HALO_PX);
    // the crisp parts as stroked arcs, which the canvas antialiases: the ring from 68 to 78% of the radius, and the
    // thin dark line just outside it
    const ring = (from: number, to: number, colour: string) => {
      x.beginPath();
      x.arc(r, r, (r * (from + to)) / 2, 0, Math.PI * 2);
      x.lineWidth = r * (to - from);
      x.strokeStyle = colour;
      x.stroke();
    };
    ring(0.68, 0.78, 'rgba(255,255,255,.8)');
    ring(0.785, 0.81, 'rgba(26,26,26,.5)');
  }
  haloTexture = new THREE.CanvasTexture(cv);
  haloTexture.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: read as linear it would show paler
  haloTexture.generateMipmaps = true; // filtered smooth when drawn small, from afar
  haloTexture.minFilter = THREE.LinearMipmapLinearFilter;
  haloTexture.magFilter = THREE.LinearFilter;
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

/** The ostkaka's geometry, its middle at the origin, inked: the wedge's tip to −x, its arc to +x, one cut side facing +z. */
function ostkakaGeo(): THREE.BufferGeometry {
  return cached('drop:ostkaka', () => {
    const half = WEDGE_RAD / 2,
      // a sector's middle lies this far out along its bisector: the wedge is moved back by it, onto the plate's middle
      mid = (2 * WEDGE_R_M * Math.sin(half)) / (3 * half),
      plateY = -(PLATE_H_M + BODY_H_M + BAKED_H_M) / 2,
      bodyY = plateY + PLATE_H_M,
      topY = bodyY + BODY_H_M + BAKED_H_M;
    // the wedge as a shape laid flat, extruded up: the shape's y is the world's −z once turned
    const wedge = (y: number, h: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      for (let i = 0; i <= WEDGE_ARC_STEPS; i++) {
        const a = -half + (WEDGE_RAD * i) / WEDGE_ARC_STEPS;
        shape.lineTo(Math.cos(a) * WEDGE_R_M, Math.sin(a) * WEDGE_R_M);
      }
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 })
        .rotateX(-Math.PI / 2)
        .translate(-mid, y, 0);
    };
    // the cut side that faces +z, from the tip to the arc: along (cos half, sin half) on the ground, out along its normal
    const cx = Math.cos(half),
      cz = Math.sin(half),
      nx = -cz,
      nz = cx,
      onCut = (along: number, y: number, w: number, h: number, colour: string): [THREE.BufferGeometry, string] => [
        new THREE.BoxGeometry(w, h, 0.004)
          .rotateY(-half) // its width along the cut
          .translate(-mid + cx * along + nx * 0.002, y, cz * along + nz * 0.002),
        colour,
      ],
      onTop = (x: number, z: number, w: number, d: number, colour: string): [THREE.BufferGeometry, string] => [
        new THREE.BoxGeometry(w, 0.003, d).translate(x, topY + 0.0015, z),
        colour,
      ],
      dab = (a: number): [THREE.BufferGeometry, string] => [
        new THREE.BoxGeometry(0.022, 0.003, 0.012)
          .rotateY(-a)
          .translate(Math.cos(a) * PLATE_R_M * 0.86, plateY + PLATE_H_M + 0.0015, Math.sin(a) * PLATE_R_M * 0.86),
        PLATE_BLUE,
      ];
    const g = mergeGeo([
      [wedge(bodyY, BODY_H_M), CURD],
      [wedge(bodyY + BODY_H_M, BAKED_H_M), BAKED],
      [
        new THREE.CylinderGeometry(PLATE_R_M, PLATE_R_M, PLATE_H_M, PLATE_SIDES).translate(
          0,
          plateY + PLATE_H_M / 2,
          0,
        ),
        PLATE,
      ],
      dab(2.2),
      dab(3.3),
      dab(4.4),
      onTop(-0.05, -0.012, 0.03, 0.022, BAKED_DARK),
      onTop(0.07, 0.035, 0.026, 0.02, BAKED_DARK),
      // the jam: a squashed blob on top by the +z cut, a run of it down that side, a lighter blob for its shine and bits of berry
      [new THREE.CylinderGeometry(0.045, 0.05, 0.018, 6).scale(1, 1, 0.75).translate(0, topY + 0.009, 0.02), JAM],
      onCut(0.13, topY - 0.022, 0.05, 0.04, JAM),
      [new THREE.BoxGeometry(0.018, 0.003, 0.012).translate(-0.01, topY + 0.0195, 0.014), JAM_SHINE],
      [new THREE.BoxGeometry(0.012, 0.008, 0.01).translate(0.018, topY + 0.019, 0.03), JAM_BERRY],
      [new THREE.BoxGeometry(0.01, 0.008, 0.012).translate(-0.025, topY + 0.019, 0.032), JAM_BERRY],
      onCut(0.05, bodyY + 0.02, 0.03, 0.018, CURD_GRAIN),
      // the whipped cream beside it: a dollop, wide at its foot and peaked
      [new THREE.CylinderGeometry(0.012, 0.036, 0.035, 6).translate(0.04, topY + 0.0175, -0.035), CREAM],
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
  /** its middle over the ground (m): UP_M, higher for a big gun whose halo would dip into the ground */
  readonly upM: number;
  /** with less motion asked for, the way it faces, turned once to the camera the first time it is posed (rad); NaN until then */
  calmYaw: number;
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
  return {
    root,
    spin,
    halo,
    kind: d.kind,
    radiusM,
    haloM,
    phaseS: Math.abs(d.x * 0.37 + d.z * 0.73) % BOB_S,
    upM: UP_M + Math.max(0, haloM / 2 - UP_M + HALO_CLEAR_M),
    calmYaw: Number.NaN,
  };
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
  spin.position.y = look.upM + (calm ? 0 : Math.sin((s / BOB_S) * TAU) * BOB_M);
  // still, it faces the camera as it first sees it, so a gun isn't seen end-on and the ostkaka shows its cut side
  if (calm && Number.isNaN(look.calmYaw)) look.calmYaw = Math.atan2(eye.x - root.position.x, eye.z - root.position.z);
  spin.rotation.y = calm ? look.calmYaw : (t / (look.kind === DropKind.MONEY ? MONEY_TURN_S : TURN_S)) * TAU;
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
  /** a look whose drop is gone this frame leaves the scene; an arrow, handed to forEach without a closure per frame */
  private readonly dropGone = (look: DropLook & { seen: number }, d: GroundDrop) => {
    if (look.seen === this.frame) return;
    this.g.scene.remove(look.root);
    this.looks.delete(d);
  };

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
    this.looks.forEach(this.dropGone);
  }
}
