// Getting into a car and out of it, drawn (#548): the driver's door swings open, your body steps to the opening and climbs
// into the seat, and the door shuts after it; getting out, the same backwards, onto your feet where the game stood you.
// The game swaps you in and out at once, so you can drive off straight away: this is rendering only, as the motocross
// bike's mount is (bike-rider.ts), and it never changes the game. The timeline is sim/car-entry.ts, which the door's
// sound keeps to too (audio/door-sound.ts).
// The door is the model's own, cut out of its meshes along its outline (door-cut.ts) and hung on its front edge, on the
// car's left (Swedish cars are left-hand drive), on the sprung body so it rolls with it. The cut meshes are drawn only
// while it swings, with a simple cabin behind the opening; then the car has its whole ones back. A simple car, and a model
// with no outline, swings a thin slab in its paint instead, over the closed door drawn behind it. The car's frame is
// −Z forward, +X right, y up from where its wheels touch.
import * as THREE from 'three';
import {
  CarEntryMode,
  type ClimbShares,
  climbShares,
  DOOR_OPEN_RAD,
  DOOR_SHUT_S,
  doorShare,
  outsideCar,
} from '#game/sim/car-entry';
import { col } from '#world/three-legacy';
import type { RenderedCar } from './car-meshes';
import { type Cabin, eyeIn } from './cockpit';
import { cutDoor, type DoorCut, reachesDoor } from './door-cut';
import type { Person } from './models';
import { type BodyPose, bodyPose, copyPose, readPose } from './pose-blend';
import { DoorKind, type DoorOutline, isPaintedPanel } from './vehicle-registry';

/** the door slab's thickness, and how far out of the body's widest side it hangs, clear of the closed door drawn there (m) */
const DOOR_THICK_M = 0.04;
const DOOR_OUT_M = 0.01;
/** the hinge stands this far behind the windscreen's foot (m), where the A-pillar meets the body */
const HINGE_BEHIND_SCREEN_M = 0.12;
/** a front door's length (m), and at most this share of the cabin's, so a short car's door stays ahead of its rear wheel */
const DOOR_LEN_M = 1.05;
const DOOR_LEN_SHARE = 0.45;
/** the door's foot is this far under the belt line, the window sills, and never lower than DOOR_SILL_MIN_M (m) */
const SILL_UNDER_BELT_M = 0.6;
const DOOR_SILL_MIN_M = 0.25;
/** the window's frame reaches this far under the roof (m) */
const WINDOW_UNDER_ROOF_M = 0.06;
/** closed further than this (rad), the slab isn't drawn: the model's own door shows */
const DOOR_SHOWS_RAD = 0.02;
/** you stand this far out from the door's line at its opening (m), level with this share of the door's length behind the hinge */
const STAND_OUT_M = 0.45;
const OPENING_SHARE = 0.6;
/** in the seat the body's feet are this far below where the wheels touch (m): it sits, its head under the roof */
const SEAT_DROP_M = 0.3;
/** leaning in under the roof through the opening (rad), most halfway through, and dipping this much (m) */
const DUCK_RAD = 0.5;
const DUCK_DIP_M = 0.1;
/** the climb ends at once when the car is this far from where it started (m), or drives faster than a walk (m/s) */
const MOVED_M = 3;
const WALK_MS = 2.5;
/** got out further than this from the seat (a respawn, a teleport): there is nothing to climb out of (m) */
const TOO_FAR_M = 6;
/** the door's inside, the door card, and its window: the simple cars' glass (models.ts' GLASS, which can't be imported without a page) */
const DOOR_CARD = '#3d3935';
const DOOR_GLASS = '#26323a';
/** the cabin seen through the opening: its seats' colour, and how far inside the body's sides its floor and dashboard stop (m) */
const CABIN_SEAT = '#847e78';
const CABIN_IN_M = 0.18;

/** Where the door hangs and where you stand and sit, in the car's body's frame (m). */
type DoorFit = {
  /** the hinge: the door's outer face at its front edge, at its foot */
  hingeX: number;
  hingeZ: number;
  sillY: number;
  /** the belt line, where the painted panel ends and the window starts, and the window frame's top */
  beltY: number;
  topY: number;
  lengthM: number;
  /** where you stand at the opening, on the ground beside the car */
  openingX: number;
  openingZ: number;
  /** where the driver sits: the body's feet, under the driver's eye */
  seatX: number;
  seatY: number;
  seatZ: number;
};

