// The houses in the game's scene: the painted shells with their trim, windows and board seams, one mesh set per chunk of
// the world (world/chunks.ts), so the houses out of view are culled and a house that changes redraws only its chunks.
// Moved from src/game/render/world-meshes.ts, where `addBuildings` now only creates this (#779).
import * as THREE from 'three';
import { LIT_SHARE } from '#game/window-lights';
import {
  CANOPY_BASE_M,
  CANOPY_DEPTH_M,
  CANOPY_RISE_M,
  CANOPY_W_M,
  CanopyKind,
  DOOR_FRAME_TOP_M,
  DOOR_FRAME_W_M,
  DOOR_H_M,
  DOOR_W_M,
  doorCanopy,
  doorRoll,
  frontDoor,
  hasHouseTrim,
  STOOP_W_M,
  WINDOW_W_M,
} from '#world/building-doors';
import {
  type BuildingShape,
  groundWindowRows,
  PLINTH_TOP_M,
  type PointXZ,
  STOREY_M,
  TIMBER_MAX_M2,
  WINDOW_H_M,
  WINDOW_SILL_M,
  WINDOW_TILE_M,
  windowRun,
} from '#world/buildings';
import { chunkKeyAt } from '#world/chunks';
import type { Building } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import { type EmitVertex, PaintedBuildingShells } from '#world/mesh/building-shells';
import { OUTBUILDING_FRAME_M, type OutbuildingDoor, type outbuildingDoors } from '#world/outbuilding-doors';
import { pointInPolygon as inPoly, polygonArea, polygonBounds } from '#world/polygon';
import { hash01 } from '#world/random';
import type { RoadNetwork } from '#world/roads';
import type { Shopfront } from '#world/signage';
import { col } from '#world/three-legacy';
import { HOUSE_SHELLS_MATERIAL } from './house-materials';
import { INK_ANY_DISTANCE_FLAG, INK_COLOR, INK_FLAG, INK_NO_FEET_FLAG } from './ink-flag';
import type { LitWindows } from './lit-windows';
import { drawOutbuildingDoor } from './outbuilding-door-mesh';
import { type Corner, face } from './shell-face';
import { WINDOW_GLASS, WindowFrames } from './window-frames';
import type { WindowSpill } from './window-spill';

// ---------- buildings (painted in Swedish house colours) ----------
// house details: windows (a texture on a skin just outside the walls), and in the shell's own mesh, so they have edges for the
// toon style's lines (#413): a dark plinth and white corner boards standing out from the walls, eaves that run on past the
// walls of gabled roofs, ending in a white fascia board, a white board under flat roofs, and a chimney on gabled roofs
const WIN_W = WINDOW_TILE_M,
  STOREY = STOREY_M; // window spacing and storey height (m)
// the painted window (its width is WINDOW_W_M in world/building-doors.ts, its height and sill in world/buildings.ts), which
// the 3D frames (render/window-frames.ts) are placed over: how far out from the walls the skin it's painted on stands (m)
const WINDOW_SKIN_OUT_M = 0.04;
/** a lit pane stands this far out from the wall (m), just over the painted window, and is the glass inside a frame this wide (m) */
const LIT_PANE_OUT_M = WINDOW_SKIN_OUT_M + 0.03,
  GLASS_INSET_M = 0.08;
/** the painted window's cross bars: their width, and how far over the sill the one across has its middle (m) */
const CROSS_BAR_M = 0.07,
  CROSS_BAR_UP_M = 0.815;
const BOARD_M = 0.2, // the width of a timber house's panel boards in the toon style (m)
  BOARD_SEAM_ALPHA = 0.28;
/** how far the plinth stands out from a house's wall (m) */
export const PLINTH_OUT_M = 0.08;
/** a wall counts as the shopfront's, or an outbuilding door's, when its ends are this near its line (m) */
const SHOP_WALL_TOL_M = 0.05;
// front doors: a frame and a door standing just out from the wall (past the painted windows' skin, 0.04), on a stoop; the
// safehouses' doors (render/places.ts) are drawn from the same numbers
export const DOOR_FRAME_OUT_M = 0.045,
  DOOR_LEAF_OUT_M = 0.065,
  STOOP_OUT_M = 0.5,
  STOOP_DROP_M = 0.15, // the stoop's top is at least this far under the plinth's top
  STOOP_SINK_M = 0.05; // and its foot sinks this far under the ground
/** the white of the houses' door frames, corner boards and fascias, and the grey of their plinths and stoops (sRGB) */
export const HOUSE_WHITE = '#f1efe8',
  HOUSE_PLINTH = '#5b5d5b';
const DOOR_COLOURS = ['#4f5e4e', '#45566a', '#5e5148', '#9c3a2c', '#899786'].map(h => col(h));
const CORNER_OUT_M = 0.07,
  TOON_CORNER_OUT_M = 0.16, // the toon style's posts, as thick as they're wide, as in the art direction mocks
  EAVE_M = 0.35, // how far a gabled roof runs on past the walls
  FASCIA_M = 0.15, // the depth of the board at its edge
  FLAT_BOARD_OUT_M = 0.06;
/** The game's seeded rnd(), which rolls the house colours so they come out the same every time, and the renderer's anisotropy for the window texture. */
export interface BuildingMeshOptions {
  rnd(): number;
  pick<T>(a: readonly T[]): T;
  /**
   * The keys (world/edits.ts) of the houses the builder added, which are the last of `D.b`: they take their colours from a
   * hash of the key, not from rnd(), so adding one doesn't shift the rolls after it.
   */
  addedKeys?: readonly string[];
  maxAnisotropy: number;
  /** A point inside each building to leave out, because the game draws it itself: Skroten's workshop and carport (render/skroten.ts). */
  skip?: readonly { x: number; z: number }[];
  /** Walls in one colour, without darkening towards the ground: the toon style's bands read better on them (#413). */
  flatWalls?: boolean;
  /** The seams between the panel boards on timber houses, for the toon style (#413). */
  boardSeams?: boolean;
  /**
   * Painted windows with the 3D windows' glass and no cross bars, so the two match where the frames start, and square
   * corner posts, as thick as they're wide, as in the art direction mocks (#413).
   */
  toonWindows?: boolean;
  /** Draw 3D frames over the painted windows within this many metres of the camera (render/window-frames.ts); 0 for none. */
  windowFramesM?: number;
  /**
   * Where each house's lit windows are added; it makes its mesh when the houses are first drawn (render/lit-windows.ts).
   * A house the builder changes later keeps the panes it had at load.
   */
  litWindows?: LitWindows;
  /** Where the light of each lit ground-floor window on the ground outside it is added, likewise (render/window-spill.ts). */
  windowSpill?: WindowSpill;
  /** The streets, so each house gets a front door on the wall that faces the nearest one (world/building-doors.ts). */
  roads?: RoadNetwork;
  /** A point inside each house that gets no front door, because the game draws its own: the safehouses' (render/places.ts). */
  noDoorAt?: readonly { x: number; z: number }[];
  /**
   * The shops' glazed fronts by their building's index (render/shopfronts.ts): no front door or canopy on those buildings,
   * and no window frames or light behind the glass. Read at each draw, so a caller that refills it before an `update`
   * moves a shop's front with its house.
   */
  shopfronts?: ReadonlyMap<number, Shopfront>;
}

