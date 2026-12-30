// A see-through copy of the player's model, posed as the player is: what EPA-lillebror's afterimage leaves behind
// (afterimage.ts, #1542) and the shimmer that gives away someone invisible (shimmer.ts, Armbandet's). Only the posed parts are
// copied, in one material of the effect's own, with no shadow and no ink: light, not a body. Given no material, the copy
// keeps the player's own and its ink, as you in the salon's mirror (salon.ts, #2924).
import * as THREE from 'three';
import { INK_FLAG } from './ink-flag';
import { WORN_FLAG } from './worn-items';

/** The parts of a person that pose: the model, its body, and its legs and arms (render/models.ts's Person). */
type Posed = THREE.Object3D & {
  body?: THREE.Object3D;
  legs?: THREE.Object3D[];
  arms?: THREE.Object3D[];
  forearms?: THREE.Object3D[];
  hands?: THREE.Object3D[];
  blob?: THREE.Object3D;
};
const posedParts = (p: Posed): THREE.Object3D[] => [
  p,
  ...(p.body ? [p.body] : []),
  ...(p.legs ?? []),
  ...(p.arms ?? []),
  ...(p.forearms ?? []),
  ...(p.hands ?? []),
];

/** One copy of the player's model, added to the scene hidden. */
export class PlayerCopy {
  readonly ghost: THREE.Object3D;
  /** the copy's posed parts, each beside the player's it copies */
  private readonly pairs: { to: THREE.Object3D; from: THREE.Object3D }[] = [];

  /** whether the copy wears the player's own materials, followed on every pose */
  private readonly ownLook: boolean;

  constructor(scene: THREE.Object3D, source: THREE.Object3D, material: THREE.Material | null) {
    this.ownLook = !material;
    const model = source as Posed,
      ghost = model.clone(true) as Posed,
      from = posedParts(model),
      // clone() keeps the order of children, so the copy's part is where the source's is in it: a forearm in its arm
      partOf = (o: THREE.Object3D): THREE.Object3D | undefined => {
        if (o === model) return ghost;
        const parent = o.parent && partOf(o.parent);
        return parent?.children[o.parent!.children.indexOf(o)];
      };
    const to = from.map(partOf);
    from.forEach((f, i) => {
      const t = to[i];
      if (!t) return;
      this.pairs.push({ to: t, from: f });
      // what's worn on the part follows the player's too, as place() moves it after a new look
      if (t !== ghost)
        f.children.forEach((item, j) => {
          const copy = t.children[j];
          if (item.userData[WORN_FLAG] && copy) this.pairs.push({ to: copy, from: item });
        });
    });
    const keep = new Set(this.pairs.map(p => p.to).filter(o => !o.userData[WORN_FLAG]));
    // only the posed parts and what's worn on them (a rocket, sneakers: part of the silhouette): no blob shadow, no ink
    // lines (the WebGL fallback's), no gun that was in his hand
    for (const part of [...ghost.children]) if (!keep.has(part)) ghost.remove(part);
    for (const part of keep)
      if (part !== ghost)
        for (const child of [...part.children])
          if (child.userData[WORN_FLAG])
            child.clear(); // its ink lines (the WebGL fallback's) go, the item stays
          else if (!keep.has(child)) part.remove(child); // a forearm in its arm stays
    ghost.traverse(o => {
      if (material) delete o.userData[INK_FLAG];
      o.layers.set(0); // the main camera's, also when it was copied in first person, which hides the player's own
      if (o instanceof THREE.Mesh) {
        if (material) o.material = material;
        o.castShadow = false;
        o.receiveShadow = !material; // a body in the shade it stands in; light casts none
      }
    });
    ghost.renderOrder = 1;
    ghost.visible = false;
    scene.add(ghost);
    this.ghost = ghost;
  }

  /**
   * Poses the copy as the player stands now: where each part is, how it's turned and stretched, the model's size, and
   * what it's made of, since the look builder swaps a part's shape for new clothes or hair (models.ts's dressPerson).
   */
  pose() {
    for (const { to, from } of this.pairs) {
      to.position.copy(from.position);
      to.quaternion.copy(from.quaternion);
      to.scale.copy(from.scale);
      to.visible = from.visible; // a held item shows only while carried (player-pose.ts carry); worn ones always do
      if (to instanceof THREE.Mesh && from instanceof THREE.Mesh) {
        if (to.geometry !== from.geometry) to.geometry = from.geometry; // shared, from the parts' cache: nothing to dispose
        if (this.ownLook) to.material = from.material;
      }
    }
  }
}
