// What each kind of street furniture is, as placement sees it: its footprint, the space it keeps and where it may
// stand (#144). Pure data: no three.js. How a kind is modelled is src/world/mesh/street-furniture.ts's business.

export type FurnitureKind =
  | 'street-lamp'
  | 'bench'
  | 'waste-bin'
  // what a house has at its street (#305)
  | 'wheelie-bin'
  | 'mailbox'
  | 'mailbox-stand'
  | 'street-cabinet'
  // along the country roads and in the fields (#305)
  | 'roadside-post'
  | 'silage-bale'
  | 'utility-pole'
  // round Tallåsen's pitches and courts (#2530)
  | 'football-goal'
  | 'small-goal'
  | 'corner-flag'
  | 'team-shelter'
  | 'pitch-rail'
  | 'rail-post'
  | 'tennis-net'
  | 'court-fence'
  | 'ad-board'
  // at the bus stops (#3057)
  | 'bus-shelter'
  | 'bus-stop-sign'
  | 'palm-planter';
/** every model src/world/mesh/street-furniture.ts can build, so a misspelt id is a compile error */
export type FurnitureModelId =
  | 'lamp-arm'
  | 'lamp-arm-short'
  | 'bench-wood'
  | 'bin-green'
  | 'wheelie-bin-green'
  | 'wheelie-bin-black'
  | 'mailbox-green'
  | 'mailbox-grey'
  | 'mailbox-black'
  | 'mailbox-stand-3'
  | 'mailbox-stand-4'
  | 'mailbox-stand-5'
  | 'mailbox-stand-6'
  | 'street-cabinet'
  | 'roadside-post'
  | 'silage-bale-white'
  | 'silage-bale-green'
  | 'utility-pole'
  | 'football-goal'
  | 'small-goal'
  | 'corner-flag'
  | 'team-shelter'
  | 'pitch-rail'
  | 'rail-post'
  | 'tennis-net'
  | 'court-fence'
  | 'bench-brown'
  | 'football-goal-green'
  | 'chain-link'
  | 'ad-board-red'
  | 'ad-board-blue'
  | 'ad-board-green'
  | 'bus-shelter'
  | 'bus-stop-sign'
  | 'palm-planter';
/** where a road or place is, for what furniture it gets; see context.ts */
export type FurnitureContext = 'torget' | 'centre' | 'main' | 'residential' | 'outer' | 'path';
/** osm: drawn where OpenStreetMap maps it; override: local knowledge in overrides.ts; procedural: a rule placed it */
export type FurnitureSource = 'osm' | 'override' | 'procedural';

/** how far under a lamp's glass its halo's middle hangs (m): centred on the thin head, half of it would glow above it, against the sky, as if the lamp lit upwards */
export const HALO_DROP_M = 0.45;

/** Where a lamp's light would come from, for the day and night cycle (#99). Model space: origin on the ground, +z along the arm. */
export interface LampEmitter {
  offset: readonly [number, number, number];
  /** unit vector the light faces */
  direction: readonly [number, number, number];
  coneDeg: number;
  rangeM: number;
}

export interface FurnitureDefinition {
  kind: FurnitureKind;
  /** default model; context-specific variants are chosen in placement.ts */
  modelId: FurnitureModelId;
  /** footprint (m): x across, z front to back, in model space */
  widthM: number;
  depthM: number;
  heightM: number;
  /** free space kept round the footprint from other furniture and buildings (m) */
  clearanceM: number;
  /** distance kept from any carriageway's edge, from the footprint's corners (m) */
  carriagewayClearanceM: number;
  /** distance kept from tree trunks (m) */
  treeClearanceM: number;
  /** a generated object this close to a mapped or override one of the same kind is a duplicate (m) */
  dedupeRadiusM: number;
  /** everything but a lamp keeps this far from a junction node (m); 0 for none (a lamp has its own rule) */
  junctionKeepM: number;
  /** steepest ground it may stand on (degrees) */
  maxSlopeDeg: number;
  emitter?: LampEmitter;
  /**
   * the boxes an open frame is solid in (m, model space, y from the ground to the box's middle), for one that isn't solid
   * all the way through its footprint: a car drives into a goal's mouth and is stopped by its net
   */
  solids?: readonly SolidBox[];
  /**
   * the glass panes that break on their own, each a box (m, model space, y from the ground to the box's middle), in a
   * fixed order: a pane's number is its place in this list, and its id the placement's id and that number (paneId).
   * They stop nothing by themselves: a car meets the frame's `solids`
   */
  panes?: readonly SolidBox[];
}

