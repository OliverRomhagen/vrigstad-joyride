// Rapier (#54, #751, docs/rapier-trial.md): loads Rapier and runs its world beside the game's own collisions. Rapier
// comes as a file of its own, play/vendor/rapier.mjs beside the page (tools/game-vite.ts), fetched once the page has loaded: an
// ordinary import would put its 1.65 MB inside the page, and the game would wait for it before it could start.
import * as THREE from 'three';
import type { WorldData } from '#world/data';
import { placementFeet } from '#world/furniture/bales';
import { type FurnitureKind, type FurnitureModelId, scaledSolids } from '#world/furniture/definitions';
import type { FurniturePlacement } from '#world/furniture/placement';
import type { PlotBoundaries } from '#world/mesh/plot-boundaries';
import { FURNITURE_MODELS, type StreetFurniture } from '#world/mesh/street-furniture';
import { BoundaryKind } from '#world/plot-boundaries';
import { WET_SINK_M } from './cars';
import { boxGeo, paintMat } from './render/models';
import { PhysicsProps } from './render/physics-props';
import { RangeGroundsMeshes } from './render/range-grounds';
import { ShootingRangeMeshes } from './render/shooting-range';
import { PhysicsWorld, type PhysicsWorldOptions, type PropPose, type PropSpec, type Rapier } from './sim/physics-world';
import { RANGE_GROUND_BOXES } from './sim/range-hills';
import { type RapierRunDeps, runRapierWorld } from './sim/rapier-run';
import { groundsBlocks, moverSpecs, rangeBlocks, targetSpecs } from './sim/shooting-range';
import { FURNITURE_IMPACT, type ImpactMember, PANEL_IMPACT } from './sim/sounds/impacts';
import type { YardLayout } from './skroten-yard';

const _q = new THREE.Quaternion();
const _down = new THREE.Vector3();

/** what a car can knock over, and what each weighs (kg): a kind with `solids` and no mass here has no body, and a car drives through it */
export const PROP_MASS_KG: Partial<Record<FurnitureKind, number>> = {
  mailbox: 12,
  'mailbox-stand': 40,
  'wheelie-bin': 25,
  'waste-bin': 15,
  'street-lamp': 120, // a steel pole, which on a real road is built to break away from its foot when a car hits it
  'roadside-post': 3, // a hollow plastic post, made to give way
  'silage-bale': 700, // wrapped grass, 1.5 m across and 1.3 m long
  'football-goal': 130, // aluminium, with its ground frame and net; it slides off with the car in it
  'small-goal': 60,
  'corner-flag': 2,
  'team-shelter': 280,
  'pitch-rail': 200, // a granite post and its pipe
  'rail-post': 190,
  'tennis-net': 45,
  'court-fence': 35,
  'ad-board': 18,
  'bus-stop-sign': 25, // a steel pole in a foot cast in the ground
  'bus-shelter': 300, // a steel frame and glass
  'palm-planter': 600, // a concrete planter full of soil: it barely moves
};
/** a fence's panel between two posts, by its kind (kg): pickets on two rails, close boards, or chain-link and its top rail */
const PANEL_MASS_KG: Partial<Record<BoundaryKind, number>> = {
  [BoundaryKind.PICKET]: 15,
  [BoundaryKind.BOARD]: 30,
  [BoundaryKind.MESH]: 20,
};
/** the panels a line of sight passes through, as it does through their gaps: picket and chain-link; a board fence hides you */
const SEE_THROUGH_PANELS: ReadonlySet<BoundaryKind> = new Set([BoundaryKind.PICKET, BoundaryKind.MESH]);
/** a panel collides as a board this thick (m): its pickets or boards and their rails */
const PANEL_THICK_M = 0.1;
/**
 * A street lamp collides as its pole, this thick (m), with its arm and head as a second box at the top: one box round
 * the whole model would reach out to the end of the arm, and a pole alone lets a fallen lamp lie with its arm in the ground.
 */
