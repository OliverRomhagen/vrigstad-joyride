// Nya Gondola, the pizzeria by the main road (#133), drawn once at load where world/pizzeria.ts puts it: the frames of
// its windows, side lights and door in the low red front (render/landmarks-civic.ts cuts the holes), the glass, and
// the room behind them with its counter, brick oven, tables, booth, drinks fridge, the arcade cabinet and the gaming
// machine, in the game's blocky style, the outside's navy, red and brown brought in. A few meshes, one per material; no
// lights of its own (each light would rebuild every lit material on WebGPU), only lamps, embers and screens that glow as
// it gets dark. The room shows only when the camera is near; from further off its windows are panes as the other shops' are.
// Everything printed (the mural, the menu, the machines' screens and headers, the cabinet's side art, the checked cloths)
// is painted once on one canvas and drawn as panes in one material, outside the inked group, as the salon's glass is.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  PIZZERIA_DOOR,
  PIZZERIA_DOOR_LEAF,
  PIZZERIA_FURNITURE,
  PIZZERIA_SIDE_LIGHT_HEAD_M,
  PIZZERIA_SIDE_LIGHTS,
  PIZZERIA_SIZE,
  PIZZERIA_STEP_DOWN_M,
  PIZZERIA_WINDOW_HEAD_OVER_BASE_M,
  PIZZERIA_WINDOW_SILL_OVER_BASE_M,
  PIZZERIA_WINDOWS,
} from '#world/pizzeria';
import type { Room } from '#world/rooms';
import { col } from '#world/three-legacy';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { cellsAround } from './landmark-kit';
import { boxGeo, mergeGeo, paintMat } from './models';
import {
  type Box,
  drawInRoomLight,
  hangLeaf,
  leafBoxes,
  leafGlassPane,
  pane,
  ROOM_GLOW,
  ROOM_GLOW_DAY,
  ROOM_GLOW_NIGHT,
  ROOM_LAMP_OFF,
  ROOM_LAMP_OFF_NIGHT_K,
  ROOM_UNLIT_NIGHT_K,
  roomFrame,
  span,
  swingLeaf,
} from './room-kit';
import { INK_CREASE_DEG } from './toon-style';
import { WINDOW_GLASS } from './window-frames';

/** the room shows once the camera comes inside this distance of its middle (m), and goes past HIDE_M */
const SHOW_M = 40,
  HIDE_M = 45;
/** where the house's wall to the car park stands in the room's frame (m, v): the front wall's outer face */
const FACADE_V_M = -0.2;
/** how far in from the façade the room's own walls and ceiling start (m): hidden behind the house's wall from outside */
const INNER_FROM_V_M = FACADE_V_M + 0.02;
/** the printed canvas's side (px): one texture for everything printed in the room */
const PRINT_PX = 1024;

// the room's paints (sRGB)
const WALL = '#efe3cc',
  PANEL = '#6a4530',
  TRIM = '#4a3226',
  CEILING = '#f3ead9',
  TILE_A = '#b8674b',
  TILE_B = '#a4573f',
  COUNTER = '#5b4337',
  RED = '#8e3b35',
  LAMINATE = '#e8e1d3',
  CLOTH = '#b8372f',
  BRICK = '#9a4a33',
  OVEN_TILE = '#f1ece3',
  MOUTH = '#1d1512',
  FLUE = '#6f7577',
  NAVY = '#27324a',
  CARDBOARD = '#e9dcc0',
  FRIDGE = '#f1f1ee',
  DARK = '#2a2c2e',
  BLACK = '#0e0e12',
  POLICE_BLUE = '#1f3f8f',
  TOPPER_RED = '#b3161f',
  POT = '#b2603c',
  SOIL = '#3a2a1e',
  TRUNK = '#7a5a3a',
  FRONDS = ['#3f7a35', '#4f8f3f'],
  FRAME = '#33302d',
  DOOR = '#5b4337',
  STEP = '#8d8f8b',
  CHROME = '#c9ced2',
  LIT_PANE = '#ffd9a0';
/** how bright the unlit embers, cans and buttons are while it is shut, by day (linear colour scale; the open room's is 0.85) */
const SHUT_SHINE = 0.6;
// what glows (sRGB): embers, the fridge's header and cans, the machines' buttons
const EMBER = '#ff7a2a',
  FRIDGE_HEADER = '#c8362d',
  CANS = ['#d23a2e', '#f08a24', '#3f9a4a', '#8a5a2b'],
  BUTTON_YELLOW = '#ffd23a',
  BUTTON_RED = '#e0362c';

/** The parts of the printed canvas (px: x, y from the top, width, height), each drawn on its own panes, each the shape of
 * its pane, with a gutter between them so the mipmaps of one don't bleed into the next. */
const PRINT = {
  mural: [0, 0, 1024, 472],
  menu: [0, 480, 504, 208],
  marquee: [512, 480, 376, 110],
  slotsHeader: [512, 598, 376, 220],
  arcadeSide: [896, 480, 128, 268],
  arcadeScreen: [0, 696, 248, 192],
  slotsScreen: [256, 696, 240, 192],
  cloth: [0, 896, 128, 128],
} as const;
/** A part of the printed canvas: x, y from the top, width, height (px). */
type PrintRect = readonly [number, number, number, number];

/** Which way a printed pane faces, in the room's frame. */
const Facing = { BACK: 'back', UP: 'up', MINUS_U: 'minus-u', PLUS_U: 'plus-u' } as const;
type Facing = (typeof Facing)[keyof typeof Facing];

/** What the pizzeria's meshes read from the rest of the game. */
export interface PizzeriaMeshDeps {
  scene: THREE.Scene;
  /** the sky's fill light (render/stage.ts), raised for the draw while the camera is in the room (lit) */
  hemi: THREE.HemisphereLight;
  room: Room;
  /** the low front's base (m, the terrain's heights), which its windows count from (world/pizzeria.ts pizzeriaFrontBase) */
  frontBase: number;
  /** how dark it is outside, 0 by day to 1 at night (main.ts's `dark`) */
  nightLevel(): number;
  /** how far the door is open, 0 shut to 1 (src/game/shop-door.ts) */
  doorOpen(): number;
  /** the pizzeria keeps its hours now, its lamps on (PIZZERIA_HOURS) */
  lightsOn(): boolean;
  /** where the printed canvas is made: none in a unit test, where the panes take a plain colour */
  doc?: Document;
}

