// The cars' horns (#130): one recipe, each model's horn a few numbers (HORNS). Electric disc horns, as cars of the
// fleet's age had: a diaphragm hammering its stop once a cycle (a saw for every harmonic, a square for the hollow odd
// ones), blaring through the disc's or the trumpet's band, with a harsh top. Most cars have a high and a low horn sounding together a few notes apart; a small car or a tractor has one. The
// pitches are the factory horns' where parts sellers list them (issue 130 has the sources). No waveshaper: on a loop
// one flattens the pair's moving peaks into a crackle (docs/plans/audio.md, "Making a sound"); the overtones come from
// the saw and the square, and the contacts' rasp from noise pulsed by the low note. Shaped by the sound designer;
// to be tuned by ear.

import { midiHz } from './instruments';
import { FILTER, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, type Module, OUT, type Patch, PRIORITY, type Wire } from './patch';

/** One model's horn. */
export interface Horn {
  /** the low horn's note, or the only one's (Hz) */
  lowHz: number;
  /** the high horn's note (Hz), when the car has a pair */
  highHz?: number;
  /** the disc's or the trumpet's blare: the band most of the horn's loudness is in (Hz) */
  trumpetHz: number;
  /** the disc's harsh top (Hz) */
  edgeHz: number;
  /** how loud the harsh top is, 0..1 */
  brightness: number;
  /** how buzzy and hollow: more odd harmonics and more of the contacts' rasp, 0..1 */
  buzz: number;
  /** how far the pitch sags as the horn is let go, a share of it */
  sag: number;
}

/** the contacts closing: just over the 4 ms that clicks */
const CLOSE_S = 0.006;
/** and opening: the horn falls quiet this quickly once let go (s) */
const OPEN_S = 0.05;
/** the harsh top at full brightness: more, and the brightest horns came out 7 to 8 dB over the tyres' squeal in 2 to
 * 6 kHz, shrieking over a drift */
const EDGE_SHARE = 0.4;
/** each note's share of the mix: the high horn a little under the low, a single horn on its own */
const NOTE_LEVEL = { LOW: 0.5, HIGH: 0.42, ONLY: 0.7 } as const;

