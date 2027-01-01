// The marks in the village (game/interactions.ts, Mark): a ring on the ground where something can be done, in its purpose's
// colour, and over it an icon that says what, as the minimap does. The ring E would act on now lights up: brighter, a
// faint fill, one small pulse, and its icon stops turning. docs/plans/interaction-marks.md has the scheme and why.
import * as THREE from 'three';
import { MARK_COLOUR, type Mark, MarkPurpose, type Offer } from '#game/interactions';
import {
  dashTexture,
  groundDisc,
  groundRing,
  MARK_RING_HIGH_LIFT_M,
  markRingMaterial,
  turnDashes,
} from './ground-ring';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { tiokronaGeometry } from './tiokrona';
import { INK_CREASE_DEG } from './toon-style';

/** a ring's opacity at rest, and lit (E would act on it); a gateway's rests fainter, cut into dashes */
const RING_OPACITY = 0.45,
  GATEWAY_RING_OPACITY = 0.5, // a dashed ring has less of itself to see, and no icon over it
  LIT_RING_OPACITY = 0.8;
/** the lit fill's opacity: a tint on the ground, never a disc you read */
const LIT_FILL_OPACITY = 0.12;
/** how fast a ring lights (s) and goes out again: what leaves is quicker than what comes */
const LIGHT_IN_S = 0.15,
  LIGHT_OUT_S = 0.1;
/** one pulse as it lights: how long (s) and how much wider at its widest */
const PULSE_S = 0.22,
  PULSE_GROW = 0.06;
/** A ring shows within RING_SHOW_M (m), fading over the last RING_FADE_M; its icon shows from any distance. */
const RING_SHOW_M = 14,
  RING_FADE_M = 4;
/** how high the icon floats over the ground (m), how far it bobs (m) and how long one bob and one turn take (s) */
const ICON_UP_M = 4, // over the kiosk's sign on its roof
  ICON_BOB_M = 0.1,
  ICON_BOB_S = 3,
  ICON_TURN_S = 4.5;
/** how fast a lit icon turns to face you (per second, of what is left) */
const ICON_FACE_RATE = 10;
/** how lit a mark that wouldn't answer gets (the kiosk shut): it stays faint, with no fill and no pulse */
const DIM_LIT = 0.3;

/** What the marks read from the rest of the game. */
export interface MarkMeshesDeps {
  scene: Pick<THREE.Object3D, 'add' | 'remove'>;
  /** the marks there from the start; `add` and `remove` bring others and take them away */
  marks: readonly Mark[];
  groundAt(x: number, z: number): number; // what is walked on, roads included, which the rings lie on
  /** how far a floor stands above the ground at (x, z), such as the range pavilion's boards (m): a ring whose middle is on one lies on it where it reaches */
  floorAt?(x: number, z: number): number;
  paintMat: THREE.Material; // vertex colours, toon-shaded and inked like every prop
  /** one geometry from [geometry, sRGB colour] parts, painted for paintMat (render/models.ts) */
  mergeGeo(parts: [THREE.BufferGeometry, string][]): THREE.BufferGeometry;
  /** the offer the prompt shows now: its mark lights up */
  lit(): Pick<Offer, 'mark' | 'noKey'> | null;
  /** where you are, on foot or at the wheel: how far each ring is */
  viewer(): { readonly x: number; readonly z: number };
  /** true when the player asked for less motion: then nothing turns, bobs or pulses */
  calm(): boolean;
  /** whether a mark shows now, by its id: a gateway's goes while its host is away (Galne Gunnar at night). Every one does, without it */
  shown?(id: string): boolean;
  /** whether a mark's icon floats over it now, by its id: the kiosk's coin goes while its front hatch is shut, its ring
   * staying for the word that it's closed. Every icon does, without it */
  iconShown?(id: string): boolean;
}

interface Drawn {
  readonly mark: Mark;
  readonly ring: THREE.Mesh;
  readonly ringMat: THREE.MeshBasicMaterial;
  readonly restOpacity: number;
  readonly fill: THREE.Mesh;
  readonly fillMat: THREE.MeshBasicMaterial;
  readonly icon: THREE.Mesh | null;
  readonly iconY: number;
  litT: number; // 0 at rest, 1 lit
  pulseT: number; // seconds left of the pulse
}

