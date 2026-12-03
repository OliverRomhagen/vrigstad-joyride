// First person on foot (lab: firstperson): zoom in past the closest third-person camera and you look from your own
// eyes, your body hidden; zoom out and you are back behind yourself. The mouse or a drag turns you and tilts the view
// up and down. In a car, in a house or in the garage the game's own camera takes over, and you come back to first
// person when you step out. Reads the player and the view; turns only the view's yaw, as the game's own look does.
import type * as THREE from 'three';
import { clamp, wrap } from '#world/math';
import type { GameState, ViewState } from '../state';
import { ZOOM_MIN } from './camera-rig';

const EYE_M = 1.6; // the eye over your feet: the head's middle is 1.62 m up (models.ts)
const PITCH_MAX_RAD = 1.35; // up or down from level
const LOOK_YAW_K = 0.006, // rad per pixel of look, as the game's own camera
  LOOK_PITCH_K = 0.004;
// the camera's near plane while you look from your eyes, so a wall you stand against isn't cut away and seen through;
// the game's own is put back when you leave (as the driver's view does)
const NEAR_M = 0.1;

export interface FirstPersonDeps {
  camera: THREE.PerspectiveCamera;
  game: Pick<GameState, 'started' | 'inCar'>;
  view: Pick<ViewState, 'camYaw' | 'zoom'>;
  player: { readonly y: number; mesh: THREE.Object3D }; // mesh: where you are drawn, between the game's steps
  groundAt(x: number, z: number): number;
  readonly inside: boolean; // in a safehouse
  readonly showroom: boolean; // the garage is open
}

/** The view from your eyes; `update` places the camera after the game's own has. */
export class FirstPerson {
  private readonly g: FirstPersonDeps;
  private isChosen = false; // zoomed in to first person; it shows whenever you are on foot
  /** rad above level: the weapons lab's aim hands its own back when you stop aiming, so the view doesn't jump */
  pitch = 0;
  private isHiding = false; // the body was hidden here, and is shown again here
  private readonly near: number;

  constructor(g: FirstPersonDeps) {
    this.g = g;
    this.near = g.camera.near;
  }

  /** Whether the camera is at your eyes this frame. */
  get on() {
    const { game } = this.g;
    return this.isChosen && game.started && !game.inCar && !this.g.inside && !this.g.showroom;
  }

  /**
   * The wheel or a pinch, which `factor` multiplies the camera's distance by: in first person zooming out leaves it, and
   * zooming in past the closest third-person camera enters it. True when it took the zoom, so the camera doesn't.
   */
  zoom(factor: number): boolean {
    if (this.on) {
      if (factor > 1) this.isChosen = false; // and the camera is back at its closest
      return true;
    }
    if (this.isChosen || factor >= 1 || this.g.view.zoom > ZOOM_MIN + 1e-6) return false;
    const { game } = this.g;
    if (!game.started || game.inCar || this.g.inside || this.g.showroom) return false;
    this.isChosen = true;
    this.pitch = 0;
    return true;
  }

  /** The look in first person: turns you and tilts the view. True when it took it, so the game's camera doesn't. */
  look(dx: number, dy: number): boolean {
    if (!this.on) return false;
    this.g.view.camYaw = wrap(this.g.view.camYaw + dx * LOOK_YAW_K);
    this.pitch = clamp(this.pitch - dy * LOOK_PITCH_K, -PITCH_MAX_RAD, PITCH_MAX_RAD);
    return true;
  }

  /** After the game's camera is placed: moves it to your eyes in first person, and hides your body meanwhile. */
  update() {
    const { camera, player, view } = this.g;
    if (!this.on) {
      // a car or a house hides you themselves, and shows you again as you step out
      if (this.isHiding && !this.g.game.inCar && !this.g.inside) player.mesh.visible = true;
      if (this.isHiding) {
        camera.near = this.near;
        camera.updateProjectionMatrix();
      }
      this.isHiding = false;
      return;
    }
    // every frame, not once: stepping out of a car, the driver's view puts its own back after this has run (cockpit.ts)
    if (camera.near !== NEAR_M) {
      camera.near = NEAR_M;
      camera.updateProjectionMatrix();
    }
    this.isHiding = true;
    player.mesh.visible = false;
    const { x, z } = player.mesh.position,
      cp = Math.cos(this.pitch);
    camera.position.set(x, this.g.groundAt(x, z) + player.y + EYE_M, z);
    camera.lookAt(
      x + Math.sin(view.camYaw) * cp,
      camera.position.y + Math.sin(this.pitch),
      z - Math.cos(view.camYaw) * cp,
    );
  }
}
