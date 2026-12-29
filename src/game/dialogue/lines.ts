// What people in the game say, as data (#438): each line has an id that names it and its Swedish text, the source
// language, without speech marks, which whatever shows it adds (the speech bubble, a toast). A pool is the lines one
// speaker picks from in one situation. Plain data and functions: no DOM, no three.js.

/** One spoken line. */
export interface Line {
  /** names it among every line in the game, kebab-case with dots between levels: `pedestrian.chat.windy` */
  readonly id: string;
  /** what is said, in Swedish, without speech marks */
  readonly sv: string;
}

/** A line picked from `pool` with `roll`, a stream of 0 … 1, so the pick is seeded as the rest of the game is. */
export const pickLine = (roll: () => number, pool: readonly Line[]): Line =>
  pool[Math.min(pool.length - 1, Math.floor(roll() * pool.length))]!;

/** A line as a toast shows it: in Swedish speech marks, as the lines in the game's code were written. */
export const quoted = (line: Line) => '”' + line.sv + '”';
