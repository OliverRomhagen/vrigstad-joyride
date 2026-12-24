// The village's ambient sound (#131): beds of sound that belong to a place, not to a thing in it. Birds and leaves where
// the trees are, the lake lapping where it is near, and the wind over open ground, each as loud as how much of its
// place is around you (src/world/surroundings.ts) and the birds as busy as the hour makes them. They are the "Places"
// family (docs/plans/audio.md, "Sound families"): soft noise beds with no hard attacks, on the ambience bus, the first
// to give way when the voices run out. Plain data and functions: the audio player plays them.
import { clamp } from '#world/math';
import type { Around } from '#world/surroundings';
import { CURVE, FILTER, GAME_INPUT, type GameInput, KIND, KNOB, NOISE, WAVE } from './kinds';
import { BUS, definePatch, type Mix, OUT, PRIORITY } from './patch';

/** a bed fades in and out over this long (s) as it starts and stops: a place arrives, it doesn't switch on */
const FADE_S = 3;
/** how slowly a bed follows where you are (s): driving past a wood, it swells and settles rather than pumps */
const PRESENCE_SMOOTH_S = 2;
/**
 * how slowly the beds follow the wind's strength (s). The wind's speed is set once for the session (the clouds' `?wind=`,
 * 7 m/s by default), so this only smooths its first value in; a sound's own gusts come and go within its patch
 */
const WIND_SMOOTH_S = 3;

/** a wind this strong (m/s, at the clouds' height) is a gale, all the wind there is */
const GALE_MPS = 15;
/**
 * a wind this strong (m/s), a strong one, is heard at the wind bed's full level over open ground; a lighter one is
 * quieter by its share of this. The game's default 7 m/s is half, 6 dB under
 */
const FULL_WIND_MPS = 14;
/**
 * how much the houses and the trees shelter you from the wind: a share of the open ground's for each. In a wood the
 * wind is its leaves (the forest bed), so the trees keep the wind bed under its stop level even in a gale; a street
 * still hears some
 */
const SHELTER_BY_BUILT = 0.75;
const SHELTER_BY_TREES = 0.9;
/**
 * indoors (a safehouse), each bed is this share of its presence outside: the place through the walls, 20 dB down. A
 * level only: whether a bed plays at all is judged on its presence outside (ambience-sound.ts)
 */
export const INDOOR_SHARE = 0.1;

/**
 * How busy the birds are through the day (hour, share): the dawn chorus, quieter through the middle of the day, a
 * little busier again towards evening. The clock runs from 05:00 to 19:00 (day-cycle.ts).
 */
const CHORUS_BY_HOUR: readonly (readonly [number, number])[] = [
  [5, 0.55],
  [5.5, 1],
  [7, 1],
  [10, 0.45],
  [16, 0.45],
  [18, 0.65],
  [19, 0.4],
];

const share = (v: number) => clamp(v, 0, 1);
/**
 * How loud a place's bed is for how much of the place is around you: by the square, so a place is clearly there in
 * its middle and falls away quickly towards its edge (half the trees around you is a quarter of the wood, 12 dB under),
 * rather than a little of every place being heard everywhere.
 */
const presenceOf = (amount: number) => share(amount) ** 2;

/**
 * How busy the birds are, 0 to 1, at `hour` on the day's clock; `night` (0 to 1) is how far through the night's skip
 * from dusk to dawn it is, when the birds fall quiet and start again with the dawn.
 */
export function chorusAt(hour: number, night: number): number {
  const first = CHORUS_BY_HOUR[0];
  const last = CHORUS_BY_HOUR[CHORUS_BY_HOUR.length - 1];
  if (night > 0) {
    const n = share(night);
    return (last[1] + (first[1] - last[1]) * n) * (1 - Math.sin(Math.PI * n));
  }
  if (hour <= first[0]) return first[1];
  for (let i = 1; i < CHORUS_BY_HOUR.length; i++) {
    const [h1, s1] = CHORUS_BY_HOUR[i];
    if (hour <= h1) {
      const [h0, s0] = CHORUS_BY_HOUR[i - 1];
      return s0 + ((s1 - s0) * (hour - h0)) / (h1 - h0);
    }
  }
  return last[1];
}

