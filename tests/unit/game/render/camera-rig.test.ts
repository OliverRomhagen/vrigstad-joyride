import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CameraRig } from '#game/render/camera-rig';
import type { Sky } from '#game/render/sky';
import { CAMERA_FOV_DEG } from '#game/render/stage';
import { newGameState, newViewState } from '#game/state';

// a rig on flat ground at height 0, following you on foot; `camY` is where the camera stands after a frame
function rig(calm = true) {
  const game = { ...newGameState(), started: true };
  const camera = new THREE.PerspectiveCamera();
  const r = new CameraRig({
    camera,
    sun: new THREE.DirectionalLight(),
    skyDome: { update() {}, sunFactor: 1 } as unknown as Sky,
    game,
    view: newViewState(0, 0.3),
    dragging: false,
    inside: false,
    groundAt: () => 0,
    heightAt: () => 0,
    rnd: () => 0.5,
    calmMotion: { matches: calm },
    sunIntensity: 1,
  });
  return { r, game, camera, camY: () => camera.position.y };
}

const DT = 1 / 60;

describe('CameraRig', () => {
  it('eases up to what you stand on, rather than jumping up in one frame (#451)', () => {
    const { r, camY } = rig(),
      you = { x: 0, z: 0, floor: 0 };
    r.update(you, 0, DT);
    const ground = camY();
    you.floor = 1.54; // up on a car's roof
    r.update(you, 0, DT);
    expect(camY() - ground).toBeGreaterThan(0);
    expect(camY() - ground).toBeLessThan(0.2); // not the whole 1.54 m at once
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camY() - ground).toBeCloseTo(1.54, 1);
  });

  it('eases back down when you step off, the same at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const { r, camY } = rig(),
        you = { x: 0, z: 0, floor: 1.54 };
      for (let t = 0; t < 2; t += dt) r.update(you, 0, dt);
      const up = camY();
      you.floor = 0;
      for (let t = 0; t < 0.2; t += dt) r.update(you, 0, dt);
      expect(up - camY()).toBeGreaterThan(0.4); // well on its way down after 0.2 s
      expect(up - camY()).toBeLessThan(1.2); // but not there yet
    }
  });

  it('lifts with a share of a hop, and none for players who prefer less motion', () => {
    const hopPeak = (calm: boolean) => {
      const { r, camY } = rig(calm),
        you = { x: 0, z: 0, floor: 0, y: 0 };
      r.update(you, 0, DT);
      const ground = camY();
      let most = 0;
      for (let t = 0; t < 0.65; t += DT) {
        you.y = 5.2 * t - 8 * t * t; // a hop: 0.85 m high, 0.65 s long
        r.update(you, 0, DT);
        most = Math.max(most, camY() - ground);
      }
      return most;
    };
    const lift = hopPeak(false);
    expect(lift).toBeGreaterThan(0.05);
    expect(lift).toBeLessThan(0.3 * 0.85); // a share of the 0.85 m hop, eased, so less than the share itself
    expect(hopPeak(true)).toBe(0);
  });

  it('hands an eye placed after it (first person) the same lift: a roof eased, a share of a hop, none with less motion', () => {
    for (const calm of [false, true]) {
      const { r, camY } = rig(calm),
        you = { x: 0, z: 0, floor: 0, y: 0 };
      r.update(you, 0, DT);
      const ground = camY();
      you.floor = you.y = 1.54; // up on a car's roof
      r.update(you, 0, DT);
      expect(r.lift).toBeCloseTo(camY() - ground); // the same as the camera, not the whole 1.54 m at once
      expect(r.lift).toBeLessThan(0.2);
      for (let t = 0; t < 2; t += DT) r.update(you, 0, DT);
      you.y = 1.54 + 0.85; // at a hop's top
      r.update(you, 0, DT);
      if (calm) expect(r.lift).toBeCloseTo(1.54);
      else expect(r.lift).toBeGreaterThan(1.54 + 0.01);
      expect(r.lift).toBeLessThan(1.54 + 0.3 * 0.85);
    }
  });

  describe('view angle', () => {
    // a Volvo-like car at speed `v` (m/s), top speed 45
    const car = (v: number) =>
      ({ v, h: 0, slip: 0, type: 'volvo', mods: {}, limiterOff: false, T: { max: 45 } }) as never;
    const settle = (r: CameraRig, seconds = 5) => {
      for (let t = 0; t < seconds; t += DT) r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    };

    it('is the base on foot and at rest, and about 70° at top speed, forward or in reverse', () => {
      const { r, game, camera } = rig(false);
      settle(r);
      expect(camera.fov).toBe(CAMERA_FOV_DEG);
      game.inCar = true;
      game.pcar = car(0);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG, 3);
      game.pcar = car(45);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG + 12, 1);
      game.pcar = car(-45);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG + 12, 1);
    });

    it('measures against the real top speed, an engine upgrade included', () => {
      const { r, game, camera } = rig(false);
      game.inCar = true;
      game.pcar = { ...(car(45) as object), mods: { engine: true } } as never;
      settle(r);
      expect(camera.fov).toBeLessThan(CAMERA_FOV_DEG + 12 - 1); // 45 m/s is short of a tuned car's top speed
    });

    it('eases back when you get out at speed, rather than snapping', () => {
      const { r, game, camera } = rig(false);
      game.inCar = true;
      game.pcar = car(45);
      settle(r);
      game.inCar = false;
      game.pcar = null;
      r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
      expect(camera.fov).toBeGreaterThan(CAMERA_FOV_DEG + 10);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG, 1);
    });

    it('stays at the base with reduced motion', () => {
      const { r, game, camera } = rig(true);
      game.inCar = true;
      game.pcar = car(45);
      settle(r);
      expect(camera.fov).toBe(CAMERA_FOV_DEG);
    });
  });
});
