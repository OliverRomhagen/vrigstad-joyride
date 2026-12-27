import type { BoxPart } from '#game/box-part';

// Two boxes whose faces lie in one plane, facing the same way, in different colours, flicker against each other where
// they overlap (z-fighting): the depth buffer can't tell which is in front, so it picks one pixel by pixel, and the pick
// changes as the camera moves. The tall EPA's collar stood flush with his face and flickered through it like a mouth.
// A face a few millimetres off the other is enough at the distances people and animals are seen from.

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

const inside = (p: readonly number[], c: readonly number[]) =>
  [0, 1, 2].every(k => Math.abs(p[k]! - c[3 + k]!) < c[k]! / 2);

/** a box as a model lists it: its size and middle (m), then its colour or what it's painted in */
type AnyBox = Readonly<BoxPart> | readonly [number, number, number, number, number, number, string];
/** Each pair of boxes in `parts` with flush faces whose overlap shows by more than NOTICED_M2, as a line to read. */
export function flushFaces(parts: readonly AnyBox[]): string[] {
  const found: string[] = [],
    // each box's size and middle as plain numbers, x y z then x y z
    boxes = parts.map(p => p.slice(0, 6) as number[]);
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) {
      const a = boxes[i]!,
        b = boxes[j]!;
      if (parts[i]![6].toLowerCase() === parts[j]![6].toLowerCase()) continue;
      for (let ax = 0; ax < 3; ax++)
        for (const side of [-1, 1]) {
          const faceA = a[3 + ax]! + (side * a[ax]!) / 2,
            faceB = b[3 + ax]! + (side * b[ax]!) / 2;
          if (Math.abs(faceA - faceB) >= FLUSH_M) continue;
          if (ax === 1 && side < 0 && Math.abs(faceA) < GROUND_M) continue; // soles and hooves on the ground: never seen
          // the overlap of the two faces, on the other two axes
          const [k1, k2] = [0, 1, 2].filter(k => k !== ax) as [number, number],
            span = (k: number) => [
              Math.max(a[3 + k]! - a[k]! / 2, b[3 + k]! - b[k]! / 2),
              Math.min(a[3 + k]! + a[k]! / 2, b[3 + k]! + b[k]! / 2),
            ],
            [lo1, hi1] = span(k1) as [number, number],
            [lo2, hi2] = span(k2) as [number, number],
            area = Math.max(0, hi1 - lo1) * Math.max(0, hi2 - lo2);
          if (area < NOTICED_M2) continue;
          // the share of it that shows: points just off it, outside every box
          let shown = 0;
          for (let u = 0.1; u < 1; u += 0.2)
            for (let v = 0.1; v < 1; v += 0.2) {
              const p = [0, 0, 0];
              p[k1] = lo1 + (hi1 - lo1) * u;
              p[k2] = lo2 + (hi2 - lo2) * v;
              p[ax] = faceA + side * OFF_M;
              if (!boxes.some(c => inside(p, c))) shown++;
            }
          if ((area * shown) / 25 >= NOTICED_M2)
            found.push(
              `${'xyz'[ax]}${side > 0 ? '+' : '-'} ${JSON.stringify(parts[i])} and ${JSON.stringify(parts[j])}`,
            );
        }
    }
  return found;
}
