import * as THREE from 'three';
import { MeshBasicNodeMaterial, NodeMaterial, PointsNodeMaterial } from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { LitWindows } from '#game/render/lit-windows';
import { Sky } from '#game/render/sky';
import { StreetLights } from '#game/render/street-lights';
import { windowGlowNodeMaterial } from '#game/render/street-lights-node';
import { SunStreaks } from '#game/render/sun-streaks';
import {
  holdOutputOff,
  isSoftwareGpu,
  keepDeviceLoss,
  portMeshes,
  portScene,
  startOnCanvas,
  type WebGPUStart,
} from '#game/render/webgpu-renderer';
import { WindowSpill } from '#game/render/window-spill';
import { StreetLamps } from '#game/street-lamps';
import { DEFAULT_CLOUDS } from '#world/clouds';
import { lampPoolAcrossM } from '#world/furniture/placement';
import { WaterMaterial } from '#world/mesh/water-material';
import { WaterNodeMaterial } from '#world/mesh/water-node-material';
import { GAME_WATER } from '#world/water-palette';

const sunDir = new THREE.Vector3(0, 1, 0);

function stage(night = false) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd6e4e6, 0.0007);
  const sky = new Sky({ top: 0x5f97c9, horizon: 0xd6e4e6, sunColour: 0xfff1d0, sunDir, clouds: DEFAULT_CLOUDS, night });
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

describe('portMeshes (the map)', () => {
  it('swaps the water for its TSL port and hides an unported shader, in a scene with no sky', () => {
    const { lake, water, plain, custom } = stage();
    const scene = new THREE.Scene();
    scene.add(water, plain, custom);
    const plainMaterial = plain.material;
    expect(portMeshes(scene, [lake])).toEqual(['unported']);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(plain.material).toBe(plainMaterial);
    expect(custom.visible).toBe(false);
  });
});

