import '#world/three-legacy';
import * as THREE from 'three';
import { placementFeet } from '#world/furniture/bales';
import {
  BUS_SHELTER,
  BUS_SHELTER_BACK_PANELS,
  BUS_SHELTER_PANES,
  BUS_STOP_SIGN,
  FURNITURE,
  type FurnitureModelId,
  type FurnitureSource,
  GOAL,
  type GoalSize,
  PALM_PLANTER,
  PALM_TOP_M,
  PITCH_PANEL_M,
  POLE_WIRES,
  SHELTER,
  SMALL_GOAL,
  type SolidBox,
} from '#world/furniture/definitions';
import type { FurniturePlacement } from '#world/furniture/placement';
import { wireSpans } from '#world/furniture/poles';
import { SOURCE_TINTS } from './sidewalk-mesh';

// Street furniture as low-poly Swedish small-town models (#144): one InstancedMesh per model and map cell, set once
// and never updated. Models are built here from boxes and cylinders with a colour per part; placement never
// sees them. Origin on the ground; +z is a bench's front and the way a lamp's arm reaches.

/**
 * A model: one vertex-coloured body, and the lamp glass apart so the night (#99) can light one shared material. `panes`
 * are glass that breaks on its own (a bus shelter's), drawn apart from the body so each can be hidden: the boxes are
 * the furniture definition's own, which the game's hit tests read too, in `colour` (sRGB).
 */
export interface FurnitureModel {
  body: THREE.BufferGeometry;
  glass?: THREE.BufferGeometry;
  panes?: { boxes: readonly SolidBox[]; colour: number };
}

// sRGB colours: painted steel (benches, bins), warm wood, park-bin green; the street lamps are galvanised, below
const POLE = 0x3b4442;
/** galvanised steel, a light matt grey: the street lamps' own colour, so POLE stays for the rest (#679) */
const LAMP_STEEL = 0xaeb3b5;
const LAMP_STEEL_DARK = 0x8a9092;
const WOOD = 0x8a5a3a;
const BENCH_METAL = 0x2e3233;
const BIN = 0x2f4a3a;
const BIN_LID = 0x24382c;

type Part = [THREE.BufferGeometry, number];

