// Silage bales in the fields (#305): a few short rows of wrapped round bales lying in each farmland area, white or green,
// and now and then a pyramid of them. Pure: no three.js.
import { LandUse } from '#world/data';
import { pointInPolygon, polygonArea, polygonBounds } from '#world/polygon';
import { fnv1a, makeRnd } from '#world/random';
import { BALE_MODELS, FURNITURE } from './definitions';
import { byOrder, type Candidate, type FurniturePlacement, type Placer } from './placer';

// Artistic values, not a survey.
/** one row of bales per this much field (m²), at least one and at most ROWS_MAX a field */
const FIELD_M2_PER_ROW = 30_000;
const ROWS_MAX = 4;
/** bales in a row, and the step between their middles (m): a little gap between 1.5 m bales */
const BALES_MIN = 3,
  BALES_MAX = 6,
  BALE_STEP_M = 1.8;
/**
 * now and then a row is a pyramid instead: this many bales at its foot, one fewer on each layer up to one at the top, a
 * gap between them just wider than the placer's clearance, each above lying in the groove of the two under it
 */
const PYRAMID_SHARE = 0.3,
  PYRAMID_BASE = 4,
  PYRAMID_GAP_M = 0.12;
/** the share of rows wrapped in white, the rest green */
const WHITE_SHARE = 0.7;
/** a row's first bale keeps this far inside the field from its every edge, sampled at the row's ends (m) */
const EDGE_KEEP_M = 12;
/** tries at a spot inside a field for each row before it gives up */
const TRIES = 24;

/** A row of bales on the ground, and the bales stacked on it if it is a pyramid, from the bottom layer up. */
interface BaleRow {
  base: Candidate[];
  above: Candidate[];
}

/**
 * Places the bales: each row's bales on the ground where the placer's checks let them stand, and a pyramid's upper
 * layers only when its whole foot stood.
 */
export function placeBales(placer: Placer) {
  for (const row of baleRows(placer)) {
    let footStood = true;
    for (const c of row.base.sort(byOrder)) footStood = placer.tryPlace(c) && footStood;
    if (footStood) for (const c of row.above) placer.placeStacked(c);
  }
}

/** Where a placement's foot is: the bottom of its model, which it is drawn and anchored from. */
export interface PlacementFoot {
  x: number;
  y: number;
  z: number;
}

/**
 * Where each placement's foot is, in the same order: on the ground at (x, z), or, for a bale on a pyramid, in the groove
 * of the two it rests on, touching both wherever they lie. On ground that isn't flat the two under it lie at different
 * heights, so it lies a little to one side of its (x, z), which is where it would lie on flat ground.
 */
export function placementFeet(
  placements: readonly FurniturePlacement[],
  groundAt: (x: number, z: number) => number,
): PlacementFoot[] {
  const indexById = new Map(placements.map((p, i) => [p.id, i])),
    feet: (PlacementFoot | undefined)[] = [];
  const footOf = (i: number): PlacementFoot => {
    const known = feet[i];
    if (known) return known;
    const p = placements[i],
      a = indexById.get(p.restsOn?.[0] ?? ''),
      b = indexById.get(p.restsOn?.[1] ?? ''),
      foot =
        (a !== undefined && b !== undefined && inGroove(p, footOf(a), footOf(b))) ||
        ({ x: p.x, y: groundAt(p.x, p.z), z: p.z } satisfies PlacementFoot);
    feet[i] = foot;
    return foot;
  };
  return placements.map((_, i) => footOf(i));
}

/**
 * The foot of a bale lying on two of its own size whose feet are `a` and `b`: its middle a diameter from both of theirs,
 * straight above the line between them, tilted with it. Null when they lie too far apart to hold it.
 */
