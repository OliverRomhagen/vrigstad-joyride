// The shooting range's grounds, drawn: the club's cottage and its privy, the woodpile and the bench, the sign where
// Åkarevägen ends, the flagpole on the backstop with the red flag that goes up while a round runs, the markers' pit, the
// screens at the running moose's ends, and the club's banner on the pavilion's back wall. The layout is in
// ../sim/shooting-range.ts; the banks are hills in the ground (../sim/range-hills.ts), and the paths, the track's and the
// parking's gravel are painted into it (ground-texture.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxPart } from '#game/box-part';
import {
  BENCH,
  CLUBHOUSE,
  ENTRANCE_SIGN,
  FLAG_HOIST_S,
  FLAGPOLE,
  groundOnRange,
  MOOSE_SCREENS,
  OUTHOUSE,
  PAVILION,
  PIT,
  pitPieces,
  RANGE_X,
  RANGE_YAW,
  RANGE_Z,
  WOODPILE,
} from '#game/sim/shooting-range';
import { extrude } from './extrude';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { mergeGeo } from './models';
import { smooth } from './pose-blend';
import { INK_CREASE_DEG } from './toon-style';

const FALU = '#8b2a1e', // as the pavilion's
  FALU_DOOR = '#74231a', // a shade darker, so a door reads on its wall
  TRIM = '#ece5d3',
  ROOF = '#2e2b29',
  BOARDS = '#a07a4e',
  STONE = '#8a8580', // the cottage's footing
  GLASS = '#2a3138',
  BRICK = '#8a4a3a',
  BONE = '#d8c8a6', // the antlers over the cottage's door
  CLUB_BLUE = '#1f3a6b', // the club's banner from 1904: blue and yellow wool
  CLUB_YELLOW = '#e1b93a', // warmer than the lit boards' gold, which means a board to shoot
  BRASS = '#b8913f',
  WHITE = '#f4f1e8',
  BLACK = '#1d1d1d',
  RED = '#c4372b',
  FLAG_SHADE = '#a82e24', // the flag's far half, so it reads as cloth in the wind rather than a board
  TARRED = '#4a3a2c', // the pit's timbers
  RAIL = '#3b3936',
  WOODS_GREEN = '#4b6b3f', // the moose's screens: the woods it runs out of, not the club's red
  LOG_SIDES = ['#8e6a44', '#7d5c3a', '#9a7650'], // split birch and spruce, the bark and the split faces mixed
  LOG_END = '#c4a274', // the sawn ends, lighter, which make a stack read as wood
  WEATHERED = '#8d8273', // the bench's planks, grey with years outdoors
  INSIDE_DARK = '#1c1e1d'; // the cottage's dark inside, seen through its open door

/** the parts of the grounds whose still pieces are baked into one mesh each, so each part is culled on its own */
const AREA_NEAR = 'near', // by the firing line: the cottage, the privy, the woodpile, the bench
  AREA_SCREENS = 'screens', // the moose's screens
  AREA_PIT = 'pit'; // the pit's wall, under the backstop
/** how far the cottage's footing runs below its middle's ground, for its downhill side on the slope (m) */
const FOOTING_SUNK_M = 0.6;
/** how far the cottage's door swings open, out towards the grounds (rad) */
const DOOR_OPEN_RAD = 1.6,
  DOOR_HINGE_OUT_M = 0.06, // the hinge's line, out from the gable's face: the leaf's outer face when shut (m),
  DOOR_LEAF_M = 0.04; // and the leaf's thickness, in from it: it turns about its outer corner, as on a real hinge, clear of the frame
/** the furled flag's middle on the pole while no round runs, and the hoisted flag's top below the pole's (m) */
const FURLED_Y_M = 1.5,
  FLAG_TOP_BELOW_M = 0.15;

export interface RangeGroundsDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
  doc: Pick<Document, 'createElement'>;
  /** a clock in seconds, for the flag's hoist */
  nowS(): number;
  /** how far the cottage's door is open, 0 shut to 1: Galne Gunnar's, who lives there (gillet-host.ts) */
  cottageDoor(): number;
}

