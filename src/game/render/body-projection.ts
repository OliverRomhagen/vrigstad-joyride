// Projecting onto a car model's painted panels (decals, vinyls and stickers): measures the panels and the glass in the car's frame
// with the springs at rest, builds the meshes, and hangs them on the sprung body so they roll with it. Shared by VehicleVisuals.dress
// (Plåt-Pelle's decals) and the part drawers of vinyls and stickers (render/car-parts/).
import * as THREE from 'three';
import { BOLT_ON_FLAG } from './car-parts/bolt-ons';
import { DECAL_NODE, type Glass, glassByRays, type Panel, type SideSpan, sideSpanByRays } from './paint-decals';
import { BODY_NODE, COCKPIT_NODE, GLASS_PREFIX, isPaintedPanel, STAND_IN_FLAG } from './vehicle-registry';

// the model's meshes for the decal's rays: its windows (with the cracks laid on them) and the rest. While you sit in it, the
// driver's view's interior is left out: a ray through a thin or open door would hit its seats before the paint. So are the
// view's copies of the paint (the WebGPU renderer): one lies on its panel, and a tie between the two would count its hit as no paint.
// So are the decals, vinyls and stickers already projected: a ray would hit them before the paint they lie on, and a rally number
// fitted after a vinyl would find no door. So are the bolt-on parts (a spoiler, a roof box, #456), which no decal is painted onto
function modelParts(root: THREE.Object3D) {
  const cabin = new Set<THREE.Object3D>(),
    windows: THREE.Mesh[] = [],
    solid: THREE.Mesh[] = [];
  root.getObjectByName(COCKPIT_NODE)?.traverse(o => cabin.add(o));
  const onGlass = (node: THREE.Object3D | null): boolean =>
    !!node && node !== root && (node.name.startsWith(GLASS_PREFIX) || onGlass(node.parent));
  root.traverse(node => {
    if (
      node instanceof THREE.Mesh &&
      !cabin.has(node) &&
      !node.userData[STAND_IN_FLAG] &&
      !node.userData[BOLT_ON_FLAG] &&
      node.name !== DECAL_NODE
    )
      (onGlass(node) ? windows : solid).push(node);
  });
  return { windows, solid };
}

/** What a projection is built from, all in the car's frame (metres; x right, y up, -z forward). */
export interface BodyMeasure {
  panels: Panel[];
  glass: Glass | null;
  /** How far up the model's sides its paint shows, cast against all of the model but its glass (for the rally number). */
  sideSpan(): SideSpan;
}

/**
 * Builds meshes with `build` from the model's panels and glass, moves them into the body's own space and adds them to the body;
 * they are returned for disposeDecal. `root` is a loaded model, which hangs under the car's mesh. Empty when it has no body yet.
 */
export function projectOnBody(root: THREE.Object3D, build: (measure: BodyMeasure) => THREE.Mesh[]): THREE.Mesh[] {
  const frame = root.parent,
    body = root.getObjectByName(BODY_NODE);
  if (!frame || !body?.parent) return [];
  // measured with the springs at rest: projected while the body rolls or pitches, the decal would stay skewed on it for good
  const sprung = body.parent,
    rest = { y: sprung.position.y, x: sprung.rotation.x, z: sprung.rotation.z };
  sprung.position.y = sprung.rotation.x = sprung.rotation.z = 0;
  try {
    frame.updateMatrixWorld(true);
    const toFrame = frame.matrixWorld.clone().invert(),
      panels: Panel[] = [];
    body.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !isPaintedPanel(node.name) || node.userData[BOLT_ON_FLAG]) return;
      panels.push({ geometry: node.geometry, toFrame: toFrame.clone().multiply(node.matrixWorld) });
    });
    const { windows, solid } = modelParts(root),
      glass = glassByRays(windows, solid, frame.matrixWorld),
      meshes = build({
        panels,
        glass,
        sideSpan: () => sideSpanByRays(solid, new Set(solid.filter(m => isPaintedPanel(m.name))), frame.matrixWorld),
      }),
      toBody = toFrame.clone().multiply(body.matrixWorld).invert();
    for (const m of meshes) {
      m.geometry.applyMatrix4(toBody); // into the geometry, not the mesh's transform, which can't hold a shear
      body.add(m);
    }
    return meshes;
  } finally {
    sprung.position.y = rest.y;
    sprung.rotation.x = rest.x;
    sprung.rotation.z = rest.z;
    frame.updateMatrixWorld(true);
  }
}