/** The pizzeria's meshes; `update` shows the room and the glow for where the camera is. */
export class PizzeriaMeshes {
  private readonly inside = new THREE.Group(); // the room, near
  private readonly far: THREE.Mesh; // the windows' and doorway's panes, from far off
  private readonly front: THREE.Mesh; // the frames and the step, seen from anywhere
  private readonly leaf: THREE.Group; // the door's leaf at its hinge, with the room
  private readonly printed: THREE.Mesh; // the screens, the header and the marquee, dark while it is shut
  private readonly middle: THREE.Vector3;
  private readonly glowMat: THREE.MeshLambertMaterial;
  private readonly lampMat = new THREE.MeshBasicMaterial({ color: col(ROOM_GLOW) });
  private readonly shineMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly printMat: THREE.MeshBasicMaterial; // what glows: the screens, the header and the marquee
  private readonly matteMat: THREE.MeshLambertMaterial; // what doesn't: the mural, the menu, the cloths, the side art
  private readonly farMat = new THREE.MeshBasicMaterial({ color: col(WINDOW_GLASS), side: THREE.DoubleSide });
  private readonly g: PizzeriaMeshDeps;
  private readonly glow = col(ROOM_GLOW);
  private readonly glass = col(WINDOW_GLASS);
  private readonly litPane = col(LIT_PANE);
  private readonly lampOff = col(ROOM_LAMP_OFF);
  /** the room shows: the camera came inside SHOW_M and hasn't gone past HIDE_M */
  private near = false;
  /** the camera is in the room this frame */
  private within = false;
  /** the frames left before the room stops being drawn wherever the camera is: the first draws it once, so WebGPU
   * builds its pipelines while the game loads, not the first time you walk in (as the salon's) */
  private warmFrames = 1;
  /** the meshes the pizzeria made, whose geometries and materials dispose() frees */
  private readonly owned: THREE.Mesh[] = [];

  constructor(g: PizzeriaMeshDeps) {
    this.g = g;
    const { room, scene } = g,
      frame = roomFrame(room),
      openings = frontOpenings(g.frontBase - room.floorY);
    this.middle = new THREE.Vector3(PIZZERIA_SIZE.widthM / 2, 1.4, PIZZERIA_SIZE.depthM / 2).applyMatrix4(frame);
    const place = (geo: THREE.BufferGeometry) => geo.applyMatrix4(frame);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, ink = true) => {
      if (ink) bakeInkEdges(geo, INK_CREASE_DEG); // while loading: left to the first frame it shows, it is a hitch
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      this.owned.push(m);
      return m;
    };
    this.glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col(ROOM_GLOW) });
    const canvas = g.doc ? printCanvas(g.doc) : null;
    if (canvas) {
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: read as linear it would show paler than painted
      map.anisotropy = 4;
      this.printMat = new THREE.MeshBasicMaterial({ map });
      this.matteMat = new THREE.MeshLambertMaterial({ map });
    } else {
      this.printMat = new THREE.MeshBasicMaterial({ color: col(WALL) });
      this.matteMat = new THREE.MeshLambertMaterial({ color: col(WALL) });
    }
    // named so the cel-shaded style gives it the metal's ramp (toon-style.ts finishOf), not flat paint
    const chromeMat = new THREE.MeshPhongMaterial({
        name: 'chrome',
        vertexColors: true,
        shininess: 80,
        specular: col('#888888'),
      }),
      glassMat = new THREE.MeshBasicMaterial({
        color: col('#b9d4de'),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

    // the front: the frames and the step, outside and in, seen from anywhere
    const front = mesh(place(boxGeo(frontBoxes(openings))), paintMat);
    front.castShadow = true;
    front.userData[INK_FLAG] = true;
    scene.add(front);
    this.front = front;
    this.far = mesh(
      place(mergeGeo(openings.map(o => [pane(o.u0, o.u1, o.y0, o.y1, FACADE_V_M - 0.03)]))),
      this.farMat,
      false,
    );
    this.far.receiveShadow = false;
    scene.add(this.far);

    // the room: its shell and what stands in it, glowing a little; the round parts (shades, pedestals) and the chrome apart
    const rest = mesh(place(boxGeo(roomBoxes(openings))), this.glowMat),
      rounds = mesh(place(mergeGeo(roundParts())), this.glowMat),
      chrome = mesh(place(mergeGeo(chromeParts())), chromeMat),
      lamps = mesh(place(boxGeo(lampBoxes())), this.lampMat, false),
      shine = mesh(place(boxGeo(shineBoxes())), this.shineMat, false),
      // three's own merge, which keeps the panes' uv: mergeGeo keeps only positions, normals and colours
      printed = mesh(place(mergeGeometries(printedPanes(true))!), this.printMat, false),
      matte = mesh(place(mergeGeometries(printedPanes(false))!), this.matteMat, false),
      glass = mesh(place(mergeGeo(glassPanes(openings).map(p => [p]))), glassMat, false);
    glass.renderOrder = 1;
    // casts shadow and is never seen, as the salon's: everything inside is in its shade, the same shade everywhere
    const shade = mesh(
      place(
        boxGeo([
          span(
            -0.1,
            PIZZERIA_SIZE.widthM + 0.1,
            -0.05,
            PIZZERIA_SIZE.ceilingM + 0.06,
            0.02,
            PIZZERIA_SIZE.depthM + 0.1,
            WALL,
          ),
        ]),
      ),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide }),
      false,
    );
    shade.castShadow = true;
    shade.receiveShadow = false;
    const inked = new THREE.Group();
    inked.userData[INK_FLAG] = true;
    inked.add(rest, rounds, chrome);
    this.inside.add(inked, lamps, shine, printed, matte, glass, shade);
    this.printed = printed;
    // the door's glazed leaf on its hinge, with the room, near: from further off the doorway's pane hides it
    const leafGlass = mesh(leafGlassPane(PIZZERIA_DOOR_LEAF, PIZZERIA_DOOR.headM), glassMat, false);
    leafGlass.receiveShadow = false; // it stands in the room's shade box
    leafGlass.renderOrder = 1;
    this.leaf = hangLeaf(
      this.inside,
      frame,
      PIZZERIA_DOOR_LEAF,
      mesh(boxGeo(leafBoxes(PIZZERIA_DOOR_LEAF, PIZZERIA_DOOR.headM, DOOR, CHROME)), paintMat),
      leafGlass,
    );
    scene.add(this.inside);
  }

  /** Once a frame: the room near the camera, and the glow for the hour. `cameraInside`: the camera is in this room. */
  update(camera: THREE.Vector3, cameraInside: boolean) {
    const dark = this.g.nightLevel(),
      warm = this.warmFrames > 0;
    this.near = camera.distanceTo(this.middle) < (this.near ? HIDE_M : SHOW_M);
    this.within = this.near && cameraInside;
    const near = this.near || warm;
    this.inside.visible = near;
    this.far.visible = !near;
    // shut, its lamps are out, the oven and the fridge are cold and the machines' screens dark, as the salon's lamps
    const on = this.g.lightsOn();
    this.glowMat.emissive.copy(this.glow).multiplyScalar(on ? ROOM_GLOW_DAY + ROOM_GLOW_NIGHT * dark : 0);
    this.glowMat.color.setScalar(on ? 1 : 1 - ROOM_UNLIT_NIGHT_K * dark); // times the paint's vertex colours
    if (on) this.lampMat.color.copy(this.glow).multiplyScalar(0.8 + 0.2 * dark);
    else this.lampMat.color.copy(this.lampOff).multiplyScalar(1 - ROOM_LAMP_OFF_NIGHT_K * dark);
    // the embers, the cans and the buttons: drawn unlit, so shut they are dimmed below the open room's by day, and darken
    // with the walls at night
    this.shineMat.color.setScalar(on ? 0.85 + 0.15 * dark : SHUT_SHINE * (1 - ROOM_UNLIT_NIGHT_K * dark));
    if (this.printMat.map) this.printMat.color.setScalar(0.85 + 0.15 * dark);
    // shut, the screens are off: each stands in front of its black bezel, so hiding it shows that (but for the load's
    // first frame, which builds its pipeline)
    this.printed.visible = on || warm;
    if (this.matteMat.map) this.matteMat.color.setScalar(on ? 1 : 1 - ROOM_UNLIT_NIGHT_K * dark); // the mural, menu, cloths: as the walls
    this.farMat.color.copy(this.glass).lerp(this.litPane, on ? dark : 0);
    swingLeaf(this.leaf, this.g.doorOpen());
    this.cullAll(!warm);
    if (warm) this.warmFrames--;
  }

  /** Frustum culling on the room's meshes, or off for the warm-up frame. */
  private cullAll(on: boolean) {
    if (this.front.frustumCulled === on) return;
    for (const group of [this.inside, this.front])
      group.traverse(o => {
        o.frustumCulled = on;
      });
  }

  /** Draws with `draw`, in the room's light while the camera is in the room (room-kit.ts drawInRoomLight). */
  lit(draw: () => void) {
    if (!this.within || !this.g.lightsOn()) return draw();
    drawInRoomLight(this.g.hemi, this.g.nightLevel(), draw);
  }

  /** Takes the pizzeria out of the scene and frees what it made, each geometry and material once; the front's paint is
   * another module's. */
  dispose() {
    for (const o of [this.inside, this.front, this.far]) o.removeFromParent();
    const geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    for (const m of this.owned) {
      geometries.add(m.geometry);
      if (m.material !== paintMat) materials.add(m.material as THREE.Material);
    }
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    this.printMat.map?.dispose();
    this.owned.length = 0;
  }
}

