// What drops look like (sim/drops.ts), as in GTA Vice City: the thing itself, waist-high, turning slowly inside a soft
// round glow that faces the camera, its colour saying what it is: heal green an ostkaka, money its biggest note's own
// (as a rupee's says its worth), warm cream a gun and gold a legendary one. The motion says it too, for whoever can't
// tell the colours apart: money spins fast, an ostkaka's glow breathes. A toon halo, not a light: one camera-facing
// quad, blended normally, one material per colour.
// The models are built here once for the page's life, so the workbench (docs/plans/npc-drafts/preview.html) shows the
// game's own. Rendering only: reads the drops, never changes them.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { BIBLE_ITEM } from '#game/cast/pastorn';
import { DropKind, dropShows, type GroundDrop, isLegendary, PASTORNS_BIBEL } from '#game/sim/drops';
import { col } from '#world/three-legacy';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { lyingGun } from './lying-gun';
import { boxPart, cached, mergeGeo, paintMat } from './models';
import { DENOMINATIONS, noteAspect, notesFor, noteTexture } from './note-series';
import { INK_CREASE_DEG } from './toon-style';

/** the glows' colours (sRGB): what each drop is, at a glance; money's is its biggest note's (DENOMINATIONS' glow) */
const GlowColour = {
  HEALTH: '#5fd38a', // heal green: red would say danger
  WEAPON: '#fff0cc', // warm cream: any gun
  LEGENDARY: '#ffc83d', // gold: a gun with gold leaf
  LOST: '#9fe6dc', // pale petrol: something lost, in its owner's colour (Pastorn's Bible wears Syjuntans petrol)
} as const;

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

// the ostkaka: a thick wedge of småländsk ostkaka, the curd cake, about 1.5 times life, its narrow tip pointing out:
// pale curd showing on its two cut faces, a golden crust over its top and round its back, glossy strawberry jam spread
// across its middle and running a little down both cuts, a dollop of whipped cream by its back, on a white plate with a
// few blue dabs by its rim. Tilted toward the camera as it turns (OSTKAKA_TILT_RAD), so the wedge's top reads from the
// low angle a drop is seen from. About 360 triangles
const WEDGE_R_M = 0.24,
  WEDGE_RAD = (55 * Math.PI) / 180,
  WEDGE_ARC_STEPS = 4, // under 14° between the curved side's faces, well under the ink's crease (INK_CREASE_DEG 34)
  BODY_H_M = 0.065, // the curd inside
  BAKED_H_M = 0.014, // the golden top
  CRUST_M = 0.006, // the golden crust round its back, outside the curd
  JAM_H_M = 0.008,
  JAM_FROM_K = 0.3, // the jam's band across the wedge, from and to this share of its length from the tip
  JAM_TO_K = 0.66,
  PLATE_R_M = 0.165,
  PLATE_H_M = 0.012,
  PLATE_SIDES = 12; // 30° between faces, under the ink's crease: no ink line down every seam
/** the ostkaka leans its top this far toward the camera (rad), whichever way it has turned */
const OSTKAKA_TILT_RAD = 0.42;
/** a lost thing leans less, so its front (the Bible's cross) still faces the camera as it turns past (rad) */
const LOST_TILT_RAD = 0.25;
/** with less motion asked for, it is turned so its tip points out to the camera's left: the wedge and one cut show */
const OSTKAKA_CALM_TURN_RAD = Math.PI / 2 + 0.6;
const CURD = '#f3e8c8',
  BAKED = '#d9a441',
  BAKED_DARK = '#b97a2e',
  JAM = '#c8243a', // strawberry jam: glossy, by a lighter streak, and a bit of berry
  JAM_SHINE = '#ef6a78',
  JAM_BERRY = '#8a1424',
  CREAM = '#fbf6ea',
  PLATE = '#f4f4f0',
  PLATE_BLUE = '#2f5fa8';
