import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import {
  accordion,
  comp,
  dunkBass,
  kick,
  MUSIC_VOICES,
  midiHz,
  NOTE_RANGE,
  noteShare,
  oompah,
  reed,
} from '#game/sim/sounds/instruments';
import { FILTER, GAME_INPUT, KIND } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import {
  definePiece,
  EPA_DUNK_VOICE,
  notesBetween,
  PIECE,
  PIECES,
  type Piece,
  pieceProblems,
  RANGE_STING,
  SCALE_STING,
  stingBeats,
} from '#game/sim/sounds/music';
import { mapInput } from '#game/sim/sounds/play';

// two bars of 4/4 at 120: a tune and a bass with a rest, and a sting
const tune = (more: Partial<Piece> = {}): Piece => ({
  ...definePiece({
    id: 'tune',
    bpm: 120,
    swing: 0,
    beatsPerBar: 4,
    loopBars: 2,
    voices: { lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 }, bass: { patch: SOUND.INSTRUMENT_REED, gainDb: -3 } },
    tracks: [
      {
        voice: 'lead',
        notes: [
          [0, 60, 0.5],
          [0.5, 62, 0.5, 0.5],
          [1, 64, 4], // runs into the next note, at 3
          [3, 65, 1],
        ],
      },
      {
        voice: 'bass',
        notes: [
          [0, 36, 4], // cut by the rest at 2
          [2, null, 2],
          [6, 43, 4], // runs past the loop's end, into the first note of the next repeat, at 8
        ],
      },
    ],
    stings: { won: [{ voice: 'lead', notes: [[0, 72, 1.5]] }] },
  }),
  ...more,
});

const starts = (notes: ReturnType<typeof notesBetween>) => notes.map(n => [n.track, n.startBeat, n.midi]);

describe('notesBetween', () => {
  it('gives the notes that start in the window, sorted, rests left out but ending the note before them', () => {
    const notes = notesBetween(tune(), 0, 2);
    expect(starts(notes)).toEqual([
      [0, 0, 60],
      [1, 0, 36],
      [0, 0.5, 62],
      [0, 1, 64],
    ]);
    expect(notes[1].endBeat).toBe(2); // the bass's rest
    expect(notes[2].velocity).toBe(0.5);
    expect(notes[0].velocity).toBe(1);
    expect(notes[3].endBeat).toBe(3); // one note at a time: the next one ends it
    expect(notesBetween(tune(), 2, 3)).toEqual([]); // the window is half-open: beat 3 is the next one's
  });

  it('loops: the next repeat’s notes come a loop later, and a note past the loop’s end stops at the next repeat’s first', () => {
    expect(starts(notesBetween(tune(), 6, 9))).toEqual([
      [1, 6, 43],
      [0, 8, 60],
      [1, 8, 36],
      [0, 8.5, 62],
    ]);
    expect(notesBetween(tune(), 6, 7)[0].endBeat).toBe(8);
    expect(starts(notesBetween(tune(), 80, 80.6))).toEqual([
      [0, 80, 60],
      [1, 80, 36],
      [0, 80.5, 62],
    ]);
  });

  it('swings each beat’s second eighth late, and the lengths with it', () => {
    const triplet = notesBetween(tune({ swing: 1 / 3 }), 0, 1);
    expect(triplet.map(n => n.startBeat)).toEqual([0, 0, 2 / 3]);
    expect(triplet[0].endBeat).toBeCloseTo(2 / 3); // the first eighth is long
    expect(triplet[2].endBeat).toBe(1); // the second short, and the beat itself never moves
    // a note on the beat, or across whole beats, doesn't move
    expect(notesBetween(tune({ swing: 1 / 3 }), 3, 4)[0]).toMatchObject({ startBeat: 3, endBeat: 4 });
    // in the second repeat too
    expect(notesBetween(tune({ swing: 1 / 3 }), 8.1, 9).map(n => n.startBeat)[0]).toBeCloseTo(8 + 2 / 3);
  });

  it('plays a sting once, from its own beat 0', () => {
    expect(starts(notesBetween(tune(), 0, 100, 'won'))).toEqual([[0, 0, 72]]);
    expect(notesBetween(tune(), 0, 100, 'won')[0].endBeat).toBe(1.5);
    expect(notesBetween(tune(), 0, 100, 'lost')).toEqual([]);
    expect(stingBeats(tune(), 'won')).toBe(1.5);
    expect(stingBeats(tune(), 'lost')).toBe(0);
  });
});