/** The game's values for each bed, as its patch's inputs take them. */
export interface AmbienceShares {
  forest: Partial<Record<GameInput, number>>;
  lake: Partial<Record<GameInput, number>>;
  wind: Partial<Record<GameInput, number>>;
}

/** What the beds need to know of the moment. */
export interface AmbienceMoment {
  around: Readonly<Around>;
  /** the day's clock (day-cycle.ts) */
  hour: number;
  night: number;
  /** the wind's speed (m/s), as the clouds drift on it */
  windMps: number;
  /** whether the ears are indoors (a safehouse): the place is heard through the walls */
  indoors: boolean;
}

/** Each bed's inputs at this moment, written into `out`. */
export function ambienceShares(
  { around, hour, night, windMps, indoors }: AmbienceMoment,
  out: AmbienceShares,
): AmbienceShares {
  const wind = share(windMps / GALE_MPS);
  const walls = indoors ? INDOOR_SHARE : 1;
  const open = share(1 - SHELTER_BY_BUILT * around.built - SHELTER_BY_TREES * around.trees);
  out.forest[GAME_INPUT.PRESENCE] = presenceOf(around.trees) * walls;
  out.forest[GAME_INPUT.CHORUS] = chorusAt(hour, night);
  out.forest[GAME_INPUT.WIND] = wind;
  out.lake[GAME_INPUT.PRESENCE] = presenceOf(around.water) * walls;
  out.lake[GAME_INPUT.WIND] = wind;
  out.wind[GAME_INPUT.PRESENCE] = presenceOf(open) * share(windMps / FULL_WIND_MPS) * walls;
  out.wind[GAME_INPUT.WIND] = wind;
  return out;
}

// Every bed is flat, the same in both ears: it is the place around you, not a thing in it, so it comes from no one
// side. On the lowest tier, ambient, so a sound that says something happened takes its voice first; one of each.
// The levels were first set by measuring (pnpm run sound:measure, rendered for a minute past the fade, as the birds and
// the gusts come and go) at about 10 dB under the engine idling, which two playtests found far too much: the beds are
// a background you notice when you stop. At their fullest, against the idle: the shore about 17 dB under, the woods at
// dawn about 31, the open field's wind about 35. Tuned by ear.
const bedMix = (gainDb: number): Mix => ({
  bus: BUS.AMBIENCE,
  gainDb,
  positional: false,
  maxVoices: 1,
  priority: PRIORITY.AMBIENT,
});

// the part every bed shares: how much of its place is around you, and its fade in and out as it starts and stops
const PLACE_MODULES = {
  presence: {
    kind: KIND.INPUT,
    input: GAME_INPUT.PRESENCE,
    toMin: 0,
    toMax: 1,
    curve: CURVE.LINEAR,
    smoothS: PRESENCE_SMOOTH_S,
  },
  fade: { kind: KIND.ENVELOPE, attackS: FADE_S, releaseS: FADE_S, depth: 1 },
  held: { kind: KIND.GAIN, gain: 0 },
  place: { kind: KIND.GAIN, gain: 0 },
} as const;
const PLACE_WIRES = [
  { from: 'fade', to: 'held', knob: KNOB.GAIN },
  { from: 'held', to: 'place' },
  { from: 'presence', to: 'place', knob: KNOB.GAIN },
  { from: 'place', to: OUT },
] as const;