/** The marks' rings, fills and icons; `update` lights the one E would act on and moves the rest. */
export class MarkMeshes {
  private readonly drawn: Drawn[] = [];
  private readonly dashes = dashTexture();
  private readonly g: MarkMeshesDeps;
  private t = 0;

  private readonly icons: ReturnType<typeof iconGeometries>;

  constructor(g: MarkMeshesDeps) {
    this.g = g;
    this.icons = iconGeometries(g.mergeGeo);
    for (const mark of g.marks) this.add(mark);
  }

  /** Puts `mark` in the village, in place of one with its id. */
  add(mark: Mark) {
    this.remove(mark.id);
    const { g } = this,
      colour = MARK_COLOUR[mark.purpose],
      gateway = mark.purpose === MarkPurpose.GATEWAY,
      restOpacity = gateway ? GATEWAY_RING_OPACITY : RING_OPACITY,
      // Skroten's ring lies on its asphalt, which is drawn over the terrain: clear of it
      lift = mark.purpose === MarkPurpose.CARS ? MARK_RING_HIGH_LIFT_M : undefined,
      ringMat = markRingMaterial(colour, restOpacity, gateway ? this.dashes : null),
      fillMat = markRingMaterial(colour, 0),
      { floorAt } = g,
      // on a floor, the ring lies on it and down to the ground past it; off one, it stays on the ground, under one it reaches
      lieAt = floorAt?.(mark.x, mark.z) ? (x: number, z: number) => g.groundAt(x, z) + floorAt(x, z) : g.groundAt,
      ring = groundRing(mark.x, mark.z, mark.radiusM, ringMat, lieAt, lift),
      fill = groundDisc(mark.x, mark.z, mark.radiusM, fillMat, lieAt, lift),
      geo = this.icons[mark.purpose],
      icon = geo ? new THREE.Mesh(geo, g.paintMat) : null,
      iconY = ring.position.y + ICON_UP_M;
    fill.visible = false;
    g.scene.add(ring, fill);
    if (icon) {
      icon.position.set(mark.x, iconY, mark.z);
      icon.userData[INK_FLAG] = true;
      g.scene.add(icon);
    }
    this.drawn.push({ mark, ring, ringMat, restOpacity, fill, fillMat, icon, iconY, litT: 0, pulseT: 0 });
  }

  /** Takes the mark `id` out of the village and frees its ring and fill; its icon's shape is its purpose's, and stays. */
  remove(id: string) {
    const i = this.drawn.findIndex(d => d.mark.id === id);
    if (i < 0) return;
    const [d] = this.drawn.splice(i, 1);
    for (const mesh of [d.ring, d.fill]) mesh.geometry.dispose();
    d.ringMat.dispose();
    d.fillMat.dispose();
    this.g.scene.remove(d.ring, d.fill);
    if (d.icon) this.g.scene.remove(d.icon);
  }

  update(dt: number) {
    const { g } = this,
      calm = g.calm(),
      lit = g.lit(),
      you = g.viewer();
    this.t += dt;
    if (!calm) turnDashes(this.dashes, dt);
    for (const d of this.drawn) {
      const isLit = lit?.mark === d.mark.id,
        target = isLit ? (lit?.noKey ? DIM_LIT : 1) : 0,
        wasLit = d.litT > 0;
      d.litT =
        target > d.litT ? Math.min(target, d.litT + dt / LIGHT_IN_S) : Math.max(target, d.litT - dt / LIGHT_OUT_S);
      if (!wasLit && d.litT > 0 && target === 1 && !calm) d.pulseT = PULSE_S;
      d.pulseT = Math.max(0, d.pulseT - dt);
      // the ring: faint far off, gone past RING_SHOW_M, brighter as it lights
      const far = Math.hypot(d.mark.x - you.x, d.mark.z - you.z),
        near = g.shown?.(d.mark.id) === false ? 0 : Math.min(1, Math.max(0, (RING_SHOW_M - far) / RING_FADE_M));
      d.ring.visible = near > 0;
      d.ringMat.opacity = near * (d.restOpacity + (LIT_RING_OPACITY - d.restOpacity) * d.litT);
      const s = 1 + PULSE_GROW * Math.sin((Math.PI * d.pulseT) / PULSE_S); // 0 when no pulse runs
      d.ring.scale.set(s, 1, s); // y kept: the ring's points lie over the ground, and its lift with them
      const fill = target === 1 ? d.litT * LIT_FILL_OPACITY * near : 0;
      d.fillMat.opacity = fill;
      d.fill.visible = fill > 0;
      if (!d.icon) continue;
      d.icon.visible = g.iconShown?.(d.mark.id) !== false;
      if (!d.icon.visible) continue;
      // the icon turns and bobs, and stops while lit, facing you, so its shape reads and not only its colour (edge-on, a
      // coin is a sliver); with less motion it only ever faces you, which follows your own steps, not motion of its own
      if (calm || d.litT > 0) {
        const face = Math.atan2(you.x - d.mark.x, you.z - d.mark.z), // its front looks along +z
          turn = Math.atan2(Math.sin(face - d.icon.rotation.y), Math.cos(face - d.icon.rotation.y));
        d.icon.rotation.y += calm ? turn : turn * Math.min(1, dt * ICON_FACE_RATE);
      } else d.icon.rotation.y += (dt * 2 * Math.PI) / ICON_TURN_S;
      d.icon.position.y = calm ? d.iconY : d.iconY + ICON_BOB_M * Math.sin((2 * Math.PI * this.t) / ICON_BOB_S);
    }
  }
}