/** One non-indexed geometry from parts, each with its own sRGB colour baked into a `color` attribute. */
function merge(parts: readonly Part[]) {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  for (const [g0, srgb] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    c.set(srgb).convertSRGBToLinear();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
    if (g !== g0) g0.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) =>
  new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const cylinder = (rTop: number, rBottom: number, h: number, segments: number, y: number, open = false) =>
  new THREE.CylinderGeometry(rTop, rBottom, h, segments, 1, open).translate(0, y + h / 2, 0);

/** A tapered pole with a single arm reaching over the road and a flat shoebox luminaire, `headScale` times the standard. */
function lamp(heightM: number, armM: number, headScale: number): FurnitureModel {
  const armTiltRad = -0.18; // the arm rises a little towards its end
  const armY = heightM - 0.25;
  return {
    body: merge([
      [cylinder(0.16, 0.18, 0.45, 8, 0), LAMP_STEEL_DARK], // foot
      [cylinder(0.055, 0.1, heightM - 0.45, 8, 0.45, true), LAMP_STEEL],
      [
        box(
          0.07,
          0.07,
          armM,
          0,
          armY + (Math.sin(-armTiltRad) * armM) / 2,
          (armM / 2) * Math.cos(armTiltRad),
          armTiltRad,
        ),
        LAMP_STEEL,
      ],
      [
        box(0.26 * headScale, 0.1 * headScale, 0.55 * headScale, 0, armY + Math.sin(-armTiltRad) * armM + 0.02, armM),
        LAMP_STEEL_DARK,
      ], // luminaire
    ]),
    glass: merge([
      [box(0.2 * headScale, 0.03, 0.45 * headScale, 0, armY + Math.sin(-armTiltRad) * armM - 0.045, armM), 0xf4ecd0],
    ]),
  };
}

const BACK_TILT = 0.1; // rad
/** the lower back slat's middle: the back leg's front face at its height (-0.24 + 0.025 - 0.195 tan BACK_TILT), plus half a slat */
const BACK_SLAT_Z = -0.24 + 0.025 - 0.195 * Math.tan(BACK_TILT) + 0.035 / 2;

/** Slatted wooden seat and back on dark painted metal ends, 1.8 × 0.6 × 0.8 m; it faces +z. */
function bench(wood = WOOD, metal = BENCH_METAL): FurnitureModel {
  const parts: Part[] = [];
  for (const z of [-0.13, 0, 0.13]) parts.push([box(1.8, 0.04, 0.11, 0, 0.45, z), wood]);
  // the back leans back by BACK_TILT (rotateX by a negative angle tips the top towards -z), the slats on the legs' front
  for (const y of [0.6, 0.74])
    parts.push([box(1.8, 0.1, 0.035, 0, y, BACK_SLAT_Z - (y - 0.6) * Math.tan(BACK_TILT), -BACK_TILT), wood]);
  for (const x of [-0.78, 0.78]) {
    parts.push([box(0.05, 0.43, 0.05, x, 0.215, 0.2), metal]); // front leg
    parts.push([box(0.05, 0.8, 0.05, x, 0.405, -0.24, -BACK_TILT), metal]); // back leg and back support in one, tilted: lifted clear of the ground
    parts.push([box(0.05, 0.04, 0.5, x, 0.42, -0.02), metal]); // seat rail
  }
  return { body: merge(parts) };
}

/** A round park bin on a short post, about 0.45 × 0.8 m; the post is behind it (-z). */
function bin(): FurnitureModel {
  return {
    body: merge([
      [cylinder(0.025, 0.03, 0.85, 6, 0, true), POLE],
      [cylinder(0.2, 0.18, 0.55, 10, 0.25), BIN],
      [cylinder(0.215, 0.215, 0.05, 10, 0.8), BIN_LID],
    ]),
  };
}

// #305: what stands by the houses; each faces +z, the street
const WHEELIE = { green: 0x2f5d3a, black: 0x2a2c2d } as const;
const WHEEL = 0x1c1c1c;
// Swedish mailboxes: green, grey or black
const MAILBOX = { green: 0x2f4f3a, grey: 0x6b7069, black: 0x2a2b2c } as const;
const MAILBOX_COLOURS = Object.values(MAILBOX);
const MAILBOX_EDGE = 0x1e2120;
const WOOD_GREY = 0x7a6a58;
const CABINET = 0x7d8a80;
const CABINET_BASE = 0x4d5550;

/** A two-wheeled wheelie bin, lid hinged at the back by the wheels, about 0.6 × 0.72 × 1.05 m. */
function wheelieBin(colour: number): FurnitureModel {
  const axle = (x: number) =>
    new THREE.CylinderGeometry(0.1, 0.1, 0.06, 8).rotateZ(Math.PI / 2).translate(x, 0.1, -0.25);
  return {
    body: merge([
      [box(0.56, 0.92, 0.66, 0, 0.5, 0.02), colour],
      [box(0.6, 0.05, 0.72, 0, 0.985, 0), colour], // the lid, overhanging a little
      [box(0.5, 0.04, 0.04, 0, 1.03, -0.33), WHEEL], // the handle
      [axle(-0.25), WHEEL],
      [axle(0.25), WHEEL],
    ]),
  };
}

/**
 * A Swedish mailbox: an upright rectangular box, taller than wide and wider than deep, with a lid that slopes down to the
 * front over the slot, about 0.34 × 0.4 × 0.2 m on top of a post at 0.85 m. Not the round-topped American tunnel.
 */
function mailboxParts(x: number, colour: number): Part[] {
  return [
    [box(0.34, 0.4, 0.2, x, 1.05, 0), colour],
    [box(0.36, 0.025, 0.24, x, 1.265, 0, 0.18), colour], // the lid, sloping to the front
    [box(0.3, 0.015, 0.005, x, 1.17, 0.1025), MAILBOX_EDGE], // the flap's edge across the front
  ];
}
function mailbox(colour: number): FurnitureModel {
  return { body: merge([[box(0.07, 0.86, 0.07, 0, 0.43, -0.02), WOOD_GREY], ...mailboxParts(0, colour)]) };
}

/** A wooden stand of `n` mailboxes side by side, at the road edge in the outskirts. */
function mailboxStand(n: number): FurnitureModel {
  const step = 0.4;
  const span = n * step;
  const parts: Part[] = [
    [box(0.08, 0.9, 0.08, -span / 2, 0.45, -0.06), WOOD_GREY],
    [box(0.08, 0.9, 0.08, span / 2, 0.45, -0.06), WOOD_GREY],
    [box(span + 0.08, 0.06, 0.26, 0, 0.84, 0), WOOD_GREY], // the shelf the boxes sit on
  ];
  for (let i = 0; i < n; i++)
    parts.push(...mailboxParts(-span / 2 + step * (i + 0.5), MAILBOX_COLOURS[i % MAILBOX_COLOURS.length]));
  return { body: merge(parts) };
}

/** A grey-green street cabinet on a dark plinth, about 0.8 × 0.4 × 1.2 m. */
function streetCabinet(): FurnitureModel {
  return {
    body: merge([
      [box(0.78, 0.12, 0.38, 0, 0.06, 0), CABINET_BASE],
      [box(0.76, 0.98, 0.36, 0, 0.61, 0), CABINET],
      [box(0.8, 0.08, 0.4, 0, 1.14, 0), CABINET], // the roof, overhanging a little
    ]),
  };
}

// #305: along the country roads
const POST_WHITE = 0xeeeeea,
  POST_BAND = 0x1d1e1f,
  REFLECTOR = 0xd8d4c8;
/** A white roadside post, about 1.05 m, with a black band near the top and a reflector on each side of it, facing along the
 * road, into the traffic either way (the post's +z faces the road). */
function roadsidePost(): FurnitureModel {
  return {
    body: merge([
      [box(0.1, 1.05, 0.1, 0, 0.525, 0), POST_WHITE],
      [box(0.105, 0.2, 0.105, 0, 0.82, 0), POST_BAND],
      [box(0.01, 0.1, 0.05, -0.057, 0.82, 0), REFLECTOR],
      [box(0.01, 0.1, 0.05, 0.057, 0.82, 0), REFLECTOR],
    ]),
  };
}

/** a round bale's size (m): across, end to end, and how round its edges are */
const BALE_DIAMETER_M = 1.5,
  BALE_LENGTH_M = 1.3,
  BALE_EDGE_M = 0.15;

/** A wrapped round silage bale lying on its side, its edges rounded as the wrap pulls them, its axis along x. */
function silageBale(wrap: number): FurnitureModel {
  const r = BALE_DIAMETER_M / 2,
    h = BALE_LENGTH_M / 2,
    e = BALE_EDGE_M,
    // the profile turned round the axis: from the middle of one end out, round the edge, along the side and back in
    profile = [
      [0, -h],
      [r - e, -h],
      [r - e + e * Math.sin(Math.PI / 4), -h + e - e * Math.cos(Math.PI / 4)],
      [r, -h + e],
      [r, h - e],
      [r - e + e * Math.sin(Math.PI / 4), h - e + e * Math.cos(Math.PI / 4)],
      [r - e, h],
      [0, h],
    ].map(([x, y]) => new THREE.Vector2(x, y));
  return {
    body: merge([[new THREE.LatheGeometry(profile, 12).rotateZ(Math.PI / 2).translate(0, r, 0), wrap]]),
  };
}

const POLE_WOOD = 0x6b5a48,
  INSULATOR = 0xd9d6cc;
/** A weathered wooden utility pole with a crossarm square to the road and an insulator under each of its three wires. */
function utilityPole(): FurnitureModel {
  const insulatorM = 0.2,
    [, top] = POLE_WIRES,
    [arm] = POLE_WIRES;
  return {
    body: merge([
      [cylinder(0.1, 0.15, top.y - insulatorM, 7, 0), POLE_WOOD],
      [box(0.1, 0.12, 2 * Math.abs(arm.z) + 0.2, 0, arm.y - insulatorM - 0.06, 0), POLE_WOOD],
      ...POLE_WIRES.map(({ y, z }): Part => [box(0.08, insulatorM, 0.08, 0, y - insulatorM / 2, z), INSULATOR]),
    ]),
  };
}
// #2530: round Tallåsen's pitches and courts
const GOAL_WHITE = 0xf2f2ee,
  NET = 0xe4e6e4,
  FRAME_STEEL = 0x9aa1a3,
  FLAG = 0xe8622c,
  SHELTER_FRAME = 0x2b3a34,
  SHELTER_PANEL = 0xcfdcdd,
  FENCE_GREEN = 0x2f4f3c,
  NET_GREEN = 0x2f8f5b,
  BENCH_BROWN = 0x4a3227,
  GRANITE = 0x85847d,
  PIPE = 0x2c3034;
type Spot = readonly [number, number, number];
const between = (a: Spot, b: Spot) => {
  const along = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),
    lengthM = along.length();
  return {
    lengthM,
    turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.divideScalar(lengthM)),
    middle: a.map((v, i) => (v + b[i]) / 2) as [number, number, number],
  };
};
/** a round bar from one point to another, open at its ends */
function bar(a: Spot, b: Spot, r: number, segments = 6) {
  const { lengthM, turn, middle } = between(a, b);
  return new THREE.CylinderGeometry(r, r, lengthM, segments, 1, true).applyQuaternion(turn).translate(...middle);
}
/** a cord of a net: three faces, so it is seen from every side for half a box's triangles */
const cord = (a: Spot, b: Spot, r = 0.011) => bar(a, b, r, 3);
/** `n` + 1 even steps from a to b */
const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** A football goal with its net: white posts and crossbar with the mouth at +z, and a steel frame holding the net out at the back. */
function goal({ mouthM, barM, baseM, roofM, postM }: GoalSize, net = NET): FurnitureModel {
  const side = (mouthM + postM) / 2,
    front = baseM / 2,
    back = -baseM / 2,
    top = barM + postM / 2,
    roof = front - roofM,
    r = postM / 2,
    low = 0.03, // the ground frame's radius: it lies on the grass
    slope = (t: number): [number, number] => [low + (top - low) * t, back + (roof - back) * t], // up the net's back: y, z
    meshM = 0.42;
  const parts: Part[] = [[bar([-side - r, top, front], [side + r, top, front], r, 8), GOAL_WHITE]];
  for (const x of [-side, side]) {
    parts.push([bar([x, 0, front], [x, top, front], r, 8), GOAL_WHITE]);
    parts.push([bar([x, low, front], [x, low, back], low), FRAME_STEEL]);
    parts.push([bar([x, top, front], [x, top, roof], low), FRAME_STEEL]);
    parts.push([bar([x, low, back], [x, top, roof], low), FRAME_STEEL]);
    // the side nets: cords up, each to the roof or the leaning back, and along
    for (const z of steps(front, back, Math.round(baseM / meshM)).slice(1, -1)) {
      const y = z >= roof ? top : low + ((top - low) * (z - back)) / (roof - back);
      parts.push([cord([x, low, z], [x, y, z]), net]);
    }
    for (const t of steps(0, 1, Math.round(barM / meshM)).slice(1, -1)) {
      const [y, z] = slope(t);
      parts.push([cord([x, y, front], [x, y, z]), net]);
    }
  }
  parts.push([bar([-side, low, back], [side, low, back], low), FRAME_STEEL]);
  for (const x of steps(-side, side, Math.round(mouthM / meshM)).slice(1, -1)) {
    parts.push([cord([x, low, back], [x, top, roof]), net]);
    parts.push([cord([x, top, roof], [x, top, front]), net]);
  }
  for (const t of steps(0, 1, Math.round(barM / meshM)).slice(1)) {
    const [y, z] = slope(t);
    parts.push([cord([-side, y, z], [side, y, z]), net]);
  }
  return { body: merge(parts) };
}