/** A hole in the front, in the room's frame (m along it, and over the floor), and how it's framed. */
interface Opening {
  u0: number;
  u1: number;
  y0: number;
  y1: number;
  isDoor: boolean;
}

// the front's windows, side lights and door, with the windows' sill and head over the floor: where the house draws its
// other windows, `baseOverFloorM` over the floor
function frontOpenings(baseOverFloorM: number): Opening[] {
  return [
    ...PIZZERIA_WINDOWS.map(w => ({
      u0: w.fromM,
      u1: w.toM,
      y0: baseOverFloorM + PIZZERIA_WINDOW_SILL_OVER_BASE_M,
      y1: baseOverFloorM + PIZZERIA_WINDOW_HEAD_OVER_BASE_M,
      isDoor: false,
    })),
    ...PIZZERIA_SIDE_LIGHTS.map(w => ({
      u0: w.fromM,
      u1: w.toM,
      y0: 0,
      y1: PIZZERIA_SIDE_LIGHT_HEAD_M,
      isDoor: false,
    })),
    { u0: PIZZERIA_DOOR.fromM, u1: PIZZERIA_DOOR.toM, y0: 0, y1: PIZZERIA_DOOR.headM, isDoor: true },
  ];
}

// the windows' and side lights' frames, the door's frame and the step up to it
function frontBoxes(openings: readonly Opening[]): Box[] {
  const out = FACADE_V_M - 0.08,
    inn = 0.03,
    boxes: Box[] = [];
  // the door has no jambs of its own: the side lights' stand either side of it, and its head runs between them
  for (const { u0, u1, y0, y1, isDoor } of openings) {
    if (isDoor) {
      boxes.push(span(u0 + 0.01, u1 - 0.06, y1, y1 + 0.06, out, inn, DOOR));
      continue;
    }
    const k = y0 > 0 ? FRAME : DOOR; // the side lights, from the floor, in the door's brown
    if (y0 > 0) boxes.push(span(u0 - 0.06, u1 + 0.06, y0 - 0.06, y0, out - 0.06, inn, k)); // the sill
    boxes.push(
      span(u0 - 0.06, u1 + 0.06, y1, y1 + 0.06, out, inn, k),
      span(u0 - 0.06, u0, y0, y1, out, inn, k),
      span(u1, u1 + 0.06, y0, y1, out, inn, k),
    );
  }
  const { fromM: d0, toM: d1 } = PIZZERIA_DOOR;
  boxes.push(span(d0, d1, -PIZZERIA_STEP_DOWN_M, 0, FACADE_V_M - 0.45, inn, STEP));
  return boxes;
}

// the front's inner side round its openings, as cells of a grid cut at every opening's edges
function frontInner(openings: readonly Opening[]): Box[] {
  const { widthM: w, ceilingM: h } = PIZZERIA_SIZE,
    framed = openings.map(o => ({
      s0: o.u0 - 0.06,
      s1: o.u1 + 0.06,
      y0: o.y0 - (o.isDoor ? 0 : 0.06),
      y1: o.y1 + 0.06,
    }));
  return cellsAround(-0.2, w + 0.2, 0, h, framed).map(([a, b, c, d]) => span(a, b, c, d, INNER_FROM_V_M, 0, WALL));
}

