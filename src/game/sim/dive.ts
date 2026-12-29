// Diving off Slättsjön's tower (#2603): a jump off one of its platforms is a dive. In the air the stick somersaults you
// forward or back and twists you about your length, holding Jump tucks you (you spin twice as fast), and where you hit
// the water decides the score: rotations, the platform's height and how straight you went in. More than 45° off is a
// magplask; still tucked, a bomben. Plain data and functions: the loop steps a dive and draws it, dive-run.ts keeps
// the bests and says the score.

/** The tower's two platforms you dive from, named for their records (`dive.top`, `dive.low`). */
export const DiveLevel = { TOP: 'top', LOW: 'low' } as const;
export type DiveLevel = (typeof DiveLevel)[keyof typeof DiveLevel];

/** How a dive went in: straight enough to score, flat (a magplask), or tucked (a bomben). */
export const DiveKind = { CLEAN: 'clean', MAGPLASK: 'magplask', BOMB: 'bomben' } as const;
export type DiveKind = (typeof DiveKind)[keyof typeof DiveKind];

/** The dive's numbers (starting values, for a playtest to tune). */
export const DIVE = {
  /** somersaults a second with the stick held forward or back, straight and tucked */
  SOMERSAULT_TPS: 1.1,
  SOMERSAULT_TUCKED_TPS: 2.2,
  /** twists a second with the stick held to a side */
  TWIST_TPS: 1.5,
  /** how fast a spin follows the stick (s, a time constant): it winds up and settles in about a third of a second */
  SPIN_UP_S: 0.12,
  /** a diver's push out at take-off, along the way you face (m/s), on top of the run-up: clear of the boards' edge */
  TAKE_OFF_PUSH_MS: 1,
  /** more than this off upright or head-down (degrees) is a magplask, which scores at most MAGPLASK_MAX */
  MAGPLASK_DEG: 45,
  MAGPLASK_MAX: 2,
  /** a platform this high over the water or higher is the top (m): the top is 3 m, the low one 1.2 m */
  TOP_FROM_M: 2,
} as const;

/**
 * A dive under way: on (`active`) from take-off until the water, `fromM` m over it at take-off, the somersault (`pitch`,
 * + forward) and twist (+ to the right) so far (rad) and their rates (rad/s), whether you're tucked, and the speed you
 * carry over the ground from take-off (m/s, x east, z south).
 */
export interface DiveState {
  active: boolean;
  fromM: number;
  pitch: number;
  twist: number;
  pitchRate: number;
  twistRate: number;
  tucked: boolean;
  vx: number;
  vz: number;
}

/** What hitting the water scored: the halves of somersaults and twists, how far off straight (°), and three judges. */
export interface DiveResult {
  kind: DiveKind;
  score: number;
  judges: [number, number, number];
  halfSomersaults: number;
  halfTwists: number;
  offDeg: number;
}

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
const half = (x: number) => Math.round(x * 2) / 2;
const clamp10 = (x: number) => Math.min(10, Math.max(0, x));

export const newDive = (): DiveState => ({
  active: false,
  fromM: 0,
  pitch: 0,
  twist: 0,
  pitchRate: 0,
  twistRate: 0,
  tucked: false,
  vx: 0,
  vz: 0,
});

/** Which platform a take-off `fromM` m over the water is. */
export const levelOf = (fromM: number): DiveLevel => (fromM >= DIVE.TOP_FROM_M ? DiveLevel.TOP : DiveLevel.LOW);

/** Starts a dive `fromM` m over the water, facing `heading` (rad, 0 north) and moving at `speedMs` that way. */
export function takeOff(s: DiveState, fromM: number, heading: number, speedMs: number) {
  const out = speedMs + DIVE.TAKE_OFF_PUSH_MS;
  s.active = true;
  s.fromM = fromM;
  s.pitch = s.twist = s.pitchRate = s.twistRate = 0;
  s.tucked = false;
  s.vx = Math.sin(heading) * out;
  s.vz = -Math.cos(heading) * out;
}

/**
 * One step in the air: `forward` (-1 to 1, the stick or W/S) somersaults, `right` (A/D) twists, `tuck` curls you up.
 * Each rate follows its target exponentially, and the angle is its exact integral over the step, so a step of 1/30 s
 * turns you as far as two of 1/60 s.
 */
export function spin(s: DiveState, forward: number, right: number, tuck: boolean, dt: number) {
  s.tucked = tuck;
  const k = Math.exp(-dt / DIVE.SPIN_UP_S),
    toPitch = forward * (tuck ? DIVE.SOMERSAULT_TUCKED_TPS : DIVE.SOMERSAULT_TPS) * TAU,
    toTwist = right * DIVE.TWIST_TPS * TAU;
  s.pitch += toPitch * dt + (s.pitchRate - toPitch) * DIVE.SPIN_UP_S * (1 - k);
  s.pitchRate = toPitch + (s.pitchRate - toPitch) * k;
  s.twist += toTwist * dt + (s.twistRate - toTwist) * DIVE.SPIN_UP_S * (1 - k);
  s.twistRate = toTwist + (s.twistRate - toTwist) * k;
}

/**
 * The dive as it hits the water, and ends. A twist turns you about your own length, so only the somersault puts you
 * off straight: the nearest half somersault is what you did, and the rest is how far off. Difficulty is 2 + 1.5 a half
 * somersault + 1 a half twist (at most 10), times the height (0.7 + 0.1 a metre), times how straight (from 1 upright
 * down to 0.4 at 45° off); a magplask gets a fifth of the difficulty at most 2, and a bomben none here, as its score is
 * the bathers it soaks. The judges give the score and half a point either side of it, or all three the same, by `roll`.
 */
export function score(s: DiveState, roll: () => number): DiveResult {
  s.active = false;
  const halfSomersaults = Math.round(Math.abs(s.pitch) / Math.PI),
    halfTwists = Math.round(Math.abs(s.twist) / Math.PI),
    offDeg = Math.abs(Math.abs(s.pitch) - halfSomersaults * Math.PI) * DEG,
    hard = Math.min(10, 2 + 1.5 * halfSomersaults + halfTwists) * (0.7 + 0.1 * s.fromM),
    kind = s.tucked ? DiveKind.BOMB : offDeg > DIVE.MAGPLASK_DEG ? DiveKind.MAGPLASK : DiveKind.CLEAN,
    points =
      kind === DiveKind.BOMB
        ? 0
        : kind === DiveKind.MAGPLASK
          ? Math.min(DIVE.MAGPLASK_MAX, half(hard * 0.2))
          : clamp10(half(hard * (0.4 + 0.6 * (1 - offDeg / DIVE.MAGPLASK_DEG)))),
    spread = points <= 0 || points >= 10 || roll() < 0.5 ? 0 : 0.5,
    low = roll() < 0.5,
    judges: [number, number, number] = [points - spread, points, points + spread];
  if (low) judges.reverse();
  return { kind, score: points, judges, halfSomersaults, halfTwists, offDeg };
}
