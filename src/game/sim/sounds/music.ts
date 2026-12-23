// Music (#1749): a piece is plain data, notes on a grid of beats, that the music player (src/game/audio/music.ts)
// schedules a moment ahead on the audio clock. A piece names its instruments (instruments.ts) as voices, and each track
// is one voice playing one note at a time; it loops, and it can carry stings, short phrases played once (a round won).
// Pure, so what plays when is tested in Node.
import { MUSIC_VOICES } from './instruments';
import { SOUND } from './library';
import type { Patch } from './patch';

/**
 * One note: the beat it starts on (from the loop's start), its MIDI pitch (60 is middle C) or null for a rest, how
 * many beats it lasts, and how loud it is, 0 to 1 (1 when left out). A track plays one note at a time, so a note ends
 * where the track's next note or rest starts, whatever its own length.
 */
export type Note = readonly [beat: number, midi: number | null, beats: number, velocity?: number];

/** One line of a piece, played by one of its voices. */
export interface Track<Voice extends string = string> {
  voice: Voice;
  notes: readonly Note[];
}

/** An instrument as a piece uses it: the patch (a sound's id) and its level in this piece. */
export interface PieceVoice {
  patch: string;
  /** added to the patch's own level, for this piece's balance between its voices */
  gainDb: number;
}

export interface Piece<Voice extends string = string> {
  /** as people type it (`music play scale`): kebab-case */
  id: string;
  /** beats a minute, where it starts; the player can change it at a bar (setTempo) */
  bpm: number;
  /**
   * how late each beat's second eighth lands, as a share of an eighth: 0 straight, 1/3 a triplet swing (two to one).
   * Every position inside a beat moves with it, so a note's length swings too
   */
  swing: number;
  beatsPerBar: number;
  /** the tracks loop after this many bars */
  loopBars: number;
  /** voice name → instrument; a voice's name is the piece's own, as a patch's module names are */
  voices: Record<Voice, PieceVoice>;
  tracks: readonly Track<Voice>[];
  /** phrases played once, by name (`sting(piece, 'won')`), each from its own beat 0, with the piece's voices */
  stings: Record<string, readonly Track<Voice>[]>;
}

/**
 * Returns the piece as it is, and makes the compiler check that each track names one of its voices, as definePatch
 * does for a patch's wires.
 */
export function definePiece<const V extends Record<string, PieceVoice>>(
  piece: Piece<keyof V & string> & { voices: V },
): Piece {
  return piece;
}

/** One note as it is played: on beats counted from the piece's start, its loop's repeats and swing applied. */
export interface PlayedNote {
  /** which of the piece's tracks (or the sting's) plays it */
  track: number;
  voice: string;
  startBeat: number;
  endBeat: number;
  midi: number;
  velocity: number;
}

/** Where a position on the beat grid is heard with swing: each beat's second half starts late, by `swing` of an eighth. */
function swungBeat(beat: number, swing: number): number {
  const whole = Math.floor(beat);
  const within = beat - whole;
  const offbeat = 0.5 + swing / 2;
  return whole + (within < 0.5 ? within * 2 * offbeat : offbeat + (within - 0.5) * 2 * (1 - offbeat));
}

const byBeat = (a: Note, b: Note) => a[0] - b[0];

/**
 * The notes that start in [fromBeat, toBeat), beats counted from the start of the piece, or of the sting when one is
 * named. The piece's tracks repeat every `loopBars`; a sting plays once. Rests aren't returned, but end the note before
 * them. Sorted by when they start.
 */
