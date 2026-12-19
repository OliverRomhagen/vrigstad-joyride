// EPA-lillebror's afterimage (#1542, ?lab=lillebror): where a burst of his sneakers starts, a see-through neon copy of
// him stays behind, caught mid-stride, and fades. The police chase it for as long as it lasts (Wanted.fool). One copy of
// the player's model, made the first time and posed again for each burst. With less motion asked for, it only fades:
// it never moves, and doesn't flicker.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { NEON } from './sneaker-tracks';

const OPACITY = 0.45; // see-through: a trick of the light, not a second boy
// in its last half it flickers out on this beat, as an afterimage does: each off and on beat this long, so it flashes
// under three times a second (ACCESSIBILITY.md)
const FLICKER_S = 0.17;

/** What the afterimage copies and draws into. */
export interface AfterimageDeps {
  scene: THREE.Scene;
  /** the player's model, copied pose and all */
  source: THREE.Object3D;
  /** the player asked for less motion: it fades without flickering */
  calmMotion: { readonly matches: boolean };
}

/** The parts of a person that pose: the model, its body, and its legs and arms (render/models.ts's Person). */
type Posed = THREE.Object3D & {
  body?: THREE.Object3D;
  legs?: THREE.Object3D[];
  arms?: THREE.Object3D[];
  blob?: THREE.Object3D;
};
const posedParts = (p: Posed): THREE.Object3D[] => [
  p,
  ...(p.body ? [p.body] : []),
  ...(p.legs ?? []),
  ...(p.arms ?? []),
];

/** One afterimage of the player. */
export class Afterimage {
  private ghost: THREE.Object3D | null = null;
  /** the copy's posed parts, each beside the player's it copies */
  private readonly pairs: { to: THREE.Object3D; from: THREE.Object3D }[] = [];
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
    if (seconds <= 0) {
      // none at all (afterimage-time tuned to 0): update() never runs down a time of 0, so it would stay
      if (this.ghost) this.ghost.visible = false;
      this.leftS = 0;
      return;
    }
    if (!this.ghost) this.ghost = this.make();
    // where each part is, how it's turned and stretched: a swinging leg, an arm out, the model's size
    for (const { to, from } of this.pairs) {
      to.position.copy(from.position);
      to.quaternion.copy(from.quaternion);
      to.scale.copy(from.scale);
    }
    this.ghost.visible = true;
    this.leftS = this.lastsS = seconds;
    this.material.opacity = OPACITY;
  }

  /** Fades it by `dt` seconds. */
  update(dt: number) {
    const ghost = this.ghost;
    if (!ghost || this.leftS <= 0) return;
    this.leftS -= dt;
    const t = 1 - this.leftS / this.lastsS,
      off = t > 0.5 && !this.g.calmMotion.matches && Math.floor(this.leftS / FLICKER_S) % 2 === 0;
    ghost.visible = this.leftS > 0 && !off; // hidden, not drawn clear, on the flicker's off beats
    this.material.opacity = OPACITY * (1 - t * t);
  }

  // a copy of the player's model's posed parts, in the neon, with no shadow and no ink: light, not a body
  private make() {
    const source = this.g.source as Posed,
      ghost = source.clone(true) as Posed,
      from = posedParts(source),
      // clone() keeps the order of children, so the copy's parts are where the source's are in it
      partOf = (o: THREE.Object3D | undefined) => (o ? ghost.children[source.children.indexOf(o)] : undefined);
    const to = [ghost, partOf(source.body), ...(source.legs ?? []).map(partOf), ...(source.arms ?? []).map(partOf)];
    from.forEach((f, i) => {
      const t = to[i];
      if (t) this.pairs.push({ to: t, from: f });
    });
    const keep = new Set(this.pairs.map(p => p.to));
    // only the posed parts: no blob shadow, no ink lines (the WebGL fallback's), no gun that was in his hand
    for (const part of [...ghost.children]) if (!keep.has(part)) ghost.remove(part);
    for (const { to: part } of this.pairs)
      if (part !== ghost) for (const child of [...part.children]) part.remove(child);
    ghost.traverse(o => {
      delete o.userData[INK_FLAG];
      o.layers.set(0); // the main camera's, also when it was copied in first person, which hides the player's own
      if (o instanceof THREE.Mesh) {
        o.material = this.material;
        o.castShadow = o.receiveShadow = false;
      }
    });
    ghost.renderOrder = 1;
    ghost.visible = false;
    this.g.scene.add(ghost);
    return ghost;
  }
}
