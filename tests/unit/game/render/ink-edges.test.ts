import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { bakeInkEdges, inkEdges, OPEN_EDGE_STEP } from '#game/render/ink-edges';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';

type P = [number, number, number];
/** A non-indexed geometry from quads, each four corners in order round its edge, as the house shells are built. */
function quads(...qs: [P, P, P, P][]) {
  const pos: number[] = [];
  for (const q of qs) for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** The line segments as [x0, y0, z0, x1, y1, z1] rows, each end rounded to the centimetre. */
function segments(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position'),
    out: number[][] = [];
  for (let i = 0; i < p.count; i += 2)
    out.push(
      [p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)].map(
        v => Math.round(v * 100) / 100,
      ),
    );
  return out;
}
const NO_FEET = { noFeet: true }; // a mesh with no floor, as the house shells are
const lowestY = (s: number[]) => Math.min(s[1], s[4]);
const level = (s: number[]) => Math.abs(s[1] - s[4]) < 1e-6;

test('a closed box keeps all twelve edges, and no line across a face', () => {
  expect(segments(inkEdges(new THREE.BoxGeometry(2, 2, 2), 34))).toHaveLength(12);
});

test('a wall with no floor keeps its top and sides, and loses its foot, which the ground buries (#413)', () => {
  // a 4 m wall from the ground at y = 0 to y = 3, open at the bottom like the house shells
  const s = segments(
    inkEdges(
      quads([
        [0, 0, 0],
        [4, 0, 0],
        [4, 3, 0],
        [0, 3, 0],
      ]),
      34,
      NO_FEET,
    ),
  );
  expect(s).toHaveLength(3);
  expect(s.filter(e => level(e) && lowestY(e) === 0)).toHaveLength(0);
  expect(s.filter(e => level(e) && lowestY(e) === 3)).toHaveLength(1);
});

test('a ledge keeps the edge where it meets the wall, and its open foot goes', () => {
  // a plinth: its front face from the ground to 0.5 m, 0.1 m out from a wall at z = 0, and its top back to the wall
  const s = segments(
    inkEdges(
      quads(
        [
          [0, 0, 0.1],
          [4, 0, 0.1],
          [4, 0.5, 0.1],
          [0, 0.5, 0.1],
        ],
        [
          [0, 0.5, 0.1],
          [4, 0.5, 0.1],
          [4, 0.5, 0],
          [0, 0.5, 0],
        ],
      ),
      34,
      NO_FEET,
    ),
  );
  expect(s.some(e => level(e) && e[1] === 0.5 && e[2] === 0 && e[5] === 0)).toBe(true); // the inner edge, against the wall
  expect(s.some(e => level(e) && e[1] === 0.5 && e[2] === 0.1)).toBe(true); // the front crease
  expect(s.some(e => level(e) && lowestY(e) === 0)).toBe(false); // the foot, in the ground
});