/** A corner flag on its pole, blown out to +x. */
function cornerFlag(): FurnitureModel {
  const { heightM } = FURNITURE['corner-flag'];
  return {
    body: merge([
      [cylinder(0.02, 0.02, heightM, 6, 0), GOAL_WHITE],
      [box(0.4, 0.32, 0.015, 0.22, heightM - 0.18, 0), FLAG],
    ]),
  };
}

/** A team shelter (avbytarbås): a dark frame, pale panels at the back, the ends and the roof, and a bench; open to +z. */
function teamShelter(): FurnitureModel {
  const { widthM: w, depthM: d, heightM: h, wallM: t } = SHELTER,
    parts: Part[] = [
      [box(w, t, d, 0, h - t / 2, 0), SHELTER_FRAME],
      [box(w - 2 * t, h - 0.3 - t, 0.03, 0, 0.3 + (h - 0.3 - t) / 2, -d / 2 + t / 2), SHELTER_PANEL],
      [box(w, 0.3, t, 0, 0.15, -d / 2 + t / 2), SHELTER_FRAME],
      [box(w - 0.4, 0.05, 0.4, 0, 0.45, -d / 2 + 0.42), WOOD],
      [box(w - 0.4, 0.28, 0.04, 0, 0.8, -d / 2 + 0.18), WOOD],
    ];
  for (const x of steps(-w / 2 + t / 2, w / 2 - t / 2, 3))
    parts.push([box(t, h - t, t, x, (h - t) / 2, -d / 2 + t / 2), SHELTER_FRAME]);
  for (const x of steps(-w / 2 + 0.6, w / 2 - 0.6, 2))
    parts.push([box(0.06, 0.43, 0.3, x, 0.215, -d / 2 + 0.42), SHELTER_FRAME]);
  for (const side of [-1, 1]) {
    const x = (side * (w - t)) / 2;
    parts.push([box(t, h - t, t, x, (h - t) / 2, d / 2 - t / 2), SHELTER_FRAME]);
    parts.push([box(0.03, h - 0.5, d - 2 * t, x, 0.4 + (h - 0.5) / 2, 0), SHELTER_PANEL]);
  }
  return { body: merge(parts) };
}