/** Fits the driver's door to a cabin, its glass measured (cockpit.ts), on a body `widthM` wide (m, no mirrors). */
export function fitDoor(cabin: Cabin, widthM: number): DoorFit {
  const hingeX = -(widthM / 2 + DOOR_OUT_M),
    hingeZ = cabin.front + HINGE_BEHIND_SCREEN_M,
    lengthM = Math.min(DOOR_LEN_M, DOOR_LEN_SHARE * (cabin.rear - cabin.front)),
    eye = eyeIn(cabin);
  return {
    hingeX,
    hingeZ,
    sillY: Math.max(DOOR_SILL_MIN_M, cabin.belt - SILL_UNDER_BELT_M),
    beltY: cabin.belt,
    topY: cabin.roof - WINDOW_UNDER_ROOF_M,
    lengthM,
    openingX: hingeX - STAND_OUT_M,
    openingZ: hingeZ + OPENING_SHARE * lengthM,
    seatX: eye.x,
    seatY: -SEAT_DROP_M,
    seatZ: eye.z,
  };
}

/** Fits the driver's door to a model's own (the registry's outline): it hangs on its front edge, in the body's side. */
function fitOutline(cabin: Cabin, widthM: number, o: DoorOutline): DoorFit {
  const fit = fitDoor(cabin, widthM),
    lengthM = o.rear - o.front;
  return {
    ...fit,
    hingeX: -widthM / 2,
    hingeZ: o.front,
    sillY: o.sill,
    beltY: o.belt,
    topY: o.top,
    lengthM,
    openingZ: o.front + OPENING_SHARE * lengthM,
  };
}

/** Turns an open door on its hinge, by how it opens; `share` is how far, 0 shut to 1 open. */
const OPENS: Readonly<Record<DoorKind, (hinge: THREE.Object3D, share: number) => void>> = {
  [DoorKind.SWING]: (hinge, share) => {
    hinge.rotation.y = doorTurn(share);
  },
};

/** How far the door is turned about its hinge (rad, about +y): negative swings its rear edge out, to the car's left. */
export const doorTurn = (share: number) => -share * DOOR_OPEN_RAD;

/** What the climb reads from the rest of the game. */
export interface CarEntryDeps {
  /** The player's body; a getter, as main.ts makes it after the cars. */
  person(): Person;
  /** The car you drive, else null: on foot, or on something you don't climb into (the bike, the tractor's cab). */
  driven(): RenderedCar | null;
  /** The car you last stepped out of yourself: sent back to Torget, busted or knocked out, you leave without the door. */
  steppedOutOf(): RenderedCar | null;
  /** The part of the car that shows and rides its springs (Cockpit.bodyOf), and its cabin in that frame (Cockpit.cabinOf). */
  body(c: RenderedCar): THREE.Object3D;
  cabin(c: RenderedCar, body: THREE.Object3D): Cabin | null;
  /** How wide the car's shown body is (m, no mirrors), and what to cache its door's fit by: its model's id, or its type. */
  widthM(c: RenderedCar): number;
  fitKey(c: RenderedCar, body: THREE.Object3D): string;
  /** The outline of its shown model's own door, or null for a simple car or a model without one: then the slab swings. */
  outline(c: RenderedCar): DoorOutline | null;
  /** The car E would get you into, on foot, else null: its door is cut while you walk up, not on the frame you press E. */
  near(): RenderedCar | null;
  /** While the camera is, or is about to be, in the driver's seat (cockpit.ts): then nothing is drawn, as before. */
  driverView(): boolean;
  /** Reduced motion: the door still swings, but the body doesn't climb; it is in, or out, at once. */
  calm(): boolean;
}

// each kind of car's door has meshes of its own: the WebGL fallback's ink lines are made once per mesh, from its first geometry
type Door = { fit: DoorFit; hinge: THREE.Group; outline: DoorOutline | null; cabin: THREE.Group | null };
// a mesh of the car's while its door swings: its own geometry, to give back
type OpenMesh = { mesh: THREE.Mesh; whole: THREE.BufferGeometry; rest: THREE.BufferGeometry; ink: THREE.Object3D[] };
// a cut kept for the next climb. The same geometry may hang in two places (a bolt-on on each side), or on two models
type KeptCut = { toCar: THREE.Matrix4; outline: DoorOutline; cut: DoorCut | null };

