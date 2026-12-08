// The floater check (#1051): builds the workshop's combinations and lists each part that isn't held, such as a grip
// hanging in the air in front of the power. A part is held when it touches what its slot hangs from (HANGS_FROM), or
// touches a part of its own slot that is held: a scope's tube is held by its rings, its rings by their risers, the
// risers by the barrel. Two parts touch where an edge of one crosses a face of the other, or a corner of one lies on the
// other. A part wholly inside another, with no face crossing, meets neither test and is listed as floating; no part is
// built that way today. Run it with `node docs/plans/paintball-pistol/check-floaters.mjs`.
import * as THREE from 'three';
import { buildText, buildWeapon, Charm, DEFAULT_BUILDS, Sight, SLOTS, Under } from './workshop';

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

/** What each slot's part hangs from: the pieces it may touch to be held. */
const HANGS_FROM: Record<Exclude<Slot, 'ammo' | 'body'>, Slot[]> = {
  barrel: ['body'],
  feed: ['body'],
  power: ['body', 'barrel'],
  sight: ['body', 'barrel'],
  under: ['body', 'barrel', 'power'],
  charm: ['body'],
};

/** A part's faces, in the gun's space, and their bounds together. */
function facesOf(geometry: THREE.BufferGeometry): { faces: Face[]; bounds: THREE.Box3 } {
  const pos = (geometry.index ? geometry.toNonIndexed() : geometry).attributes.position,
    faces: Face[] = [],
    bounds = new THREE.Box3();
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const triangle = new THREE.Triangle(
        new THREE.Vector3().fromBufferAttribute(pos, i),
        new THREE.Vector3().fromBufferAttribute(pos, i + 1),
        new THREE.Vector3().fromBufferAttribute(pos, i + 2),
      ),
      face = {
        triangle,
        bounds: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]).expandByScalar(TOUCH_M),
      };
    faces.push(face);
    bounds.union(face.bounds);
  }
  return { faces, bounds };
}
type Faces = ReturnType<typeof facesOf>;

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

function touches(a: Faces, b: Faces): boolean {
  if (!a.bounds.intersectsBox(b.bounds)) return false;
  const nearA = a.faces.filter(f => f.bounds.intersectsBox(b.bounds)),
    nearB = b.faces.filter(f => f.bounds.intersectsBox(a.bounds));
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
 * The builds to check: a part is placed by, and hangs from, only the pieces HANGS_FROM names, so varying those covers
 * every case.
 */
function buildsToCheck(): Build[] {
  const base: Build = {
      ...Object.values(DEFAULT_BUILDS)[0],
      sight: Sight.NONE,
      under: Under.NONE,
      charm: Charm.NONE,
    } as Build,
    builds: Build[] = [];
  for (const body of partsOf('body'))
    for (const barrel of partsOf('barrel')) {
      for (const power of partsOf('power'))
        for (const under of partsOf('under'))
          if (under !== Under.NONE) builds.push({ ...base, body, barrel, power, under } as Build);
      for (const sight of partsOf('sight'))
        if (sight !== Sight.NONE) builds.push({ ...base, body, barrel, sight } as Build);
    }
  for (const body of partsOf('body')) {
    for (const feed of partsOf('feed')) builds.push({ ...base, body, feed } as Build);
    for (const charm of partsOf('charm')) if (charm !== Charm.NONE) builds.push({ ...base, body, charm } as Build);
  }
  return builds;
}

/** Each slot's parts that aren't held, by their place in the slot's list of parts. */
function unheld(partsBySlot: ReturnType<typeof buildWeapon>['partsBySlot']): [Slot, number[]][] {
  const faces = Object.fromEntries(
    Object.entries(partsBySlot).map(([slot, parts]) => [slot, parts.map(([geometry]) => facesOf(geometry))]),
  ) as Partial<Record<Slot, Faces[]>>;
  const result: [Slot, number[]][] = [];
  for (const [slot, from] of Object.entries(HANGS_FROM) as [keyof typeof HANGS_FROM, Slot[]][]) {
    const own = faces[slot];
    if (!own) continue;
    const hosts = from.flatMap(host => faces[host] ?? []),
      held = own.map(part => hosts.some(host => touches(part, host)));
    // then whatever touches a held part of its own slot, until nothing more is held
    for (let more = true; more; ) {
      more = false;
      own.forEach((part, i) => {
        if (!held[i] && own.some((other, j) => held[j] && touches(part, other))) more = held[i] = true;
      });
    }
    const loose = held.flatMap((isHeld, i) => (isHeld ? [] : [i]));
    if (loose.length) result.push([slot, loose]);
  }
  return result;
}

/** Each floating part, once, with a build that shows it as the preview's `?build=` takes it. */
export function findFloaters(): string[] {
  const found = new Map<string, string>();
  for (const build of buildsToCheck()) {
    const { model, partsBySlot } = buildWeapon(build);
    for (const [slot, loose] of unheld(partsBySlot)) {
      const key = `${slot} ${build[slot as keyof Build]} on ${build.body}, ${build.barrel}, ${build.power}`;
      if (!found.has(key))
        found.set(key, `${key} (parts ${loose.join(', ')} of its list): ?model=w&build=${buildText(build)}`);
    }
    model.traverse(object => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
  }
  return [...found.values()];
}
