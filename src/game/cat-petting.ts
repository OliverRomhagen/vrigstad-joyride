// Petting a cat, played out (#2670): you crouch, the cat comes the last bit to you, you hold out a treat if you have one,
// reach, and the pet lands: a stroke down its back, a scratch behind its ears, or, your own cat, a hug; or it swipes at
// your hand, or bolts. What happens is rolled when you press E, as before; its toast, the treat and the rest happen
// when your hand gets there, the beat. Moving calls it off, as it does an emote; before the beat nothing has happened.
// Plain data and functions, as cat-wand.ts: cats.ts moves the cat, render/ draws you and it.
import type { Cat } from './cats';

/** What your hand does once it gets to the cat. Kebab-case: what multiplayer would send, beside an emote's id. */
export const PetMove = {
  STROKE: 'stroke', // down its back from the head, two or three times; it leans into it
  HEAD_SCRATCH: 'head-scratch', // behind its ears; it tilts its head into your fingers
  HUG: 'hug', // your own cat only: picked up, held to your chest, and put down again
  SWIPED: 'swiped', // it swipes at your hand, which jerks back
  BOLTED: 'bolted', // it runs off from under your hand
} as const;
export type PetMove = (typeof PetMove)[keyof typeof PetMove];

/** The good pets, in the order the roll picks from; the hug last, so a stray, which rolls from all but the last, never gets it. */
export const GOOD_PETS = [PetMove.STROKE, PetMove.HEAD_SCRATCH, PetMove.HUG] as const;

/** How long each move lasts after the beat (s). */
export const PET_MOVE_S: Record<PetMove, number> = {
  [PetMove.STROKE]: 2.1, // three strokes of STROKE_S (render/petting.ts), and the hand lifted off
  [PetMove.HEAD_SCRATCH]: 1.8,
  [PetMove.HUG]: 2.8, // lifted, held, put down
  [PetMove.SWIPED]: 1.4, // three swats (render/cat-pose.ts), and a stare
  [PetMove.BOLTED]: 0.6,
};
export const PET_REACH_S = 0.45, // from crouched to your hand on the cat: the beat comes at its end
  PET_TREAT_LEAD_S = 0.8; // with a treat, you hold it out this long first
/** the cat comes to this far from your feet (m) before you reach: under your hand, down on your haunches, the elbow bent */
export const PET_SPOT_M = 0.4;
export const PET_COME_MS = 0.9, // walking there (m/s)
  PET_COME_SLACK_M = 0.05, // close enough to the spot (m)
  PET_COME_MOST_S = 1.5; // one held up on the way (a fence, a wall) is reached for after this long anyway (s)
/** you and the cat further apart than this calls it off (m): a respawn, or the cat moved */
export const PET_LEAVE_M = 3;

/** You petting a cat, from E until its move is over. */
export interface Petting {
  cat: Cat;
  move: PetMove;
  /** you have a treat to hold out first; it is taken at the beat */
  treat: boolean;
  /** the cat has come to you: until then `t` waits */
  came: boolean;
  /** where it stood once it came, and its heading (m, rad): where your hand goes, though it bolts off from under it */
  x: number;
  z: number;
  h: number;
  /** how long you have waited for it to come (s) */
  waitS: number;
  /** since it came (s): the treat, the reach, then the move */
  t: number;
  /** the beat has passed: its toast shown, its effects on the cat applied */
  landed: boolean;
  /** what the beat says, and for how long (s) */
  line: string;
  lineS: number;
  /** a good pet or a swipe: how long the cat sits after (s); a bolt: how long it runs (s) */
  afterS: number;
  /** the cat's `nope` before E, put back if it is called off before the beat */
  nopeBefore: number;
}

/** When the beat comes, from when the cat came (s). */
export const petBeatS = (p: Pick<Petting, 'treat'>) => (p.treat ? PET_TREAT_LEAD_S : 0) + PET_REACH_S;

/** How far into its move the pet is (s): below 0 before the beat, while you hold out the treat and reach. */
export const petMoveS = (p: Pick<Petting, 'treat' | 't'>) => p.t - petBeatS(p);

/** Whether the pet is over: its move has played out. */
export const petOver = (p: Pick<Petting, 'treat' | 't' | 'move'>) => petMoveS(p) >= PET_MOVE_S[p.move];