/** A block split from rock: a box whose sides aren't quite flat, the same way every time. */
function hewn(w: number, h: number, d: number, x: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 3, 1).toNonIndexed(),
    p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    // by where the corner is, so the faces that share it stay together
    const at = Math.sin(p.getX(i) * 91 + p.getY(i) * 37 + p.getZ(i) * 53);
    p.setX(i, p.getX(i) + 0.022 * at);
    p.setZ(i, p.getZ(i) + 0.022 * Math.sin(at * 40));
  }
  g.translate(x, h / 2, z).computeVertexNormals();
  return g;
}

/** A rough granite post of that rail. */
const railPost = (): Part[] => [[hewn(0.24, FURNITURE['rail-post'].heightM, 0.22, 0, -0.04), GRANITE]];

/** A length of the rail round the A-plan: a rough granite post, and the dark steel pipe along the posts, on the pitch side (+z). */
function pitchRail(): FurnitureModel {
  // a little into the next one, which stands higher or lower on the slope
  const pipe = new THREE.CylinderGeometry(0.04, 0.04, PITCH_PANEL_M + 0.06, 6)
    .rotateZ(Math.PI / 2)
    .translate(0, 0.95, 0.12);
  return {
    body: merge([...railPost(), [pipe, PIPE]]),
  };
}

/** An advertising board: white, with a painted end and stripe, on two short legs. No name on it: letters would cost more than the rest. */
function adBoard(colour: number): FurnitureModel {
  const { widthM: w, heightM: h } = FURNITURE['ad-board'],
    parts: Part[] = [[box(w - 0.06, h - 0.12, 0.04, 0, 0.12 + (h - 0.12) / 2, 0), GOAL_WHITE]];
  for (const x of [-1, 1]) parts.push([box(0.06, h - 0.05, 0.05, x, (h - 0.05) / 2, -0.024), FRAME_STEEL]);
  parts.push([box(0.5, 0.44, 0.012, -w / 2 + 0.42, 0.46, 0.022), colour]);
  parts.push([box(1.7, 0.12, 0.012, 0.35, 0.56, 0.022), colour]);
  parts.push([box(1.2, 0.07, 0.012, 0.1, 0.34, 0.022), PIPE]);
  return { body: merge(parts) };
}

/** A tennis net on its two posts, a white band along its top, a little lower in the middle. */
function tennisNet(): FurnitureModel {
  const { widthM, heightM } = FURNITURE['tennis-net'],
    end = widthM / 2 - 0.04,
    top = heightM - 0.03,
    parts: Part[] = [];
  for (const x of [-end, end]) parts.push([bar([x, 0, 0], [x, heightM, 0], 0.04), FENCE_GREEN]);
  const dip = (x: number) => top - 0.15 * (1 - Math.abs(x) / end);
  for (const [a, b] of [
    [-end, 0],
    [0, end],
  ]) {
    const { lengthM, turn, middle } = between([a, dip(a), 0], [b, dip(b), 0]);
    parts.push([new THREE.BoxGeometry(0.06, lengthM, 0.02).applyQuaternion(turn).translate(...middle), GOAL_WHITE]);
    for (const share of [0.15, 0.4, 0.65, 0.85])
      parts.push([cord([a, dip(a) * share, 0], [b, dip(b) * share, 0]), BENCH_METAL]);
  }
  for (const x of steps(-end, end, 32).slice(1, -1)) parts.push([cord([x, 0.06, 0], [x, dip(x), 0]), BENCH_METAL]);
  return { body: merge(parts) };
}

/** A panel of mesh fence, a post at each end, rails and wires: green round the tennis court, bare steel along Industrigatan. */
function meshFence(colour: number): FurnitureModel {
  const { heightM } = FURNITURE['court-fence'],
    half = PITCH_PANEL_M / 2,
    parts: Part[] = [];
  for (const x of [-half + 0.04, half - 0.04]) parts.push([bar([x, 0, 0], [x, heightM, 0], 0.035), colour]);
  for (const y of [0.08, heightM - 0.04]) parts.push([bar([-half, y, 0], [half, y, 0], 0.025, 4), colour]);
  for (const x of steps(-half, half, 12).slice(1, -1))
    parts.push([cord([x, 0.08, 0], [x, heightM - 0.04, 0], 0.008), colour]);
  for (const y of steps(0.08, heightM - 0.04, 6).slice(1, -1))
    parts.push([cord([-half, y, 0], [half, y, 0], 0.008), colour]);
  return { body: merge(parts) };
}
const WIRE = 0x23262a;
/** how far a wire sags in its middle, as a share of its span: it still clears a truck past a missing pole */
const WIRE_SAG_SHARE = 0.016;
/** straight pieces a wire is drawn in */
const WIRE_PIECES = 8;

/** Every span's three wires as one mesh of line segments. */
function wires(placements: readonly FurniturePlacement[], groundAt: (x: number, z: number) => number) {
  const pos: number[] = [];
  const end = (p: FurniturePlacement, w: { y: number; z: number }) => ({
    x: p.x + Math.sin(p.rotationY) * w.z * p.scale,
    y: groundAt(p.x, p.z) + w.y * p.scale,
    z: p.z + Math.cos(p.rotationY) * w.z * p.scale,
  });
  for (const [from, to] of wireSpans(placements))
    for (const w of POLE_WIRES) {
      const a = end(from, w),
        b = end(to, w),
        sagM = WIRE_SAG_SHARE * Math.hypot(b.x - a.x, b.z - a.z);
      const at = (t: number) =>
        pos.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * sagM * t * (1 - t), a.z + (b.z - a.z) * t);
      for (let i = 0; i < WIRE_PIECES; i++) {
        at(i / WIRE_PIECES);
        at((i + 1) / WIRE_PIECES);
      }
    }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const mesh = new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({ color: new THREE.Color(WIRE).convertSRGBToLinear() }),
  );
  mesh.name = 'furniture:wires';
  mesh.matrixAutoUpdate = false;
  return mesh;
}

