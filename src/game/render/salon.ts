// The hair salon at Torget 11 (#2924), drawn once at load where world/salon.ts puts it: the frames of its shop window and
// door in the beige house's front (render/landmarks.ts cuts the holes), the glass, and the room behind them with its
// chairs, counter, wash basin and the staff's closet, in the game's blocky style. A few meshes, one per material; no lights of its own (each
// light would rebuild every lit material on WebGPU), only lamps and walls that glow as it gets dark, while the salon keeps
// its hours: outside them the lamps are out and the window is as dark as the other shops'. The door's leaf swings open
// as salon-door.ts says. The room shows only
// when the camera is near; from further off the window is a pane as the other shops' are.
//
// The mirror on the back wall is a copy of the room behind it, flipped across the mirror's plane, sharing the geometry
// and materials, with a copy of you in it (player-copy.ts), shown only while the camera is inside. Behind the back wall
// the house is 5 m deep, not the room's 8, so the copy is pressed to MIRROR_DEPTH_K of its depth to stay inside the house:
// at full depth the house's own back wall would hide the reflected shop window. In a mirror 1.4 m wide it doesn't show.
// Only the room's solid boxes (its walls, furniture, chrome and front) carry ink: the lamps, the glass, the mirror's pane and
// daylight and the shade boxes stand in groups without INK_FLAG, so the ink pass gives them no lines and bakes no edges.
import * as THREE from 'three';
import type { Room } from '#world/rooms';
import {
  BARBER_CHAIR,
  MAGAZINE_TABLE_U,
  SALON_DOOR,
  SALON_DOOR_LEAF,
  SALON_FURNITURE,
  SALON_MIRROR,
  SALON_SIZE,
  SALON_STEP_DOWN_M,
  SALON_WINDOW,
  SEAT_FLOOR_M,
  SECOND_CHAIR,
  WAITING_CHAIRS_U,
} from '#world/salon';
import { col, LEGACY_LIGHT } from '#world/three-legacy';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, mergeGeo, paintMat } from './models';
import { PlayerCopy } from './player-copy';
import { smooth } from './pose-blend';
import { INK_CREASE_DEG } from './toon-style';
import { WINDOW_GLASS } from './window-frames';

/** the room shows once the camera comes inside this distance of its middle (m), and goes past HIDE_M; further off, its
 * window is a plain pane. Apart, so a camera standing at the edge doesn't swap them every frame */
const SHOW_M = 40,
  HIDE_M = 45;
/** how much of its depth the room's copy in the mirror keeps (see the top): its front, 8.45 m out with the step, lands 4.9 m behind the mirror, inside the house's 5 m */
const MIRROR_DEPTH_K = 0.58;
/** how far in from the house's front wall (v = 0) the front's inner side ends, m: the room's side walls and ceiling start there */
const FRONT_INNER_M = 0.05;
/** the house's back wall stands this far behind the room's (m, TORGET_9's 13 m deep beige house): the shade box behind the mirror reaches to it */
const HOUSE_BEHIND_M = 5;
/** the camera, while you sit in the barber chair (m, in the room's frame from the chair, and over the floor): behind your
 * right shoulder, looking past your head at your face in the mirror */
const SHOT_FROM = { u: 0.75, y: 1.45, v: 0.35 },
  FACE_Y_M = 1.35, // your face over the floor, sitting
  FACE_V_M = 0.08; // ahead of the chair's middle
/** the warm glow the walls and lamps take on, by day (the shop's lights are on) and added at night (sRGB) */
const GLOW = '#ffd9a0',
  GLOW_DAY = 0.05,
  GLOW_NIGHT = 0.06,
  LAMP_OFF = '#b8b2a6', // a lamp's shade with the bulb out, by day: it darkens with the night, as nothing lights it
  LAMP_OFF_NIGHT_K = 0.8, // how much of it the night takes
  UNLIT_NIGHT_K = 0.85, // how much darker the room's paint is at night with its lamps out, in linear colour (about 60 % to the eye): its pale walls would read as lit
  DAYLIGHT_NIGHT_K = 0.97; // how much of the daylight behind the mirror's window the night takes, in linear colour: less, and the mirror shows a bright window at midnight
