// Who you play as (#1872): you in your own look, or one of the drafted characters in their own body and kit. A
// character is a body and the items it starts in (docs/plans/powers.md), so a premade one is a pick, as a look is.
// ?lab=characters chooses one with ?character=<id>, read once at page load: picking another loads the page again.
// Plain data and functions: no DOM, no three.js.
import { Item } from './items';

/** The characters you can play, by the ids `?character=` and the console's `play-as` take. */
export const Playable = { YOU: 'you', CONNY: 'conny', LILLEBROR: 'lillebror', KAPAREN: 'kaparen' } as const;
export type Playable = (typeof Playable)[keyof typeof Playable];

/** What the picker shows of a character, and the item they start in. */
export interface PlayableEntry {
  readonly name: string;
  /** one line on who they are and how they move */
  readonly about: string;
  /** worn at the top tier from the start, or null: the box person wears nothing, and Kaparen's bracelet isn't his yet */
  readonly kit: Item | null;
}

/** Every character, in the order the picker lists them: you first. */
export const PLAYABLES: Readonly<Record<Playable, PlayableEntry>> = {
  [Playable.YOU]: { name: 'You', about: 'Yourself, in the look you build in Your look.', kit: null },
  [Playable.CONNY]: {
    name: 'Conny',
    about: 'The raggare from Moheda. His farts boost him in the air, hover him and slam him down.',
    kit: Item.RAKETEN,
  },
  [Playable.LILLEBROR]: {
    name: 'EPA-lillebror',
    about: "The EPA gang's youngest. His sneakers burst him to super speed, run him up walls and leave an afterimage.",
    kit: Item.DOJORNA,
  },
  [Playable.KAPAREN]: {
    name: 'Kaparen',
    about: 'The pirate sniper, with a rifle of his own and his camo crosser.',
    kit: null,
  },
};

/** The URL parameter that names whom you play, with ?lab=characters. */
export const CHARACTER_PARAM = 'character';

/** The ids in the picker's order. */
export const PLAYABLE_ORDER: readonly Playable[] = Object.values(Playable);

/** The character a `?character=` value names, in any case; you, for none or one there isn't. */
export function parsePlayable(value: string | null): Playable {
  const id = value?.trim().toLowerCase();
  return PLAYABLE_ORDER.find(p => p === id) ?? Playable.YOU;
}
