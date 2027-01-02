// A player's name (#3001): set once in the menu's Friends tab, kept between visits (../player-profile.ts), and shown
// beside their entries in a multiplayer room's top tens, as the room's host gives it (../net/room-names.ts). The rules
// a name must keep, the same for the field's warning and the host's check. Plain data, no DOM.

/** The shortest and longest name, in characters, after it's tidied (normalName). */
const NAME_MIN = 2;
export const NAME_MAX = 16;

/** the most characters of a name in the host's table a guest shows: past NAME_MAX, for the host's " 2" on a clash */
const SHOWN_MAX = NAME_MAX + 4;

/** What checking a name found: fine, or the first rule it breaks. */
export const NameCheck = {
  OK: 'ok',
  EMPTY: 'empty',
  TOO_SHORT: 'too-short',
  TOO_LONG: 'too-long',
  /** a character outside letters, digits, space, - and ': a control, a zero-width or a bidi-override one among them */
  CHARACTERS: 'characters',
  /** letters from more than one script, as a Cyrillic е in a Latin name, which reads the same as another's */
  SCRIPTS: 'scripts',
  /** a word on the lists of those a name can't have (BLOCKED_WORDS, BLOCKED_STEMS) */
  WORD: 'word',
  /** a name the game shows for someone else: "You", "Du", or the host's "Player 3" (net/room-names.ts) */
  RESERVED: 'reserved',
  /** no letter at all, as "10" or "--", which reads in a top ten as another value beside the time */
  NO_LETTER: 'no-letter',
} as const;
export type NameCheck = (typeof NameCheck)[keyof typeof NameCheck];

/** What the Friends tab says of each, as the player types. */
export const NAME_CHECK_LINE: Readonly<Record<NameCheck, string>> = {
  [NameCheck.OK]: '',
  [NameCheck.EMPTY]: '',
  [NameCheck.TOO_SHORT]: `At least ${NAME_MIN} characters.`,
  [NameCheck.TOO_LONG]: `At most ${NAME_MAX} characters.`,
  [NameCheck.CHARACTERS]: 'Letters, digits, spaces, hyphens and apostrophes only.',
  [NameCheck.SCRIPTS]: 'Letters from one alphabet only.',
  [NameCheck.WORD]: "That name isn't allowed. Try another.",
  [NameCheck.RESERVED]: "That name isn't allowed. Try another.",
  [NameCheck.NO_LETTER]: 'At least one letter.',
};

// Letters of any script, digits, a space, a hyphen and an apostrophe; everything else is refused, the invisible ones
// (zero-width joiners, bidi overrides, controls) with it, as \p{L} and \p{Nd} hold none of them
const ALLOWED = /^[\p{L}\p{Nd} '-]+$/u;

// The scripts a name's letters may come from, one of them for all: Japanese writes with three, which count as one. A
// letter of the Common script (the Katakana long-vowel mark) goes with any; one of a script not listed, with none
const SCRIPTS: readonly RegExp[] = [
  /\p{Script=Latin}/u,
  /\p{Script=Cyrillic}/u,
  /\p{Script=Greek}/u,
  /\p{Script=Armenian}/u,
  /\p{Script=Georgian}/u,
  /\p{Script=Hebrew}/u,
  /\p{Script=Arabic}/u,
  /\p{Script=Devanagari}/u,
  /\p{Script=Bengali}/u,
  /\p{Script=Thai}/u,
  /\p{Script=Hangul}/u,
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
];
const COMMON_LETTER = /[\p{Script=Common}\p{Script=Inherited}]/u;

/**
 * Words no name may hold as a whole word, Swedish and English, lower case: so Kukkonen, Scunthorpe and Fittja stay.
 * Each is looked for with the digits read as letters (LEET) and runs of a letter cut short (folded). A short list in
 * the page, which anyone can read and get round: it keeps a room of friends from the plain ones, no more (a server's
 * leaderboard would need its own, #2696).
 */
const BLOCKED_WORDS: ReadonlySet<string> = new Set([
  'kuk',
  'kuken',
  'cunt',
  'fitt',
  'fittan',
  'hora',
  'horan',
  'bög',
  'bögen',
  'neger',
  'negern',
  'jävla',
  'javla',
  'jävel',
  'jävlar',
  'mongo',
  'shit',
  'cock',
  'whore',
  'slut',
  'bitch',
  'fag',
  'faggot',
  'fucker',
  'nigger',
  'nigga',
  'retard',
  'nazi',
  'rape',
  'kys',
  'cp',
]);

/** Stems no name may hold anywhere, its spaces and hyphens taken out, folded as the words are. */
const BLOCKED_STEMS: readonly string[] = ['fuck', 'nigg', 'knull', 'hitler', 'fitta', 'horunge', 'fagg'];

// digits read as letters, as a name spelled to get past a list writes them
const LEET: Readonly<Record<string, string>> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
const RESERVED_NAMES: ReadonlySet<string> = new Set(['you', 'du']);
const RESERVED_PATTERN = /^(player|spelare) \d+$/;

/**
 * A name as it's kept and shown: compatibility forms folded (NFKC), a phone's curly apostrophes and other hyphens made
 * the plain ' and -, spaces trimmed and runs of them made one.
 */
export const normalName = (raw: string) =>
  raw
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u02BC]/gu, "'")
    .replace(/[\u2010\u2011\u2012\u2013]/gu, '-')
    .replace(/\s+/gu, ' ')
    .trim();

