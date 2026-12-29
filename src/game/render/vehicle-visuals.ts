import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { LampState } from '#game/car-lamps';
import { NO_FLAT } from '#game/cars';
import { type CarParts, noParts, PART_SLOTS, type PartSlot } from '#game/sim/car-part-types';
import { STEP_S } from '#game/sim/fixed-step';
import { frontAxleAngle } from '#game/sim/handling';
import type { LoadCounter } from '#game/sim/loader';
import { DECALS, type Decal } from '#game/sim/paint-jobs';
import { paintLook } from '#game/sim/parts/finish';
import { rideOffsetM } from '#game/sim/parts/suspension';
import { projectOnBody } from './body-projection';
import { PART_DRAWERS, type PartDrawer, type PartFrame, type PartTarget } from './car-parts';
import { LAMP_GROUPS, type Lamp, type LampGroup, LampLook, type LitLook } from './lamp-look';
import { decalMeshes, disposeDecal } from './paint-decals';
import { ownedFor, restyle, setPaintOf } from './paint-looks';
import type { Pose } from './smoothing';
import {
  BEACON_PARTS,
  BODY_NODE,
  type DoorOutline,
  isPaintedPanel,
  kitOf,
  STEERING_NODE,
  type VehicleId,
  type VehicleLamps,
  vehicleDefinition,
  WHEEL_NODES,
} from './vehicle-registry';

// below SLIDE_FROM_MS a car's drawn front wheels show only its turn, from SLIDE_FULL_MS also its slide (m/s)
const SLIDE_FROM_MS = 1,
  SLIDE_FULL_MS = 3;

type Car = {
  mesh: THREE.Object3D;
  x: number;
  z: number;
  h: number;
  saleKr?: number;
  flat?: number;
  parts?: CarParts;
  v?: number;
  yr?: number;
}; // v, yr: speed and yaw rate; flat: the burst tyre, as on the sim's Car
type Definition = NonNullable<ReturnType<typeof vehicleDefinition>>;
// y: the pivot's height with the tyre whole; lift: how far its spring has it from there (m, up; liftWheels); steered:
// inside the model's steering node, which turns it
type Wheel = {
  pivot: THREE.Group;
  spin: THREE.Group;
  front: boolean;
  radius: number;
  y: number;
  lift: number;
  steered: boolean;
  travel: number;
};
/** A model's steering node (STEERING_NODE), how it sits straight ahead, and the axis it turns about, in its own frame. */
type Steering = { node: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3 };
const _turn = new THREE.Quaternion();

type View = {
  car: Car;
  definition: Definition;
  fallback: THREE.Mesh;
  status: 'idle' | 'loading' | 'loaded' | 'failed';
  root?: THREE.Group;
  wheels: Wheel[];
  materials: Set<THREE.Material>;
  beacons: THREE.MeshStandardMaterial[];
  lamps: Lamp[];
  selected: boolean;
  removed: boolean;
  undress?: () => void; // frees what onBody added to the model
  x: number;
  z: number;
  heading: number;
  squashed: number; // the wheel drawn flat, as Car.flat names it: NO_FLAT for none
  distance: number;
  color?: string;
  decal: Decal | null; // Plåt-Pelle's decal, and its meshes on the loaded model's body
  decals: THREE.Mesh[];
  parts: CarParts; // the car's parts, as last handed over; drawn on the model once it has loaded
  moving: { drawer: PartDrawer; id: string }[]; // the worn parts that animate (a drawer's tick), set when they are fitted
  target?: PartTarget; // the model and materials the drawers work on, made once with the model
  lastSpeed: number; // the car's speed when it last changed (m/s), for the acceleration the moving parts read
  sinceSpeedS: number; // time since the speed last changed (s): it changes only on a sim step, not every frame
  longAcc: number; // the acceleration last measured over those steps (m/s²)
  steering?: Steering;
  steer: number; // rad the front wheels are turned, as last synced
};
const DETAIL_RANGE_M = 120,
  DETAIL_KEEP_M = 15, // a detailed car keeps its model until it is this much further away than the next candidate, so it doesn't pop back and forth
  DETAIL_CAP_COARSE = 3,
  DETAIL_CAP_DESKTOP = 8,
  REFRESH_SECONDS = 0.35,
  // a part casts a shadow only if it has this much surface (m²): the body, the bumpers, the trim; not lamps, grilles,
  // rims or beacons, whose shadows are a texel or two at the game's shadow resolution (about 0.1 m) but cost a draw call
  // each. Area, not size: a part merged per material (tools/vehicle-parts.ts) spans the whole car however small it is.
  SHADOW_MIN_AREA_M2 = 1,
  FLAT_SQUASH = 0.7; // a flat tyre's height, as a share of a whole one; it sinks to keep touching the ground
