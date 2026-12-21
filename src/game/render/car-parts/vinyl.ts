// Vinyls (#461): camouflage or rust projected over the body by the decal pipeline, so it follows the body's shape. Built once per
// change, never per frame; the geometry is the car's own and freed when it goes (release).
import type * as THREE from 'three';
import { projectOnBody } from '#game/render/body-projection';
import { disposeDecal, vinylMeshes } from '#game/render/paint-decals';
import type { PartDrawer } from './index';

/** A drawer that projects meshes for an option id onto the model, and remembers them per model to swap and free. */
export function projectedDrawer(
  build: (
    id: string,
    panels: Parameters<typeof vinylMeshes>[1],
    glass: Parameters<typeof vinylMeshes>[2],
  ) => THREE.Mesh[],
): PartDrawer {
  const made = new WeakMap<THREE.Object3D, { id: string; meshes: THREE.Mesh[] }>();
  const free = (root: THREE.Object3D) => {
    const was = made.get(root);
    if (was) disposeDecal(was.meshes);
    made.delete(root);
  };
  return {
    apply({ root }, id) {
      if ((made.get(root)?.id ?? null) === id) return; // every drawer is asked on every change of the car's parts
      free(root);
      if (!id) return;
      made.set(root, { id, meshes: projectOnBody(root, ({ panels, glass }) => build(id, panels, glass)) });
    },
    release: free,
  };
}

export const VINYL_DRAWER = projectedDrawer(vinylMeshes);