const _frame = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _v = new THREE.Vector3(),
  _toBody = new THREE.Matrix4(),
  _toCar = new THREE.Matrix4(),
  _shares: ClimbShares = { walk: 0, climb: 0 };

export class CarEntry {
  private driving: RenderedCar | null = null; // the car you drive, as last seen
  private car: RenderedCar | null = null; // the car you climb into or out of
  private mode: CarEntryMode | null = null; // null while nothing climbs
  private t = 0; // s since the swap
  private posed = false; // whether the climb has drawn your body this time, so finish gives it back to the game
  private startX = 0; // where the car was as the climb began
  private startZ = 0;
  private readonly doors = new Map<string, Door>(); // each kind of car's door, fitted and built once
  private door: Door | null = null;
  private readonly paint = new THREE.MeshPhongMaterial({ shininess: 60, specular: col(0x555555) }); // a simple car's, coloured on use
  private readonly card = new THREE.MeshLambertMaterial({ color: col(DOOR_CARD) });
  private readonly faces: THREE.Material[] = [this.card, this.paint, this.paint, this.paint, this.paint, this.paint]; // +x, the inside, first
  private readonly glass = new THREE.MeshPhongMaterial({ color: col(DOOR_GLASS), shininess: 90 });
  private readonly lining = new THREE.MeshLambertMaterial({ color: col(DOOR_CARD), side: THREE.BackSide }); // the shell from inside
  private readonly seats = new THREE.MeshLambertMaterial({ color: col(CABIN_SEAT) });
  private readonly cuts = new WeakMap<THREE.BufferGeometry, KeptCut[]>();
  private readonly prepared = new WeakSet<THREE.Object3D>(); // bodies whose every mesh has its cut kept
  private readonly opened: OpenMesh[] = []; // the car's meshes with the door cut out, while it swings
  private readonly doorMeshes: THREE.Mesh[] = []; // the door's parts, and the shell's lining, made for this climb
  private readonly stand = bodyPose(); // where you stand on foot: before getting in, or where the game stood you getting out
  private readonly opening = bodyPose(); // at the door's opening, facing into the car
  private readonly seat = bodyPose(); // in the driver's seat
  private readonly walked = bodyPose(); // the body this frame, between the stand and the opening

  constructor(private readonly g: CarEntryDeps) {}

  /** What the test hook shows: the climb under way, and how far its door is open (0 to 1), else null. */
  get state() {
    return this.mode ? { mode: this.mode, doorOpen: doorShare(this.t) } : null;
  }

  /** Once a frame, after the loop has drawn the cars and you. `dt` is the frame's time (s), 0 while paused. */
  frame(dt: number) {
    const c = this.g.driven(),
      m = this.g.person();
    if (c !== this.driving) this.switchTo(c, m);
    if (!this.mode && !c) this.prepare(this.g.near());
    if (!this.mode) return;
    this.t += dt;
    const car = this.car!,
      moved = Math.hypot(car.x - this.startX, car.z - this.startZ);
    if (this.t >= DOOR_SHUT_S || this.g.driverView() || moved > MOVED_M || Math.abs(car.v) > WALK_MS)
      return this.finish(m);
    this.draw(car, m);
  }

  private switchTo(c: RenderedCar | null, m: Person) {
    const was = this.driving;
    this.driving = c;
    if (this.mode) this.finish(m);
    if (this.g.driverView()) return;
    if (c) {
      readPose(this.stand, m); // in: from where you stood
      this.begin(c, CarEntryMode.ENTER);
    } else if (was && was === this.g.steppedOutOf()) {
      // out: only if the game stood you beside it, not across the map
      if (!this.begin(was, CarEntryMode.EXIT)) return;
      was.mesh.updateMatrixWorld();
      _v.set(this.door!.fit.seatX, this.door!.fit.seatY, this.door!.fit.seatZ).applyMatrix4(was.mesh.matrixWorld);
      if (m.position.distanceTo(_v) > TOO_FAR_M) this.finish(m);
    }
  }

