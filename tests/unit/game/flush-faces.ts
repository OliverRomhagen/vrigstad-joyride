import { type BoxPart, TaperTo } from '#game/box-part';

// Two boxes whose faces lie in one plane, facing the same way, in different colours, flicker against each other where
// they overlap (z-fighting): the depth buffer can't tell which is in front, so it picks one pixel by pixel, and the pick
// changes as the camera moves. The tall EPA's collar stood flush with his face and flickered through it like a mouth.
// A face a few millimetres off the other is enough at the distances people and animals are seen from.
//
// A tapered part (src/game/box-part.ts) is checked as render/models.ts's boxShape draws it: its tip face narrowed and
// leaned, its sides slanting from the base to the tip. Each face is still flat, so seen along its axis it is a convex
// four-sided shape, and its distance along that axis from another face changes evenly across it: the band where two
// faces lie under 1 mm apart is that shape cut by two straight lines.

/**
 * faces closer than this count as flush (m): half a millimetre already flickers past about 40 m. Between 0.5 mm and
 * 1 mm, so rounding can't put a gap of either on the wrong side: every 0.5 mm gap is flush and every 1 mm gap apart
 */
const FLUSH_M = 0.0008;
/** an overlap smaller than this, of the part you can see, is too small to notice (m²): 2 cm² */
const NOTICED_M2 = 2e-4;
/** a bottom face this near the model's foot stands on the ground (m) */
const GROUND_M = 0.01;
/** how far off a face the point is that tells whether something covers it (m) */
const OFF_M = 0.002;
/** the points across an overlap, each way, that tell how much of it shows */
const SHOWN_GRID = 15;

type Vec = [number, number, number];
/** a point seen along a face's axis: its two other coordinates, in x, y, z order */
type Flat = [number, number];

const TAPER_AXIS: Record<TaperTo, [axis: number, sign: number]> = {
  [TaperTo.X_PLUS]: [0, 1],
  [TaperTo.X_MINUS]: [0, -1],
  [TaperTo.UP]: [1, 1],
  [TaperTo.DOWN]: [1, -1],
  [TaperTo.Z_PLUS]: [2, 1],
  [TaperTo.Z_MINUS]: [2, -1],
};

/** A part's corner on the given sides (each −1 or 1, x y z), where boxShape puts it: on the tip, narrowed and leaned. */
function corner(p: Readonly<BoxPart>, signs: readonly number[]): Vec {
  const box = p.slice(0, 6) as number[], // size and middle as plain numbers, x y z then x y z
    v = [0, 1, 2].map(k => (signs[k]! * box[k]!) / 2) as Vec,
    taper = p[7];
  if (taper) {
    const [axis, sign] = TAPER_AXIS[taper.to],
      [a, b] = [0, 1, 2].filter(k => k !== axis) as [number, number];
    if (v[axis] * sign > 0) {
      v[a] = v[a] * taper.tip[0] + (taper.lean?.[a] ?? 0);
      v[b] = v[b] * taper.tip[1] + (taper.lean?.[b] ?? 0);
    }
  }
  return [v[0] + box[3]!, v[1] + box[4]!, v[2] + box[5]!];
}

/** Whether a point is inside a part as drawn: within the cross-section of the box at its height along the taper. */
function inside(q: readonly number[], p: Readonly<BoxPart>): boolean {
  const box = p.slice(0, 6) as number[],
    taper = p[7],
    local = [0, 1, 2].map(k => q[k]! - box[3 + k]!);
  if (!taper) return [0, 1, 2].every(k => Math.abs(local[k]!) < box[k]! / 2);
  const [axis, sign] = TAPER_AXIS[taper.to],
    along = local[axis]! * sign;
  if (Math.abs(along) >= box[axis]! / 2) return false;
  const f = along / box[axis]! + 0.5; // 0 at the base, 1 at the tip
  return ([0, 1, 2].filter(k => k !== axis) as [number, number]).every((k, i) => {
    const half = (box[k]! / 2) * (1 + (taper.tip[i]! - 1) * f);
    return Math.abs(local[k]! - f * (taper.lean?.[k] ?? 0)) < half;
  });
}

/** Twice a polygon's area, positive when it runs anticlockwise. */
const twiceArea = (poly: readonly Flat[]) =>
  poly.reduce((sum, [x, y], i) => {
    const [nx, ny] = poly[(i + 1) % poly.length]!;
    return sum + x * ny - nx * y;
  }, 0);