// the room's floor, walls, ceiling and what stands in it
function roomBoxes(openings: readonly Opening[]): Box[] {
  const { widthM: w, depthM: d, ceilingM: h } = PIZZERIA_SIZE,
    F = PIZZERIA_FURNITURE,
    boxes: Box[] = [];
  // a floor of terracotta tiles a metre square, by turns
  for (let u = 0; u < w; u++)
    for (let v = 0; v < Math.ceil(d); v++)
      boxes.push(span(u, u + 1, -0.04, 0, v, Math.min(v + 1, d), (u + v) % 2 ? TILE_B : TILE_A));
  boxes.push(
    span(-0.2, 0, 0, h, INNER_FROM_V_M, d, WALL),
    span(w, w + 0.2, 0, h, INNER_FROM_V_M, d, WALL),
    span(-0.2, w + 0.2, 0, h, d, d + 0.2, WALL),
    span(-0.2, w + 0.2, h, h + 0.08, INNER_FROM_V_M, d + 0.2, CEILING),
    ...frontInner(openings),
    // the wood panelling to a metre up the side and back walls, with its trim
    span(0, 0.02, 0, 1, 0, d, PANEL),
    span(w - 0.02, w, 0, 1, 0, d, PANEL),
    span(0, w, 0, 1, d - 0.02, d, PANEL),
    span(0, 0.035, 1, 1.04, 0, d, TRIM),
    span(w - 0.035, w, 1, 1.04, 0, d, TRIM),
    span(0, w, 1, 1.04, d - 0.035, d, TRIM),
  );
  // the counter, its red band to the room, the till and a tower of pizza boxes
  const c = F.counter;
  boxes.push(
    span(c.u0, c.u1, 0, c.hM - 0.05, c.v0, c.v1, COUNTER),
    span(c.u0 - 0.05, c.u1 + 0.05, c.hM - 0.05, c.hM, c.v0 - 0.05, c.v1 + 0.05, LAMINATE),
    span(c.u0 - 0.02, c.u0, 0.72, 0.87, c.v0, c.v1, RED),
    span(c.u0 + 0.12, c.u0 + 0.44, c.hM, c.hM + 0.16, 1.85, 2.15, DARK),
    span(c.u0 + 0.36, c.u0 + 0.4, c.hM + 0.16, c.hM + 0.38, 1.9, 2.1, DARK),
    span(c.u0 + 0.08, c.u0 + 0.48, c.hM, c.hM + 0.35, 4.4, 4.8, CARDBOARD),
    span(c.u0 + 0.08, c.u0 + 0.48, c.hM + 0.35, c.hM + 0.37, 4.4, 4.8, CLOTH),
  );
  // the brick oven, its white tiles, its arched mouth to the counter and its flue to the ceiling
  const o = F.oven,
    om = (o.v0 + o.v1) / 2;
  boxes.push(
    span(o.u0, o.u1, 0, o.hM, o.v0, o.v1, BRICK),
    span(o.u0 - 0.04, o.u0, 0.1, o.hM - 0.1, o.v0 + 0.1, o.v1 - 0.1, OVEN_TILE),
    span(o.u0 - 0.06, o.u0 - 0.04, 0.8, 1.15, om - 0.3, om + 0.3, MOUTH),
    span(o.u0 - 0.06, o.u0 - 0.04, 1.15, 1.23, om - 0.2, om + 0.2, MOUTH),
    span(o.u1 - 0.65, o.u1 - 0.3, o.hM, h, om - 0.18, om + 0.18, FLUE),
  );
  // the menu board's frame over the baker's side, on the north wall
  boxes.push(span(w - 0.04, w, 1.65, 2.55, 0.35, 2.35, NAVY));
  // the prep bench, and the dough tubs on it
  const b = F.bench;
  boxes.push(
    span(b.u0, b.u1, 0, b.hM - 0.05, b.v0, b.v1, OVEN_TILE),
    span(b.u0, b.u1, b.hM - 0.05, b.hM, b.v0 - 0.03, b.v1, LAMINATE),
    span(b.u0 + 0.3, b.u0 + 0.7, b.hM, b.hM + 0.18, b.v0 + 0.1, b.v1 - 0.1, FRIDGE),
    span(b.u0 + 0.9, b.u0 + 1.3, b.hM, b.hM + 0.18, b.v0 + 0.1, b.v1 - 0.1, FRIDGE),
  );
  // the drinks fridge's body, its glass to the room
  const f = F.fridge;
  boxes.push(
    // its body behind the shelves, and round them a hollow the cans stand in behind the glass
    span(f.u0 + 0.25, f.u1, 0, f.hM, f.v0, f.v1, FRIDGE),
    span(f.u0, f.u0 + 0.25, 0, 0.2, f.v0, f.v1, FRIDGE),
    span(f.u0, f.u0 + 0.25, 1.8, f.hM, f.v0, f.v1, FRIDGE),
    span(f.u0, f.u0 + 0.25, 0.2, 1.8, f.v0, f.v0 + 0.04, FRIDGE),
    span(f.u0, f.u0 + 0.25, 0.2, 1.8, f.v1 - 0.04, f.v1, FRIDGE),
  );
  // the tables, each for two: two under the windows, a chair at each end, and two in the middle, a chair to the door
  // and one to the booth
  for (const t of [F.windowTableA, F.windowTableB]) {
    const mu = (t.u0 + t.u1) / 2;
    boxes.push(...table(mu, (t.v0 + t.v1) / 2), ...chair(t.u0 + 0.41, 0.55, -1, 0), ...chair(t.u1 - 0.41, 0.55, 1, 0));
  }
  for (const t of [F.tableA, F.tableB]) {
    const mu = (t.u0 + t.u1) / 2,
      mv = (t.v0 + t.v1) / 2;
    boxes.push(...table(mu, mv), ...chair(mu, t.v0 + 0.21, 0, -1), ...chair(mu, t.v1 - 0.21, 0, 1));
  }
  // the booth: a red bench with a high back against the back wall, and its two tables
  const bo = F.booth;
  boxes.push(
    span(bo.u0, bo.u1, 0, 0.42, d - 0.5, d - 0.1, TRIM),
    span(bo.u0, bo.u1, 0.42, 0.5, d - 0.55, d - 0.1, RED),
    span(bo.u0, bo.u1, 0.42, bo.hM, d - 0.12, d, COUNTER),
    span(bo.u0, bo.u1, bo.hM, bo.hM + 0.04, d - 0.14, d, TRIM),
    ...boothTables().flatMap(([u, v]) => table(u, v, 0.32)),
  );
  // the coat stand's foot
  boxes.push(
    span(F.coatStand.u0 + 0.05, F.coatStand.u1 - 0.05, 0, 0.04, F.coatStand.v0 + 0.05, F.coatStand.v1 - 0.05, TRIM),
  );
  boxes.push(...SLOTS.flatMap(slotsBoxes), ...arcadeBoxes());
  return boxes;
}

/** the booth's two small tables, by their middles (m, u and v) */
const boothTables = (): [number, number][] => {
  const bo = PIZZERIA_FURNITURE.booth;
  return [
    [bo.u0 + (bo.u1 - bo.u0) * 0.27, bo.v0 + 0.3],
    [bo.u0 + (bo.u1 - bo.u0) * 0.73, bo.v0 + 0.3],
  ];
};
/** a table's middles (m, u and v) and half its side: the window and middle tables, then the booth's */
const allTables = (): [number, number, number][] => {
  const F = PIZZERIA_FURNITURE;
  return [
    ...[F.windowTableA, F.windowTableB, F.tableA, F.tableB].map(
      t => [(t.u0 + t.u1) / 2, (t.v0 + t.v1) / 2, 0.4] as [number, number, number],
    ),
    ...boothTables().map(([u, v]) => [u, v, 0.32] as [number, number, number]),
  ];
};
const CLOTH_Y_M = 0.74;

// a table's cloth, hanging a little over its edges, `half` m from its middle each way
function table(u: number, v: number, half = 0.4): Box[] {
  return [span(u - half - 0.02, u + half + 0.02, CLOTH_Y_M - 0.12, CLOTH_Y_M, v - half - 0.02, v + half + 0.02, CLOTH)];
}

// a chair at (u, v), its back away from its table along (du, dv): a red seat on two side slabs, and a dark back
function chair(u: number, v: number, du: number, dv: number): Box[] {
  const r = 0.21,
    seat = span(u - r, u + r, 0.44, 0.49, v - r, v + r, RED);
  if (du !== 0) {
    const bu = u + du * r;
    return [
      seat,
      span(bu - 0.03, bu + 0.03, 0.49, 0.95, v - r, v + r, TRIM),
      span(u - r, u + r, 0, 0.44, v - r, v - r + 0.04, TRIM),
      span(u - r, u + r, 0, 0.44, v + r - 0.04, v + r, TRIM),
    ];
  }
  const bv = v + dv * r;
  return [
    seat,
    span(u - r, u + r, 0.49, 0.95, bv - 0.03, bv + 0.03, TRIM),
    span(u - r, u - r + 0.04, 0, 0.44, v - r, v + r, TRIM),
    span(u + r - 0.04, u + r, 0, 0.44, v - r, v + r, TRIM),
  ];
}