// #3057: at the bus stops, in Jönköpings Länstrafik's colours as its stops show them (Gränna, Brandstorp): a white sign
// and fascia with a red band for the Länstrafiken wordmark, the shelter's frame a dark blue-grey under a pale roof
const BUS_GLASS = 0xb9cdd3,
  BUS_FRAME = 0x36404c,
  BUS_ROOF = 0xc9ccc8,
  JLT_RED = 0xd3222a,
  SIGN_WHITE = 0xeeeeea,
  SIGN_TEXT = 0x2b2f31,
  TIMETABLE = 0x2b2f31;

/** A busskur: a glass back and ends in a dark frame, a pale flat roof reaching out past them over the open front (+z), a bench along the back. */
function busShelter(): FurnitureModel {
  const { widthM: w, depthM: d, heightM: h, roofOverM: over, frameM: t, roofM: roof } = BUS_SHELTER,
    back = -d / 2 + t / 2,
    front = d / 2 - over - t / 2, // the front posts, under the roof
    parts: Part[] = [
      [box(w, roof, d - 0.04, 0, h - roof / 2, -0.02), BUS_ROOF], // stops where the fascia starts, so no faces share a plane
      // the fascia along the roof's front edge: white for the stop's name, and its last 40 % the red Länstrafiken band
      [box(w * 0.6, 0.14, 0.04, -w * 0.2, h - 0.07, d / 2 - 0.02), SIGN_WHITE],
      [box(w * 0.4, 0.14, 0.04, w * 0.3, h - 0.07, d / 2 - 0.02), JLT_RED],
      [box(w - 0.5, 0.05, 0.38, 0, 0.45, back + 0.24), WOOD],
      [box(w - 0.5, 0.2, 0.03, 0, 0.75, back + 0.06), WOOD],
      [box(0.5, 0.7, 0.03, w / 2 - 0.45, 1.5, back + 0.03), TIMETABLE], // the timetable's frame on the back wall
    ];
  for (const x of steps(-w / 2 + t / 2, w / 2 - t / 2, 2))
    parts.push([box(t, h - roof, t, x, (h - roof) / 2, back), BUS_FRAME]);
  for (const x of steps(-w / 2 + 0.7, w / 2 - 0.7, 2))
    parts.push([box(0.05, 0.43, 0.3, x, 0.215, back + 0.24), BUS_FRAME]);
  for (const side of [-1, 1]) {
    const x = (side * (w - t)) / 2;
    parts.push([box(t, h - roof, t, x, (h - roof) / 2, front), BUS_FRAME]);
  }
  // a post of the frame between each two panels of the back's glass, midway between them
  for (let k = 1; k < BUS_SHELTER_BACK_PANELS; k++) {
    const x = (BUS_SHELTER_PANES[k - 1].x + BUS_SHELTER_PANES[k].x) / 2;
    parts.push([box(t, h - roof, t, x, (h - roof) / 2, back), BUS_FRAME]);
  }
  // the glass back's panels and ends are panes of their own, each broken and mended apart (StreetFurniture.setPaneBroken)
  return { body: merge(parts), panes: { boxes: BUS_SHELTER_PANES, colour: BUS_GLASS } };
}

/**
 * A stop's sign, as JLT's are: a white plate with a red band at the top for the Länstrafiken wordmark, under it the stop's
 * name and its lines, the same on both faces, on top of a grey pole with a timetable and a notice panel round it. The pole
 * ends inside the plate's bottom edge and is no thicker than the plate, so it never shows through.
 */
function busStopSign(): FurnitureModel {
  const { plateW: pw, plateH: ph, plateD: pd, bandH, heightM: top, poleR } = BUS_STOP_SIGN,
    bottom = top - ph,
    face = pd / 2 + 0.002, // how far each face's lettering stands off the plate's middle
    parts: Part[] = [
      [cylinder(poleR, poleR, bottom + 0.02, 8, 0), POLE],
      [box(pw, bandH, pd, 0, top - bandH / 2, 0), JLT_RED],
      [box(pw, ph - bandH, pd, 0, bottom + (ph - bandH) / 2, 0), SIGN_WHITE],
      [box(0.26, 0.36, 0.1, 0, 1.45, 0), TIMETABLE], // the tidtabell round the pole, read from either side
      [box(0.2, 0.16, 0.1, 0, 1.12, 0), TIMETABLE], // and a smaller panel for other notices under it
    ];
  const body = top - bandH; // the white part's top
  for (const z of [-face, face]) {
    parts.push([box(pw * 0.62, 0.045, 0.004, -pw * 0.06, top - bandH / 2, z), SIGN_WHITE]); // the wordmark
    parts.push([box(pw * 0.66, 0.04, 0.004, 0, body - 0.07, z), SIGN_TEXT]); // the stop's name
    for (const row of [0, 1, 2]) {
      const y = body - 0.17 - row * 0.09;
      parts.push([box(0.08, 0.045, 0.004, -pw / 2 + 0.08, y, z), SIGN_TEXT]); // a line's number
      parts.push([box(pw * 0.42, 0.025, 0.004, 0.06, y, z), SIGN_TEXT]); // and where it goes
    }
  }
  return { body: merge(parts) };
}

const PLANTER = 0x8e8c86,
  PLANTER_SHRUB = 0x9cad3c, // the yellow-green of a clipped golden privet
  PALM_TRUNK = 0x5b4a3a,
  PALM_LEAF = 0x567f34;
