// The garage's showroom (#3): while the garage is open, the camera sees only its own layer, which holds a dark
// round room with a turntable, the car on the lift and the lights. Everything else (the workshop, the lot, the sky) stays on
// layer 0, out of the picture, so the car stands alone. Dragging turns the car's model and the plate, not the car itself.
// The room has lamps of its own, the same at any hour (lit, #1878).
import * as THREE from 'three';
import { makeRnd } from '#world/random';
import { col, LEGACY_LIGHT } from '#world/three-legacy';
import { SHOWROOM_LAYER, SHOWROOM_SIDE } from './camera-rig';
import { oilTexture } from './car-damage';
import { smokeTexture } from './puffs';

const ROOM_R_M = 15, // takes in the camera, which stands 7 m off a Volvo 240 about 10 m off the tractor, and at most 11.2 m (camera-rig.ts)
  ROOM_H_M = 7,
  PLATE_R_M = 3.1, // a Volvo 240 is 4.8 m long
  PLATE_TOP_M = 0.012, // just over the floor, so the wheels stand on it
  MARKS = 16, // studs round the plate's rim, which show it turn
  SMOKE_RATE = 12, // dust puffs a second while the plate spins fast
  SMOKE_LIFE_S = 1.1, // how long one hangs about (s)
  SMOKE_N = Math.ceil(SMOKE_RATE * SMOKE_LIFE_S * 1.2 * 1.2), // dust puffs in the pool: rate x longest life (1.2 x SMOKE_LIFE_S) x 1.2 spare
  SPIN_DUST_RAD_S = 0.8, // a spin faster than this kicks dust off the tyres (rad/s)
  // where the props stand round the room, from the side across the car from the camera (rad; below 0 is left on screen)
  TYRES_RAD = -0.55,
  DRUM_RAD = -0.36,
  SIGN_RAD = 0.12,
  SIGN_R_M = 10.5, // stood off the wall: the camera looks down, so it sees little of the wall itself (m)
  OIL_SPREAD_RAD = 0.9; // the far oil pools lie this far either side of the far side, where the camera sees the floor
// the room's own light (#1878), the same at any hour: the lamps under the ceiling, from above the camera's side of the car and
// a little to its left, so the paint shows its shape, and the fill they throw back off the walls and the dark floor. In r128
// units, as the day's (render/daylight.ts): about a clear noon's
const LAMP_I = 0.95 * LEGACY_LIGHT,
  FILL_I = 0.62 * LEGACY_LIGHT,
  LAMP_OUT = 0.7, // how far towards the camera the lamps' light comes from, per unit up
  LAMP_TURN_RAD = 0.5, // and how far round to the camera's left (rad)
  LAMP = col(0xfff4e6),
  FILL_SKY = col(0xf2f0ea),
  FILL_FLOOR = col(0x3a3833);
/** the garage's room is lit by lamps, not by the day: the car on the lift shows its lamps and neon as in this dark (0 to 1, as lightLevel's) */
export const SHOWROOM_DARK = 0.85;
const _sunColour = new THREE.Color(),
  _sunAt = new THREE.Vector3(),
  _sky = new THREE.Color(),
  _ground = new THREE.Color();
let meshCount = 0; // meshes on the car, counted as they're put on the showroom's layer: a new one means measure it again
// one function, not a closure a frame
const enableShowroom = (o: THREE.Object3D) => {
  o.layers.enable(SHOWROOM_LAYER);
  if ((o as THREE.Mesh).isMesh) meshCount++;
};
const _box = new THREE.Box3(),
  _part = new THREE.Box3(),
  _q = new THREE.Quaternion(),
  _puffAt = new THREE.Vector3();
// what the car takes up, for Showroom.measure; leaves out what doesn't write depth: the soft shadow under it, 5.8 m long under
// every car (models.ts blob), and overlays lying on the body
const measureMesh = (o: THREE.Object3D) => {
  const m = o as THREE.Mesh;
  if (!m.isMesh || (m.material as THREE.Material).depthWrite === false) return;
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  _box.union(_part.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld));
};

/** One dust puffs: where and when it started, and how it drifts from there. */
interface Puff {
  sprite: THREE.Sprite;
  t0: number; // s when it started
  life: number; // s
  x0: number;
  y0: number;
  z0: number;
  vx: number; // m/s
  vz: number;
}

/** What the showroom draws into. */
export interface ShowroomDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  // the world's lights, which light the room too while it draws (lit)
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
}