const HOUSE_WALLS = ['#9c3a2c', '#9c3a2c', '#a8452f', '#e8e2d2', '#e8e2d2', '#d9b65a', '#cfc8b8', '#8d9a8f'],
  BIG_WALLS = ['#c9c5bb', '#b8b3a6', '#d6d0c0', '#a7aeb0'];
const ROOF_DARK = '#4d4a48',
  ROOF_TILE = '#a8573f',
  ROOF_DARK_SHARE = 0.35;

/** A house's rolled colours, as the hex strings the roll picked: its walls, and its roof. A builder recolour paints over the walls at draw time. */
export interface HousePaint {
  wall: string;
  roof: string;
}

/**
 * The colours of a house from a hash of its edit key, for a house the builder added: no roll, so adding one doesn't
 * shift any later roll (world/edits.ts), and the same key always gets the same colours.
 */
function hashedPaint(b: Building, key: string): HousePaint {
  const walls = polygonArea(b.p) > TIMBER_MAX_M2 ? BIG_WALLS : HOUSE_WALLS;
  return {
    wall: walls[Math.floor(hash01(key, 'wall') * walls.length)],
    roof: hash01(key, 'roof') < ROOF_DARK_SHARE ? ROOF_DARK : ROOF_TILE,
  };
}

/** How many storeys of windows, from the ground up, the wall from a to d loses to the outbuilding doors on it. */
function rowsBehindDoors(a: PointXZ, d: PointXZ, doors: readonly OutbuildingDoor[], { hi, top }: BuildingShape) {
  const { yb, yt, rows } = groundWindowRows(hi, top),
    storeyM = (yt - yb) / rows;
  let hidden = 0;
  for (const door of doors) {
    const along = (p: PointXZ) => (p.x - door.x) * door.ux + (p.z - door.z) * door.uz,
      off = (p: PointXZ) => Math.abs((p.x - door.x) * door.nx + (p.z - door.z) * door.nz),
      half = door.widthM / 2 + OUTBUILDING_FRAME_M;
    if (Math.max(off(a), off(d)) > SHOP_WALL_TOL_M) continue;
    if (Math.max(along(a), along(d)) < -half || Math.min(along(a), along(d)) > half) continue;
    const doorTop = hi + door.heightM + OUTBUILDING_FRAME_M;
    // the storeys whose sill is under the door's top
    while (hidden < rows && yb + (hidden + WINDOW_SILL_M / STOREY_M) * storeyM < doorTop) hidden++;
  }
  return hidden;
}

/** What one draw of a set of houses made: the objects to add to the scene, and the windows' records for WindowFrames. */
interface ChunkDraw {
  objects: THREE.Object3D[];
  frames: number[];
}

/**
 * Sets up the textures and materials the houses share, and returns the function that draws some of the houses: the
 * shells, window skins and board seams of the buildings at `indices`, which must all be in one chunk. Adds nothing to a
 * scene, rolls nothing and reads each house's colours from `paintByIndex`.
 */