/** how far the door's leaf swings open, into the shop (rad): a quarter turn, against the front wall's inner side */
const DOOR_OPEN_RAD = Math.PI / 2;
/** the sky light while the camera is in the room, the shop's lamps on (r128 units, as daylight.ts's; sRGB colours): at
 * night it lights you as the room glows, by day the day's stronger light stays */
const ROOM_FILL_I = 0.5 * LEGACY_LIGHT,
  ROOM_FILL_SKY = col('#ffe6c4'),
  ROOM_FILL_FLOOR = col('#6e5f4e');
// the day's sky light, kept over a draw in the room's
const _sky = new THREE.Color(),
  _ground = new THREE.Color();
// the room's paints (sRGB)
const WALL = '#e6dccd',
  SKIRTING = '#8c7a66',
  CEILING = '#f1ece3',
  TILE_A = '#e9e4da',
  TILE_B = '#9a9c98',
  FRAME = '#f4f3ee',
  DOOR = '#4a3a34',
  STEP = '#8d8f8b',
  WOOD = '#6b4a38',
  TOP = '#e9e4da',
  LEATHER = '#7a1f1f',
  TEAL = '#3f6f73',
  CHROME = '#c9ced2',
  DARK = '#2a2c2e',
  BRASS = '#c9b27a',
  PORCELAIN = '#f4f3ee',
  POSTER = '#d7c6a5',
  POSTER_INK = '#5f8287',
  MIRROR_SILVER = '#a9b6bd',
  CLOSET = '#7f9088',
  LIT_PANE = '#ffd9a0',
  DAYLIGHT = '#d6e6ee';

type Box = Parameters<typeof boxGeo>[0][number];
/** A box from (u0, y0, v0) to (u1, y1, v1) in the room's frame, y over its floor (m). */
const span = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, k: string): Box => [
  u1 - u0,
  y1 - y0,
  v1 - v0,
  (u0 + u1) / 2,
  (y0 + y1) / 2,
  (v0 + v1) / 2,
  k,
];

/** What the salon's meshes read from the rest of the game. */
export interface SalonMeshDeps {
  scene: THREE.Scene;
  /** the sky's fill light (render/stage.ts), raised for the draw while the camera is in the room (lit) */
  hemi: THREE.HemisphereLight;
  room: Room;
  /** your model, for your copy in the mirror; read, never changed */
  player: THREE.Object3D;
  /** how dark it is outside, 0 by day to 1 at night (main.ts's `dark`) */
  nightLevel(): number;
  /** how far the door is open, 0 shut to 1 (src/game/salon-door.ts) */
  doorOpen(): number;
  /** the salon keeps its hours now, its lamps on (SALON_HOURS) */
  lightsOn(): boolean;
}

/** The salon's meshes; `update` shows the room, the mirror and the glow for where the camera is. */
export class SalonMeshes {
  /** where the camera stands, and what it looks at, while you sit in the barber chair: your face in the mirror */
  readonly chairShot: { readonly from: THREE.Vector3; readonly to: THREE.Vector3 };
  private readonly inside = new THREE.Group(); // the room, near
  private readonly far: THREE.Mesh; // the window's and doorway's panes, from far off
  private readonly front: THREE.Mesh; // the frames and the step, seen from anywhere
  private readonly leaves: THREE.Group[] = []; // the door's leaf at its hinge, in the world and in the mirror's copy
  private readonly mirror = new THREE.Group(); // the room flipped behind the mirror, while the camera is inside
  private readonly mirrorPane: THREE.Mesh; // the mirror's silver, while it shows no copy
  private readonly middle: THREE.Vector3;
  private readonly glowMat: THREE.MeshLambertMaterial;
  private readonly lampMat = new THREE.MeshBasicMaterial({ color: col(GLOW) });
  private readonly farMat = new THREE.MeshBasicMaterial({ color: col(WINDOW_GLASS), side: THREE.DoubleSide });
  private readonly daylightMat = new THREE.MeshBasicMaterial({ color: col(DAYLIGHT) });
  private copy: PlayerCopy | null = null;
  private readonly g: SalonMeshDeps;
  private readonly glow = col(GLOW);
  private readonly glass = col(WINDOW_GLASS);
  private readonly litPane = col(LIT_PANE);
  private readonly day = col(DAYLIGHT);
  private readonly lampOff = col(LAMP_OFF);
  /** the room shows: the camera came inside SHOW_M and hasn't gone past HIDE_M */
  private near = false;
  /** the camera is in the room this frame, its mirror showing */
  private mirrored = false;
  /** the frames left before the room and its mirror stop being drawn wherever the camera is: the first draws them once,
   * so WebGPU builds their pipelines (the mirror's flipped ones too) and the toon style swaps their materials in while
   * the game loads, not the first time you walk in */
  private warmFrames = 1;
  /** the geometries and materials the salon made, freed by dispose(); the mirror's copies share them */
  private readonly owned: THREE.Mesh[] = [];