// Lamp colours (#304, sRGB): warm halogen on the old cars, a cooler white on the XC70s, deep red tails, amber hazards.
const LAMP_COLOURS: Record<LampGroup, number> = { head: 0xffe7c2, rear: 0xc4101a, reverse: 0xfff8f0, hazard: 0xff9a1f },
  COOL_HEAD = 0xf2f4ff,
  // emissive intensities, picked by eye in daylight: a dipped or position lamp reads as switched on, a brake light
  // clearly brighter than the tail beside it. Lit lamps skip tone mapping, which bleaches a bright red to pink.
  LAMP_RUN_I = 0.5,
  LAMP_FULL_I = 2;
const areas = new WeakMap<THREE.BufferGeometry, number>(),
  _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _c = new THREE.Vector3();
/** A geometry's surface area in its own units, once per geometry: the models' clones share theirs. */
function surfaceArea(geometry: THREE.BufferGeometry) {
  let area = areas.get(geometry);
  if (area !== undefined) return area;
  const position = geometry.attributes.position!,
    index = geometry.index,
    count = index ? index.count : position.count;
  area = 0;
  for (let i = 0; i + 2 < count; i += 3) {
    _a.fromBufferAttribute(position, index ? index.getX(i) : i);
    _b.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1).sub(_a);
    _c.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2).sub(_a);
    area += _b.cross(_c).length() / 2;
  }
  areas.set(geometry, area);
  return area;
}
/** The body and the tyres always cast; glass never does (a car's shadow is its shell); other parts by their area. */
function castsShadow(node: THREE.Mesh) {
  if (node.name === BODY_NODE || (WHEEL_NODES as readonly string[]).includes(node.name)) return true;
  return !node.name.startsWith('glass_') && surfaceArea(node.geometry) >= SHADOW_MIN_AREA_M2;
}
/** How a lamp group looks for state s: headlights dipped or full, tails run or brake, the others on or off. */
function lookOf(group: LampGroup, s: LampState): LampLook {
  if (group === LAMP_GROUPS.HEAD) return s.head >= 0.5 ? LampLook.FULL : s.head > 0 ? LampLook.RUN : LampLook.OFF;
  if (group === LAMP_GROUPS.REAR) return s.brake ? LampLook.FULL : s.rear > 0 ? LampLook.RUN : LampLook.OFF;
  return s[group] ? LampLook.FULL : LampLook.OFF;
}
// Rendering owns resource lifetime; no simulation or gameplay rules are mutated.
/** Draws wheel `flat` of the view's model flat, and the others whole; wheels are in WHEEL_NODES' order, as Car.flat's are. */
function squash(view: View, flat: number) {
  for (let i = 0; i < view.wheels.length; i++) {
    const w = view.wheels[i]!,
      s = i === flat ? FLAT_SQUASH : 1;
    w.pivot.scale.y = s;
    w.pivot.position.y = w.y + w.lift - (1 - s) * w.radius;
  }
  view.squashed = flat;
}