export function notesBetween(piece: Piece, fromBeat: number, toBeat: number, sting?: string): PlayedNote[] {
  const tracks = sting === undefined ? piece.tracks : (piece.stings[sting] ?? []);
  const loopBeats = sting === undefined ? piece.loopBars * piece.beatsPerBar : null;
  const played: PlayedNote[] = [];
  // a note starts inside its own repeat of the loop, as swing moves nothing past a beat
  const firstRepeat = loopBeats ? Math.floor(fromBeat / loopBeats) : 0;
  const lastRepeat = loopBeats ? Math.floor(toBeat / loopBeats) : 0;
  tracks.forEach((track, index) => {
    const notes = [...track.notes].sort(byBeat);
    notes.forEach(([beat, midi, beats, velocity = 1], i) => {
      if (midi === null) return;
      const next = notes[i + 1]?.[0] ?? (loopBeats ? notes[0][0] + loopBeats : Number.POSITIVE_INFINITY);
      const end = Math.min(beat + beats, next);
      for (let repeat = firstRepeat; repeat <= lastRepeat; repeat++) {
        const offset = repeat * (loopBeats ?? 0);
        const startBeat = offset + swungBeat(beat, piece.swing);
        if (startBeat < fromBeat || startBeat >= toBeat) continue;
        played.push({
          track: index,
          voice: track.voice,
          startBeat,
          endBeat: offset + swungBeat(end, piece.swing),
          midi,
          velocity,
        });
      }
    });
  });
  return played.sort((a, b) => a.startBeat - b.startBeat || a.track - b.track);
}

/** How many beats a sting lasts, to the end of its last note; 0 for one the piece doesn't have. */
export function stingBeats(piece: Piece, sting: string): number {
  const tracks = piece.stings[sting] ?? [];
  const ends = tracks.flatMap(track => track.notes.map(([beat, , beats]) => beat + beats));
  return ends.length ? swungBeat(Math.max(...ends), piece.swing) : 0;
}

/**
 * What is wrong with a piece, or nothing: a tempo, a swing and a loop it can play, voices whose instruments are loops
 * among `patches` and few enough to hold, and tracks of notes inside the loop that name its voices.
 */
export function pieceProblems(piece: Piece, patches: Readonly<Record<string, Patch>>): string[] {
  const problems: string[] = [];
  if (!(piece.bpm > 0)) problems.push(`${piece.id}: a tempo above 0`);
  if (!(piece.swing >= 0 && piece.swing < 1)) problems.push(`${piece.id}: a swing from 0 to under 1`);
  if (!(piece.beatsPerBar > 0 && piece.loopBars > 0)) problems.push(`${piece.id}: bars of some length`);
  for (const [name, { patch }] of Object.entries(piece.voices))
    if (!Object.hasOwn(patches, patch) || !patches[patch].isLoop)
      problems.push(`${piece.id}: voice ${name} plays "${patch}", which isn't an instrument (a loop)`);
  const loopBeats = piece.loopBars * piece.beatsPerBar;
  const check = (tracks: readonly Track[], where: string, endBeat: number) => {
    if (tracks.length > MUSIC_VOICES.PHONE)
      problems.push(`${where}: ${tracks.length} tracks, more than a phone's ${MUSIC_VOICES.PHONE} voices`);
    for (const { voice, notes } of tracks) {
      if (!Object.hasOwn(piece.voices, voice)) problems.push(`${where}: no voice "${voice}"`);
      for (const [beat, , beats, velocity = 1] of notes)
        if (!(beat >= 0 && beat < endBeat && beats > 0 && velocity >= 0 && velocity <= 1))
          problems.push(`${where}: a note at beat ${beat} outside the piece, of no length, or louder than 1`);
    }
  };
  check(piece.tracks, piece.id, loopBeats);
  for (const [name, tracks] of Object.entries(piece.stings))
    check(tracks, `${piece.id} sting ${name}`, Number.POSITIVE_INFINITY);
  return problems;
}

/** The pieces by the id people type (`music play scale`): the one place each id is written. */
export const PIECE = {
  /** a scale up and down over a bass, to hear that the music plays: no part of the game plays it */
  SCALE: 'scale',
  /** the shooting range's round (#545): a schottis, bright and cheeky, as a fairground's */
  RANGE_SCHOTTIS: 'range-schottis',
  /** the bass box on the EPA gang's tractor (placed-music.ts): homemade dunk, a kick on every beat and the bass between */
  EPA_DUNK: 'epa-dunk',
} as const;

/** The range schottis's stings: the count's start, a round's end, and a round that set a record. */
export const RANGE_STING = { START: 'start', END: 'end', RECORD: 'record' } as const;
export type RangeSting = (typeof RANGE_STING)[keyof typeof RANGE_STING];
/** the schottis's tempo for a round's last seconds (beats a minute), up from its 132 */
export const RANGE_HURRY_BPM = 144;