// Janne Vegas: a restaurant gaming terminal of the kind Swedish pizzerias had from the late 90s, black with silver edges
// and a silver band under its lit red name topper, a black bezel round its touch screen, a sloped button ledge and a
// payout tray; its buttons glow (shineBoxes), its topper and screen are printed (printedPanes)
function slotsBoxes(s: Slots): Box[] {
  const face = s.v0;
  return [
    span(s.u0, s.u1, 0, s.hM - 0.35, face, s.v1, BLACK),
    span(s.u0, s.u1, s.hM - 0.35, s.hM, face + 0.05, s.v1, TOPPER_RED),
    span(s.u0, s.u1, s.hM - 0.38, s.hM - 0.35, face - 0.01, s.v1, CHROME),
    span(s.u0, s.u0 + 0.03, 0, s.hM - 0.35, face - 0.02, face + 0.02, CHROME),
    span(s.u1 - 0.03, s.u1, 0, s.hM - 0.35, face - 0.02, face + 0.02, CHROME),
    // the bezel: a frame round the screen, which sits back inside it, behind the glass, as a tube's face does
    span(s.u0 + 0.04, s.u0 + 0.07, 1.0, 1.46, face - 0.03, face, BLACK),
    span(s.u1 - 0.07, s.u1 - 0.04, 1.0, 1.46, face - 0.03, face, BLACK),
    span(s.u0 + 0.07, s.u1 - 0.07, 1.43, 1.46, face - 0.03, face, BLACK),
    span(s.u0 + 0.07, s.u1 - 0.07, 1.0, 1.03, face - 0.03, face, BLACK),
    span(s.u0 + 0.03, s.u1 - 0.03, 0.9, 0.98, face - 0.15, face, BLACK),
    span(s.u0 + 0.12, s.u1 - 0.12, 0.3, 0.4, face - 0.14, face, CHROME),
    span(s.u1 - 0.14, s.u1 - 0.06, 0.7, 0.82, face - 0.005, face, CHROME), // the coin slot's plate, under the ledge
  ];
}

// Polisjakt: a police-blue cabinet, its lower front stepped out under a black control ledge, a black bezel round its
// screen and a lit marquee on top; its side art, marquee and screen are printed, its buttons glow
function arcadeBoxes(): Box[] {
  const a = PIZZERIA_FURNITURE.arcade,
    back = a.v0 + 0.3;
  return [
    span(a.u0, a.u1, 0, a.hM, back, a.v1, POLICE_BLUE),
    span(a.u0, a.u1, 0, 0.95, a.v0 + 0.15, back, POLICE_BLUE),
    span(a.u0, a.u1, 0.95, 1.02, a.v0, back, BLACK),
    span(a.u0 + 0.05, a.u1 - 0.05, 1.1, 1.55, back - 0.03, back, BLACK),
    span(a.u0, a.u1, 1.55, a.hM, back - 0.1, back, BLACK),
  ];
}

/** the two gaming machines, drawn alike */
type Slots = {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  readonly hM: number;
};
const SLOTS: readonly Slots[] = [PIZZERIA_FURNITURE.slotsA, PIZZERIA_FURNITURE.slotsB];
/** the palm's fronds: how many, and how long each half of one is (m), the inner half rising, the outer drooping */
// short enough that no frond reaches the walls round the corner or the Janne Vegas beside it: about 0.24 m out from
// the trunk, where the back wall is 0.26 m off, the side wall 0.3 m and the machine 0.35 m. Ten of them, narrow, so it
// still reads as a palm at that size
const FRONDS_N = 10,
  FROND_IN_M = 0.14,
  FROND_OUT_M = 0.15;

// the pendant shades over the tables, closed under so the ceiling doesn't show through, their lamps just below, the reds
// of the joystick's ball, and the palm, as rounds
function roundParts() {
  const parts: [THREE.BufferGeometry, string][] = [...palmParts()];
  for (const [u, v] of allTables())
    parts.push([new THREE.CylinderGeometry(0.12, 0.22, 0.2, 14).translate(u, 2.1, v), RED]);
  const a = PIZZERIA_FURNITURE.arcade;
  parts.push([new THREE.SphereGeometry(0.035, 10, 8).translate(a.u0 + 0.22, 1.14, a.v0 + 0.15), BUTTON_RED]);
  return parts;
}

// the palm: a terracotta pot with its soil, a trunk in three rings narrowing up, and fronds that rise then droop
function palmParts(): [THREE.BufferGeometry, string][] {
  const p = PIZZERIA_FURNITURE.palm,
    u = (p.u0 + p.u1) / 2,
    v = (p.v0 + p.v1) / 2,
    r = (p.u1 - p.u0) / 2,
    parts: [THREE.BufferGeometry, string][] = [
      [new THREE.CylinderGeometry(r, r * 0.75, p.hM, 14).translate(u, p.hM / 2, v), POT],
      [new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.02, 14).translate(u, p.hM - 0.03, v), SOIL],
    ];
  let y = p.hM - 0.04;
  // a trunk to suit the short fronds: the crown at about 1.3 m, under the machine's topper
  for (const [r0, r1, h] of [
    [0.05, 0.042, 0.3],
    [0.042, 0.036, 0.3],
    [0.036, 0.03, 0.25],
  ] as const) {
    parts.push([new THREE.CylinderGeometry(r1, r0, h, 8).translate(u, y + h / 2, v), TRUNK]);
    y += h;
  }
  const rise = 0.35,
    droop = -0.75,
    tipX = FROND_IN_M * Math.cos(rise),
    tipY = FROND_IN_M * Math.sin(rise);
  for (let i = 0; i < FRONDS_N; i++) {
    const turn = (i / FRONDS_N) * Math.PI * 2 + (i % 2) * 0.2,
      k = FRONDS[i % 2];
    parts.push([
      new THREE.BoxGeometry(FROND_IN_M, 0.012, 0.09)
        .translate(FROND_IN_M / 2, 0, 0)
        .rotateZ(rise)
        .rotateY(turn)
        .translate(u, y, v),
      k,
    ]);
    parts.push([
      new THREE.BoxGeometry(FROND_OUT_M, 0.012, 0.07)
        .translate(FROND_OUT_M / 2, 0, 0)
        .rotateZ(droop)
        .translate(tipX, tipY, 0)
        .rotateY(turn)
        .translate(u, y, v),
      k,
    ]);
  }
  return parts;
}

// the tables' pedestals and feet, the pendants' cords, the coat stand's pole and hooks, the joystick's stick, in chrome
function chromeParts() {
  const parts: [THREE.BufferGeometry, string][] = [];
  const cyl = (r: number, y0: number, y1: number, u: number, v: number) =>
    parts.push([new THREE.CylinderGeometry(r, r, y1 - y0, 12).translate(u, (y0 + y1) / 2, v), CHROME]);
  const ceiling = PIZZERIA_SIZE.ceilingM;
  for (const [u, v] of allTables()) {
    cyl(0.22, 0, 0.03, u, v);
    cyl(0.04, 0.03, CLOTH_Y_M - 0.12, u, v);
    cyl(0.008, 2.2, ceiling, u, v);
  }
  const cs = PIZZERIA_FURNITURE.coatStand,
    cu = (cs.u0 + cs.u1) / 2,
    cv = (cs.v0 + cs.v1) / 2;
  cyl(0.02, 0.04, cs.hM, cu, cv);
  for (const [du, dv] of [
    [0.14, 0],
    [-0.14, 0],
    [0, 0.14],
    [0, -0.14],
  ] as const)
    parts.push([
      new THREE.BoxGeometry(0.16 + Math.abs(du), 0.02, 0.02 + Math.abs(dv)).translate(
        cu + du / 2,
        cs.hM - 0.12,
        cv + dv / 2,
      ),
      CHROME,
    ]);
  const a = PIZZERIA_FURNITURE.arcade;
  cyl(0.01, 1.02, 1.12, a.u0 + 0.22, a.v0 + 0.15);
  return parts;
}