/** the palm's fan leaves */
const PALM_LEAVES = 8; // even, so the fans tip up and down in turn all the way round

/** A windmill palm in a square concrete planter, its foot hidden in a round collar of clipped shrubs, its fans spread round the top. */
function palmPlanter(): FurnitureModel {
  const { baseM, baseH, collarR, collarH, trunkH, leafM, leafTilt } = PALM_PLANTER,
    top = PALM_TOP_M,
    parts: Part[] = [
      [box(baseM, baseH, baseM, 0, baseH / 2, 0), PLANTER],
      [cylinder(collarR * 0.9, collarR, collarH, 10, baseH), PLANTER_SHRUB],
      [cylinder(0.1, 0.14, trunkH, 7, baseH + collarH * 0.6), PALM_TRUNK],
    ];
  for (let i = 0; i < PALM_LEAVES; i++) {
    // each fan a flat blade out from the trunk's top, turned round it, every other one tipping up and the rest down
    const droop = i % 2 ? leafTilt : -leafTilt;
    const leaf = new THREE.BoxGeometry(0.42, 0.03, leafM)
      .translate(0, 0, leafM / 2)
      .rotateX(droop)
      .rotateY((i / PALM_LEAVES) * Math.PI * 2)
      .translate(0, top, 0);
    parts.push([leaf, PALM_LEAF]);
  }
  return { body: merge(parts) };
}

/** Every model by id; the registry is the seam where a GLB-backed model could later stand in (#59). */
export const FURNITURE_MODELS: Readonly<Record<FurnitureModelId, () => FurnitureModel>> = {
  'lamp-arm': () => lamp(6.5, 1.25, 1),
  'lamp-arm-short': () => lamp(5, 1, 0.8),
  'bench-wood': () => bench(),
  'bench-brown': () => bench(BENCH_BROWN),
  'bin-green': bin,
  'wheelie-bin-green': () => wheelieBin(WHEELIE.green),
  'wheelie-bin-black': () => wheelieBin(WHEELIE.black),
  'mailbox-green': () => mailbox(MAILBOX.green),
  'mailbox-grey': () => mailbox(MAILBOX.grey),
  'mailbox-black': () => mailbox(MAILBOX.black),
  'mailbox-stand-3': () => mailboxStand(3),
  'mailbox-stand-4': () => mailboxStand(4),
  'mailbox-stand-5': () => mailboxStand(5),
  'mailbox-stand-6': () => mailboxStand(6),
  'street-cabinet': streetCabinet,
  'roadside-post': roadsidePost,
  'silage-bale-white': () => silageBale(0xe9ebe6),
  'silage-bale-green': () => silageBale(0x3d6545),
  'utility-pole': utilityPole,
  'football-goal': () => goal(GOAL),
  'small-goal': () => goal(SMALL_GOAL),
  'corner-flag': cornerFlag,
  'team-shelter': teamShelter,
  'pitch-rail': pitchRail,
  'rail-post': () => ({ body: merge(railPost()) }),
  'tennis-net': tennisNet,
  'court-fence': () => meshFence(FENCE_GREEN),
  'chain-link': () => meshFence(FRAME_STEEL),
  'football-goal-green': () => goal(GOAL, NET_GREEN),
  'ad-board-red': () => adBoard(0xb5322b),
  'ad-board-blue': () => adBoard(0x2d5aa0),
  'ad-board-green': () => adBoard(0x2f7a4a),
  'bus-shelter': busShelter,
  'bus-stop-sign': busStopSign,
  'palm-planter': palmPlanter,
};

export interface StreetFurnitureOptions {
  /** the ground under (x, z), the same people stand on */
  groundAt(x: number, z: number): number;
  /** tint each object by its source (OSM green, override yellow, procedural red): the ?debug=furniture view */
  debugSources?: boolean;
  /**
   * the lamp glass, made by the caller so it outlives this draw: the builder's preview redraws the furniture, and the
   * street lights keep lighting the same glass. Left out, the draw makes and frees its own.
   */
  luminaire?: THREE.MeshLambertMaterial;
}

const SOURCE_INDEX: Record<FurnitureSource, number> = { osm: 0, override: 1, procedural: 2 };
/** each model's instances are split into cells this big (m), so the main and shadow passes cull whole cells, as the trees do */
const CELL_M = 400;
const _pane = new THREE.Matrix4();
const NO_SIZE = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Where one placement's panes are drawn: panes.length instances from `first` in `mesh`, each at `base` (the placement's
 * own matrix) times its `local` box, and which of them are broken. A pane of a detached placement is a child of its
 * object, in `children`, until it goes back; `object` is that object while it is detached, null while it stands.
 */
interface PaneSlots {
  mesh: THREE.InstancedMesh;
  first: number;
  base: THREE.Matrix4;
  local: readonly THREE.Matrix4[];
  broken: boolean[];
  children: (THREE.Mesh | null)[];
  object: THREE.Group | null;
}

/**
 * The meshes for a set of placements: one InstancedMesh per model body and per lamp glass in each CELL_M cell. Adds nothing to a scene;
 * dispose() frees every geometry and material made here.
 */
