// The gun club's rack in the arena (arena.ts ARENA_RACK), drawn: a trestle table behind your start spot, with each item
// lying on it while the arena is on and you don't have it. The guns are the range table's (weapon-table.ts), the shovel
// its own model lying flat, and what has no model of its own to lie there (the grenades, the caltrops) a crate of them.
// Rendering only: reads the arena and what you have.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { OBSTACLE_SIZE, ObstacleKind } from '#game/sim/obstacles';
import type { Pickup } from '#game/sim/pickups';
import { SHOVEL } from '#game/sim/shovel';
import { WeaponId } from '#game/sim/weapon-id';
import type { GunsInHand } from './gun-models';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { heldModel } from './pickup-props';
import { INK_CREASE_DEG } from './toon-style';
import { WeaponTable } from './weapon-table';

/** the table's size: the rack's as an obstacle, which stops you and the shots (sim/obstacles.ts) */
const { hx: HALF_LENGTH_M, hz: HALF_DEPTH_M, topM: TOP_M } = OBSTACLE_SIZE[ObstacleKind.RACK];
const WOOD = '#8a6a48',
  LEG = '#5a4630';
/** a crate for what has no model to lie on the table: its boxes on the table's top, centred on its place */
const CRATES: Readonly<Record<string, readonly BoxPart[]>> = {
  // olive drab, with a pale band for its stencil
  [WeaponId.GRANAT]: [
    [0.34, 0.18, 0.24, 0, 0.09, 0, '#56603a'],
    [0.345, 0.04, 0.245, 0, 0.13, 0, '#c9c49a'],
  ],
  // a grey tin with a lid
  [WeaponId.FOTANGLAR]: [
    [0.26, 0.12, 0.2, 0, 0.06, 0, '#7c8288'],
    [0.27, 0.025, 0.21, 0, 0.125, 0, '#5c6268'],
  ],
};

export interface ArenaRackDeps {
  scene: THREE.Scene;
  rack: readonly Pickup[];
  groundAt(x: number, z: number): number;
  guns: GunsInHand;
  /** whether `item` lies elsewhere: you have it, or the rack can't lend it to you */
  off(item: string): boolean;
}

/** boxes as geometry with their ink baked at once, as pickup-props.ts does: no shader rebuilt the first frame they show */
function inkedBoxes(parts: BoxPart[]) {
  const geo = boxGeo(parts);
  bakeInkEdges(geo, INK_CREASE_DEG);
  return geo;
}

export class ArenaRack {
  private readonly table: THREE.Mesh;
  private readonly guns: WeaponTable;
  private readonly others: { item: string; mesh: THREE.Object3D }[] = [];
  private readonly off: (item: string) => boolean;
  private isOn = false;
  /** a gun lies elsewhere: the arena is off, or off() says; made once, as draw runs every frame */
  private readonly gunOff = (item: string) => !this.isOn || this.off(item);

  constructor(g: ArenaRackDeps) {
    this.off = g.off;
    const first = g.rack[0],
      last = g.rack[g.rack.length - 1],
      x = (first.x + last.x) / 2,
      z = first.z,
      groundY = g.groundAt(x, z),
      legX = HALF_LENGTH_M - 0.15,
      legZ = HALF_DEPTH_M - 0.06;
    this.table = new THREE.Mesh(
      inkedBoxes([
        [HALF_LENGTH_M * 2, 0.05, HALF_DEPTH_M * 2, 0, TOP_M - 0.025, 0, WOOD],
        ...[-legX, legX].flatMap((lx): BoxPart[] => [
          [0.06, TOP_M - 0.05, 0.06, lx, (TOP_M - 0.05) / 2, -legZ, LEG],
          [0.06, TOP_M - 0.05, 0.06, lx, (TOP_M - 0.05) / 2, legZ, LEG],
        ]),
      ]),
      paintMat,
    );
    this.table.position.set(x, groundY, z);
    this.table.castShadow = this.table.receiveShadow = true; // the guns' shadows fall on its top
    this.table.userData[INK_FLAG] = true;
    this.table.visible = false;
    g.scene.add(this.table);
    this.guns = new WeaponTable(g.scene, g.rack, groundY + TOP_M, { x, z }, g.guns);
    for (const p of g.rack) {
      const mesh = this.otherMesh(p.item);
      if (!mesh) continue;
      mesh.position.x += p.x;
      mesh.position.y += groundY + TOP_M;
      mesh.position.z += p.z;
      mesh.visible = false;
      mesh.castShadow = true; // as the guns do
      mesh.userData[INK_FLAG] = true;
      g.scene.add(mesh);
      this.others.push({ item: p.item, mesh });
    }
  }

  // the shovel lying flat along the table, or a crate: what lies there that isn't a gun (null for a gun)
  private otherMesh(item: string): THREE.Object3D | null {
    const crate = CRATES[item];
    if (crate) return new THREE.Mesh(inkedBoxes([...crate]), paintMat);
    const held = item === SHOVEL.id ? heldModel(item) : null;
    if (!held) return null;
    const mesh = new THREE.Mesh(held.geo, paintMat);
    mesh.rotation.y = Math.PI / 2; // it lies flat as made, along −z from its grip: turned along the table, the blade west
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh, true);
    mesh.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    return mesh;
  }

  /** Each frame: the table while the arena is on, and on it each item that isn't off it. */
  draw(isOn: boolean, x: number, z: number) {
    this.isOn = isOn;
    this.table.visible = isOn;
    this.guns.draw(this.gunOff, x, z);
    for (const o of this.others) o.mesh.visible = isOn && !this.off(o.item);
  }
}
