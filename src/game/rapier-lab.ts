// ?lab=rapier (#54, docs/rapier-trial.md): loads Rapier and runs its world beside the game's own collisions. Rapier
// comes as a file of its own, vendor/rapier.mjs beside the page (vite.config.ts), fetched only when the flag is on: an
// ordinary import would put its 1.65 MB inside every player's page, flag or no flag.
import * as THREE from 'three';
import type { WorldData } from '../world/data';
import type { FurnitureKind, FurnitureModelId } from '../world/furniture/definitions';
import type { FurniturePlacement } from '../world/furniture/placement';
import type { PlotBoundaries } from '../world/mesh/plot-boundaries';
import { FURNITURE_MODELS, type StreetFurniture } from '../world/mesh/street-furniture';
import { BoundaryKind } from '../world/plot-boundaries';
import { KIOSK } from './places';
import { boxGeo, paintMat } from './render/models';
import { PhysicsProps } from './render/physics-props';
import { ShootingRangeMeshes } from './render/shooting-range';
import type { CarBody } from './sim/car-body';
import {
  type PersonBody,
  PhysicsWorld,
  type PhysicsWorldOptions,
  type PropSpec,
  type Rapier,
} from './sim/physics-world';
import { rangeBlocks, targetSpecs } from './sim/shooting-range';

/** what a car can knock over, and what each weighs (kg) */
const PROP_MASS_KG: Partial<Record<FurnitureKind, number>> = {
  mailbox: 12,
  'mailbox-stand': 40,
  'wheelie-bin': 25,
  'waste-bin': 15,
  'street-lamp': 120, // a steel pole, which on a real road is built to break away from its foot when a car hits it
};
/** a fence's panel between two posts, by its kind (kg): pickets on two rails, close boards, or chain-link and its top rail */
const PANEL_MASS_KG: Partial<Record<BoundaryKind, number>> = {
  [BoundaryKind.PICKET]: 15,
  [BoundaryKind.BOARD]: 30,
  [BoundaryKind.MESH]: 20,
};
/** a panel collides as a board this thick (m): its pickets or boards and their rails */
const PANEL_THICK_M = 0.1;
/**
 * A street lamp collides as its pole, this thick (m), with its arm and head as a second box at the top: one box round
 * the whole model would reach out to the end of the arm, and a pole alone lets a fallen lamp lie with its arm in the ground.
 */
const LAMP_POLE_M = 0.2,
  LAMP_ARM_THICK_M = 0.3, // across the arm and the luminaire, and from the arm's foot to the top of the head
  LAMP_ARM_SHARE = 0.15; // of the lamp's weight, in the arm and head