function inGroove(p: FurniturePlacement, a: PlacementFoot, b: PlacementFoot): PlacementFoot | null {
  const diameter = FURNITURE[p.kind].depthM * p.scale,
    dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    apart = Math.hypot(dx, dy, dz);
  if (apart === 0 || apart >= 2 * diameter) return null;
  // up, less its part along the line between the two: the way out of the groove
  const along = dy / apart,
    ux = -along * (dx / apart),
    uy = 1 - along * (dy / apart),
    uz = -along * (dz / apart),
    u = Math.hypot(ux, uy, uz),
    rise = Math.sqrt(diameter ** 2 - (apart / 2) ** 2) / u;
  // feet and middles are the same distance apart, as all three are the same size
  return {
    x: (a.x + b.x) / 2 + ux * rise,
    y: (a.y + b.y) / 2 + uy * rise,
    z: (a.z + b.z) / 2 + uz * rise,
  };
}

/** The rows of bales in every farmland field, laid out by hash of the field and the row. */
function baleRows(placer: Placer): BaleRow[] {
  const out: BaleRow[] = [];
  const { depthM: diameter } = FURNITURE['silage-bale'];
  for (const area of placer.data.l) {
    if (area.k !== LandUse.FARMLAND) continue;
    const ring = area.p;
    const field =
      'h' + fnv1a(ring.length, ring[0].toFixed(1), ring[1].toFixed(1), ring[2].toFixed(1), ring[3].toFixed(1)); // by its outline, not its index in the data, so a refresh doesn't renumber it
    const { x0, x1, z0, z1 } = polygonBounds(ring);
    const inside = (x: number, z: number) =>
      pointInPolygon(ring, x, z) &&
      pointInPolygon(ring, x + EDGE_KEEP_M, z) &&
      pointInPolygon(ring, x - EDGE_KEEP_M, z) &&
      pointInPolygon(ring, x, z + EDGE_KEEP_M) &&
      pointInPolygon(ring, x, z - EDGE_KEEP_M);
    const rows = Math.min(ROWS_MAX, Math.max(1, Math.floor(polygonArea(ring) / FIELD_M2_PER_ROW)));
    for (let row = 0; row < rows; row++) {
      const key = `${field}:${row}`;
      // a stream of its own per row: hash01 of keys that differ only in their last characters comes out nearly the same
      const rnd = makeRnd(fnv1a(key));
      const pyramid = rnd() < PYRAMID_SHARE,
        n = pyramid ? PYRAMID_BASE : BALES_MIN + Math.floor(rnd() * (BALES_MAX - BALES_MIN + 1)),
        h = rnd() * Math.PI,
        step = pyramid ? diameter + PYRAMID_GAP_M : BALE_STEP_M,
        dx = Math.sin(h) * step,
        dz = Math.cos(h) * step,
        modelId = BALE_MODELS[rnd() < WHITE_SHARE ? 0 : 1], // mostly white, some green
        idOf = (layer: number, i: number) =>
          layer ? `gen:silage-bale:${key}:${layer}:${i}` : `gen:silage-bale:${key}:${i}`;
      for (let t = 0; t < TRIES; t++) {
        const x = x0 + rnd() * (x1 - x0),
          z = z0 + rnd() * (z1 - z0);
        if (!inside(x, z) || !inside(x + dx * (n - 1), z + dz * (n - 1))) continue;
        const row: BaleRow = { base: [], above: [] };
        for (let layer = 0; layer < (pyramid ? n : 1); layer++)
          for (let i = 0; i < n - layer; i++) {
            // a layer up starts half a step along, over the groove: where it lies on flat ground (placementFeet)
            const along = i + layer / 2;
            (layer ? row.above : row.base).push({
              id: idOf(layer, i),
              kind: 'silage-bale',
              modelId,
              x: x + dx * along,
              z: z + dz * along,
              rotationY: h, // the model's +z along the row, so its axis (x) lies across it: round sides to the neighbours
              scale: 1,
              source: 'procedural',
              restsOn: layer ? [idOf(layer - 1, i), idOf(layer - 1, i + 1)] : undefined,
              rank: 0,
              origin: 'outer',
              ri: -1,
            });
          }
        out.push(row);
        break;
      }
    }
  }
  return out;
}
