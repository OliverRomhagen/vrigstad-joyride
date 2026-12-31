// Who is saying what just now (#213): each spoken line, its speaker and how long it stays. The rules say a line here;
// the speech bubbles (speech-bubbles.ts) draw what is being said each frame, and a screen reader hears each line as it
// is said. A later Dialogue tab (#439) and the other players in a room would read the same sayings. Plain data: a
// speaker is named by its kind and id, never held as an object, so a saying copies to a worker or over the network.
import type { Line } from '#game/dialogue/lines';
import { toastSecs } from './toast-secs';

/** What kind of thing is speaking, which says where to find it in the world. */
export const SpeakerKind = {
  /** someone in the crowd (pedestrians.ts), by their Npc id */
  PEDESTRIAN: 'pedestrian',
  /** Pastorn outside the church (pastorn.ts): there is one, id 0 */
  PASTORN: 'pastorn',
} as const;
export type SpeakerKind = (typeof SpeakerKind)[keyof typeof SpeakerKind];

/** Who says a line: a kind, and the id of one of that kind. */
export interface Speaker {
  readonly kind: SpeakerKind;
  readonly id: number;
}

/** One line being said. */
export interface Saying {
  readonly speaker: Speaker;
  readonly line: Line;
  /** seconds it has been said for */
  t: number;
  /** seconds it stays: long enough to read */
  readonly forS: number;
  /** said to you, as an answer when you talked to them, rather than unasked as you passed */
  readonly asked: boolean;
}

/** How a line is said: both optional. */
export interface SayHow {
  /** seconds it stays, rather than as long as it takes to read */
  readonly secs?: number;
  /** an answer to you (Saying's `asked`) */
  readonly asked?: boolean;
}

/** the most lines said at once: a new one past it takes the place of the one said longest ago */
export const SAYINGS_MAX = 6;

/** What Speech tells the rest of the game. */
export interface SpeechDeps {
  /** a line has just been said: for a screen reader, which hears it once */
  said?(s: Saying): void;
}

/** The lines being said now, oldest first. */
export class Speech {
  /** what is being said, oldest first: read, never written, by what draws it */
  readonly now: Saying[] = [];
  private readonly g: SpeechDeps;

  constructor(g: SpeechDeps = {}) {
    this.g = g;
  }

  /** `speaker` says `line`, as long as it takes to read unless `how` says; a speaker says one line at a time, so it replaces theirs.
   * Past SAYINGS_MAX it takes the place of the oldest line said unasked, so a passer-by never wipes out what someone you
   * are talking to just said; of the oldest of all only when every line is an answer to you. */
  say(speaker: Speaker, line: Line, how: SayHow = {}): Saying {
    this.hush(speaker.kind, speaker.id);
    if (this.now.length >= SAYINGS_MAX) {
      const unasked = this.now.findIndex(s => !s.asked);
      this.now.splice(unasked < 0 ? 0 : unasked, 1);
    }
    const s: Saying = { speaker, line, t: 0, forS: how.secs ?? toastSecs(line.sv), asked: how.asked ?? false };
    this.now.push(s);
    this.g.said?.(s);
    return s;
  }

  /** What the speaker of this kind and id is saying now, or null. */
  saying(kind: SpeakerKind, id: number): Saying | null {
    const i = this.indexOf(kind, id);
    return i < 0 ? null : this.now[i]!;
  }

  /** The speaker of this kind and id stops: gone from the crowd, or knocked over mid-sentence. Kind and id, not a
   * Speaker, so a rule that hushes every step makes nothing to do it. */
  hush(kind: SpeakerKind, id: number) {
    const i = this.indexOf(kind, id);
    if (i >= 0) this.now.splice(i, 1);
  }

  private indexOf(kind: SpeakerKind, id: number) {
    for (let i = 0; i < this.now.length; i++) {
      const sp = this.now[i]!.speaker;
      if (sp.kind === kind && sp.id === id) return i;
    }
    return -1;
  }

  /** Each step of the game: a line said for its time is over. */
  step(dt: number) {
    for (let i = this.now.length - 1; i >= 0; i--) {
      const s = this.now[i]!;
      s.t += dt;
      if (s.t >= s.forS) this.now.splice(i, 1);
    }
  }
}
