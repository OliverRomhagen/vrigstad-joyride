// Utility poles along the country roads and lanes (#305): wooden poles on one side, about every 50 m, with wires from
// each to the next. Pure: no three.js.
import { RoadClass } from '#world/data';
import { hash01 } from '#world/random';
import { nodeKey } from '#world/roads';
import type { FurniturePlacement, Placer } from './placer';

// Artistic values, not a survey
/** spacing of the poles along a road (m) */
const POLE_SPACING_M = 50;
/** a pole that can't stand at its spot moves along the road by the first of these that works (m) */
const POLE_SHIFTS_M = [0, 5, -5, 10, -10, 15, -15];
/** a pole's near side stands this far past the carriageway's edge, or past the sidewalk's outer edge (m) */
const POLE_EDGE_M = 2.5;
const POLE_PAST_SIDEWALK_M = 1;
/** a road shorter than this gets no line (m): two poles and a wire by a yard lead nowhere */
const LINE_MIN_M = 150;
/** a wire reaches at most this many poles on, so over one missing pole; past that the line ends, and starts again at the next pole */
const SPAN_MAX_POLES = 2;
/** a wire is tested this often along its span (m) for a building within this of it (m), which it must not hang over */
const WIRE_STEP_M = 2;
const WIRE_CLEAR_M = 1;
const POLE_ID = 'gen:utility-pole:';

/** One piece of a road in a line, `reversed` when the line runs against the way it was drawn in. */
interface LinePiece {
  ri: number;
  reversed: boolean;
}

/** The outer roads up to a street's class, each joined with the pieces that carry straight on from it, so a line runs on where OSM splits a road. */
function poleLines(placer: Placer): LinePiece[][] {
  const { lines } = placer.input.roads;
  const free = new Set(
    lines.flatMap((r, ri) =>
      placer.contexts[ri] === 'outer' && r.c <= RoadClass.STREET && r.p.length > 1 ? [ri] : [],
    ),
  );
  const startOf = (ri: number) => nodeKey(lines[ri].p[0]);
  const endOf = (ri: number) => nodeKey(lines[ri].p[lines[ri].p.length - 1]);
  /** the pieces that follow on from `from`'s far end, in order */
  const onwards = (from: LinePiece) => {
    const out: LinePiece[] = [];
    for (let at = from; ; ) {
      const node = at.reversed ? startOf(at.ri) : endOf(at.ri);
      const next = [...placer.sameStreet[at.ri]].find(
        ri => free.has(ri) && (startOf(ri) === node || endOf(ri) === node),
      );
      if (next === undefined) return out;
      free.delete(next);
      at = { ri: next, reversed: startOf(next) !== node };
      out.push(at);
    }
  };
  const out: LinePiece[][] = [];
  for (const ri of free) {
    free.delete(ri);
    const after = onwards({ ri, reversed: false });
    const before = onwards({ ri, reversed: true });
    out.push([...before.reverse().map(p => ({ ri: p.ri, reversed: !p.reversed })), { ri, reversed: false }, ...after]);
  }
  return out;
}

/** Whether a wire from a to b would hang over a building. */
function overBuilding(placer: Placer, a: { x: number; z: number }, b: { x: number; z: number }) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / WIRE_STEP_M);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (placer.input.buildings.collide({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, WIRE_CLEAR_M))
      return true;
  }
  return false;
}

/** Places the poles, one line at a time, all on the same side of the road. */
export function placePoles(placer: Placer) {
  for (const line of poleLines(placer)) {
    const lengths = line.map(({ ri }) => placer.arcLengthsByRoad[ri].at(-1)!);
    const total = lengths.reduce((a, b) => a + b, 0);
    if (total < LINE_MIN_M) continue;
    const key = placer.roadKeys[line[0].ri];
    const lineSide = hash01(key, 'pole side') < 0.5 ? -1 : 1;
    let last: { n: number; x: number; z: number } | null = null;
    const tryAt = (n: number, alongLineM: number) => {
      let alongM = alongLineM;
      let k = 0;
      while (k < line.length - 1 && alongM > lengths[k]) alongM -= lengths[k++];
      const { ri, reversed } = line[k];
      const side = reversed ? (-lineSide as -1 | 1) : lineSide;
      const c = placer.roadside({
        kind: 'utility-pole',
        ri,
        side,
        alongM: reversed ? lengths[k] - alongM : alongM,
        offsetM: placer.seatOffset(ri, side, 'utility-pole', POLE_EDGE_M, POLE_PAST_SIDEWALK_M),
        id: `${POLE_ID}${key}:${n}`,
        origin: 'outer',
        maxJitterRad: 0,
      });
      if (!c || (last && n - last.n <= SPAN_MAX_POLES && overBuilding(placer, last, c)) || !placer.tryPlace(c))
        return false;
      last = { n, x: c.x, z: c.z };
      return true;
    };
    for (let n = 0; (n + 0.5) * POLE_SPACING_M < total; n++)
      POLE_SHIFTS_M.some(shift => tryAt(n, Math.min(total, (n + 0.5) * POLE_SPACING_M + shift)));
  }
}

/**
 * The pairs of poles that wires hang between: each pole and the next one still standing in its line. Read from the
 * poles' ids, so an override that moves or removes a pole takes the wires with it; a pole an override adds has none.
 */
export function wireSpans(placements: readonly FurniturePlacement[]): [FurniturePlacement, FurniturePlacement][] {
  const byLine = new Map<string, { n: number; pole: FurniturePlacement }[]>();
  for (const pole of placements) {
    if (!pole.id.startsWith(POLE_ID)) continue;
    const cut = pole.id.lastIndexOf(':');
    const line = pole.id.slice(0, cut);
    byLine.set(line, [...(byLine.get(line) ?? []), { n: Number(pole.id.slice(cut + 1)), pole }]);
  }
  return [...byLine.values()].flatMap(line => {
    line.sort((a, b) => a.n - b.n);
    return line
      .slice(1)
      .flatMap((to, i): [FurniturePlacement, FurniturePlacement][] =>
        to.n - line[i].n <= SPAN_MAX_POLES ? [[line[i].pole, to.pole]] : [],
      );
  });
}
