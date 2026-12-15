// First person on foot (#923): zoom in past the closest third-person camera and you look from your own
// eyes, your body hidden; zoom out and you are back behind yourself. The mouse or a drag turns you and tilts the view
// up and down. In a car, in a house or in the garage the game's own camera takes over, and you come back to first
// person when you step out. Reads the player and the view; turns only the view's yaw, as the game's own look does.
import type * as THREE from 'three';
import { command, optional, toggle } from '#game/command-args';
import { type Commands, refuse } from '#game/commands';
import type { GameState, ViewState } from '#game/state';
import { clamp, wrap } from '#world/math';
import {
  EYE_ABOVE_WATER_M,
  EYE_M,
  LOOK_PITCH_K,
  LOOK_PITCH_MAX_RAD,
  LOOK_YAW_K,
  ZOOM_MAX,
  ZOOM_MIN,
} from './camera-rig';

// zooming out leaves first person once it adds up past this (times the distance), and zooming in at the camera's closest
// enters it once it adds up past its inverse: a pinch's fingers jitter, so a single move a hair either side of 1
// mid-pinch would flick it off and on; one wheel notch is about 1.16
const SWITCH_ZOOM = 1.05;
/** Why `first-person on` refused, for code that matches on it. */
export const FIRST_PERSON_REFUSAL = {
  /** you aren't on foot in the open: not started, in a car, a house or the garage */
  NOT_ON_FOOT: 'not-on-foot',
} as const;
// the camera's near plane while you look from your eyes, so a wall you stand against isn't cut away and seen through;
// the game's own is put back when you leave (as the driver's view does)
const NEAR_M = 0.1;
// in first person your body is on this layer, which the sun's shadow camera draws and the game's camera doesn't: you
// still cast your shadow, and your blob stays under you on layer 0. The garage uses layer 1 (camera-rig.ts) and the ink
// pass 31 (ink-pass.ts)
const BODY_LAYER = 2;

export interface FirstPersonDeps {
  camera: THREE.PerspectiveCamera;
  game: Pick<GameState, 'started' | 'inCar'>;
  view: Pick<ViewState, 'camYaw' | 'zoom'>;
  player: { mesh: THREE.Object3D & { blob: THREE.Object3D } }; // where you are drawn, between the game's steps
  shadowCamera: THREE.Camera; // the sun's (sun.shadow.camera): it draws your body's layer while you are in first person
  readonly bodyY: number; // how high your body is drawn this frame (m), lifted as the game's camera is: a roof eased, a share of a hop (loop.ts, camera-rig.ts)
  readonly jolt: Readonly<{ x: number; y: number; z: number }>; // m the game's camera shakes this frame (camera-rig.ts)
  readonly inside: boolean; // in a safehouse
  readonly showroom: boolean; // the garage is open
  readonly posing: boolean; // the character builder is open: the camera frames your front, so your body has to show
  waterLevelAt(x: number, z: number): number; // the water's surface (m) where it is wet, -Infinity where it is dry
}

/** The view from your eyes; `update` places the camera after the game's own has. */
export class FirstPerson {
  private readonly g: FirstPersonDeps;
  private isChosen = false; // zoomed in to first person; it shows whenever you are on foot
  /** rad above level: the weapons lab's aim hands its own back when you stop aiming, so the view doesn't jump */
  pitch = 0;
  private zoomedOut = 1; // how far zooming out has added up since you came into first person, times the distance
  private zoomedIn = 1; // how far zooming in has added up at the camera's closest, times the distance
  private isHiding = false; // the body was moved to BODY_LAYER here, and is put back on layer 0 here
  private hasNear = false; // the near plane is first person's, and is put back here
  private readonly near: number;

  constructor(g: FirstPersonDeps) {
    this.g = g;
    this.near = g.camera.near;
  }

  /** Whether the camera is at your eyes this frame. */
  get on() {
    return this.isChosen && this.onFoot;
  }

  /**
   * The wheel or a pinch, which `factor` multiplies the camera's distance by: in first person zooming out leaves it, and
   * zooming in past the closest third-person camera enters it. True when it took the zoom, so the camera doesn't.
   */
  zoom(factor: number): boolean {
    if (this.on) {
      this.zoomedOut = Math.max(1, this.zoomedOut * factor); // zooming in again takes back what a jitter added
      if (this.zoomedOut > SWITCH_ZOOM) {
        // the camera starts that far out from its closest, so a jitter back in doesn't put you straight back here
        this.isChosen = false;
        this.g.view.zoom = Math.min(ZOOM_MIN * this.zoomedOut, ZOOM_MAX); // within the camera's own limit
      }
      return true;
    }
    if (this.isChosen || this.g.view.zoom > ZOOM_MIN + 1e-6 || !this.onFoot) {
      this.zoomedIn = 1;
      return false;
    }
    this.zoomedIn = Math.min(1, this.zoomedIn * factor); // zooming out again takes back what a jitter took off
    // at its closest a zoom in wouldn't move the camera, so it is taken here; a zoom out goes on to the camera
    if (this.zoomedIn * SWITCH_ZOOM >= 1) return factor < 1;
    this.enter();
    return true;
  }