/** One horn, held for as long as it plays (a loop, horn-sound.ts). */
export function horn(h: Horn): Patch {
  const modules: Record<string, Module> = {
    rasp: { kind: KIND.NOISE, colour: NOISE.PINK },
    'rasp-gate': { kind: KIND.GAIN, gain: 0 },
    'rasp-level': { kind: KIND.GAIN, gain: 0.5 * h.buzz },
    master: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: CLOSE_S, releaseS: OPEN_S, depth: 1 },
    // the notes themselves, in the band a phone plays
    body: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 700, q: 0.71 },
    'body-level': { kind: KIND.GAIN, gain: 0.4 },
    trumpet: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: h.trumpetHz, q: 1.8 },
    'trumpet-level': { kind: KIND.GAIN, gain: 1.6 },
    // no ring after it: a short echo fed back died quicker than the horn's own fade, and while it sounded it only
    // combed the top into a phaser
    edge: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: h.edgeHz, q: 3 },
    'edge-level': { kind: KIND.GAIN, gain: EDGE_SHARE * h.brightness },
  };
  const wires: Wire[] = [
    // the rasp pulses once a cycle of the low note, so it is pitched with it
    { from: 'rasp', to: 'rasp-gate' },
    { from: 'low-saw', to: 'rasp-gate', knob: KNOB.GAIN },
    { from: 'rasp-gate', to: 'rasp-level' },
    { from: 'rasp-level', to: 'master' },
    { from: 'amp', to: 'master', knob: KNOB.GAIN },
    { from: 'master', to: 'body' },
    { from: 'body', to: 'body-level' },
    { from: 'body-level', to: OUT },
    { from: 'master', to: 'trumpet' },
    { from: 'trumpet', to: 'trumpet-level' },
    { from: 'trumpet-level', to: OUT },
    { from: 'master', to: 'edge' },
    { from: 'edge', to: 'edge-level' },
    { from: 'edge-level', to: OUT },
  ];
  const notes: [string, number, number][] =
    h.highHz === undefined
      ? [['low', h.lowHz, NOTE_LEVEL.ONLY]]
      : [
          ['low', h.lowHz, NOTE_LEVEL.LOW],
          ['high', h.highHz, NOTE_LEVEL.HIGH],
        ];
  for (const [n, hz, level] of notes) {
    const sagged = hz * (1 - h.sag);
    modules[`${n}-saw`] = { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: sagged };
    // in tune with the saw: a drift between them swells the hollowness like the dragspel's reeds, and a disc horn is
    // steady. Its life is the pair's near-miss overtones grating, and the rasp
    modules[`${n}-square`] = { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: sagged };
    modules[`${n}-square-level`] = { kind: KIND.GAIN, gain: 0.25 + 0.5 * h.buzz };
    // up to pitch as the contacts close, and the sag of a horn let go, the "owww" as it fades: quicker than the fade
    // (OPEN_S), or the horn is quiet before its pitch has fallen
    modules[`${n}-pitch`] = { kind: KIND.ENVELOPE, attackS: 0.03, releaseS: 0.025, depth: hz * h.sag };
    modules[`${n}-mix`] = { kind: KIND.GAIN, gain: level };
    wires.push(
      { from: `${n}-pitch`, to: `${n}-saw`, knob: KNOB.FREQUENCY_HZ },
      { from: `${n}-pitch`, to: `${n}-square`, knob: KNOB.FREQUENCY_HZ },
      { from: `${n}-saw`, to: `${n}-mix` },
      { from: `${n}-square`, to: `${n}-square-level` },
      { from: `${n}-square-level`, to: `${n}-mix` },
      { from: `${n}-mix`, to: 'master' },
    );
  }
  const squareLevels = notes.map(([n]) => `${n}-square-level`);
  return {
    modules,
    wires,
    isLoop: true,
    controls: [
      {
        label: 'pitch',
        help: 'both horns up or down together',
        targets: notes.flatMap(([n, hz]) =>
          [`${n}-saw`, `${n}-square`].map(module => ({
            module,
            knob: KNOB.FREQUENCY_HZ,
            from: hz * (1 - h.sag) * 0.8,
            to: hz * (1 - h.sag) * 1.25,
          })),
        ),
      },
      {
        label: 'blare',
        help: 'how loud the trumpet’s band is: the horn’s loudness',
        targets: [{ module: 'trumpet-level', knob: KNOB.GAIN, from: 0.5, to: 3 }],
      },
      {
        label: 'edge',
        help: 'the disc’s harsh top',
        targets: [{ module: 'edge-level', knob: KNOB.GAIN, from: 0, to: EDGE_SHARE }],
      },
      {
        label: 'buzz',
        help: 'hollow and buzzy, as an old 6 V horn',
        targets: [
          ...squareLevels.map(module => ({ module, knob: KNOB.GAIN, from: 0.25, to: 0.75 })),
          { module: 'rasp-level', knob: KNOB.GAIN, from: 0, to: 0.5 },
        ],
      },
    ],
    // measured 14 to 17 dB over your own engine flat out in 500 Hz to 2 kHz, where a horn is heard, and within 3 dB of
    // the tyres' squeal above that, so a honk in a drift doesn't shriek; under a crash's peak (−10)
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -17,
      positional: true,
      // the chase camera sits 10 to 13 m back, as the engine's own reference assumes
      referenceM: 12,
      maxM: 300,
      maxVoices: 1,
      priority: PRIORITY.OWN_ACTION,
    },
  };
}

