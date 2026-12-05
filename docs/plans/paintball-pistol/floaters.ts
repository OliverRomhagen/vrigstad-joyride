// The floater check (#1051): builds the workshop's combinations and lists each part that touches no other part of its
// gun, such as a grip hanging in the air in front of the power. Two parts touch where an edge of one crosses a face of
// the other, or a corner of one lies on the other. Run it with `node docs/plans/paintball-pistol/check-floaters.mjs`.
import * as THREE from 'three';
import { buildText, buildWeapon, DEFAULT_BUILDS, SLOTS } from './workshop';

type Build = Parameters<typeof buildWeapon>[0];
type Slot = keyof typeof SLOTS;

// closer than this is touching, as the workshop's brackets judge it (BRACKET_MIN_M): round parts are drawn with flat
// sides, so two that touch by eye can be a millimetre apart
const TOUCH_M = 0.002;

/** A triangle, and its bounds grown by the touching distance, so far-apart pairs are skipped cheaply. */
interface Face {
  triangle: THREE.Triangle;
  bounds: THREE.Box3;
}

/** A piece's faces, in the gun's space. */
function facesOf(piece: THREE.Object3D): Face[] {
  const faces: Face[] = [];
  piece.updateWorldMatrix(true, true);
  piece.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry = (object.geometry as THREE.BufferGeometry).index
        ? (object.geometry as THREE.BufferGeometry).toNonIndexed()
        : (object.geometry as THREE.BufferGeometry),
      pos = geometry.attributes.position;
    for (let i = 0; i + 2 < pos.count; i += 3) {
      const triangle = new THREE.Triangle(
        new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(object.matrixWorld),
        new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(object.matrixWorld),
        new THREE.Vector3().fromBufferAttribute(pos, i + 2).applyMatrix4(object.matrixWorld),
      );
      faces.push({
        triangle,
        bounds: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]).expandByScalar(TOUCH_M),
      });
    }
  });
  return faces;
}

const _ray = new THREE.Ray(),
  _hit = new THREE.Vector3(),
  _closest = new THREE.Vector3();

/** Whether an edge of `a` crosses `b`, or a corner of `a` lies on it. */
function reaches(a: THREE.Triangle, b: THREE.Triangle): boolean {
  const corners = [a.a, a.b, a.c];
  for (let i = 0; i < 3; i++) {
    const from = corners[i],
      to = corners[(i + 1) % 3],
      length = from.distanceTo(to);
    if (b.closestPointToPoint(from, _closest).distanceTo(from) <= TOUCH_M) return true;
    if (length === 0) continue;
    _ray.origin.copy(from);
    _ray.direction.subVectors(to, from).divideScalar(length);
    if (_ray.intersectTriangle(b.a, b.b, b.c, false, _hit) && _hit.distanceTo(from) <= length) return true;
  }
  return false;
}

function touches(a: Face[], b: Face[]): boolean {
  const boundsA = new THREE.Box3(),
    boundsB = new THREE.Box3();
  for (const f of a) boundsA.union(f.bounds);
  for (const f of b) boundsB.union(f.bounds);
  const nearA = a.filter(f => f.bounds.intersectsBox(boundsB)),
    nearB = b.filter(f => f.bounds.intersectsBox(boundsA));
  for (const fa of nearA)
    for (const fb of nearB)
      if (
        fa.bounds.intersectsBox(fb.bounds) &&
        (reaches(fa.triangle, fb.triangle) || reaches(fb.triangle, fa.triangle))
      )
        return true;
  return false;
}

const partsOf = (slot: Slot) => Object.keys(SLOTS[slot].parts) as Build[Slot & keyof Build][];

/**
 * The builds to check: each part only meets the body and the parts it is placed by (the glass and the charm the body,
 * the sight the barrel, under the barrel the barrel and the power), so those combinations cover every case.
 */
function buildsToCheck(): Build[] {
  const base: Build = { ...Object.values(DEFAULT_BUILDS)[0], sight: 'none', under: 'none', charm: 'none' } as Build,
    builds: Build[] = [];
  for (const body of partsOf('body'))
    for (const barrel of partsOf('barrel')) {
      for (const power of partsOf('power'))
        for (const under of partsOf('under'))
          if (under !== 'none') builds.push({ ...base, body, barrel, power, under } as Build);
      for (const sight of partsOf('sight'))
        if (sight !== 'none') builds.push({ ...base, body, barrel, sight } as Build);
    }
  for (const body of partsOf('body')) {
    for (const feed of partsOf('feed')) builds.push({ ...base, body, feed } as Build);
    for (const charm of partsOf('charm')) if (charm !== 'none') builds.push({ ...base, body, charm } as Build);
  }
  return builds;
}

/** Each floating part, once, with a build that shows it as the preview's `?build=` takes it. */
export function findFloaters(): string[] {
  const found = new Map<string, string>();
  for (const build of buildsToCheck()) {
    const { model } = buildWeapon(build),
      faces = new Map(model.children.map(piece => [piece.name, facesOf(piece)]));
    for (const [slot, own] of faces) {
      if (slot === 'body') continue;
      const rest = [...faces].flatMap(([other, f]) => (other === slot ? [] : f)),
        key = `${slot} ${build[slot as keyof Build]} on ${build.body}, ${build.barrel}, ${build.power}`;
      if (!found.has(key) && !touches(own, rest)) found.set(key, `${key}: ?model=w&build=${buildText(build)}`);
    }
    model.traverse(object => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
  }
  return [...found.values()];
}
