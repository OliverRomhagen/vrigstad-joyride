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
} as const;

/** The scale's sting, to hear a sting from the console. */
export const SCALE_STING = 'end';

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
};