/** The scale's sting, to hear a sting from the console. */
export const SCALE_STING = 'end';

// ---------- range schottis ----------
// An original schottis for the range (#545): 4/4 in G, swung eighths, 16 bars. A: I I V V I I V I; B: IV IV I I IV IV
// V I. An oompah bass on 1 and 3, the chord's afterbeat on 2 and 4 in two tracks, and the dragspel's tune over them.

const G2 = 43,
  A2 = 45,
  C3 = 48,
  D3 = 50,
  G3 = 55,
  A3 = 57,
  B3 = 59,
  C4 = 60,
  D4 = 62,
  E4 = 64,
  Fs4 = 66,
  G4 = 67,
  A4 = 69,
  B4 = 71,
  C5 = 72,
  D5 = 74,
  E5 = 76,
  Fs5 = 78,
  G5 = 79,
  A5 = 81,
  B5 = 83,
  C6 = 84,
  D6 = 86,
  G6 = 91;

/** A chord as the band plays it: the bass's root and fifth, and the afterbeat's two tones. */
interface BandChord {
  root: number;
  fifth: number;
  low: number;
  high: number;
}
const I: BandChord = { root: G2, fifth: D3, low: B3, high: D4 };
const IV: BandChord = { root: C3, fifth: G2, low: C4, high: E4 };
const V: BandChord = { root: D3, fifth: A2, low: A3, high: Fs4 };
const SCHOTTIS_BARS = [I, I, V, V, I, I, V, I, IV, IV, I, I, IV, IV, V, I];
/** how long the oompah and the afterbeat sound (beats): short, so the band bounces */
const BAND_BEATS = 0.45;

const oompahNotes = SCHOTTIS_BARS.flatMap(({ root, fifth }, bar): Note[] => [
  [bar * 4, root, BAND_BEATS, 0.95],
  [bar * 4 + 2, fifth, BAND_BEATS, 0.8],
]);
const afterbeat = (tone: 'low' | 'high') =>
  SCHOTTIS_BARS.flatMap((chord, bar): Note[] => [
    [bar * 4 + 1, chord[tone], BAND_BEATS, 0.8],
    [bar * 4 + 3, chord[tone], BAND_BEATS, 0.7],
  ]);

