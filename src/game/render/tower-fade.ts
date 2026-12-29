// Slättsjön's diving tower fades while it stands between the camera and you (#2775), so you see yourself from the jump
// until you're in the water, and wading under it. The camera itself goes where it always does. The tower is one merged
// mesh: while faded it is drawn with a see-through copy of its material instead, still in one draw call, and with no
// ink in the toon style, which draws none round what is seen through.
import type * as THREE from 'three';

/** how much of the tower still shows while it's in the way: enough to keep its shape */
const FADED = 0.15;
/** 1/s: how fast it fades out and back, 90% in about 0.25 s; a fade, not motion, so reduced motion keeps it */
const FADE_K = 9;
/** m over your drawn feet the camera must see: your middle */
const MIDDLE_M = 0.9;

type Hides = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => boolean;

/**
 * Fades `mesh` while `hides` says it stands between the camera and you. The returned update takes the camera's final
 * place and your drawn feet, or null where nothing should fade (in a car), every frame.
 */
export function towerFade(mesh: THREE.Mesh, hides: Hides) {
  const solid = mesh.material as THREE.MeshLambertMaterial,
    seeThrough = solid.clone();
  seeThrough.transparent = true;
  seeThrough.depthWrite = false; // its far side shows through its near side, as through glass, rather than parts of it cutting others out
  let shown = 1;
  return (camera: THREE.Vector3, feet: THREE.Vector3 | null, dt: number) => {
    const goal = feet && hides(camera.x, camera.y, camera.z, feet.x, feet.y + MIDDLE_M, feet.z) ? FADED : 1;
    shown += (goal - shown) * (1 - Math.exp(-FADE_K * dt));
    if (Math.abs(goal - shown) < 0.01) shown = goal;
    seeThrough.opacity = shown;
    mesh.material = shown < 1 ? seeThrough : solid;
  };
}
