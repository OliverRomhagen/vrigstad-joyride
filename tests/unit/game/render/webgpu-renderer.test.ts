import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { Sky } from '#game/render/sky';
import { SunStreaks } from '#game/render/sun-streaks';
import { portScene, startOnCanvas, type WebGPUStart } from '#game/render/webgpu-renderer';
import { DEFAULT_CLOUDS } from '#world/clouds';
import { WaterMaterial } from '#world/mesh/water-material';
import { WaterNodeMaterial } from '#world/mesh/water-node-material';
import { GAME_WATER } from '#world/water-palette';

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
  custom.name = 'unported';
  scene.add(sky.mesh, water, plain, custom);
  return { scene, sky, lake, water, plain, custom };
}

describe('portScene (?lab=webgpu)', () => {
  it('swaps the sky and the water for their TSL ports, and leaves ordinary materials to the renderer', () => {
    const { scene, sky, lake, water, plain } = stage();
    const plainMaterial = plain.material;
    portScene(scene, sky, [lake], null);
    expect(sky.mesh.material).toBeInstanceOf(NodeMaterial);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(plain.material).toBe(plainMaterial);
  });

  it('swaps the sunlight streaks for their TSL port, keeps them drawn and frees their GLSL material', () => {
    const { scene, sky, lake } = stage();
    const streaks = new SunStreaks({ sunDir });
    scene.add(streaks.object);
    const glsl = streaks.quad.material,
      freed = vi.fn();
    glsl.addEventListener('dispose', freed);
    expect(portScene(scene, sky, [lake], streaks)).toEqual(['unported']);
    expect(streaks.quad.material).toBeInstanceOf(NodeMaterial);
    expect(streaks.quad.material.blending).toBe(THREE.CustomBlending);
    expect(streaks.quad.visible).toBe(true);
    expect(freed).toHaveBeenCalledOnce();
  });

  it('takes the streaks out of the scene when their port fails, so a sunny frame cannot show them again', () => {
    const { scene, sky, lake } = stage();
    const streaks = new SunStreaks({ sunDir });
    scene.add(streaks.object);
    const { uniforms } = streaks;
    Object.defineProperty(streaks, 'uniforms', {
      configurable: true,
      get() {
        throw new Error('a uniform the port expects is gone');
      },
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(portScene(scene, sky, [lake], streaks)).toEqual(['the sunlight streaks', 'unported']);
    expect(streaks.quad.parent).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    // a sunny frame after the failed port: the test hook must not report streaks that nothing draws
    Object.defineProperty(streaks, 'uniforms', { value: uniforms });
    const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.8, 4200);
    cam.lookAt(0, 1, -1);
    streaks.update(cam, 1, 0, new THREE.Color(1, 1, 1));
    expect(streaks.state().streaks).toBe(false);
    warn.mockRestore();
  });

  it('hides a mesh whose hand-written shader has no port, and names it', () => {
    const { scene, sky, lake, custom } = stage();
    expect(portScene(scene, sky, [lake], null)).toEqual(['unported']);
    expect(custom.visible).toBe(false);
  });

  it('frees what it swaps out with what replaces it: the sky at once, the water with its owner', () => {
    const { scene, sky, lake, water } = stage();
    const glsl = sky.mesh.material,
      freed = vi.fn();
    glsl.addEventListener('dispose', freed);
    portScene(scene, sky, [lake], null);
    expect(freed).toHaveBeenCalledOnce();
    const node = water.material as unknown as WaterNodeMaterial,
      nodeFreed = vi.fn();
    node.addEventListener('dispose', nodeFreed);
    lake.dispose();
    expect(nodeFreed).toHaveBeenCalledOnce();
  });

  it('hides the sky and warns when its port fails, and still ports the rest', () => {
    const { scene, sky, lake, water } = stage();
    sky.mesh.name = 'sky';
    Object.defineProperty(sky, 'uniforms', {
      get() {
        throw new Error('a uniform the port expects is gone');
      },
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(portScene(scene, sky, [lake], null)).toEqual(['sky', 'unported']);
    expect(sky.mesh.visible).toBe(false);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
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

  it('gives up on a start that never settles, and frees the renderer if it starts too late', async () => {
    const { canvas, fresh } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // three's dispose() is async, and rejects after a start that failed: that must not surface
    const dispose = vi.fn(async () => {
      throw new Error('init failed');
    });
    let finish = (_gpu: WebGPUStart) => {};
    const late = new Promise<WebGPUStart>(resolve => {
      finish = resolve;
    });
    const result = await startOnCanvas(canvas, '', () => late, 10);
    expect(result).toEqual({ gpu: null, canvas: fresh });
    finish({ renderer: { dispose } } as unknown as WebGPUStart);
    await late;
    await new Promise(resolve => setTimeout(resolve, 0)); // the then()s that free it
    expect(dispose).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