// the tune, bar by bar (beats from the loop's start); eighths a little short of their length, so the dragspel skips
/** how long an eighth of the tune sounds (beats) */
const EIGHTH = 0.42;
/** and a quarter */
const QUARTER = 0.9;
// biome-ignore format: a bar a line, as it is read
const schottisTune: Note[] = [
  // A
  [0, G4, EIGHTH, 1], [0.5, B4, EIGHTH, 0.85], [1, D5, EIGHTH, 0.9], [1.5, G5, QUARTER, 0.95], [2.5, Fs5, EIGHTH, 0.85], [3, E5, QUARTER, 0.9],
  [4, D5, 1.4, 1], [5.5, B4, EIGHTH, 0.85], [6, A4, EIGHTH, 0.9], [6.5, G4, QUARTER, 0.85], [7.5, A4, EIGHTH, 0.8],
  [8, Fs4, EIGHTH, 1], [8.5, A4, EIGHTH, 0.85], [9, D5, EIGHTH, 0.9], [9.5, Fs5, QUARTER, 0.95], [10.5, E5, EIGHTH, 0.85], [11, D5, QUARTER, 0.9],
  [12, C5, 1.4, 1], [13.5, A4, EIGHTH, 0.85], [14, Fs4, EIGHTH, 0.9], [14.5, A4, QUARTER, 0.85], [15.5, D5, EIGHTH, 0.8],
  [16, G4, EIGHTH, 1], [16.5, B4, EIGHTH, 0.85], [17, D5, EIGHTH, 0.9], [17.5, G5, QUARTER, 0.95], [18.5, A5, EIGHTH, 0.85], [19, B5, QUARTER, 0.9],
  [20, A5, EIGHTH, 1], [20.5, G5, EIGHTH, 0.85], [21, Fs5, EIGHTH, 0.9], [21.5, G5, QUARTER, 0.95], [22.5, D5, EIGHTH, 0.85], [23, B4, QUARTER, 0.85],
  [24, A4, EIGHTH, 1], [24.5, D5, EIGHTH, 0.85], [25, Fs5, EIGHTH, 0.9], [25.5, A5, QUARTER, 0.95], [26.5, G5, EIGHTH, 0.85], [27, Fs5, EIGHTH, 0.9], [27.5, E5, EIGHTH, 0.85],
  [28, G5, QUARTER, 1], [29, D5, EIGHTH, 0.85], [29.5, B4, EIGHTH, 0.85], [30, G4, 1.4, 0.9], [31.5, D5, EIGHTH, 0.8],
  // B
  [32, E5, EIGHTH, 1], [32.5, G5, EIGHTH, 0.85], [33, C6, 1.4, 0.95], [34.5, B5, EIGHTH, 0.85], [35, A5, EIGHTH, 0.9], [35.5, G5, EIGHTH, 0.85],
  [36, A5, QUARTER, 1], [37, G5, EIGHTH, 0.85], [37.5, E5, EIGHTH, 0.85], [38, C5, 1.4, 0.9], [39.5, D5, EIGHTH, 0.8],
  [40, B4, EIGHTH, 1], [40.5, D5, EIGHTH, 0.85], [41, G5, QUARTER, 0.95], [42, Fs5, EIGHTH, 0.85], [42.5, G5, EIGHTH, 0.85], [43, A5, EIGHTH, 0.9], [43.5, B5, EIGHTH, 0.85],
  [44, G5, 1.4, 1], [45.5, D5, EIGHTH, 0.85], [46, B4, QUARTER, 0.85], [47, D5, EIGHTH, 0.8], [47.5, E5, EIGHTH, 0.8],
  [48, G5, EIGHTH, 1], [48.5, E5, EIGHTH, 0.85], [49, C5, QUARTER, 0.9], [50, E5, EIGHTH, 0.85], [50.5, G5, EIGHTH, 0.85], [51, C6, QUARTER, 0.95],
  [52, B5, EIGHTH, 1], [52.5, A5, EIGHTH, 0.85], [53, G5, EIGHTH, 0.9], [53.5, E5, EIGHTH, 0.85], [54, C5, QUARTER, 0.9], [55, E5, EIGHTH, 0.8], [55.5, C5, EIGHTH, 0.8],
  [56, D5, EIGHTH, 1], [56.5, Fs5, EIGHTH, 0.85], [57, A5, QUARTER, 0.95], [58, C6, EIGHTH, 0.9], [58.5, B5, EIGHTH, 0.85], [59, A5, EIGHTH, 0.9], [59.5, Fs5, EIGHTH, 0.85],
  [60, G5, QUARTER, 1], [61, D5, EIGHTH, 0.85], [61.5, B4, EIGHTH, 0.85], [62, G4, QUARTER, 0.9], [63, null, 1],
];

// ---------- EPA-dunk ----------
// The EPA gang's bass box: an original four bars of dunk at 150, straight, in A minor, i VI VII i (Am F G Am). A kick on
// every beat, a hair behind it, but for bar 4's beats 3 and 4, the stop the whole loop breathes on; the bass's root on
// every offbeat; and a square's two-bar hook over them, answered in bars 3 and 4, with a fill in the stop.

/** EPA-dunk's voices by name: a ring goes out from the box on each of the kick's notes. */
export const EPA_DUNK_VOICE = { KICK: 'kick', BASS: 'bass', LEAD: 'lead' } as const;

const A1 = 33,
  F2 = 41;
/** the kick's pitch is its own (instruments.ts, kick): its notes say A1 only so they name a pitch */
const KICK_MIDI = A1;
/** how far behind the beat each kick lands (beats): 5 ms at 150, enough to lean back */
const KICK_LATE = 0.0125;
/** how long a kick sounds (beats): 0.1 s at 150, its gate the whole of its envelope */
const KICK_BEATS = 0.25;
/** and a dunk of the bass: short, so it bounces off the kicks */
const DUNK_BEATS = 0.3;
/** the beats of the last bar the kick leaves out: the stop */
const DUNK_STOP_BEATS = [2, 3];
const DUNK_ROOTS = [A2, F2, G2, A2];

