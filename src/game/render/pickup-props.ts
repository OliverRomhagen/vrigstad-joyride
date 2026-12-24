// What pickups look like where they wait (#339): the shovel leaning on its fence, shown while you don't own it. And the
// held items' geometry, which the pose hangs in your hands (player-pose.ts carry). Rendering only: reads what you own.
import * as THREE from 'three';
import type { BoxPart } from '../box-part';
import type { Pickup } from '../sim/pickups';
import { SHOVEL, SHOVEL_OFF_GRIP_M, SHOVEL_PARTS } from '../sim/shovel';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, cached, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';

/** from the grip to the blade's edge (m), along the model's −z */
const SHOVEL_LENGTH_M = 1.23;
/** how far the leaning shovel's top tips back onto the fence or wall behind it (rad) */
const LEAN_RAD = 0.24;

/** The items with a model of their own, by id: its boxes, lying along −z from the grip, and where the other hand holds it (m along). */
const HELD_MODELS: Readonly<Record<string, { parts: readonly BoxPart[]; offGripM: number }>> = {
  [SHOVEL.id]: { parts: SHOVEL_PARTS, offGripM: SHOVEL_OFF_GRIP_M },
};

interface HeldModel {
  readonly geo: THREE.BufferGeometry;
  readonly offGripM: number;
}
const madeModels = new Map<string, HeldModel>();

/**
 * An item's model: its geometry, built once for the page's life with its ink baked at once, so one taken out mid-game
 * shows with its ink from its first frame and the shared paint material doesn't rebuild its shader for it then; and
 * where the other hand holds it. Null for an item with no model of its own (the weapons are drawn by shot-fx.ts).
 */
export function heldModel(item: string): HeldModel | null {
  const made = madeModels.get(item);
  if (made) return made;
  const model = HELD_MODELS[item];
  if (!model) return null;
  const geo = cached('held:' + item, () => {
    const g = boxGeo([...model.parts]);
    bakeInkEdges(g, INK_CREASE_DEG);
    return g;
  });
  const held = { geo, offGripM: model.offGripM };
  madeModels.set(item, held); // asked for every frame while carried: made once
  return held;
}

export class PickupProps {
  private readonly shown: { item: string; mesh: THREE.Object3D }[] = [];

  constructor(scene: THREE.Scene, pickups: readonly Pickup[], groundAt: (x: number, z: number) => number) {
    for (const p of pickups) {
      const geo = heldModel(p.item)?.geo;
      if (!geo) continue;
      // standing on its blade, the grip up, tipped back onto what it leans on: the stand turns it to face p.h, the tilt leans
      // it, and the model, lying along −z from its grip, is stood up inside the tilt with the grip at the top
      const stand = new THREE.Group(),
        tilt = new THREE.Group(),
        model = new THREE.Mesh(geo, paintMat);
      stand.position.set(p.x, groundAt(p.x, p.z), p.z);
      stand.rotation.y = -p.h; // local −z turned to face p.h
      tilt.rotation.x = LEAN_RAD; // the top back, towards +z: what it leans on
      model.rotation.x = -Math.PI / 2; // the shaft down from the grip, the blade's face to the front
      model.position.y = SHOVEL_LENGTH_M;
      model.castShadow = true;
      model.userData[INK_FLAG] = true; // inked, as the props are
      tilt.add(model);
      stand.add(tilt);
      scene.add(stand);
      this.shown.push({ item: p.item, mesh: stand });
    }
  }

  /** Each frame: a pickup shows while you don't own its item. */
  draw(owns: (item: string) => boolean) {
    for (const s of this.shown) s.mesh.visible = !owns(s.item);
  }
}
