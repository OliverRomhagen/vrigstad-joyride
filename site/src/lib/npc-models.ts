// The people and animals a page can show in 3D, by the `model` in its frontmatter. Each is built by the game's own code,
// loaded on demand, so a page that shows none doesn't load three.js.
import type { Object3D } from 'three';
import type { BoxPart } from '#game/box-part';
import type { CastPerson } from '#game/cast/body';

type ModelMaker = () => Promise<Object3D>;

/** The cast and the drafted animals face +z; the preview looks at a model's front from −z, as the game places them. */
function facingFront(THREE: typeof import('three'), model: Object3D): Object3D {
  const turned = new THREE.Group();
  model.rotation.y = Math.PI;
  turned.add(model);
  return turned;
}

/** Someone from the game's cast (#game/cast/), drawn by the cast's builder as the game draws them: a new one needs only
 * this line, naming the look the game uses. */
const cast =
  (person: () => Promise<CastPerson>): ModelMaker =>
  () =>
    Promise.all([person(), import('#game/render/cast-mesh'), import('three')]).then(([p, { castMesh }, THREE]) =>
      facingFront(THREE, castMesh(p)),
    );

/** An animal that is boxes and nothing that moves, painted as the game paints it. */
const boxes =
  (parts: () => Promise<BoxPart[]>): ModelMaker =>
  () =>
    Promise.all([parts(), import('three'), import('#game/render/models')]).then(([ps, THREE, { boxGeo, paintMat }]) =>
      facingFront(THREE, new THREE.Mesh(boxGeo(ps), paintMat)),
    );

// People are cast and plain animals are boxes; only an animal with a part that moves on its own (a skeleton, a tail on
// a pivot) is built whole by the game's code.
export const NPC_MODELS: Record<string, ModelMaker> = {
  'plat-pelle': cast(() => import('#game/cast/plat-pelle').then(m => m.PLAT_PELLE)),
  // her day look; the gun stays off its hooks, as in the game
  'kiosk-keeper': cast(() => import('#game/cast/kiosk-keeper').then(m => m.KIOSK_KEEPER_IN_GAME)),
  // at rest, the Bible under her arm left out, as she strolls the churchyard
  pastorn: cast(() => import('#game/cast/pastorn').then(m => m.pastorn())),
  moose: boxes(() => import('#game/cast/moose').then(m => m.MOOSE_PARTS)),
  bulten: () => import('#game/render/yard-dog-mesh').then(m => m.bultenModel()),
  // the calico, the coat with the most to see
  cat: () =>
    Promise.all([import('#game/cat-coats'), import('#game/render/cat-meshes'), import('#game/render/models')]).then(
      ([{ CAT_COATS, CatCoatId }, { catMesh }, models]) =>
        catMesh(CAT_COATS.find(c => c.id === CatCoatId.CALICO) ?? CAT_COATS[0], models),
    ),
};
