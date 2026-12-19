// The music's instruments (#1749, music.ts): ordinary patches, each a loop held open for as long as a piece plays,
// that the music player moves by two inputs set ahead on the audio clock: the note's pitch and the gate that lets it
// sound. One held voice a track, so a note costs no nodes: the gate closes, the pitch steps while nothing sounds, and the
// gate opens again. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, WAVE } from './kinds';
import { BUS, definePatch, type InputModule, OUT, PRIORITY } from './patch';

/** The lowest and highest note an instrument can play, as MIDI numbers: a piano's A0 and C8. */
export const NOTE_RANGE = { LOW_MIDI: 21, HIGH_MIDI: 108 } as const;

/** A MIDI note's pitch (Hz), A4 (69) at 440. */
export const midiHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * What the note input is given for a MIDI note: its place between NOTE_RANGE's ends, which NOTE_INPUT's exponential
 * curve turns back into the note's own pitch. Held inside the range.
 */
export function noteShare(midi: number): number {
  const { LOW_MIDI, HIGH_MIDI } = NOTE_RANGE;
  return Math.min(1, Math.max(0, (midi - LOW_MIDI) / (HIGH_MIDI - LOW_MIDI)));
}

/** The pitch every instrument follows: wire it to each oscillator's frequency. */
const NOTE_INPUT = {
  kind: KIND.INPUT,
  input: GAME_INPUT.NOTE,
  toMin: midiHz(NOTE_RANGE.LOW_MIDI),
  toMax: midiHz(NOTE_RANGE.HIGH_MIDI),
  curve: CURVE.EXPONENTIAL,
} as const satisfies InputModule;

/** How many voices the music may hold at once, a track each, apart from the sounds' own budget (voices.ts). */
export const MUSIC_VOICES = { DESKTOP: 6, PHONE: 4 } as const;

// The music's mix, shared by every instrument: flat, on the music bus, on the lowest tier. The music player holds its
// voices in a pool of their own (MUSIC_VOICES), so they never take a sound's voice; the tier is for `sound play`.
// About 7 dB under the one-shots, as the audio director asked: a guess until the levels are measured
const MUSIC_MIX = {
  bus: BUS.MUSIC,
  gainDb: -7,
  positional: false,
  maxVoices: MUSIC_VOICES.DESKTOP,
  priority: PRIORITY.AMBIENT,
} as const;

/**
 * A reed, as a dragspel's (an accordion's): two sawtooths a few cents apart, the beat between them its tremolo, through
 * a soft low-pass. The gate opens a gain: the note's loudness, at most `gate-level`'s top.
 */
export const reed = definePatch({
  modules: {
    note: NOTE_INPUT,
    'reed-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: -6 },
    'reed-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: 6 },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 2400, q: 0.7 },
    gate: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 0, toMax: 0.3, curve: CURVE.LINEAR },
    level: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'note', to: 'reed-a', knob: KNOB.FREQUENCY_HZ },
    { from: 'note', to: 'reed-b', knob: KNOB.FREQUENCY_HZ },
    { from: 'reed-a', to: 'tone' },
    { from: 'reed-b', to: 'tone' },
    { from: 'tone', to: 'level' },
    { from: 'gate', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: MUSIC_MIX,
});