  constructor(g: SalonMeshDeps) {
    this.g = g;
    const { room, scene } = g,
      frame = roomFrame(room);
    this.middle = new THREE.Vector3(SALON_SIZE.widthM / 2, 1.4, SALON_SIZE.depthM / 2).applyMatrix4(frame);
    const place = (geo: THREE.BufferGeometry) => geo.applyMatrix4(frame);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, ink = true) => {
      if (ink) bakeInkEdges(geo, INK_CREASE_DEG); // while loading: left to the first frame it shows, it is a hitch
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      this.owned.push(m);
      return m;
    };
    this.glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col(GLOW) });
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

    // the front: the frames and the step, outside and in, seen from anywhere; the door's leaf on its hinge, glazed
    const front = mesh(place(boxGeo(frontBoxes())), paintMat);
    front.castShadow = true;
    front.userData[INK_FLAG] = true;
    scene.add(front);
    this.front = front;
    const leaf = mesh(boxGeo(leafBoxes()), paintMat),
      leafGlass = mesh(leafGlassPane(), glassMat, false); // no shadow: it stands in the room's shade box
    leafGlass.receiveShadow = false;
    leafGlass.renderOrder = 1;
    const hinge = new THREE.Matrix4().makeTranslation(SALON_DOOR_LEAF.hingeU, 0, SALON_DOOR_LEAF.v),
      hang = (parent: THREE.Object3D, leafMesh: THREE.Mesh, glassMesh: THREE.Mesh) => {
        // the hinge placed once, in the room's frame (the scene updates no matrix that isn't marked); the leaf turns in it
        const at = new THREE.Group();
        at.matrixAutoUpdate = false;
        at.matrix.copy(frame).multiply(hinge);
        at.matrixWorldNeedsUpdate = true;
        const turning = new THREE.Group(),
          inked = new THREE.Group();
        inked.userData[INK_FLAG] = true;
        inked.add(leafMesh);
        turning.add(inked, glassMesh);
        at.add(turning);
        parent.add(at);
        this.leaves.push(turning);
        return at;
      };
    // with the room, near: from further off the doorway's pane hides it
    hang(this.inside, leaf, leafGlass);
    this.far = mesh(place(farPanes()), this.farMat, false);
    this.far.receiveShadow = false;
    scene.add(this.far);

    // the room: its walls, floor and ceiling, and what stands in it, glowing a little; the back wall apart, as the
    // mirror's copy leaves it out (flipped, it would stand in front of the mirror)
    const rest = mesh(place(boxGeo(roomBoxes())), this.glowMat),
      back = mesh(place(boxGeo(backWallBoxes())), this.glowMat),
      chrome = mesh(place(mergeGeo(chromeParts())), chromeMat),
      lamps = mesh(place(boxGeo(lampBoxes())), this.lampMat, false),
      glass = mesh(place(glassPanes()), glassMat, false);
    glass.renderOrder = 1;
    this.mirrorPane = mesh(
      place(mirrorPane()),
      new THREE.MeshPhongMaterial({ color: col(MIRROR_SILVER), shininess: 90, side: THREE.DoubleSide }),
      false,
    );
    // casts shadow and is never seen, as Skroten's workshop's (render/skroten.ts): everything inside is in its shade, the
    // same shade everywhere, rather than the blotches of the house's own walls
    const shade = (v0: number, v1: number) => {
      const box = mesh(
        place(boxGeo([span(-0.1, SALON_SIZE.widthM + 0.1, -0.05, SALON_SIZE.ceilingM + 0.06, v0, v1, FRAME)])),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide }),
        false,
      );
      box.castShadow = true;
      box.receiveShadow = false;
      return box;
    };
    const inked = new THREE.Group();
    inked.userData[INK_FLAG] = true;
    inked.add(rest, back, chrome);
    this.inside.add(inked, lamps, glass, this.mirrorPane, shade(0.02, SALON_SIZE.depthM + 0.1));
    scene.add(this.inside);

    // the mirror: the room flipped across the mirror's face, pressed to MIRROR_DEPTH_K of its depth, with daylight
    // behind its window and door, and you
    const flip = new THREE.Matrix4()
      .makeTranslation(0, 0, SALON_SIZE.depthM)
      .multiply(new THREE.Matrix4().makeScale(1, 1, -MIRROR_DEPTH_K))
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, -SALON_SIZE.depthM));
    this.mirror.matrixAutoUpdate = false;
    this.mirror.matrix.copy(frame).multiply(flip).multiply(frame.clone().invert());
    this.mirror.matrixWorldNeedsUpdate = true; // the scene updates no matrix that isn't marked (render/stage.ts)
    const daylight = mesh(
      place(boxGeo([span(0.4, 9.2, -0.4, SALON_SIZE.ceilingM, -0.32, -0.3, DAYLIGHT)])),
      this.daylightMat,
      false,
    );
    daylight.receiveShadow = false;
    const mirrorInked = new THREE.Group();
    mirrorInked.userData[INK_FLAG] = true;
    this.mirror.add(mirrorInked);
    for (const [m, into] of [
      [rest, mirrorInked],
      [chrome, mirrorInked],
      [front, mirrorInked],
      [lamps, this.mirror],
      [glass, this.mirror],
    ] as const) {
      const c = new THREE.Mesh(m.geometry, m.material);
      c.receiveShadow = true;
      c.renderOrder = m.renderOrder;
      into.add(c);
    }
    this.mirror.add(daylight);
    // the door's leaf in the copy too: the flip is the mirror group's, the hinge and the turn the leaf's own
    const copyOf = (m: THREE.Mesh) => {
      const c = new THREE.Mesh(m.geometry, m.material);
      c.receiveShadow = m.receiveShadow;
      c.renderOrder = m.renderOrder;
      return c;
    };
    hang(this.mirror, copyOf(leaf), copyOf(leafGlass));
    // the room's shade over the copy too, in the world behind the back wall where the copy stands (not in the flipped group)
    this.inside.add(shade(SALON_SIZE.depthM + 0.2, SALON_SIZE.depthM + HOUSE_BEHIND_M - 0.05));
    scene.add(this.mirror);

    // the camera's shot from the chair: your face, as the mirror shows it
    const at = (u: number, y: number, v: number) => new THREE.Vector3(u, y, v).applyMatrix4(frame),
      faceV = BARBER_CHAIR.v + FACE_V_M;
    this.chairShot = {
      from: at(BARBER_CHAIR.u + SHOT_FROM.u, SHOT_FROM.y, BARBER_CHAIR.v + SHOT_FROM.v),
      to: at(BARBER_CHAIR.u, FACE_Y_M, SALON_SIZE.depthM + (SALON_SIZE.depthM - faceV) * MIRROR_DEPTH_K),
    };
  }

  /** Once a frame: the room near the camera, the mirror's copy while the camera is in the room, and the glow for the hour. */
  update(camera: THREE.Vector3, cameraInside: boolean) {
    const dark = this.g.nightLevel(),
      warm = this.warmFrames > 0;
    const wasMirrored = this.mirrored;
    this.near = camera.distanceTo(this.middle) < (this.near ? HIDE_M : SHOW_M);
    this.mirrored = this.near && cameraInside;
    const near = this.near || warm,
      mirrored = this.mirrored || warm;
    this.inside.visible = near;
    this.far.visible = !near;
    this.mirror.visible = mirrored;
    this.mirrorPane.visible = !this.mirrored;
    const on = this.g.lightsOn();
    this.glowMat.emissive.copy(this.glow).multiplyScalar(on ? GLOW_DAY + GLOW_NIGHT * dark : 0);
    this.glowMat.color.setScalar(on ? 1 : 1 - UNLIT_NIGHT_K * dark); // times the paint's vertex colours
    if (on) this.lampMat.color.copy(this.glow).multiplyScalar(0.8 + 0.2 * dark);
    else this.lampMat.color.copy(this.lampOff).multiplyScalar(1 - LAMP_OFF_NIGHT_K * dark);
    this.farMat.color.copy(this.glass).lerp(this.litPane, on ? dark : 0);
    const turn = DOOR_OPEN_RAD * smooth(this.g.doorOpen());
    for (const l of this.leaves) l.rotation.y = turn; // the leaf's far end from −u round to +v: into the shop
    this.daylightMat.color.copy(this.day).multiplyScalar(1 - DAYLIGHT_NIGHT_K * dark);
    if (mirrored) {
      // made again each time the camera comes in, and when something you wear or hold changed while it's in
      if (this.copy && (!wasMirrored || this.copy.outdated)) {
        this.copy.dispose();
        this.copy = null;
      }
      if (!this.copy) {
        this.copy = new PlayerCopy(this.g.scene, this.g.player, null);
        this.mirror.add(this.copy.ghost); // its own transform is yours in the world: the mirror's flips it
      }
      this.copy.pose();
      this.copy.ghost.visible = this.g.player.visible;
    }
    // drawn wherever the camera looks on the warm-up frame, your copy included; culled as ever after it
    this.cullAll(!warm);
    if (warm) this.warmFrames--;
  }

  /** Frustum culling on the room's meshes and its mirror's, or off for the warm-up frame. */
  private cullAll(on: boolean) {
    if (this.front.frustumCulled === on) return;
    for (const group of [this.inside, this.mirror, this.front])
      group.traverse(o => {
        o.frustumCulled = on;
      });
  }

  /**
   * Draws with `draw`. While the camera is in the room, the world's sky light takes the room's warm fill for the draw, at
   * least as strong as the day's, and gets the day's back after it, also when it throws: you are lit indoors at night as
   * the room glows. Outside the salon's hours its lamps are out, and the draw keeps the day's light, or the night's. The same light rather than one of its own, as the garage's showroom does (render/showroom.ts lit):
   * three builds each material's shader for the lights that light it, so a light more or less would rebuild them.
   */
  lit(draw: () => void) {
    if (!this.mirrored || !this.g.lightsOn()) return draw();
    const { hemi } = this.g,
      hemiI = hemi.intensity,
      dark = this.g.nightLevel();
    _sky.copy(hemi.color);
    _ground.copy(hemi.groundColor);
    hemi.intensity = Math.max(hemiI, ROOM_FILL_I);
    hemi.color.lerp(ROOM_FILL_SKY, dark);
    hemi.groundColor.lerp(ROOM_FILL_FLOOR, dark);
    try {
      draw();
    } finally {
      hemi.intensity = hemiI;
      hemi.color.copy(_sky);
      hemi.groundColor.copy(_ground);
    }
  }

  /** Takes the salon out of the scene and frees what it made, each geometry and material once: the mirror's copies share
   * them, and the front's paint and your copy's are other modules'. */
  dispose() {
    for (const o of [this.inside, this.mirror, this.front, this.far]) o.removeFromParent();
    this.copy?.dispose();
    this.copy = null;
    const geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    for (const m of this.owned) {
      geometries.add(m.geometry);
      if (m.material !== paintMat) materials.add(m.material as THREE.Material);
    }
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    this.owned.length = 0;
  }
}