export class RangeGroundsMeshes {
  private readonly g: RangeGroundsDeps;
  private readonly site: THREE.Group;
  private readonly flag: THREE.Mesh;
  private readonly furled: THREE.Mesh;
  private readonly flagLowY: number;
  private readonly flagHighY: number;
  private readonly door = new THREE.Group(); // the cottage's, at its hinge
  private isFlagUp = false;
  private hoist = 0; // 0 down, 1 up
  private lastS: number | null = null;

  constructor(g: RangeGroundsDeps) {
    this.g = g;
    const { scene, groundAt, boxGeo, paintMat } = g,
      onRange = groundOnRange(groundAt);
    // laid out in the range's frame (x across the lanes, z down them), as the range is, and turned with it as one
    this.site = new THREE.Group();
    this.site.position.set(RANGE_X, 0, RANGE_Z);
    this.site.rotation.y = RANGE_YAW;
    scene.add(this.site);
    // the still pieces, baked into one mesh for each part of the grounds: a draw call each, in the main pass and the shadow's
    const piecesByArea = new Map<string, THREE.BufferGeometry[]>();
    const place = (
      area: string,
      geo: THREE.BufferGeometry,
      acrossM: number,
      downM: number,
      y = onRange(acrossM, downM),
      turn = 0,
    ) => {
      if (geo.index) geo = geo.toNonIndexed();
      // the attributes every piece has, so they merge: an extruded roof can bring its own uv
      for (const name of Object.keys(geo.attributes))
        if (name !== 'position' && name !== 'normal' && name !== 'color') geo.deleteAttribute(name);
      geo.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(acrossM, y, downM));
      const pieces = piecesByArea.get(area) ?? [];
      pieces.push(geo);
      piecesByArea.set(area, pieces);
    };
    for (const geo of clubhouse(boxGeo)) place(AREA_NEAR, geo, CLUBHOUSE.acrossM, CLUBHOUSE.downM);
    place(AREA_NEAR, boxGeo(outhouse()), OUTHOUSE.acrossM, OUTHOUSE.downM, undefined, OUTHOUSE.turnRad);
    place(AREA_NEAR, boxGeo(woodpile()), WOODPILE.acrossM, WOODPILE.downM);
    place(AREA_NEAR, boxGeo(bench()), BENCH.acrossM, BENCH.downM);
    MOOSE_SCREENS.forEach((s, k) => {
      place(AREA_SCREENS, boxGeo(mooseScreen(s.toM - s.fromM, s.heightM, s.thickM, k === 0)), s.fromM, s.downM);
    });
    place(AREA_PIT, boxGeo(pitWall(onRange)), PIT.acrossFromM, PIT.downM);
    for (const pieces of piecesByArea.values()) {
      const m = new THREE.Mesh(mergeGeometries(pieces), paintMat);
      for (const geo of pieces) geo.dispose();
      m.castShadow = m.receiveShadow = true;
      m.userData[INK_FLAG] = true; // inked, as the village's buildings are: the planks set back every other one draw lines
      this.site.add(m);
    }
    // the flagpole on the backstop's top, the flag a child of it
    const f = FLAGPOLE,
      pole = new THREE.Mesh(
        boxGeo([
          [0.1, f.heightM, 0.1, 0, f.heightM / 2, 0, WHITE],
          [0.18, 0.18, 0.18, 0, f.heightM + 0.09, 0, BRASS],
        ]),
        paintMat,
      );
    pole.position.set(f.acrossM, onRange(f.acrossM, f.downM) - 0.3, f.downM); // its foot set into the backstop's top
    pole.castShadow = pole.receiveShadow = true;
    pole.userData[INK_FLAG] = true; // the flag and its furled roll below it inked too
    this.site.add(pole);
    const half = f.flagWM / 2,
      flagGeo = boxGeo([
        [half, f.flagHM, 0.03, 0.05 + half / 2, 0, 0, RED],
        [half, f.flagHM, 0.03, 0.05 + half * 1.5, 0, -0.08, FLAG_SHADE],
      ]);
    bakeInkEdges(flagGeo, INK_CREASE_DEG); // now, not when it first shows mid-round, which would rebuild its shader then
    this.flag = new THREE.Mesh(flagGeo, paintMat);
    this.flag.castShadow = true;
    this.flag.visible = false;
    this.flagLowY = FURLED_Y_M;
    this.flagHighY = f.heightM - FLAG_TOP_BELOW_M - f.flagHM / 2;
    this.flag.position.y = this.flagLowY;
    this.furled = new THREE.Mesh(boxGeo([[0.15, 0.6, 0.15, 0.1, FURLED_Y_M, 0, RED]]), paintMat);
    pole.add(this.flag, this.furled);
    this.addDoor();
    this.addSign();
    this.addBanner();
  }

  /** Raises the red flag, as a round starts, or lowers it, as one ends; it takes FLAG_HOIST_S either way. */
  raiseFlag(up: boolean) {
    this.isFlagUp = up;
  }

  /** Every frame: the cottage's door, and the flag's hoist. */
  update() {
    this.door.rotation.y = DOOR_OPEN_RAD * smooth(this.g.cottageDoor()); // out, towards the grounds
    const now = this.g.nowS(),
      dt = this.lastS === null ? 0 : Math.min(now - this.lastS, 0.25);
    this.lastS = now;
    const target = this.isFlagUp ? 1 : 0;
    if (this.hoist === target) return;
    const step = dt / FLAG_HOIST_S;
    this.hoist = target > this.hoist ? Math.min(target, this.hoist + step) : Math.max(target, this.hoist - step);
    this.flag.visible = this.hoist > 0;
    this.furled.visible = this.hoist === 0;
    this.flag.position.y = this.flagLowY + (this.flagHighY - this.flagLowY) * this.hoist;
  }

  // the cottage's door in the club's blue, with a brass knob: hinged on its side away from the pavilion, so it opens
  // clear of Gunnar, who comes from there
  private addDoor() {
    const { boxGeo, paintMat, groundAt } = this.g,
      c = CLUBHOUSE,
      doorY = c.plinthM + c.doorHM / 2,
      geo = boxGeo([
        [DOOR_LEAF_M, c.doorHM, c.doorWM, -DOOR_LEAF_M / 2, doorY, c.doorWM / 2, CLUB_BLUE],
        [0.06, 0.06, 0.06, 0.02, doorY - 0.05, c.doorWM / 2 + 0.32, BRASS],
      ]);
    bakeInkEdges(geo, INK_CREASE_DEG); // now, as the flag's are
    const leaf = new THREE.Mesh(geo, paintMat);
    leaf.castShadow = leaf.receiveShadow = true;
    leaf.userData[INK_FLAG] = true;
    // its hinge at the leaf's outer corner, a little out from the wall, so the open leaf swings clear of the frame on its side
    this.door.position.set(c.acrossM + c.widthM / 2 + DOOR_HINGE_OUT_M, groundAt(c.x, c.z), c.downM - c.doorWM / 2);
    this.door.add(leaf);
    this.site.add(this.door);
  }

  // the club's sign at the track's mouth: a painted board under a little roof, on two posts, its face to the road
  private addSign() {
    const { scene, groundAt, boxGeo, paintMat, doc } = this.g,
      s = ENTRANCE_SIGN,
      midY = s.bottomM + s.boardHM / 2,
      group = new THREE.Group();
    group.position.set(s.x, groundAt(s.x, s.z), s.z);
    group.rotation.y = s.rotationY;
    const posts = new THREE.Mesh(
      boxGeo([
        [
          0.1,
          s.bottomM + s.boardHM + 0.2,
          0.1,
          -s.boardWM / 2 + 0.15,
          (s.bottomM + s.boardHM + 0.2) / 2,
          -0.06,
          BOARDS,
        ],
        [0.1, s.bottomM + s.boardHM + 0.2, 0.1, s.boardWM / 2 - 0.15, (s.bottomM + s.boardHM + 0.2) / 2, -0.06, BOARDS],
        [s.boardWM, s.boardHM, 0.05, 0, midY, 0, CLUB_BLUE],
        [s.boardWM + 0.2, 0.06, 0.24, 0, s.bottomM + s.boardHM + 0.2, -0.02, ROOF],
      ]),
      paintMat,
    );
    posts.castShadow = posts.receiveShadow = true;
    posts.userData[INK_FLAG] = true; // the posts and board only: the painted face is a plane, which would get a thick outline
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(s.boardWM - 0.04, s.boardHM - 0.04),
      new THREE.MeshLambertMaterial({ map: signTexture(doc) }),
    );
    face.position.set(0, midY, 0.03); // clear of the board's front (0.025), so the lettering holds from down the road
    face.receiveShadow = true;
    group.add(posts, face);
    scene.add(group);
  }

  // the club's banner on the pavilion's back wall, inside, above the bench: a painted cloth on a brass rod
  private addBanner() {
    const { groundAt, boxGeo, paintMat, doc } = this.g,
      p = PAVILION,
      y0 = groundAt(p.x, p.z),
      wallZ = p.downM - p.depthM / 2 + p.wallM / 2, // the back wall's inner face, in the range's frame
      w = 1,
      h = 1.25,
      midY = 1.75;
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshLambertMaterial({ map: bannerTexture(doc) }),
    );
    cloth.position.set(p.acrossM, y0 + midY, wallZ + 0.03);
    const rod = new THREE.Mesh(
      boxGeo([
        [w + 0.12, 0.04, 0.04, 0, midY + h / 2 + 0.02, 0, BRASS],
        [0.07, 0.07, 0.07, -(w + 0.12) / 2, midY + h / 2 + 0.02, 0, BRASS],
        [0.07, 0.07, 0.07, (w + 0.12) / 2, midY + h / 2 + 0.02, 0, BRASS],
        // two cord tassels hanging from the rod's ends
        [0.03, 0.22, 0.03, -w / 2 - 0.02, midY + h / 2 - 0.11, 0.01, CLUB_YELLOW],
        [0.03, 0.22, 0.03, w / 2 + 0.02, midY + h / 2 - 0.11, 0.01, CLUB_YELLOW],
      ]),
      paintMat,
    );
    rod.position.set(p.acrossM, y0, wallZ + 0.05);
    cloth.receiveShadow = rod.receiveShadow = true; // in the pavilion's shade, as its wall is
    this.site.add(cloth, rod);
  }
}

