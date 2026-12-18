import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARACTERS, NamedCharacter, wikiHref } from '#game/characters';

describe('the named characters', () => {
  it('each have a page in the wiki, so a renamed page can’t leave the prompt pointing nowhere', () => {
    for (const { wiki } of Object.values(CHARACTERS)) expect(existsSync(`docs/lore/${wiki}.md`), wiki).toBe(true);
  });

  it('link to their page beside the game’s own, where the wiki is served', () => {
    expect(wikiHref(NamedCharacter.PLAT_PELLE)).toBe('../wiki/characters/plat-pelle');
  });
});