// A forest: two birds and the leaves, the studio's draft (docs/plans/audio-studio/boards.js) as it was tuned there.
// Each bird sings a trill of chirps from two triangles that start together and so stay in step: one swells each chirp
// open and shut, the other glides its pitch up as it swells and down as it fades, so each chirp is a soft rise and fall
// with no jump in it. (The studio's draft used two saws, a chirp snapping open high; a playtest heard it as screechy,
// and a triangle swell over a saw's sweep put a jump of the sweep's whole width in the middle of each chirp.) A phrase
// comes and goes at random (the fourth power of a slow rumble, clipped, so it sings now and then and is quiet between),
// and very slow drifts in its pitch and its trill's speed keep two phrases from sounding alike. A chaffinch-like trill
// and a great tit's slower call. An echo later than a chirp is the trees around them, and a soft hiss of
// pines swells and settles under the birds. The hour sets how often they sing and how loud; the wind, the leaves.
// It is mid July in the game (day-cycle.ts), when the spring's song is over: a bird sings a phrase now and then, not a
// flock all the time. Each bird has a mood, a slow swell (about 27 and 45 s) squared, so it sings through part of it
// and is quiet for the rest; the two never line up, so sometimes one sings, sometimes both, often neither. It also
// keeps a bird from singing at the same moment of every loop of the 10 s noise that times its phrases.
export const forest = definePatch({
  modules: {
    ...PLACE_MODULES,
    // how busy the birds are: louder, and singing more often, in the dawn chorus; silent in the night's skip
    // a playtest found the studio's birds (0.5, singing at 2 to 4) sharp and always there: quieter, and a phrase now and
    // then with quiet between, more of them only at dawn
    birds: { kind: KIND.INPUT, input: GAME_INPUT.CHORUS, toMin: 0, toMax: 0.22, curve: CURVE.LINEAR, smoothS: 2 },
    chatter: { kind: KIND.INPUT, input: GAME_INPUT.CHORUS, toMin: 1.8, toMax: 2.8, curve: CURVE.LINEAR, smoothS: 2 },
    // bird a: a high trill
    // lower and narrower than the studio's (3800 Hz, falling 700), which a playtest heard as screechy: 2200 to 3000 Hz,
    // the top as the chirp is loudest. The sweep's depth has the pulse's sign, so the two peak together
    'a-tone': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 2600 },
    'a-sweep': { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 11, depth: -400 },
    'a-pulse': { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 11, depth: -0.5 },
    'a-rate': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.07, depth: 2 },
    'a-drift': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.043, depth: 150 },
    'a-chirp': { kind: KIND.GAIN, gain: 0.5 },
    'a-clock': { kind: KIND.NOISE, colour: NOISE.BROWN },
    'a-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    // a gain stops at 4, so the quiet rumble takes two to reach the clip
    'a-drive': { kind: KIND.GAIN, gain: 4 },
    'a-boost': { kind: KIND.GAIN, gain: 3 },
    // a shaper at drive 0 clips at ±1; a gain fed its own signal into its gain squares it, twice is the fourth power
    'a-clip': { kind: KIND.SHAPER, drive: 0 },
    'a-sq': { kind: KIND.GAIN, gain: 0 },
    'a-fourth': { kind: KIND.GAIN, gain: 0 },
    'a-phrase': { kind: KIND.GAIN, gain: 0 },
    'a-mood': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.037, depth: 0.5 },
    'a-mood-1': { kind: KIND.GAIN, gain: 0.5 },
    'a-mood-2': { kind: KIND.GAIN, gain: 0.5 },
    'a-level': { kind: KIND.GAIN, gain: 0.5 },
    // bird b: a lower call, slower
    'b-tone': { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 2400 },
    'b-sweep': { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 4.5, depth: -400 },
    'b-pulse': { kind: KIND.LFO, wave: WAVE.TRIANGLE, rateHz: 4.5, depth: -0.5 },
    'b-drift': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.031, depth: 200 },
    'b-chirp': { kind: KIND.GAIN, gain: 0.5 },
    'b-clock': { kind: KIND.NOISE, colour: NOISE.BROWN },
    'b-clock-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 10, q: 0.71 },
    'b-drive': { kind: KIND.GAIN, gain: 4 },
    'b-boost': { kind: KIND.GAIN, gain: 3 },
    'b-clip': { kind: KIND.SHAPER, drive: 0 },
    'b-sq': { kind: KIND.GAIN, gain: 0 },
    'b-fourth': { kind: KIND.GAIN, gain: 0 },
    'b-phrase': { kind: KIND.GAIN, gain: 0 },
    'b-mood': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.022, depth: 0.5 },
    'b-mood-1': { kind: KIND.GAIN, gain: 0.5 },
    'b-mood-2': { kind: KIND.GAIN, gain: 0.5 },
    'b-level': { kind: KIND.GAIN, gain: 0.5 },
    // the trees: an echo off the trunks, later than a chirp so it is room, not a comb on the tone
    // a little of it: more rang the chirps on like a resonance
    canopy: { kind: KIND.DELAY, timeS: 0.13, feedback: 0.1, mix: 0.12 },
    // the pines: a soft hiss under the birds that swells, at a pace that wanders, louder as the wind blows harder
    leaves: { kind: KIND.NOISE, colour: NOISE.PINK },
    'leaves-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200, q: 0.4 },
    'leaves-gust': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.11, depth: 0.02 },
    'leaves-wander': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.023, depth: 0.06 },
    rustle: {
      kind: KIND.INPUT,
      input: GAME_INPUT.WIND,
      toMin: 0.02,
      toMax: 0.07,
      curve: CURVE.LINEAR,
      smoothS: WIND_SMOOTH_S,
    },
    'leaves-level': { kind: KIND.GAIN, gain: 0.035 },
  },
  wires: [
    { from: 'birds', to: 'a-level', knob: KNOB.GAIN },
    { from: 'birds', to: 'b-level', knob: KNOB.GAIN },
    { from: 'chatter', to: 'a-boost', knob: KNOB.GAIN },
    { from: 'chatter', to: 'b-boost', knob: KNOB.GAIN },
    { from: 'a-sweep', to: 'a-tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'a-drift', to: 'a-tone', knob: KNOB.DETUNE_CENTS },
    { from: 'a-rate', to: 'a-sweep', knob: KNOB.RATE_HZ },
    { from: 'a-rate', to: 'a-pulse', knob: KNOB.RATE_HZ },
    { from: 'a-tone', to: 'a-chirp' },
    { from: 'a-pulse', to: 'a-chirp', knob: KNOB.GAIN },
    { from: 'a-clock', to: 'a-clock-low' },
    { from: 'a-clock-low', to: 'a-drive' },
    { from: 'a-drive', to: 'a-boost' },
    { from: 'a-boost', to: 'a-clip' },
    { from: 'a-clip', to: 'a-sq' },
    { from: 'a-clip', to: 'a-sq', knob: KNOB.GAIN },
    { from: 'a-sq', to: 'a-fourth' },
    { from: 'a-sq', to: 'a-fourth', knob: KNOB.GAIN },
    { from: 'a-fourth', to: 'a-phrase', knob: KNOB.GAIN },
    { from: 'a-chirp', to: 'a-phrase' },
    { from: 'a-phrase', to: 'a-mood-1' },
    { from: 'a-mood-1', to: 'a-mood-2' },
    { from: 'a-mood-2', to: 'a-level' },
    { from: 'a-mood', to: 'a-mood-1', knob: KNOB.GAIN },
    { from: 'a-mood', to: 'a-mood-2', knob: KNOB.GAIN },
    { from: 'a-level', to: 'canopy' },
    { from: 'b-sweep', to: 'b-tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'b-drift', to: 'b-tone', knob: KNOB.DETUNE_CENTS },
    { from: 'b-tone', to: 'b-chirp' },
    { from: 'b-pulse', to: 'b-chirp', knob: KNOB.GAIN },
    { from: 'b-clock', to: 'b-clock-low' },
    { from: 'b-clock-low', to: 'b-drive' },
    { from: 'b-drive', to: 'b-boost' },
    { from: 'b-boost', to: 'b-clip' },
    { from: 'b-clip', to: 'b-sq' },
    { from: 'b-clip', to: 'b-sq', knob: KNOB.GAIN },
    { from: 'b-sq', to: 'b-fourth' },
    { from: 'b-sq', to: 'b-fourth', knob: KNOB.GAIN },
    { from: 'b-fourth', to: 'b-phrase', knob: KNOB.GAIN },
    { from: 'b-chirp', to: 'b-phrase' },
    { from: 'b-phrase', to: 'b-mood-1' },
    { from: 'b-mood-1', to: 'b-mood-2' },
    { from: 'b-mood-2', to: 'b-level' },
    { from: 'b-mood', to: 'b-mood-1', knob: KNOB.GAIN },
    { from: 'b-mood', to: 'b-mood-2', knob: KNOB.GAIN },
    { from: 'b-level', to: 'canopy' },
    { from: 'canopy', to: 'held' },
    { from: 'leaves', to: 'leaves-band' },
    { from: 'leaves-band', to: 'leaves-level' },
    { from: 'rustle', to: 'leaves-level', knob: KNOB.GAIN },
    { from: 'leaves-gust', to: 'leaves-level', knob: KNOB.GAIN },
    { from: 'leaves-wander', to: 'leaves-gust', knob: KNOB.RATE_HZ },
    { from: 'leaves-level', to: 'held' },
    ...PLACE_WIRES,
  ],
  isLoop: true,
  // each play its own pace of moods, so one visit to a wood isn't timed like the last
  variation: [
    { module: 'a-mood', knob: KNOB.RATE_HZ, share: 0.3 },
    { module: 'b-mood', knob: KNOB.RATE_HZ, share: 0.3 },
  ],
  controls: [
    {
      label: 'pitch',
      help: 'small birds sing high, bigger ones lower',
      targets: [
        { module: 'a-tone', knob: KNOB.FREQUENCY_HZ, from: 2000, to: 4500 },
        { module: 'b-tone', knob: KNOB.FREQUENCY_HZ, from: 2000, to: 4500 },
      ],
    },
    {
      label: 'trill speed',
      help: 'how quick the chirps in a trill come',
      targets: [
        { module: 'a-sweep', knob: KNOB.RATE_HZ, from: 6, to: 16 },
        { module: 'a-pulse', knob: KNOB.RATE_HZ, from: 6, to: 16 },
      ],
    },
    {
      label: 'trees',
      help: 'the echo off the trunks around them',
      targets: [{ module: 'canopy', knob: KNOB.MIX, from: 0, to: 0.5 }],
    },
    {
      label: 'gusts in the leaves',
      help: 'how far the hiss of the pines swells and settles',
      // no deeper than the leaves' quietest level, the rustle's at a calm, or the gain would swing through 0
      targets: [{ module: 'leaves-gust', knob: KNOB.DEPTH, from: 0, to: 0.02 }],
    },
  ],
  // a little under the others: alone in 2 to 6 kHz, where the ear is keenest, the birds sound louder than they measure
  mix: bedMix(-23),
});

