// Emotes (#296): short animations the player plays on foot. A fixed list, so multiplayer can later send just the id.
// No three.js or DOM here; how each one looks is src/game/render/player-pose.ts.
import { choice, command } from './command-args';
import { type Commands, refuse } from './commands';

/** Every emote's id: the word typed after `emote` in the console, and what multiplayer will send. */
export const EmoteId = {
  DANCE: 'dance',
  KISS: 'kiss',
  FINGER: 'finger',
  TWERK: 'twerk',
  WAVE: 'wave',
  SHRUG: 'shrug',
  GRODORNA: 'grodorna',
  SIT: 'sit',
} as const;
export type EmoteId = (typeof EmoteId)[keyof typeof EmoteId];

/** Every emote. `secs` is how long it plays; 0 loops until you move. */
export const EMOTES = [
  { id: EmoteId.DANCE, label: 'Dance', secs: 0 },
  { id: EmoteId.KISS, label: 'Blow a kiss', secs: 1.6 },
  { id: EmoteId.FINGER, label: 'The finger', secs: 2.5 },
  { id: EmoteId.TWERK, label: 'Twerk', secs: 0 },
  { id: EmoteId.WAVE, label: 'Wave', secs: 2 },
  { id: EmoteId.SHRUG, label: 'Shrug', secs: 1.2 },
  { id: EmoteId.GRODORNA, label: 'Små grodorna', secs: 0 },
  { id: EmoteId.SIT, label: 'Sit down', secs: 0 },
] as const;

/** Why an emote can't start, by name (`outcome.code`), beside the sentence shown. */
export const EMOTE_REFUSAL = {
  IN_CAR: 'in-car',
  INDOORS: 'indoors',
  IN_WATER: 'in-water',
  NOT_NOW: 'not-now',
} as const;
export interface EmoteRefusal {
  code: (typeof EMOTE_REFUSAL)[keyof typeof EMOTE_REFUSAL];
  text: string;
}

/** The emote playing, if any: which one and for how long (s). */
export interface Emoting {
  emote: { id: EmoteId; t: number } | null;
}

/** How long an emote plays (s); 0 loops until you move. */
export const emoteSecs = (id: EmoteId) => SECS[id];
const SECS = Object.fromEntries(EMOTES.map(e => [e.id, e.secs])) as Record<EmoteId, number>; // built once: read every frame

export function startEmote(p: Emoting, id: EmoteId) {
  p.emote = { id, t: 0 };
}

/** One frame. `stop` while something ends it: moving, jumping, a car, a safehouse, Gripen!. */
export function stepEmote(p: Emoting, dt: number, stop: boolean) {
  const e = p.emote;
  if (!e) return;
  e.t += dt;
  const secs = emoteSecs(e.id);
  if (stop || (secs > 0 && e.t >= secs)) p.emote = null;
}

/** The console's `emote <name>`: `emote dance`, `emote kiss`, … Tab completes the name. `player` access, so it stays open to
 *  everyone once the console opens outside dev mode. `whyCant` says why you can't emote now, or null. */
export function registerEmoteCommand(
  commands: Pick<Commands, 'register'>,
  p: Emoting,
  whyCant: () => EmoteRefusal | null,
) {
  commands.register(
    'emote',
    command({
      help: 'play an emote on foot; moving or E stops it',
      details: EMOTES.map(e => `${e.id}: ${e.label}`).join('\n'),
      examples: ['emote dance', 'emote grodorna'],
      access: 'player',
      args: [
        choice(
          'emote',
          EMOTES.map(e => e.id),
        ),
      ],
      run: ({ emote }) => {
        const no = whyCant();
        if (no) return refuse(no.code, no.text);
        startEmote(p, emote);
        return `${EMOTES.find(e => e.id === emote)!.label}.`;
      },
    }),
  );
}
