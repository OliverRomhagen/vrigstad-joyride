// EPA-lillebror's afterimage (#1542, ?character=lillebror): where a burst of his sneakers starts, a see-through neon copy of
// him stays behind, caught mid-stride, and fades. The police chase it for as long as it lasts (Wanted.fool). One copy of
// the player's model, made the first time and posed again for each burst. With less motion asked for, it only fades:
// it never moves, and doesn't flicker.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { PlayerCopy } from './player-copy';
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

/** One afterimage of the player. */
export class Afterimage {
  private copy: PlayerCopy | null = null;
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
      if (this.copy) this.copy.ghost.visible = false;
      this.leftS = 0;
      return;
    }
    this.copy ??= new PlayerCopy(this.g.scene, this.g.source, this.material);
    this.copy.pose();
    this.copy.ghost.visible = true;
    this.leftS = this.lastsS = seconds;
    this.material.opacity = OPACITY;
  }

  /** Fades it by `dt` seconds. */
  update(dt: number) {
    const ghost = this.copy?.ghost;
    if (!ghost || this.leftS <= 0) return;
    this.leftS -= dt;
    const t = 1 - this.leftS / this.lastsS,
      off = t > 0.5 && !this.g.calmMotion.matches && Math.floor(this.leftS / FLICKER_S) % 2 === 0;
    ghost.visible = this.leftS > 0 && !off; // hidden, not drawn clear, on the flicker's off beats
    this.material.opacity = OPACITY * (1 - t * t);
  }
}
