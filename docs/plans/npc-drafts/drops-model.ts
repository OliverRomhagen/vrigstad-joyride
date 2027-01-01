// The game's drops (src/game/render/drop-props.ts) for the workbench (preview.html beside it): an ostkaka, two fans of
// money, a gun and a legendary each in its glow, and the placeholder carton a drop with no model shows, as the game
// draws them, turning, bobbing and breathing on the page's clock.
import * as THREE from 'three';
import { dropLook, poseDropLook } from '../../../src/game/render/drop-props';
import { DropKind, PASTORNS_BIBEL } from '../../../src/game/sim/drops';
import { GUN_BUILDS } from '../../../src/game/sim/gun-builds';
import { WeaponId } from '../../../src/game/sim/weapon-id';
import { TICK_EFFECTS } from './effects-model';

/** The drops the workbench shows, by the id after `drop:` in its address, with what each is called there. */
export const DROP_DRAFTS = {
  ostkaka: { name: 'Vrigstads ostkaka, a slice', kind: DropKind.HEALTH, item: 'ostkaka' },
  'money-small': { name: 'Money: 60 riksdaler, a 50', kind: DropKind.MONEY, item: '', kr: 60 },
  money: { name: 'Money: 370 riksdaler, fanned', kind: DropKind.MONEY, item: '', kr: 370 },
  'money-big': { name: 'Money: 2 500 riksdaler, fanned', kind: DropKind.MONEY, item: '', kr: 2500 },
  gun: { name: 'A gun: the Pickadoll', kind: DropKind.WEAPON, item: WeaponId.PICKADOLL },
  legendary: { name: 'A legendary: the Guldärtpuffra', kind: DropKind.WEAPON, item: WeaponId.GULDARTPUFFRA },
  bible: { name: 'Lost: Pastorns bibel, in its knitted cosy', kind: DropKind.LOST, item: PASTORNS_BIBEL.id },
  // the granat has no model to float: any such drop shows the carton
  placeholder: { name: 'No model yet: the placeholder', kind: DropKind.WEAPON, item: WeaponId.GRANAT },
} as const;
export type DropDraftId = keyof typeof DROP_DRAFTS;

/**
 * A drop's look standing on the floor at the origin, which the page's clock moves (TICK_EFFECTS, given the time in s);
 * its halo stands behind it from `camera`, as in the game. `calm` holds it still.
 */
export function dropDraft(id: DropDraftId, camera: THREE.Camera, calm: boolean): THREE.Object3D {
  const d = DROP_DRAFTS[id],
    look = dropLook(
      { kind: d.kind, item: d.item, build: GUN_BUILDS[d.item as WeaponId], kr: 'kr' in d ? d.kr : 0, x: 0, z: 0 },
      document,
    );
  // the game's own geometry and materials, cached for the page's life: the workbench neither disposes them (owned: none
  // of its own) nor gives them shadows the game doesn't
  look.root.userData.shared = true;
  look.root.userData.owned = [];
  // the clock's tick on an empty child: the page fits its camera without what holds a tick (an effect's sparks), and
  // the drop itself must count
  const tick = new THREE.Object3D();
  tick.userData[TICK_EFFECTS] = (t: number) => poseDropLook(look, t, calm, camera.position);
  look.root.add(tick);
  poseDropLook(look, 0, calm, camera.position);
  return look.root;
}