/**
 * The cottage about its middle at ground level, as two geometries: a stone footing, falu-red walls with white corners, two windows on each
 * long side, a blue door on its left-hand gable under a set of antlers, a chimney, and a gable roof (ridge along x).
 */
function clubhouse(boxGeo: RangeGroundsDeps['boxGeo']) {
  const c = CLUBHOUSE,
    w = c.widthM,
    d = c.depthM,
    eaveY = c.plinthM + c.wallM,
    wallMid = c.plinthM + c.wallM / 2,
    parts: BoxPart[] = [
      [w + 0.1, c.plinthM + FOOTING_SUNK_M, d + 0.1, 0, (c.plinthM - FOOTING_SUNK_M) / 2, 0, STONE],
      [w, c.wallM, d, 0, wallMid, 0, FALU],
    ];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) parts.push([0.2, c.wallM, 0.2, (sx * w) / 2, wallMid, (sz * d) / 2, TRIM]);
  // two windows on each long side, each a pane in a white frame with a cross
  const winW = 1,
    winH = 1.1,
    winY = c.plinthM + 1.35;
  for (const sz of [-1, 1])
    for (const x of [-2, 2]) {
      const z = (sz * d) / 2 + sz * 0.02,
        zf = (sz * d) / 2 + sz * 0.04;
      parts.push(
        [winW, winH, 0.04, x, winY, z, GLASS],
        [winW + 0.2, 0.1, 0.06, x, winY + winH / 2 + 0.05, zf, TRIM],
        [winW + 0.2, 0.1, 0.06, x, winY - winH / 2 - 0.05, zf, TRIM],
        [0.1, winH, 0.06, x - winW / 2 - 0.05, winY, zf, TRIM],
        [0.1, winH, 0.06, x + winW / 2 + 0.05, winY, zf, TRIM],
        [0.06, winH, 0.06, x, winY, zf, TRIM],
        [winW, 0.06, 0.06, x, winY + 0.1, zf, TRIM],
      );
    }
  // the door's frame on the left-hand gable (+x), white, the dark inside behind the door, which swings on its own
  // (cottageDoor), and the step
  const doorX = w / 2,
    doorH = c.doorHM,
    doorY = c.plinthM + doorH / 2;
  parts.push(
    [0.012, doorH, c.doorWM, doorX + 0.006, doorY, 0, INSIDE_DARK],
    [0.06, 0.1, c.doorWM + 0.2, doorX + 0.04, doorY + doorH / 2 + 0.05, 0, TRIM],
    [0.06, doorH, 0.1, doorX + 0.04, doorY, -c.doorWM / 2 - 0.05, TRIM],
    [0.06, doorH, 0.1, doorX + 0.04, doorY, c.doorWM / 2 + 0.05, TRIM],
    [c.stepOutM, c.stepM, c.stepWM, doorX + c.stepOutM / 2, c.stepM / 2, 0, STONE],
  );
  // a moose's antlers on the gable over the door: from the road they say "shooting club" before the sign does
  const ax = doorX + 0.05,
    ay = eaveY + 0.35;
  parts.push(
    [0.06, 0.12, 0.25, ax, ay - 0.06, 0, BONE], // the skull plate
    [0.06, 0.06, 0.8, ax, ay, 0, BONE],
    [0.05, 0.2, 0.35, ax, ay + 0.12, -0.5, BONE],
    [0.05, 0.2, 0.35, ax, ay + 0.12, 0.5, BONE],
  );
  for (const sz of [-1, 1])
    for (const t of [0.36, 0.5, 0.64]) parts.push([0.05, 0.12, 0.05, ax, ay + 0.28, sz * t, BONE]);
  // the chimney through the ridge, right of the middle
  parts.push([0.5, 1, 0.5, -1.5, c.ridgeM - 0.15, 0.4, BRICK]);
  // the roof: a gable over the walls, its eaves past them, and the gable ends' falu triangles under it
  const o = c.overhangM,
    halfD = d / 2 + o,
    rise = c.ridgeM - eaveY,
    slope = rise / (d / 2),
    eaveOut = eaveY - o * slope, // the roof's underside where it ends, past the wall
    t = 0.15;
  const roof = extrude(
    [
      [-halfD, eaveOut],
      [0, c.ridgeM],
      [halfD, eaveOut],
      [halfD, eaveOut - t],
      [0, c.ridgeM - t],
      [-halfD, eaveOut - t],
    ],
    w + 2 * o,
    0.01,
  );
  const gables = extrude(
    [
      [-d / 2, eaveY - 0.05],
      [d / 2, eaveY - 0.05],
      [0, c.ridgeM - t],
    ],
    w,
    0.01,
  );
  // two geometries: the boxes carry their colours already, and mergeGeo colours a whole part at a time
  return [
    boxGeo(parts),
    mergeGeo([
      [roof, ROOF],
      [gables, FALU],
    ]),
  ];
}

