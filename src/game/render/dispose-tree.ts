// Frees what a set of objects drew with: each takes itself out of its parent, every object in it is disposed (an
// InstancedMesh's instance buffers), and every geometry and material, its children's included, once, however many
// meshes share it.
import type * as THREE from 'three';

type Drawn = THREE.Object3D & {
  geometry?: THREE.BufferGeometry;
  material?: THREE.Material | THREE.Material[];
  /** an InstancedMesh's frees its instance buffers */
  dispose?(): void;
};

/** Takes `roots` out of the scene and disposes every geometry and material under them. */
export function disposeTrees(roots: readonly THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>(),
    materials = new Set<THREE.Material>();
  for (const root of roots) {
    root.traverse(o => {
      const drawn = o as Drawn,
        { geometry, material } = drawn;
      drawn.dispose?.();
      if (geometry) geometries.add(geometry);
      if (Array.isArray(material)) for (const m of material) materials.add(m);
      else if (material) materials.add(material);
    });
    root.removeFromParent();
  }
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}