/** The room's frame as a matrix: its (u, y over the floor, v) to the world's (x, y, z). */
function roomFrame(room: Room) {
  // u along (cos a, sin a) and v along (−sin a, cos a): a turn of −a about y
  return new THREE.Matrix4()
    .makeTranslation(room.x, room.floorY, room.z)
    .multiply(new THREE.Matrix4().makeRotationY(-room.angle));
}

// the window's frame and bars, the door's frame, and the step up to it
function frontBoxes(): Box[] {
  const { fromM: w0, toM: w1, sillM, headM } = SALON_WINDOW,
    { fromM: d0, toM: d1, headM: doorH } = SALON_DOOR,
    third = (w1 - w0) / 3,
    out = -0.08,
    inn = 0.07;
  return [
    span(w0 - 0.1, w1 + 0.1, sillM - 0.07, sillM, out - 0.08, inn, FRAME), // the sill, out over the wall
    span(w0 - 0.06, w1 + 0.06, headM, headM + 0.07, out, inn, FRAME),
    span(w0 - 0.06, w0, sillM, headM, out, inn, FRAME),
    span(w1, w1 + 0.06, sillM, headM, out, inn, FRAME),
    span(w0 + third - 0.03, w0 + third + 0.03, sillM, headM, out + 0.02, inn - 0.02, FRAME),
    span(w0 + 2 * third - 0.03, w0 + 2 * third + 0.03, sillM, headM, out + 0.02, inn - 0.02, FRAME),
    span(d0 - 0.1, d0, 0, doorH + 0.1, out, inn, DOOR),
    span(d1, d1 + 0.1, 0, doorH + 0.1, out, inn, DOOR),
    span(d0 - 0.1, d1 + 0.1, doorH, doorH + 0.1, out, inn, DOOR),
    span(d0, d1, -SALON_STEP_DOWN_M, 0, -0.45, inn, STEP),
  ];
}