/** The privy about its middle: falu red with white corners, a flat roof and a vent, its door on the left (+x) with a heart cut in it. */
function outhouse(): BoxPart[] {
  const o = OUTHOUSE,
    s = o.sizeM,
    h = o.heightM,
    doorX = s / 2 + 0.015,
    heartX = doorX + 0.02,
    heartY = 1.65,
    parts: BoxPart[] = [
      [s, h, s, 0, h / 2, 0, FALU],
      [s + 0.3, 0.08, s + 0.3, 0, h + 0.04, 0, ROOF],
      [0.1, 0.4, 0.1, -0.35, h + 0.28, -0.35, RAIL],
      [0.03, 1.85, 0.75, doorX, 0.95, 0, FALU_DOOR],
      [0.05, 0.08, 0.9, doorX + 0.01, 1.92, 0, TRIM],
      // the heart in the door, a few dark squares
      [0.01, 0.06, 0.06, heartX, heartY + 0.05, -0.04, BLACK],
      [0.01, 0.06, 0.06, heartX, heartY + 0.05, 0.04, BLACK],
      [0.01, 0.06, 0.14, heartX, heartY, 0, BLACK],
      [0.01, 0.05, 0.06, heartX, heartY - 0.05, 0, BLACK],
    ];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) parts.push([0.12, h, 0.12, (sx * s) / 2, h / 2, (sz * s) / 2, TRIM]);
  return parts;
}

