// Powers (docs/plans/powers.md): a character's own ways of moving, apart from the body that has them. A character is a
// body and points spread over the powers; each move of a power unlocks at a level, and its last only all in. Conny is
// all in on Luft and EPA-lillebror on Fart: their labs are those default builds, and ?lab=powers sets any other.
// Plain data and functions: no DOM, no three.js.
import { type FootInput, type FootMoves, HOP, type HopStep, type PlayerState } from '#game/player';

/** The powers there are: Conny's air, lillebror's speed, and Kaparen's stealth, whose earlier moves come with his lab. */
export const Power = { LUFT: 'luft', FART: 'fart', SMYG: 'smyg' } as const;
export type Power = (typeof Power)[keyof typeof Power];

/** Every move a power can give, named as they're typed and read. */
export const Move = {
  BOOST: 'boost',
  HOVER: 'hover',
  SLAM: 'slam',
  BURST: 'burst',
  WALL_RUN: 'wall-run',
  AFTERIMAGE: 'afterimage',
  INVISIBILITY: 'invisibility',
} as const;
export type Move = (typeof Move)[keyof typeof Move];

export const POWERS = {
  /** the most points one power holds: all in */
  MAX_LEVEL: 10,
  /** the points a character has to place: more than one power holds, so all in still leaves a taste of a second */
  POINTS: 15,
};

/** Each power's moves, with the level each unlocks at, in the order they come. The last comes only all in. */
const POWER_MOVES: Readonly<Record<Power, readonly { move: Move; level: number }[]>> = {
  [Power.LUFT]: [
    { move: Move.BOOST, level: 3 },
    { move: Move.HOVER, level: 6 },
    { move: Move.SLAM, level: POWERS.MAX_LEVEL },
  ],
  [Power.FART]: [
    { move: Move.BURST, level: 3 },
    { move: Move.WALL_RUN, level: 6 },
    { move: Move.AFTERIMAGE, level: POWERS.MAX_LEVEL },
  ],
  // quiet steps and Kaparen's hook come first, with his lab
  [Power.SMYG]: [{ move: Move.INVISIBILITY, level: POWERS.MAX_LEVEL }],
};

/** The points in each power, 0 to MAX_LEVEL. */
export type PowerLevels = Record<Power, number>;

export const noPowers = (): PowerLevels => ({ [Power.LUFT]: 0, [Power.FART]: 0, [Power.SMYG]: 0 });

/** What a `powers=` value gave: the levels, and what in it couldn't be used, to warn about. */
export interface ParsedPowers {
  levels: PowerLevels;
  problems: string[];
}

const isPower = (s: string): s is Power => (Object.values(Power) as string[]).includes(s);

/**
 * Reads `luft:10,fart:5`: a power and its points, comma-separated. A level is cut to 0–MAX_LEVEL; an unknown power or a
 * level that isn't a number is left out, and named in `problems`, as is a sum over POINTS (which still applies, for
 * trying builds the rules wouldn't allow).
 */
export function parsePowers(value: string): ParsedPowers {
  const levels = noPowers(),
    problems: string[] = [];
  for (const part of value.split(',')) {
    const entry = part.trim();
    if (!entry) continue;
    const [name, points] = entry.split(':').map(s => s.trim().toLowerCase());
    const n = Number(points);
    if (!isPower(name)) problems.push(`unknown power "${name}"`);
    else if (!points || !Number.isFinite(n)) problems.push(`"${entry}" needs a number of points`);
    else levels[name] = Math.max(0, Math.min(POWERS.MAX_LEVEL, Math.round(n)));
  }
  const sum = Object.values(levels).reduce((a, n) => a + n, 0);
  if (sum > POWERS.POINTS) problems.push(`${sum} points is more than the ${POWERS.POINTS} a character has`);
  return { levels, problems };
}

/** Whether the levels give `move`. */
export function hasMove(levels: Readonly<PowerLevels>, move: Move): boolean {
  for (const power of Object.values(Power))
    if (POWER_MOVES[power].some(m => m.move === move && levels[power] >= m.level)) return true;
  return false;
}

/**
 * Two or more powers' moves as one, for the loop: each `pace` in turn, multiplied (a burst takes the Jump press, so a
 * later power doesn't also see it), then each `hop` in turn. The hop's numbers are the last power's, which owns the
 * air, and a roof's edge is grabbed only if every power lets it be.
 */
export function combineMoves(list: readonly FootMoves[]): FootMoves {
  const out: HopStep = { ...HOP };
  return {
    pace: (p: PlayerState, dt: number, input: FootInput) => {
      let k = 1;
      for (const m of list) if (m.pace) k *= m.pace(p, dt, input);
      return k;
    },
    hop: (p: PlayerState, dt: number, input: FootInput) => {
      out.grabsEdges = true;
      for (const m of list) {
        const how = m.hop(p, dt, input);
        out.jumpMs = how.jumpMs;
        out.gravityMs2 = how.gravityMs2;
        out.grabsEdges &&= how.grabsEdges;
      }
      return out;
    },
  };
}