  /** The console's `first-person [on|off]`: to your eyes or back behind yourself without zooming; switches when you say neither. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      'first-person',
      command({
        help: 'look from your own eyes, or from behind you: switches when you say neither',
        examples: ['first-person', 'first-person off'],
        args: [optional(toggle('on'))],
        run: ({ on }) => {
          // chosen, not `on`: in a car first person is still chosen, and you step out into it
          if (!(on ?? !this.isChosen)) {
            this.isChosen = false; // the camera is back at the zoom it had: its closest, unless you zoomed out in a car
            return 'Behind you.';
          }
          if (!this.onFoot)
            return refuse(FIRST_PERSON_REFUSAL.NOT_ON_FOOT, 'First person is on foot, out in the open.');
          if (this.on) return 'From your eyes.'; // already: entering again would level the view
          this.g.view.zoom = ZOOM_MIN; // so zooming out leaves it as it would after zooming in
          this.enter();
          return 'From your eyes.';
        },
      }),
    );
  }

  private get onFoot() {
    const { game } = this.g;
    return game.started && !game.inCar && !this.g.inside && !this.g.showroom && !this.g.posing;
  }

  private enter() {
    this.isChosen = true;
    this.zoomedOut = 1;
    this.zoomedIn = 1;
    this.pitch = 0;
  }

  /** The look in first person: turns you and tilts the view. True when it took it, so the game's camera doesn't. */
  look(dx: number, dy: number): boolean {
    if (!this.on) return false;
    this.g.view.camYaw = wrap(this.g.view.camYaw + dx * LOOK_YAW_K);
    this.pitch = clamp(this.pitch - dy * LOOK_PITCH_K, -LOOK_PITCH_MAX_RAD, LOOK_PITCH_MAX_RAD);
    return true;
  }

  /**
   * After the game's camera is placed: moves it to your eyes in first person, and keeps your body out of its picture
   * meanwhile, though not out of the sun's. A car, a house or the scope hide you themselves (`visible`), apart from this.
   */
  update() {
    const { camera, player, view, shadowCamera } = this.g;
    if (!this.on) {
      this.zoomedOut = 1; // a pinch from before a car or a house doesn't count once you are back on foot
      this.pitch = 0; // and you step out of one looking level, not at the tilt you had before
      if (this.isHiding) {
        setLayer(player.mesh, 0, player.mesh.blob);
        shadowCamera.layers.disable(BODY_LAYER); // on layer 0 alone, the shadow draws what the game's camera does
        this.isHiding = false;
      }
      // getting into a car, the driver's view has just taken the near plane (cockpit.ts, before this): it hands back
      // first person's as you step out, and it is put back here once it is first person's again
      if (this.hasNear && camera.near === NEAR_M) {
        camera.near = this.near;
        camera.updateProjectionMatrix();
        this.hasNear = false;
      }
      return;
    }
    if (!this.hasNear) {
      camera.near = NEAR_M;
      camera.updateProjectionMatrix();
      this.hasNear = true;
    }
    // every frame, as a gun can be put in your hand meanwhile (shot-fx.ts)
    setLayer(player.mesh, BODY_LAYER, player.mesh.blob);
    if (!this.isHiding) {
      shadowCamera.layers.enable(BODY_LAYER); // with any layer besides 0, three draws the shadow camera's own layers
      this.isHiding = true;
    }
    const { x, z } = player.mesh.position,
      cp = Math.cos(this.pitch);
    // with the body: up a roof or a hop as the game's camera, and down as you wade, but never under the water's surface
    camera.position.set(x, Math.max(this.g.bodyY + EYE_M, this.g.waterLevelAt(x, z) + EYE_ABOVE_WATER_M), z);
    camera.lookAt(
      x + Math.sin(view.camYaw) * cp,
      camera.position.y + Math.sin(this.pitch),
      z - Math.cos(view.camYaw) * cp,
    );
    const { jolt } = this.g; // after the look, as the game's camera shakes: the view jolts, it doesn't turn
    camera.position.x += jolt.x;
    camera.position.y += jolt.y;
    camera.position.z += jolt.z;
  }
}

// puts `o` and everything under it on `layer` alone, except `skip` and what is under it
function setLayer(o: THREE.Object3D, layer: number, skip: THREE.Object3D) {
  if (o === skip) return;
  o.layers.set(layer);
  for (let i = 0; i < o.children.length; i++) setLayer(o.children[i], layer, skip);
}
