// What a car looks like: its procedural body, the police light bar, a model when it has one, all placed on the ground.
// Moved from src/game/main.ts (#177); main.ts passes in the models and what the meshes read from the rest of the game.
import * as THREE from 'three';
import type { LampState } from '#game/car-lamps';
import { type Car, WET_SINK_M } from '#game/cars';
import type { CarParts } from '#game/sim/car-part-types';
import { DECALS, type Decal } from '#game/sim/paint-jobs';
import { rideOffsetM } from '#game/sim/parts/suspension';
import { type CarType, Locomotion } from '#game/sim/vehicle-spec';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
import type { BodyMotion } from './body-motion';
import { hasYellowHeads, YELLOW_HEAD_GLOW, YELLOW_LENS } from './car-parts/lamps';
import { INK_FLAG, INK_SHARE_KEY } from './ink-flag';
import { carShellGeo } from './models';
import { decalMeshes, disposeDecal, stripeColour } from './paint-decals';
import type { Pose } from './smoothing';
import { pickVariant, type VehicleId } from './vehicle-registry';
import type { VehicleVisuals } from './vehicle-visuals';

// lit lamps on the procedural body (#304), shared by every car: braking, backing up, a wreck's hazards, and head and tail
// lights in the dark. Untone-mapped, as the models' lit lamps are, so a brake light stays red rather than bleaching pink.
const litLamp = (srgb: number) => new THREE.MeshBasicMaterial({ color: col(srgb), toneMapped: false }),
  BRAKE_LAMP = litLamp(0xff2418),
  TAIL_LAMP = litLamp(0x9c0d10),
  REVERSE_LAMP = litLamp(0xfff8f0),
  HAZARD_LAMP = litLamp(0xff9a1f),
  HEAD_LAMP = litLamp(0xffe7c2),
  YELLOW_HEAD_LAMP = litLamp(YELLOW_HEAD_GLOW),
  YELLOW_LENS_OFF = new THREE.MeshLambertMaterial({ color: col(YELLOW_LENS) }); // lit by the scene, so a parked car's is dark at night
/** What a procedural car's rear lamps show over their baked colour: by day nothing unless braking, backing or wrecked. */
function rearLook(s: LampState) {
  return s.hazard ? HAZARD_LAMP : s.brake ? BRAKE_LAMP : s.reverse ? REVERSE_LAMP : s.head >= 0.5 ? TAIL_LAMP : null;
}
/** Its headlamps: lit only in the dark (lampState's full beam); by day the baked cream reads as dipped lights, or a yellow lens lies over it. */
function headLook(s: LampState, parts: CarParts) {
  const yellow = hasYellowHeads(parts);
  if (s.head >= 0.5) return yellow ? YELLOW_HEAD_LAMP : HEAD_LAMP;
  return s.hazard ? HAZARD_LAMP : yellow ? YELLOW_LENS_OFF : null;
}

const _f = new THREE.Vector3(),
  _r = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _undo = new THREE.Quaternion(),
  _shift = new THREE.Vector3();
const BIKE_BLOB_W_M = 1.2, // a two-wheeler's blob shadow: about its own width and length, not a car's (#299)
  BIKE_BLOB_L_M = 2.5;
const HULL_SPAN_M = 1.4; // half a jetski's length (m): how far apart its tilt samples the waves
const _wn = new THREE.Vector3(); // waterNormal writes here
const SADDLE_BLOB_W_M = 1.3, // the cargo moped's, for its load bed and its length
  SADDLE_BLOB_L_M = 2.4;
const RC_BLOB_W_M = 0.4, // a radio-controlled toy's: a little over its 0.3 × 0.46 m
  RC_BLOB_L_M = 0.6;
const IDENTITY = new THREE.Matrix4(); // the procedural shell is already in the body's frame

/** A car with its meshes: `mesh` is placed on the ground, and `body`, the procedural one, rolls on its springs inside it. */
export interface RenderedCar extends Car {
  mesh: THREE.Group;
  body: THREE.Mesh;
}

// the paint and decal a car's meshes wear, and the decal's meshes on its procedural body: a respray or a decal changes the car's,
// and placeCar catches up. Render's own bookkeeping, kept here rather than on the sim's car.
type Look = { paint: string; decal: Decal | null; parts: CarParts; meshes: THREE.Mesh[] };