  // starts the climb into or out of `c`: false for a car with no cab to fit a door to
  private begin(c: RenderedCar, mode: CarEntryMode) {
    const body = this.g.body(c),
      door = this.doorOf(c, body);
    if (!door) return false;
    this.car = c;
    this.door = door;
    this.mode = mode;
    this.t = 0;
    this.startX = c.x;
    this.startZ = c.z;
    door.hinge.rotation.set(0, 0, 0);
    door.hinge.visible = !!door.outline; // the model's own door is drawn by its cut from the start
    if (door.outline) this.openShell(door, door.outline, body);
    else this.paintDoor(c, body);
    body.add(door.hinge);
    return true;
  }

  // swaps the meshes the door crosses for their cut halves: the rest on the car, the door's on the hinge
  private openShell(door: Door, outline: DoorOutline, body: THREE.Object3D) {
    body.updateWorldMatrix(true, true);
    _toBody.copy(body.matrixWorld).invert();
    const crossed: { mesh: THREE.Mesh; cut: DoorCut }[] = [];
    body.traverseVisible(o => {
      if (!isCuttable(o)) return;
      const cut = this.cutOf(o.geometry, _toCar.multiplyMatrices(_toBody, o.matrixWorld), outline);
      if (cut) crossed.push({ mesh: o, cut });
    });
    for (const { mesh, cut } of crossed) {
      const part = new THREE.Mesh(cut.door, mesh.material);
      part.castShadow = mesh.castShadow;
      part.receiveShadow = mesh.receiveShadow;
      part.renderOrder = mesh.renderOrder;
      part.name = mesh.name;
      _toCar.multiplyMatrices(_toBody, mesh.matrixWorld);
      part.applyMatrix4(_toCar);
      part.position.sub(door.hinge.position);
      door.hinge.add(part);
      this.doorMeshes.push(part);
      // the WebGL fallback's ink lines are of the whole body, door and all: off while the door is open
      const ink = mesh.children.filter(o => o instanceof THREE.LineSegments);
      if (ink.length) mesh.remove(...ink);
      this.opened.push({ mesh, whole: mesh.geometry, rest: cut.rest, ink });
      mesh.geometry = cut.rest;
      if (!isPaintedPanel(mesh.name)) continue;
      // the shell has no inside: its back faces, in the door card's colour, on the door and in the cabin
      for (const [on, geometry] of [
        [part, cut.door],
        [mesh, cut.rest],
      ] as const) {
        const inside = new THREE.Mesh(geometry, this.lining);
        on.add(inside);
        this.doorMeshes.push(inside);
      }
    }
    if (door.cabin) body.add(door.cabin);
  }

  private shutShell() {
    for (const { mesh, whole, rest, ink } of this.opened) {
      if (mesh.geometry === rest) mesh.geometry = whole;
      if (ink.length) mesh.add(...ink);
    }
    for (const m of this.doorMeshes) m.removeFromParent();
    this.opened.length = this.doorMeshes.length = 0;
    this.door?.cabin?.removeFromParent();
  }

  // cuts the meshes of the car you are about to get into, one the door crosses a frame, so no frame does them all; the
  // climb then finds them kept. One whose box misses the door is settled at once, without a frame of its own
  private prepare(c: RenderedCar | null) {
    if (!c || this.g.driverView()) return;
    const body = this.g.body(c),
      outline = this.g.outline(c);
    if (!outline || this.prepared.has(body)) return;
    body.updateWorldMatrix(true, true);
    _toBody.copy(body.matrixWorld).invert();
    let cutNow = false,
      left = false; // a mesh the door crosses, for a later frame
    body.traverseVisible(o => {
      if (!isCuttable(o)) return;
      _toCar.multiplyMatrices(_toBody, o.matrixWorld);
      if (this.knownCut(o.geometry, _toCar, outline)) return;
      const reaches = reachesDoor(o.geometry, _toCar, outline);
      if (cutNow && reaches) left = true;
      else this.cutOf(o.geometry, _toCar, outline);
      cutNow ||= reaches;
    });
    if (!left) this.prepared.add(body); // a part fitted later (a decal, a respray) is cut when you climb in
  }

  private knownCut(geometry: THREE.BufferGeometry, toCar: THREE.Matrix4, outline: DoorOutline) {
    return this.cuts.get(geometry)?.find(k => k.outline === outline && samePlace(k.toCar, toCar));
  }