// the door's leaf, shut, with its hinge at the origin and the leaf along −u: a glazed frame, its rails and stiles white as
// the shop window's, so it reads as a glass door against the dark jambs, not as an open doorway
function leafBoxes(): Box[] {
  const { lengthM: l, thickM: t } = SALON_DOOR_LEAF,
    { headM: doorH } = SALON_DOOR;
  return [
    span(-l, 0, 0.02, 0.4, -t / 2, t / 2, FRAME),
    span(-l, 0, doorH - 0.25, doorH - 0.02, -t / 2, t / 2, FRAME),
    span(-0.12, 0, 0.4, doorH - 0.25, -t / 2, t / 2, FRAME),
    span(-l, -l + 0.12, 0.4, doorH - 0.25, -t / 2, t / 2, FRAME),
    span(-l + 0.2, -l + 0.26, 1.02, 1.06, t / 2, t / 2 + 0.05, BRASS), // the handles, on the shop's side
    span(-l + 0.2, -l + 0.26, 1.02, 1.06, -t / 2 - 0.05, -t / 2, BRASS), // and on Torget's
  ];
}

// the leaf's glass, between its rails and stiles, in its middle: one plane, as the window's
function leafGlassPane() {
  const { lengthM: l } = SALON_DOOR_LEAF,
    { headM: doorH } = SALON_DOOR;
  return pane(-l + 0.12, -0.12, 0.4, doorH - 0.25, 0);
}