/** What the car meshes read from the rest of the game. */
export interface CarMeshesDeps {
  scene: THREE.Scene;
  groundAt: (x: number, z: number) => number;
  normalAt: (x: number, z: number) => THREE.Vector3;
  carGeo: (type: CarType, color: string) => THREE.BufferGeometry; // the procedural body: shared by type and colour for the stock and workshop paints, a new one for any other
  sharesCarGeo: (color: string) => boolean; // carGeo's body in this colour is shared; any other is the car's own, to dispose (models.ts)
  lampGeo: (type: CarType, end: 1 | -1) => THREE.BufferGeometry | null; // its rear (1) or head (-1) lamps, to light over it; null when it has none
  carMat(paint: string): THREE.Material | THREE.Material[]; // the procedural body's, by its paint: a metallic one shines (models.ts carMatFor)
  blob: (parent: THREE.Object3D, w: number, l: number) => THREE.Mesh; // the soft shadow under it
  barGeo: THREE.BufferGeometry; // the police light bar; loop.ts blinks barMat
  barMat: THREE.Material;
  vehicleVisuals: VehicleVisuals;
  bodyMotion: BodyMotion;
  repainted(c: RenderedCar): void; // after a respray or a decal: the driver's view clips the new paint and decal (Cockpit.reclip)
  /** The lakes' surface where it stands, with its waves (m): what a vehicle that floats rides on (#2786); absent where none does. */
  waterSurfaceAt?: (x: number, z: number) => number;
  /** The motocross bike's flight and lean (render/bike-rider.ts): how high off the ground to draw a car (m), and how to turn it in its frame. */
  bike?: { lift(c: Car): number; tilt(c: Car): THREE.Quaternion | null; shift(c: Car): THREE.Vector3 | null };
}

/** Makes, places and disposes the meshes of every car. It never adds a car to the list or removes one: the Fleet does (#297). */
export class CarMeshes {
  private readonly g: CarMeshesDeps;
  private readonly looks = new Map<Car, Look>();
  private readonly modelRnd = makeRnd(240); // own stream: which model a car wears doesn't shift the world's rolls
  // each procedural car's lit rear and head lamps, each made the first time it lights: a parked car never gets one, and a
  // hidden one costs no draw call, so only cars braking, backing, wrecked or driving in the dark pay one
  private readonly rearLamps = new Map<Car, THREE.Mesh>();
  private readonly headLamps = new Map<Car, THREE.Mesh>();
  // a two-wheeler's blob shadow, and how high it sits in the bike's frame: placeCar lays it flat on the ground under the
  // wheels however the bike leans or flies (#299), as loop.ts does a person's
  private readonly bikeBlobs = new Map<Car, { blob: THREE.Mesh; y: number }>();

  constructor(g: CarMeshesDeps) {
    this.g = g;
  }

