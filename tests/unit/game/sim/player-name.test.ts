import { describe, expect, it } from 'vitest';
import { checkName, isShowableName, NameCheck, nameKey, normalName } from '#game/sim/player-name';

describe('player names', () => {
  it('tidies a name: spaces trimmed and made one, compatibility forms folded', () => {
    expect(normalName('  Ada   Lovelace \t')).toBe('Ada Lovelace');
    expect(normalName('Ｍｉｋａｅｌ')).toBe('Mikael'); // full-width letters
    expect(normalName('A\u030asa')).toBe('\u00c5sa'); // an A and a ring above, made one letter
  });

  it('makes a phone’s curly apostrophe and other hyphens the plain ones, so they pass', () => {
    expect(normalName('O\u2019Brien')).toBe("O'Brien");
    expect(normalName('Anna\u2011Lena')).toBe('Anna-Lena');
    expect(normalName('Anna\u2013Lena')).toBe('Anna-Lena');
    for (const name of ['O\u2019Brien', 'D\u2018Angelo', 'Anna\u2011Lena', 'Anna\u2010Lena'])
      expect(checkName(name), name).toBe(NameCheck.OK);
  });

  it('refuses a name with no letter, which reads as another value in a top ten', () => {
    for (const name of ['10', '--', "''", '- -', '2024']) expect(checkName(name), name).toBe(NameCheck.NO_LETTER);
    expect(checkName('R2')).toBe(NameCheck.OK);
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

  it('refuses a listed word as a whole word, in any case, with digits for letters and letters run long', () => {
    for (const name of ['Big Sh1t', 'kuk-Nisse', 'h0ra', 'Fittan', 'kys', 'Jävlar', 'cp', '5lut', 'Shiiiit', 'Fag'])
      expect(checkName(name), name).toBe(NameCheck.WORD);
    for (const name of ['Sexton', 'Assar', 'Shitake', 'Kukkonen', 'Scunthorpe', 'Fittja', 'Dickens', 'Dick', 'Bo'])
      expect(checkName(name), name).toBe(NameCheck.OK);
  });

  it('refuses a listed stem anywhere, spaces and hyphens taken out, and leaves names that only look close', () => {
    for (const name of [
      'Fuck',
      'Fuuuck',
      'F-u-c-k',
      'Motherfucker',
      'N1gg3r',
      'Hitler88',
      'FITTA',
      'Knullis',
      'Horungen',
    ])
      expect(checkName(name), name).toBe(NameCheck.WORD);
    for (const name of ['Nigel', 'Fagerström', 'Fittja', 'Horn', 'Knut'])
      expect(checkName(name), name).toBe(NameCheck.OK);
  });

  it('refuses letters from two scripts, and names the game shows for someone else', () => {
    expect(checkName('Mik\u0430\u0435l')).toBe(NameCheck.SCRIPTS); // a Cyrillic а and е
    for (const name of ['Юлия', '李小龍', 'ひなた', 'アキラー', 'Zoë'])
      expect(checkName(name), name).toBe(NameCheck.OK);
    for (const name of ['You', 'du', 'Y0u', 'Player 3', 'spelare 12', 'PLAYER 1'])
      expect(checkName(name), name).toBe(NameCheck.RESERVED);
    expect(checkName('Player One')).toBe(NameCheck.OK);
  });

  it('shows a name from the host only with a name’s characters and length, and room for a number', () => {
    expect(isShowableName('Mikael 2')).toBe(true);
    expect(isShowableName('A'.repeat(20))).toBe(true);
    expect(isShowableName('A'.repeat(21))).toBe(false);
    expect(isShowableName('')).toBe(false);
    expect(isShowableName('<b>Bo</b>')).toBe(false);
    expect(isShowableName('\u202eBo')).toBe(false);
  });

  it('gives two names that read the same one key, whatever their case', () => {
    expect(nameKey(' MIKAEL ')).toBe(nameKey('mikael'));
    expect(nameKey('Åsa')).toBe(nameKey('åsa'));
    expect(nameKey('Ada')).not.toBe(nameKey('Adam'));
  });
});