function houseDrawing(
  heightfield: Heightfield,
  paintByIndex: readonly HousePaint[],
  doorRollByIndex: readonly number[],
  {
    maxAnisotropy,
    skip = [],
    flatWalls = false,
    boardSeams = false,
    toonWindows = false,
    windowFramesM = 0,
    litWindows,
    windowSpill,
    streetAt,
    outbuildingDoorsAt,
    noDoorAt = [],
    shopfronts,
  }: Omit<HouseMeshOptions, 'rnd' | 'pick' | 'baseCount'>,
) {
  const isSkipped = (p: readonly number[]) => skip.some(s => inPoly(p as number[], s.x, s.z));
  const hAt = (x: number, z: number) => heightfield.heightAt(x, z);
  const winTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d')!,
      u = (v: number) => (v / WIN_W) * 128,
      y = (v: number) => 128 - (v / STOREY) * 128;
    x.translate(u(WIN_W / 2 - 1.3), 0); // the window below is drawn for a 2.6 m tile: centred in the wider one
    x.fillStyle = '#f1efe8';
    const top = WINDOW_SILL_M + WINDOW_H_M;
    const left = 1.3 - WINDOW_W_M / 2,
      bar = 0.08, // the frame's width round the glass (m)
      cross = CROSS_BAR_M,
      crossY = WINDOW_SILL_M + CROSS_BAR_UP_M; // where the cross bar runs across, its middle (m up)
    x.fillRect(u(left), y(top), u(WINDOW_W_M), y(WINDOW_SILL_M) - y(top)); // the frame
    x.fillStyle = toonWindows ? WINDOW_GLASS : '#26323a';
    x.fillRect(u(left + bar), y(top - bar), u(WINDOW_W_M - 2 * bar), y(WINDOW_SILL_M + bar) - y(top - bar));
    if (!toonWindows) {
      x.fillStyle = '#f1efe8';
      x.fillRect(u(1.3 - cross / 2), y(top - bar), u(cross), y(WINDOW_SILL_M + bar) - y(top - bar));
      x.fillRect(
        u(left + bar),
        y(crossY + cross / 2),
        u(WINDOW_W_M - 2 * bar),
        y(crossY - cross / 2) - y(crossY + cross / 2),
      ); // cross bars
    }
    // The skin is blended over the wall, with mips (#1101): cut at an alpha test without mips, a far front's grid of
    // frames and sills beat against the pixels and rippled as the camera moved, and with mips the test made the
    // windows vanish at a distance. Blended, a far window fades into a slightly darker wall. The canvas keeps no colour
    // where it's transparent (black), which the mips would average into the windows' edges, so those texels get the
    // window's average colour, in a DataTexture rather than the canvas, which would premultiply it away again.
    const px = x.getImageData(0, 0, 128, 128).data;
    const sum = [0, 0, 0];
    let opaque = 0;
    for (let i = 0; i < px.length; i += 4)
      if (px[i + 3] > 0) {
        for (let c = 0; c < 3; c++) sum[c] += px[i + c];
        opaque++;
      }
    const fill = sum.map(s => Math.round(s / Math.max(opaque, 1)));
    const data = new Uint8Array(px.length);
    for (let row = 0; row < 128; row++) {
      // the canvas's top row is the tile's top (v = 1), a DataTexture's first row is v = 0
      const from = row * 128 * 4,
        to = (127 - row) * 128 * 4;
      for (let i = 0; i < 128 * 4; i += 4) {
        const a = px[from + i + 3];
        for (let c = 0; c < 3; c++) data[to + i + c] = a > 0 ? px[from + i + c] : fill[c];
        data[to + i + 3] = a;
      }
    }
    const t = new THREE.DataTexture(data, 128, 128);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  })();
  const c = new THREE.Color(),
    c2 = new THREE.Color(),
    c3 = new THREE.Color(),
    paint = { wall: c, wallFoot: c3, roof: c2 };
  // a chunk's window skin (wp, wu) and board seams' skin (bp, bu), each as positions and uvs: a house adds to the
  // skins of its chunk
  type Skins = { wp: number[]; wu: number[]; bp: number[]; bu: number[] };
  const WHITE = col(HOUSE_WHITE),
    PLINTH = col(HOUSE_PLINTH);
  type Quad = [x1: number, z1: number, x2: number, z2: number, b1: number, t1: number, b2: number, t2: number];
  // a vertical quad from (x1, z1) to (x2, z2), bottom and top heights at each end
  const quad = (out: number[], ...[x1, z1, x2, z2, b1, t1, b2, t2]: Quad) =>
    out.push(x1, b1, z1, x2, b2, z2, x2, t2, z2, x1, b1, z1, x2, t2, z2, x1, t1, z1);
  const UP: Corner = [0, 1, 0],
    DOWN: Corner = [0, -1, 0];
  const box = (emit: EmitVertex, x: number, z: number, y0: number, y1: number, s: number, k: THREE.Color) => {
    const h = s / 2,
      // counter-clockwise on the map, so the walls face out
      P = [
        [x - h, z - h],
        [x - h, z + h],
        [x + h, z + h],
        [x + h, z - h],
      ],
      pos: number[] = [];
    for (let i = 0; i < 4; i++) {
      const a = P[i],
        d = P[(i + 1) % 4];
      quad(pos, a[0], a[1], d[0], d[1], y0, y1, y0, y1);
    }
    pos.push(
      x - h,
      y1,
      z - h,
      x + h,
      y1,
      z + h,
      x + h,
      y1,
      z - h,
      x - h,
      y1,
      z - h,
      x - h,
      y1,
      z + h,
      x + h,
      y1,
      z + h,
    );
    for (let i = 0; i < pos.length; i += 3) emit(pos[i], pos[i + 1], pos[i + 2], k);
  };
  // the colours were rolled once, at load (HouseMeshes), and a redraw reads them again here: a house keeps its colours
  // when it moves, and nothing in a redraw rolls rnd()
  const colours = ({ building: b }: BuildingShape, index: number) => {
    const { wall, roof } = paintByIndex[index];
    c.set(b.colour || wall).convertSRGBToLinear(); // a builder edit (world/edits.ts) paints the walls over the roll
    c2.set(roof).convertSRGBToLinear();
    if (isSkipped(b.p)) return null; // the rolls are made, so the houses after it keep their colours
    c3.copy(c).multiplyScalar(flatWalls ? 1 : 0.62); // walls darken towards the ground, unless flat for the toon style's bands
    return paint;
  };
  // not the church and its tower, not sheds or barns, not one drawn elsewhere
  const trimmed = (shape: BuildingShape) => hasHouseTrim(shape) && !isSkipped(shape.building.p);
  // a trimmed gabled house's walls stop at its soffit, which closes them under the eave, so the roof's edge along the
  // walls is shared only with the eave, in its own plane, and the toon style draws no line 0.35 m in from the fascia's
  const wallDrop = (shape: BuildingShape) => (shape.building.g && trimmed(shape) ? FASCIA_M : 0);
  // the timber houses, which get board seams in the toon style; the ones too small for trim too
  const boarded = ({ building: b, area }: BuildingShape) =>
    boardSeams && !b.k && area <= TIMBER_MAX_M2 && !isSkipped(b.p);
  // where each wall's boards start (in boards), counted on from a corner, so a straight wall stays one run of boards
  // where the outline splits it at the ridge (roofParts) or starts partway along it
  const boardStarts = (ring: readonly PointXZ[]) => {
    const m = ring.length,
      starts = new Array<number>(m).fill(0),
      walls = ring.map((a, i) => {
        const d = ring[(i + 1) % m],
          len = Math.hypot(d.x - a.x, d.z - a.z);
        return len < 1e-3 ? null : { ux: (d.x - a.x) / len, uz: (d.z - a.z) / len, len };
      });
    type Wall = NonNullable<(typeof walls)[number]>;
    const straightOn = (p: Wall, q: Wall) => p.ux * q.ux + p.uz * q.uz > 0.999;
    const before = (i: number) => {
      for (let k = 1; k < m; k++) {
        const w = walls[(i - k + m) % m];
        if (w) return w;
      }
      return null;
    };
    const first = Math.max(
      0,
      walls.findIndex((w, i) => {
        const p = before(i);
        return w && p && !straightOn(w, p);
      }),
    );
    let run = 0,
      prev: Wall | null = null;
    for (let k = 0; k < m; k++) {
      const i = (first + k) % m,
        w = walls[i];
      if (!w) continue;
      starts[i] = prev && straightOn(w, prev) ? run : 0;
      run = starts[i] + w.len / BOARD_M;
      prev = w;
    }
    return starts;
  };
  // the seams on the wall from a to d (outward normal o, length len), just outside it, from y0 up to ta at a and td at d,
  // between the wall and the windows' skin; u counts boards along the wall, from u0
  const seamWall = (
    { bp, bu }: Skins,
    a: PointXZ,
    d: PointXZ,
    ox: number,
    oz: number,
    len: number,
    u0: number,
    y0: number,
    ta: number,
    td: number,
  ) => {
    const u1 = u0 + len / BOARD_M;
    quad(bp, a.x + ox * 0.02, a.z + oz * 0.02, d.x + ox * 0.02, d.z + oz * 0.02, y0, ta, y0, td);
    bu.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  };
  // a house too small for trim has no plinth or eaves: its boards run from its foot to its roof
  const untrimmedSeams = (skins: Skins, { ring, yAt, base, winding: wind }: BuildingShape) => {
    const starts = boardStarts(ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        d = ring[(i + 1) % ring.length],
        len = Math.hypot(d.x - a.x, d.z - a.z);
      if (len < 1e-3) continue;
      seamWall(
        skins,
        a,
        d,
        (wind * (d.z - a.z)) / len,
        (-wind * (d.x - a.x)) / len,
        len,
        starts[i],
        base,
        yAt(a),
        yAt(d),
      );
    }
  };
  // `lights` is true only for the first draw: the lit panes and their cones are one mesh for the village, made once
  const details = (
    shape: BuildingShape,
    emit: EmitVertex,
    skins: Skins,
    frames: number[],
    lights: boolean,
    roll: number,
    index: number,
  ) => {
    // none on a shop, whose front has the entrance, or on a safehouse, whose door the game draws itself (render/places.ts)
    const hasDoor = !shopfronts?.has(index) && !noDoorAt.some(s => inPoly(shape.building.p, s.x, s.z));
    // a garage's, a shed's, a barn's or a workshop's own doors, and null for a house, which gets a front door instead
    const ownDoors = hasDoor ? (outbuildingDoorsAt?.(shape, index, roll) ?? null) : null;
    for (const door of ownDoors ?? []) drawOutbuildingDoor(emit, door, c, roll, hAt);
    if (!trimmed(shape)) {
      if (boarded(shape)) untrimmedSeams(skins, shape);
      return;
    }
    const { building: b, area, ring, yAt, roofY, base, top, hi, winding: wind } = shape;
    const m = ring.length,
      { yb, yt, rows } = groundWindowRows(hi, top);
    const lit = lights ? litWindows : undefined,
      spill = lights ? windowSpill : undefined;
    let windowNo = 0; // runs through the whole house, so each lit window rolls on its own
    // a wall's outward normal, from p to q
    const normal = (p: { x: number; z: number }, q: { x: number; z: number }): [number, number] => {
      const l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      return [(wind * (q.z - p.z)) / l, (-wind * (q.x - p.x)) / l];
    };
    const seamStarts = boarded(shape) ? boardStarts(ring) : null;
    // the front door (world/building-doors.ts, which the shop signs keep clear of), with the roll for its place and colour
    // kept from where the house was first drawn (HouseMeshes)
    const door = streetAt && hasDoor && !ownDoors ? frontDoor(shape, streetAt(b.p), roll) : null;
    const shop = shopfronts?.get(index);
    const canopy = door && doorCanopy(shape, door); // over the door, from the same roll and fit check the shop signs ask
    for (let i = 0; i < m; i++) {
      const a = ring[i],
        d = ring[(i + 1) % m],
        ex = d.x - a.x,
        ez = d.z - a.z,
        len = Math.hypot(ex, ez);
      if (len < 1e-3) continue;
      const short = len < 0.4; // no windows or corner boards, but the plinth and the eave still run on along it
      const ux = ex / len,
        uz = ez / len,
        ox = wind * uz,
        oz = -wind * ux,
        prev = normal(ring[(i + m - 1) % m], a),
        next = normal(d, ring[(i + 2) % m]),
        // how far a line `k` m out from this wall runs on past a corner, to where the neighbour's line `k` m out crosses
        // it: a mitre, so corners of any angle close (none where the outline only splits at the ridge)
        mitre = (n: [number, number], along: number, k: number) =>
          (-k / Math.max(0.3, 1 + ox * n[0] + oz * n[1])) * (n[0] * ux + n[1] * uz) * along,
        // the ends of that line, mitred at both corners unless `mitred` is false
        o = (k: number, mitred = true): [number, number, number, number] => {
          const sa = mitred ? mitre(prev, 1, k) : 0,
            sd = mitred ? mitre(next, -1, k) : 0;
          return [a.x + ox * k - ux * sa, a.z + oz * k - uz * sa, d.x + ox * k + ux * sd, d.z + oz * k + uz * sd];
        },
        // whether that line still runs from a's end to d's: on a wall shorter than what its mitres at inside corners
        // take off it, its ends swap places
        forwards = (k: number) => len + mitre(prev, 1, k) + mitre(next, -1, k) > 0;
      // the shopfront's glass is over this wall's ground-floor windows: their frames, panes and light would show through
      // it. Only a wall within the shopfront's own stretch: another on the same line, such as one that runs on past its
      // end, keeps its windows
      const behindGlass =
        !!shop &&
        [a, d].every(p => {
          const rx = p.x - shop.ax,
            rz = p.z - shop.az,
            along = rx * shop.ux + rz * shop.uz;
          return (
            Math.abs(rx * shop.nx + rz * shop.nz) < SHOP_WALL_TOL_M &&
            along > -SHOP_WALL_TOL_M &&
            along < shop.len + SHOP_WALL_TOL_M
          );
        });
      const run = windowRun(len, area > TIMBER_MAX_M2); // whole windows only, off the corners: the tile stretches a little to fit
      if (run) {
        const nwin = run.count;
        // from d to a where the outline runs the other way, so its front faces out, as the shell's walls do: the shadow's
        // normalBias moves the lookup along the normal, into the wall's own shadow when it points in. The tile is
        // symmetric, so it needs no mirroring
        const [w1x, w1z, w2x, w2z] = o(WINDOW_SKIN_OUT_M, false),
          s1x = w1x + ux * run.start,
          s1z = w1z + uz * run.start,
          s2x = w2x - ux * run.start,
          s2z = w2z - uz * run.start;
        // none painted behind a shopfront's glass, which they show through at a flat angle, or behind an outbuilding's door
        const row0 = behindGlass ? 1 : rowsBehindDoors(a, d, ownDoors ?? [], shape),
          y0 = yb + (row0 * (yt - yb)) / rows;
        if (row0 < rows) {
          if (wind > 0) quad(skins.wp, s2x, s2z, s1x, s1z, y0, yt, y0, yt);
          else quad(skins.wp, s1x, s1z, s2x, s2z, y0, yt, y0, yt);
          skins.wu.push(0, row0, nwin, row0, nwin, rows, 0, row0, nwin, rows, 0, rows);
        }
        if (lit || windowFramesM || spill) {
          // where the tile puts each window: centred along its stretched tile, its frame 0.9-2.15 m up a 2.8 m storey
          const tw = run.tile,
            th = (yt - yb) / rows,
            facing = Math.atan2(ox, oz);
          for (let k = 0; k < nwin; k++)
            for (let r = 0; r < rows; r++) {
              const along = run.start + (k + 0.5) * tw,
                y = yb + (r + (WINDOW_SILL_M + WINDOW_H_M / 2) / STOREY) * th,
                windowIndex = windowNo++, // one number for the pane and its cone, so they roll alike
                house = shape.centre,
                glassW = ((WINDOW_W_M - 2 * GLASS_INSET_M) * tw) / WIN_W;
              if (r < row0) continue;
              // a cone of its light on the ground outside it for a ground-floor window
              if (r === 0) spill?.add(a.x + ux * along, a.z + uz * along, ox, oz, ux, uz, glassW, house, windowIndex);
              // a pane over the glass of each window, lit or not as the house's hash rolls it (the pane is 7 cm out, in the glass's plane; polygonOffset keeps it on top)
              lit?.add(
                a.x + ux * along + ox * LIT_PANE_OUT_M,
                y,
                a.z + uz * along + oz * LIT_PANE_OUT_M,
                ux,
                uz,
                glassW / 2,
                ((WINDOW_H_M - 2 * GLASS_INSET_M) * th) / STOREY / 2,
                house,
                windowIndex,
                LIT_SHARE,
                false,
                toonWindows
                  ? undefined
                  : {
                      halfW: (CROSS_BAR_M * tw) / WIN_W / 2,
                      halfH: (CROSS_BAR_M * th) / STOREY / 2,
                      up: ((CROSS_BAR_UP_M - WINDOW_H_M / 2) * th) / STOREY,
                    },
              );
              if (windowFramesM)
                frames.push(
                  a.x + ux * along + ox * WINDOW_SKIN_OUT_M,
                  y,
                  a.z + uz * along + oz * WINDOW_SKIN_OUT_M,
                  facing,
                  (tw * WINDOW_W_M) / WIN_W,
                  (th * WINDOW_H_M) / STOREY,
                );
            }
        }
      }
      const ya = yAt(a),
        yd = yAt(d),
        py = hi + PLINTH_TOP_M,
        [p1x, p1z, p2x, p2z] = o(PLINTH_OUT_M),
        OUT: Corner = [ox, 0, oz];
      if (seamStarts) {
        // from the plinth up to the soffit or the flat roof's board, or the roof itself where a gabled wall has no eave
        const under = !b.g ? 0.22 : forwards(EAVE_M) ? FASCIA_M : 0;
        seamWall(skins, a, d, ox, oz, len, seamStarts[i], py, ya - under, yd - under);
      }
      face(emit, PLINTH, OUT, [p1x, base, p1z], [p2x, base, p2z], [p2x, py, p2z], [p1x, py, p1z]);
      face(emit, PLINTH, UP, [a.x, py, a.z], [d.x, py, d.z], [p2x, py, p2z], [p1x, py, p1z]);
      const along = door?.wall === i ? door.along : null;
      if (along !== null) {
        const at = (s: number, k: number, y: number): Corner => [a.x + ux * s + ox * k, y, a.z + uz * s + oz * k],
          wf = DOOR_FRAME_W_M / 2,
          wd = DOOR_W_M / 2,
          ws = STOOP_W_M / 2,
          [sx, , sz] = at(along, STOOP_OUT_M, 0),
          low = Math.min(hAt(sx, sz), py - STOOP_DROP_M) - STOOP_SINK_M;
        face(
          emit,
          WHITE,
          OUT,
          at(along - wf, DOOR_FRAME_OUT_M, py),
          at(along + wf, DOOR_FRAME_OUT_M, py),
          at(along + wf, DOOR_FRAME_OUT_M, py + DOOR_H_M + DOOR_FRAME_TOP_M),
          at(along - wf, DOOR_FRAME_OUT_M, py + DOOR_H_M + DOOR_FRAME_TOP_M),
        );
        face(
          emit,
          DOOR_COLOURS[Math.floor(roll * 997) % DOOR_COLOURS.length],
          OUT,
          at(along - wd, DOOR_LEAF_OUT_M, py),
          at(along + wd, DOOR_LEAF_OUT_M, py),
          at(along + wd, DOOR_LEAF_OUT_M, py + DOOR_H_M),
          at(along - wd, DOOR_LEAF_OUT_M, py + DOOR_H_M),
        );
        // the stoop: its top flush with the plinth's, down to the ground in front of the door
        face(
          emit,
          PLINTH,
          UP,
          at(along - ws, PLINTH_OUT_M, py),
          at(along + ws, PLINTH_OUT_M, py),
          at(along + ws, STOOP_OUT_M, py),
          at(along - ws, STOOP_OUT_M, py),
        );
        face(
          emit,
          PLINTH,
          OUT,
          at(along - ws, STOOP_OUT_M, low),
          at(along + ws, STOOP_OUT_M, low),
          at(along + ws, STOOP_OUT_M, py),
          at(along - ws, STOOP_OUT_M, py),
        );
        face(
          emit,
          PLINTH,
          [ux, 0, uz],
          at(along + ws, PLINTH_OUT_M, low),
          at(along + ws, STOOP_OUT_M, low),
          at(along + ws, STOOP_OUT_M, py),
          at(along + ws, PLINTH_OUT_M, py),
        );
        face(
          emit,
          PLINTH,
          [-ux, 0, -uz],
          at(along - ws, PLINTH_OUT_M, low),
          at(along - ws, STOOP_OUT_M, low),
          at(along - ws, STOOP_OUT_M, py),
          at(along - ws, PLINTH_OUT_M, py),
        );
        if (canopy) {
          const y0 = py + CANOPY_BASE_M,
            cw = CANOPY_W_M / 2,
            k0 = DOOR_FRAME_OUT_M,
            k1 = CANOPY_DEPTH_M,
            y1 = y0 + CANOPY_RISE_M[canopy.kind];
          face(
            emit,
            WHITE,
            DOWN,
            at(along - cw, k0, y0),
            at(along + cw, k0, y0),
            at(along + cw, k1, y0),
            at(along - cw, k1, y0),
          );
          if (canopy.kind === CanopyKind.GABLE) {
            // the roof's two slopes meet at a ridge out from the wall, and a white gable closes its front
            const lean = CANOPY_RISE_M[CanopyKind.GABLE];
            face(
              emit,
              c2,
              [-ux * lean, cw, -uz * lean],
              at(along - cw, k0, y0),
              at(along, k0, y1),
              at(along, k1, y1),
              at(along - cw, k1, y0),
            );
            face(
              emit,
              c2,
              [ux * lean, cw, uz * lean],
              at(along + cw, k0, y0),
              at(along, k0, y1),
              at(along, k1, y1),
              at(along + cw, k1, y0),
            );
            face(
              emit,
              WHITE,
              OUT,
              at(along - cw, k1, y0),
              at(along + cw, k1, y0),
              at(along, k1, y1),
              at(along, k1, y1),
            );
          } else {
            face(
              emit,
              c2,
              UP,
              at(along - cw, k0, y1),
              at(along + cw, k0, y1),
              at(along + cw, k1, y1),
              at(along - cw, k1, y1),
            );
            face(
              emit,
              WHITE,
              OUT,
              at(along - cw, k1, y0),
              at(along + cw, k1, y0),
              at(along + cw, k1, y1),
              at(along - cw, k1, y1),
            );
            for (const s of [-1, 1])
              face(
                emit,
                WHITE,
                [s * ux, 0, s * uz],
                at(along + s * cw, k0, y0),
                at(along + s * cw, k1, y0),
                at(along + s * cw, k1, y1),
                at(along + s * cw, k0, y1),
              );
          }
        }
      }
      // no eave on a wall too short for its mitres, whose eave line would run backwards and come out crossed
      if (b.g && forwards(EAVE_M)) {
        // the roof runs on EAVE_M past the wall in its own plane, mitred at the corners; each corner's height comes from
        // the corner point alone, so the two walls that meet there agree on it, and never rises above the wall's own top,
        // which a gable askew to the ridge would otherwise do
        const [ax2, az2, dx2, dz2] = o(EAVE_M),
          ya2 = Math.min(ya, roofY({ x: ax2, z: az2 })),
          yd2 = Math.min(yd, roofY({ x: dx2, z: dz2 }));
        face(emit, c2, UP, [a.x, ya, a.z], [d.x, yd, d.z], [dx2, yd2, dz2], [ax2, ya2, az2]);
        face(
          emit,
          WHITE,
          OUT,
          [ax2, ya2, az2],
          [dx2, yd2, dz2],
          [dx2, yd2 - FASCIA_M, dz2],
          [ax2, ya2 - FASCIA_M, az2],
        );
        face(
          emit,
          WHITE,
          DOWN,
          [a.x, ya - FASCIA_M, a.z],
          [d.x, yd - FASCIA_M, d.z],
          [dx2, yd2 - FASCIA_M, dz2],
          [ax2, ya2 - FASCIA_M, az2],
        );
      } else if (b.g) {
        // the wall stops FASCIA_M short of the roof (wallDrop) for the soffit to close; with no soffit, close it here
        face(emit, c, OUT, [a.x, ya - FASCIA_M, a.z], [d.x, yd - FASCIA_M, d.z], [d.x, yd, d.z], [a.x, ya, a.z]);
      } else {
        const [f1x, f1z, f2x, f2z] = o(FLAT_BOARD_OUT_M),
          lo = -0.22;
        face(emit, WHITE, OUT, [f1x, ya + lo, f1z], [f2x, yd + lo, f2z], [f2x, yd + 0.02, f2z], [f1x, ya + 0.02, f1z]);
        face(emit, WHITE, DOWN, [a.x, ya + lo, a.z], [d.x, yd + lo, d.z], [f2x, yd + lo, f2z], [f1x, ya + lo, f1z]);
        // and its top, back to the wall, so there's no slot to see into between it and the roof
        face(
          emit,
          WHITE,
          UP,
          [a.x, ya + 0.02, a.z],
          [d.x, yd + 0.02, d.z],
          [f2x, yd + 0.02, f2z],
          [f1x, ya + 0.02, f1z],
        );
      }
      if (short) continue;
      const cornerOut = toonWindows ? TOON_CORNER_OUT_M : CORNER_OUT_M,
        board = o(cornerOut);
      for (const [v, p, s] of [
        [a, ring[(i + m - 1) % m], 1],
        [d, ring[(i + 2) % m], -1],
      ] as const) {
        // corner boards where the outline turns: a face out from the wall, and a side
        const fx = s > 0 ? v.x - p.x : p.x - v.x,
          fz = s > 0 ? v.z - p.z : p.z - v.z,
          fl = Math.hypot(fx, fz) || 1;
        if (Math.abs((fx * uz - fz * ux) / fl) < 0.3) continue;
        // the front starts at the mitre with the next wall's board, so the two close the corner; square posts in the toon style
        const k = Math.min(toonWindows ? TOON_CORNER_OUT_M : 0.18, len / 2),
          cx = board[s > 0 ? 0 : 2],
          cz = board[s > 0 ? 1 : 3],
          ex2 = v.x + ux * k * s,
          ez2 = v.z + uz * k * s,
          y1 = yAt(v) - (b.g ? FASCIA_M : 0.2);
        face(
          emit,
          WHITE,
          OUT,
          [cx, py, cz],
          [ex2 + ox * cornerOut, py, ez2 + oz * cornerOut],
          [ex2 + ox * cornerOut, y1, ez2 + oz * cornerOut],
          [cx, y1, cz],
        );
        face(
          emit,
          WHITE,
          [ux * s, 0, uz * s],
          [ex2, py, ez2],
          [ex2 + ox * cornerOut, py, ez2 + oz * cornerOut],
          [ex2 + ox * cornerOut, y1, ez2 + oz * cornerOut],
          [ex2, y1, ez2],
        );
      }
    }
    if (b.g) {
      const [ax, az, bx, bz] = b.g,
        cx = ax + (bx - ax) * 0.3,
        cz = az + (bz - az) * 0.3,
        ry = yAt({ x: cx, z: cz }); // chimney, in the shell's own mesh
      if (inPoly(b.p, cx, cz))
        box(emit, cx, cz, ry - 0.6, ry + 0.9, 0.6, (hAt(cx, cz) * 7) % 1 < 0.5 ? col('#8a3b2d') : col('#d8d2c4'));
    }
  };
  const shellMaterial = new THREE.MeshLambertMaterial({
    name: HOUSE_SHELLS_MATERIAL, // gives it the toon style's house ramp
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  // the window skin: the trim is in the shells now (#413)
  const skinMat = new THREE.MeshLambertMaterial({
    map: winTex,
    transparent: true, // blended, not cut, so the mips fade far windows (winTex)
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true, // three otherwise draws a blended two-sided material twice, back then front: on a wall the back adds nothing
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  // a chunk's skin as a mesh
  const skinMesh = (positions: number[], uvs: number[], material: THREE.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return new THREE.Mesh(g, material);
  };
  // the seams: a dark line at one edge of each board, half transparent so it darkens any wall colour, unlit so the
  // toon style leaves it alone; its mips fade it out with distance instead of shimmering
  const seamMat = boardSeams
    ? (() => {
        const cv = document.createElement('canvas');
        cv.width = 32;
        cv.height = 4;
        const x = cv.getContext('2d')!;
        x.globalAlpha = BOARD_SEAM_ALPHA;
        x.fillStyle = `#${INK_COLOR.toString(16).padStart(6, '0')}`; // the ink lines' colour
        x.fillRect(0, 0, 2, 4);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = maxAnisotropy;
        return new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          forceSinglePass: true, // as the windows'
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
      })()
    : null;
  return (buildings: readonly Building[], indices: readonly number[], lights = false): ChunkDraw => {
    const skins: Skins = { wp: [], wu: [], bp: [], bu: [] };
    const frames: number[] = []; // each window's centre, facing and size, for WindowFrames
    const objects: THREE.Object3D[] = [];
    const shells = new PaintedBuildingShells({ b: buildings as Building[] }, heightfield, {
      material: shellMaterial,
      colours,
      extra: (shape, emit, index) => details(shape, emit, skins, frames, lights, doorRollByIndex[index], index),
      wallDrop,
      indices,
    }).meshes;
    for (const mesh of shells) {
      mesh.userData[INK_FLAG] = true; // the toon style inks the houses' corners and roof edges too
      mesh.userData[INK_NO_FEET_FLAG] = true; // but not their feet: the walls' in the ground, the corner boards' on the plinth
      mesh.userData[INK_ANY_DISTANCE_FLAG] = true; // a chunk with one house in it is a piece of the village, not a small thing
      objects.push(mesh);
    }
    if (skins.wp.length) {
      const skin = skinMesh(skins.wp, skins.wu, skinMat);
      skin.geometry.computeVertexNormals();
      skin.receiveShadow = true;
      skin.renderOrder = -1; // first among the transparent things, as the seams below, but over them
      objects.push(skin);
    }
    if (seamMat && skins.bp.length) {
      // drawn first among the transparent things, not sorted in among them by its chunk's distance, so smoke, drift
      // sprites and the place markers in front of a house stay in front of its seams
      const seams = skinMesh(skins.bp, skins.bu, seamMat);
      seams.renderOrder = -2; // under the windows, which stand further out
      objects.push(seams);
    }
    return { objects, frames };
  };
}

/** The options of `HouseMeshes`: those of `addBuildings`, but for who the builder's houses are, which `baseCount` says. */
export interface HouseMeshOptions extends Omit<BuildingMeshOptions, 'addedKeys' | 'roads'> {
  /** The street point a house (by its outline) faces, so it gets a front door on the wall towards it; none without it. */
  streetAt?(outline: readonly number[]): PointXZ | null;
  /** The doors of a building that isn't a house (world/outbuilding-doors.ts); without it every building is one. */
  outbuildingDoorsAt?: ReturnType<typeof outbuildingDoors>;
  /** How many of the buildings are the data's: the ones after them were added in the builder, and take their colours from their keys. */
  baseCount: number;
}

/** What a house is drawn from, copied, so a caller changing its building in place is still seen to change it. */
interface HouseLook {
  p: number[];
  h: number;
  g: Building['g'];
  colour: Building['colour'];
}

const lookOf = (b: Building): HouseLook => ({
  p: b.p.slice(),
  h: b.h,
  g: b.g?.slice() as Building['g'],
  colour: b.colour,
});

const sameNumbers = (a: readonly number[] | undefined, b: readonly number[] | undefined) =>
  a === b || (!!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]));

const sameLook = (a: HouseLook, b: Building) =>
  a.h === b.h && a.colour === b.colour && sameNumbers(a.p, b.p) && sameNumbers(a.g, b.g);

/** The chunk a building is drawn in: the one its footprint's middle is in, as PaintedBuildingShells groups them. */
function chunkOf(b: Building) {
  const { x0, x1, z0, z1 } = polygonBounds(b.p);
  return chunkKeyAt((x0 + x1) / 2, (z0 + z1) / 2);
}

// the colours of a church (1), a hotel and the like (other kinds): fixed, with no roll
const fixedPaint = (b: Building): HousePaint | null =>
  b.k ? { wall: b.k === 2 ? '#9c3a2c' : '#efece3', roof: b.k === 2 ? '#a8573f' : '#3f4447' } : null;

/** A house's front-door roll where it stands now: the same roll world/building-doors.ts takes from its shape's centre. */
function homeDoorRoll(b: Building): number {
  const { x0, x1, z0, z1 } = polygonBounds(b.p);
  return doorRoll({ centre: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 } });
}

