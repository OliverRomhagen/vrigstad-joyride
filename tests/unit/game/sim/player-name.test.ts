import { describe, expect, it } from 'vitest';
import { checkName, NameCheck, nameKey, normalName } from '#game/sim/player-name';

describe('player names', () => {
  it('tidies a name: spaces trimmed and made one, compatibility forms folded', () => {
    expect(normalName('  Ada   Lovelace \t')).toBe('Ada Lovelace');
    expect(normalName('Ｍｉｋａｅｌ')).toBe('Mikael'); // full-width letters
    expect(normalName('A\u030asa')).toBe('\u00c5sa'); // an A and a ring above, made one letter
  });

  it('takes letters of any script, digits, spaces, hyphens and apostrophes', () => {
    for (const name of ['Mikael', 'Åsa-Britt', "O'Brien", 'Zoë 2', 'Łukasz', 'Юлия', '李小龍', 'ab'])
      expect(checkName(name), name).toBe(NameCheck.OK);
  });

  it('keeps a name between 2 and 16 characters, counting a letter beyond the BMP once', () => {
    expect(checkName('')).toBe(NameCheck.EMPTY);
    expect(checkName('   ')).toBe(NameCheck.EMPTY);
    expect(checkName('A')).toBe(NameCheck.TOO_SHORT);
    expect(checkName('A'.repeat(16))).toBe(NameCheck.OK);
    expect(checkName('A'.repeat(17))).toBe(NameCheck.TOO_LONG);
    expect(checkName('𠀀'.repeat(16))).toBe(NameCheck.OK); // two UTF-16 units each
  });

  it('refuses controls, invisible and bidi-override characters, and symbols', () => {
    for (const name of [
      'Ada\u0000',
      'A\u200bda', // zero-width space
      'A\u200dda', // zero-width joiner
      '\u202eAda', // right-to-left override
      'Ada\u2066', // left-to-right isolate
      'Ada!',
      'Ada_B',
      'Ada😀',
      '<b>Ada</b>',
    ])
      expect(checkName(name), JSON.stringify(name)).toBe(NameCheck.CHARACTERS);
  });

  it('refuses a listed word as a whole word, in any case and with digits for letters, and leaves longer words', () => {
    for (const name of ['Fuck', 'Big Sh1t', 'kuk-Nisse', 'FITTA', 'h0ra'])
      expect(checkName(name), name).toBe(NameCheck.WORD);
    for (const name of ['Sexton', 'Assar', 'Shitake', 'Kukkonen', 'Dickens'])
      expect(checkName(name), name).toBe(NameCheck.OK);
  });

  it('gives two names that read the same one key, whatever their case', () => {
    expect(nameKey(' MIKAEL ')).toBe(nameKey('mikael'));
    expect(nameKey('Åsa')).toBe(nameKey('åsa'));
    expect(nameKey('Ada')).not.toBe(nameKey('Adam'));
  });
});
