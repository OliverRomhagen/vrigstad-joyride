// Cuts the driver's door out of a car model's own meshes (#548), while it swings (car-entry.ts). The models are shells with
// no door parts, and doors of their own would cost every car in traffic more draw calls for the one you climb into. So the
// meshes the door crosses are split along its outline the first time a car of a kind is climbed into, and the halves kept.
// The outline is the registry's (`door`), in the car's frame: -Z forward, +X right, y up from where the wheels touch (m).
import * as THREE from 'three';
import { bakeInkEdges } from './ink-edges';
import { INK_EDGE_ATTRIBUTE } from './ink-flag';
import { INK_CREASE_DEG } from './toon-style';
import type { DoorOutline } from './vehicle-registry';

/** the door is in the car's left side only: what is nearer its middle than this stays on the car (m) */
const SIDE_X_M = 0.3;
/** a corner this near a cut counts as on it, so no slivers are left along it (m) */
const ON_CUT_M = 1e-5;

const DoorHalf = { DOOR: 'door', REST: 'rest' } as const;
type DoorHalf = (typeof DoorHalf)[keyof typeof DoorHalf];

/** A mesh's geometry in two: the door's part, and the rest of the car's. */
export type DoorCut = Record<DoorHalf, THREE.BufferGeometry>;

const _box = new THREE.Box3();

/** A corner: where it is in the car's frame (x, y, z), then every attribute's numbers, in order. */
type Corner = number[];
/** The side of a cut to keep: where `x*px + y*py + z*pz >= d`. */
type Cut = readonly [x: number, y: number, z: number, d: number];

/** Splits a convex polygon in two at a cut. A side it doesn't reach into is empty. */
function split(poly: Corner[], [x, y, z, d]: Cut): [kept: Corner[], off: Corner[]] {
  const far = poly.map(c => {
    const m = c[0]! * x + c[1]! * y + c[2]! * z - d;
    return Math.abs(m) < ON_CUT_M ? 0 : m;
  });
  if (far.every(m => m >= 0)) return [poly, []];
  if (far.every(m => m <= 0)) return [[], poly];
  const kept: Corner[] = [],
    off: Corner[] = [];
  poly.forEach((a, i) => {
    const j = (i + 1) % poly.length,
      b = poly[j]!,
      fa = far[i]!,
      fb = far[j]!;
    if (fa >= 0) kept.push(a);
    if (fa <= 0) off.push(a);
    if (fa * fb >= 0) return;
    // worked out from the kept end both ways round, so two triangles that share this edge get the very same corner
    const [from, to, t] = fa > 0 ? [a, b, fa / (fa - fb)] : [b, a, fb / (fb - fa)],
      mid = from.map((v, k) => v + (to[k]! - v) * t);
    kept.push(mid);
    off.push(mid);
  });
  return [kept, off];
}

/**
 * Whether `src`'s box, in the car's frame (`toCar`), reaches the door or its mirror: most of a car's meshes are nowhere
 * near it, and are told so by their box, before any corner is built. One that reaches it may still miss it.
 */
export function reachesDoor(src: THREE.BufferGeometry, toCar: THREE.Matrix4, o: DoorOutline) {
  const m = o.mirror;
  if (!src.boundingBox) src.computeBoundingBox();
  _box.copy(src.boundingBox!).applyMatrix4(toCar);
  return !(
    _box.min.x > -SIDE_X_M ||
    _box.max.z < Math.min(o.front, m?.front ?? o.front) ||
    _box.min.z > Math.max(o.rear, m?.rear ?? o.rear) ||
    _box.max.y < Math.min(o.sill, m?.low ?? o.sill) ||
    _box.min.y > Math.max(o.top, m?.high ?? o.top)
  );
}

