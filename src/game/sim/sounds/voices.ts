// The voice budget (#580, docs/plans/audio.md): how many sounds may play at once, and which one gives way when a new
// one asks to start. A rule over plain data, so it is tested without a browser; the audio player keeps the list of
// what plays and does what this decides.
import { type Mix, PRIORITY_RANK, type Priority } from './patch';

/** How many voices may play at once: a first guess, to be measured on a phone with the engine (#580). */
export const VOICE_BUDGET = { DESKTOP: 16, PHONE: 8 } as const;

/** One playing sound, as the budget sees it. */
export interface VoiceSlot {
  /** which play this is: the player's own number for it */
  readonly id: number;
  /** the sound's id in the library */
  readonly sound: string;
  /** from the patch's mix: a higher tier is kept longer */
  readonly priority: Priority;
  /** a loop that is playing, such as the engine, is kept over a new sound of its own tier; not once it fades out */
  readonly isLoop: boolean;
  /** metres from the listener; 0 for a flat sound */
  readonly distanceM: number;
  /** when it started, in seconds on the audio clock */
  readonly startedS: number;
}

/** A sound asking to start. */
export interface VoiceRequest {
  sound: string;
  mix: Pick<Mix, 'maxVoices' | 'cooldownS' | 'priority'> & Partial<Pick<Mix, 'positional' | 'maxM'>>;
  /** now, in seconds on the audio clock */
  nowS: number;
  /** when this sound last started, if it has */
  lastStartedS?: number;
  /** metres from the listener; 0, or left out, for a flat sound */
  distanceM?: number;
  /** a loop, such as the engine: among sounds of one tier it takes a one-shot's voice; left out, a one-shot */
  isLoop?: boolean;
}

/** Whether the sound may start, and the ids of the playing voices that stop to make room for it. */
export interface Admission {
  admitted: boolean;
  stop: number[];
}

const REFUSED: Admission = { admitted: false, stop: [] };

// below every tier for a priority that isn't one, which only a patch that skipped checkPatch can carry (an old saved
// sound in the studio): it gives way to everything, rather than comparing as NaN and never giving way
const rankOf = (priority: string) => (Object.hasOwn(PRIORITY_RANK, priority) ? PRIORITY_RANK[priority as Priority] : 0);

/**
 * Decides whether a sound may start among `playing`, with room for `budget` voices in all:
 * - inside its own cooldown it doesn't start, nor a sound placed farther away than its mix's `maxM`, which nobody
 *   would hear but which would take a voice from one they would;
 * - with as many of its own playing as its mix allows, the oldest of them stops for it, one fading out before one
 *   that still plays;
 * - with the budget full, the voice with the lowest priority stops. Among equals a one-shot goes before a loop, then
 *   the most distant, then the oldest; a loop that plays never gives way to a new sound of its own tier, since a loop
 *   cut off is a gap everyone hears and asks again, where a one-shot refused is simply not heard. The new sound
 *   counts among them: when it is the one that would go, it doesn't start, and nothing stops. So a new loop takes a
 *   one-shot's voice of its tier wherever the two are, and a new one-shot never takes a loop's.
 */
export function admit(playing: readonly VoiceSlot[], request: VoiceRequest, budget: number): Admission {
  const { sound, mix, nowS, lastStartedS, distanceM = 0, isLoop = false } = request;
  if (budget < 1) return REFUSED;
  if (lastStartedS !== undefined && nowS - lastStartedS < (mix.cooldownS ?? 0)) return REFUSED;
  if (mix.positional && mix.maxM !== undefined && distanceM > mix.maxM) return REFUSED;

  const stop: number[] = [];
  const oldestFirst = (a: VoiceSlot, b: VoiceSlot) => a.startedS - b.startedS || a.id - b.id;
  // a fading one first (the player counts a loop told to stop as a one-shot), so a siren winding down gives way before
  // one still sounding, which would only ask again and wind up anew
  const own = playing
    .filter(v => v.sound === sound)
    .sort((a, b) => Number(a.isLoop) - Number(b.isLoop) || oldestFirst(a, b));
  for (let i = 0; own.length - i >= mix.maxVoices; i++) stop.push(own[i].id);

  const rest = playing.filter(v => !stop.includes(v.id));
  // most ready to go first: the lowest priority, then a one-shot before a loop, then the farthest away, then the oldest
  const rank = rankOf(mix.priority);
  rest.sort(
    (a, b) =>
      rankOf(a.priority) - rankOf(b.priority) ||
      Number(a.isLoop) - Number(b.isLoop) ||
      b.distanceM - a.distanceM ||
      oldestFirst(a, b),
  );
  for (let i = 0; rest.length - i >= budget; i++) {
    const victim = rest[i];
    const victimRank = rankOf(victim.priority);
    // a playing loop on a tier always keeps its voice against a new sound of that tier, however far away it is: right
    // while the loops sharing a tier are few and near. Today they are the car you drive's own-action loops, which all
    // play at one spot, and the wading loop on world (wheels.ts). Other cars' engines (#1417) must keep to the nearest
    // few when they join a tier. A test pins it
    const newGoesFirst =
      rank < victimRank || (rank === victimRank && (victim.isLoop || (!isLoop && distanceM > victim.distanceM)));
    if (newGoesFirst) return REFUSED;
    stop.push(victim.id);
  }
  return { admitted: true, stop };
}