const dunkKicks = DUNK_ROOTS.flatMap((_root, bar): Note[] =>
  [0, 1, 2, 3]
    .filter(beat => bar < DUNK_ROOTS.length - 1 || !DUNK_STOP_BEATS.includes(beat))
    .map(beat => [bar * 4 + beat + KICK_LATE, KICK_MIDI, KICK_BEATS]),
);
const dunkBassNotes = DUNK_ROOTS.flatMap((root, bar): Note[] =>
  [0.5, 1.5, 2.5, 3.5].map((beat, i) => [bar * 4 + beat, root, DUNK_BEATS, i % 2 ? 0.85 : 1]),
);
/** how long a note of the hook sounds (beats): a little short of an eighth, so the square chirps */
const HOOK_EIGHTH = 0.4;
// biome-ignore format: a bar a line, as it is read
const dunkHook: Note[] = [
  // the hook: up the A minor chord on the push, and down again (Am, F)
  [0, A4, HOOK_EIGHTH, 1], [0.75, C5, HOOK_EIGHTH, 0.85], [1.5, E5, 0.9, 0.95], [2.5, D5, HOOK_EIGHTH, 0.85], [3, C5, HOOK_EIGHTH, 0.9], [3.5, A4, HOOK_EIGHTH, 0.8],
  [4, C5, HOOK_EIGHTH, 1], [4.75, A4, HOOK_EIGHTH, 0.85], [5.5, C5, 0.9, 0.9], [6.5, D5, HOOK_EIGHTH, 0.85], [7, C5, 0.9, 0.9],
  // its answer, a step up the G chord, and a fill in the stop that leads back round (G, Am)
  [8, B4, HOOK_EIGHTH, 1], [8.75, D5, HOOK_EIGHTH, 0.85], [9.5, G5, 0.9, 0.95], [10.5, E5, HOOK_EIGHTH, 0.85], [11, D5, HOOK_EIGHTH, 0.9], [11.5, B4, HOOK_EIGHTH, 0.8],
  [12, C5, HOOK_EIGHTH, 1], [12.75, A4, HOOK_EIGHTH, 0.85], [13.5, E5, HOOK_EIGHTH, 0.9], [14.5, E5, HOOK_EIGHTH, 0.9], [15, D5, 0.2, 0.8], [15.25, E5, 0.2, 0.85], [15.5, G5, HOOK_EIGHTH, 0.95],
];