describe('a note’s pitch', () => {
  it('goes through the note input as a share of the piano’s keys and comes out at its own pitch', () => {
    const note = reed.modules.note;
    if (note.kind !== KIND.INPUT) throw new Error('the reed follows a note');
    expect(note.input).toBe(GAME_INPUT.NOTE);
    expect(midiHz(69)).toBe(440);
    for (const midi of [NOTE_RANGE.LOW_MIDI, 48, 60, 69, 81, NOTE_RANGE.HIGH_MIDI])
      expect(mapInput(note, noteShare(midi))).toBeCloseTo(midiHz(midi), 6);
    expect(noteShare(0)).toBe(0);
    expect(noteShare(127)).toBe(1);
  });
});

describe('pieceProblems', () => {
  it('passes the game’s pieces and their instruments', () => {
    for (const piece of Object.values(PIECES)) expect(pieceProblems(piece, SOUNDS)).toEqual([]);
    for (const patch of [reed, accordion, oompah, comp, kick, dunkBass]) expect(checkPatch(patch)).toEqual([]);
    expect(PIECES[PIECE.SCALE].stings[SCALE_STING]).toBeDefined();
  });

  it('finds an instrument that isn’t a loop, a voice the piece doesn’t have, and notes outside the loop', () => {
    const broken = tune({
      bpm: 0,
      voices: { lead: { patch: SOUND.CLICK, gainDb: 0 }, bass: { patch: 'nothing', gainDb: 0 } },
      tracks: [{ voice: 'drums', notes: [[8, 60, 1]] }],
    });
    expect(pieceProblems(broken, SOUNDS)).toEqual([
      'tune: a tempo above 0',
      'tune: voice lead plays "click", which isn\'t an instrument (a loop)',
      'tune: voice bass plays "nothing", which isn\'t an instrument (a loop)',
      'tune: no voice "drums"',
      'tune: a note at beat 8 outside the piece, of no length, or louder than 1',
    ]);
  });
});

describe('the range schottis', () => {
  const piece = PIECES[PIECE.RANGE_SCHOTTIS];
  const seconds = (beats: number) => (beats * 60) / piece.bpm;

  it('is 16 bars of 4/4 at 132, in no more voices than a phone holds', () => {
    expect(piece.loopBars * piece.beatsPerBar).toBe(64);
    expect(piece.bpm).toBe(132);
    expect(piece.tracks.length).toBeLessThanOrEqual(MUSIC_VOICES.PHONE);
    for (const sting of Object.values(piece.stings)) expect(sting.length).toBeLessThanOrEqual(MUSIC_VOICES.PHONE);
  });

  it('opens on the motif, swung, and its bass plays on 1 and 3 and the afterbeat on 2 and 4', () => {
    const bar = notesBetween(piece, 0, 4);
    const lead = bar.filter(n => n.voice === 'lead').map(n => n.midi);
    expect(lead).toEqual([67, 71, 74, 79, 78, 76]); // G4 B4 D5 G5 F#5 E5
    expect(bar.filter(n => n.voice === 'bass').map(n => n.startBeat)).toEqual([0, 2]);
    expect(bar.filter(n => n.voice === 'comp').map(n => n.startBeat)).toEqual([1, 1, 3, 3]);
    expect(bar.find(n => n.voice === 'lead' && n.midi === 71)?.startBeat).toBeCloseTo(0.62); // the offbeat, late
  });

  it('has its stings: a short start, an end that never falls, a record that ends higher still', () => {
    expect(seconds(stingBeats(piece, RANGE_STING.START))).toBeCloseTo(0.6, 1);
    expect(seconds(stingBeats(piece, RANGE_STING.END))).toBeCloseTo(1.2, 1);
    for (const voice of ['lead', 'bass']) {
      const end = notesBetween(piece, 0, 100, RANGE_STING.END).filter(n => n.voice === voice);
      for (let i = 1; i < end.length; i++) expect(end[i].midi).toBeGreaterThan(end[i - 1].midi);
    }
    const top = (sting: string) => Math.max(...notesBetween(piece, 0, 100, sting).map(n => n.midi));
    expect(top(RANGE_STING.RECORD)).toBeGreaterThan(top(RANGE_STING.END));
  });
});

