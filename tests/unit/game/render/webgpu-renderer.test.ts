import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { Sky } from '../../../../src/game/render/sky';
import { portScene, startOnCanvas, type WebGPUStart } from '../../../../src/game/render/webgpu-renderer';
import { DEFAULT_CLOUDS } from '../../../../src/world/clouds';
import { WaterMaterial } from '../../../../src/world/mesh/water-material';
import { WaterNodeMaterial } from '../../../../src/world/mesh/water-node-material';
import { GAME_WATER } from '../../../../src/world/water-palette';

const sunDir = new THREE.Vector3(0, 1, 0);

function stage() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd6e4e6, 0.0007);
  const sky = new Sky({ top: 0x5f97c9, horizon: 0xd6e4e6, sunColour: 0xfff1d0, sunDir, clouds: DEFAULT_CLOUDS });
  const lake = new WaterMaterial({
    colours: GAME_WATER,
    sunDir,
    horizon: new THREE.Color(),
    flowing: false,
    detail: 'full',
  });
  const box = new THREE.BoxGeometry();
  const water = new THREE.Mesh(box, lake.material);
  const plain = new THREE.Mesh(box, new THREE.MeshLambertMaterial());
  const custom = new THREE.Mesh(box, new THREE.ShaderMaterial());
  custom.name = 'streaks';
  scene.add(sky.mesh, water, plain, custom);
  return { scene, sky, lake, water, plain, custom };
}

describe('portScene (?lab=webgpu)', () => {
  it('swaps the sky and the water for their TSL ports, and leaves ordinary materials to the renderer', () => {
    const { scene, sky, lake, water, plain } = stage();
    const plainMaterial = plain.material;
    portScene(scene, sky, [lake]);
    expect(sky.mesh.material).toBeInstanceOf(NodeMaterial);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(plain.material).toBe(plainMaterial);
  });

  it('hides a mesh whose hand-written shader has no port, and names it', () => {
    const { scene, sky, lake, custom } = stage();
    expect(portScene(scene, sky, [lake])).toEqual(['streaks']);
    expect(custom.visible).toBe(false);
  });
});

describe('startOnCanvas (?lab=webgpu)', () => {
  /** a canvas as far as startOnCanvas uses one: the unit tests have no DOM */
  function stubCanvas() {
    const fresh = {} as HTMLCanvasElement;
    const replaceWith = vi.fn();
    const canvas = { cloneNode: () => fresh, replaceWith } as unknown as HTMLCanvasElement;
    return { canvas, fresh, replaceWith };
  }

  it('keeps the canvas when the renderer starts', async () => {
    const { canvas, replaceWith } = stubCanvas();
    const gpu = {} as WebGPUStart;
    expect(await startOnCanvas(canvas, '', async () => gpu)).toEqual({ gpu, canvas });
    expect(replaceWith).not.toHaveBeenCalled();
  });

  it("warns and puts a fresh canvas in the old one's place when the renderer cannot start", async () => {
    const { canvas, fresh, replaceWith } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await startOnCanvas(canvas, '', async () => {
      throw new Error('no adapter');
    });
    expect(result.gpu).toBeNull();
    expect(result.canvas).toBe(fresh);
    expect(replaceWith).toHaveBeenCalledWith(fresh);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