/** Splits `src` along the driver's door, or null when none of it is in the door. `toCar` takes it to the car's frame. */
export function cutDoor(src: THREE.BufferGeometry, toCar: THREE.Matrix4, o: DoorOutline): DoorCut | null {
  if (!src.attributes.position || !reachesDoor(src, toCar, o)) return null;
  const m = o.mirror;
  // the ink's edges are baked again for each half: the cut has edges the whole didn't
  const attributes = Object.entries(src.attributes).filter(([name]) => name !== INK_EDGE_ATTRIBUTE),
    position = src.attributes.position,
    index = src.index,
    count = index?.count ?? position.count,
    v = new THREE.Vector3(),
    rise = o.top - o.belt,
    lean = o.pillarTop - o.pillarFoot,
    around: Cut[] = [
      [-1, 0, 0, SIDE_X_M],
      [0, 0, 1, o.front],
      [0, 0, -1, -o.rear],
      [0, 1, 0, o.sill],
      [0, -1, 0, -o.top],
    ],
    belt: Cut = [0, -1, 0, -o.belt],
    slant = Math.hypot(rise, lean),
    pillar: Cut = [0, -lean / slant, rise / slant, (o.pillarFoot * rise - o.belt * lean) / slant],
    inMirror = (c: Corner) =>
      !!m && c[0]! < -SIDE_X_M && c[2]! > m.front && c[2]! < m.rear && c[1]! > m.low && c[1]! < m.high,
    corner = (i: number): Corner => {
      const at = index ? index.getX(i) : i,
        c: Corner = v.fromBufferAttribute(position, at).applyMatrix4(toCar).toArray();
      for (const [, a] of attributes) for (let k = 0; k < a.itemSize; k++) c.push(a.getComponent(at, k));
      return c;
    },
    halves: Record<DoorHalf, Corner[]> = { [DoorHalf.DOOR]: [], [DoorHalf.REST]: [] },
    groups: { half: DoorHalf; start: number; count: number; material: number }[] = [],
    keep = (half: DoorHalf, poly: Corner[]) => {
      for (let i = 2; i < poly.length; i++) halves[half].push(poly[0]!, poly[i - 1]!, poly[i]!);
    };
  for (const g of src.groups.length ? src.groups : [{ start: 0, count, materialIndex: 0 }]) {
    const doorFrom = halves[DoorHalf.DOOR].length,
      restFrom = halves[DoorHalf.REST].length;
    for (let i = g.start; i < Math.min(g.start + g.count, count); i += 3) {
      let poly = [corner(i), corner(i + 1), corner(i + 2)];
      if (poly.every(inMirror)) {
        keep(DoorHalf.DOOR, poly);
        continue;
      }
      // all of it past one side of the door: whole, as the car had it, not split by the cuts tried before that side
      if (around.some(([x, y, z, d]) => poly.every(c => c[0]! * x + c[1]! * y + c[2]! * z <= d))) {
        keep(DoorHalf.REST, poly);
        continue;
      }
      const whole = poly,
        offs: Corner[][] = [];
      for (const cut of around) {
        const [kept, off] = split(poly, cut);
        offs.push(off);
        poly = kept;
        if (!poly.length) break;
      }
      // under the belt the panel, over it the window's frame, behind the slanting windscreen pillar
      const [panel, over] = poly.length ? split(poly, belt) : [[], []],
        [frame, ahead] = over.length ? split(over, pillar) : [[], []];
      keep(DoorHalf.DOOR, panel);
      keep(DoorHalf.DOOR, frame);
      // a triangle beside a corner of the door, which no part of it is in, stays whole too
      if (panel.length || frame.length) for (const off of [...offs, ahead]) keep(DoorHalf.REST, off);
      else keep(DoorHalf.REST, whole);
    }
    const material = g.materialIndex ?? 0;
    groups.push({ half: DoorHalf.DOOR, start: doorFrom, count: halves[DoorHalf.DOOR].length - doorFrom, material });
    groups.push({ half: DoorHalf.REST, start: restFrom, count: halves[DoorHalf.REST].length - restFrom, material });
  }
  if (!halves[DoorHalf.DOOR].length) return null;
  const build = (half: DoorHalf) => {
    const out = new THREE.BufferGeometry();
    let from = 3; // after the place in the car's frame
    for (const [name, a] of attributes) {
      // the source's own array type, so the swap doesn't give three a new vertex layout
      const Data = a.array.constructor as new (length: number) => THREE.TypedArray,
        data = new THREE.BufferAttribute(new Data(halves[half].length * a.itemSize), a.itemSize, a.normalized),
        whole = !a.normalized && !(data.array instanceof Float32Array); // plain integers: rounded, not cut short
      halves[half].forEach((c, i) => {
        for (let k = 0; k < a.itemSize; k++) data.setComponent(i, k, whole ? Math.round(c[from + k]!) : c[from + k]!);
      });
      out.setAttribute(name, data);
      from += a.itemSize;
    }
    if (src.groups.length)
      for (const g of groups) if (g.half === half && g.count) out.addGroup(g.start, g.count, g.material);
    // now, not on the first frame it shows, which would rebuild the model's shaders
    if (src.hasAttribute(INK_EDGE_ATTRIBUTE)) bakeInkEdges(out, INK_CREASE_DEG);
    return out;
  };
  return { [DoorHalf.DOOR]: build(DoorHalf.DOOR), [DoorHalf.REST]: build(DoorHalf.REST) };
}