/**
 * A screen at an end of the moose's track, from its right-hand end at x = 0: upright planks, every other one set back so the
 * ink draws them, a cap board, and a brace behind. Its outer edge steps down, as a spruce's outline: `outerRight` says
 * whether the right-hand end is the outer one.
 */
function mooseScreen(widthM: number, heightM: number, thickM: number, outerRight: boolean): BoxPart[] {
  const planks = 4,
    pw = widthM / planks,
    parts: BoxPart[] = [];
  for (let k = 0; k < planks; k++) {
    const outer = outerRight ? k === 0 : k === planks - 1,
      h = outer ? heightM - 0.4 : heightM;
    parts.push([pw, h, thickM, pw * (k + 0.5), h / 2, k % 2 ? 0.02 : 0, WOODS_GREEN]);
  }
  const capFrom = outerRight ? pw : 0;
  parts.push(
    [widthM - pw, 0.06, thickM + 0.06, capFrom + (widthM - pw) / 2, heightM + 0.03, 0, BOARDS],
    [0.1, heightM - 0.3, 0.1, widthM / 2, (heightM - 0.3) / 2, thickM / 2 + 0.3, BOARDS], // the brace, behind, away from the shooters
  );
  return parts;
}

/** the ground's height in the range's frame: across the lanes and down them (m) */
type OnRange = (acrossM: number, downM: number) => number;

