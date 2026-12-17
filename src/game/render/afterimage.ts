// EPA-lillebror's afterimage (#1542, ?lab=lillebror): where a burst of his sneakers starts, a see-through neon copy of
// him stays behind, caught mid-stride, and fades. The police chase it for as long as it lasts (Wanted.fool). One copy of
// the player's model, made the first time and posed again for each burst. With less motion asked for, it fades the same:
// it never moves.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { NEON } from './sneaker-tracks';

const OPACITY = 0.45; // see-through: a trick of the light, not a second boy
const FLICKER_S = 0.12; // in its last half it flickers out on this beat, as an afterimage does

/** What the afterimage copies and draws into. */
export interface AfterimageDeps {
  scene: THREE.Scene;
  /** the player's model, copied pose and all */
  source: THREE.Object3D;
}

/** One afterimage of the player. */
export class Afterimage {
  private ghost: THREE.Object3D | null = null;
  private readonly material = new THREE.MeshBasicMaterial({
    color: col(NEON),
    transparent: true,
    opacity: OPACITY,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  private leftS = 0;
  private lastsS = 1;

  constructor(private readonly g: AfterimageDeps) {}

  /** Leaves an afterimage where the player stands now, posed as they are, for `seconds`. */
  leave(seconds: number) {
    if (!this.ghost) this.ghost = this.make();
    const ghost = this.ghost;
    const parts: THREE.Object3D[] = [],
      from: THREE.Object3D[] = [];
    ghost.traverse(o => parts.push(o));
    this.g.source.traverse(o => from.push(o));
    // the same tree, so part for part: where each is, how it's turned and stretched (a swinging leg, an arm out)
    for (let i = 0; i < parts.length && i < from.length; i++) {
      parts[i].position.copy(from[i].position);
      parts[i].quaternion.copy(from[i].quaternion);
      parts[i].scale.copy(from[i].scale);
    }
    ghost.visible = true;
    this.leftS = this.lastsS = seconds;
    this.material.opacity = OPACITY;
  }

  /** Fades it by `dt` seconds. */
  update(dt: number) {
    const ghost = this.ghost;
    if (!ghost?.visible) return;
    this.leftS -= dt;
    if (this.leftS <= 0) {
      ghost.visible = false;
      return;
    }
    const t = 1 - this.leftS / this.lastsS,
      off = t > 0.5 && Math.floor(this.leftS / FLICKER_S) % 2 === 0;
    this.material.opacity = off ? 0 : OPACITY * (1 - t * t);
  }

  // a copy of the player's model, in the neon, with no shadow and no ink outline: light, not a body
  private make() {
    const ghost = this.g.source.clone(true);
    ghost.traverse(o => {
      delete o.userData[INK_FLAG];
      if (o instanceof THREE.Mesh) {
        o.material = this.material;
        o.castShadow = o.receiveShadow = false;
      }
    });
    // its blob shadow, which clone() doesn't name: the part in the same place in the tree as the source's
    const blob = (this.g.source as THREE.Object3D & { blob?: THREE.Object3D }).blob,
      sourceParts: THREE.Object3D[] = [],
      ghostParts: THREE.Object3D[] = [];
    this.g.source.traverse(o => sourceParts.push(o));
    ghost.traverse(o => ghostParts.push(o));
    const at = blob ? sourceParts.indexOf(blob) : -1;
    if (at >= 0 && ghostParts[at]) ghostParts[at].visible = false;
    ghost.renderOrder = 1;
    ghost.visible = false;
    this.g.scene.add(ghost);
    return ghost;
  }
}
