// A step that slides along what is in its way: tried straight, then turned a little either way, then more, each turn
// shortened to its share along the way wanted, so a walker blocked by a fence or a wall moves along it rather than
// stopping. Who walks decides what blocks them (a wall, the yard's fence, the edge of the woods); this is only where the
// step lands for each turn. Shared by Skroten's yard (yard-walk.ts), Draugr in the woods (knallen-round.ts) and the
// moose (moose.ts).

type Point = { x: number; z: number };

/** The step's turns, tried in this order (rad): straight, then 0.6 either way, then 1.2. */
export const SLIDE_TURNS = [0, 0.6, -0.6, 1.2, -1.2] as const;

/** Puts `at` where a step of `len` m from (ox, oz) along heading `a` (0 north, −z) lands when turned by `turn`. */
export function slideProbe(at: Point, ox: number, oz: number, a: number, turn: number, len: number) {
  const s = len * Math.cos(turn);
  at.x = ox + Math.sin(a + turn) * s;
  at.z = oz - Math.cos(a + turn) * s;
}
