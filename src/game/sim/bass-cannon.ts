// The bass cannon (#2136): the bass box on EPA-gänget's gang EPA, manned, fires pure bass on its music's kicks. Each
// kick is a cone of bass out of the speakers that shoves and hurts what stands in it; the loop's first kick, after the
// breath, is the drop, a harder blast that knocks people over and throws a car aside, so a player who knows the music
// can see it coming. Who mans it and when is the crew's (crews-lab.ts); what a blast does to the world is
// bass-cannon-blasts.ts's. The numbers start from the drafted Basbazookan's (docs/plans/hero-battle.md: a 6 m
// cone, 8 HP a pulse, three a second), longer for a box on a car and gentler a kick, as EPA-dunk kicks on every beat:
// stood in the cone, about 51 HP a loop of 6.4 s, out cold in some twelve seconds. Plain data and functions.
import { notesBetween, type Piece } from './sounds/music';

/** One blast's numbers: what it takes off you, and how far it shoves you, your car and the people in it. */
export interface Blast {
  /** taken off you on foot (HP) */
  readonly hp: number;
  /** how far it shoves you on foot at the cone's tip (m) */
  readonly shoveM: number;
  /** what it adds to your car's speed at the tip (m/s) */
  readonly carMs: number;
  /** the damage it does your car (of DMG_MAX's 100) */
  readonly carDmg: number;
  /** people stood within this share of the cone's reach are knocked over (0 to 1) */
  readonly knockShare: number;
  /** the camera's jolt, as a crash of this much damage gives it */
  readonly shake: number;
}

export const BASS_CANNON = {
  /** the cone's reach from the turret (m), and how wide it opens either side of its line (rad) */
  REACH_M: 11,
  HALF_RAD: 0.45,
  /** it fires only with its target this close to its line (rad): the gunner waits for the turret to come round */
  AIM_RAD: 0.3,
  /** someone knocked over flies off this fast (m/s), past the ragdolls' least */
  KNOCK_MS: 7,
  KICK: { hp: 3, shoveM: 0.5, carMs: 1.5, carDmg: 0.5, knockShare: 0.35, shake: 2 } satisfies Blast,
  DROP: { hp: 12, shoveM: 2.2, carMs: 6, carDmg: 3, knockShare: 1, shake: 8 } satisfies Blast,
} as const;

/** The kicks a cannon fires on and a box's beat shows (render/bass-box-beat.ts): their beats within one loop of its
 * piece, in order, and the loop's length (beats). */
export interface KickTrack {
  readonly beats: readonly number[];
  readonly loopBeats: number;
  /** beats a minute, for a cannon whose music isn't playing (sound off) to keep its own beat */
  readonly bpm: number;
  readonly beatsPerBar: number;
}

/** The kick track of `piece`, whose kick is played by `voice`. */
export function kickTrack(piece: Piece, voice: string): KickTrack {
  const loopBeats = piece.loopBars * piece.beatsPerBar;
  return {
    beats: notesBetween(piece, 0, loopBeats)
      .filter(n => n.voice === voice)
      .map(n => n.startBeat),
    loopBeats,
    bpm: piece.bpm,
    beatsPerBar: piece.beatsPerBar,
  };
}

/**
 * Calls `kick` for each kick of `track` in (from, to], beats counted from the piece's start: with its beat, whether it
 * is the loop's first, the drop, and whether it is a bar's first (on its first beat, a kick played a little behind the
 * grid included).
 */
export function eachKick(
  track: KickTrack,
  from: number,
  to: number,
  kick: (beat: number, isDrop: boolean, isBarStart: boolean) => void,
): void {
  const { beats, loopBeats, beatsPerBar } = track;
  for (let repeat = Math.floor(from / loopBeats); repeat * loopBeats <= to; repeat++)
    for (const k of beats) {
      const beat = repeat * loopBeats + k;
      if (beat > from && beat <= to) kick(beat, k < 1, k % beatsPerBar < 1);
    }
}