  private cutOf(geometry: THREE.BufferGeometry, toCar: THREE.Matrix4, outline: DoorOutline) {
    const known = this.knownCut(geometry, toCar, outline);
    if (known) return known.cut;
    const kept = this.cuts.get(geometry) ?? [],
      cut = cutDoor(geometry, toCar, outline);
    this.cuts.set(geometry, kept);
    // a decal's or a taken-off part's halves go with it: one listener a geometry, added with its first cut
    if (cut && !kept.some(k => k.cut)) {
      const dispose = () => {
        geometry.removeEventListener('dispose', dispose);
        for (const k of kept) {
          k.cut?.door.dispose();
          k.cut?.rest.dispose();
        }
        this.cuts.delete(geometry);
      };
      geometry.addEventListener('dispose', dispose);
    }
    kept.push({ toCar: toCar.clone(), outline, cut });
    return cut;
  }

  // the door's outside in the car's paint: a model's own paint material, or the simple car's colour, whose paint is in its geometry
  private paintDoor(c: RenderedCar, body: THREE.Object3D) {
    let painted: THREE.Material | null = null;
    if (body !== c.body)
      body.traverse(o => {
        if (!painted && o instanceof THREE.Mesh && isPaintedPanel(o.name))
          painted = Array.isArray(o.material) ? o.material[0]! : o.material;
      });
    if (!painted) {
      this.paint.color.set(c.color).convertSRGBToLinear();
      painted = this.paint;
    }
    for (let i = 1; i < this.faces.length; i++) this.faces[i] = painted;
  }

  // the door that fits the car's shown body, fitted and built the first time a car of its kind is climbed into
  private doorOf(c: RenderedCar, body: THREE.Object3D): Door | null {
    const key = this.g.fitKey(c, body);
    let door = this.doors.get(key);
    if (door) return door;
    const cabin = this.g.cabin(c, body);
    if (!cabin) return null;
    const outline = this.g.outline(c);
    if (outline) {
      const fit = fitOutline(cabin, this.g.widthM(c), outline),
        hinge = new THREE.Group();
      hinge.name = 'driver-door';
      hinge.position.set(fit.hingeX, fit.sillY, fit.hingeZ);
      door = { fit, hinge, outline, cabin: this.cabinProps(cabin, fit) };
      this.doors.set(key, door);
      return door;
    }
    const fit = fitDoor(cabin, this.g.widthM(c)),
      panelH = fit.beltY - fit.sillY,
      windowH = Math.max(0.05, fit.topY - fit.beltY);
    // from the hinge: inwards (+x) through its thickness, up from the sill, and back (+z) along its length
    const panel = new THREE.BoxGeometry(DOOR_THICK_M, panelH, fit.lengthM).translate(
        DOOR_THICK_M / 2,
        panelH / 2,
        fit.lengthM / 2,
      ),
      window = new THREE.BoxGeometry(DOOR_THICK_M / 2, windowH, fit.lengthM * 0.94).translate(
        DOOR_THICK_M / 2,
        panelH + windowH / 2,
        fit.lengthM / 2,
      ),
      hinge = new THREE.Group();
    hinge.name = 'driver-door';
    hinge.position.set(fit.hingeX, fit.sillY, fit.hingeZ);
    hinge.add(new THREE.Mesh(panel, this.faces), new THREE.Mesh(window, this.glass));
    door = { fit, hinge, outline: null, cabin: null };
    this.doors.set(key, door);
    return door;
  }

  // what shows through the opening: a floor, a dashboard and the two front seats
  private cabinProps(cabin: Cabin, fit: DoorFit) {
    const g = new THREE.Group(),
      eye = eyeIn(cabin),
      w = 2 * (-fit.hingeX - CABIN_IN_M),
      box = (mat: THREE.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
        m.position.set(x, y, z);
        g.add(m);
      },
      floorY = fit.sillY + 0.02;
    box(this.card, w, 0.04, fit.lengthM + 0.5, 0, floorY, fit.hingeZ + (fit.lengthM + 0.5) / 2);
    box(this.card, w, 0.3, 0.3, 0, fit.beltY - 0.17, fit.hingeZ + 0.25);
    for (const x of [eye.x, -eye.x]) {
      box(this.seats, 0.48, 0.22, 0.5, x, floorY + 0.15, eye.z - 0.05); // the cushion
      box(this.seats, 0.48, 0.7, 0.13, x, floorY + 0.5, eye.z + 0.25); // the backrest
    }
    return g;
  }