/**
 * The houses as meshes, one set per chunk of the world (world/chunks.ts): shells, window skins and board seams. The
 * first draw and a redraw after a change are the same code, run for every chunk or for the chunks a change touches.
 * The colours are rolled once, in data order, when this is made: rnd() once or twice per house, before any tree spot, and
 * a house added in the builder takes its colours from a hash of its key (world/edits.ts) instead. A redraw reads them
 * again and rolls nothing. The meshes are added to `scene`; the textures and materials are shared by every chunk and
 * stay, but a chunk's geometry is freed when it's redrawn.
 */
export class HouseMeshes {
  /** each house's colours by its index in the building list, as rolled or hashed at load, or when it was added */
  readonly paintByIndex: HousePaint[];
  /**
   * each house's front-door roll by index, from where it stood when first drawn: a house moved in the builder keeps its
   * door's place and colour instead of rolling a new one at every step
   */
  private readonly doorRollByIndex: number[];
  /** the key of the chunk each house is drawn in, by its index */
  readonly chunkByIndex: string[] = [];
  /** a chunk's objects in the scene: a redraw replaces them, so one that is the same object as before wasn't redrawn */
  readonly meshesByChunk = new Map<string, THREE.Object3D[]>();
  /** each chunk's windows as records for WindowFrames (render/window-frames.ts); `frames` holds all of them */
  readonly framesByChunk = new Map<string, number[]>();
  private readonly indicesByChunk = new Map<string, number[]>(); // in data order
  private readonly drawn: HouseLook[]; // what each house was last drawn from, by index
  private readonly draw: ReturnType<typeof houseDrawing>;
  private readonly windowFramesM: number;
  private near: WindowFrames | null = null;