export interface SolidBox {
  x: number;
  y: number;
  z: number;
  widthM: number;
  heightM: number;
  depthM: number;
}

/** A solid box at a placement's scale, in the placement's own frame: its middle (m, y from the foot) and half sizes (m). */
export interface ScaledSolid {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
}

/** The solids of furniture of `kind` at `scale`, in its own frame, or undefined for a kind solid all through. */
export function scaledSolids(kind: FurnitureKind, scale: number): ScaledSolid[] | undefined {
  return FURNITURE[kind].solids?.map(b => ({
    x: b.x * scale,
    y: b.y * scale,
    z: b.z * scale,
    hx: (b.widthM * scale) / 2,
    hy: (b.heightM * scale) / 2,
    hz: (b.depthM * scale) / 2,
  }));
}

/** A goal's inside width and height, how far back its net reaches at the ground and at the crossbar, and its posts' thickness (m). */
export interface GoalSize {
  mouthM: number;
  barM: number;
  baseM: number;
  roofM: number;
  postM: number;
}
export const GOAL: GoalSize = { mouthM: 7.32, barM: 2.44, baseM: 2, roofM: 0.8, postM: 0.12 };
export const SMALL_GOAL: GoalSize = { mouthM: 5, barM: 2, baseM: 1.4, roofM: 0.6, postM: 0.1 };
/** the net stops a car this high up: over it, it leans in towards the crossbar (m) */
const NET_SOLID_M = 1.1,
  NET_THICK_M = 0.06;

/** a goal's footprint and solids: the mouth is at +z, the net at the back */
function goalShape({ mouthM, barM, baseM, postM }: GoalSize) {
  const widthM = mouthM + 2 * postM,
    depthM = baseM + postM,
    heightM = barM + postM,
    side = (mouthM + postM) / 2,
    front = depthM / 2 - postM / 2;
  return {
    widthM,
    depthM,
    heightM,
    solids: [
      ...[-side, side].flatMap(x => [
        { x, y: heightM / 2, z: front, widthM: postM, heightM, depthM: postM },
        { x, y: NET_SOLID_M / 2, z: 0, widthM: NET_THICK_M, heightM: NET_SOLID_M, depthM: baseM },
      ]),
      { x: 0, y: barM + postM / 2, z: front, widthM, heightM: postM, depthM: postM },
      { x: 0, y: NET_SOLID_M / 2, z: -depthM / 2, widthM, heightM: NET_SOLID_M, depthM: NET_THICK_M },
    ],
  };
}
/** a panel's solid stops this short of its ends (m): touching the next in its row, one knocked loose took the whole side with it */
const PANEL_APART_M = 0.2;
/** solid all through, but met along its own length: a car beside a long, thin panel hasn't touched it */
const panel = (widthM: number, heightM: number, depthM: number) => ({
  widthM,
  heightM,
  depthM,
  solids: [{ x: 0, y: heightM / 2, z: 0, widthM: widthM - 2 * PANEL_APART_M, heightM, depthM }],
});
/** the length of a panel of the rail, the fences and the boards (m) */
export const PITCH_PANEL_M = 3;
export const SHELTER = { widthM: 5, depthM: 1.4, heightM: 2.1, wallM: 0.08 } as const;
/** a busskur: its footprint is its roof's, which reaches `roofOverM` past the glass back and ends over its open front, +z (m) */
export const BUS_SHELTER = {
  widthM: 4.2,
  depthM: 1.6,
  heightM: 2.5,
  roofOverM: 0.35,
  frameM: 0.07,
  roofM: 0.09,
  /** the glass stands this far above the ground, and stops this far under the roof (m) */
  glassFootM: 0.1,
  glassTopGapM: 0.15,
  glassM: 0.02,
} as const;
/** the panels a shelter's glass back is split into, of one width, with a post of the frame between each two */
export const BUS_SHELTER_BACK_PANELS = 3;
/**
 * A shelter's glass, each pane broken and mended on its own, numbered so (its number is the last part of its id,
 * paneId): 0 to BUS_SHELTER_BACK_PANELS − 1 the back's panels from the left (−x) to the right, between the corner
 * posts and the posts between them, then each end from the back post to the front one, the left (−x) and the right.
 */