// the placeholder: a plain carton with a ? on each side, for a drop whose item has no model. About 250 triangles
const CRATE_M = 0.24,
  GLYPH_STROKE_M = 0.022,
  CARTON = '#dcc799',
  CARTON_TAPE = '#c8ab72',
  GLYPH = '#3b3631';
/** the ?, as boxes on a face: [width, height, across, up] (m), the face's middle at 0, 0 */
const GLYPH_PARTS: readonly (readonly [number, number, number, number])[] = [
  [0.08, GLYPH_STROKE_M, 0, 0.07], // the top of the hook
  [GLYPH_STROKE_M, 0.05, 0.03, 0.045], // its right side, down
  [GLYPH_STROKE_M, 0.022, -0.03, 0.052], // its left tip
  [0.045, GLYPH_STROKE_M, 0.0115, 0.017], // back in to the middle
  [GLYPH_STROKE_M, 0.034, 0, -0.008], // the stem
  [GLYPH_STROKE_M, GLYPH_STROKE_M, 0, -0.058], // the dot
];
// the money: the amount's own notes (note-series.ts), fanned out like a hand of cards from a paper band at their foot,
// so both faces show as it turns. Each note is a thin box, 12 triangles; a fan of the most is about 100
/** a note's height here (m), about twice life, so the values read from waist height; its width follows its value */
const FAN_NOTE_H_M = 0.14,
  FAN_NOTE_T_M = 0.003; // and its thickness, thicker than paper so its edge inks
/** the most notes a fan shows, and the angle between two of them (rad), and the gap between their faces (m) */
const FAN_MOST = 7,
  FAN_STEP_RAD = 0.2,
  FAN_GAP_M = 0.004;
/** how far above a note's foot the fan turns about (m): just inside it, under the band */
const FAN_PIVOT_M = 0.012;
const PAPER_EDGE = '#f1efe6', // a note's edge: the paper
  BAND = '#e9dcc0', // the paper band round the fan's foot, and its printed stripe
  BAND_STRIPE = '#9a6a3a';