describe('portScene', () => {
  it('swaps the sky and the water for their TSL ports, and leaves ordinary materials to the renderer', () => {
    const { scene, sky, lake, water, plain } = stage();
    const plainMaterial = plain.material;
    portScene(scene, sky, [lake], null, null);
    expect(sky.mesh.material).toBeInstanceOf(NodeMaterial);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(plain.material).toBe(plainMaterial);
  });

  it("ports the night sky's stars and moon too (#1677)", () => {
    const { scene, sky, lake } = stage(true);
    portScene(scene, sky, [lake], null, null);
    expect(sky.mesh.material).toBeInstanceOf(NodeMaterial);
  });

  it('draws every THREE.Points from a sprite under it, as WebGPU draws a point one pixel wide', () => {
    const { scene, sky, lake } = stage();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const glow = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 1.4 }));
    scene.add(glow);
    portScene(scene, sky, [lake], null, null);
    expect(glow.children).toHaveLength(1);
    expect(glow.children[0]).toBeInstanceOf(THREE.Sprite);
  });

  it('swaps the sunlight streaks for their TSL port, keeps them drawn and frees their GLSL material', () => {
    const { scene, sky, lake } = stage();
    const streaks = new SunStreaks({ sunDir });
    scene.add(streaks.object);
    const glsl = streaks.quad.material,
      freed = vi.fn();
    glsl.addEventListener('dispose', freed);
    expect(portScene(scene, sky, [lake], streaks, null)).toEqual(['unported']);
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
    expect(portScene(scene, sky, [lake], streaks, null)).toEqual(['the sunlight streaks', 'unported']);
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
    expect(portScene(scene, sky, [lake], null, null)).toEqual(['unported']);
    expect(custom.visible).toBe(false);
  });

  it('frees what it swaps out with what replaces it: the sky at once, the water with its owner', () => {
    const { scene, sky, lake, water } = stage();
    const glsl = sky.mesh.material,
      freed = vi.fn();
    glsl.addEventListener('dispose', freed);
    portScene(scene, sky, [lake], null, null);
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
    expect(portScene(scene, sky, [lake], null, null)).toEqual(['sky', 'unported']);
    expect(sky.mesh.visible).toBe(false);
    expect(water.material).toBeInstanceOf(WaterNodeMaterial);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('portScene: the street lamps', () => {
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
  function lamps(scene: THREE.Scene) {
    const emitters = [
      {
        id: 'lamp-0',
        x: 0,
        y: 6.4,
        z: -1.25,
        footX: 0,
        footZ: 0,
        coneDeg: 120,
        rangeM: 18,
        poolAcrossM: lampPoolAcrossM({ coneDeg: 120, y: 6.4, rangeM: 18 }),
      },
    ];
    const lights = new StreetLights({
      scene,
      doc,
      emitters,
      groundAt: () => 0,
      luminaire: new THREE.MeshLambertMaterial(),
      lamps: new StreetLamps(emitters),
    });
    const pools = scene.children.find(o => o.name === 'street-lights:pools') as THREE.Mesh,
      halos = scene.children.find(o => o.name === 'street-lights:halos') as THREE.Points;
    return { lights, pools, halos };
  }

  it('swaps the pools and halos for node materials with their settings and frees the old ones', () => {
    const { scene, sky, lake } = stage();
    const { lights, pools, halos } = lamps(scene);
    const oldPools = pools.material as THREE.MeshBasicMaterial,
      oldHalos = halos.material as THREE.PointsMaterial,
      freed = vi.fn();
    oldPools.addEventListener('dispose', freed);
    oldHalos.addEventListener('dispose', freed);
    expect(portScene(scene, sky, [lake], null, lights)).toEqual(['unported']);
    // the halos' port is drawn by the sprite hung under them, as WebGPU draws a point one pixel wide (sized-points.ts)
    const pool = pools.material as MeshBasicNodeMaterial,
      halo = (halos.children[0] as THREE.Sprite).material as PointsNodeMaterial;
    expect(pool).toBeInstanceOf(MeshBasicNodeMaterial);
    expect(halo).toBeInstanceOf(PointsNodeMaterial);
    expect(pool.blending).toBe(THREE.AdditiveBlending);
    expect(pool.polygonOffsetFactor).toBe(oldPools.polygonOffsetFactor);
    expect(pool.map).toBe(oldPools.map);
    expect(halo.size).toBe(oldHalos.size);
    expect(halo.toneMapped).toBe(false);
    // only that the override is there, not its maths: written against three r187's setupFog, re-check on a bump
    expect(Object.hasOwn(pool, 'setupFog')).toBe(true); // its own fog, toward black
    expect(Object.hasOwn(halo, 'setupFog')).toBe(true);
    expect(freed).toHaveBeenCalledTimes(2);
  });

  it('leaves the lamps as they were, and warns, when their port fails', () => {
    const { scene, sky, lake } = stage();
    const { pools, halos } = lamps(scene);
    const before = pools.material;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    portScene(scene, sky, [lake], null, {
      portMaterials: () => {
        throw new Error('a setting the port expects is gone');
      },
    });
    expect(pools.material).toBe(before);
    // the halos are still drawn at their size, with three's own fog: a sprite made like their old material
    expect(Object.hasOwn((halos.children[0] as THREE.Sprite).material, 'setupFog')).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('portScene: the lit windows', () => {
  it('gives the panes a node material that fades to black and keeps following their colour', () => {
    const { scene, sky, lake } = stage();
    const windows = new LitWindows();
    const held = windows as unknown as { material: THREE.Material }; // private: the test reads what the port left
    const old = held.material as THREE.MeshBasicMaterial;
    portScene(scene, sky, [lake], null, null, [windows]);
    const port = held.material as MeshBasicNodeMaterial;
    expect(port).toBeInstanceOf(MeshBasicNodeMaterial);
    expect(port.color).toBe(old.color); // update() drives it each frame
    expect(port.side).toBe(THREE.DoubleSide);
    expect(Object.hasOwn(port, 'setupFog')).toBe(true);
  });

  it('does the same for the cones', () => {
    const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
    const spill = new WindowSpill(doc);
    const held = spill as unknown as { material: THREE.Material };
    const old = held.material as THREE.MeshBasicMaterial;
    spill.portMaterial(source => windowGlowNodeMaterial(source, new THREE.FogExp2(0, 0.01)));
    const port = held.material as MeshBasicNodeMaterial;
    expect(port.map).toBe(old.map);
    expect(port.color).toBe(old.color);
    expect(Object.hasOwn(port, 'setupFog')).toBe(true);
  });

  it("keeps three's conversion, and warns, when a port fails", () => {
    const { scene, sky, lake } = stage();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    portScene(scene, sky, [lake], null, null, [
      {
        portMaterial: () => {
          throw new Error('x');
        },
      },
    ]);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('holdOutputOff', () => {
  /** the two settings as WebGPURenderer starts with them, after the page's setUpRenderer */
  function renderer() {
    return {
      toneMapping: THREE.ACESFilmicToneMapping as THREE.ToneMapping,
      outputColorSpace: THREE.SRGBColorSpace as string,
    };
  }

  it("turns the renderer's tone mapping and encoding off", () => {
    const r = renderer();
    holdOutputOff(r);
    expect(r.toneMapping).toBe(THREE.NoToneMapping);
    expect(r.outputColorSpace).toBe(THREE.LinearSRGBColorSpace);
  });

  it('ignores and warns about a later change, which would tone-map twice', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = renderer();
    holdOutputOff(r);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    expect(r.toneMapping).toBe(THREE.NoToneMapping);
    expect(r.outputColorSpace).toBe(THREE.LinearSRGBColorSpace);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('lets three save and restore them around a pass of its own, with no warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = renderer();
    holdOutputOff(r);
    const saved = { toneMapping: r.toneMapping, outputColorSpace: r.outputColorSpace };
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = saved.toneMapping;
    r.outputColorSpace = saved.outputColorSpace;
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('startOnCanvas', () => {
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
    expect(await startOnCanvas(canvas, '', true, { start: async () => gpu })).toEqual({ gpu, canvas });
    expect(replaceWith).not.toHaveBeenCalled();
  });

  it("starts again on WebGL 2, on a fresh canvas in the old one's place, when the first start fails", async () => {
    const { canvas, fresh, replaceWith } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const gpu = {} as WebGPUStart;
    const starts: [HTMLCanvasElement, string][] = [];
    const result = await startOnCanvas(canvas, '?at=1,2', true, {
      start: async (on, search) => {
        starts.push([on, search]);
        if (starts.length === 1) throw new Error('no adapter');
        return gpu;
      },
    });
    expect(result).toEqual({ gpu, canvas: fresh });
    expect(starts).toEqual([
      [canvas, '?at=1,2'],
      [fresh, '?at=1%2C2&gpu=webgl2'],
    ]);
    expect(replaceWith).toHaveBeenCalledWith(fresh);
    warn.mockRestore();
  });

  it('gives up, on a fresh canvas, when WebGL 2 cannot start either', async () => {
    const { canvas, fresh } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const start = vi.fn(async () => {
      throw new Error('no context');
    });
    expect(await startOnCanvas(canvas, '', true, { start })).toEqual({ gpu: null, canvas: fresh });
    expect(start).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('tries no second time when the start was already forced onto WebGL 2', async () => {
    const { canvas, fresh } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const start = vi.fn(async () => {
      throw new Error('no context');
    });
    expect(await startOnCanvas(canvas, '?gpu=webgl2', true, { start })).toEqual({ gpu: null, canvas: fresh });
    expect(start).toHaveBeenCalledOnce();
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
    const result = await startOnCanvas(canvas, '?gpu=webgl2', true, { start: () => late, timeoutMs: 10 });
    expect(result).toEqual({ gpu: null, canvas: fresh });
    finish({ renderer: { dispose } } as unknown as WebGPUStart);
    await late;
    await new Promise(resolve => setTimeout(resolve, 0)); // the then()s that free it
    expect(dispose).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('starts again on WebGL 2, on a fresh canvas, when the first start hangs, and frees the late one', async () => {
    const { canvas, fresh, replaceWith } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dispose = vi.fn();
    let finish = (_gpu: WebGPUStart) => {};
    const late = new Promise<WebGPUStart>(resolve => {
      finish = resolve;
    });
    const gpu = {} as WebGPUStart;
    const starts: [HTMLCanvasElement, string][] = [];
    const result = await startOnCanvas(canvas, '', true, {
      start: (on, search) => {
        starts.push([on, search]);
        return starts.length === 1 ? late : Promise.resolve(gpu);
      },
      timeoutMs: 10,
    });
    expect(result).toEqual({ gpu, canvas: fresh });
    expect(replaceWith).toHaveBeenCalledWith(fresh);
    expect(starts.map(([on]) => on)).toEqual([canvas, fresh]);
    expect(starts[1][1]).toContain('gpu=webgl2');
    expect(dispose).not.toHaveBeenCalled();
    finish({ renderer: { dispose } } as unknown as WebGPUStart);
    await late;
    await new Promise(resolve => setTimeout(resolve, 0)); // the then()s that free it
    expect(dispose).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("gives up after its own timeout, with no WebGL 2 start, when a forced WebGL 2 start's rescue hangs (#2498)", async () => {
    vi.useFakeTimers();
    const { canvas, fresh } = stubCanvas();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const start = vi.fn((_on: HTMLCanvasElement, _search: string) => new Promise<WebGPUStart>(() => {}));
    let result: Awaited<ReturnType<typeof startOnCanvas>> | undefined;
    startOnCanvas(canvas, '', true, { retryOnWebGL2: false, start, timeoutMs: 8000 }).then(r => {
      result = r;
    });
    await vi.advanceTimersByTimeAsync(7999);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toEqual({ gpu: null, canvas: fresh });
    expect(start).toHaveBeenCalledOnce();
    expect(start.mock.calls[0][1]).not.toContain('gpu=webgl2');
    vi.useRealTimers();
    warn.mockRestore();
  });
});

describe('keepDeviceLoss', () => {
  const info = { api: 'WebGPU', message: 'gone', reason: null };
  type Lost = Parameters<WebGPUStart['whenLost']>[0];

  it("hands a loss to the page's handler, after three's own", () => {
    const calls: string[] = [];
    const renderer = { onDeviceLost: () => calls.push('three') };
    const whenLost = keepDeviceLoss(renderer);
    whenLost((() => calls.push('page')) as Lost);
    renderer.onDeviceLost();
    expect(calls).toEqual(['three', 'page']);
  });

  it('keeps a loss from before the handler was set, and hands it over once it is', () => {
    const renderer = { onDeviceLost: vi.fn() };
    const stopDrawing = renderer.onDeviceLost;
    const whenLost = keepDeviceLoss(renderer);
    (renderer.onDeviceLost as unknown as Lost)(info as Parameters<Lost>[0]);
    expect(stopDrawing).toHaveBeenCalledOnce();
    const page = vi.fn();
    whenLost(page);
    expect(page).toHaveBeenCalledWith(info);
  });
});

describe('isSoftwareGpu', () => {
  // a WebGL context that names its renderer, with or without the unmasked name
  const gl = (name: string, unmasked = true) =>
    ({
      RENDERER: 0x1f01,
      getExtension: (ext: string) =>
        unmasked && ext === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null,
      getParameter: (p: number) => (p === 0x9246 ? name : 'WebKit WebGL'), // RENDERER gives the masked name
    }) as unknown as WebGL2RenderingContext;

  it('knows the software renderers WebGL names, and takes a real GPU for real', () => {
    expect(isSoftwareGpu(gl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'))).toBe(
      true,
    );
    expect(isSoftwareGpu(gl('llvmpipe (LLVM 15.0.7, 256 bits)'))).toBe(true);
    expect(isSoftwareGpu(gl('ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)'))).toBe(false);
    expect(isSoftwareGpu(gl('SwiftShader', false))).toBe(false); // the masked name is read: 'WebKit WebGL'
    // Firefox gives the real name unasked, so the deprecated extension isn't asked for
    const firefox = {
      ...gl('llvmpipe (LLVM 15.0.7, 256 bits)', false),
      getParameter: () => 'llvmpipe (LLVM 15.0.7, 256 bits)',
      getExtension: vi.fn(),
    } as unknown as WebGL2RenderingContext;
    expect(isSoftwareGpu(firefox)).toBe(true);
    expect(firefox.getExtension).not.toHaveBeenCalled();
    // nor for a real GPU's name there
    const firefoxGpu = {
      ...firefox,
      getParameter: () => 'Apple M3',
      getExtension: vi.fn(),
    } as unknown as WebGL2RenderingContext;
    expect(isSoftwareGpu(firefoxGpu)).toBe(false);
    expect(firefoxGpu.getExtension).not.toHaveBeenCalled();
  });

  it('knows a fallback or software WebGPU adapter', () => {
    expect(isSoftwareGpu({ isFallbackAdapter: true })).toBe(true);
    expect(isSoftwareGpu({ vendor: 'google', architecture: 'swiftshader' })).toBe(true);
    expect(isSoftwareGpu({ vendor: 'mesa', description: 'llvmpipe (LLVM 17.0.6, 256 bits)' })).toBe(true);
    expect(isSoftwareGpu({ vendor: 'apple', architecture: 'metal-3' })).toBe(false);
    expect(isSoftwareGpu(undefined)).toBe(false);
  });
});