  /** `keys` are the buildings' edit keys by index (world/edits.ts); only those from `baseCount` on are read. */
  constructor(
    private readonly scene: THREE.Scene,
    buildings: readonly Building[],
    keys: readonly string[],
    heightfield: Heightfield,
    { rnd, pick, baseCount, ...drawOptions }: HouseMeshOptions,
  ) {
    this.windowFramesM = drawOptions.windowFramesM ?? 0;
    this.paintByIndex = buildings.map(
      (b, i) =>
        fixedPaint(b) ??
        (i >= baseCount
          ? hashedPaint(b, keys[i])
          : {
              wall: pick(polygonArea(b.p) > TIMBER_MAX_M2 ? BIG_WALLS : HOUSE_WALLS),
              roof: rnd() < ROOF_DARK_SHARE ? ROOF_DARK : ROOF_TILE,
            }),
    );
    // houseDrawing reads the colours from this very array, so a house added later can have its entry pushed
    this.doorRollByIndex = buildings.map(homeDoorRoll);
    this.draw = houseDrawing(heightfield, this.paintByIndex, this.doorRollByIndex, drawOptions);
    this.drawn = buildings.map(lookOf);
    buildings.forEach((b, i) => {
      this.join(i, chunkOf(b));
    });
    for (const key of this.indicesByChunk.keys()) this.redraw(buildings, key, true);
    drawOptions.litWindows?.finish(scene);
    if (this.windowFramesM) this.refillFrames();
  }