/** The shared halo texture: greyscale, tinted by each colour's material. Drawn once. */
let haloTexture: THREE.CanvasTexture | null = null;
function haloOf(doc: Pick<Document, 'createElement'>): THREE.CanvasTexture {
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

/** One halo material per colour (sRGB), shared by every drop that glows it. */
const haloMats = new Map<string, THREE.SpriteMaterial>();
function haloMat(colour: string, doc: Pick<Document, 'createElement'>): THREE.SpriteMaterial {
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

/** The ostkaka's geometry, its middle at the origin, inked: the wedge's tip to −x, its back to +x, its cuts facing ±z. */
function ostkakaGeo(): THREE.BufferGeometry {
  return cached('drop:ostkaka', () => {
    const half = WEDGE_RAD / 2,
      // a sector's middle lies this far out along its bisector: the wedge is moved back by it, onto the plate's middle
      mid = (2 * WEDGE_R_M * Math.sin(half)) / (3 * half),
      plateY = -(PLATE_H_M + BODY_H_M + BAKED_H_M) / 2,
      bodyY = plateY + PLATE_H_M,
      topY = bodyY + BODY_H_M + BAKED_H_M;
    // a shape laid flat (its x along the wedge, its y the world's −z), extruded up from y by h
    const flat = (points: readonly (readonly [number, number])[], y: number, h: number) => {
      const shape = new THREE.Shape();
      points.forEach(([px, py], i) => {
        if (i) shape.lineTo(px, py);
        else shape.moveTo(px, py);
      });
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 })
        .rotateX(-Math.PI / 2)
        .translate(-mid, y, 0);
    };
    const at = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r],
      arc = (r: number, backwards = false) =>
        Array.from({ length: WEDGE_ARC_STEPS + 1 }, (_, i) =>
          at(r, -half + (WEDGE_RAD * (backwards ? WEDGE_ARC_STEPS - i : i)) / WEDGE_ARC_STEPS),
        ),
      wedge: [number, number][] = [[0, 0], ...arc(WEDGE_R_M)],
      // the jam's band across the wedge, its ends a little rounded out
      r1 = WEDGE_R_M * JAM_FROM_K,
      r2 = WEDGE_R_M * JAM_TO_K,
      jam: [number, number][] = [
        at(r1, -half),
        at(r2, -half),
        [r2 + 0.016, 0],
        at(r2, half),
        at(r1, half),
        [r1 - 0.012, 0],
      ];
    // a box on the cut facing +z (sign 1) or −z (−1), `along` from the tip, its top at `top`
    const cx = Math.cos(half),
      cz = Math.sin(half),
      onCut = (
        sign: number,
        along: number,
        top: number,
        w: number,
        h: number,
        colour: string,
      ): [THREE.BufferGeometry, string] => [
        new THREE.BoxGeometry(w, h, 0.005)
          .rotateY(-sign * half) // its width along the cut
          .translate(-mid + cx * along - cz * 0.0025, top - h / 2, sign * (cz * along + cx * 0.0025)),
        colour,
      ],
      // jam running down a cut from the band: a run and the bead at its foot
      drip = (sign: number, along: number, h: number): [THREE.BufferGeometry, string][] => [
        onCut(sign, along, topY, 0.02, h, JAM),
        onCut(sign, along, topY - h + 0.005, 0.027, 0.012, JAM),
      ],
      onTop = (
        x: number,
        z: number,
        w: number,
        d: number,
        y: number,
        colour: string,
      ): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(w, 0.003, d).translate(x, y + 0.0015, z), colour],
      dab = (a: number): [THREE.BufferGeometry, string] => [
        new THREE.BoxGeometry(0.022, 0.003, 0.012)
          .rotateY(-a)
          .translate(Math.cos(a) * PLATE_R_M * 0.86, plateY + PLATE_H_M + 0.0015, Math.sin(a) * PLATE_R_M * 0.86),
        PLATE_BLUE,
      ],
      creamX = WEDGE_R_M * 0.82 - mid;
    const g = mergeGeo([
      [flat(wedge, bodyY, BODY_H_M), CURD],
      [flat(wedge, bodyY + BODY_H_M, BAKED_H_M), BAKED],
      [flat([...arc(WEDGE_R_M), ...arc(WEDGE_R_M + CRUST_M, true)], bodyY, BODY_H_M + BAKED_H_M), BAKED], // the crust round its back
      [flat(jam, topY, JAM_H_M), JAM],
      ...drip(1, WEDGE_R_M * 0.4, 0.04),
      ...drip(1, WEDGE_R_M * 0.57, 0.024),
      ...drip(-1, WEDGE_R_M * 0.48, 0.034),
      onTop((r1 + r2) / 2 - mid - 0.012, -0.012, 0.03, 0.01, topY + JAM_H_M, JAM_SHINE), // the jam's shine
      [
        new THREE.BoxGeometry(0.014, 0.008, 0.012).translate(
          (r1 + r2) / 2 - mid + 0.014,
          topY + JAM_H_M + 0.004,
          0.016,
        ),
        JAM_BERRY,
      ],
      onTop(WEDGE_R_M * 0.15 - mid, 0, 0.016, 0.01, topY, BAKED_DARK), // darker patches on the crust, by the tip and the back
      onTop(WEDGE_R_M * 0.9 - mid, -0.05, 0.022, 0.016, topY, BAKED_DARK),
      // the whipped cream by its back: a dollop, wide at its foot and peaked
      [new THREE.CylinderGeometry(0.03, 0.038, 0.02, 7).translate(creamX, topY + 0.01, 0.01), CREAM],
      [new THREE.ConeGeometry(0.03, 0.035, 7).translate(creamX, topY + 0.0375, 0.01), CREAM],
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
    ]);
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

// Pastorn's Bible: her own boxes (cast/pastorn.ts), the knitted petrol cosy with its cream cross and page edge, about
// 1.6 times life so it reads from where a drop is seen, as the ostkaka is drawn bigger than life
const BIBLE_K = 1.6;
function bibleGeo(): THREE.BufferGeometry {
  return cached('drop:bible', () => {
    const g = mergeGeo(BIBLE_ITEM.map(boxPart));
    g.scale(BIBLE_K, BIBLE_K, BIBLE_K);
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

/** The models of the lost things, by item id: one with none floats as the placeholder. */
const LOST_GEOS: Readonly<Record<string, () => THREE.BufferGeometry>> = { [PASTORNS_BIBEL.id]: bibleGeo };

/** The placeholder carton's geometry, its middle at the origin, inked: a ? on each of its four sides and a strip of tape on top. */
function placeholderGeo(): THREE.BufferGeometry {
  return cached('drop:placeholder', () => {
    const face = CRATE_M / 2 + 0.002,
      parts: [THREE.BufferGeometry, string][] = [
        [new THREE.BoxGeometry(CRATE_M, CRATE_M, CRATE_M), CARTON],
        [
          new THREE.BoxGeometry(CRATE_M * 0.3, 0.004, CRATE_M + 0.002).translate(0, CRATE_M / 2 + 0.002, 0),
          CARTON_TAPE,
        ],
      ];
    for (let side = 0; side < 4; side++)
      for (const [w, h, across, up] of GLYPH_PARTS)
        parts.push([
          new THREE.BoxGeometry(w, h, 0.004).translate(across, up, face).rotateY((side * Math.PI) / 2),
          GLYPH,
        ]);
    const g = mergeGeo(parts);
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

/** A note of the series (an index) as a thin box standing in x–y, its faces to ±z, its foot's middle at the origin; inked. */
function fanNoteGeo(k: number): THREE.BufferGeometry {
  return cached(`drop:note:${k}`, () => {
    const h = FAN_NOTE_H_M,
      g = new THREE.BoxGeometry(h * noteAspect(DENOMINATIONS[k]!), h, FAN_NOTE_T_M).translate(0, h / 2, 0);
    // two groups, not a box's six, so a note is two draw calls: its four edges (±x, ±y: indices 0–23) and its faces
    g.clearGroups();
    g.addGroup(0, 24, 0);
    g.addGroup(24, 12, 1);
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}
/** A note's materials, by fanNoteGeo's groups: paper on its edges, its face front and back. Shared. */
const noteMats = new Map<number, THREE.Material[]>();
let paperMat: THREE.MeshLambertMaterial | null = null;
function fanNoteMats(k: number, doc: Pick<Document, 'createElement'>): THREE.Material[] {
  let m = noteMats.get(k);
  if (!m) {
    paperMat ??= new THREE.MeshLambertMaterial({ color: col(PAPER_EDGE) });
    const face = new THREE.MeshLambertMaterial({ map: noteTexture(k, doc) });
    m = [paperMat, face];
    noteMats.set(k, m);
  }
  return m;
}
/** The band round the fan's foot, as wide as `n` notes stacked, its middle at the origin; inked. */
function bandGeo(n: number): THREE.BufferGeometry {
  return cached(`drop:band:${n}`, () => {
    const depth = n * FAN_GAP_M + 0.008,
      g = mergeGeo(
        (
          [
            [0.03, 0.022, depth, 0, 0, 0, BAND],
            [0.031, 0.006, depth + 0.001, 0, 0, 0, BAND_STRIPE], // the stripe printed round it
          ] satisfies BoxPart[]
        ).map(boxPart),
      );
    bakeInkEdges(g, INK_CREASE_DEG);
    g.computeBoundingSphere();
    return g;
  });
}

/** A fan of the notes that make up `kr`, the biggest in front, its middle at the origin. */
function moneyFan(kr: number, doc: Pick<Document, 'createElement'>): DropThing {
  const notes = notesFor(kr, FAN_MOST).reverse(), // the smallest at the back
    fan = new THREE.Group(),
    n = notes.length;
  notes.forEach((k, i) => {
    const note = new THREE.Mesh(fanNoteGeo(k), fanNoteMats(k, doc));
    note.position.set(0, -FAN_PIVOT_M, (i - (n - 1) / 2) * FAN_GAP_M);
    note.rotation.z = ((n - 1) / 2 - i) * FAN_STEP_RAD; // the back one leans furthest left, the front one right
    fan.add(note);
  });
  fan.add(new THREE.Mesh(bandGeo(n), paintMat));
  // centred on its middle, which the spin turns about and the halo stands behind
  const box = new THREE.Box3().setFromObject(fan),
    mid = box.getCenter(new THREE.Vector3()),
    model = new THREE.Group();
  for (const part of [...fan.children]) {
    part.position.sub(mid);
    model.add(part);
  }
  // its glow is its biggest note's, which notesFor gave first and the reverse put in front
  return { model, radiusM: box.getSize(mid).length() / 2, glow: DENOMINATIONS[notes[n - 1]!]!.glow };
}

/** A drop's look: the thing, turning inside `spin`, bobbing and leaning inside `lift`, and its glow. */
export interface DropLook {
  /** at the drop, on the ground */
  readonly root: THREE.Group;
  /** the item's middle over the ground, bobbing, and for the ostkaka leaning its top toward the camera */
  readonly lift: THREE.Group;
  /** the item, at its middle, turning; inked */
  readonly spin: THREE.Group;
  readonly halo: THREE.Sprite;
  readonly kind: DropKind;
  /** whether it shows the placeholder carton: its item has no model */
  readonly isPlaceholder: boolean;
  /** the item's radius (m): the halo stands this far behind its middle, seen from the camera, so it never covers its front */
  readonly radiusM: number;
  /** the halo across (m) */
  readonly haloM: number;
  /** where its bob and breath start (s), so two side by side don't move as one */
  readonly phaseS: number;
  /** its middle over the ground (m): UP_M, higher for a big gun whose halo would dip into the ground */
  readonly upM: number;
  /** how far it leans its top toward the camera (rad): the ostkaka only */
  readonly tiltRad: number;
  /** with less motion asked for, how far from facing the camera it is turned (rad) */
  readonly calmTurnRad: number;
  /** with less motion asked for, the way it faces, turned once from the camera the first time it is posed (rad); NaN until then */
  calmYaw: number;
}

/** What `dropLook` puts in its spin: the item's meshes and its radius (m), and money's own glow colour (sRGB). */
interface DropThing {
  readonly model: THREE.Object3D;
  readonly radiusM: number;
  readonly glow?: string;
}
const meshed = (geo: THREE.BufferGeometry): DropThing => ({
  model: new THREE.Mesh(geo, paintMat), // no shadow: a glow's thing floats
  radiusM: geo.boundingSphere?.radius ?? HALO_M / 2,
});

/**
 * What a drop shows: its gun as its build, the ostkaka or the money, or else the placeholder carton (null from the
 * first: its item has no model).
 */
export function dropThing(
  d: Pick<GroundDrop, 'kind' | 'item' | 'build' | 'kr'>,
  doc: Pick<Document, 'createElement'>,
): DropThing | null {
  if (d.kind === DropKind.WEAPON) return lyingGun(d.item, d.build);
  if (d.kind === DropKind.LOST) {
    const geo = LOST_GEOS[d.item];
    return geo ? { ...meshed(geo()), glow: GlowColour.LOST } : null;
  }
  return d.kind === DropKind.MONEY ? moneyFan(d.kr, doc) : meshed(ostkakaGeo());
}

/**
 * A new look for a drop of `d`'s kind and item; `missing` hears of an item with no model, which shows the placeholder.
 * Its geometry and materials are shared, so it is never disposed.
 */
export function dropLook(
  d: Pick<GroundDrop, 'kind' | 'item' | 'build' | 'kr' | 'x' | 'z'>,
  doc: Pick<Document, 'createElement'>,
  missing?: (item: string) => void,
): DropLook {
  const root = new THREE.Group(),
    lift = new THREE.Group(),
    spin = new THREE.Group();
  lift.rotation.order = 'YXZ'; // turned to the camera, then leant toward it
  spin.userData[INK_FLAG] = true;
  let thing = dropThing(d, doc);
  const isPlaceholder = !thing;
  if (!thing) {
    missing?.(d.item);
    thing = meshed(placeholderGeo());
  }
  spin.add(thing.model);
  const { radiusM } = thing,
    isGun = d.kind === DropKind.WEAPON,
    isOstkaka = d.kind === DropKind.HEALTH && !isPlaceholder,
    isLost = d.kind === DropKind.LOST && !isPlaceholder,
    haloM = isGun ? Math.max(HALO_M, radiusM * GUN_HALO_K * 2) : HALO_M,
    colour = thing.glow ?? (isGun ? (isLegendary(d) ? GlowColour.LEGENDARY : GlowColour.WEAPON) : GlowColour.HEALTH),
    halo = new THREE.Sprite(haloMat(colour, doc));
  halo.scale.setScalar(haloM);
  halo.raycast = () => {};
  lift.add(spin);
  root.add(lift, halo);
  return {
    root,
    lift,
    spin,
    halo,
    kind: d.kind,
    isPlaceholder,
    radiusM,
    haloM,
    phaseS: Math.abs(d.x * 0.37 + d.z * 0.73) % BOB_S,
    upM: UP_M + Math.max(0, haloM / 2 - UP_M + HALO_CLEAR_M),
    tiltRad: isOstkaka ? OSTKAKA_TILT_RAD : isLost ? LOST_TILT_RAD : 0,
    calmTurnRad: isOstkaka ? OSTKAKA_CALM_TURN_RAD : 0,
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
  const { lift, spin, halo, root } = look,
    s = t + look.phaseS,
    faceYaw = Math.atan2(eye.x - root.position.x, eye.z - root.position.z); // its +z toward the camera
  lift.position.y = look.upM + (calm ? 0 : Math.sin((s / BOB_S) * TAU) * BOB_M);
  // still, it faces the camera as it first sees it, so a gun isn't seen end-on and the ostkaka shows its tip and a cut
  if (calm && Number.isNaN(look.calmYaw)) look.calmYaw = faceYaw + look.calmTurnRad;
  const yaw = calm ? look.calmYaw : (t / (look.kind === DropKind.MONEY ? MONEY_TURN_S : TURN_S)) * TAU;
  if (look.tiltRad) {
    // leant toward the camera whichever way it has turned: turned to face it, leant, and the turn taken back inside
    lift.rotation.set(look.tiltRad, faceYaw, 0);
    spin.rotation.y = yaw - faceYaw;
  } else spin.rotation.y = yaw;
  const breath = !calm && look.kind === DropKind.HEALTH ? (0.5 - 0.5 * Math.cos((s / BREATHE_S) * TAU)) * BREATHE_K : 0;
  halo.scale.setScalar(look.haloM * (1 + breath));
  // from the item's middle away from the camera; the root has no turn, so the world's way is its own
  _toEye.set(root.position.x, root.position.y + lift.position.y, root.position.z).sub(eye);
  const len = _toEye.length() || 1;
  halo.position.set(
    (_toEye.x / len) * look.radiusM,
    lift.position.y + (_toEye.y / len) * look.radiusM,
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
  /** hears once of each item that drops with no model, so it gets noticed (a warning in dev mode); null to stay quiet */
  missingModel: ((item: string) => void) | null;
}

/** The drops in the world: a look for each while it lies there, made when it first shows and dropped when it goes. */
export class DropProps {
  private readonly looks = new Map<GroundDrop, DropLook & { seen: number }>();
  private frame = 0;
  /** the items with no model already told of (missingModel), so each is told once */
  private readonly toldMissing = new Set<string>();
  private readonly tellMissing = (item: string) => {
    if (this.toldMissing.has(item)) return;
    this.toldMissing.add(item);
    this.g.missingModel?.(item);
  };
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
          look = { ...dropLook(d, g.doc, this.tellMissing), seen: frame };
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
