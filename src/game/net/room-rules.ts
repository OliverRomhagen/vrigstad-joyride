// Multiplayer prototype (lab: multiplayer): the rules the host sets for a room, sent to every guest. The first of them
// says what other players' toy guns do to your RC toys (lab rc, #703); a friendly-fire setting and the rest of a
// match's settings join it here. The host sets them from the menu's Friends tab, the console (`room`) or the address
// (`?toy-hits=`).
// No three.js or DOM here.

import { choice, command, group, optional } from '#game/command-args';
import type { Commands } from '#game/commands';
import { refuse } from '#game/commands';

/** What a hit from another player's toy gun does to your toys. */
export const ToyHits = {
  /** its ammo's every effect lands: pang wears a plane down until it is shot down */
  DAMAGE: 'damage',
  /** only the paint and the knocks land: no toy is worn or shot down */
  PAINT: 'paint',
} as const;
export type ToyHits = (typeof ToyHits)[keyof typeof ToyHits];

/** A room's rules: the host's, which every guest follows. */
export interface RoomRules {
  toyHits: ToyHits;
}

/** The rules of a room nobody changed. */
export const DEFAULT_ROOM_RULES: Readonly<RoomRules> = { toyHits: ToyHits.DAMAGE };

/** The address's parameter that sets the toy-hits rule of a room this player hosts. */
export const TOY_HITS_PARAM = 'toy-hits';

const TOY_HITS: readonly string[] = Object.values(ToyHits);

/** Whether `r`, from a peer, is a whole set of rules. */
export const isRoomRules = (r: unknown): r is RoomRules =>
  !!r && typeof r === 'object' && TOY_HITS.includes((r as RoomRules).toyHits);

/** The rules the address asks for, the defaults for whatever it doesn't name or names wrong. */
export function rulesFromUrl(query: { get(name: string): string | null }): RoomRules {
  const hits = query.get(TOY_HITS_PARAM);
  return { ...DEFAULT_ROOM_RULES, ...(hits && TOY_HITS.includes(hits) ? { toyHits: hits as ToyHits } : {}) };
}

/** A room's rules as the console reaches them. */
export interface RuleBook {
  /** whether this player hosts the room, and so may change its rules */
  readonly hosting: boolean;
  /** the rules the room plays by now: the host's */
  readonly rules: Readonly<RoomRules>;
  /** sets the rules, as the host, and sends them to every guest */
  setRules(r: RoomRules): void;
}

/**
 * Sets the room's toy-hits rule to `rule`, as its host: the console's `room toy-hits` and the menu's switch both do it
 * here. False, and nothing set, for a guest: the host's word is the room's.
 */
export function setToyHits(book: RuleBook, rule: ToyHits): boolean {
  if (!book.hosting) return false;
  book.setRules({ ...book.rules, toyHits: rule });
  return true;
}

/** Why `room` didn't change a rule, by name (`outcome.code`). */
const ROOM_REFUSAL = {
  NOT_HOST: 'not-host',
} as const;

/** What each value of the toy-hits rule means, for the console. */
const TOY_HITS_LINE: Readonly<Record<ToyHits, string>> = {
  [ToyHits.DAMAGE]: 'Toy hits do damage: pang can shoot a plane down.',
  [ToyHits.PAINT]: 'Toy hits only paint: no toy is worn or shot down.',
};

/** `room toy-hits [damage|paint]`: shows the room's rule, or sets it, for the host only. */
export function registerRoomCommands(commands: Pick<Commands, 'register'>, book: RuleBook) {
  commands.register(
    'room',
    group({
      help: "show or set the room's rules, as its host",
      access: 'player',
      subcommands: {
        'toy-hits': command({
          help: "whether other players' toy guns damage your toys or only paint them",
          examples: ['room toy-hits', 'room toy-hits paint'],
          access: 'player',
          args: [optional(choice('rule', Object.values(ToyHits)))],
          run: ({ rule }) => {
            if (rule === undefined) return TOY_HITS_LINE[book.rules.toyHits];
            if (!setToyHits(book, rule)) return refuse(ROOM_REFUSAL.NOT_HOST, "Only the room's host sets its rules.");
            return TOY_HITS_LINE[rule];
          },
        }),
      },
    }),
  );
}
