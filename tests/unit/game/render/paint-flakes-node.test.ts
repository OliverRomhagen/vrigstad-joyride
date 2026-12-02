import * as THREE from 'three';
import { MeshStandardNodeMaterial, MeshToonNodeMaterial, type WebGPURenderer } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { setFlakes } from '#game/render/paint-flakes';
import { drawFlakes } from '#game/render/paint-flakes-node';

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

  it('keeps the flaked and the plain paint apart in the renderer’s cache', () => {
    const material = new THREE.MeshToonMaterial(),
      plain = material.customProgramCacheKey(),
      version = material.version;
    setFlakes(material, true);
    expect(material.customProgramCacheKey()).not.toBe(plain);
    expect(material.version).toBeGreaterThan(version); // the renderer checks the key again, and converts it again
  });
});