const LAMP_POLE_M = 0.2,
  LAMP_ARM_THICK_M = 0.3, // across the arm and the luminaire, and from the arm's foot to the top of the head
  LAMP_ARM_SHARE = 0.15; // of the lamp's weight, in the arm and head

export interface RapierLabDeps extends RapierRunDeps {
  scene: THREE.Scene;
  data: WorldData;
  heightfield: PhysicsWorldOptions['heightfield'];
  /** whether (x, z) is in water, where the driven car's wheels stand on the bed, as a car in water is drawn */
  inWater(x: number, z: number): boolean;
  /** the bridges' railings, walls to the cars as they are to drive() (#238): BridgeIndex.railingWalls */
  railings: PhysicsWorldOptions['railings'];
  /** the bridge decks, which the driven car's ground carries out to the railings */
  decks: PhysicsWorldOptions['decks'];
  /** Slättsjön's jetties (#2602): their planks are boxes, and `inWater` counts the lake under them as water */
  jetties?: PhysicsWorldOptions['jetties'];
  placements: readonly FurniturePlacement[];
  furniture: Pick<StreetFurniture, 'detach' | 'reattach'>;
  /** the picket, board and chain-link fences, whose panels a car knocks off (#401) */
  fences: Pick<PlotBoundaries, 'panels' | 'detach' | 'reattach'>;
  /** what only sight meets but the roofs: the hedges (PhysicsWorldOptions.sightWalls) */
  sightWalls: PhysicsWorldOptions['sightWalls'];
  /** Skroten's yard: its fence, walls, wrecks and heaps, and the buildings whose walls they take the place of */
  yard: Pick<YardLayout, 'solids' | 'passable'>;
  /** what stops the driven car but not shots, sight or props: the landmarks' and the churchyard's solids (PhysicsWorldOptions.drivenSolids) */
  drivenSolids: PhysicsWorldOptions['drivenSolids'];
  /** puts a street lamp's light out while a car has it off its foot (StreetLamps.knockDown) */
  knockDown(id: string, down: boolean): void;
  /** something was knocked off its foot at (x, z): what it is made of, for the sound of it */
  knockedOver(what: ImpactMember, x: number, z: number): void;
  /** tells what cars drive into that fence panel k (in `fences.panels`) is off its line, or back on it (BoundaryIndex) */
  fenceDown(k: number, down: boolean): void;
  /** how far the range cottage's door is open, 0 shut to 1 (RangeGroundsDeps) */
  cottageDoor(): number;
}

