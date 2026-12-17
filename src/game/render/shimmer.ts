// The tell of someone invisible (Armbandet, in ?lab=powers): a faint, pale copy of the player that follows them, posed as
// they are, wavering in strength like air over a hot road. Enough to be found by whoever looks hard; you, watching
// yourself, always know where you are. With less motion asked for it holds steady.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { PlayerCopy } from './player-copy';

const COLOUR = '#dfe9ee'; // a pale, cold grey: the air bending, not a colour of anyone's
const OPACITY = 0.14; // subtle first: a hint of someone, not a ghost
const WAVER = 0.06; // how far the strength wavers either side
const WAVER_HZ = 1.3; // slow, as heat haze is: never a flicker

/** What the shimmer copies and draws into. */
export interface ShimmerDeps {
  scene: THREE.Scene;
  /** the player's model, copied pose and all, every frame */
  source: THREE.Object3D;
  /** whether less motion was asked for: then it holds steady */
  calmMotion: { readonly matches: boolean };
}

/** The shimmer over an invisible player. */
export class Shimmer {
  private copy: PlayerCopy | null = null;
  private readonly material = new THREE.MeshBasicMaterial({
    color: col(COLOUR),
    transparent: true,
    opacity: OPACITY,
    depthWrite: false,
    fog: true, // it fades into the fog as anyone does, rather than standing out of it
    toneMapped: false,
  });
  private t = 0;

  constructor(private readonly g: ShimmerDeps) {}

  /** Each frame: shows it where the player stands, posed as they are, while `on`; hides it otherwise. */
  update(on: boolean, dt: number) {
    // in first person the body is on a layer of its own the camera doesn't draw (first-person.ts): no shimmer round
    // your own eyes either
    if (!on || !this.g.source.layers.isEnabled(0)) {
      if (this.copy) this.copy.ghost.visible = false;
      return;
    }
    this.copy ??= new PlayerCopy(this.g.scene, this.g.source, this.material);
    this.copy.pose();
    this.copy.ghost.visible = true;
    this.t += dt;
    this.material.opacity = this.g.calmMotion.matches
      ? OPACITY
      : OPACITY + WAVER * Math.sin(this.t * WAVER_HZ * 2 * Math.PI);
  }
}