// The lake's shore on a calm day: small waves coming in on gravel, and silence between them. Each wave is a soft
// slosh, its noise band brightening as it rises and darkening as it falls, then a fainter, higher drain half a wave
// later as the water runs back. They come about every second and a half, their pace wandering, in sets that come and go
// (two slow swells that never line up, so the lake is still between them). Playtests heard the old lake as wind blowing
// into a microphone, then as snow being packed by your ear: a steady swell under laps that a quick clipped rumble
// roughened but never let fall quiet, and drops ringing on top. All three are gone. A harder wind (the session's
// `?wind=`) laps louder.
export const lake = definePatch({
  modules: {
    ...PLACE_MODULES,
    // one wave: two LFOs in step, each opening a gain from 0 to 1, so the swell is squared, rounded at the bottom
    // with a long silence, not a sine's steady breathing
    'wave-a': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: 0.5 },
    'wave-b': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: 0.5 },
    // the slap's band opens with the wave, the same pace again so it stays in step
    'wave-bright': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: 300 },
    // the drain: the same pace, the other way round, so it peaks as the slap has fallen. Three gains, not two, so its
    // peak is narrow and each wave ends near silence: squared and at a quarter, it filled the slap's trough, and a set
    // was a steady "shh-hss", close to panting
    'drain-a': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: -0.5 },
    'drain-b': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: -0.5 },
    'drain-c': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.7, depth: -0.5 },
    // one wander moves every wave LFO's pace alike, so they stay in step as it wanders
    'wave-wander': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.05, depth: 0.15 },
    slap: { kind: KIND.NOISE, colour: NOISE.PINK },
    'slap-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 600, q: 1 },
    'slap-rise': { kind: KIND.GAIN, gain: 0.5 },
    'slap-swell': { kind: KIND.GAIN, gain: 0.5 },
    drain: { kind: KIND.NOISE, colour: NOISE.PINK },
    'drain-band': { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1100, q: 2 },
    'drain-rise': { kind: KIND.GAIN, gain: 0.5 },
    'drain-swell': { kind: KIND.GAIN, gain: 0.5 },
    'drain-tail': { kind: KIND.GAIN, gain: 0.5 },
    'drain-level': { kind: KIND.GAIN, gain: 0.1 },
    // the sets: two slow swells at paces that never line up, each opening a gain from 0 to 1, so waves come in while
    // both are up and the lake is still while either is down, no two sets alike. (The patch checks keep a filter at
    // 10 Hz and up, too quick for a rumble to make sets of.)
    'sets-a': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.13, depth: 0.5 },
    'sets-b': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.083, depth: 0.5 },
    'sets-gate': { kind: KIND.GAIN, gain: 0.5 },
    'sets-hold': { kind: KIND.GAIN, gain: 0.5 },
    chop: {
      kind: KIND.INPUT,
      input: GAME_INPUT.WIND,
      toMin: 0.4,
      toMax: 1.2,
      curve: CURVE.LINEAR,
      smoothS: WIND_SMOOTH_S,
    },
    'lap-level': { kind: KIND.GAIN, gain: 0.6 },
  },
  wires: [
    { from: 'wave-wander', to: 'wave-a', knob: KNOB.RATE_HZ },
    { from: 'wave-wander', to: 'wave-b', knob: KNOB.RATE_HZ },
    { from: 'wave-wander', to: 'wave-bright', knob: KNOB.RATE_HZ },
    { from: 'wave-wander', to: 'drain-a', knob: KNOB.RATE_HZ },
    { from: 'wave-wander', to: 'drain-b', knob: KNOB.RATE_HZ },
    { from: 'wave-wander', to: 'drain-c', knob: KNOB.RATE_HZ },
    { from: 'slap', to: 'slap-band' },
    { from: 'wave-bright', to: 'slap-band', knob: KNOB.CUTOFF_HZ },
    { from: 'slap-band', to: 'slap-rise' },
    { from: 'wave-a', to: 'slap-rise', knob: KNOB.GAIN },
    { from: 'slap-rise', to: 'slap-swell' },
    { from: 'wave-b', to: 'slap-swell', knob: KNOB.GAIN },
    { from: 'slap-swell', to: 'sets-gate' },
    { from: 'drain', to: 'drain-band' },
    { from: 'drain-band', to: 'drain-rise' },
    { from: 'drain-a', to: 'drain-rise', knob: KNOB.GAIN },
    { from: 'drain-rise', to: 'drain-swell' },
    { from: 'drain-b', to: 'drain-swell', knob: KNOB.GAIN },
    { from: 'drain-swell', to: 'drain-tail' },
    { from: 'drain-c', to: 'drain-tail', knob: KNOB.GAIN },
    { from: 'drain-tail', to: 'drain-level' },
    { from: 'drain-level', to: 'sets-gate' },
    { from: 'sets-a', to: 'sets-gate', knob: KNOB.GAIN },
    { from: 'sets-gate', to: 'sets-hold' },
    { from: 'sets-b', to: 'sets-hold', knob: KNOB.GAIN },
    { from: 'sets-hold', to: 'lap-level' },
    { from: 'chop', to: 'lap-level', knob: KNOB.GAIN },
    { from: 'lap-level', to: 'held' },
    ...PLACE_WIRES,
  ],
  isLoop: true,
  // the sets' paces rolled each visit, so no two visits to the shore play the same sets
  variation: [
    { module: 'sets-a', knob: KNOB.RATE_HZ, share: 0.3 },
    { module: 'sets-b', knob: KNOB.RATE_HZ, share: 0.3 },
  ],
  controls: [
    {
      label: 'wave pace',
      help: 'how often a wave comes in: slow is a calm lake, quick a windy one',
      targets: (['wave-a', 'wave-b', 'wave-bright', 'drain-a', 'drain-b', 'drain-c'] as const).map(module => ({
        module,
        knob: KNOB.RATE_HZ,
        from: 0.4,
        to: 1.2,
      })),
    },
    {
      label: 'brightness',
      help: 'dull is far off or a soft shore, bright is close on stones',
      targets: [{ module: 'slap-band', knob: KNOB.CUTOFF_HZ, from: 350, to: 900 }],
    },
    {
      label: 'drain',
      help: 'how loud the water runs back between the stones after each wave',
      targets: [{ module: 'drain-level', knob: KNOB.GAIN, from: 0, to: 0.3 }],
    },
  ],
  // 5 dB under the old lake's average (−53 at the shore, where it was liked): a wave's top in a full set is about 14 dB
  // over the average, and a pulsed bed sounds louder than a steady one at the same average
  mix: bedMix(-25),
});

