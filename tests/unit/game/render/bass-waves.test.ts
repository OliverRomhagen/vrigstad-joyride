import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BassWaves } from '#game/render/bass-waves';
import { BASS_WAVE, type BassWave } from '#game/sim/bass-cannon';

const wave = (t: number): BassWave => ({ x0: 0, y0: 1.6, z0: 0, x1: 10, y1: 1, z1: 0, t, yours: false });
const hoops = (scene: THREE.Scene) => scene.children.filter(c => c.name === 'basswave' && c.visible);
const context = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
const doc = { createElement: () => ({ getContext: () => context }) } as unknown as Document;
const deps = (scene: THREE.Scene, coarse: boolean, calm = false) => ({
  scene,
  calmMotion: { matches: calm },
  coarse,
  doc,
  glow: () => true,
  dark: () => 1,
});
const SHOCK_FROM_M = 0.5,
  SHOCK_TO_M = 2.2, // a little past the burst's 2 m reach
  STEP = 1 / 12;
// the shockwave: the ring whose root lies at the burst, the one drawn in bands (a Group, not a hoop's Mesh)
const shock = (scene: THREE.Scene) => scene.children.find(c => c.type === 'Group' && c.visible && c.position.y > -1);

describe("the bass cannon's waves (render/bass-waves.ts)", () => {
  it('draws a wave short of where the last step left it, by the share of a step the frame is yet to reach', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves(deps(scene, false));
    const t = BASS_WAVE.FLIGHT_S / 2;
    waves.update([wave(t)], 0.016, 0);
    const atStep = hoops(scene)[0].position.x;
    waves.update([wave(t)], 0.016, 1 / 120);
    expect(hoops(scene)[0].position.x).toBeLessThan(atStep);
  });

  it('takes all its rings out of the scene when freed', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves(deps(scene, true));
    expect(scene.children.length).toBeGreaterThan(0);
    waves.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it("leaves the glow pools' shared geometry alone when freed, which the drift's sparks and fire draw with too", () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves(deps(scene, true)),
      pool = scene.children.find(
        c => c instanceof THREE.Mesh && (c.material as THREE.Material).blending === THREE.AdditiveBlending,
      ) as THREE.Mesh;
    let freed = 0;
    pool.geometry.addEventListener('dispose', () => freed++);
    waves.dispose();
    expect(freed).toBe(0);
  });

  it('jumps the shockwave out a step at a time, from 0.5 to 2.2 m over five steps, then hides it', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves(deps(scene, false));
    waves.update([], 0.016, 0); // the first frame warms its shaders
    waves.burst(0, 0, 0);
    waves.update([], STEP * 0.5, 0);
    expect(shock(scene)?.scale.x).toBeCloseTo(SHOCK_FROM_M);
    waves.update([], STEP * 0.2, 0); // still within the first step: the same size, not grown between steps
    expect(shock(scene)?.scale.x).toBeCloseTo(SHOCK_FROM_M);
    waves.update([], STEP * 3.5, 0); // into the last of its five steps
    expect(shock(scene)?.scale.x).toBeCloseTo(SHOCK_TO_M);
    waves.update([], STEP, 0);
    expect(shock(scene)).toBeUndefined();
  });

  it('shows the shockwave at its full size from the start with less motion asked for', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves(deps(scene, false, true));
    waves.update([], 0.016, 0);
    waves.burst(0, 0, 0);
    waves.update([], 0.01, 0);
    expect(shock(scene)?.scale.x).toBeCloseTo(SHOCK_TO_M);
  });
});