export class StreetFurniture {
  readonly meshes: THREE.InstancedMesh[] = [];
  /** the wires between the utility poles, null without any */
  readonly wires: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> | null;
  /** the lamp glass, shared by every lamp, for the night (#99) to light */
  readonly materials: { body: THREE.MeshLambertMaterial; luminaire: THREE.MeshLambertMaterial };
  readonly triangles: number;
  /** false when the lamp glass came from the caller, which frees it */
  private readonly ownsLuminaire: boolean;
  /** the panes' glass, one material for each colour: opaque, as sorting see-through instances goes wrong */
  private readonly paneMaterials = new Map<number, THREE.MeshLambertMaterial>();
  /** each placement with panes, by its id, where they are drawn: the id outlives the placement objects a rebuild makes */
  private readonly paneSlots = new Map<string, PaneSlots>();
  /** each cell's placements and the InstancedMeshes that draw them, in the same order */
  private readonly batches: { list: readonly FurniturePlacement[]; meshes: THREE.InstancedMesh[] }[] = [];
  /** where each placement is drawn, built by the first `detach`: only Rapier's world asks, once a prop is knocked */
  private slots: Map<FurniturePlacement, [mesh: THREE.InstancedMesh, index: number][]> | null = null;
  /**
   * each detached placement's object, and the slots and matrices it had in its batch, for `reattach`; `tints` are the
   * materials made for it alone, to free when it goes back
   */
  private readonly detached = new Map<
    FurniturePlacement,
    {
      object: THREE.Object3D;
      slots: [mesh: THREE.InstancedMesh, index: number][];
      matrices: THREE.Matrix4[];
      tints: THREE.Material[];
    }
  >();

  constructor(
    placements: readonly FurniturePlacement[],
    { groundAt, debugSources = false, luminaire }: StreetFurnitureOptions,
  ) {
    this.ownsLuminaire = !luminaire;
    this.materials = {
      body: new THREE.MeshLambertMaterial({ vertexColors: true }),
      luminaire: luminaire ?? new THREE.MeshLambertMaterial({ vertexColors: true }),
    };
    // three bounds an InstancedMesh by all its instances: one for the whole world would never be culled
    const byCell = new Map<string, { id: FurnitureModelId; list: FurniturePlacement[] }>();
    const feet = placementFeet(placements, groundAt),
      footByPlacement = new Map(placements.map((p, i) => [p, feet[i]]));
    for (const p of placements) {
      const key = `${p.modelId}|${Math.floor(p.x / CELL_M)},${Math.floor(p.z / CELL_M)}`;
      let cell = byCell.get(key);
      if (!cell) {
        cell = { id: p.modelId, list: [] };
        byCell.set(key, cell);
      }
      cell.list.push(p);
    }
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const tint = new THREE.Color();
    let triangles = 0;
    for (const { id, list } of byCell.values()) {
      const model = FURNITURE_MODELS[id]();
      const parts: [THREE.BufferGeometry, THREE.MeshLambertMaterial, boolean][] = [
        [model.body, this.materials.body, true],
      ];
      if (model.glass) parts.push([model.glass, this.materials.luminaire, false]);
      const batch = { list, meshes: [] as THREE.InstancedMesh[] };
      this.batches.push(batch);
      for (const [geometry, material, shadows] of parts) {
        const mesh = new THREE.InstancedMesh(geometry, material, list.length);
        mesh.name = `furniture:${id}${shadows ? '' : ':glass'}`;
        list.forEach((p, i) => {
          q.setFromAxisAngle(up, p.rotationY);
          const foot = footByPlacement.get(p) ?? { x: p.x, y: groundAt(p.x, p.z), z: p.z };
          mesh.setMatrixAt(i, m.compose(v.set(foot.x, foot.y, foot.z), q, s.setScalar(p.scale)));
          if (debugSources) mesh.setColorAt(i, tint.set(SOURCE_TINTS[SOURCE_INDEX[p.source]]).convertSRGBToLinear());
        });
        mesh.castShadow = shadows;
        mesh.receiveShadow = shadows;
        mesh.matrixAutoUpdate = false;
        mesh.computeBoundingSphere(); // over this cell's instances
        triangles += (geometry.getAttribute('position').count / 3) * list.length;
        this.meshes.push(mesh);
        batch.meshes.push(mesh);
      }
      if (model.panes?.boxes.length)
        triangles += this.drawPanes(id, list, model.panes, footByPlacement, groundAt, debugSources);
    }
    this.triangles = triangles;
    this.wires = wires(placements, groundAt);
  }