/** Each model's horn, by the sound's name in the library. Research and pitches in issue 130. */
export const HORNS = {
  /** a high and a low Hella disc horn, 335 Hz and about 400: a minor third, nasal */
  VOLVO: { lowHz: 335, highHz: 400, trumpetHz: 1700, edgeHz: 2900, brightness: 0.5, buzz: 0.3, sag: 0.04 },
  /** Bosch's usual pair, 420 and 510 Hz: the highest and brightest */
  SAAB: { lowHz: 420, highHz: 510, trumpetHz: 1800, edgeHz: 3200, brightness: 0.6, buzz: 0.25, sag: 0.04 },
  /** a major third, 400 and 500 Hz (the parts list 420 and 500, which no ear tells from the Saab's 420 and 510):
   * smooth and modern, in an enclosed horn. The police car's too */
  XC70: { lowHz: 400, highHz: 500, trumpetHz: 1900, edgeHz: 3000, brightness: 0.45, buzz: 0.2, sag: 0.03 },
  /** a Delco pair, F and A (owners disagree on the notes): a major third through long trumpets, mellow and brassy */
  IMPALA: { lowHz: 349, highHz: 440, trumpetHz: 1300, edgeHz: 2400, brightness: 0.3, buzz: 0.15, sag: 0.04 },
  /** one small disc horn: a thin "meep" */
  MICRA: { lowHz: 470, trumpetHz: 2100, edgeHz: 3400, brightness: 0.55, buzz: 0.35, sag: 0.04 },
  /** the Duett's 6 V Bosch pair, as its sister the PV444 had: the lowest, buzziest and saggiest */
  EPA: { lowHz: 300, highHz: 360, trumpetHz: 1400, edgeHz: 2600, brightness: 0.35, buzz: 0.7, sag: 0.06 },
  /** one 12 V disc horn: blunt and buzzy, under every pair (the research guesses 400 to 450; 420 was the Saab's
   * and the XC70's low note) */
  TRAKTOR: { lowHz: 370, trumpetHz: 1700, edgeHz: 3000, brightness: 0.6, buzz: 0.5, sag: 0.04 },
} as const satisfies Record<string, Horn>;

/** The horns Plåt-Pelle sells (#465, sim/parts/horn.ts): the part's option ids, which the library looks each one's sound up by. */
export const HORN_PARTS = { CUCARACHA: 'cucaracha', COW: 'cow' } as const;

/**
 * A cow (#465): a low moo, held for as long as H is. A hummed "mm" opens into "ooo-aw" as the pitch rises, sags and
 * stays low while held, and falls as the mouth closes on letting go. A saw through a cow's two lowest formants and her
 * nose, a saw an octave down for the creak, and breath; no shaper, as on every loop. Shaped by the sound designer;
 * to be tuned by ear.
 */