export const BUS_SHELTER_PANES: readonly SolidBox[] = (() => {
  const {
      widthM: w,
      depthM: d,
      heightM: h,
      roofOverM: over,
      frameM: t,
      roofM,
      glassFootM,
      glassTopGapM,
      glassM,
    } = BUS_SHELTER,
    back = -d / 2 + t / 2,
    front = d / 2 - over - t / 2, // the front posts, under the roof
    tall = h - roofM - glassFootM - glassTopGapM,
    y = glassFootM + tall / 2,
    end = (side: number) => ({
      x: (side * (w - t)) / 2,
      y,
      z: (back + front) / 2,
      widthM: glassM,
      heightM: tall,
      depthM: front - back - t,
    }),
    n = BUS_SHELTER_BACK_PANELS,
    // between the corner posts, less a post between each two panels
    panelM = (w - 2 * t - (n - 1) * t) / n,
    panels = Array.from({ length: n }, (_, k) => ({
      x: -w / 2 + t + panelM / 2 + k * (panelM + t),
      y,
      z: back,
      widthM: panelM,
      heightM: tall,
      depthM: glassM,
    }));
  return [...panels, end(-1), end(1)];
})();
/** a stop's sign, JLT's white plate with its red band (`bandH`) on the pole's top, as tall as the plate's top (m) */
export const BUS_STOP_SIGN = {
  heightM: 2.8,
  plateW: 0.45,
  plateH: 0.6,
  plateD: 0.06,
  bandH: 0.14,
  poleR: 0.03,
} as const;
/** a windmill palm in a concrete planter, in a collar of clipped shrubs, as JLT's stop in Brandstorp has two (m) */
export const PALM_PLANTER = {
  baseM: 0.9,
  baseH: 0.55,
  collarR: 0.6,
  collarH: 0.7,
  trunkH: 1.7,
  leafM: 0.95,
  /** every other fan tips up this much from level, the rest as much down (rad) */
  leafTilt: 0.35,
} as const;
/** how high the palm's trunk ends, in its collar's top part (m) */
export const PALM_TOP_M = PALM_PLANTER.baseH + PALM_PLANTER.collarH * 0.6 + PALM_PLANTER.trunkH;
/** what a pitch's furniture is checked by; it is hand-placed (tallasen.ts), so it only keeps generated things off itself */
const PITCH_SIDE = {
  clearanceM: 0.2,
  carriagewayClearanceM: 0.5,
  treeClearanceM: 0.5,
  dedupeRadiusM: 1,
  junctionKeepM: 0,
  maxSlopeDeg: 15,
};