// the room's floor, its walls but the back one, its ceiling, and what stands in it
function roomBoxes(): Box[] {
  const { widthM: w, depthM: d, ceilingM: h } = SALON_SIZE,
    { fromM: w0, toM: w1, sillM, headM } = SALON_WINDOW,
    { fromM: d0, toM: d1, headM: doorH } = SALON_DOOR,
    boxes: Box[] = [];
  // a floor of tiles a metre square, light and grey by turns
  for (let u = 0; u < w; u++)
    for (let v = 0; v < d; v++) boxes.push(span(u, u + 1, -0.04, 0, v, v + 1, (u + v) % 2 ? TILE_B : TILE_A));
  boxes.push(
    // the side walls and the ceiling start behind the front's inner side, never at or past the house's own wall: there
    // their ends would show on Torget as a frame round the shop
    span(-0.2, 0, 0, h, FRONT_INNER_M, d, WALL),
    span(w, w + 0.2, 0, h, FRONT_INNER_M, d, WALL),
    span(-0.2, w + 0.2, h, h + 0.08, FRONT_INNER_M, d + 0.2, CEILING),
    // the front's inner side round the window and the door, a hair in from the house's wall
    span(0, w0 - 0.06, 0, h, 0.01, FRONT_INNER_M, WALL),
    span(w0 - 0.06, w1 + 0.06, 0, sillM - 0.07, 0.01, FRONT_INNER_M, WALL),
    span(w0 - 0.06, d0 - 0.1, headM + 0.07, h, 0.01, FRONT_INNER_M, WALL),
    span(w1 + 0.06, d0 - 0.1, 0, headM + 0.07, 0.01, FRONT_INNER_M, WALL),
    span(d0 - 0.1, d1 + 0.1, doorH + 0.1, h, 0.01, FRONT_INNER_M, WALL),
    span(d1 + 0.1, w, 0, h, 0.01, FRONT_INNER_M, WALL),
    span(0.02, 0.06, 0, 0.12, 0, d, SKIRTING),
    span(w - 0.06, w - 0.02, 0, 0.12, 0, d, SKIRTING),
  );
  // the counter and the till on it
  const c = SALON_FURNITURE.counter;
  boxes.push(
    span(c.u0, c.u1, 0, c.hM - 0.05, c.v0, c.v1, WOOD),
    span(c.u0 - 0.05, c.u1 + 0.05, c.hM - 0.05, c.hM, c.v0 - 0.05, c.v1 + 0.05, TOP),
    span(c.u0 + 0.12, c.u0 + 0.47, c.hM, c.hM + 0.16, c.v0 + 0.3, c.v0 + 0.62, DARK),
    span(c.u0 + 0.2, c.u0 + 0.24, c.hM + 0.16, c.hM + 0.38, c.v0 + 0.34, c.v0 + 0.58, DARK),
  );
  // the wash basin on its cabinet, against the back wall
  const b = SALON_FURNITURE.basin;
  boxes.push(
    span(b.u0, b.u1, 0, b.hM - 0.12, b.v0, b.v1, TOP),
    span(b.u0 + 0.05, b.u1 - 0.05, b.hM - 0.12, b.hM, b.v0 + 0.02, b.v1 - 0.05, PORCELAIN),
  );
  // the shelf along the back wall under the mirror, with a few bottles
  const s = SALON_FURNITURE.shelf;
  boxes.push(span(s.u0, s.u1, s.hM - 0.05, s.hM, s.v0, s.v1, TOP));
  for (const [u, k] of [
    [s.u0 + 0.5, TEAL],
    [s.u0 + 0.62, LEATHER],
    [s.u1 - 0.4, TEAL],
  ] as const)
    boxes.push(span(u - 0.04, u + 0.04, s.hM, s.hM + 0.2, s.v0 + 0.12, s.v0 + 0.2, k));
  // the waiting chairs under the window, their backs to it, and the magazine table among them
  const wv = SALON_FURNITURE.waiting.v0 + 0.4;
  for (const u of WAITING_CHAIRS_U)
    boxes.push(
      span(u - 0.24, u + 0.24, 0.4, 0.48, wv - 0.2, wv + 0.22, TEAL),
      span(u - 0.24, u + 0.24, 0.48, 0.85, wv - 0.26, wv - 0.2, TEAL),
    );
  boxes.push(span(MAGAZINE_TABLE_U - 0.32, MAGAZINE_TABLE_U + 0.32, 0.42, 0.46, wv - 0.28, wv + 0.28, WOOD));
  // the staff's closet in the back corner: two tall doors with a seam between, their knobs, and the Personal plate
  const k = SALON_FURNITURE.closet,
    mid = (k.u0 + k.u1) / 2,
    face = k.v0 - 0.02;
  boxes.push(
    span(k.u0, k.u1, 0, k.hM, k.v0, k.v1, CLOSET),
    span(k.u0 - 0.03, k.u1 + 0.03, k.hM, k.hM + 0.05, k.v0 - 0.03, k.v1, SKIRTING),
    span(mid - 0.01, mid + 0.01, 0.05, k.hM - 0.05, face, k.v0, DARK),
    span(mid - 0.09, mid - 0.05, 1, 1.12, face - 0.03, face, BRASS),
    span(mid + 0.05, mid + 0.09, 1, 1.12, face - 0.03, face, BRASS),
    span(mid - 0.28, mid + 0.28, 1.55, 1.71, face - 0.01, face, FRAME),
    span(mid - 0.22, mid + 0.22, 1.61, 1.65, face - 0.015, face - 0.01, DARK),
  );
  // the two barber chairs' seats, backs, headrests and arms, in leather
  for (const { u, v } of [BARBER_CHAIR, SECOND_CHAIR]) {
    const seat = SEAT_FLOOR_M + 0.1;
    boxes.push(
      span(u - 0.28, u + 0.28, seat - 0.14, seat, v - 0.25, v + 0.25, LEATHER),
      span(u - 0.28, u + 0.28, seat, seat + 0.7, v - 0.33, v - 0.21, LEATHER),
      span(u - 0.15, u + 0.15, seat + 0.78, seat + 0.92, v - 0.33, v - 0.25, LEATHER),
      span(u - 0.36, u - 0.28, seat + 0.18, seat + 0.24, v - 0.25, v + 0.2, LEATHER),
      span(u + 0.28, u + 0.36, seat + 0.18, seat + 0.24, v - 0.25, v + 0.2, LEATHER),
    );
  }
  return boxes;
}