  /** The window frames for the whole world, to `update` with the camera's position; null without any. A redraw replaces it. */
  get frames() {
    return this.near;
  }

  /**
   * Redraws the chunks that the changed houses leave and enter, each once, from the colours stored at load: a house
   * with the same footprint, height, ridge and colour as when it was last drawn is left alone. A house the list now has
   * beyond those drawn is a new one, and a shorter list takes the houses past its end away: the builder's added houses
   * are the tail of the list, so a discarded one is always at the end. Returns the indices of the houses that changed,
   * not those taken away. Rolls nothing.
   */
  update(buildings: readonly Building[], keys: readonly string[]): number[] {
    const changed: number[] = [];
    const stale = new Set<string>();
    for (let i = buildings.length; i < this.drawn.length; i++) {
      const list = this.indicesByChunk.get(this.chunkByIndex[i]) ?? [];
      list.splice(list.indexOf(i), 1);
      stale.add(this.chunkByIndex[i]);
    }
    this.drawn.length = Math.min(this.drawn.length, buildings.length);
    this.paintByIndex.length = this.doorRollByIndex.length = this.chunkByIndex.length = this.drawn.length;
    buildings.forEach((b, i) => {
      const was = this.drawn[i];
      if (was && sameLook(was, b)) return;
      changed.push(i);
      if (was) stale.add(this.chunkByIndex[i]);
      else {
        this.paintByIndex[i] = fixedPaint(b) ?? hashedPaint(b, keys[i]);
        this.doorRollByIndex[i] = homeDoorRoll(b);
      }
      const key = chunkOf(b);
      if (this.chunkByIndex[i] !== key) this.join(i, key);
      stale.add(key);
      this.drawn[i] = lookOf(b);
    });
    for (const key of stale) this.redraw(buildings, key);
    if (this.windowFramesM && stale.size) this.refillFrames();
    return changed;
  }