export class VehicleVisuals {
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly templates = new Map<string, Promise<THREE.Group>>();
  private readonly views: View[] = [];
  private readonly records = new WeakMap<Car, View>();
  private elapsed = REFRESH_SECONDS;
  private time = 0;
  // lit variants of each lamp material, shared by every car of a model: a car's lamps swap materials, never clone them.
  // At most two per lamp material, colour and dimming of the fleet (about 40), kept for the page's life like the templates. By
  // colour too, as a bolt-on's lens is one material on every model and lights in each model's headlight colour (an XC70's
  // is cooler), and by dimming, as a smoked tail light is its stock lens dimmed (#460)
  private readonly lit = new Map<THREE.Material, Map<string, Record<LitLook, THREE.Material>>>();
  // onBody hands out each loaded model's sprung body, the part that rolls and pitches without the wheels; what it adds to
  // the model it may free in the function it returns, which runs when the car goes. lampsOf says what a car's lamps show
  // this frame (car-lamps.ts); without it the lamps stay as modelled.
  constructor(
    private readonly coarse: boolean,
    private readonly onBody?: (car: Car, body: THREE.Object3D) => (() => void) | undefined,
    private readonly lampsOf?: (car: Car) => LampState,
    private readonly calmMotion?: () => boolean, // reduced motion: the moving parts (blinking, swinging) hold still
  ) {}
  private readonly partFrame: PartFrame = { timeS: 0, dt: 0, calm: false, longAcc: 0, latAcc: 0 };
  private models: LoadCounter | null = null;
  private beforeFetch: (() => Promise<void>) | null = null;
  /**
   * Counts each model as it's fetched, for the loader's sign (#542): one ask per model, settled when it's in or failed.
   * `beforeFetch` runs before each fetch, and its rejection fails the model: `?dev&loading=` slows or fails them with it.
   */
  countModels(counter: LoadCounter, beforeFetch?: () => Promise<void>) {
    this.models = counter;
    this.beforeFetch = beforeFetch ?? null;
  }
  /** A model's loaded scene, fetched and parsed once and shared: clone it, or read it without changing it. */
  template(definition: { id: string; url: string }) {
    let task = this.templates.get(definition.id);
    if (!task) {
      const fetch = () => this.loader.loadAsync(definition.url);
      // fetched at once unless something waits first, so the load starts in this call as it always has
      task = (this.beforeFetch ? this.beforeFetch().then(fetch) : fetch()).then(g => g.scene);
      this.templates.set(definition.id, task);
      const models = this.models;
      if (models) {
        models.ask();
        task.then(
          () => models.settle(),
          () => models.settle(true),
        );
      }
    }
    return task;
  }
  private loadModel(view: View) {
    if (view.status !== 'idle') return;
    view.status = 'loading';
    this.template(view.definition)
      .then(template => {
        if (view.removed) return;
        const root = template.clone(true);
        root.updateMatrixWorld(true);
        const nodes = WHEEL_NODES.map(name => root.getObjectByName(name));
        if (nodes.some(n => !n) || !root.getObjectByName(BODY_NODE)) throw new Error('Missing body/wheel nodes');
        const steer = root.getObjectByName(STEERING_NODE);
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i]!,
            pivot = new THREE.Group(),
            spin = new THREE.Group(),
            holder = steer && node.parent === steer ? steer : root; // a front wheel in the fork turns with it
          holder.attach(node); // preserve the supported parent transforms, including scale
          pivot.position.copy(node.position);
          node.removeFromParent();
          node.position.set(0, 0, 0);
          spin.add(node);
          pivot.add(spin);
          holder.add(pivot);
          const front = i < 2,
            def = view.definition;
          view.wheels.push({
            pivot,
            spin,
            front,
            radius: front && 'frontRadius' in def ? def.frontRadius : def.radius,
            y: pivot.position.y,
            lift: 0,
            steered: holder !== root,
            travel: 0,
          });
        }
        if (steer) {
          const rake = THREE.MathUtils.degToRad('rakeDeg' in view.definition ? view.definition.rakeDeg : 0);
          root.attach(steer);
          view.steering = {
            node: steer,
            rest: steer.quaternion.clone(),
            axis: new THREE.Vector3(0, Math.cos(rake), Math.sin(rake)), // up, leaning back towards +z
          };
        }
        view.squashed = NO_FLAT; // the new wheels are whole: update squashes the flat one
        const body = root.getObjectByName(BODY_NODE)!,
          sprung = new THREE.Group();
        root.attach(body);
        sprung.add(body);
        root.add(sprung);
        const lamps: VehicleLamps = view.definition.lamps,
          cool = 'coolHead' in view.definition && view.definition.coolHead;
        root.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          const group = (Object.keys(lamps) as LampGroup[]).find(g => lamps[g]?.includes(node.name));
          if (group && !Array.isArray(node.material)) {
            const lit = this.litVariants(
              node.material,
              group === LAMP_GROUPS.HEAD && cool ? COOL_HEAD : LAMP_COLOURS[group],
            );
            view.lamps.push({ mesh: node, group, off: node.material, lit, look: LampLook.OFF });
          }
          node.castShadow = !this.coarse && castsShadow(node);
          node.receiveShadow = true;
          if (view.definition.police && BEACON_PARTS.test(node.name)) {
            node.material = node.material.clone();
            view.materials.add(node.material);
            node.material.emissive.set(0x176cff).convertSRGBToLinear();
            view.beacons.push(node.material);
          }
        });
        view.root = root;
        view.car.mesh.add(root);
        view.status = 'loaded';
        view.undress = this.onBody?.(view.car, sprung);
        if (view.color) this.paint(view.car, view.color);
        if (view.decal) this.dress(view);
        if (Object.keys(view.parts).length) this.fit(view); // stock parts need no drawing
        this.updateVisibility(view);
      })
      .catch(error => {
        if (!view.removed) {
          view.status = 'failed';
          console.warn('Vehicle asset failed:', view.definition.id, error);
        }
      });
  }
  // `intensityScale` dims the running look of a lamp a part has smoked, never its full one: brake lights stay readable (#460)
  private litVariants(off: THREE.Material, colour: number, intensityScale = 1) {
    let byLook = this.lit.get(off);
    if (!byLook) {
      byLook = new Map();
      this.lit.set(off, byLook);
    }
    const key = `${colour}:${intensityScale}`;
    let variants = byLook.get(key);
    if (!variants) {
      const make = (intensity: number) => {
        const m = off.clone() as THREE.MeshStandardMaterial;
        m.emissive.set(colour).convertSRGBToLinear();
        m.emissiveIntensity = intensity;
        m.toneMapped = false;
        return m;
      };
      variants = { [LampLook.RUN]: make(LAMP_RUN_I * intensityScale), [LampLook.FULL]: make(LAMP_FULL_I) };
      byLook.set(key, variants);
    }
    return variants;
  }
  private light(view: View, s: LampState) {
    for (const lamp of view.lamps) {
      const look = lookOf(lamp.group, s);
      if (look === lamp.look) continue;
      lamp.look = look;
      lamp.mesh.material = look === LampLook.OFF ? lamp.off : lamp.lit[look];
    }
  }
  private updateVisibility(view: View) {
    const visible = view.selected && view.status === 'loaded';
    view.fallback.visible = !visible;
    if (view.root) view.root.visible = visible;
  }
  paint(car: Car, color: string) {
    const view = this.records.get(car);
    if (!view || view.definition.police || 'bakedPaint' in view.definition) return;
    view.color = color;
    if (!view.root) return;
    const body = view.root.getObjectByName(BODY_NODE);
    // the finish Plåt-Pelle put over the paint, if any, decides the look (sim/parts/finish.ts); the same look as the finish drawer's
    const look = paintLook(view.parts[PART_SLOTS.FINISH], color);
    const recolor = (material: THREE.MeshStandardMaterial) => {
      // the driver's view's clipped clone is the cockpit's own (cockpit.ts): recoloured where it is, as a clone would keep a
      // copy of its clip planes, frozen where the cut was, and the cockpit disposes it and repaints these when you leave
      const clipped = !!material.clippingPlanes?.length,
        m = clipped ? material : ownedFor(view.materials, material, look);
      m.color.set(color).convertSRGBToLinear();
      setPaintOf(m, color); // so a finish put on later knows the paint
      restyle(m, look);
      return m;
    };
    body?.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !isPaintedPanel(node.name)) return;
      node.material = Array.isArray(node.material) ? node.material.map(recolor) : recolor(node.material);
    });
  }
  /** Puts Plåt-Pelle's decal on the car's model, or takes it off (null); `paint` is the car's colour, which the stripes' colour follows. */
  decorate(car: Car, decal: Decal | null, paint: string) {
    const view = this.records.get(car);
    if (!view || view.definition.police) return;
    view.decal = decal;
    view.color = paint;
    if (view.root) this.dress(view);
  }
  /** Fits the car's parts on its model (render/car-parts/), or keeps them for when it has loaded. A new `parts` object means a change. */
  setParts(car: Car, parts: CarParts) {
    const view = this.records.get(car);
    if (!view || view.definition.police) return;
    view.parts = parts;
    this.fit(view);
  }
  private fit(view: View) {
    if (!view.root) return;
    const root = view.root,
      cool = 'coolHead' in view.definition && view.definition.coolHead,
      target: PartTarget = {
        root,
        materials: view.materials,
        lamps: view.lamps,
        lit: (lamp, off, colour, intensityScale) =>
          this.litVariants(
            off,
            colour ?? (lamp.group === LAMP_GROUPS.HEAD && cool ? COOL_HEAD : LAMP_COLOURS[lamp.group]),
            intensityScale,
          ),
        modelId: view.definition.id,
        kit: kitOf(view.definition),
        body: root.getObjectByName(BODY_NODE) ?? undefined,
        rideOffsetM: rideOffsetM(view.parts),
        shade: mesh => {
          mesh.castShadow = !this.coarse && castsShadow(mesh);
          mesh.receiveShadow = true;
        },
        lamp: (mesh, group) => this.addLamp(view, mesh, group),
      };
    view.target = target;
    view.moving = [];
    // parts fitted on a standing car start from its speed now, not the one it had when it was attached
    view.lastSpeed = view.car.v ?? 0;
    view.sinceSpeedS = 0;
    view.longAcc = 0;
    for (const slot of Object.keys(PART_DRAWERS) as PartSlot[]) {
      const drawer = PART_DRAWERS[slot],
        id = view.parts[slot];
      drawer.apply(target, id ?? null);
      if (id && drawer.tick) view.moving.push({ drawer, id });
    }
    if (view.color) this.paint(view.car, view.color); // a part painted with the car takes its colour
  }
  // a part's mesh that lights with the car's lamps of a group, like the model's own; the function it returns takes it off the car
  private addLamp(view: View, mesh: THREE.Mesh, group: LampGroup) {
    const off = mesh.material as THREE.Material,
      cool = 'coolHead' in view.definition && view.definition.coolHead,
      lamp: Lamp = {
        mesh,
        group,
        off,
        lit: this.litVariants(off, group === LAMP_GROUPS.HEAD && cool ? COOL_HEAD : LAMP_COLOURS[group]),
        look: LampLook.OFF,
      };
    view.lamps.push(lamp);
    return () => {
      const at = view.lamps.indexOf(lamp);
      if (at >= 0) view.lamps.splice(at, 1);
    };
  }
  // the decal projected onto the model's painted panels, measured in the car's frame and hung on the sprung body, so it rolls with it
  private dress(view: View) {
    disposeDecal(view.decals);
    view.decals = [];
    if (!view.decal || !view.root) return;
    const decal = view.decal;
    view.decals = projectOnBody(view.root, ({ panels, glass, sideSpan }) =>
      decalMeshes(
        decal,
        view.color ?? '#ffffff',
        panels,
        glass,
        decal === DECALS.RALLY_NUMBER ? sideSpan() : null, // only the number is sized by its door
        'rallyNumber' in view.definition ? view.definition.rallyNumber : undefined,
      ),
    );
  }
  attach(car: Car, id: VehicleId, fallback: THREE.Mesh, color?: string) {
    const definition = vehicleDefinition(id)!;
    const view: View = {
      car,
      definition,
      fallback,
      status: 'idle',
      wheels: [],
      materials: new Set(),
      beacons: [],
      lamps: [],
      decal: null,
      decals: [],
      parts: car.parts ?? noParts(), // a car that comes with parts has them drawn once its model loads
      moving: [],
      lastSpeed: car.v ?? 0,
      sinceSpeedS: 0,
      longAcc: 0,
      selected: false,
      removed: false,
      x: car.x,
      z: car.z,
      heading: car.h,
      squashed: NO_FLAT,
      distance: 0,
      color,
      steer: 0,
    };
    this.views.push(view);
    this.records.set(car, view);
  }
  /**
   * Moves each of the car's wheels up by its lift (m), in WHEEL_NODES' order, from where its model has it: where a physics
   * body's springs put it (the Rapier car). Null puts them back.
   */
  liftWheels(car: Car, lifts: readonly number[] | null) {
    const view = this.records.get(car);
    if (!view) return;
    let changed = false;
    for (let i = 0; i < view.wheels.length; i++) {
      const w = view.wheels[i]!,
        lift = lifts?.[i] ?? 0;
      if (w.lift === lift) continue;
      w.lift = lift;
      changed = true;
    }
    if (changed) squash(view, view.squashed);
  }
  /**
   * Turns and spins the wheels by how far the car moved and turned since its last sync, to `at`: where it is drawn, between
   * two of the game's steps (render/smoothing.ts). Synced only to where it is drawn, in order, or a move looks like a reverse.
   */
  sync(car: Car, at: Readonly<Pose> = car) {
    const view = this.records.get(car);
    if (!view) return;
    const dx = at.x - view.x,
      dz = at.z - view.z,
      distance = Math.hypot(dx, dz);
    let dh = at.h - view.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const advance = dx * Math.sin(at.h) - dz * Math.cos(at.h);
    // Body yaw is -heading for a -Z-forward model; signed travel also handles reversing.
    // the rear's sideways move counts from walking pace up, so a car shoved sideways standing (whose v is 0) keeps its
    // wheels as they were, rather than flicking them to full lock while it slides
    const slideShare = Math.min(
      1,
      Math.max(0, (Math.abs(car.v ?? 0) - SLIDE_FROM_MS) / (SLIDE_FULL_MS - SLIDE_FROM_MS)),
    );
    const steering =
      Math.abs(advance) > 0.001 && distance < 20
        ? -Math.max(
            -0.6,
            Math.min(
              0.6,
              frontAxleAngle(dx, dz, at.h, dh, view.definition.wheelbase, view.definition.rearAxle, slideShare),
            ),
          )
        : 0;
    view.steer = steering;
    const steer = view.steering;
    if (steer) steer.node.quaternion.copy(steer.rest).multiply(_turn.setFromAxisAngle(steer.axis, steering));
    // on a model whose front wheels turn on kingpins of their own (`ackermann`), each points along its own circle and
    // rolls as far as its own path: `curve` is the path's curvature (1/m, + to the right), 0 elsewhere
    const def = view.definition,
      curve = 'ackermann' in def ? -Math.tan(steering) / def.wheelbase : 0;
    for (const w of view.wheels) {
      const along = 1 - curve * w.pivot.position.x,
        across = w.front ? curve * def.wheelbase : 0;
      w.pivot.rotation.y = w.front && !w.steered ? (curve ? -Math.atan2(across, along) : steering) : 0;
      if (distance < 20) w.travel += advance * (curve ? Math.hypot(along, across) : 1);
      w.spin.rotation.x = -w.travel / w.radius;
    }
    view.x = at.x;
    view.z = at.z;
    view.heading = at.h;
  }
  update(focus: { x: number; z: number }, dt: number) {
    this.elapsed += dt;
    this.time += dt;
    if (this.elapsed >= REFRESH_SECONDS) {
      this.elapsed = 0;
      for (const view of this.views)
        view.distance = Math.hypot(view.car.x - focus.x, view.car.z - focus.z) - (view.selected ? DETAIL_KEEP_M : 0);
      this.views.sort((a, b) => a.distance - b.distance);
      let count = 0;
      for (const view of this.views) {
        // a car for sale on Skroten's lot always shows its model, outside the cap: it's what you're asked to pay for, and the
        // lot's cars would fill the cap between them and leave the car you came in as a box
        view.selected =
          view.status !== 'failed' &&
          view.distance < DETAIL_RANGE_M &&
          (!!view.car.saleKr || count++ < (this.coarse ? DETAIL_CAP_COARSE : DETAIL_CAP_DESKTOP));
        if (view.selected) this.loadModel(view);
        this.updateVisibility(view);
      }
    }
    for (const view of this.views) {
      // every frame, not in sync: sync runs only while the car moves, and a tyre bursts or is mended on a car standing still
      if (view.squashed !== (view.car.flat ?? NO_FLAT)) squash(view, view.car.flat ?? NO_FLAT);
      for (const beacon of view.beacons)
        beacon.emissiveIntensity = view.selected && Math.floor(this.time / 0.22) % 2 ? 1.8 : 0;
      if (this.lampsOf && view.lamps.length && view.root?.visible) this.light(view, this.lampsOf(view.car));
      if (view.moving.length) this.moveParts(view, dt);
    }
  }
  // the worn parts that animate, from the car's own speed and yaw: a standing car or a hidden model costs the loop one check
  private moveParts(view: View, dt: number) {
    const car = view.car,
      frame = this.partFrame;
    frame.timeS = this.time;
    frame.dt = dt;
    frame.calm = this.calmMotion?.() ?? false;
    // the speed moves only on a sim step, so measure over the steps' time: at 144 Hz most frames see no step, and dividing by the
    // frame's dt would read nothing, then 2.4 times the push. With no step for longer than one, the car holds its speed
    const v = car.v ?? 0;
    view.sinceSpeedS += dt;
    if (v !== view.lastSpeed) {
      // no time passed (a paused redraw after a console command, a teleport): a new speed, but no push to read from it
      if (view.sinceSpeedS > 0) view.longAcc = (v - view.lastSpeed) / view.sinceSpeedS;
      view.lastSpeed = v;
      view.sinceSpeedS = 0;
    } else if (view.sinceSpeedS > STEP_S * 1.5) view.longAcc = 0;
    frame.longAcc = view.longAcc;
    frame.latAcc = v * (car.yr ?? 0);
    if (!view.root?.visible || !view.target) return;
    for (const m of view.moving) m.drawer.tick?.(view.target, m.id, frame);
  }
  /** Whether the car's detailed model has loaded (false while loading, if it failed, or for a car without one). */
  loaded(car: Car) {
    return this.records.get(car)?.status === 'loaded';
  }
  /** The car's detailed model while it shows, else null: then its procedural body shows. */
  visibleModel(car: Car) {
    const root = this.records.get(car)?.root;
    return root?.visible ? root : null;
  }
  /** The model's steering node while the model shows, else null: a bike's fork and bars, which its rider holds. */
  steeringOf(car: Car) {
    const view = this.records.get(car);
    return view?.root?.visible && view.steering ? view.steering.node : null;
  }
  definition(car: Car) {
    return this.records.get(car)?.definition;
  }
  /** The outline of the shown model's driver's door (#548), or null while the simple car shows, or for a model without one. */
  doorOf(car: Car): DoorOutline | null {
    const definition = this.visibleModel(car) && this.definition(car);
    return definition && 'door' in definition ? definition.door : null;
  }
  state(car: Car) {
    const view = this.records.get(car);
    return view
      ? {
          id: view.definition.id,
          status: view.status,
          detailed: !!view.root?.visible,
          wheels: view.wheels.map(w => ({
            steer: w.steered ? view.steer : w.pivot.rotation.y, // a wheel in the fork turns with it
            spin: w.spin.rotation.x,
          })),
          fallback: view.fallback.visible,
          lamps: Object.fromEntries(view.lamps.map(l => [l.group, l.look])) as Partial<Record<LampGroup, LampLook>>,
          decals: view.decals.length, // the decal's meshes built on the model: an empty projection would show nothing
        }
      : null;
  }
  dispose(car: Car) {
    const view = this.records.get(car);
    if (!view) return;
    view.removed = true;
    view.root?.removeFromParent();
    disposeDecal(view.decals);
    if (view.root) for (const slot of Object.keys(PART_DRAWERS) as PartSlot[]) PART_DRAWERS[slot].release?.(view.root);
    view.undress?.();
    if (view.root) {
      view.parts = noParts(); // takes the bolt-on parts off, which frees the geometry they share with other cars
      this.fit(view);
    }
    for (const m of view.materials) m.dispose();
    this.views.splice(this.views.indexOf(view), 1);
    this.records.delete(car);
  }
}