export const PIECES: Readonly<Record<string, Piece>> = {
  [PIECE.SCALE]: definePiece({
    id: PIECE.SCALE,
    bpm: 120,
    swing: 0,
    beatsPerBar: 4,
    loopBars: 2,
    voices: {
      lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 },
      bass: { patch: SOUND.INSTRUMENT_REED, gainDb: -3 },
    },
    tracks: [
      {
        voice: 'lead',
        notes: [
          [0, 60, 1],
          [1, 62, 1],
          [2, 64, 1],
          [3, 65, 1],
          [4, 67, 1],
          [5, 65, 1],
          [6, 64, 1],
          [7, 62, 0.5],
        ],
      },
      {
        voice: 'bass',
        notes: [
          [0, 36, 2, 0.8],
          [2, null, 2],
          [4, 43, 2, 0.8],
        ],
      },
    ],
    stings: {
      [SCALE_STING]: [
        {
          voice: 'lead',
          notes: [
            [0, 67, 0.5],
            [0.5, 72, 1.5],
          ],
        },
        { voice: 'bass', notes: [[0, 48, 2, 0.8]] },
      ],
    },
  }),
  [PIECE.RANGE_SCHOTTIS]: definePiece({
    id: PIECE.RANGE_SCHOTTIS,
    bpm: 132,
    // the offbeat eighth lands at 62 % of the beat: a lilt between straight and a triplet's 67 %
    swing: 0.24,
    beatsPerBar: 4,
    loopBars: SCHOTTIS_BARS.length,
    voices: {
      lead: { patch: SOUND.INSTRUMENT_ACCORDION, gainDb: 0 },
      bass: { patch: SOUND.INSTRUMENT_OOMPAH, gainDb: -2 },
      comp: { patch: SOUND.INSTRUMENT_COMP, gainDb: -9 },
    },
    tracks: [
      { voice: 'lead', notes: schottisTune },
      { voice: 'bass', notes: oompahNotes },
      { voice: 'comp', notes: afterbeat('low') },
      { voice: 'comp', notes: afterbeat('high') },
    ],
    stings: {
      // the count starts: the bass's D then G, and the band's G on the G
      [RANGE_STING.START]: [
        { voice: 'lead', notes: [[0.75, G5, 0.5]] },
        {
          voice: 'bass',
          notes: [
            [0, D3, 0.5],
            [0.75, G2, 0.5],
          ],
        },
        { voice: 'comp', notes: [[0.75, B4, 0.5, 0.9]] },
        { voice: 'comp', notes: [[0.75, D5, 0.5, 0.9]] },
      ],
      // a round's end: up a G chord, the bass climbing under it, held on the top
      [RANGE_STING.END]: [
        {
          voice: 'lead',
          notes: [
            [0, D5, EIGHTH],
            [0.5, G5, EIGHTH],
            [1, B5, EIGHTH],
            [1.5, D6, 1.1],
          ],
        },
        {
          voice: 'bass',
          notes: [
            [0, G2, BAND_BEATS],
            [1, D3, BAND_BEATS],
            [1.5, G3, 1.1],
          ],
        },
        { voice: 'comp', notes: [[1.5, B4, 1.1, 0.9]] },
        { voice: 'comp', notes: [[1.5, D5, 1.1, 0.9]] },
      ],
      // a record: the end, then a quick G arpeggio up to the G above, held
      [RANGE_STING.RECORD]: [
        {
          voice: 'lead',
          notes: [
            [0, D5, EIGHTH],
            [0.5, G5, EIGHTH],
            [1, B5, EIGHTH],
            [1.5, D6, EIGHTH],
            [2, G5, 0.2],
            [2.25, B5, 0.2],
            [2.5, D6, 0.2],
            [2.75, G6, 1.25],
          ],
        },
        {
          voice: 'bass',
          notes: [
            [0, G2, BAND_BEATS],
            [1, D3, BAND_BEATS],
            [1.5, G3, BAND_BEATS],
            [2.75, G2, 1.25],
          ],
        },
        {
          voice: 'comp',
          notes: [
            [1.5, B4, EIGHTH, 0.9],
            [2.75, B4, 1.25, 0.9],
          ],
        },
        {
          voice: 'comp',
          notes: [
            [1.5, D5, EIGHTH, 0.9],
            [2.75, D5, 1.25, 0.9],
          ],
        },
      ],
    },
  }),
  [PIECE.EPA_DUNK]: definePiece({
    id: PIECE.EPA_DUNK,
    bpm: 150,
    swing: 0,
    beatsPerBar: 4,
    loopBars: DUNK_ROOTS.length,
    // measured (pnpm run sound:measure): at 10 m from the box, 2 dB down on its 8 m reference, the kick held open sits
    // about 3 dB under an engine idling (−27 dB), the bass and the hook a few dB under the kick
    voices: {
      [EPA_DUNK_VOICE.KICK]: { patch: SOUND.INSTRUMENT_KICK, gainDb: -12 },
      [EPA_DUNK_VOICE.BASS]: { patch: SOUND.INSTRUMENT_DUNK_BASS, gainDb: -11 },
      [EPA_DUNK_VOICE.LEAD]: { patch: SOUND.INSTRUMENT_COMP, gainDb: -10 },
    },
    tracks: [
      { voice: EPA_DUNK_VOICE.KICK, notes: dunkKicks },
      { voice: EPA_DUNK_VOICE.BASS, notes: dunkBassNotes },
      { voice: EPA_DUNK_VOICE.LEAD, notes: dunkHook },
    ],
    stings: {},
  }),
};