/** The pit's wall from its right-hand end (acrossFromM) at its own origin: tarred timbers in pieces at the ground, posts every few metres. */
function pitWall(onRange: OnRange): BoxPart[] {
  const p = PIT,
    { lengthM: piece, middlesM } = pitPieces(),
    y0 = onRange(p.acrossFromM, p.downM),
    timbers = 4,
    th = p.heightM / timbers,
    parts: BoxPart[] = [];
  middlesM.forEach((acrossM, n) => {
    const dx = acrossM - p.acrossFromM,
      dy = onRange(acrossM, p.downM) - y0;
    // a sunk timber under the rest, to meet a slope, then the stack, every other one set back so the ink draws them
    parts.push([piece, 0.3, p.thickM, dx, dy - 0.15, 0, TARRED]);
    for (let k = 0; k < timbers; k++)
      parts.push([piece, th, p.thickM, dx, dy + th * (k + 0.5), k % 2 ? 0.02 : 0, TARRED]);
    if (n % 2 === 0)
      parts.push([
        0.15,
        p.heightM + 0.2,
        0.15,
        n * piece,
        dy + (p.heightM + 0.2) / 2 - 0.1,
        -p.thickM / 2 - 0.05,
        BOARDS,
      ]);
  });
  // the marker's pointer, by the left-hand end inside the pit: a pole with a disc, white one side and black the other
  const px = p.acrossToM - p.acrossFromM - 1.2,
    py = onRange(p.acrossToM - 1.2, p.downM) - y0;
  parts.push(
    [0.05, 1.8, 0.05, px, py + 0.9, p.thickM / 2 + 0.15, BOARDS],
    [0.3, 0.3, 0.01, px, py + 1.75, p.thickM / 2 + 0.12, WHITE],
    [0.3, 0.3, 0.01, px, py + 1.75, p.thickM / 2 + 0.18, BLACK],
  );
  return parts;
}

// ---------- the painted faces: the sign and the banner ----------

const SIGN_PX = { w: 512, h: 128 },
  BANNER_PX = { w: 256, h: 320 };

/** The sign's face: the club's name in yellow capitals on its blue, a target at one end and the club's year at the other. */
function signTexture(doc: RangeGroundsDeps['doc']) {
  const cv = doc.createElement('canvas'),
    c = cv.getContext('2d')!,
    { w, h } = SIGN_PX;
  cv.width = w;
  cv.height = h;
  c.fillStyle = CLUB_BLUE;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = CLUB_YELLOW;
  c.lineWidth = 6;
  c.strokeRect(8, 8, w - 16, h - 16);
  // a target's rings at the left end, as on the range's boards
  const tx = 62,
    ty = h / 2;
  for (const [r, colour] of [
    [34, WHITE],
    [27, BLACK],
    [19, WHITE],
    [12, BLACK],
    [5, RED],
  ] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(tx, ty, r, 0, 2 * Math.PI);
    c.fill();
  }
  c.fillStyle = CLUB_YELLOW;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 34px Georgia, "Times New Roman", serif';
  c.fillText('VRIGSTADS', 280, 46);
  c.fillText('SKYTTEFÖRENING', 280, 86);
  c.font = 'bold 20px Georgia, "Times New Roman", serif';
  c.fillText('1861', 458, 66);
  return canvasTexture(cv);
}

/**
 * The banner's face, after the club's of 1904: blue wool in a yellow border, the motto "För hem och härd" over a shield,
 * and "V S" under it, with a yellow fringe. The shield is a plain one, not the county's arms, which aren't drawn here.
 */