/** What the trial measured, for the test hook and the PR's numbers. */
export interface RapierLabState {
  /** from asking for the file until Rapier was ready (ms) */
  loadMs: number;
  /** building the world: the ground, the walls and the props (ms) */
  buildMs: number;
  props: number;
  /** the props a car has come near, which Rapier holds */
  readonly joined: number;
  /** the props knocked loose and not yet put back, each drawn on its own meanwhile */
  readonly loose: number;
  readonly awake: number;
  /** the last physics step (ms) */
  readonly stepMs: number;
  /**
   * the last frame's physics (ms): all its steps, moving the cars, the people and the targets into the world included,
   * and the raised ground; up to four steps a frame on a slow device, so it can be several times stepMs
   */
  readonly frameMs: number;
  /** the steps run since the world was built */
  readonly steps: number;
  /** the people near the player that the world holds */
  readonly people: number;
  /** the shooting range's targets (#545), the moving ones included, and how many are down right now */
  readonly targets: number;
  readonly targetsDown: number;
  /** of the targets, the ones that move */
  readonly movers: number;
  /** the world itself, for the weapons' ray casts, null once it has failed; not for the test hook */
  readonly world: PhysicsWorld | null;
  /** the model of the target that is prop i, for a shot's splat to stick to; null for other props */
  targetMesh(i: number): THREE.Object3D | null;
  /**
   * the range's board that prop i is, -1 for any other prop: the standing targets in the order of rangeTargets(), then
   * the moving ones in the order of MOVING_TARGETS, as a round at the range counts them (sim/shooting-gallery.ts)
   */
  boardOf(i: number): number;
  /** the prop that board k is (boardOf's other way round), -1 past the last */
  propOf(k: number): number;
  /** lights board k gold for a round at the range, or puts it out */
  lightBoard(k: number, on: boolean): void;
  /** takes every shot's mark off the range's boards, for a new round */
  wipeBoards(): void;
  /** whether prop i is a fence panel sight passes through (a picket or chain-link one), for the line of sight */
  seeThrough(i: number): boolean;
  /**
   * where the placement with id `placementId` lies, its foot and turn into `out`, once it has been knocked off its stand
   * and until it is put back; false while it stands there. By id, as the builder's preview makes new placement objects:
   * a knocked-over shelter's glass breaks where it lies
   */
  furnitureKnocked(placementId: string, out: PropPose): boolean;
  /** the id of the street furniture that prop i is, null for a fence panel or a target: which shelter a shot met */
  propPlacementId(i: number): string | null;
  /** whether the street furniture with this placement id is knocked loose and not back on its stand: it then blocks no one on foot where it stood */
  isPlacementLoose(id: string): boolean;
  /** raises the range's red flag while a round runs, or lowers it */
  raiseFlag(up: boolean): void;
}

/** A model's size: across, front to back and up from its foot (m), from its own geometry, as a stand's width depends on its boxes. */
const modelSize = (() => {
  const sizes = new Map<FurnitureModelId, { widthM: number; depthM: number; heightM: number; reachM: number }>();
  return (id: FurnitureModelId) => {
    let size = sizes.get(id);
    if (!size) {
      const model = FURNITURE_MODELS[id](),
        box = new THREE.Box3().setFromBufferAttribute(model.body.getAttribute('position') as THREE.BufferAttribute);
      // reachM: how far it reaches to its front, z (m): a lamp's arm
      size = { widthM: box.max.x - box.min.x, depthM: box.max.z - box.min.z, heightM: box.max.y, reachM: box.max.z };
      model.body.dispose();
      model.glass?.dispose();
      sizes.set(id, size);
    }
    return size;
  };
})();

let rapierLoaded: Promise<{ R: Rapier; loadMs: number }> | null = null;
/**
 * Rapier, fetched and initialised once for the page, whoever asks first: the shared world, or a lab that builds on it.
 * `loadMs` is that one load's time, from asking for the file until Rapier was ready.
 */
export function loadRapier(): Promise<{ R: Rapier; loadMs: number }> {
  rapierLoaded ??= (async () => {
    const t0 = performance.now();
    const url = new URL('vendor/rapier.mjs', document.baseURI).href;
    const R = ((await import(/* @vite-ignore */ url)) as { default: Rapier }).default;
    await R.init();
    return { R, loadMs: performance.now() - t0 };
  })();
  return rapierLoaded;
}

