// The EPA-traktor's LGF sign (#466): the model's `trim_lgf_orange` mesh, a child of its body. Extra stor scales it up about its own
// middle, Blinkande LED gives it a pulsing glow, Ta bort hides it. The stock sign is put back for null.
import * as THREE from 'three';
import { LGF_NODE } from '#game/render/vehicle-registry';
import { LGF_OPTIONS } from '#game/sim/parts/epa-lgf';
import { lgfGlow } from '#game/sim/parts/epa-motion';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartFrame, PartTarget } from './index';

const STOCK_KEY = 'stockLgf'; // on the mesh's userData: its material, position and scale before any part
const BIG_SCALE = 2; // across the sign's face; its thickness stays
const LED_PEAK = 1.7; // the emissive intensity of a lit blink
const LED_EMISSIVE = 0xff4a10;

interface Stock {
  material: THREE.Material;
  position: THREE.Vector3;
  scale: THREE.Vector3;
}

const meshOf = (root: THREE.Object3D) => {
  const node = root.getObjectByName(LGF_NODE);
  return node instanceof THREE.Mesh && !Array.isArray(node.material) ? node : null;
};

export const LGF_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const mesh = meshOf(root);
    if (!mesh) return;
    mesh.userData[STOCK_KEY] ??= {
      material: mesh.material,
      position: mesh.position.clone(),
      scale: mesh.scale.clone(),
    };
    const stock = mesh.userData[STOCK_KEY] as Stock;
    if (mesh.material !== stock.material) {
      materials.delete(mesh.material);
      mesh.material.dispose();
    }
    mesh.material = stock.material;
    mesh.position.copy(stock.position);
    mesh.scale.copy(stock.scale);
    mesh.visible = id !== LGF_OPTIONS.OFF;
    if (id === LGF_OPTIONS.BIG) {
      mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox();
      const c = mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()); // built once per change, not per frame
      mesh.scale.set(stock.scale.x * BIG_SCALE, stock.scale.y * BIG_SCALE, stock.scale.z);
      // about its own middle (the scale turns about the node's origin): the sign grows from where it sits
      mesh.position.set(
        stock.position.x + c.x * (1 - BIG_SCALE),
        stock.position.y + c.y * (1 - BIG_SCALE),
        stock.position.z,
      );
    } else if (id === LGF_OPTIONS.LED && stock.material instanceof THREE.MeshStandardMaterial) {
      const m = stock.material.clone();
      m.emissive.copy(col(LED_EMISSIVE));
      m.emissiveIntensity = 0;
      materials.add(m);
      mesh.material = m;
    }
  },
  tick({ root }: PartTarget, id, frame: PartFrame) {
    if (id !== LGF_OPTIONS.LED) return;
    const mesh = meshOf(root);
    if (mesh && mesh.material instanceof THREE.MeshStandardMaterial)
      mesh.material.emissiveIntensity = lgfGlow(frame.timeS, frame.calm) * LED_PEAK;
  },
};