  /**
   * Puts the car's mesh where the car is, or at `at`, a pose between two of the game's steps (render/smoothing.ts); `turn`
   * (rad) turns the mesh further than the car faces, as the garage's turntable does. `wheels` turns and spins the wheels by
   * the move: only the frame's drawing does that (GameLoop's drawCarAt), since a wheel turns by how far its car moved since
   * the last time, and a step's pose, a shove or a teleport between two drawn poses would make that move look like a reverse.
   */
  placeCar(c: RenderedCar, turn = 0, at: Readonly<Pose> = c, wheels = false) {
    const { vehicleVisuals } = this.g;
    const n = this.floats(c) ? this.waterNormal(at) : this.g.normalAt(at.x, at.z);
    _f.set(Math.sin(at.h + turn), 0, -Math.cos(at.h + turn));
    _f.addScaledVector(n, -_f.dot(n)).normalize();
    _r.crossVectors(_f, n);
    _m.makeBasis(_r, n, _f.negate());
    c.mesh.quaternion.setFromRotationMatrix(_m);
    c.mesh.position.set(at.x, this.rideY(c, at), at.z);
    const tilt = this.g.bike?.tilt(c),
      shift = tilt && this.g.bike!.shift(c); // in the car's frame before the tilt: a wheelie keeps its rear tyre down
    if (shift) c.mesh.position.add(_shift.copy(shift).applyQuaternion(c.mesh.quaternion));
    if (tilt) c.mesh.quaternion.multiply(tilt);
    const shadow = this.bikeBlobs.get(c);
    if (shadow && tilt) {
      // undo the lean, the wheelie's shift and the lift, so it lies flat on the ground, and shrink it as the bike flies
      const lift = this.lift(c);
      _undo.copy(tilt).invert();
      shadow.blob.quaternion.copy(_undo);
      shadow.blob.position.set(0, shadow.y - lift, 0);
      if (shift) shadow.blob.position.sub(shift);
      shadow.blob.position.applyQuaternion(_undo);
      const k = 1 / (1 + lift);
      shadow.blob.scale.set(BIKE_BLOB_W_M * k, 1, BIKE_BLOB_L_M * k); // blob() sizes it by its scale
    }
    const look = this.looks.get(c);
    if (look && (look.paint !== c.color || look.decal !== c.decal || look.parts !== c.parts)) this.repaint(c, look);
    if (wheels) vehicleVisuals.sync(c, at);
  }
  /** How high the car's mesh sits at `at` (m): on the ground, or sunk into water, and how far it is in the air above that. */
  rideY(c: RenderedCar, at: Readonly<Pose> = c) {
    return this.groundY(c, at) + this.lift(c);
  }
  // how far the car is in the air (m): off a lip the game's own airtime owns it (c.air, #117 part 3), so a bike isn't lifted
  // twice; else the bike's drawn arc (render/bike-air.ts), which still hops it and flies it off the crests the game rides over
  private lift(c: Car) {
    return c.air > 0 ? c.air : (this.g.bike?.lift(c) ?? 0);
  }
  /** Where the car's wheels touch at `at` (m): the ground, or under the water's surface. */
  groundY(c: RenderedCar, at: Readonly<Pose> = c) {
    if (this.floats(c)) return this.hullY(at.x, at.z); // its waterline on the waves, or the bank it ran up onto
    return this.g.groundAt(at.x, at.z) - (c.wet ? WET_SINK_M : 0);
  }
  private hullY(x: number, z: number) {
    return Math.max(this.g.waterSurfaceAt!(x, z), this.g.groundAt(x, z));
  }
  private floats(c: Car) {
    return c.T.locomotion === Locomotion.WATER && !!this.g.waterSurfaceAt;
  }
  // the waves' tilt under a hull: the surface sampled a hull's half-length either way, so it rides the long waves and
  // shrugs off the short ones a point's slope would rock it on; beached, it lies along the bank
  private waterNormal(at: Readonly<Pose>) {
    const d = HULL_SPAN_M;
    return _wn
      .set(
        (this.hullY(at.x - d, at.z) - this.hullY(at.x + d, at.z)) / (2 * d),
        1,
        (this.hullY(at.x, at.z - d) - this.hullY(at.x, at.z + d)) / (2 * d),
      )
      .normalize();
  }
  // a respray: the procedural body's geometry carries its paint, the model its materials. A stock or workshop paint's body is
  // shared by every car in it and kept; a colour mixed to order gets a body of its own, disposed when it is painted over
  // the decal is projected onto the procedural body's painted shell, and hung on it, so it rolls with it; the model gets its own
  // only the stripes take their colour from the paint, and only light or dark, so a respray redraws them only when that flips:
  // a drag across the colour wheel would otherwise re-project them at every step
  private repaint(c: RenderedCar, look: Look) {
    const { carGeo, vehicleVisuals } = this.g,
      recolour = look.paint !== c.color,
      redecal =
        look.decal !== c.decal ||
        (recolour && c.decal === DECALS.STRIPES && stripeColour(look.paint) !== stripeColour(c.color));
    if (recolour) {
      const old = c.body.geometry;
      c.body.geometry = carGeo(c.type, c.color);
      if (!this.g.sharesCarGeo(look.paint)) old.dispose(); // a colour mixed to order: the body was this car's own
      c.body.material = this.g.carMat(c.color);
      vehicleVisuals.paint(c, c.color);
    }
    if (redecal) {
      disposeDecal(look.meshes);
      const shell = c.decal && carShellGeo(c.type);
      look.meshes = shell ? decalMeshes(c.decal!, c.color, [{ geometry: shell, toFrame: IDENTITY }]) : [];
      for (const m of look.meshes) c.body.add(m);
      vehicleVisuals.decorate(c, c.decal, c.color);
    }
    if (look.parts !== c.parts) {
      vehicleVisuals.setParts(c, c.parts);
      this.g.bodyMotion.setRide(c, rideOffsetM(c.parts));
    } // the garage and Skroten give a car a new object when a part changes
    look.paint = c.color;
    look.decal = c.decal;
    look.parts = c.parts;
    this.g.repainted(c);
  }
  /**
   * Lights the procedural cars' rear and head lamps from what `lampsOf` says (car-lamps.ts), once a frame. A car showing its model
   * lights the model's lamps instead (VehicleVisuals).
   */
  updateLamps(cars: readonly RenderedCar[], lampsOf: (c: Car) => LampState) {
    for (const c of cars) {
      const s = c.body.visible ? lampsOf(c) : null;
      this.light(c, this.rearLamps, 1, s && rearLook(s));
      this.light(c, this.headLamps, -1, s && headLook(s, c.parts));
    }
  }
  private light(c: RenderedCar, lamps: Map<Car, THREE.Mesh>, end: 1 | -1, look: THREE.Material | null) {
    let lamp = lamps.get(c);
    if (!look) {
      if (lamp) lamp.visible = false;
      return;
    }
    if (!lamp) {
      const geo = this.g.lampGeo(c.type, end);
      if (!geo) return;
      lamp = new THREE.Mesh(geo, look);
      c.body.add(lamp); // on the sprung body, so it rolls and pitches with it
      lamps.set(c, lamp);
    }
    lamp.material = look;
    lamp.visible = true;
  }
  /** Which model a new car of this type wears, if one: rolled from the meshes' own stream. */
  pickModel(type: CarType): VehicleId | undefined {
    return pickVariant(type, this.modelRnd());
  }
  /** Gives a new car its meshes, before the Fleet holds it: the procedural body, the police light bar, and its model if `assetId` names one. */
  attach(car: Car, assetId: VehicleId | undefined): RenderedCar {
    const { scene, carGeo, carMat, blob, barGeo, barMat, vehicleVisuals, bodyMotion } = this.g;
    const { type, T, color } = car,
      fallback = new THREE.Mesh(carGeo(type, color), carMat(color)),
      mesh = new THREE.Group();
    fallback.castShadow = true;
    // every body of a type has one shape, whatever its paint: its lines outlive a mixed colour's body, disposed on a respray
    fallback.userData[INK_SHARE_KEY] = 'car:' + type;
    mesh.add(fallback);
    // the fallback sits apart from the blob, so it can roll on its springs
    const shadow = T.twoWheel
      ? blob(mesh, BIKE_BLOB_W_M, BIKE_BLOB_L_M)
      : T.toy
        ? blob(mesh, RC_BLOB_W_M, RC_BLOB_L_M)
        : T.saddle
          ? blob(mesh, SADDLE_BLOB_W_M, SADDLE_BLOB_L_M)
          : type === 'buss'
            ? blob(mesh, 4, 16)
            : blob(mesh, 2.8, 5.8);
    if (T.twoWheel) this.bikeBlobs.set(car, { blob: shadow, y: shadow.position.y });
    if (type === 'polis') {
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(0, 1.62, 0.2);
      fallback.add(bar);
    }
    mesh.userData[INK_FLAG] = true; // the toon style inks the cars' creases, like the art direction lab
    const c = Object.assign(car, { mesh, body: fallback });
    scene.add(mesh);
    this.looks.set(c, { paint: color, decal: null, parts: c.parts, meshes: [] });
    bodyMotion.add(c, T.suspension, fallback);
    if (T.buzzM) bodyMotion.setBuzz(c, T.buzzM);
    bodyMotion.setRide(c, rideOffsetM(c.parts));
    if (assetId) vehicleVisuals.attach(c, assetId, fallback, color); // before placeCar, so a car that comes with a decal hands it to its model too
    this.placeCar(c);
    return c;
  }
  /** Disposes a car's meshes; the Fleet takes the car itself out of the list. */
  detach(c: RenderedCar) {
    const { scene, vehicleVisuals, bodyMotion } = this.g;
    // the renderer's objects for a mesh listen on its shared geometry and paint, so only its own dispose event frees them;
    // before the model, its parts and the decals come off the car, or the walk would miss them (#2149)
    c.mesh.traverse(o => o.dispose());
    vehicleVisuals.dispose(c);
    const look = this.looks.get(c);
    if (look && !this.g.sharesCarGeo(look.paint)) c.body.geometry.dispose(); // its own body, in a colour mixed to order
    disposeDecal(look?.meshes ?? []);
    this.looks.delete(c);
    this.rearLamps.delete(c); // its meshes go with the car's; the geometry and materials are shared
    this.headLamps.delete(c);
    this.bikeBlobs.delete(c);
    bodyMotion.remove(c);
    scene.remove(c.mesh);
  }
}