  /**
   * A cell's panes, all in one InstancedMesh of a unit box, each instance scaled to its pane: kept out of the batch's
   * meshes, whose instance i is placement i, as `detach` pairs them. Returns the triangles drawn.
   */
  private drawPanes(
    id: FurnitureModelId,
    list: readonly FurniturePlacement[],
    panes: NonNullable<FurnitureModel['panes']>,
    footByPlacement: Map<FurniturePlacement, { x: number; y: number; z: number }>,
    groundAt: (x: number, z: number) => number,
    debugSources: boolean,
  ) {
    let material = this.paneMaterials.get(panes.colour);
    if (!material) {
      material = new THREE.MeshLambertMaterial({ color: new THREE.Color(panes.colour).convertSRGBToLinear() });
      this.paneMaterials.set(panes.colour, material);
    }
    const n = panes.boxes.length,
      geometry = new THREE.BoxGeometry(1, 1, 1),
      mesh = new THREE.InstancedMesh(geometry, material, list.length * n),
      local = panes.boxes.map(b =>
        new THREE.Matrix4().compose(
          new THREE.Vector3(b.x, b.y, b.z),
          new THREE.Quaternion(),
          new THREE.Vector3(b.widthM, b.heightM, b.depthM),
        ),
      ),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      tint = new THREE.Color();
    mesh.name = `furniture:${id}:panes`;
    list.forEach((p, i) => {
      const foot = footByPlacement.get(p) ?? { x: p.x, y: groundAt(p.x, p.z), z: p.z },
        base = new THREE.Matrix4().compose(
          new THREE.Vector3(foot.x, foot.y, foot.z),
          q.setFromAxisAngle(up, p.rotationY),
          new THREE.Vector3().setScalar(p.scale),
        );
      for (let k = 0; k < n; k++) {
        mesh.setMatrixAt(i * n + k, _pane.multiplyMatrices(base, local[k]));
        if (debugSources)
          mesh.setColorAt(i * n + k, tint.set(SOURCE_TINTS[SOURCE_INDEX[p.source]]).convertSRGBToLinear());
      }
      this.paneSlots.set(p.id, {
        mesh,
        first: i * n,
        base,
        local,
        broken: local.map(() => false),
        children: local.map(() => null),
        object: null,
      });
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.computeBoundingSphere();
    this.meshes.push(mesh);
    return ((geometry.index?.count ?? geometry.getAttribute('position').count) / 3) * list.length * n;
  }

  /**
   * Hides pane k of the placement with id `placementId` while it is broken, and shows it again once it is mended; a
   * knocked placement's object (detach) loses a broken pane at once and gets a mended one back at once too, where it
   * lies: a shelter your car knocked over stays down, and its glass is mended all the same (glass-panes.ts). False when
   * it has no pane k drawn here.
   */
  setPaneBroken(placementId: string, k: number, broken: boolean) {
    const slots = this.paneSlots.get(placementId);
    if (!slots || k < 0 || k >= slots.local.length) return false;
    slots.broken[k] = broken;
    if (slots.object) {
      if (broken) {
        slots.children[k]?.removeFromParent();
        slots.children[k] = null;
      } else if (!slots.children[k]) this.addPaneChild(slots, k, slots.object);
      return true;
    }
    slots.mesh.setMatrixAt(slots.first + k, broken ? NO_SIZE : _pane.multiplyMatrices(slots.base, slots.local[k]));
    slots.mesh.instanceMatrix.needsUpdate = true;
    return true;
  }

  /**
   * Takes one placement out of its InstancedMesh and returns it as an object of its own, in the same place, for
   * something that moves it: a mailbox a car knocked over (#54). Adds nothing to a scene. Null if it isn't drawn here.
   */
  detach(p: FurniturePlacement): THREE.Object3D | null {
    if (!this.slots) {
      const map = new Map<FurniturePlacement, [mesh: THREE.InstancedMesh, index: number][]>();
      for (const { list, meshes } of this.batches)
        list.forEach((q, i) => {
          for (const mesh of meshes) {
            const slots = map.get(q);
            if (slots) slots.push([mesh, i]);
            else map.set(q, [[mesh, i]]);
          }
        });
      this.slots = map;
    }
    const slots = this.slots.get(p);
    if (!slots) return null;
    this.slots.delete(p);
    const group = new THREE.Group(),
      matrices: THREE.Matrix4[] = [],
      tints: THREE.Material[] = [];
    for (const [mesh, i] of slots) {
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(i, m);
      matrices.push(m.clone());
      let material = mesh.material as THREE.Material;
      if (mesh.instanceColor) {
        // ?debug=furniture's tint is the instance's colour, which a Mesh has none of: a material of its own carries it
        const tinted = (material as THREE.MeshLambertMaterial).clone();
        mesh.getColorAt(i, tinted.color);
        tints.push(tinted);
        material = tinted;
      }
      if (mesh.material === this.materials.luminaire) {
        // a knocked lamp's glass is dark, whatever the hour: its pole broke away from its foot, and the cable with it
        if (material === mesh.material) {
          material = (material as THREE.MeshLambertMaterial).clone();
          tints.push(material);
        }
        (material as THREE.MeshLambertMaterial).emissiveIntensity = 0;
      }
      const part = new THREE.Mesh(mesh.geometry, material);
      part.castShadow = mesh.castShadow;
      part.receiveShadow = mesh.receiveShadow;
      group.add(part);
      if (group.children.length === 1) m.decompose(group.position, group.quaternion, group.scale);
      mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); // gone from the batch: a zero-size instance draws nothing
      mesh.instanceMatrix.needsUpdate = true;
    }
    // its unbroken panes go with it, where they stand on it
    const panes = this.paneSlots.get(p.id);
    if (panes) {
      panes.object = group;
      panes.local.forEach((_local, k) => {
        panes.mesh.setMatrixAt(panes.first + k, NO_SIZE);
        if (!panes.broken[k]) this.addPaneChild(panes, k, group);
      });
      panes.mesh.instanceMatrix.needsUpdate = true;
    }
    this.detached.set(p, { object: group, slots, matrices, tints });
    return group;
  }

  /** Pane k of a detached placement, as a child of its object, where it stands on it. */
  private addPaneChild(slots: PaneSlots, k: number, object: THREE.Group) {
    const pane = new THREE.Mesh(slots.mesh.geometry, slots.mesh.material);
    slots.local[k].decompose(pane.position, pane.quaternion, pane.scale);
    pane.castShadow = pane.receiveShadow = true;
    object.add(pane);
    slots.children[k] = pane;
  }

  /** Puts a detached placement back in its batch, where it stood, and takes its object out of the scene. */
  reattach(p: FurniturePlacement) {
    const d = this.detached.get(p);
    if (!d) return false;
    this.detached.delete(p);
    d.slots.forEach(([mesh, i], k) => {
      mesh.setMatrixAt(i, d.matrices[k]);
      mesh.instanceMatrix.needsUpdate = true;
    });
    this.slots?.set(p, d.slots);
    const panes = this.paneSlots.get(p.id);
    if (panes) {
      panes.object = null;
      // the unbroken ones, back in the batch
      panes.local.forEach((local, k) => {
        panes.children[k] = null;
        panes.mesh.setMatrixAt(panes.first + k, panes.broken[k] ? NO_SIZE : _pane.multiplyMatrices(panes.base, local));
      });
      panes.mesh.instanceMatrix.needsUpdate = true;
    }
    d.object.removeFromParent();
    for (const tint of d.tints) tint.dispose();
    return true;
  }

  dispose() {
    // the detached objects draw the batches' geometry, which goes below: out of the scene with them
    for (const d of this.detached.values()) {
      d.object.removeFromParent();
      for (const tint of d.tints) tint.dispose();
    }
    this.detached.clear();
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.wires?.geometry.dispose();
    this.wires?.material.dispose();
    this.materials.body.dispose();
    for (const material of this.paneMaterials.values()) material.dispose();
    if (this.ownsLuminaire) this.materials.luminaire.dispose();
  }
}