/** Two names that are the same name to a reader, whatever their case: their key is the same. */
export const nameKey = (name: string) => normalName(name).toLocaleLowerCase('sv').normalize('NFKC');

// lower case, with the digits read as letters and no apostrophes
const leet = (text: string) =>
  text
    .toLocaleLowerCase('sv')
    .replace(/[0134578]/g, d => LEET[d] ?? d)
    .replace(/'/g, '');
// Runs of a letter cut short, for looking `entry` up in `text`: to one ("fuuuck" is fuck), or to two for an entry that
// has a double letter itself, so "nigg" doesn't catch Nigel, nor "fagg" Fagerström
const folded = (text: string, entry: string) =>
  /(.)\1/u.test(entry) ? text.replace(/(.)\1{2,}/gu, '$1$1') : text.replace(/(.)\1+/gu, '$1');

// whether a name's words, or the whole of it, hold a blocked one
function isBlocked(name: string) {
  const words = name.split(/[ -]/).map(leet),
    whole = leet(name.replace(/[ -]/g, ''));
  for (const w of BLOCKED_WORDS) if (words.some(word => folded(word, w) === w)) return true;
  return BLOCKED_STEMS.some(stem => folded(whole, stem).includes(stem));
}

// whether every letter of `name` comes from one of the scripts
function isOneScript(name: string) {
  let scripts = SCRIPTS;
  for (const ch of name) {
    if (!/\p{L}/u.test(ch) || COMMON_LETTER.test(ch)) continue;
    scripts = scripts.filter(s => s.test(ch));
    if (!scripts.length) return false;
  }
  return true;
}

/** Which rule `raw` breaks once tidied (normalName), or OK. */
export function checkName(raw: string): NameCheck {
  const name = normalName(raw),
    length = [...name].length;
  if (!length) return NameCheck.EMPTY;
  if (!ALLOWED.test(name)) return NameCheck.CHARACTERS;
  if (length < NAME_MIN) return NameCheck.TOO_SHORT;
  if (length > NAME_MAX) return NameCheck.TOO_LONG;
  if (!/\p{L}/u.test(name)) return NameCheck.NO_LETTER;
  if (!isOneScript(name)) return NameCheck.SCRIPTS;
  const key = nameKey(name);
  // spelled with digits for letters too: "Y0u" reads as the list's own "You"
  if (RESERVED_NAMES.has(key) || RESERVED_NAMES.has(leet(key)) || RESERVED_PATTERN.test(key)) return NameCheck.RESERVED;
  if (isBlocked(name)) return NameCheck.WORD;
  return NameCheck.OK;
}

/**
 * Whether a guest shows a name from the host's table as it is: of the characters a name may have, and short enough
 * for one with the host's number after it. The host is trusted with no more than that (net/room-names.ts).
 */
export const isShowableName = (name: string) => {
  const length = [...name].length;
  return length > 0 && length <= SHOWN_MAX && ALLOWED.test(name);
};
