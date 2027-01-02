// The village's named people, each tied to their page in the players' wiki (#1476): the E prompt beside one offers to
// show who they are. Plain data; the prompt draws it and main.ts opens the page.

/** The named characters, by id: kebab-case, as their wiki pages are named. */
export const NamedCharacter = { PLAT_PELLE: 'plat-pelle', PASTORN: 'pastorn' } as const;
export type NamedCharacter = (typeof NamedCharacter)[keyof typeof NamedCharacter];

/** What the game shows of a named character, and where their page is: its path in docs/lore/, without `.md`. */
export interface CharacterEntry {
  name: string;
  wiki: string;
}

/** Each named character's name and wiki page; a unit test checks every page is in docs/lore/. */
export const CHARACTERS: Readonly<Record<NamedCharacter, CharacterEntry>> = {
  [NamedCharacter.PLAT_PELLE]: { name: 'Plåt-Pelle', wiki: 'characters/plat-pelle' },
  [NamedCharacter.PASTORN]: { name: 'Pastorn', wiki: 'characters/pastorn' },
};

/**
 * A character's wiki page, from the game's page: the game is served at /play/ and the wiki at /wiki/, on the live site
 * and in each PR's preview alike, so the address is relative.
 */
export const wikiHref = (who: NamedCharacter) => `../wiki/${CHARACTERS[who].wiki}`;