  // puts house `index` in the chunk `key`, and takes it out of the one it was in
  private join(index: number, key: string) {
    const was = this.chunkByIndex[index];
    if (was !== undefined) {
      const list = this.indicesByChunk.get(was) ?? [];
      list.splice(list.indexOf(index), 1);
    }
    const list = this.indicesByChunk.get(key) ?? [];
    const at = list.findIndex(i => i > index);
    list.splice(at < 0 ? list.length : at, 0, index);
    this.indicesByChunk.set(key, list);
    this.chunkByIndex[index] = key;
  }

  // replaces the chunk's objects with a fresh draw of the houses now in it; `lights` adds their lit windows, at load only
  private redraw(buildings: readonly Building[], key: string, lights = false) {
    for (const object of this.meshesByChunk.get(key) ?? []) {
      this.scene.remove(object);
      // a mesh's geometry, and its ink lines' (children made by the toon style); the materials are shared
      object.traverse(o => (o as THREE.Mesh).geometry?.dispose());
    }
    const indices = this.indicesByChunk.get(key) ?? [];
    if (!indices.length) {
      this.meshesByChunk.delete(key);
      this.framesByChunk.delete(key);
      return;
    }
    const { objects, frames } = this.draw(buildings, indices, lights);
    this.scene.add(...objects);
    this.meshesByChunk.set(key, objects);
    this.framesByChunk.set(key, frames);
  }

  // WindowFrames sorts its windows once, when it's made, so a change gets a new one over every chunk's windows, filled
  // round the same spot as the old: the frame loop may not update it soon (it doesn't while the builder has the camera)
  private refillFrames() {
    const at = this.near?.filledAt;
    if (this.near) {
      this.scene.remove(this.near.mesh);
      this.near.mesh.geometry.dispose();
      this.near.mesh.dispose();
      (this.near.mesh.material as THREE.Material).dispose();
    }
    const all = [...this.framesByChunk.values()].flat();
    this.near = all.length
      ? new WindowFrames(this.scene, new Float32Array(all), { radiusM: this.windowFramesM })
      : null;
    if (at) this.near?.update(at.x, at.z);
  }
}
