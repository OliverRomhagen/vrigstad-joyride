// Wide arches (#457): a flare over each wheel, in the car's colour, and the wheels moved out and made wider to fill them. Looks only:
// the car's hitbox and grip are the same (sim/parts/body-kit.ts). The flares are a part like the others (bolt-ons.ts); moving the
// wheels is the one thing here that changes the model, so it is put back when the arches come off.
import * as THREE from 'three';
import { extrude } from '#game/render/extrude';
import { WHEEL_NODES } from '#game/render/vehicle-registry';
import { ARCH_TRACK_WIDEN_M, ARCH_TYRE_WIDEN, ARCHES } from '#game/sim/parts/body-kit';
import { type BoltOnDesigner, BoltOnMaterial, boltOnDrawer } from './bolt-ons';
import type { PartDrawer, PartTarget } from './index';

const FLARE_GAP_M = 0.045; // between the tyre and the flare's inside
const FLARE_BAND_M = 0.075; // how thick the flare is, round the wheel
const FLARE_IN_M = 0.05; // it reaches this far in under the body's side
const FLARE_OUT_M = 0.04; // and stands this far outside it, or outside the wheel's edge
const FLARE_SEGMENTS = 14;
const FLARE_FROM_RAD = -0.25; // the arc runs a little below the wheel's middle at each end
const FLARE_TO_RAD = Math.PI + 0.25;

/** The band round the top of a wheel at (z, y), as a profile (z, y) to extrude: the outer arc one way, the inner back. */
function flareProfile(z: number, y: number, inner: number, outer: number) {
  const arc = (r: number, from: number, to: number) =>
    Array.from({ length: FLARE_SEGMENTS + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / FLARE_SEGMENTS;
      return [z + Math.cos(a) * r, y + Math.sin(a) * r];
    });
  return [...arc(outer, FLARE_FROM_RAD, FLARE_TO_RAD), ...arc(inner, FLARE_TO_RAD, FLARE_FROM_RAD)];
}

const wideArches: BoltOnDesigner = kit => {
  const { wheels } = kit,
    flares: THREE.BufferGeometry[] = [];
  for (const axle of [wheels.front, wheels.rear]) {
    const tyreEdge = axle.x + (wheels.width * ARCH_TYRE_WIDEN) / 2 + ARCH_TRACK_WIDEN_M,
      inside = axle.fenderX - FLARE_IN_M,
      outside = Math.max(axle.fenderX, tyreEdge) + FLARE_OUT_M;
    for (const side of [-1, 1])
      flares.push(
        extrude(
          flareProfile(axle.z, wheels.y, wheels.radius + FLARE_GAP_M, wheels.radius + FLARE_GAP_M + FLARE_BAND_M),
          outside - inside,
          0.008,
        ).translate((side * (inside + outside)) / 2, 0, 0),
      );
  }
  return { seat: { x: 0, y: 0, z: 0, rotX: 0 }, shapes: { [BoltOnMaterial.PAINT]: flares } };
};

const FLARES = boltOnDrawer({ [ARCHES.WIDE]: wideArches });
const STOCK = 'stockWheelFit'; // on a wheel's pivot: its x, its node's scale before the arches, and which of the node's axes is the axle
const AXES = ['x', 'y', 'z'] as const;
const _axle = new THREE.Vector3(),
  _toNode = new THREE.Quaternion();

/** Which of the wheel node's own axes lies along its axle, the car's x, however the model turned the node (#2035). */
function axleAxis(wheel: THREE.Object3D) {
  _axle.set(1, 0, 0).applyQuaternion(_toNode.copy(wheel.quaternion).invert());
  const along = AXES.map(a => Math.abs(_axle[a]));
  return AXES[along.indexOf(Math.max(...along))]!;
}

/** The wheel node's pivot (render/vehicle-visuals.ts: pivot > spin > wheel), or undefined for a model that isn't laid out so. */
const pivotOf = (root: THREE.Object3D, name: string) => {
  const wheel = root.getObjectByName(name),
    pivot = wheel?.parent?.parent;
  return wheel && pivot ? { wheel, pivot } : undefined;
};

export const ARCHES_DRAWER: PartDrawer = {
  apply(target: PartTarget, id) {
    FLARES.apply(target, id);
    // the flares hang on the body, which the suspension drops while the wheels stay: raised by the drop, they stay round the
    // tyre at every ride height (#1991). Every part change comes here, a new ride height too, whether or not the arches changed
    const flares = target.body?.getObjectByName(`bolt_on_${ARCHES.WIDE}`);
    if (flares) flares.position.y = -target.rideOffsetM;
    for (const name of WHEEL_NODES) {
      const found = pivotOf(target.root, name);
      if (!found) continue;
      const { wheel, pivot } = found;
      pivot.userData[STOCK] ??= { x: pivot.position.x, scale: wheel.scale.clone(), axis: axleAxis(wheel) };
      const stock = pivot.userData[STOCK] as { x: number; scale: THREE.Vector3; axis: (typeof AXES)[number] };
      const wide = !!id && !!target.kit;
      pivot.position.x = stock.x + (wide ? Math.sign(stock.x) * ARCH_TRACK_WIDEN_M : 0);
      wheel.scale.copy(stock.scale);
      if (wide) wheel.scale[stock.axis] *= ARCH_TYRE_WIDEN;
    }
  },
};