/** The showroom round the car on the lift; `update` shows it, puts it under the car, and turns the plate with it. */
export class Showroom {
  private readonly g: ShowroomDeps;
  private readonly room = new THREE.Group();
  private readonly plate = new THREE.Group();
  private car: THREE.Object3D | null = null; // the car mesh on the showroom's layer
  private measuredMeshes = -1; // how many meshes the car had when it was last measured
  /** The car on the plate, measured upright and facing north (m): how tall it stands and its longest side, for the camera. */
  readonly size = { height: 0, length: 0 };
  private readonly rnd = makeRnd(527); // the oil's and the dust's own stream
  private readonly puffs: Puff[] = [];
  private puffI = 0;
  private puffsOwed = 0; // the fraction of a puff carried between frames
  private lastYaw = 0;
  private lastT = 0;
  // the tyres, the drum, the sign and the oil: turned with the car, so they stand beyond it from the camera however the lift faces
  private readonly dressing = new THREE.Group();
  private readonly lampFrom = new THREE.Vector3(0, 1, 0); // the way to the lamps from the car, a unit vector

  constructor(g: ShowroomDeps) {
    this.g = g;
    const wall = new THREE.MeshBasicMaterial({ color: '#23221e', side: THREE.BackSide, fog: false }),
      floor = new THREE.MeshStandardMaterial({ color: '#262521', roughness: 0.95, fog: false }),
      tube = new THREE.MeshBasicMaterial({ color: '#fffbe8', fog: false });
    const add = (o: THREE.Mesh, parent: THREE.Object3D = this.room) => {
      parent.add(o);
      return o;
    };
    add(new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R_M, ROOM_R_M, ROOM_H_M, 48, 1, true), wall)).position.y =
      ROOM_H_M / 2;
    const band = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(ROOM_R_M - 0.05, ROOM_R_M - 0.05, 1.3, 48, 1, true),
        new THREE.MeshBasicMaterial({ color: '#191815', side: THREE.BackSide, fog: false }),
      ),
    );
    band.position.y = 0.65;
    const ceiling = add(
      new THREE.Mesh(
        new THREE.CircleGeometry(ROOM_R_M, 48),
        new THREE.MeshBasicMaterial({ color: '#1b1a17', fog: false }),
      ),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM_H_M;
    const ground = add(new THREE.Mesh(new THREE.CircleGeometry(ROOM_R_M, 48), floor));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.004;
    for (const x of [-2.4, 0, 2.4])
      add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 3.4), tube)).position.set(x, ROOM_H_M - 0.6, 0);

    // the turntable: a dark plate with Skroten's orange ring and studs round the rim
    const top = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(PLATE_R_M, PLATE_R_M + 0.06, PLATE_TOP_M, 72),
        new THREE.MeshStandardMaterial({ color: '#1f1e1b', roughness: 0.55, metalness: 0.35, fog: false }),
      ),
      this.plate,
    );
    top.position.y = PLATE_TOP_M / 2;
    const ring = add(
      new THREE.Mesh(
        new THREE.RingGeometry(PLATE_R_M - 0.42, PLATE_R_M - 0.26, 72),
        new THREE.MeshBasicMaterial({ color: '#e8792b', fog: false }),
      ),
      this.plate,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = PLATE_TOP_M + 0.002;
    const edge = add(
      new THREE.Mesh(
        new THREE.TorusGeometry(PLATE_R_M + 0.04, 0.03, 8, 96),
        new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.4, metalness: 0.4, fog: false }),
      ),
      this.plate,
    );
    edge.rotation.x = Math.PI / 2;
    edge.position.y = PLATE_TOP_M;
    const studGeo = new THREE.BoxGeometry(0.16, 0.01, 0.05),
      studMat = new THREE.MeshBasicMaterial({ color: '#f2c230', fog: false });
    for (let i = 0; i < MARKS; i++) {
      const a = (i / MARKS) * Math.PI * 2,
        stud = add(new THREE.Mesh(studGeo, studMat), this.plate);
      stud.position.set(Math.cos(a) * (PLATE_R_M - 0.13), PLATE_TOP_M + 0.004, Math.sin(a) * (PLATE_R_M - 0.13));
      stud.rotation.y = -a;
    }
    this.dress();
    this.room.add(this.plate);
    this.room.traverse(o => o.layers.set(SHOWROOM_LAYER));
    this.room.visible = false;
    g.scene.add(this.room);
  }

  /**
   * Every frame. `car` is the car mesh on the lift while the garage is open, else null; `yaw` the way its model faces (rad, as
   * Car.h: 0 is north), so the plate turns with it; `facing` the way the car itself faces (rad, as Car.h), which the camera
   * stands off (camera-rig.ts).
   */
  update(car: THREE.Object3D | null, yaw: number, facing: number) {
    const { scene, groundAt } = this.g;
    if (car !== this.car) {
      this.measuredMeshes = -1;
      if (this.car) this.car.traverse(o => o.layers.disable(SHOWROOM_LAYER));
      if (car) scene.traverse(o => (o as THREE.Light).isLight && o.layers.enable(SHOWROOM_LAYER)); // the lights light every layer they're on
      this.car = car;
    }
    this.room.visible = !!car;
    if (!car) return;
    // every frame, not only on a pick: a decal tried on, the model still loading when the garage opened, its glass's cracks
    // and the toon style's ink all hang new meshes on the car, some deep inside it, when they're ready
    meshCount = 0;
    car.traverse(enableShowroom);
    if (meshCount !== this.measuredMeshes) this.measure(car);
    const { x, z } = car.position;
    this.room.position.set(x, groundAt(x, z), z);
    this.plate.rotation.y = -yaw;
    // the camera stands off the car at SHOWROOM_SIDE, so the side across the car from it lies a quarter turn on: the dressing's
    // angle 0 goes there
    this.dressing.rotation.y = Math.PI / 2 - facing - SHOWROOM_SIDE;
    // the camera stands off the car along (-sin, cos) of its yaw (camera-rig.ts)
    const lampYaw = facing + SHOWROOM_SIDE - LAMP_TURN_RAD;
    this.lampFrom.set(-Math.sin(lampYaw) * LAMP_OUT, 1, Math.cos(lampYaw) * LAMP_OUT).normalize();
    this.spinDust(yaw);
  }

  /**
   * Draws with `draw`. While the garage is open, the world's sun and sky light take the lamps' colour, strength and direction
   * for the draw, and get the day's back after it, also when it throws: the car looks the same at any hour, and the world
   * drawn on the next frame is lit as ever. The same two lights rather than lamps of its own, as three builds each
   * material's shader for the lights that light it: a light more or less in the showroom would rebuild the car's and the
   * room's on every opening and closing. The sun's shadow stays, of what's on the showroom's layer only (three r187's
   * ShadowNode draws with the camera's layers). The lamps' colour and strength reach the shader once a frame, at the first
   * render that uses them: anything that drew this scene before the main draw in the same frame would keep the day's.
   */
  lit(draw: () => void) {
    if (!this.car) return draw();
    const { sun, hemi } = this.g,
      sunI = sun.intensity,
      hemiI = hemi.intensity;
    _sunColour.copy(sun.color);
    _sunAt.copy(sun.position);
    _sky.copy(hemi.color);
    _ground.copy(hemi.groundColor);
    sun.intensity = LAMP_I;
    sun.color.copy(LAMP);
    // as far off as the day's sun, so the shadow's depth (render/sun-shadow.ts) still takes the car in
    sun.position.copy(sun.target.position).addScaledVector(this.lampFrom, _sunAt.distanceTo(sun.target.position));
    hemi.intensity = FILL_I;
    hemi.color.copy(FILL_SKY);
    hemi.groundColor.copy(FILL_FLOOR);
    try {
      draw();
    } finally {
      sun.intensity = sunI;
      sun.color.copy(_sunColour);
      sun.position.copy(_sunAt);
      hemi.intensity = hemiI;
      hemi.color.copy(_sky);
      hemi.groundColor.copy(_ground);
    }
  }

  // the workshop round the room, beyond the car from the camera (angle 0 in the dressing): a stack of tyres and an oil drum by
  // the wall on the left, clear of the garage panel on the right of the screen, a sign leant up beyond the car, and oil on the floor. Also the dust pool the
  // spinning plate throws off. An angle below 0 is left of the car on screen.
  private dress() {
    const { room, dressing } = this,
      at = (r: number, a: number) => new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    const tyre = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.9, fog: false }),
      hub = new THREE.MeshStandardMaterial({ color: '#4a4a4f', roughness: 0.8, fog: false }),
      drum = new THREE.MeshStandardMaterial({ color: '#2d5a8c', roughness: 0.5, metalness: 0.3, fog: false }),
      stack = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.12, 12, 32), tyre);
      t.rotation.x = Math.PI / 2;
      t.position.y = 0.12 + i * 0.24;
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 16), hub);
      h.position.y = t.position.y;
      stack.add(t, h);
    }
    stack.position.copy(at(11.2, TYRES_RAD));
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 20), drum);
    barrel.position.set(0, 0.45, 0);
    barrel.position.add(at(10.6, DRUM_RAD));
    dressing.add(stack, barrel);

    // the sign, not yet hung: stood on the floor and leant back a little, its face to the middle of the room
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d')!;
    cv.width = 1024;
    cv.height = 256;
    c.fillStyle = '#1f5fa8';
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#ffffff';
    c.font = 'bold 140px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('SKROTEN · VERKSTAN', 512, 132, 980);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.6),
        new THREE.MeshBasicMaterial({ map: tex, fog: false }),
      ),
      sp = at(SIGN_R_M, SIGN_RAD);
    sign.position.set(sp.x, 0.32, sp.z);
    sign.lookAt(0, 0.32, 0);
    sign.rotateX(-0.2); // leant back
    dressing.add(sign);

    // oil pools on the floor round the plate
    const oil = new THREE.MeshBasicMaterial({
      map: oilTexture(),
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    for (let i = 0; i < 4; i++) {
      const s = 0.9 + this.rnd() * 1.1,
        m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), oil),
        // two beyond the plate, and two on the camera's side of it, close enough to see the oil shine
        near = i >= 2,
        p = near
          ? at(PLATE_R_M + 0.9 + this.rnd() * 1.2, Math.PI + (this.rnd() < 0.5 ? -1 : 1) * (0.5 + this.rnd() * 0.4))
          : at(5 + this.rnd() * 6.5, (this.rnd() * 2 - 1) * OIL_SPREAD_RAD);
      m.rotation.set(-Math.PI / 2, 0, this.rnd() * Math.PI * 2); // each pool turned its own way, so they don't look stamped
      m.position.set(p.x, 0.012, p.z);
      dressing.add(m);
    }
    room.add(dressing);

    // the dust pool: sprites hidden until the plate spins fast
    const puffTex = smokeTexture();
    for (let i = 0; i < SMOKE_N; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: puffTex,
          color: 0xd8d4c8,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          fog: false,
        }),
      );
      sprite.visible = false;
      sprite.layers.set(SHOWROOM_LAYER);
      room.add(sprite);
      this.puffs.push({ sprite, t0: 0, life: 1, x0: 0, y0: 0, z0: 0, vx: 0, vz: 0 });
    }
  }

  // while the plate turns fast, a few puffs come off its rim, rise and fade
  private spinDust(yaw: number) {
    const now = performance.now() / 1000,
      dt = Math.max(1e-3, now - this.lastT),
      turn = Math.abs(Math.atan2(Math.sin(yaw - this.lastYaw), Math.cos(yaw - this.lastYaw)));
    this.lastYaw = yaw;
    this.lastT = now;
    if (turn / dt > SPIN_DUST_RAD_S) this.puffsOwed += Math.min(dt, 0.1) * SMOKE_RATE;
    for (; this.puffsOwed >= 1; this.puffsOwed--) {
      const a = this.rnd() * Math.PI * 2,
        p = _puffAt
          .set(Math.cos(a) * (PLATE_R_M - 0.3), PLATE_TOP_M + 0.1, Math.sin(a) * (PLATE_R_M - 0.3))
          .applyEuler(this.plate.rotation),
        puff = this.puffs[this.puffI];
      this.puffI = (this.puffI + 1) % SMOKE_N;
      puff.x0 = p.x;
      puff.y0 = p.y;
      puff.z0 = p.z;
      puff.vx = (this.rnd() - 0.5) * 0.6;
      puff.vz = (this.rnd() - 0.5) * 0.6;
      puff.t0 = now;
      puff.life = SMOKE_LIFE_S * (0.8 + this.rnd() * 0.4);
      puff.sprite.visible = true;
    }
    for (const puff of this.puffs) {
      if (!puff.sprite.visible) continue;
      const a = now - puff.t0,
        k = a / puff.life;
      if (k >= 1) {
        puff.sprite.visible = false;
        continue;
      }
      puff.sprite.position.set(puff.x0 + puff.vx * a, puff.y0 + 0.5 * a, puff.z0 + puff.vz * a);
      puff.sprite.scale.setScalar(0.4 + k * 1.2);
      puff.sprite.material.opacity = (1 - k) * 0.45;
    }
  }

  // in the car's own frame, so turning it on the plate doesn't change the size and the camera doesn't breathe as it spins.
  // Only when the car gets a new mesh: the model loading after the garage opened, or a decal tried on
  private measure(car: THREE.Object3D) {
    _q.copy(car.quaternion);
    car.quaternion.identity();
    car.updateMatrixWorld(true);
    _box.makeEmpty();
    car.traverseVisible(measureMesh); // not the parts kept hidden, such as the stand-in body under a car's model
    car.quaternion.copy(_q);
    car.updateMatrixWorld(true);
    this.size.height = _box.isEmpty() ? 0 : _box.max.y - car.position.y;
    this.size.length = _box.isEmpty() ? 0 : Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z);
    this.measuredMeshes = meshCount;
  }
}
