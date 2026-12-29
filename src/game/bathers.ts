// Slättsjöbadet's bathers (#2602): where they go, what they wear and how many come at each hour. The crowd
// (pedestrians.ts) brings them, as people of its own who stand at their spot rather than walk the paths, and they get out
// of a car's way, are knocked over and talk as anyone does. Plain data and functions: no three.js, no DOM.
import { landmarkPoint } from '#world/landmarks';
import { BATHING_JETTY, COURT } from '#world/slattsjon';
import { type Look, SKIN } from './appearance-colours';
import { crowdAt, SLATTSJON_CROWD } from './crowd-hours';

/** What a bather does at their spot. */
export const BatherKind = { WADING: 'wading', TOWEL: 'towel', JETTY: 'jetty', COURT: 'court' } as const;
export type BatherKind = (typeof BatherKind)[keyof typeof BatherKind];

/**
 * Where one bather goes: the place (m) and the way they face (rad, 0 north, clockwise), what they do there, whether it
 * is a child's, and, on a towel, whether they lie on their front, their head the way they face, or on their back, their
 * head behind them. A towel's spot is where their feet are.
 */
export interface BatherSpot {
  x: number;
  z: number;
  h: number;
  kind: BatherKind;
  child?: boolean;
  front?: boolean;
}

/** A bather's spot (an index in BATHER_SPOTS), and their towel's colour on a towel. */
export interface Bathe {
  spot: number;
  towel?: string;
}

const facing = (from: { x: number; z: number }, to: { x: number; z: number }) =>
  Math.atan2(to.x - from.x, -(to.z - from.z));
/** at (u, v) in the bathing jetty's frame, facing (fu, fv) */
const inPool = (u: number, v: number, fu: number, fv: number, child?: boolean): BatherSpot => {
  const at = landmarkPoint(BATHING_JETTY, u, v);
  return { ...at, h: facing(at, landmarkPoint(BATHING_JETTY, fu, fv)), kind: BatherKind.WADING, child };
};
const onCourt = (u: number): BatherSpot => {
  const at = landmarkPoint(COURT, u, 0);
  return { ...at, h: facing(at, landmarkPoint(COURT, -u, 0)), kind: BatherKind.COURT };
};
// feet at (x, z) on the sand, a little up from the water, the head up the beach where it's drier
const onTowel = (x: number, z: number, toX: number, toZ: number, front: boolean): BatherSpot => ({
  x,
  z,
  h: facing({ x, z }, { x: toX, z: toZ }),
  kind: BatherKind.TOWEL,
  front,
});

/**
 * The spots, in the order they fill: the first n are taken when n bathers are wanted, so most are always in the pool
 * the bathing jetty closes off, where the water is knee to waist deep (shallows in world/slattsjon.ts), and the
 * children nearest the sand. Two face each other in the pool, a child and an adult, as if talking; one stands on the
 * jetty's arm looking over the pool; two play volleyball across the court's net. Nobody goes onto the diving jetty,
 * whose head and ladders are the divers' (#2603).
 */
export const BATHER_SPOTS: readonly BatherSpot[] = [
  inPool(-7, 8.5, -9, 8),
  onTowel(-584.8, -931.4, -584.3, -932.8, false), // on their back, facing the sky, feet to the water
  inPool(-12, 5.5, -13.5, 6, true),
  onCourt(-4.5),
  onCourt(4.5),
  inPool(-9, 8, -7, 8.5),
  inPool(-13.5, 6, -12, 5.5, true),
  { ...inPool(-10, 11, -10, 6), kind: BatherKind.JETTY }, // on the arm's planks
  onTowel(-577.9, -927.5, -578.6, -925.8, true), // on their front, head up the beach
  inPool(-4, 8.8, -4, 12),
  inPool(-5, 6, -4, 8.8, true),
  inPool(-15, 8.5, -15, 3),
];

/** the most bathers at once: one at each spot */
export const BATHERS_MAX = BATHER_SPOTS.length;

/** How many bathers are wanted at `hour` (0 to 24): SLATTSJON_CROWD's share of BATHERS_MAX. */
export const bathersAt = (hour: number) => Math.round(BATHERS_MAX * crowdAt(SLATTSJON_CROWD, hour));

// plain, strong colours that read at a distance against the sand and the water
const SWIMWEAR = ['#1f4fa3', '#c8322b', '#1d1d1f', '#2e8b57', '#e0a21b', '#d65a8c', '#1a8fa0'];
const TOWELS = ['#e8c547', '#d9534f', '#3b7dd8', '#f2f2ea', '#58a663', '#e2793a'];

/**
 * A bather's look, rolled with `roll`: trunks, bare above them (the shirt is the skin's colour), or a swimsuit in one
 * colour, as drawn by render/person-body.ts's SWIMMER; and their hair, from `hair`.
 */
export function batherLook(roll: () => number, hair: readonly string[]): Look {
  const suit = SWIMWEAR[Math.floor(roll() * SWIMWEAR.length)],
    trunks = roll() < 0.5;
  return { shirt: trunks ? SKIN : suit, pants: suit, hair: hair[Math.floor(roll() * hair.length)] };
}

/** A towel's colour, rolled with `roll`. */
export const towelColour = (roll: () => number) => TOWELS[Math.floor(roll() * TOWELS.length)];