export const cowHorn: Patch = {
  modules: {
    'voice-saw': { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 118 },
    growl: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 118, ratio: 0.5 },
    'growl-level': { kind: KIND.GAIN, gain: 0.12 },
    // the moo's rise as it opens, 118 to 160 Hz, and its sag back to about 130 while held; both let go quicker than
    // the fade (amp), so the pitch has fallen before she is quiet
    rise: { kind: KIND.ENVELOPE, attackS: 0.3, releaseS: 0.2, depth: 42 },
    sag: { kind: KIND.ENVELOPE, delayS: 0.35, attackS: 0.9, releaseS: 0.2, depth: -30 },
    vibrato: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 5.5, depth: 1.5 },
    // the vocal fry, ahead of the master: an LFO on a gain of 0 would swing it below 0 and leak while the horn is shut
    fry: { kind: KIND.GAIN, gain: 1 },
    'fry-lfo': { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 22, depth: 0.12 },
    breath: { kind: KIND.NOISE, colour: NOISE.PINK },
    'breath-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 0.8 },
    'breath-level': { kind: KIND.GAIN, gain: 0.08 },
    master: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.08, releaseS: 0.3, depth: 1 },
    // the "m" through her nose, then the mouth opening its two formants upward
    nose: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 280, q: 2 },
    'nose-level': { kind: KIND.GAIN, gain: 0.9 },
    f1: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 380, q: 3 },
    'f1-level': { kind: KIND.GAIN, gain: 1.4 },
    f2: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 900, q: 4 },
    'f2-level': { kind: KIND.GAIN, gain: 1.1 },
    open: { kind: KIND.ENVELOPE, attackS: 0.3, releaseS: 0.25, depth: 300 },
    open2: { kind: KIND.ENVELOPE, attackS: 0.3, releaseS: 0.25, depth: 250 },
    // her top, so she carries as a horn does: with it she measured within 1 dB of the Volvo's horn from 500 Hz up, and 16 dB over its
    // engine flat out in 500 Hz to 2 kHz; under 500 Hz she is level with the engine, which the band above carries her over
    edge: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 2400, q: 2 },
    'edge-level': { kind: KIND.GAIN, gain: 1.5 },
  },
  wires: [
    ...['voice-saw', 'growl'].flatMap(o => [
      { from: 'rise', to: o, knob: KNOB.FREQUENCY_HZ },
      { from: 'sag', to: o, knob: KNOB.FREQUENCY_HZ },
      { from: 'vibrato', to: o, knob: KNOB.FREQUENCY_HZ },
    ]),
    { from: 'voice-saw', to: 'fry' },
    { from: 'growl', to: 'growl-level' },
    { from: 'growl-level', to: 'fry' },
    { from: 'fry-lfo', to: 'fry', knob: KNOB.GAIN },
    { from: 'fry', to: 'master' },
    { from: 'breath', to: 'breath-band' },
    { from: 'breath-band', to: 'breath-level' },
    { from: 'breath-level', to: 'master' },
    { from: 'amp', to: 'master', knob: KNOB.GAIN },
    { from: 'open', to: 'f1', knob: KNOB.CUTOFF_HZ },
    { from: 'open2', to: 'f2', knob: KNOB.CUTOFF_HZ },
    ...['nose', 'f1', 'f2', 'edge'].flatMap(band => [
      { from: 'master', to: band },
      { from: band, to: `${band}-level` },
      { from: `${band}-level`, to: OUT },
    ]),
  ],
  isLoop: true,
  controls: [
    {
      label: 'pitch',
      help: 'how low she moos',
      targets: ['voice-saw', 'growl'].map(module => ({ module, knob: KNOB.FREQUENCY_HZ, from: 90, to: 150 })),
    },
    {
      label: 'creak',
      help: 'the rough creak an octave under her voice',
      targets: [{ module: 'growl-level', knob: KNOB.GAIN, from: 0, to: 0.3 }],
    },
  ],
  // as loud as the disc horns (measured above)
  mix: {
    bus: BUS.EFFECTS,
    gainDb: -17,
    positional: true,
    referenceM: 12,
    maxM: 300,
    maxVoices: 1,
    priority: PRIORITY.OWN_ACTION,
  },
};

/** One note of a tune horn's phrase: when it starts (s from the press), its MIDI note, how long it sounds (s) and how hard, 0..1. */
interface TuneNote {
  startS: number;
  midi: number;
  holdS: number;
  velocity: number;
}

/** "La cu-ca-ra-cha, la cu-ca-ra-cha" in B♭, tightened below the song's own pace so a press is a blast and not a
 * performance: three quick Fs, a B♭ and a held D, twice. The tail ("ya no puede caminar") is left out. */
const CUCARACHA: readonly TuneNote[] = [0, 1.025].flatMap(at => [
  { startS: at, midi: 65, holdS: 0.085, velocity: 0.6 },
  { startS: at + 0.115, midi: 65, holdS: 0.085, velocity: 0.6 },
  { startS: at + 0.23, midi: 65, holdS: 0.085, velocity: 0.6 },
  { startS: at + 0.345, midi: 70, holdS: 0.2, velocity: 0.7 },
  { startS: at + 0.585, midi: 74, holdS: 0.32, velocity: 0.75 },
]);
/** each trumpet's detune (cents): a cheap set, a little out of tune with itself */
const TRUMPET_DETUNE: Readonly<Record<number, number>> = { 65: 0, 70: 14, 74: -10 };
/** an air valve opens slower than a disc horn's contacts close (s) */
const VALVE_OPEN_S = 0.012;
const VALVE_SHUT_S = 0.03;
/** each note scoops up to pitch from this share under it as the air reaches the trumpet */
const SCOOP = 0.03;

/** How long a tune horn plays once pressed (s), to the end of its last note's release. */
export const CUCARACHA_S = Math.max(...CUCARACHA.map(n => n.startS + n.holdS + VALVE_SHUT_S));

/**
 * La Cucaracha (#465): an air horn of trumpets, one per note, which a timer opens in turn, as the real ones do. A
 * one-shot: a press plays the phrase through once, a tap as much as a hold (horn-sound.ts). Each trumpet is a saw
 * through a trumpet's band, scooping up to pitch as its valve opens, with compressed air hissing past it; no square and
 * no rasp, as an air horn has no contacts. Shaped by the sound designer; to be tuned by ear.
 */
