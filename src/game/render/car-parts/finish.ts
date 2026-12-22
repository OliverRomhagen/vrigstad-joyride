// Paint finishes (#461): matt, metallic and pearl over the car's painted panels, whatever their colour. The look comes from the finish
// and the paint together (sim/parts/finish.ts paintLook), and VehicleVisuals.paint reads the same finish when the car is resprayed,
// so a respray after a finish keeps it and a finish after a respray keeps the colour (the panel's material remembers its paint).
import * as THREE from 'three';
import { lookOf, ownedFor, paintOf, restyle } from '#game/render/paint-looks';
import { BODY_NODE, isPaintedPanel } from '#game/render/vehicle-registry';
import { paintLook } from '#game/sim/parts/finish';
import type { PartDrawer, PartTarget } from './index';

export const FINISH_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const body = root.getObjectByName(BODY_NODE);
    body?.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !isPaintedPanel(node.name)) return;
      const restyled = (m: THREE.Material) => {
        if (!(m instanceof THREE.MeshStandardMaterial) || m.clippingPlanes?.length) return m; // the driver's view's own clone is left to the cockpit
        if (!id && !materials.has(m)) return m; // stock on a panel the car never resprayed: the model's own
        const look = paintLook(id ?? undefined, paintOf(m));
        if (materials.has(m) && lookOf(m) === look) return m;
        const next = ownedFor(materials, m, look);
        restyle(next, look);
        return next;
      };
      node.material = Array.isArray(node.material) ? node.material.map(restyled) : restyled(node.material);
    });
  },
};