test('a triangle with no area gives no line and takes none away', () => {
  // the wall again, with a sliver along its top whose three corners are two points
  const pos = [0, 0, 0, 4, 0, 0, 4, 3, 0, 0, 0, 0, 4, 3, 0, 0, 3, 0, 0, 3, 0, 4, 3, 0, 4, 3, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  expect(segments(inkEdges(g, 34, NO_FEET))).toHaveLength(3); // the top and the sides; the foot goes
});

test('the same corners in an indexed geometry give the same lines', () => {
  const box = new THREE.BoxGeometry(1, 2, 3);
  expect(segments(inkEdges(box, 34)).length).toBe(segments(inkEdges(box.toNonIndexed(), 34)).length);
});

test('two faces in one plane get no line between them, however each is wound', () => {
  // a roof and its overhang: one plane, the overhang's corners in the other order, as a DoubleSide mesh allows
  const roof: [P, P, P, P] = [
      [0, 3, 0],
      [4, 3, 0],
      [4, 4, -2],
      [0, 4, -2],
    ],
    overhang: [P, P, P, P] = [
      [0, 3, 0],
      [4, 3, 0],
      [4, 2.8, 0.4],
      [0, 2.8, 0.4],
    ]; // runs along the shared edge the same way
  const s = segments(inkEdges(quads(roof, overhang), 34, NO_FEET));
  expect(s.some(e => level(e) && e[1] === 3)).toBe(false);
});

/** The segments as a set, each end in a fixed order, so lines drawn either way round and in any order compare equal. */
function segmentSet(g: THREE.BufferGeometry) {
  return new Set(
    segments(g).map(e => {
      const [a, b] = [e.slice(0, 3).join(), e.slice(3).join()].sort();
      return `${a}|${b}`;
    }),
  );
}
/** A smooth-shaded panel bent along x = 0 by `turnDeg`, its corners shared (indexed) and their normals averaged across the bend. */
function bentPanel(turnDeg: number) {
  const t = THREE.MathUtils.DEG2RAD * turnDeg,
    // a trunk lid and the rear panel below it: two strips of two quads, meeting at x = 0
    xs = [-2, -1, 0, Math.cos(t), 2 * Math.cos(t)],
    ys = [0, 0, 0, -Math.sin(t), -2 * Math.sin(t)],
    pos: number[] = [],
    index: number[] = [];
  for (let i = 0; i < xs.length; i++) for (const z of [0, 1]) pos.push(xs[i], ys[i], z);
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b, c, d] = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3];
    index.push(a, b, c, c, b, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

test("without the no-floor option, the edges are exactly three.js EdgesGeometry's", () => {
  const wall = quads([
    [0, 0, 0],
    [4, 0, 0],
    [4, 3, 0],
    [0, 3, 0],
  ]);
  for (const g of [
    new THREE.BoxGeometry(2, 1, 3),
    bentPanel(40),
    bentPanel(20),
    wall,
    new THREE.CylinderGeometry(1, 1, 2, 8),
  ])
    expect(segmentSet(inkEdges(g, 34))).toEqual(segmentSet(new THREE.EdgesGeometry(g, 34)));
  const fold = '0,0,0|0,0,1';
  expect(segmentSet(inkEdges(bentPanel(40), 34))).toContain(fold); // the trunk's crease, though its normals are smooth
  expect(segmentSet(inkEdges(bentPanel(20), 34))).not.toContain(fold); // a gentle bend gets none
});

/** For each triangle of a baked geometry, the edges whose coordinate isn't 1 all over it: the ones with ink. */
function bakedSegments(g: THREE.BufferGeometry) {
  const edge = g.getAttribute(INK_EDGE_ATTRIBUTE),
    pos = g.getAttribute('position'),
    out = new THREE.BufferGeometry(),
    lines: number[] = [];
  for (let t = 0; t + 2 < pos.count; t += 3)
    for (let j = 0; j < 3; j++) {
      const k = (j + 2) % 3; // the corner opposite edge j, whose coordinate measures it (read as 0 to 1, as it is normalized)
      if ([0, 1, 2].every(c => edge.getComponent(t + c, k) === 1)) continue;
      for (const c of [j, (j + 1) % 3]) lines.push(pos.getX(t + c), pos.getY(t + c), pos.getZ(t + c));
    }
  out.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  return out;
}

test("baked, each triangle's edges with ink are the lines", () => {
  for (const make of [() => new THREE.BoxGeometry(2, 1, 3), () => bentPanel(40)]) {
    const g = make();
    bakeInkEdges(g, 34);
    expect(segmentSet(bakedSegments(g))).toEqual(segmentSet(inkEdges(make(), 34)));
  }
  const wall = () =>
    quads([
      [0, 0, 0],
      [4, 0, 0],
      [4, 3, 0],
      [0, 3, 0],
    ]);
  const g = wall();
  bakeInkEdges(g, 34, NO_FEET);
  expect(segmentSet(bakedSegments(g))).toEqual(segmentSet(inkEdges(wall(), 34, NO_FEET))); // no foot
});

test('baked, each corner is a unit vector, but for the edges without ink, and the geometry is the same one, unindexed', () => {
  const g = new THREE.BoxGeometry(2, 1, 3),
    corners = g.toNonIndexed().getAttribute('position'),
    groups = g.groups.map(group => ({ ...group }));
  bakeInkEdges(g, 34);
  expect(g.index).toBeNull();
  expect(Array.from(g.getAttribute('position').array)).toEqual(Array.from(corners.array)); // in draw order
  expect(g.groups).toEqual(groups); // the box's six materials still fall where they did
  const edge = g.getAttribute(INK_EDGE_ATTRIBUTE) as THREE.BufferAttribute;
  expect([edge.itemSize, edge.normalized, edge.array.constructor]).toEqual([4, true, Uint8Array]);
  for (let t = 0; t < edge.count; t += 3) {
    // a box's face is two triangles: their diagonal has no ink, so its coordinate is 1 at all three corners
    const flat = [0, 1, 2].filter(k => [0, 1, 2].every(c => edge.getComponent(t + c, k) === 1));
    expect(flat).toHaveLength(1);
    for (let c = 0; c < 3; c++)
      for (const k of [0, 1, 2].filter(k => k !== flat[0])) expect(edge.getComponent(t + c, k)).toBe(k === c ? 1 : 0);
  }
  const before = edge.array.slice();
  bakeInkEdges(g, 34); // once only
  expect(g.getAttribute(INK_EDGE_ATTRIBUTE).array).toEqual(before);
});

test('baked, the fourth byte marks the open edges, the same at all three corners, and a crease is not one', () => {
  // a wall alone: its four sides are open, its diagonal has no ink
  const wall = quads([
    [0, 0, 0],
    [4, 0, 0],
    [4, 3, 0],
    [0, 3, 0],
  ]);
  bakeInkEdges(wall, 34);
  const edge = wall.getAttribute(INK_EDGE_ATTRIBUTE);
  for (let t = 0; t < edge.count; t += 3) {
    const bytes = [0, 1, 2].map(c => Math.round(edge.getW(t + c) * 255));
    expect(new Set(bytes).size).toBe(1);
    const open = bytes[0] / OPEN_EDGE_STEP;
    expect(Number.isInteger(open)).toBe(true);
    for (let j = 0; j < 3; j++) {
      const inked = ![0, 1, 2].every(c => edge.getComponent(t + c, (j + 2) % 3) === 1);
      expect(!!(open & (1 << j))).toBe(inked); // every inked edge of a lone wall is open
    }
    expect(open).not.toBe(0);
  }

  // a closed box has creases only; with its top face gone, the rim round the opening is open
  const box = new THREE.BoxGeometry(2, 2, 2);
  bakeInkEdges(box, 34);
  const closed = box.getAttribute(INK_EDGE_ATTRIBUTE);
  for (let i = 0; i < closed.count; i++) expect(closed.getW(i)).toBe(0);

  const topless = new THREE.BoxGeometry(2, 2, 2).toNonIndexed(),
    pos = topless.getAttribute('position'),
    kept: number[] = [];
  for (let t = 0; t < pos.count; t += 3)
    if (![0, 1, 2].every(c => pos.getY(t + c) === 1))
      for (let c = 0; c < 3; c++) kept.push(pos.getX(t + c), pos.getY(t + c), pos.getZ(t + c));
  const open = new THREE.BufferGeometry();
  open.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
  bakeInkEdges(open, 34);
  const baked = open.getAttribute(INK_EDGE_ATTRIBUTE),
    p = open.getAttribute('position'),
    rim: number[][] = [];
  for (let t = 0; t < baked.count; t += 3) {
    const bits = Math.round(baked.getW(t) * 255) / OPEN_EDGE_STEP;
    for (let j = 0; j < 3; j++)
      if (bits & (1 << j)) {
        const a = t + j,
          b = t + ((j + 1) % 3);
        rim.push([p.getY(a), p.getY(b)]);
      }
  }
  expect(rim).toHaveLength(4); // the opening's four sides, each on one side wall
  for (const ys of rim) expect(ys).toEqual([1, 1]);
});

test('baking an indexed geometry frees the buffers of what it replaces, not the geometry, and a non-indexed one keeps its own', () => {
  const indexed = new THREE.BoxGeometry(),
    replaced = [indexed.index, ...Object.values(indexed.attributes)] as THREE.BufferAttribute[],
    freed = replaced.map(attribute => {
      const listener = vi.fn();
      attribute.addEventListener('dispose', listener);
      return listener;
    }),
    geometryFreed = vi.fn();
  indexed.addEventListener('dispose', geometryFreed);
  bakeInkEdges(indexed, 34);
  for (const listener of freed) expect(listener).toHaveBeenCalledOnce(); // three frees an attribute's GPU buffer on its dispose
  expect(geometryFreed).not.toHaveBeenCalled(); // whatever is freed with the geometry stays, as it's still drawn

  const flat = new THREE.BoxGeometry().toNonIndexed(),
    kept = vi.fn();
  (flat.getAttribute('position') as THREE.BufferAttribute).addEventListener('dispose', kept);
  flat.addEventListener('dispose', kept);
  bakeInkEdges(flat, 34);
  expect(kept).not.toHaveBeenCalled(); // only an attribute is added; nothing is replaced
});

test('a geometry with morph targets or per-instance data is left unbaked, as making it non-indexed would break them', () => {
  const morphed = new THREE.BoxGeometry(1, 1, 1);
  morphed.morphAttributes.position = [morphed.getAttribute('position').clone()];
  expect(bakeInkEdges(morphed, 34)).toBe(false);
  expect(morphed.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
  expect(morphed.getIndex()).not.toBeNull();

  const instanced = new THREE.BoxGeometry(1, 1, 1);
  instanced.setAttribute('offset', new THREE.InstancedBufferAttribute(new Float32Array(3), 3));
  expect(bakeInkEdges(instanced, 34)).toBe(false);

  // per instance through the buffer it's interleaved in
  const interleaved = new THREE.BoxGeometry(1, 1, 1),
    perInstance = new THREE.InstancedInterleavedBuffer(new Float32Array(6), 6);
  interleaved.setAttribute('offset', new THREE.InterleavedBufferAttribute(perInstance, 3, 0));
  interleaved.setAttribute('tint', new THREE.InterleavedBufferAttribute(perInstance, 3, 3));
  expect(bakeInkEdges(interleaved, 34)).toBe(false);
  expect(interleaved.getIndex()).not.toBeNull();

  const plain = new THREE.BoxGeometry(1, 1, 1);
  expect(bakeInkEdges(plain, 34)).toBe(true);
  expect(bakeInkEdges(plain, 34)).toBe(false);
});