// the icons' details, against their purpose's colour: the door, the plate's white field
const DARK = { HIDE: '#2f8a4f', CARS: '#f4f1e6', OBJECTIVE: '#2b8fb8' } as const;

/** The icons, by purpose, as the minimap draws them: a house, a coin (a tiokrona, tiokrona.ts, over the kiosk and the pantmaskin at Hemköp), a number plate. A gateway gets none: its dashed
 * violet ring and whoever stands at it say enough. Baked for ink now, so the toon style needn't rebuild the shared
 * paint's shaders the first time one shows. */
function iconGeometries(mergeGeo: MarkMeshesDeps['mergeGeo']): Partial<Record<MarkPurpose, THREE.BufferGeometry>> {
  const geos = {
    [MarkPurpose.HIDE]: mergeGeo([
      [extruded(houseShape(), 0.14), MARK_COLOUR[MarkPurpose.HIDE]],
      [new THREE.BoxGeometry(0.16, 0.25, 0.16).translate(0, -0.27, 0), DARK.HIDE], // the door, through both faces
    ]),
    [MarkPurpose.SHOP]: tiokronaGeometry(mergeGeo), // inked already, but for its letters
    [MarkPurpose.CARS]: mergeGeo([
      [extruded(roundedRect(0.9, 0.34, 0.06), 0.08), MARK_COLOUR[MarkPurpose.CARS]],
      [extruded(roundedRect(0.76, 0.22, 0.03), 0.1), DARK.CARS], // the plate's white field in its rust frame
    ]),
    [MarkPurpose.OBJECTIVE]: mergeGeo([
      [extruded(diamondShape(0.3, 0.42), 0.12), MARK_COLOUR[MarkPurpose.OBJECTIVE]],
      [extruded(diamondShape(0.17, 0.25), 0.14), DARK.OBJECTIVE], // the face, a step proud
    ]),
  };
  for (const geo of Object.values(geos)) bakeInkEdges(geo, INK_CREASE_DEG);
  return geos;
}

/** a shape pushed out `depthM`, centred on its own middle front to back, with square edges for clean ink */
const extruded = (shape: THREE.Shape, depthM: number) =>
  new THREE.ExtrudeGeometry(shape, { depth: depthM, bevelEnabled: false }).translate(0, 0, -depthM / 2);

/** the minimap's house: a square with a pitched roof, about 0.8 m tall, centred */
function houseShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.3, -0.4);
  s.lineTo(0.3, -0.4);
  s.lineTo(0.3, 0.05);
  s.lineTo(0.42, 0.05);
  s.lineTo(0, 0.4);
  s.lineTo(-0.42, 0.05);
  s.lineTo(-0.3, 0.05);
  s.closePath();
  return s;
}

/** a diamond `halfW` to each side and `halfH` up and down (m), centred */
function diamondShape(halfW: number, halfH: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -halfH);
  s.lineTo(halfW, 0);
  s.lineTo(0, halfH);
  s.lineTo(-halfW, 0);
  s.closePath();
  return s;
}

/** a rectangle `w` by `h` with corners rounded by `r`, centred */
function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