// the lamps: under each pendant shade, and two flat ones over the baker's side
function lampBoxes(): Box[] {
  const h = PIZZERIA_SIZE.ceilingM;
  return [
    ...allTables().map(([u, v]) => span(u - 0.1, u + 0.1, 1.99, 2.01, v - 0.1, v + 0.1, ROOM_GLOW)),
    span(10, 11.2, h - 0.04, h, 1.2, 1.8, ROOM_GLOW),
    span(10, 11.2, h - 0.04, h, 4.0, 4.6, ROOM_GLOW),
  ];
}

// what glows in its own colour: the oven's embers, the fridge's header and its shelves of cans, the machines' buttons
function shineBoxes(): Box[] {
  const { oven: o, fridge: f, arcade: a } = PIZZERIA_FURNITURE,
    om = (o.v0 + o.v1) / 2,
    boxes: Box[] = [
      span(o.u0 - 0.065, o.u0 - 0.06, 0.8, 0.9, om - 0.27, om + 0.27, EMBER),
      span(f.u0 - 0.01, f.u0, 1.8, f.hM, f.v0, f.v1, FRIDGE_HEADER),
    ];
  CANS.forEach((k, i) => {
    const y = 0.35 + i * 0.38;
    boxes.push(span(f.u0 + 0.12, f.u0 + 0.2, y, y + 0.13, f.v0 + 0.06, f.v1 - 0.06, k));
  });
  for (const s of SLOTS) {
    const ledge = s.v0 - 0.1;
    for (let i = 0; i < 4; i++) {
      const u = s.u0 + 0.08 + i * 0.1;
      boxes.push(span(u, u + 0.07, 0.98, 1.0, ledge - 0.035, ledge + 0.035, BUTTON_YELLOW));
    }
    boxes.push(span(s.u1 - 0.14, s.u1 - 0.05, 0.98, 1.0, ledge - 0.035, ledge + 0.035, BUTTON_RED));
  }
  for (const [du, k] of [
    [0.42, BUTTON_YELLOW],
    [0.55, BUTTON_RED],
  ] as const)
    boxes.push(span(a.u0 + du, a.u0 + du + 0.06, 1.02, 1.04, a.v0 + 0.12, a.v0 + 0.18, k));
  return boxes;
}

// a pane for the part `rect` of the printed canvas, u0..u1 (or v0..v1, for a pane facing along u) by y0..y1, at `at`, facing `facing`
function printedPane(rect: PrintRect, a0: number, a1: number, y0: number, y1: number, at: number, facing: Facing) {
  const [x, y, w, h] = rect,
    geo = new THREE.PlaneGeometry(Math.abs(a1 - a0), Math.abs(y1 - y0)),
    uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + uv.getX(i) * w) / PRINT_PX, 1 - (y + (1 - uv.getY(i)) * h) / PRINT_PX);
  const ma = (a0 + a1) / 2,
    my = (y0 + y1) / 2;
  switch (facing) {
    case Facing.BACK: // on the back wall's side of a thing, facing the door (−v)
      return geo.rotateY(Math.PI).translate(ma, my, at);
    case Facing.MINUS_U: // facing −u, as from the north wall into the room; `a` along v
      return geo.rotateY(-Math.PI / 2).translate(at, my, ma);
    case Facing.PLUS_U: // facing +u; `a` along v
      return geo.rotateY(Math.PI / 2).translate(at, my, ma);
    case Facing.UP: // lying flat, `a` along u and y0..y1 along v
      return geo.rotateX(-Math.PI / 2).translate(ma, at, my);
  }
}

// the printed panes that glow (the machines' screens, header and marquee), or the ones that don't: the mural over the
// booth, the menu, the cloths, a cloth's a little in from its edges so the cloth's ink shows, and the cabinet's sides
function printedPanes(glowing: boolean): THREE.BufferGeometry[] {
  const { depthM: d, widthM: w } = PIZZERIA_SIZE,
    { arcade: a } = PIZZERIA_FURNITURE,
    back = a.v0 + 0.3;
  if (glowing)
    return [
      ...SLOTS.flatMap(s => [
        printedPane(PRINT.slotsHeader, s.u0 + 0.02, s.u1 - 0.02, s.hM - 0.33, s.hM - 0.02, s.v0 + 0.045, Facing.BACK),
        printedPane(PRINT.slotsScreen, s.u0 + 0.07, s.u1 - 0.07, 1.03, 1.43, s.v0 - 0.012, Facing.BACK),
      ]),
      printedPane(PRINT.marquee, a.u0 + 0.02, a.u1 - 0.02, 1.57, a.hM - 0.02, back - 0.105, Facing.BACK),
      printedPane(PRINT.arcadeScreen, a.u0 + 0.08, a.u1 - 0.08, 1.12, 1.53, back - 0.035, Facing.BACK),
    ];
  const panes = [
    printedPane(PRINT.mural, 4.0, 6.9, 1.2, 2.55, d - 0.025, Facing.BACK),
    printedPane(PRINT.menu, 0.4, 2.3, 1.7, 2.5, w - 0.045, Facing.MINUS_U),
    printedPane(PRINT.arcadeSide, back + 0.05, a.v1 - 0.05, 0.25, 1.5, a.u0 - 0.005, Facing.MINUS_U),
    printedPane(PRINT.arcadeSide, back + 0.05, a.v1 - 0.05, 0.25, 1.5, a.u1 + 0.005, Facing.PLUS_U),
  ];
  for (const [u, v, half] of allTables()) {
    const k = half - 0.005; // the cloth's top reaches half + 0.02: in by 2.5 cm
    panes.push(printedPane(PRINT.cloth, u - k, u + k, v + k, v - k, CLOTH_Y_M + 0.003, Facing.UP));
  }
  return panes;
}

// the glass in the windows, the side lights and the fridge's door
function glassPanes(openings: readonly Opening[]): THREE.BufferGeometry[] {
  const f = PIZZERIA_FURNITURE.fridge;
  return [
    ...openings.filter(o => !o.isDoor).map(o => pane(o.u0, o.u1, o.y0, o.y1, FACADE_V_M + 0.1)),
    new THREE.PlaneGeometry(f.v1 - f.v0 - 0.08, 1.6)
      .rotateY(Math.PI / 2)
      .translate(f.u0 + 0.01, 1.0, (f.v0 + f.v1) / 2),
  ];
}

// ---------- the printed canvas ----------

/** Paints everything printed in the room on one canvas: see PRINT for where each part is. */
function printCanvas(doc: Document): HTMLCanvasElement | null {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = PRINT_PX;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const at = (rect: PrintRect, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const [x, y, w, h] = rect;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    paint(c, w, h);
    c.restore();
  };
  at(PRINT.mural, paintMural);
  at(PRINT.menu, paintMenu);
  at(PRINT.marquee, paintMarquee);
  at(PRINT.slotsHeader, paintSlotsHeader);
  at(PRINT.arcadeSide, paintArcadeSide);
  at(PRINT.arcadeScreen, (c, w, h) => crt(c, w, h, paintArcadeScreen));
  at(PRINT.slotsScreen, (c, w, h) => crt(c, w, h, paintSlotsScreen));
  at(PRINT.cloth, paintCloth);
  return canvas;
}

