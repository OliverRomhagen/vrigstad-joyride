import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BassWaves } from '#game/render/bass-waves';
import { BASS_WAVE, type BassWave } from '#game/sim/bass-cannon';

const wave = (t: number): BassWave => ({ x0: 0, y0: 1.6, z0: 0, x1: 10, y1: 1, z1: 0, t, yours: false });
const hoops = (scene: THREE.Scene) => scene.children.filter(c => c.name === 'basswave' && c.visible);

describe("the bass cannon's waves (render/bass-waves.ts)", () => {
  it('draws a wave short of where the last step left it, by the share of a step the frame is yet to reach', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves({ scene, calmMotion: { matches: false }, coarse: false });
    const t = BASS_WAVE.FLIGHT_S / 2;
    waves.update([wave(t)], 0.016, 0);
    const atStep = hoops(scene)[0].position.x;
    waves.update([wave(t)], 0.016, 1 / 120);
    expect(hoops(scene)[0].position.x).toBeLessThan(atStep);
  });

  it('takes all its rings out of the scene when freed', () => {
    const scene = new THREE.Scene(),
      waves = new BassWaves({ scene, calmMotion: { matches: false }, coarse: true });
    expect(scene.children.length).toBeGreaterThan(0);
    waves.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
