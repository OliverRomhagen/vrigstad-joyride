import * as THREE from 'three';
import {
  MeshLambertNodeMaterial,
  MeshPhongNodeMaterial,
  MeshPhysicalNodeMaterial,
  MeshStandardNodeMaterial,
  MeshToonNodeMaterial,
  StandardNodeLibrary,
  type WebGPURenderer,
} from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { setFlakes } from '#game/render/paint-flakes';
import { drawFlakes, drawToon } from '#game/render/paint-flakes-node';

type NodeClass = new () => THREE.Material & { setupLightingModel(): { direct: unknown } };

// the library's map after drawFlakes, from a stand-in for the renderer
function library() {
  const materialNodes = new Map<string, unknown>([
    ['MeshStandardMaterial', MeshStandardNodeMaterial],
    ['MeshToonMaterial', MeshToonNodeMaterial],
  ]);
  drawFlakes({ library: { materialNodes } } as unknown as WebGPURenderer);
  return materialNodes as Map<string, NodeClass>;
}

// what three r187's NodeLibrary.fromMaterial does: a node material of the library's class, with every field copied
function convert(classes: Map<string, NodeClass>, material: THREE.Material) {
  const NodeClass = classes.get(material.type);
  if (!NodeClass) throw new Error(`no class for ${material.type}`);
  const node = new NodeClass();
  for (const key in material)
    (node as unknown as Record<string, unknown>)[key] = (material as unknown as Record<string, unknown>)[key];
  return node;
}

describe('drawFlakes', () => {
  it('converts the standard and toon materials with classes of the library’s own kind', () => {
    const classes = library();
    expect(convert(classes, new THREE.MeshStandardMaterial())).toBeInstanceOf(MeshStandardNodeMaterial);
    expect(convert(classes, new THREE.MeshToonMaterial())).toBeInstanceOf(MeshToonNodeMaterial);
  });

  it('adds the glint to the lighting of a flaked paint only, and drops it when the flakes come off', () => {
    const classes = library();
    for (const material of [new THREE.MeshStandardMaterial(), new THREE.MeshToonMaterial()]) {
      const plainDirect = convert(classes, material).setupLightingModel().direct;
      setFlakes(material, true);
      const flaked = convert(classes, material).setupLightingModel();
      expect(flaked.direct).not.toBe(plainDirect);
      expect(Object.hasOwn(flaked, 'direct')).toBe(true);
      setFlakes(material, false);
      expect(Object.hasOwn(convert(classes, material).setupLightingModel(), 'direct')).toBe(false);
    }
  });

  it('finds three’s own classes where it replaces them, so an upgrade that moves them fails here', () => {
    // the library WebGPURenderer makes (r187: this.library = new StandardNodeLibrary()); the renderer needs a DOM
    const { materialNodes } = new StandardNodeLibrary() as unknown as { materialNodes: Map<string, unknown> };
    expect(materialNodes.get('MeshStandardMaterial')).toBe(MeshStandardNodeMaterial);
    expect(materialNodes.get('MeshToonMaterial')).toBe(MeshToonNodeMaterial);
  });

  it('warns and changes nothing when the map is gone or another class got there first', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(drawFlakes({ library: {} } as unknown as WebGPURenderer)).toBe(false);
    class Other {}
    const materialNodes = new Map<string, unknown>([
      ['MeshStandardMaterial', MeshStandardNodeMaterial],
      ['MeshToonMaterial', Other],
    ]);
    expect(drawFlakes({ library: { materialNodes } } as unknown as WebGPURenderer)).toBe(false);
    expect(materialNodes.get('MeshStandardMaterial')).toBe(MeshStandardNodeMaterial);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('keeps the flaked and the plain paint apart in the renderer’s cache', () => {
    const material = new THREE.MeshToonMaterial(),
      plain = material.customProgramCacheKey(),
      version = material.version;
    setFlakes(material, true);
    expect(material.customProgramCacheKey()).not.toBe(plain);
    expect(material.version).toBeGreaterThan(version); // the renderer checks the key again, and converts it again
  });
});

describe('drawToon', () => {
  // the lit types' classes in three r187's library, as the renderer makes it
  const litLibrary = () =>
    new Map<string, unknown>([
      ['MeshLambertMaterial', MeshLambertNodeMaterial],
      ['MeshPhongMaterial', MeshPhongNodeMaterial],
      ['MeshStandardMaterial', MeshStandardNodeMaterial],
      ['MeshPhysicalMaterial', MeshPhysicalNodeMaterial],
      ['MeshToonMaterial', MeshToonNodeMaterial],
    ]);

  it('draws every lit material toon, keeping the flakes’ glint, and drawFlakes after it keeps that', () => {
    const materialNodes = litLibrary(),
      renderer = { library: { materialNodes } } as unknown as WebGPURenderer;
    expect(drawToon(renderer)).toBe(true);
    expect(drawFlakes(renderer)).toBe(true);
    const classes = materialNodes as Map<string, NodeClass>;
    for (const material of [
      new THREE.MeshLambertMaterial(),
      new THREE.MeshPhongMaterial(),
      new THREE.MeshStandardMaterial(),
      new THREE.MeshPhysicalMaterial(),
      new THREE.MeshToonMaterial(),
    ])
      expect(convert(classes, material)).toBeInstanceOf(MeshToonNodeMaterial);
    const paint = new THREE.MeshStandardMaterial();
    setFlakes(paint, true);
    expect(Object.hasOwn(convert(classes, paint).setupLightingModel(), 'direct')).toBe(true);
  });

  it('finds three’s own lit classes where it replaces them', () => {
    const { materialNodes } = new StandardNodeLibrary() as unknown as { materialNodes: Map<string, unknown> };
    for (const [type, own] of litLibrary()) expect(materialNodes.get(type)).toBe(own);
  });

  it('warns and changes nothing when a lit type isn’t three’s own', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    class Other {}
    const materialNodes = litLibrary();
    materialNodes.set('MeshPhongMaterial', Other);
    expect(drawToon({ library: { materialNodes } } as unknown as WebGPURenderer)).toBe(false);
    expect(materialNodes.get('MeshStandardMaterial')).toBe(MeshStandardNodeMaterial);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
