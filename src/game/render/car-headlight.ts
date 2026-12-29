// The player's car lights what is ahead of it with a real light (#980): the road, the houses, the trees and the car in front
// catch it, which the beams on the road (car-beams.ts) can't do. One SpotLight, no shadow, on the car you drive only; the
// other cars keep their emissive lamps, glow and beams.
//
// A light in the scene costs every lit fragment, and adding or removing one recompiles the materials. So the light is in
// the scene only while it is dark enough to want it: by day nothing is paid, and the recompile comes once at dusk and once
// at dawn, not each time you get in or out of the car (on foot it stays in the scene at intensity 0).
import * as THREE from 'three';
import { hasLamps, type LampState } from '#game/car-lamps';
import { LEGACY_LIGHT } from '#world/three-legacy';
import { HEAD } from './car-glow';
import type { RenderedCar } from './car-meshes';
import { headColourOf } from './car-parts/lamps';
import { type LampLayout, lampLayout } from './lamp-layout';
import { drawnHeading } from './smoothing';

/** the light's reach (m) and the half-angle of its cone (rad), with a soft edge (three's penumbra, 0 to 1) */
const REACH_M = 45,
  CONE_RAD = THREE.MathUtils.degToRad(32),
  PENUMBRA = 0.6;
/** a full light's intensity in candela: about the road's light from a sun on it at 10 m, falling with the square of the distance */
const INTENSITY = 130 * LEGACY_LIGHT;
/** how far ahead and down the light aims (m) */
const AIM_AHEAD_M = 20,
  AIM_DOWN_M = 1.2;
/** the light is in the scene from this much dark: a little over none, so a dusk that hovers at the edge doesn't add and remove it each frame */
const DARK_ON = 0.02,
  DARK_OFF = 0.005;
const _lamps: LampLayout = { y: 0, side: 0, front: 0, back: 0 }; // lampLayout writes each car's lamps here, so no frame allocates

export class CarHeadlight {
  /** whether the light is on, lighting the player's car: the test hook's `lights.headlight` */
  on = false;
  private readonly light = new THREE.SpotLight(HEAD, 0, REACH_M, CONE_RAD, PENUMBRA);
  private readonly scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.light.castShadow = false;
    this.light.name = 'car-headlight';
  }

  /** Once a frame: the light on `car` (null on foot), scaled by `dark` (lightLevel's) and what its headlamps show; a vehicle with no lamps (hasLamps) lights nothing. */
  update(car: RenderedCar | null, dark: number, lamps: LampState) {
    const inScene = this.light.parent !== null;
    if (!inScene && dark > DARK_ON) this.scene.add(this.light, this.light.target);
    else if (inScene && dark < DARK_OFF) this.scene.remove(this.light, this.light.target);
    const k = car && hasLamps(car.type) && !lamps.hazard ? dark * Math.min(1, lamps.head) : 0;
    this.on = k > 0 && this.light.parent !== null;
    this.light.intensity = INTENSITY * k;
    if (!car) return;
    this.light.color.copy(headColourOf(car.parts, HEAD)); // yellow headlights light the road yellow, as their beams and glow do
    const h = drawnHeading(car.mesh); // where and which way the car is drawn, between two of the game's steps (render/smoothing.ts)
    const fx = Math.sin(h),
      fz = -Math.cos(h);
    const { x, y, z } = car.mesh.position;
    const lamp = lampLayout(car.T, _lamps); // where the glow and the beams put the headlamps too
    this.light.position.set(x + fx * lamp.front, y + lamp.y, z + fz * lamp.front);
    this.light.target.position.set(x + fx * AIM_AHEAD_M, y - AIM_DOWN_M, z + fz * AIM_AHEAD_M);
  }
}