/** The part of a convex polygon where c + cx·x + cy·y ≥ 0. */
function clip(poly: readonly Flat[], c: number, cx: number, cy: number): Flat[] {
  const out: Flat[] = [],
    at = ([x, y]: Flat) => c + cx * x + cy * y;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!,
      fp = at(p),
      fq = at(q);
    if (fp >= 0) out.push(p);
    if (fp >= 0 !== fq >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

/** Whether a point is on the inner side of an anticlockwise polygon's k-th edge. */
function leftOf(poly: readonly Flat[], k: number, [x, y]: Flat): boolean {
  const [x0, y0] = poly[k]!,
    [x1, y1] = poly[(k + 1) % poly.length]!;
  return (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0) >= 0;
}

/** One face of a part as drawn, seen along its axis: its outline, anticlockwise, and where it lies along the axis. */
interface Face {
  outline: Flat[];
  /** where the face lies along its axis, at a point seen along it: c + cx·x + cy·y */
  plane: [c: number, cx: number, cy: number];
  /** its nearest and farthest corners along the axis */
  range: [number, number];
}

function face(p: Readonly<BoxPart>, ax: number, side: number): Face {
  const [k1, k2] = [0, 1, 2].filter(k => k !== ax) as [number, number],
    corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([u, v]) => {
      const signs = [0, 0, 0];
      signs[ax] = side;
      signs[k1] = u!;
      signs[k2] = v!;
      return corner(p, signs);
    }),
    outline = corners.map(c => [c[k1], c[k2]] as Flat);
  if (twiceArea(outline) < 0) outline.reverse();
  // the face's plane through three of its corners, solved for the coordinate along the axis
  const [o, s, t] = corners as [Vec, Vec, Vec],
    e1 = [s[0] - o[0], s[1] - o[1], s[2] - o[2]],
    e2 = [t[0] - o[0], t[1] - o[1], t[2] - o[2]],
    n = [0, 1, 2].map(k => e1[(k + 1) % 3]! * e2[(k + 2) % 3]! - e1[(k + 2) % 3]! * e2[(k + 1) % 3]!),
    cx = -n[k1]! / n[ax]!,
    cy = -n[k2]! / n[ax]!,
    along = corners.map(c => c[ax]);
  return {
    outline,
    plane: [o[ax] - cx * o[k1] - cy * o[k2], cx, cy],
    range: [Math.min(...along), Math.max(...along)],
  };
}

/** Each pair of boxes in `parts` with flush faces whose overlap shows by more than NOTICED_M2, as a line to read. */
export function flushFaces(parts: readonly Readonly<BoxPart>[]): string[] {
  const found: string[] = [],
    // each part's faces, by axis (x, y, z) and side (−, +)
    faces = parts.map(p => [0, 1, 2].map(ax => [face(p, ax, -1), face(p, ax, 1)]));
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) {
      if (parts[i]![6].toLowerCase() === parts[j]![6].toLowerCase()) continue;
      for (let ax = 0; ax < 3; ax++)
        for (const side of [-1, 1]) {
          const a = faces[i]![ax]![side > 0 ? 1 : 0]!,
            b = faces[j]![ax]![side > 0 ? 1 : 0]!;
          if (a.range[0] - b.range[1] >= FLUSH_M || b.range[0] - a.range[1] >= FLUSH_M) continue;
          if (ax === 1 && side < 0 && Math.abs(a.range[0]) < GROUND_M && Math.abs(a.range[1]) < GROUND_M) continue; // soles and hooves on the ground: never seen
          // the overlap of the two faces seen along the axis, where they lie under FLUSH_M apart
          let overlap = a.outline;
          b.outline.forEach(([x0, y0], k) => {
            const [x1, y1] = b.outline[(k + 1) % b.outline.length]!;
            overlap = clip(overlap, x0 * y1 - x1 * y0, y0 - y1, x1 - x0); // inside each of b's edges
          });
          const gap = a.plane.map((c, k) => c - b.plane[k]!) as [number, number, number];
          overlap = clip(overlap, FLUSH_M - gap[0], -gap[1], -gap[2]);
          overlap = clip(overlap, FLUSH_M + gap[0], gap[1], gap[2]);
          if (overlap.length < 3) continue;
          const area = twiceArea(overlap) / 2;
          if (area < NOTICED_M2) continue;
          // the share of it that shows: points just off a's face, across the overlap, inside no part
          const [k1, k2] = [0, 1, 2].filter(k => k !== ax) as [number, number],
            xs = overlap.map(q => q[0]),
            ys = overlap.map(q => q[1]),
            [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
          let points = 0,
            shown = 0;
          for (let u = 0; u < SHOWN_GRID; u++)
            for (let v = 0; v < SHOWN_GRID; v++) {
              const q: Flat = [x0 + ((x1 - x0) * (u + 0.5)) / SHOWN_GRID, y0 + ((y1 - y0) * (v + 0.5)) / SHOWN_GRID];
              if (overlap.some((_, k) => !leftOf(overlap, k, q))) continue;
              const p = [0, 0, 0];
              p[k1] = q[0];
              p[k2] = q[1];
              p[ax] = a.plane[0] + a.plane[1] * q[0] + a.plane[2] * q[1] + side * OFF_M;
              points++;
              if (!parts.some(c => inside(p, c))) shown++;
            }
          if (points && (area * shown) / points >= NOTICED_M2)
            found.push(
              `${'xyz'[ax]}${side > 0 ? '+' : '-'} ${JSON.stringify(parts[i])} and ${JSON.stringify(parts[j])}`,
            );
        }
    }
  return found;
}
