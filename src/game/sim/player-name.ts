// A player's name (#3001): set once in the menu's Friends tab, kept between visits (../player-profile.ts), and shown
// beside their entries in a multiplayer room's top tens, as the room's host gives it (../net/room-names.ts). The rules
// a name must keep, the same for the field's warning and the host's check. Plain data, no DOM.

/** The shortest and longest name, in characters, after it's tidied (normalName). */
const NAME_MIN = 2;
export const NAME_MAX = 16;

/** What checking a name found: fine, or the first rule it breaks. */
export const NameCheck = {
  OK: 'ok',
  EMPTY: 'empty',
  TOO_SHORT: 'too-short',
  TOO_LONG: 'too-long',
  /** a character outside letters, digits, space, - and ': a control, a zero-width or a bidi-override one among them */
  CHARACTERS: 'characters',
  /** a word on the list of those a name can't have (BLOCKED_WORDS) */
  WORD: 'word',
} as const;
export type NameCheck = (typeof NameCheck)[keyof typeof NameCheck];

/** What the Friends tab says of each, as the player types. */
export const NAME_CHECK_LINE: Readonly<Record<NameCheck, string>> = {
  [NameCheck.OK]: '',
  [NameCheck.EMPTY]: '',
  [NameCheck.TOO_SHORT]: `At least ${NAME_MIN} characters.`,
  [NameCheck.TOO_LONG]: `At most ${NAME_MAX} characters.`,
  [NameCheck.CHARACTERS]: "Only letters, digits, spaces, - and '.",
  [NameCheck.WORD]: 'Pick another name.',
};

// Letters of any script, digits, a space, a hyphen and an apostrophe; everything else is refused, the invisible ones
// (zero-width joiners, bidi overrides, controls) with it, as \p{L} and \p{Nd} hold none of them
const ALLOWED = /^[\p{L}\p{Nd} '-]+$/u;

/**
 * Words no name may hold, Swedish and English, in the folded form `fold` gives: checked against each whole word of a
 * name, so Sexton and Assar stay. A short list in the page, which anyone can read and get round: it keeps a room of
 * friends from the plain ones, no more (a server's leaderboard would need its own, #2696).
 */
const BLOCKED_WORDS: ReadonlySet<string> = new Set([
  'fitta',
  'kuk',
  'hora',
  'knulla',
  'bög',
  'neger',
  'jävla',
  'javla',
  'fuck',
  'shit',
  'cunt',
  'dick',
  'cock',
  'whore',
  'slut',
  'fag',
  'nigger',
  'nigga',
  'nazi',
  'hitler',
  'rape',
]);

// digits read as letters, as a name spelled to get past a list writes them
const LEET: Readonly<Record<string, string>> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's' };

/** A name as it's kept and shown: compatibility forms folded (NFKC), spaces trimmed and runs of them made one. */
export const normalName = (raw: string) => raw.normalize('NFKC').replace(/\s+/gu, ' ').trim();

/** Two names that are the same name to a reader, whatever their case: their key is the same. */
export const nameKey = (name: string) => normalName(name).toLocaleLowerCase('sv').normalize('NFKC');

// a word as the list holds it: lower case, with the digits read as letters
const fold = (word: string) =>
  word
    .toLocaleLowerCase('sv')
    .replace(/[01345]/g, d => LEET[d] ?? d)
    .replace(/'/g, '');

/** Which rule `raw` breaks once tidied (normalName), or OK. */
export function checkName(raw: string): NameCheck {
  const name = normalName(raw),
    length = [...name].length;
  if (!length) return NameCheck.EMPTY;
  if (!ALLOWED.test(name)) return NameCheck.CHARACTERS;
  if (length < NAME_MIN) return NameCheck.TOO_SHORT;
  if (length > NAME_MAX) return NameCheck.TOO_LONG;
  if (name.split(/[ -]/).some(w => BLOCKED_WORDS.has(fold(w)))) return NameCheck.WORD;
  return NameCheck.OK;
}
