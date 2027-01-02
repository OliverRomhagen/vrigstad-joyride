// The capture hook for the teaser and poster rig (tools/trailer): with ?capture, the game's internals go on window.__G so
// the rig can stage shots, and window.__cam, when the rig sets it, places the camera just before each frame is drawn.
// Unlike the test hook it writes to the game. It replaces splicing hooks into main.ts's text, which broke whenever code
// moved out of it (#177): a name that moves now fails the typecheck instead of the rig.
import type * as THREE from 'three';
import type { GameState } from './state';

type Point = { x: number; z: number };
type Pose = Point & { h: number }; // h: heading (rad), which the rig's moving cameras aim by
type CaptureWindow = { __G?: unknown; __cam?: ((camera: THREE.PerspectiveCamera, target: Pose) => void) | null };

/** What the rig reads and drives. tools/trailer/inpage.js, shots.js and release-shots.js use these names. The rig is plain JS, so the ones only
 * it reads are `unknown`: what the typecheck holds is that each name is here, and no other. */
export interface CaptureHookDeps {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  game: GameState;
  player: Point;
  /** what the game's camera follows this frame, where it is drawn (GameLoop's cameraTarget) */
  cameraTarget: () => Pose;
  THREE: unknown;
  view: unknown;
  cars: unknown;
  keys: unknown;
  joy: unknown;
  D: unknown;
  R: unknown;
  nodes: unknown;
  nodeKey: unknown;
  driveable: unknown;
  hAt: unknown;
  action: unknown;
  addCar: unknown;
  removeCar: unknown;
  placeCar: unknown;
  carGeo: unknown;
  sun: unknown;
  SUN_DIR: unknown;
  wanted: unknown;
  places: unknown;
  wallet: unknown;
  TRISS_KR: unknown;
  vehicleVisuals: unknown;
  /** the console's commands: `emote dance`, `time dusk`, `go verkstan`, `car volvo` run through commands.run(line, 'script') */
  commands: unknown;
  /** the pedestrians (crowd.npcs), for a shot that stages one */
  crowd: unknown;
  /** the Rapier lab once it has loaded (the bales and bins are knocked about by it), or null before */
  rapier: unknown;
  /** the cats round the player (colony.cats), for a shot that films one */
  colony: unknown;
  /** every tree drawn, flat [x, z, scale, …]: the trees a car can snap */
  treeSpots: unknown;
  /** the moose near the player (moose.moose), for a shot that places one where it would graze */
  moose: unknown;
  /** Plåt-Pelle as he works his yard (yardOwner.owner): where he is, which way he faces and what he is doing, for a shot that films him */
  owner: unknown;
  /** the water's surface at (x, z) (m), -Infinity on dry land: where a swimmer is drawn, for a camera that sits on the water */
  waterLevelAt: unknown;
  /** refreshes what the game places round the camera (the toon style's window frames, #413) once the rig has moved it */
  followCamera?: () => void;
}

/** Installs the hook when the page's query has `capture`; otherwise does nothing. */
export function installCaptureHook(g: CaptureHookDeps, search: string) {
  if (!new URLSearchParams(search).has('capture')) return;
  const win = window as unknown as CaptureWindow,
    { renderer, camera } = g,
    render = renderer.render.bind(renderer);
  // after the game has placed its camera, so the rig's camera wins; the target is what the game's camera follows, as drawn
  renderer.render = (scene, cam) => {
    if (win.__cam) {
      win.__cam(camera, g.cameraTarget());
      g.followCamera?.(); // the game placed them round its own camera, before the rig moved it
    }
    render(scene, cam);
  };
  win.__G = g;
}
