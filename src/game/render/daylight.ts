import * as THREE from 'three';
import type { Sky } from '#game/day-cycle';
import { LEGACY_LIGHT, srgb } from '#world/three-legacy';

const SUN_I = 0.95,
  HEMI_I = 0.62; // midday intensities in r128 units, which the scene was tuned with
const SKY_DIM = 0.45; // sky dome and fog brightness lost per unit of Sky.light below 1
const lin = (c: number) => new THREE.Color(c).convertSRGBToLinear();
// Light colours are linear. The sky, fog and clear colours stay sRGB: three applies fog after the output conversion.
const SUN_DAY = lin(0xfff4dd),
  SUN_LOW = lin(0xffa860);
const HEMI_DAY = lin(0xffffff),
  HEMI_LOW = lin(0xffd6b0);
const TOP_DAY = srgb(0x5f97c9),
  TOP_LOW = srgb(0x7c8cbf);
const HOR_DAY = srgb(0xd6e4e6),
  HOR_LOW = srgb(0xf2c39a);
const GLOW_DAY = srgb(0xfff1d0),
  GLOW_LOW = srgb(0xffa860);
// the real night (#1677): a deep blue sky, lighter at the horizon, and a cool moonlight
const TOP_NIGHT = srgb(0x060b18),
  HOR_NIGHT = srgb(0x141d30);
const MOON = lin(0xb8c8ff),
  HEMI_NIGHT = lin(0xccd4e8);
const GLOW_MOON = srgb(0x8f9bb8);
const MOON_I = 0.22; // a high full moon's direct light, × the midday sun's

/** What the time of day changes in the scene. `sunDir` is shared with the sky dome's shader and the shadow camera. */
export interface DaylightTargets {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  sunDir: THREE.Vector3;
  dome: {
    top: { value: THREE.Color };
    hor: { value: THREE.Color };
    sunC: { value: THREE.Color };
    moonDir: { value: THREE.Vector3 };
    realSun: { value: THREE.Vector3 };
    glowDir: { value: THREE.Vector3 };
    night: { value: number };
    glowShare: { value: number };
  };
  fog: THREE.Color;
  background: THREE.Color;
}

/**
 * Turns a Sky into light and sky colours. It changes intensities and colours only: the sun keeps casting shadows even
 * when it gives almost no light, because switching a light or its shadows on or off recompiles every material.
 */
export class Daylight {
  /** the sun's intensity for the time of day under a clear sky; the clouds' shade (sky.ts) multiplies it, so the camera rig sets sun.intensity */
  sunIntensity = SUN_I * LEGACY_LIGHT;
  /** how much of the sun's sparkle the water keeps: the sun's, fading with its glow as it sets, then the moon's light */
  glint = 1;
  constructor(private readonly targets: DaylightTargets) {}

  apply(sky: Sky) {
    const { sun, hemi, sunDir, dome, fog, background } = this.targets;
    sunDir.set(sky.x, sky.y, sky.z);
    // by night the light that casts the shadows is the moon's (day-cycle.ts aims it); sky.sun is then 0
    this.sunIntensity = SUN_I * LEGACY_LIGHT * (sky.sun + MOON_I * sky.moon);
    // both are 0 at the switch (day-cycle.ts), so the glints don't jump from the sun to the moon
    this.glint = sky.sun > 0 ? sky.glow : MOON_I * sky.moon;
    sun.color.copy(SUN_DAY).lerp(SUN_LOW, sky.warm).lerp(MOON, sky.night);
    hemi.intensity = HEMI_I * LEGACY_LIGHT * sky.light;
    hemi.color
      .copy(HEMI_DAY)
      .lerp(HEMI_LOW, sky.warm * 0.5)
      .lerp(HEMI_NIGHT, sky.night);
    dome.moonDir.value.set(sky.moonDir.x, sky.moonDir.y, sky.moonDir.z);
    dome.realSun.value.set(sky.sunDir.x, sky.sunDir.y, sky.sunDir.z);
    // the glow is round the light: the sun as the shadows have it, or the moon where it really is, unheld
    if (sky.sun > 0) dome.glowDir.value.set(sky.x, sky.y, sky.z);
    else dome.glowDir.value.set(sky.moonDir.x, sky.moonDir.y, sky.moonDir.z);
    dome.night.value = sky.night;
    const dim = 1 - SKY_DIM * (1 - sky.light);
    dome.top.value
      .copy(TOP_DAY)
      .lerp(TOP_LOW, sky.warm * 0.7)
      .multiplyScalar(dim)
      .lerp(TOP_NIGHT, sky.night);
    dome.hor.value
      .copy(HOR_DAY)
      .lerp(HOR_LOW, sky.warm * 0.8)
      .multiplyScalar(dim)
      .lerp(HOR_NIGHT, sky.night);
    // by night the glow is the moon's; sky.glow fades it out and in across the switch (day-cycle.ts). Only the glow and
    // the clouds' rims fade with it: the clouds' lit side keeps sunC's colour, and NIGHT_CLOUD_DIM (sky.ts) darkens it
    // with the night, so it isn't dimmed twice between the sun at 3° and at -1°
    dome.sunC.value.copy(GLOW_DAY).lerp(GLOW_LOW, sky.warm).lerp(GLOW_MOON, sky.night);
    dome.glowShare.value = sky.glow;
    fog.copy(dome.hor.value);
    background.copy(fog);
  }
}