describe('EPA-dunk', () => {
  const piece = PIECES[PIECE.EPA_DUNK];
  const voices = Object.values(EPA_DUNK_VOICE);
  const kicks = (from: number, to: number) =>
    notesBetween(piece, from, to).filter(n => n.voice === EPA_DUNK_VOICE.KICK);

  it('loops 4 bars of 4/4 at 150, straight, in three tracks that only name its voices', () => {
    expect(piece.bpm).toBe(150);
    expect(piece.swing).toBe(0);
    expect(piece.loopBars * piece.beatsPerBar).toBe(16);
    expect(piece.tracks.length).toBeLessThanOrEqual(3);
    expect(Object.keys(piece.voices).sort()).toEqual([...voices].sort());
    expect(piece.tracks.map(t => t.voice).sort()).toEqual([...voices].sort());
    expect(pieceProblems(piece, SOUNDS)).toEqual([]);
  });

  it('kicks a hair behind every beat but bar 4’s beats 3 and 4, the stop, in every repeat', () => {
    for (const loop of [0, 16]) {
      const beats = kicks(loop, loop + 16).map(n => Math.floor(n.startBeat - loop));
      expect(beats).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
      expect(kicks(loop + 14, loop + 16)).toEqual([]);
    }
    for (const n of kicks(0, 16)) {
      expect(n.startBeat % 1).toBeGreaterThan(0);
      expect(n.startBeat % 1).toBeLessThan(0.05);
      expect(n.velocity).toBe(1); // the kick's velocity bends its pitch
    }
  });

  it('dunks the bass on every offbeat, a root a bar, A F G A', () => {
    const bass = notesBetween(piece, 0, 16).filter(n => n.voice === EPA_DUNK_VOICE.BASS);
    expect(bass.map(n => n.startBeat % 1)).toEqual(Array(16).fill(0.5));
    expect([0, 4, 8, 12].map(bar => bass.find(n => n.startBeat > bar)?.midi)).toEqual([45, 41, 43, 45]);
  });

  it('plays its kick and bass on new instruments, kept above the box’s 45 Hz floor', () => {
    expect(piece.voices[EPA_DUNK_VOICE.KICK].patch).toBe(SOUND.INSTRUMENT_KICK);
    expect(piece.voices[EPA_DUNK_VOICE.BASS].patch).toBe(SOUND.INSTRUMENT_DUNK_BASS);
    expect(SOUNDS[SOUND.INSTRUMENT_KICK]).toBe(kick);
    expect(SOUNDS[SOUND.INSTRUMENT_DUNK_BASS]).toBe(dunkBass);
    for (const patch of [kick, dunkBass]) {
      expect(patch.isLoop).toBe(true);
      expect(patch.modules.floor).toMatchObject({ type: FILTER.HIGHPASS, cutoffHz: 45 });
    }
    // the kick falls as its gate opens, to 55 Hz
    const sweep = kick.modules.sweep;
    if (sweep.kind !== KIND.INPUT) throw new Error('the kick’s pitch follows its gate');
    expect(sweep.input).toBe(GAME_INPUT.GATE);
    expect(mapInput(sweep, 0)).toBe(160);
    expect(mapInput(sweep, 1)).toBe(55);
  });
});
