// The EPA-traktor's fluffy dice (#466): a pair on cords from where the mirror hangs, at the top of the windscreen, in the model's
// body frame (-z forward, +y up; the Duett's cabin, measured from its glass). They swing with the car (sim/parts/epa-motion.ts) and
// hang still for reduced motion. Their cords are rigid and the swing turns the group about the mirror. Their own materials and
// geometry are the drawer's: freed when the option changes or the car goes (the car frees `materials`).
import * as THREE from 'three';
import { BODY_NODE } from '#game/render/vehicle-registry';
import { DICE_COLOURS } from '#game/sim/parts/epa-dice';
import { type DiceSwing, restingDice, stepDiceSwing } from '#game/sim/parts/epa-motion';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartFrame, PartTarget } from './index';

const DICE_NODE = 'parts_dice'; // not 'body_' (the paint's) and not 'glass_' (the damage's cracks)
const MIRROR = { x: 0, y: 1.46, z: -0.16 }; // m, body frame
const CORD_M = 0.12;
const DICE_M = 0.085;
const DICE_APART_M = 0.07; // each side of the middle
const SECOND_LOWER_M = 0.04; // the second die hangs a little lower, as a pair does
const CORD_RADIUS_M = 0.004;
const FLUFF = { [DICE_COLOURS.WHITE]: 0xf2efe8, [DICE_COLOURS.PINK]: 0xf06fa8, [DICE_COLOURS.RED]: 0xd4202a } as const;
const CORD = 0x222222;

// shared shapes, kept for the page's life like the models' templates; no uv, so they share the model's shader programs
const dieGeo = new THREE.BoxGeometry(DICE_M, DICE_M, DICE_M);
const cordGeo = new THREE.CylinderGeometry(CORD_RADIUS_M, CORD_RADIUS_M, CORD_M, 6);
dieGeo.deleteAttribute('uv');
cordGeo.deleteAttribute('uv');

/** What hangs on a model: the group, its two materials and its swing. Per model root, so the loop looks nothing up by name. */
interface Hung {
  group: THREE.Group;
  materials: THREE.Material[];
  swing: DiceSwing;
}
const hungOn = new WeakMap<THREE.Object3D, Hung>();

function remove(root: THREE.Object3D, materials: Set<THREE.Material>) {
  const hung = hungOn.get(root);
  if (!hung) return;
  hung.group.removeFromParent();
  for (const m of hung.materials) {
    materials.delete(m);
    m.dispose();
  }
  hungOn.delete(root);
}

export const DICE_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    remove(root, materials);
    const body = root.getObjectByName(BODY_NODE);
    if (!body || !id || !(id in FLUFF)) return;
    const fluff = new THREE.MeshStandardMaterial({
        color: col(FLUFF[id as keyof typeof FLUFF]),
        roughness: 1,
        metalness: 0,
      }),
      string = new THREE.MeshStandardMaterial({ color: col(CORD), roughness: 0.9, metalness: 0 }),
      group = new THREE.Group();
    fluff.name = 'dice_fluff';
    string.name = 'dice_cord';
    group.name = DICE_NODE;
    group.position.set(MIRROR.x, MIRROR.y, MIRROR.z);
    for (const [i, side] of [-1, 1].entries()) {
      const drop = i * SECOND_LOWER_M,
        cord = new THREE.Mesh(cordGeo, string),
        die = new THREE.Mesh(dieGeo, fluff);
      cord.position.set(side * DICE_APART_M, -(CORD_M + drop) / 2, 0);
      cord.scale.y = 1 + drop / CORD_M;
      die.position.set(side * DICE_APART_M, -CORD_M - drop - DICE_M / 2, 0);
      die.rotation.set(0.4 * (i + 1), 0.6, 0.2 * i); // turned off the axes, as hung dice are
      group.add(cord, die);
    }
    for (const m of group.children) (m as THREE.Mesh).castShadow = (m as THREE.Mesh).receiveShadow = false;
    materials.add(fluff); // the car frees them with its own
    materials.add(string);
    hungOn.set(root, { group, materials: [fluff, string], swing: restingDice() });
    body.add(group);
  },
  tick({ root }: PartTarget, _id, frame: PartFrame) {
    const hung = hungOn.get(root);
    if (!hung) return;
    stepDiceSwing(hung.swing, frame.longAcc, frame.latAcc, frame.dt, frame.calm);
    hung.group.rotation.x = hung.swing.pitch; // about x, a positive angle swings the dice towards -z, the nose
    hung.group.rotation.z = hung.swing.roll; // about z, towards +x, the right
  },
};