function tuneHorn(notes: readonly TuneNote[]): Patch {
  const modules: Record<string, Module> = {
    bell: { kind: KIND.GAIN, gain: 1 },
    body: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 900, q: 0.71 },
    'body-level': { kind: KIND.GAIN, gain: 0.35 },
    trumpet: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1500, q: 1.4 },
    'trumpet-level': { kind: KIND.GAIN, gain: 1.8 },
    edge: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 3000, q: 2.5 },
    'edge-level': { kind: KIND.GAIN, gain: 0.25 },
    air: { kind: KIND.NOISE, colour: NOISE.WHITE },
    'air-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 4500, q: 0.9 },
    'air-level': { kind: KIND.GAIN, gain: 0.05 },
  };
  const wires: Wire[] = [
    { from: 'air', to: 'air-band' },
    { from: 'air-level', to: OUT },
    ...['body', 'trumpet', 'edge'].flatMap(band => [
      { from: 'bell', to: band },
      { from: band, to: `${band}-level` },
      { from: `${band}-level`, to: OUT },
    ]),
  ];
  for (const midi of new Set(notes.map(n => n.midi))) {
    const t = `t${midi}`;
    modules[t] = {
      kind: KIND.OSCILLATOR,
      wave: WAVE.SAW,
      frequencyHz: midiHz(midi) * (1 - SCOOP),
      detuneCents: TRUMPET_DETUNE[midi] ?? 0,
    };
    modules[`${t}-gate`] = { kind: KIND.GAIN, gain: 0 };
    // each trumpet's own air, opened with its valve: one gate for every note would add up past what a gain may reach
    modules[`${t}-air`] = { kind: KIND.GAIN, gain: 0 };
    wires.push(
      { from: t, to: `${t}-gate` },
      { from: `${t}-gate`, to: 'bell' },
      { from: 'air-band', to: `${t}-air` },
      { from: `${t}-air`, to: 'air-level' },
    );
  }
  notes.forEach((n, i) => {
    const t = `t${n.midi}`;
    modules[`n${i}-amp`] = {
      kind: KIND.ENVELOPE,
      delayS: n.startS,
      attackS: VALVE_OPEN_S,
      holdS: n.holdS - VALVE_OPEN_S,
      releaseS: VALVE_SHUT_S,
      depth: n.velocity,
    };
    modules[`n${i}-pitch`] = {
      kind: KIND.ENVELOPE,
      delayS: n.startS,
      attackS: 0.03,
      // held until the valve has shut, so a note doesn't bend down as it dies; the next note on the trumpet is 0.115 s on
      holdS: Math.max(0, n.holdS - 0.03) + VALVE_SHUT_S,
      releaseS: 0.005,
      depth: midiHz(n.midi) * SCOOP,
    };
    wires.push(
      { from: `n${i}-amp`, to: `${t}-gate`, knob: KNOB.GAIN },
      { from: `n${i}-amp`, to: `${t}-air`, knob: KNOB.GAIN },
      { from: `n${i}-pitch`, to: t, knob: KNOB.FREQUENCY_HZ },
    );
  });
  return {
    modules,
    wires,
    isLoop: false,
    controls: [
      {
        label: 'blare',
        help: 'how loud the trumpets’ band is',
        targets: [{ module: 'trumpet-level', knob: KNOB.GAIN, from: 0.6, to: 3 }],
      },
      {
        label: 'air',
        help: 'the compressed air hissing past each valve',
        targets: [{ module: 'air-level', knob: KNOB.GAIN, from: 0, to: 0.15 }],
      },
    ],
    // an air horn is louder than a disc: 1 dB over them, which measured 2.4 dB over the Volvo's in 500 Hz to 2 kHz; under a crash's peak (−10)
    mix: {
      bus: BUS.EFFECTS,
      gainDb: -16,
      positional: true,
      referenceM: 12,
      maxM: 300,
      maxVoices: 1,
      priority: PRIORITY.OWN_ACTION,
    },
  };
}

export const cucarachaHorn = tuneHorn(CUCARACHA);