  private draw(car: RenderedCar, m: Person) {
    const fit = this.door!.fit,
      { hinge, outline } = this.door!,
      share = doorShare(this.t);
    OPENS[outline?.kind ?? DoorKind.SWING](hinge, share);
    hinge.visible = !!outline || doorTurn(share) < -DOOR_SHOWS_RAD;
    // the lining gets no ink lines on the WebGL fallback: the door's parts have their own along the same edges. Every
    // frame, as cockpit.ts takes them: the style inks a mesh in the render after it first shows
    for (const lining of this.doorMeshes)
      if (lining.material === this.lining)
        for (let i = lining.children.length - 1; i >= 0; i--)
          if (lining.children[i] instanceof THREE.LineSegments) lining.children[i]!.removeFromParent();
    if (this.g.calm()) return; // in, or out, at once: the game has already put you there
    // the opening and the seat where the car is drawn now, upright and turned as it is
    car.mesh.updateMatrixWorld();
    _frame.copy(car.mesh.matrixWorld);
    const e = _frame.elements,
      yaw = Math.atan2(e[8]!, e[10]!); // its turn about +y, as the person's own: both face −Z
    const out = this.mode === CarEntryMode.EXIT;
    if (out) readPose(this.stand, m); // the loop has just stood you where the game has you
    place(this.opening, this.stand, _v.set(fit.openingX, 0, fit.openingZ).applyMatrix4(_frame), yaw - Math.PI / 2);
    place(this.seat, this.stand, _v.set(fit.seatX, fit.seatY, fit.seatZ).applyMatrix4(_frame), yaw);
    const { walk, climb } = climbShares(this.mode!, this.t, _shares);
    copyPose(this.opening, this.stand, m, walk, -1, 0, 0);
    readPose(this.walked, m);
    copyPose(this.seat, this.walked, m, climb, -1, -DUCK_DIP_M, 0);
    // leaning in under the roof as you pass the pillar, and back up in the seat or on your feet
    m.quaternion.multiply(_q.setFromEuler(_e.set(-DUCK_RAD * Math.sin(Math.PI * climb), 0, 0)));
    m.visible = outsideCar(climb);
    m.blob.visible = false;
    this.posed = true;
  }

  private finish(m: Person) {
    const out = this.mode === CarEntryMode.EXIT;
    this.mode = null;
    this.shutShell();
    this.door?.hinge.removeFromParent();
    this.car = this.door = null;
    if (!this.posed) return;
    this.posed = false;
    // as the game has you: in the car, unseen, or on your feet
    m.visible = !this.driving;
    m.blob.visible = true;
    if (out) for (const limb of [...m.legs, ...(m.arms ?? [])]) limb.scale.y = 1; // the walk sets the right arm's own
  }
}

// a mesh of the car's that the door may cut: not an instanced or a skinned one, which draw elsewhere than their geometry
const isCuttable = (o: THREE.Object3D): o is THREE.Mesh =>
  o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !(o instanceof THREE.SkinnedMesh);

// whether two meshes hang in the same place in the car, but for the rounding of a car turned in the world
const samePlace = (a: THREE.Matrix4, b: THREE.Matrix4) =>
  a.elements.every((v, i) => Math.abs(v - b.elements[i]!) < 1e-4);

// `out` at the point `at` turned to `yaw` (rad, about +y), its limbs as in `limbs`
function place(out: BodyPose, limbs: BodyPose, at: THREE.Vector3, yaw: number) {
  out.pos.copy(at);
  out.quat.setFromEuler(_e.set(0, yaw, 0));
  for (let i = 0; i < 4; i++) {
    out.limbs[i]!.copy(limbs.limbs[i]!);
    out.reach[i] = limbs.reach[i]!;
  }
  // crouched as you went for the door (loop.ts): legs shortened and turned back under a hunch that the body here
  // doesn't keep, so at the door and in the seat they are put straight and whole
  if (limbs.reach[0]! < 1)
    for (let i = 0; i < 2; i++) {
      out.limbs[i]!.identity();
      out.reach[i] = 1;
    }
}
