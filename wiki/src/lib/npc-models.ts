// The people and animals a page can show in 3D, by the `model` in its frontmatter. Each is built by the game's own code,
// loaded on demand, so a page that shows none doesn't load three.js.
import type { Object3D } from 'three';

export const NPC_MODELS: Record<string, () => Promise<Object3D>> = {
  'plat-pelle': () => import('#game/render/skroten').then(m => m.platPelle()),
  // the calico, the coat with the most to see
  cat: () =>
    Promise.all([import('#game/cat-coats'), import('#game/render/cat-meshes'), import('#game/render/models')]).then(
      ([{ CAT_COATS, CatCoatId }, { catMesh }, models]) =>
        catMesh(CAT_COATS.find(c => c.id === CatCoatId.CALICO) ?? CAT_COATS[0], models),
    ),
};