const FONT = 'Arial Black, Arial, sans-serif';

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, fill: string, stroke?: string) {
  c.font = `bold ${px}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (stroke) {
    c.lineWidth = px / 6;
    c.strokeStyle = stroke;
    c.strokeText(s, x, y);
  }
  c.fillStyle = fill;
  c.fillText(s, x, y);
}

// a Venice canal with a gondolier, painted with love by someone who has never been there: on the far bank a red
// Småland cottage, a birch and an elk
function paintMural(c: CanvasRenderingContext2D, w: number, h: number) {
  const sky = c.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#f2b36b');
  sky.addColorStop(1, '#f7dcae');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  // the palazzi along the left bank, ochre and pink, with arched windows
  const fronts = ['#d9a55c', '#c97f6a', '#e3c07a', '#b86d4f'];
  fronts.forEach((k, i) => {
    const x = i * 110,
      top = 90 + (i % 2) * 40;
    c.fillStyle = k;
    c.fillRect(x, top, 112, h * 0.62 - top);
    c.fillStyle = '#5a3a2a';
    for (let r = 0; r < 3; r++)
      for (let col = 0; col < 3; col++) {
        const wx = x + 18 + col * 32,
          wy = top + 24 + r * 58;
        c.fillRect(wx, wy + 10, 16, 26);
        c.beginPath();
        c.arc(wx + 8, wy + 10, 8, Math.PI, 0);
        c.fill();
      }
  });
  // the far bank on the right: grass, the red cottage with white corners, a birch and an elk
  c.fillStyle = '#6f9a4e';
  c.fillRect(470, h * 0.5, w - 470, h * 0.12);
  c.fillStyle = '#a3302a';
  c.fillRect(640, 170, 150, 80);
  c.fillStyle = '#f4efe6';
  c.fillRect(640, 170, 8, 80);
  c.fillRect(782, 170, 8, 80);
  c.fillRect(700, 205, 26, 45);
  c.fillStyle = '#3d3a3a';
  c.beginPath();
  c.moveTo(628, 172);
  c.lineTo(715, 120);
  c.lineTo(802, 172);
  c.fill();
  c.fillStyle = '#f4efe6';
  c.fillRect(880, 110, 9, 140);
  c.fillStyle = '#2a2a2a';
  for (let y = 125; y < 245; y += 22) c.fillRect(880, y, 9, 4);
  c.fillStyle = '#7fae4a';
  c.beginPath();
  c.ellipse(884, 115, 34, 46, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5a3d27';
  c.fillRect(540, 205, 62, 26);
  c.fillRect(596, 185, 14, 26);
  c.fillRect(590, 178, 32, 14);
  for (const x of [544, 556, 584, 596]) c.fillRect(x, 228, 6, 24);
  c.fillRect(600, 168, 4, 12);
  c.fillRect(612, 168, 4, 12);
  c.fillRect(594, 164, 28, 4);
  // the canal, its ripples, and the gondola with its gondolier in his striped shirt
  const water = c.createLinearGradient(0, h * 0.6, 0, h);
  water.addColorStop(0, '#3f8fa0');
  water.addColorStop(1, '#2a5f73');
  c.fillStyle = water;
  c.fillRect(0, h * 0.6, w, h * 0.4);
  c.strokeStyle = '#9fd0d6';
  c.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const x = (i * 173) % w,
      y = h * 0.66 + ((i * 37) % 130);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 20, y - 6, x + 40, y);
    c.stroke();
  }
  c.fillStyle = '#141414';
  c.beginPath();
  c.moveTo(250, 380);
  c.quadraticCurveTo(470, 430, 700, 380);
  c.lineTo(720, 350);
  c.quadraticCurveTo(470, 400, 240, 350);
  c.fill();
  c.fillStyle = '#f4efe6';
  c.fillRect(560, 270, 30, 80);
  c.fillStyle = '#c8342c';
  for (let y = 276; y < 346; y += 16) c.fillRect(560, y, 30, 7);
  c.fillStyle = '#e8c39e';
  c.beginPath();
  c.arc(575, 256, 15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e9d36a';
  c.fillRect(556, 236, 38, 8);
  c.strokeStyle = '#6b4a38';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(600, 290);
  c.lineTo(660, 420);
  c.stroke();
  // the painter's frame
  c.strokeStyle = '#4a3226';
  c.lineWidth = 14;
  c.strokeRect(7, 7, w - 14, h - 14);
}

// the menu: the numbered pizzas every Swedish pizzeria lists, in cream on navy
function paintMenu(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#27324a';
  c.fillRect(0, 0, w, h);
  text(c, 'MENY', w / 2, 26, 30, '#f3d27a');
  const dishes = [
    ['1', 'Margherita', '85:-'],
    ['2', 'Vesuvio', '95:-'],
    ['3', 'Capricciosa', '98:-'],
    ['4', 'Hawaii', '98:-'],
    ['7', 'Kebabpizza', '115:-'],
    ['12', 'Gondola Special', '125:-'],
  ];
  c.font = `bold 21px ${FONT}`;
  c.textBaseline = 'middle';
  dishes.forEach(([n, name, price], i) => {
    const y = 64 + i * 25;
    c.fillStyle = '#f3efe6';
    c.textAlign = 'left';
    c.fillText(`${n}. ${name}`, 26, y);
    c.textAlign = 'right';
    c.fillText(price, w - 26, y);
  });
}

// the cabinet's marquee: POLISJAKT in yellow with a blue outline on black, a siren dome at each end
function paintMarquee(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#0a0a14';
  c.fillRect(0, 0, w, h);
  text(c, 'POLISJAKT', w / 2, h / 2, 50, '#ffd23a', '#2d6bff');
  for (const x of [34, w - 34]) {
    c.fillStyle = '#2d6bff';
    c.beginPath();
    c.arc(x, h / 2 + 18, 22, Math.PI, 0);
    c.fill();
    c.fillRect(x - 26, h / 2 + 18, 52, 10);
  }
}

/** The gaming machine's name, ours, in the style of the real ones' first name and Vegas; its topper prints it. */
export const SLOTS_NAME = { FIRST: 'JANNE', LAST: 'VEGAS' } as const;

// Janne Vegas's topper: its name in yellow on a deep red, a thin gold frame, a few sparkles, and the 18-year mark
function paintSlotsHeader(c: CanvasRenderingContext2D, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#b8202a');
  g.addColorStop(1, '#6e0c13');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffcc33';
  c.lineWidth = 6;
  c.strokeRect(8, 8, w - 16, h - 16);
  c.fillStyle = 'rgba(255,236,180,0.7)';
  for (const [x, y, r] of [
    [40, 40, 7],
    [w - 44, 52, 5],
    [64, h - 50, 4],
    [w - 70, h - 44, 6],
  ] as const) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4,
        k = i % 2 ? r * 0.35 : r * 1.6;
      c.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k);
    }
    c.fill();
  }
  text(c, SLOTS_NAME.FIRST, w / 2, h * 0.3, 44, '#ffffff', '#5a070c');
  text(c, SLOTS_NAME.LAST, w / 2, h * 0.62, 76, '#ffd23a', '#5a070c');
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(w - 34, h - 30, 17, 0, Math.PI * 2);
  c.fill();
  text(c, '18', w - 34, h - 29, 17, '#c8232c');
}

// the cabinet's side: a yellow-and-blue checked band running down it, as on the police's cars
function paintArcadeSide(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#1f3f8f';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate(-0.5);
  const sq = 18;
  for (let i = -12; i < 12; i++)
    for (let j = 0; j < 3; j++) {
      c.fillStyle = (i + j) % 2 ? '#ffd23a' : '#2d6bff';
      c.fillRect(i * sq, (j - 1.5) * sq, sq, sq);
    }
  c.restore();
}

// Polisjakt's screen: a maze of streets in blue lines on black, dots to eat, you in yellow, the police in white and blue
function paintArcadeScreen(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#000000';
  c.fillRect(0, 0, w, h);
  c.font = `bold 13px ${FONT}`;
  c.textBaseline = 'top';
  c.textAlign = 'left';
  c.fillStyle = '#ff3a2a';
  c.fillText('1UP 004250', 8, 5);
  c.textAlign = 'right';
  c.fillStyle = '#ffffff';
  c.fillText('HI 099900', w - 8, 5);
  c.strokeStyle = '#2d6bff';
  c.lineWidth = 3;
  const top = 26,
    cell = 28;
  // the blocks between the streets, Torget the wide one in the middle
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      if (i >= 3 && i <= 4 && j >= 2 && j <= 3) continue;
      c.strokeRect(10 + i * 30, top + j * cell, 20, 18);
    }
  c.strokeRect(100, top + 2 * cell, 50, 46);
  c.fillStyle = '#ffd23a';
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6; j++) if ((i + j) % 2) c.fillRect(5 + i * 30, top + 20 + j * cell, 3, 3);
  c.beginPath();
  c.arc(66, top + 105, 8, 0.3, Math.PI * 2 - 0.3);
  c.lineTo(66, top + 105);
  c.fill();
  for (const [x, y] of [
    [186, top + 48],
    [126, top + 133],
  ] as const) {
    c.fillStyle = '#f4f4f4';
    c.fillRect(x - 8, y - 6, 16, 12);
    c.fillStyle = '#2d6bff';
    c.fillRect(x - 3, y - 9, 6, 4);
  }
}

/** how much a screen's picture is dimmed before the tube's finish (0–1): a lit tube in a lit room, not a sticker */
const CRT_PICTURE_K = 0.78;

// a picture as an old tube shows it: a little dim and soft, lines across it, darker and curving off at the edges, with a
// faint sheen of the room on its glass
function crt(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  c.save();
  c.filter = 'blur(0.6px)';
  paint(c, w, h);
  c.restore();
  c.fillStyle = `rgba(0,0,0,${1 - CRT_PICTURE_K})`;
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
  const edge = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.75)');
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
  const sheen = c.createLinearGradient(0, 0, w * 0.6, h);
  sheen.addColorStop(0, 'rgba(255,245,225,0.10)');
  sheen.addColorStop(0.35, 'rgba(255,245,225,0)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, w, h);
  // the tube's rounded corners, in the bezel's black
  c.fillStyle = '#0e0e12';
  const r = 14;
  for (const [x, y, sx, sy] of [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ] as const) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + sx * r, y);
    c.quadraticCurveTo(x, y, x, y + sy * r);
    c.closePath();
    c.fill();
  }
}

// Janne Vegas's screen, as the 90s ferry and restaurant machines drew theirs: the win table over the reels, its rows in
// the symbols' own colours, three reels in a window, and the credit and stake in a strip under them
function paintSlotsScreen(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#0a1240';
  c.fillRect(0, 0, w, h);
  // the win table: three of a kind and what it pays, in the stake's multiples
  const rows: [string, string, string][] = [
    ['777', '100', '#e8433a'],
    ['BAR BAR BAR', '50', '#e9e4d0'],
    ['KLOCKA', '25', '#e6b521'],
    ['LINGON', '10', '#d94a5e'],
  ];
  c.font = `bold 11px ${FONT}`;
  c.textBaseline = 'middle';
  rows.forEach(([name, pays, colour], i) => {
    const y = 10 + i * 13;
    c.textAlign = 'left';
    c.fillStyle = colour;
    c.fillText(name, 12, y);
    c.textAlign = 'right';
    c.fillStyle = '#ffd23a';
    c.fillText(pays, w - 12, y);
    c.fillStyle = 'rgba(255,210,58,0.35)';
    for (let x = 100; x < w - 40; x += 6) c.fillRect(x, y, 2, 1);
  });
  // the reels' window
  const top = 62,
    reelH = 86,
    reelW = 62,
    gap = 8,
    left = (w - 3 * reelW - 2 * gap) / 2;
  c.fillStyle = '#05081c';
  c.fillRect(left - 6, top - 6, 3 * reelW + 2 * gap + 12, reelH + 12);
  [paintSeven, paintLingon, paintBell].forEach((paint, i) => {
    const x = left + i * (reelW + gap),
      reel = c.createLinearGradient(0, top, 0, top + reelH);
    reel.addColorStop(0, '#9a968a');
    reel.addColorStop(0.5, '#f0ece0');
    reel.addColorStop(1, '#9a968a');
    c.fillStyle = reel;
    c.fillRect(x, top, reelW, reelH);
    paint(c, x + reelW / 2, top + reelH / 2);
  });
  c.fillStyle = 'rgba(232,67,58,0.8)';
  c.fillRect(left - 10, top + reelH / 2 - 1, 3 * reelW + 2 * gap + 20, 2);
  // the strip: credit in red digits, the stake beside it
  c.fillStyle = '#000000';
  c.fillRect(0, h - 30, w, 30);
  c.font = `bold 12px ${FONT}`;
  c.textAlign = 'left';
  c.fillStyle = '#9aa3c8';
  c.fillText('KREDIT', 12, h - 15);
  c.fillStyle = '#ff3a2a';
  c.fillText('0050', 64, h - 15);
  c.textAlign = 'right';
  c.fillStyle = '#9aa3c8';
  c.fillText('INSATS', w - 44, h - 15);
  c.fillStyle = '#ffd23a';
  c.fillText('5', w - 14, h - 15);
}

function paintSeven(c: CanvasRenderingContext2D, x: number, y: number) {
  text(c, '7', x, y + 2, 44, '#d2232a', '#7a1015');
}

function paintLingon(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = '#3f8a3a';
  c.beginPath();
  c.ellipse(x + 6, y - 14, 10, 5, -0.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c4122a';
  for (const [dx, dy] of [
    [-8, 0],
    [6, 2],
    [-1, 12],
  ] as const) {
    c.beginPath();
    c.arc(x + dx, y + dy, 8, 0, Math.PI * 2);
    c.fill();
  }
}

function paintBell(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = '#e6b521';
  c.beginPath();
  c.moveTo(x - 16, y + 12);
  c.quadraticCurveTo(x - 14, y - 18, x, y - 18);
  c.quadraticCurveTo(x + 14, y - 18, x + 16, y + 12);
  c.fill();
  c.beginPath();
  c.arc(x, y + 15, 4, 0, Math.PI * 2);
  c.fill();
}

// the tablecloth: red and white checks
function paintCloth(c: CanvasRenderingContext2D, w: number, h: number) {
  const n = 8,
    sq = w / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      c.fillStyle = (i + j) % 2 ? '#f4efe6' : '#b8372f';
      c.fillRect(i * sq, j * (h / n), sq, h / n);
    }
}