// the back wall in pieces round the mirror, with the mirror's frame and a picture over the second chair
function backWallBoxes(): Box[] {
  const { widthM: w, depthM: d, ceilingM: h } = SALON_SIZE,
    { fromM: m0, toM: m1, footM, topM } = SALON_MIRROR,
    t = 0.2,
    f = 0.06;
  return [
    span(-0.2, m0, 0, h, d, d + t, WALL),
    span(m1, w + 0.2, 0, h, d, d + t, WALL),
    span(m0, m1, 0, footM, d, d + t, WALL),
    span(m0, m1, topM, h, d, d + t, WALL),
    span(-0.2, w + 0.2, 0, 0.12, d - 0.04, d, SKIRTING),
    span(m0 - f, m1 + f, footM - f, footM, d - 0.04, d, BRASS),
    span(m0 - f, m1 + f, topM, topM + f, d - 0.04, d, BRASS),
    span(m0 - f, m0, footM, topM, d - 0.04, d, BRASS),
    span(m1, m1 + f, footM, topM, d - 0.04, d, BRASS),
    span(SECOND_CHAIR.u - 0.45, SECOND_CHAIR.u + 0.45, 1.1, 2.1, d - 0.03, d, POSTER),
    span(SECOND_CHAIR.u - 0.3, SECOND_CHAIR.u + 0.3, 1.35, 1.85, d - 0.04, d - 0.03, POSTER_INK),
  ];
}

