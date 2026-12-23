// The music's instruments (#1749, music.ts): ordinary patches, each a loop held open for as long as a piece plays,
// that the music player moves by two inputs set ahead on the audio clock: the note's pitch and the gate that lets it
// sound. One held voice a track, so a note costs no nodes: the gate closes, the pitch steps while nothing sounds, and the
// gate opens again. Plain data.
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from './kinds';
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

/**
 * The range's dragspel (range-schottis): the reed opened up, its two sawtooths ±8 cents for a wider beat and a
 * fairground's brightness, through a low-pass at 2 kHz.
 */
export const accordion = definePatch({
  modules: {
    note: NOTE_INPUT,
    'reed-a': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: -8 },
    'reed-b': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, detuneCents: 8 },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 2000, q: 0.7 },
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

/**
 * An oompah bass, a tuba's bump: a sawtooth for the brass and a triangle for the body, through a low-pass with a little
 * resonance at 700 Hz. A piece keeps its notes short; the gate is the whole envelope.
 */
export const oompah = definePatch({
  modules: {
    note: NOTE_INPUT,
    brass: { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
    body: { kind: KIND.OSCILLATOR, wave: WAVE.TRIANGLE },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 700, q: 1.2 },
    gate: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 0, toMax: 0.35, curve: CURVE.LINEAR },
    level: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'note', to: 'brass', knob: KNOB.FREQUENCY_HZ },
    { from: 'note', to: 'body', knob: KNOB.FREQUENCY_HZ },
    { from: 'brass', to: 'tone' },
    { from: 'body', to: 'tone' },
    { from: 'tone', to: 'level' },
    { from: 'gate', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: MUSIC_MIX,
});

/**
 * The afterbeat's chord, one tone a track: a hollow square through a low-pass at 1.4 kHz, softer than the lead so the
 * short chords on 2 and 4 bounce under it.
 */
export const comp = definePatch({
  modules: {
    note: NOTE_INPUT,
    reed: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 1400, q: 0.7 },
    gate: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 0, toMax: 0.2, curve: CURVE.LINEAR },
    level: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'note', to: 'reed', knob: KNOB.FREQUENCY_HZ },
    { from: 'reed', to: 'tone' },
    { from: 'tone', to: 'level' },
    { from: 'gate', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: MUSIC_MIX,
});

/**
 * EPA-dunk's kick (music.ts), from the bass box on the EPA gang's tractor: a sine that falls from 160 to 55 Hz as the
 * gate opens, driven so its overtones (165, 275 Hz) reach a phone's speaker, with a faint pink tick above 1.5 kHz. The
 * gate is its only envelope, so a piece keeps its notes short (a tenth of a second) and the note's pitch is ignored:
 * the gate sets it. A held voice has no envelope that a note restarts, and a game input can't be filtered, so the
 * fall lasts the gate's 5 ms opening ramp (performance.ts), not the 40 ms a drum machine's would. Its velocity bends
 * the pitch too, so a piece hits it at 1.
 */
export const kick = definePatch({
  modules: {
    // the pitch as the gate opens: 160 Hz at its shut end, 55 at its top
    sweep: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 160, toMax: 55, curve: CURVE.LINEAR },
    body: { kind: KIND.OSCILLATOR, wave: WAVE.SINE },
    drive: { kind: KIND.SHAPER, drive: 0.05 },
    tick: { kind: KIND.NOISE, colour: NOISE.PINK },
    'tick-band': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 1500, q: 0.7 },
    'tick-level': { kind: KIND.GAIN, gain: 0.05 },
    // the box's own band: nothing under 45 Hz, which a box can't play and a pair of headphones booms with
    floor: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 45, q: 0.7 },
    gate: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 0, toMax: 0.5, curve: CURVE.LINEAR },
    level: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'sweep', to: 'body', knob: KNOB.FREQUENCY_HZ },
    { from: 'body', to: 'drive' },
    { from: 'drive', to: 'floor' },
    { from: 'tick', to: 'tick-band' },
    { from: 'tick-band', to: 'tick-level' },
    { from: 'tick-level', to: 'floor' },
    { from: 'floor', to: 'level' },
    { from: 'gate', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: MUSIC_MIX,
});

/**
 * EPA-dunk's offbeat bass, the "dunka" between the kicks: a sawtooth through a low-pass at 400 Hz with a little
 * resonance, driven for the overtones a phone plays, over the box's 45 Hz floor. A piece keeps its notes short; the
 * gate is the whole envelope.
 */
export const dunkBass = definePatch({
  modules: {
    note: NOTE_INPUT,
    saw: { kind: KIND.OSCILLATOR, wave: WAVE.SAW },
    tone: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 400, q: 1.5 },
    drive: { kind: KIND.SHAPER, drive: 0.04 },
    floor: { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 45, q: 0.7 },
    gate: { kind: KIND.INPUT, input: GAME_INPUT.GATE, toMin: 0, toMax: 0.35, curve: CURVE.LINEAR },
    level: { kind: KIND.GAIN, gain: 0 },
  },
  wires: [
    { from: 'note', to: 'saw', knob: KNOB.FREQUENCY_HZ },
    { from: 'saw', to: 'tone' },
    { from: 'tone', to: 'drive' },
    { from: 'drive', to: 'floor' },
    { from: 'floor', to: 'level' },
    { from: 'gate', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: MUSIC_MIX,
});