// Wind over open ground: a soft hiss of air over a little low roar, under a low-pass that opens as the wind gets up,
// swelling gently in gusts. Two slow swells that never line up make the gusts, and a third, slower still, wanders their
// pace, so no two gusts come alike. The houses and the trees shelter you from it (ambience.ts). Playtests heard a
// deeper roar that opened at each gust's top as surf, and a drifting band of noise for wind round a corner as
// something creepy: both are gone, and there is nothing in it with a pitch.
export const wind = definePatch({
  modules: {
    ...PLACE_MODULES,
    air: { kind: KIND.NOISE, colour: NOISE.PINK },
    // the roar: dull in a light wind, opening up in a gale (the session's `?wind=`)
    // the roar's bottom, under the engine's own band and below what a phone plays, is left out
    'air-floor': { kind: KIND.FILTER, type: FILTER.HIGHPASS, cutoffHz: 180, q: 0.71 },
    'air-low': { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 450, q: 0.71 },
    strength: {
      kind: KIND.INPUT,
      input: GAME_INPUT.WIND,
      toMin: 280,
      toMax: 1100,
      curve: CURVE.EXPONENTIAL,
      smoothS: WIND_SMOOTH_S,
    },
    'air-level': { kind: KIND.GAIN, gain: 0.25 },
    // the rush: the air itself, high enough that a phone plays it
    rush: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1800, q: 0.6 },
    'rush-level': { kind: KIND.GAIN, gain: 0.12 },
    // the gusts: two swells that never line up, from 0.42 to 0.78 of the wind's level, their pace wandering
    gusts: { kind: KIND.GAIN, gain: 0.6 },
    // shallow: a playtest heard the deep swells (0.3 and 0.2, the roar opening at each top) as surf rolling in
    gust: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.09, depth: 0.1 },
    'gust-slow': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.037, depth: 0.08 },
    'gust-wander': { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.021, depth: 0.03 },
  },
  wires: [
    { from: 'air', to: 'air-floor' },
    { from: 'air-floor', to: 'air-low' },
    { from: 'strength', to: 'air-low', knob: KNOB.CUTOFF_HZ },
    { from: 'air-low', to: 'air-level' },
    { from: 'air-level', to: 'gusts' },
    { from: 'air', to: 'rush' },
    { from: 'rush', to: 'rush-level' },
    { from: 'rush-level', to: 'gusts' },
    { from: 'gust', to: 'gusts', knob: KNOB.GAIN },
    { from: 'gust-slow', to: 'gusts', knob: KNOB.GAIN },
    { from: 'gust-wander', to: 'gust', knob: KNOB.RATE_HZ },
    { from: 'gusts', to: 'held' },
    ...PLACE_WIRES,
  ],
  isLoop: true,
  controls: [
    {
      label: 'gusts',
      help: 'how far the wind swells and drops: 0 is a steady blow',
      targets: [
        // together no deeper than the gusts' own level, 0.6, so the wind never swings through silence
        { module: 'gust', knob: KNOB.DEPTH, from: 0, to: 0.35 },
        { module: 'gust-slow', knob: KNOB.DEPTH, from: 0, to: 0.23 },
      ],
    },
    {
      label: 'rush',
      help: 'the hiss of the air over the roar',
      targets: [{ module: 'rush-level', knob: KNOB.GAIN, from: 0, to: 0.3 }],
    },
  ],
  mix: bedMix(-20),
});
