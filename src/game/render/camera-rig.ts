// The camera: it circles the village behind the intro, follows you on foot, and swings in behind the car while you
// drive; a crash shakes it. The sun's shadow and the sky dome follow it.
// Moved from src/game/main.ts (#177); main.ts passes in the camera, the sun, the sky and the shared view state.
import type * as THREE from 'three';
import { clamp, wrap } from '../../world/math';
import type { GameState, ViewState } from '../state';
import type { Sky } from './sky';
import { SUN_DIR } from './stage';
import { shadowFocus, steadyShadowCentre, stepShadowSun } from './sun-shadow';

type Point = { x: number; z: number };
const _player = { x: 0, y: 0, z: 0 }; // the player's feet, for the shadow's pivot: no allocation per frame
const _focus = { x: 0, y: 0, z: 0 }; // where the shadow box would go, before steadyShadowCentre: no allocation per frame
const _shadowSun = { x: 0, y: 0, z: 0 }; // where the shadows are cast from: SUN_DIR, followed in steps (render/sun-shadow.ts)
const _pivot = { x: Number.NaN, y: 0, z: 0 }; // a point of the shadow image's pixel grid at the player, which the image turns about as the sun turns

// camera shake on a crash: a jolt that dies away, bigger for a harder hit; none with reduced motion
const SHAKE_S = 0.45,
  SHAKE_MIN_M = 0.08,
  SHAKE_MAX_M = 0.5,
  SHAKE_PER_DMG_M = 1 / 150; // s it lasts; camera offset (m) at the smallest and largest hit, and per point of car damage
const ZOOM_MIN = 0.6,
  ZOOM_MAX = 2; // camera zoom (#208), times the normal camera distance
const RISE_K = 5; // 1/s: how fast the camera follows a new height under your feet (a car's roof, #451): 90% in about 0.45 s
const HOP_FOLLOW = 0.3; // share of a hop's height the camera lifts with: some life in a jump, without the view bobbing

/** What the camera reads from the rest of the game. The getters are read every frame. */
export interface CameraRigDeps {
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  skyDome: Sky;
  game: Pick<GameState, 'started' | 'inCar' | 'pcar'>;
  view: ViewState;
  readonly dragging: boolean; // looking around by touch: the view doesn't swing back ahead meanwhile
  readonly inside: boolean; // in a safehouse: the camera pulls back
  groundAt(x: number, z: number): number;
  heightAt(x: number, z: number): number; // the terrain, which the camera stays above
  rnd(): number; // the shake's own stream, shared with the smoke, since both roll every frame
  calmMotion: { readonly matches: boolean }; // prefers-reduced-motion
  readonly sunIntensity: number; // the sun's intensity for the time of day under a clear sky (Daylight.sunIntensity)
}

/** Places the camera every frame; `shake` jolts it after a crash. */
export class CameraRig {
  private readonly g: CameraRigDeps;
  private shakeT = 0;
  private shakeM = 0;
  private rise = 0; // m the camera is lifted for what you stand on, easing after `floor`

  constructor(g: CameraRigDeps) {
    this.g = g;
  }

  shake = (dmg: number) => {
    if (this.g.calmMotion.matches) return;
    const m = Math.min(SHAKE_MAX_M, SHAKE_MIN_M + dmg * SHAKE_PER_DMG_M);
    if (this.shakeT <= 0 || m > this.shakeM) this.shakeM = m;
    this.shakeT = SHAKE_S;
  };

  /** Multiplies the camera distance by `factor` (above 1 is further out), within ZOOM_MIN..ZOOM_MAX. */
  zoom = (factor: number) => {
    this.g.view.zoom = clamp(this.g.view.zoom * factor, ZOOM_MIN, ZOOM_MAX);
  };

  /**
   * Follows T, the player or the car they drive; `now` is the frame's time (ms), for the clouds. On foot, `floor` is how high
   * what you stand on is (a car's roof, #451) and `y` how high you are: the camera eases up and down after the floor, rather
   * than jumping a metre and a half in a frame as you climb up or step off, and lifts with a share of each hop.
   */
  update(T: Point & { readonly floor?: number; readonly y?: number }, now: number, dt: number) {
    const { camera, sun, skyDome, game, view, groundAt, heightAt: hAt, rnd: dmgRnd } = this.g,
      floor = T.floor ?? 0,
      hop = this.g.calmMotion.matches ? 0 : Math.max(0, (T.y ?? 0) - floor); // reduced motion: hops don't move the view
    this.rise += (floor + HOP_FOLLOW * hop - this.rise) * (1 - Math.exp(-RISE_K * dt));
    let dist: number,
      ty = groundAt(T.x, T.z) + this.rise;
    if (!game.started) {
      view.camYaw = wrap(view.camYaw + dt * 0.07);
      dist = 46;
      view.camPitch = 0.42;
    } else if (game.inCar && game.pcar) {
      view.lookIdle += dt;
      if (view.lookIdle > 1.2 && !this.g.dragging) view.lookOff *= 0.02 ** dt;
      view.camYaw += wrap(game.pcar.h - game.pcar.slip * 0.6 + view.lookOff - view.camYaw) * Math.min(1, dt * 4.5);
      dist = 10 + Math.abs(game.pcar.v) * 0.09;
    } else dist = this.g.inside ? 15 : 6.2;
    if (game.started) dist *= view.zoom;
    const cp = Math.cos(view.camPitch),
      cx = T.x - Math.sin(view.camYaw) * dist * cp,
      cz = T.z + Math.cos(view.camYaw) * dist * cp;
    camera.position.set(cx, Math.max(ty + 1.5 + dist * Math.sin(view.camPitch), hAt(cx, cz) + 0.8), cz);
    camera.lookAt(T.x, ty + 1.5, T.z);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = Math.max(0, this.shakeT / SHAKE_S) ** 2 * this.shakeM * 2; // eases out, so the jolt fades instead of stopping dead
      camera.position.x += (dmgRnd() - 0.5) * k;
      camera.position.y += (dmgRnd() - 0.5) * k;
      camera.position.z += (dmgRnd() - 0.5) * k;
    }
    // the shadow box: ahead of the player in the camera's direction, moved only in whole pixels (render/sun-shadow.ts)
    // cx, cz are where the camera is before the shake, so a crash doesn't jolt the box
    shadowFocus(_focus, T.x, T.z, ty, cx, cz);
    const box = sun.shadow.camera,
      map = sun.shadow.mapSize,
      target = sun.target.position;
    stepShadowSun(_shadowSun, SUN_DIR);
    // the grid is counted from a point at the player, not from the box's centre 50 m ahead: as the sun turns, the image
    // then turns about the player, and the pixels under their feet hold still (#695)
    if (Number.isNaN(_pivot.x)) Object.assign(_pivot, { x: T.x, y: ty, z: T.z });
    _player.x = T.x;
    _player.y = ty;
    _player.z = T.z;
    const texelX = (box.right - box.left) / map.x,
      texelY = (box.top - box.bottom) / map.y;
    steadyShadowCentre(_pivot, _pivot, _player, _shadowSun, texelX, texelY);
    steadyShadowCentre(target, _pivot, _focus, _shadowSun, texelX, texelY);
    sun.position.set(target.x + _shadowSun.x * 400, target.y + _shadowSun.y * 400, target.z + _shadowSun.z * 400);
    skyDome.update(camera.position, now / 1000, dt);
    sun.intensity = this.g.sunIntensity * skyDome.sunFactor; // also centres the dome; the time of day sets the base, a cloud in front of the sun takes some away
  }
}