export async function startRapierLab(g: RapierLabDeps): Promise<RapierLabState> {
  const { R, loadMs } = await loadRapier();

  const placements: FurniturePlacement[] = [],
    specs: PropSpec[] = [],
    panelByProp: number[] = [], // the fence panel behind each prop after the furniture, by its index in g.fences.panels
    feet = placementFeet(g.placements, g.groundAt);
  for (const [k, p] of g.placements.entries()) {
    const massKg = PROP_MASS_KG[p.kind];
    if (massKg === undefined) continue;
    const foot = feet[k];
    const size = modelSize(p.modelId),
      s = p.scale,
      heightM = size.heightM * s,
      isLamp = p.kind === 'street-lamp',
      solids = scaledSolids(p.kind, s);
    placements.push(p);
    specs.push({
      // where it is drawn: a bale on a pyramid lies in the groove of those under it
      x: foot.x,
      z: foot.z,
      rotationY: p.rotationY,
      baseY: foot.y,
      widthM: (isLamp ? LAMP_POLE_M : size.widthM) * s,
      depthM: (isLamp ? LAMP_POLE_M : size.depthM) * s,
      heightM,
      massKg: isLamp ? massKg * (1 - LAMP_ARM_SHARE) : massKg,
      round: p.kind === 'silage-bale' || undefined,
      parts: isLamp
        ? [
            {
              // the arm and head, from the pole to the end of the head, at the top of the lamp
              x: 0,
              y: heightM / 2 - (LAMP_ARM_THICK_M * s) / 2,
              z: (size.reachM * s) / 2,
              hx: (LAMP_ARM_THICK_M * s) / 2,
              hy: (LAMP_ARM_THICK_M * s) / 2,
              hz: (size.reachM * s) / 2,
              massKg: massKg * LAMP_ARM_SHARE,
            },
          ]
        : solids?.map(b => ({ ...b, y: b.y - heightM / 2, massKg: massKg / solids.length })),
      hollow: solids ? true : undefined,
    });
  }
  // a bale on a pyramid, by the indices of the ones it lies on, so it goes back on its stand only with them
  const specById = new Map(placements.map((p, i) => [p.id, i]));
  placements.forEach((p, i) => {
    if (p.restsOn) specs[i].restsOn = p.restsOn.flatMap(id => specById.get(id) ?? []);
  });
  const furnitureProps = specs.length;
  g.fences.panels.forEach((panel, k) => {
    const massKg = PANEL_MASS_KG[panel.kind];
    if (massKg === undefined) return;
    panelByProp.push(k);
    // the body starts at the ground, like the furniture's, not in the part of the panel sunk below it
    const baseY = g.groundAt(panel.x, panel.z);
    specs.push({
      x: panel.x,
      z: panel.z,
      rotationY: panel.rotationY,
      baseY,
      widthM: panel.lengthM,
      depthM: PANEL_THICK_M,
      heightM: panel.baseY + panel.heightM - baseY,
      massKg,
    });
  });
  const drawnProps = specs.length; // the furniture and the fence panels, drawn by PhysicsProps
  // the shooting range by Stockarydsvägen (#545): its targets go last, so the furniture's and the panels' indices
  // match their own lists
  const standing = targetSpecs(g.groundAt).map(t => specs.push(t) - 1),
    movers = moverSpecs(g.groundAt).map(t => specs.push(t) - 1),
    targets = [...standing, ...movers];
  const t1 = performance.now();
  const world = new PhysicsWorld(R, {
    data: g.data,
    heightfield: g.heightfield,
    groundAt: g.groundAt,
    waterBed: { inWater: g.inWater, sinkM: WET_SINK_M },
    railings: g.railings,
    sightWalls: g.sightWalls,
    decks: g.decks,
    jetties: g.jetties,
    props: specs,
    blocks: [...rangeBlocks(g.groundAt), ...groundsBlocks(g.groundAt)],
    solids: g.yard.solids,
    drivenSolids: g.drivenSolids,
    passable: g.yard.passable,
    fineGround: RANGE_GROUND_BOXES, // the range's banks and the pavilion's and the cottage's pads, finer than the terrain's grid
  });
  const buildMs = performance.now() - t1;
  const draw = new PhysicsProps({
    scene: g.scene,
    world,
    // the furniture first, then the fence panels; a street lamp's light is out while it's off its foot, and a panel
    // slows no car where it stood
    detach: i => {
      if (i >= furnitureProps) {
        const k = panelByProp[i - furnitureProps];
        const panel = g.fences.panels[k];
        // its origin at the ground its body starts from, as the furniture's, not at the bottom of the part sunk below it
        const model = g.fences.detach(k, g.groundAt(panel.x, panel.z));
        if (model) {
          g.fenceDown(k, true);
          const what = PANEL_IMPACT[panel.kind];
          if (what) g.knockedOver(what, panel.x, panel.z);
        }
        return model;
      }
      const model = g.furniture.detach(placements[i]);
      if (model) {
        const p = placements[i];
        g.knockDown(p.id, true);
        g.knockedOver(FURNITURE_IMPACT[p.kind], p.x, p.z);
      }
      return model;
    },
    reattach: i => {
      if (i >= furnitureProps) {
        const k = panelByProp[i - furnitureProps];
        g.fenceDown(k, false);
        return g.fences.reattach(k);
      }
      g.furniture.reattach(placements[i]);
      g.knockDown(placements[i].id, false);
    },
    heightByProp: specs.slice(0, drawnProps).map(s => s.heightM),
  });
  const range = new ShootingRangeMeshes({
    scene: g.scene,
    groundAt: g.groundAt,
    boxGeo,
    paintMat,
    world,
    targets: standing,
    movers,
  });
  // the range's grounds: the club's buildings, the banks, the screens, the banner, and the flag a round raises
  const grounds = new RangeGroundsMeshes({
    scene: g.scene,
    groundAt: g.groundAt,
    boxGeo,
    paintMat,
    doc: document,
    nowS: () => performance.now() / 1000,
    cottageDoor: g.cottageDoor,
  });
  const run = runRapierWorld(
    g,
    world,
    movers,
    alpha => {
      draw.update(alpha);
      range.update(alpha);
      grounds.update();
    },
    () => performance.now(),
    err => console.warn('Lab: rapier failed, and has stopped', err),
  );
  console.info(
    `Lab: rapier ready in ${Math.round(loadMs)} ms, its world built in ${Math.round(buildMs)} ms, ${specs.length} props`,
  );
  return {
    loadMs,
    buildMs,
    props: specs.length,
    get joined() {
      return world.joined.length;
    },
    get loose() {
      return world.loosened.length;
    },
    get awake() {
      return run.failed ? 0 : world.awakeProps; // asks Rapier, which may not answer once it has failed
    },
    get stepMs() {
      return world.stepMs;
    },
    get frameMs() {
      return run.frameMs;
    },
    get steps() {
      return world.steps;
    },
    get people() {
      return world.people;
    },
    targets: targets.length,
    movers: movers.length,
    get targetsDown() {
      let n = 0;
      for (const i of targets) if (world.isLoose(i)) n++;
      return n;
    },
    get world() {
      return run.failed ? null : world; // stopped: the weapons go back to their own checks
    },
    targetMesh: i => range.meshOf(i),
    boardOf: i => targets.indexOf(i),
    propOf: k => targets[k] ?? -1,
    lightBoard: (k, on) => range.light(k, on),
    wipeBoards: () => range.wipe(),
    seeThrough: i =>
      i >= furnitureProps &&
      i < drawnProps &&
      SEE_THROUGH_PANELS.has(g.fences.panels[panelByProp[i - furnitureProps]].kind),
    raiseFlag: up => grounds.raiseFlag(up),
    furnitureKnocked: (placementId, out) => {
      const i = specById.get(placementId);
      if (i === undefined || run.failed || !world.isLoose(i)) return false;
      // the body's pose is its middle's: its foot is half its height down its own up
      world.drawnPose(i, 1, out);
      _q.set(out.qx, out.qy, out.qz, out.qw);
      _down.set(0, -specs[i].heightM / 2, 0).applyQuaternion(_q);
      out.x += _down.x;
      out.y += _down.y;
      out.z += _down.z;
      return true;
    },
    propPlacementId: i => (i >= 0 && i < furnitureProps ? placements[i].id : null),
    isPlacementLoose: id => {
      const i = specById.get(id);
      return i !== undefined && world.isLoose(i);
    },
  };
}