export const FURNITURE: Readonly<Record<FurnitureKind, FurnitureDefinition>> = {
  'street-lamp': {
    kind: 'street-lamp',
    modelId: 'lamp-arm',
    widthM: 0.3,
    depthM: 0.3,
    heightM: 6.5,
    clearanceM: 0.5,
    carriagewayClearanceM: 0.5,
    treeClearanceM: 1.5,
    dedupeRadiusM: 12,
    junctionKeepM: 0,
    maxSlopeDeg: 15,
    emitter: { offset: [0, 6.43, 1.25], direction: [0, -1, 0], coneDeg: 120, rangeM: 18 }, // the glass under the luminaire
  },
  bench: {
    kind: 'bench',
    modelId: 'bench-wood',
    widthM: 1.8,
    depthM: 0.6,
    heightM: 0.8,
    clearanceM: 0.6,
    carriagewayClearanceM: 1.0,
    treeClearanceM: 2.5,
    dedupeRadiusM: 4,
    junctionKeepM: 8,
    maxSlopeDeg: 8,
  },
  'waste-bin': {
    kind: 'waste-bin',
    modelId: 'bin-green',
    widthM: 0.45,
    depthM: 0.45,
    heightM: 0.8,
    clearanceM: 0.3,
    carriagewayClearanceM: 0.6,
    treeClearanceM: 2.5,
    dedupeRadiusM: 4,
    junctionKeepM: 8,
    maxSlopeDeg: 8,
  },
  // #305: what a house has at its street
  'wheelie-bin': {
    kind: 'wheelie-bin',
    modelId: 'wheelie-bin-green',
    widthM: 0.6,
    depthM: 0.72,
    heightM: 1.05,
    clearanceM: 0.15,
    carriagewayClearanceM: 0.5,
    treeClearanceM: 1,
    dedupeRadiusM: 2,
    junctionKeepM: 3,
    maxSlopeDeg: 10,
  },
  mailbox: {
    kind: 'mailbox',
    modelId: 'mailbox-green',
    widthM: 0.36,
    depthM: 0.26,
    heightM: 1.3,
    clearanceM: 0.3,
    carriagewayClearanceM: 0.5,
    treeClearanceM: 1,
    dedupeRadiusM: 3,
    junctionKeepM: 3,
    maxSlopeDeg: 15,
  },
  'mailbox-stand': {
    kind: 'mailbox-stand',
    modelId: 'mailbox-stand-4',
    widthM: 2.6,
    depthM: 0.3,
    heightM: 1.3,
    clearanceM: 0.4,
    carriagewayClearanceM: 0.6,
    treeClearanceM: 1.5,
    dedupeRadiusM: 5,
    junctionKeepM: 5,
    maxSlopeDeg: 12,
  },
  'street-cabinet': {
    kind: 'street-cabinet',
    modelId: 'street-cabinet',
    widthM: 0.8,
    depthM: 0.4,
    heightM: 1.2,
    clearanceM: 0.3,
    carriagewayClearanceM: 0.8,
    treeClearanceM: 1.2,
    dedupeRadiusM: 4,
    junctionKeepM: 3,
    maxSlopeDeg: 12,
  },
  // #305: along the country roads
  'roadside-post': {
    kind: 'roadside-post',
    modelId: 'roadside-post',
    widthM: 0.12,
    depthM: 0.12,
    heightM: 1.05,
    clearanceM: 0.2,
    carriagewayClearanceM: 0.4,
    treeClearanceM: 0.5,
    dedupeRadiusM: 10,
    junctionKeepM: 2, // posts.ts keeps them out of a real junction's mouth; Placer's junctions include plain OSM splits
    maxSlopeDeg: 25,
  },
  // #305: in the fields; a row's bales stand 0.3 m apart, inside the clearances
  'silage-bale': {
    kind: 'silage-bale',
    modelId: 'silage-bale-white',
    widthM: 1.3,
    depthM: 1.5,
    heightM: 1.5,
    clearanceM: 0.1,
    carriagewayClearanceM: 3,
    treeClearanceM: 1,
    dedupeRadiusM: 1,
    junctionKeepM: 0,
    maxSlopeDeg: 12,
  },
  // #305: along the country roads; the footprint is the pole's, as the crossarm is high over everything
  'utility-pole': {
    kind: 'utility-pole',
    modelId: 'utility-pole',
    widthM: 0.3,
    depthM: 0.3,
    heightM: 8.7,
    clearanceM: 0.5,
    carriagewayClearanceM: 1.5,
    treeClearanceM: 2,
    dedupeRadiusM: 20,
    junctionKeepM: 0, // its distance to every carriageway keeps it out of a side road's mouth
    maxSlopeDeg: 25,
  },
  // #2530: Tallåsen. A goal faces +z, the pitch; a shelter's open side, a rail's and a fence's front too
  'football-goal': { kind: 'football-goal', modelId: 'football-goal', ...PITCH_SIDE, ...goalShape(GOAL) },
  'small-goal': { kind: 'small-goal', modelId: 'small-goal', ...PITCH_SIDE, ...goalShape(SMALL_GOAL) },
  'corner-flag': {
    kind: 'corner-flag',
    modelId: 'corner-flag',
    ...PITCH_SIDE,
    widthM: 0.44,
    depthM: 0.04,
    heightM: 1.55,
    solids: [{ x: 0, y: 0.775, z: 0, widthM: 0.05, heightM: 1.55, depthM: 0.05 }], // the pole, not the cloth
  },
  'team-shelter': {
    kind: 'team-shelter',
    modelId: 'team-shelter',
    ...PITCH_SIDE,
    ...SHELTER,
    solids: [
      ...[-1, 1].map(side => ({
        x: (side * (SHELTER.widthM - SHELTER.wallM)) / 2,
        y: SHELTER.heightM / 2,
        z: 0,
        widthM: SHELTER.wallM,
        heightM: SHELTER.heightM,
        depthM: SHELTER.depthM,
      })),
      {
        x: 0,
        y: SHELTER.heightM / 2,
        z: (SHELTER.wallM - SHELTER.depthM) / 2,
        widthM: SHELTER.widthM,
        heightM: SHELTER.heightM,
        depthM: SHELTER.wallM,
      },
    ],
  },
  // one granite post in the middle, and its length of the pipe that runs along the posts' tops on the pitch side
  'pitch-rail': {
    kind: 'pitch-rail',
    modelId: 'pitch-rail',
    ...PITCH_SIDE,
    widthM: PITCH_PANEL_M + 0.06, // its pipe reaches a little into the next
    depthM: 0.34,
    heightM: 1.05,
    solids: [
      { x: 0, y: 0.525, z: -0.04, widthM: 0.26, heightM: 1.05, depthM: 0.26 },
      { x: 0, y: 0.95, z: 0.12, widthM: PITCH_PANEL_M - 2 * PANEL_APART_M, heightM: 0.08, depthM: 0.08 },
    ],
  },
  // the post that ends the rail at a gap or a corner
  'rail-post': {
    kind: 'rail-post',
    modelId: 'rail-post',
    ...PITCH_SIDE,
    widthM: 0.3,
    depthM: 0.34,
    heightM: 1.05,
    solids: [{ x: 0, y: 0.525, z: -0.04, widthM: 0.26, heightM: 1.05, depthM: 0.26 }],
  },
  'tennis-net': { kind: 'tennis-net', modelId: 'tennis-net', ...PITCH_SIDE, ...panel(12.8, 1.07, 0.08) },
  'court-fence': { kind: 'court-fence', modelId: 'court-fence', ...PITCH_SIDE, ...panel(PITCH_PANEL_M, 2.4, 0.08) },
  'ad-board': { kind: 'ad-board', modelId: 'ad-board-red', ...PITCH_SIDE, ...panel(PITCH_PANEL_M, 0.8, 0.1) },
  // #3057: a mapped shelter stands where OSM has it; a car is stopped by its back and ends, and can drive in at the front
  'bus-shelter': {
    kind: 'bus-shelter',
    modelId: 'bus-shelter',
    widthM: BUS_SHELTER.widthM,
    depthM: BUS_SHELTER.depthM,
    heightM: BUS_SHELTER.heightM,
    clearanceM: 0.6,
    carriagewayClearanceM: 1,
    treeClearanceM: 1.5,
    dedupeRadiusM: 6,
    junctionKeepM: 0,
    maxSlopeDeg: 10,
    solids: [
      ...[-1, 1].map(side => ({
        x: (side * (BUS_SHELTER.widthM - BUS_SHELTER.frameM)) / 2,
        y: BUS_SHELTER.heightM / 2,
        z: -BUS_SHELTER.roofOverM / 2,
        widthM: BUS_SHELTER.frameM,
        heightM: BUS_SHELTER.heightM,
        depthM: BUS_SHELTER.depthM - BUS_SHELTER.roofOverM,
      })),
      {
        x: 0,
        y: BUS_SHELTER.heightM / 2,
        z: (BUS_SHELTER.frameM - BUS_SHELTER.depthM) / 2,
        widthM: BUS_SHELTER.widthM,
        heightM: BUS_SHELTER.heightM,
        depthM: BUS_SHELTER.frameM,
      },
    ],
    panes: BUS_SHELTER_PANES,
  },
  // its disc faces along the road, +z, for a bus coming either way
  'bus-stop-sign': {
    kind: 'bus-stop-sign',
    modelId: 'bus-stop-sign',
    widthM: BUS_STOP_SIGN.plateW,
    depthM: 0.12, // the timetable round the pole
    heightM: BUS_STOP_SIGN.heightM,
    clearanceM: 0.4,
    carriagewayClearanceM: 0.4,
    treeClearanceM: 1,
    dedupeRadiusM: 3,
    junctionKeepM: 0,
    maxSlopeDeg: 20,
    solids: [
      {
        x: 0,
        y: BUS_STOP_SIGN.heightM / 2,
        z: 0,
        widthM: 2 * BUS_STOP_SIGN.poleR,
        heightM: BUS_STOP_SIGN.heightM,
        depthM: 2 * BUS_STOP_SIGN.poleR,
      },
    ], // the pole
  },
  // placed by hand beside a shelter (bus-stops.ts); the planter and its shrubs stop a car, the palm above them doesn't
  'palm-planter': {
    kind: 'palm-planter',
    modelId: 'palm-planter',
    widthM: 2 * PALM_PLANTER.leafM, // the fans' spread, over the planter
    depthM: 2 * PALM_PLANTER.leafM,
    heightM: PALM_TOP_M + PALM_PLANTER.leafM * Math.sin(PALM_PLANTER.leafTilt),
    clearanceM: 0.4,
    carriagewayClearanceM: 0.6,
    treeClearanceM: 1,
    dedupeRadiusM: 2,
    junctionKeepM: 0,
    maxSlopeDeg: 10,
    solids: [
      {
        x: 0,
        y: (PALM_PLANTER.baseH + PALM_PLANTER.collarH) / 2,
        z: 0,
        widthM: 2 * PALM_PLANTER.collarR,
        heightM: PALM_PLANTER.baseH + PALM_PLANTER.collarH,
        depthM: 2 * PALM_PLANTER.collarR,
      },
    ],
  },
};
/** where a utility pole's three wires hang (m, model space): over the crossarm's ends and the pole's top */
export const POLE_WIRES: readonly { y: number; z: number }[] = [
  { y: 8.35, z: -0.75 },
  { y: 8.7, z: 0 },
  { y: 8.35, z: 0.75 },
];
/** a silage bale's wrap: white plastic, or green */
export const BALE_MODELS = ['silage-bale-white', 'silage-bale-green'] as const satisfies readonly FurnitureModelId[];

/** the advertising boards round the A-plan, in turn: plain colours, no company's */
export const AD_BOARD_MODELS = [
  'ad-board-red',
  'ad-board-blue',
  'ad-board-green',
] as const satisfies readonly FurnitureModelId[];

/** the shorter lamp on residential streets and paths, with its light lower and nearer the pole */
export const SHORT_LAMP_MODEL: FurnitureModelId = 'lamp-arm-short';
export const SHORT_LAMP_EMITTER: LampEmitter = {
  offset: [0, 4.88, 1],
  direction: [0, -1, 0],
  coneDeg: 110,
  rangeM: 14,
};