// the barber chairs' foot, pillar and footrest, the waiting chairs' legs and the basin's tap, in chrome
function chromeParts() {
  const parts: [THREE.BufferGeometry, string][] = [];
  const cyl = (r: number, y0: number, y1: number, u: number, v: number) =>
    parts.push([new THREE.CylinderGeometry(r, r, y1 - y0, 14).translate(u, (y0 + y1) / 2, v), CHROME]);
  for (const { u, v } of [BARBER_CHAIR, SECOND_CHAIR]) {
    cyl(0.28, 0, 0.05, u, v);
    cyl(0.06, 0.05, SEAT_FLOOR_M - 0.04, u, v);
    parts.push([new THREE.BoxGeometry(0.42, 0.03, 0.16).translate(u, 0.22, v + 0.52), CHROME]);
    parts.push([new THREE.BoxGeometry(0.03, 0.03, 0.3).translate(u, 0.22, v + 0.36), CHROME]);
  }
  const wv = SALON_FURNITURE.waiting.v0 + 0.4;
  for (const u of [...WAITING_CHAIRS_U, MAGAZINE_TABLE_U])
    for (const du of [-0.2, 0.2])
      for (const dv of [-0.18, 0.18])
        parts.push([new THREE.BoxGeometry(0.03, 0.42, 0.03).translate(u + du, 0.21, wv + dv), CHROME]);
  const b = SALON_FURNITURE.basin;
  cyl(0.02, b.hM, b.hM + 0.22, (b.u0 + b.u1) / 2, b.v1 - 0.08);
  parts.push([new THREE.BoxGeometry(0.03, 0.03, 0.14).translate((b.u0 + b.u1) / 2, b.hM + 0.21, b.v1 - 0.14), CHROME]);
  return parts;
}

// the ceiling's three lamps
function lampBoxes(): Box[] {
  const { ceilingM: h, depthM: d } = SALON_SIZE;
  return [2.5, 5.5, 8.5].map(u => span(u - 0.6, u + 0.6, h - 0.04, h, d / 2 - 0.3, d / 2 + 0.3, GLOW));
}

// an upright pane across the frame's u from u0 to u1 and y0 to y1, at v
function pane(u0: number, u1: number, y0: number, y1: number, v: number) {
  return new THREE.PlaneGeometry(u1 - u0, y1 - y0).translate((u0 + u1) / 2, (y0 + y1) / 2, v);
}

// the window's glass
function glassPanes() {
  const { fromM, toM, sillM, headM } = SALON_WINDOW;
  return pane(fromM, toM, sillM, headM, -0.02);
}

// the window's and the doorway's panes from far off, as dark as the other shops' glass, or lit at night
function farPanes() {
  const { fromM, toM, sillM, headM } = SALON_WINDOW,
    door = SALON_DOOR,
    g = mergeGeo([[pane(fromM, toM, sillM, headM, -0.03)], [pane(door.fromM, door.toM, 0, door.headM, -0.03)]]);
  return g;
}

// the mirror's silver, while it shows no copy of the room
function mirrorPane() {
  const { fromM, toM, footM, topM } = SALON_MIRROR;
  return pane(fromM, toM, footM, topM, SALON_SIZE.depthM - 0.01);
}