export interface RapierLabDeps {
  scene: THREE.Scene;
  data: WorldData;
  heightfield: PhysicsWorldOptions['heightfield'];
  /** the ground the furniture is drawn on: curbs, road lifts and floors included */
  groundAt(x: number, z: number): number;
  placements: readonly FurniturePlacement[];
  furniture: Pick<StreetFurniture, 'detach' | 'reattach'>;
  /** the picket and board fences round the plots, whose panels a car knocks off (#401) */
  fences: Pick<PlotBoundaries, 'panels' | 'detach' | 'reattach'>;
  cars: readonly CarBody[];
  /** the pedestrians, with ?lab=pickadoll: the ones near the player join the world, for shots to hit. Null without */
  people: readonly PersonBody[] | null;
  /** builds the shooting range by Stockarydsvägen (#545), its targets, bank and pavilion: with ?lab=pickadoll, whose weapons it is for */
  range: boolean;
  player: { x: number; z: number };
  inCar(): boolean;
  /** the car the player drives, while in one */
  playerCar(): { x: number; z: number } | null;
  /** runs a function once every frame, after the cars and the player have moved */
  addFrameUpdate(update: (dt: number) => void): void;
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
  /** the last frame's physics steps (ms) */
  readonly stepMs: number;
  /** the steps run since the world was built */
  readonly steps: number;
  /** the people near the player that the world holds */
  readonly people: number;
  /** the shooting range's targets (#545), and how many are down right now */
  readonly targets: number;
  readonly targetsDown: number;
  /** the world itself, for the weapons' ray casts (?lab=pickadoll), null once it has failed; not for the test hook */
  readonly world: PhysicsWorld | null;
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

export async function startRapierLab(g: RapierLabDeps): Promise<RapierLabState> {
  const t0 = performance.now();
  const url = new URL('vendor/rapier.mjs', document.baseURI).href;
  const R = ((await import(/* @vite-ignore */ url)) as { default: Rapier }).default;
  await R.init();
  const loadMs = performance.now() - t0;

  const placements: FurniturePlacement[] = [],
    specs: PropSpec[] = [],
    panelByProp: number[] = []; // the fence panel behind each prop after the furniture, by its index in g.fences.panels
  for (const p of g.placements) {
    const massKg = PROP_MASS_KG[p.kind];
    if (massKg === undefined) continue;
    const size = modelSize(p.modelId),
      s = p.scale,
      heightM = size.heightM * s,
      isLamp = p.kind === 'street-lamp';
    placements.push(p);
    specs.push({
      x: p.x,
      z: p.z,
      rotationY: p.rotationY,
      baseY: g.groundAt(p.x, p.z),
      widthM: (isLamp ? LAMP_POLE_M : size.widthM) * s,
      depthM: (isLamp ? LAMP_POLE_M : size.depthM) * s,
      heightM,
      massKg: isLamp ? massKg * (1 - LAMP_ARM_SHARE) : massKg,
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
        : undefined,
    });
  }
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
  // the shooting range's targets go last, so the furniture's and the panels' indices match their own lists
  const targets = g.range ? targetSpecs(g.groundAt).map(t => specs.push(t) - 1) : [];
  const t1 = performance.now();
  const world = new PhysicsWorld(R, {
    data: g.data,
    heightfield: g.heightfield,
    props: specs,
    blocks: [...(g.range ? rangeBlocks(g.groundAt) : []), kioskBlock(g.heightfield)],
  });
  const buildMs = performance.now() - t1;
  const draw = new PhysicsProps({
    scene: g.scene,
    world,
    // the furniture first, then the fence panels
    detach: i =>
      i < furnitureProps ? g.furniture.detach(placements[i]) : g.fences.detach(panelByProp[i - furnitureProps]),
    reattach: i => {
      if (i < furnitureProps) g.furniture.reattach(placements[i]);
      else g.fences.reattach(panelByProp[i - furnitureProps]);
    },
    heightByProp: specs.slice(0, drawnProps).map(s => s.heightM),
  });
  const range = g.range
    ? new ShootingRangeMeshes({ scene: g.scene, groundAt: g.groundAt, boxGeo, paintMat, world, targets })
    : null;
  const now = () => performance.now();
  // An experiment that fails only warns (AGENTS.md, Lab experiments), also once it runs: an error thrown here would end
  // every frame before the camera, the HUD and the drawing, so the first one stops the physics, and the game plays on
  let failed = false;
  g.addFrameUpdate(dt => {
    if (failed) return;
    try {
      const viewer = g.playerCar() ?? g.player;
      world.follow(g.cars, g.inCar() ? null : g.player, viewer);
      if (g.people) world.followPeople(g.people, viewer);
      world.step(dt, now);
      draw.update();
      range?.update();
    } catch (err) {
      failed = true;
      console.warn('Lab: rapier failed, and has stopped', err);
    }
  });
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
      return failed ? 0 : world.awakeProps; // asks Rapier, which may not answer once it has failed
    },
    get stepMs() {
      return world.stepMs;
    },
    get steps() {
      return world.steps;
    },
    get people() {
      return world.people;
    },
    targets: targets.length,
    get targetsDown() {
      let n = 0;
      for (const i of targets) if (world.isLoose(i)) n++;
      return n;
    },
    get world() {
      return failed ? null : world; // stopped: the weapons go back to their own checks
    },
  };
}

/**
 * The kiosk on Torget as a box, so a shot stops at it as it does without Rapier, where it is a footprint in the game's
 * collisions: its middle and half its size (m), up to the top of its walls. It stands on the terrain, as it is drawn.
 */
function kioskBlock(terrain: RapierLabDeps['heightfield']) {
  const { x, z, w, d, heightM } = KIOSK;
  return { x, y: terrain.heightAt(x, z) + heightM / 2, z, hx: w / 2, hy: heightM / 2, hz: d / 2 };
}
