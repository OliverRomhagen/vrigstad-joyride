// The game's drops (src/game/render/drop-props.ts) for the workbench (preview.html beside it): an ostkaka, a bundle of
// money and a gun each in its glow, as the game draws them, turning, bobbing and breathing on the page's clock.
import type * as THREE from 'three';
import { dropLook, poseDropLook } from '../../../src/game/render/drop-props';
import { DropKind } from '../../../src/game/sim/drops';
import { WeaponId } from '../../../src/game/sim/weapon-id';
import { TICK_EFFECTS } from './effects-model';

/** The drops the workbench shows, by the id after `drop:` in its address, with what each is called there. */
export const DROP_DRAFTS = {
  ostkaka: { name: 'Vrigstads ostkaka, a slice', kind: DropKind.HEALTH, item: 'ostkaka' },
  money: { name: 'A bundle of hundreds', kind: DropKind.MONEY, item: '' },
  gun: { name: 'A gun: the Pickadoll', kind: DropKind.WEAPON, item: WeaponId.PICKADOLL },
  legendary: { name: 'A legendary: the Guldärtpuffra', kind: DropKind.WEAPON, item: WeaponId.GULDARTPUFFRA },
} as const;
export type DropDraftId = keyof typeof DROP_DRAFTS;

/**
 * A drop's look standing on the floor at the origin, which the page's clock moves (TICK_EFFECTS, given the time in s);
 * its halo stands behind it from `camera`, as in the game. `calm` holds it still.
 */
export function dropDraft(id: DropDraftId, camera: THREE.Camera, calm: boolean): THREE.Object3D {
  const d = DROP_DRAFTS[id],
    look = dropLook({ kind: d.kind, item: d.item, x: 0, z: 0 }, document);
  // the game's own geometry and materials, cached for the page's life: the workbench neither disposes them (owned: none
  // of its own) nor gives them shadows the game doesn't
  look.root.userData.shared = true;
  look.root.userData.owned = [];
  look.root.userData[TICK_EFFECTS] = (t: number) => poseDropLook(look, t, calm, camera.position);
  poseDropLook(look, 0, calm, camera.position);
  return look.root;
}