function bannerTexture(doc: RangeGroundsDeps['doc']) {
  const cv = doc.createElement('canvas'),
    c = cv.getContext('2d')!,
    { w, h } = BANNER_PX,
    fringe = 22;
  cv.width = w;
  cv.height = h;
  c.fillStyle = CLUB_BLUE;
  c.fillRect(0, 0, w, h - fringe);
  c.strokeStyle = CLUB_YELLOW;
  c.lineWidth = 10;
  c.strokeRect(9, 9, w - 18, h - fringe - 18);
  // the fringe: a yellow zigzag along the bottom
  c.fillStyle = CLUB_YELLOW;
  c.beginPath();
  c.moveTo(0, h - fringe);
  for (let x = 0; x <= w; x += 16) c.lineTo(x + 8, h);
  c.lineTo(w, h - fringe);
  c.closePath();
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 22px Georgia, "Times New Roman", serif';
  c.fillText('FÖR HEM', w / 2, 48);
  c.fillText('OCH HÄRD', w / 2, 74);
  // the shield
  const sx = w / 2,
    sy = 108,
    sw = 84,
    sh = 100;
  c.beginPath();
  c.moveTo(sx - sw / 2, sy);
  c.lineTo(sx + sw / 2, sy);
  c.lineTo(sx + sw / 2, sy + sh * 0.55);
  c.quadraticCurveTo(sx + sw / 2, sy + sh * 0.9, sx, sy + sh);
  c.quadraticCurveTo(sx - sw / 2, sy + sh * 0.9, sx - sw / 2, sy + sh * 0.55);
  c.closePath();
  c.fillStyle = CLUB_YELLOW;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = BRASS;
  c.stroke();
  c.font = 'bold 64px Georgia, "Times New Roman", serif';
  c.fillStyle = CLUB_YELLOW;
  c.fillText('V S', w / 2, 256);
  return canvasTexture(cv);
}

function canvasTexture(cv: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; // painted in sRGB colours: without it, read as linear and paler than painted
  tex.anisotropy = 4;
  return tex;
}

/**
 * The split logs against the cottage's back wall: rows of logs, each a little off its neighbours in length and tone, with
 * their sawn ends out at both ends of the stack, between two posts (its middle at the foot, x along the wall, z off it).
 */
function woodpile(): BoxPart[] {
  const { lengthM, depthM, heightM } = WOODPILE,
    rows = 5,
    perRow = 9,
    rowM = heightM / rows,
    logM = lengthM / perRow,
    parts: BoxPart[] = [];
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < perRow; k++) {
      const step = (r * 7 + k * 3) % 5, // a fixed scatter, so no two neighbours match
        d = depthM - 0.04 * (step % 3),
        x = -lengthM / 2 + logM * (k + 0.5),
        y = rowM * (r + 0.5);
      parts.push([logM - 0.02, rowM - 0.02, d, x, y, (step % 2) * -0.03, LOG_SIDES[step % LOG_SIDES.length]]);
    }
  // the sawn ends at each end of the stack, and the posts that hold it
  for (const s of [-1, 1]) {
    parts.push([0.02, heightM - 0.04, depthM - 0.06, s * (lengthM / 2 + 0.01), heightM / 2, 0, LOG_END]);
    parts.push([
      0.08,
      heightM + 0.15,
      0.08,
      s * (lengthM / 2 + 0.06),
      (heightM + 0.15) / 2,
      -depthM / 2 + 0.06,
      WEATHERED,
    ]);
  }
  return parts;
}

/** The plank bench behind the firing line: a seat and a back on two trestles, facing down the lanes (+z). */
function bench(): BoxPart[] {
  const { lengthM, depthM, seatM } = BENCH,
    parts: BoxPart[] = [
      [lengthM, 0.05, depthM, 0, seatM - 0.025, 0, WEATHERED],
      [lengthM, 0.14, 0.04, 0, seatM + 0.32, -depthM / 2 + 0.02, WEATHERED],
    ];
  for (const s of [-1, 1]) {
    const x = s * (lengthM / 2 - 0.2);
    parts.push([0.06, seatM - 0.05, depthM - 0.05, x, (seatM - 0.05) / 2, 0, WEATHERED]);
    parts.push([0.06, 0.42, 0.05, x, seatM + 0.21, -depthM / 2 + 0.02, WEATHERED]);
  }
  return parts;
}
