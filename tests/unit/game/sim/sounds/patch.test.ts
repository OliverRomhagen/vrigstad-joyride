import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, MODULE_KINDS, NOISE, WAVE } from '#game/sim/sounds/kinds';
import { BUS, definePatch, type Mix, OUT, type Patch, PRIORITY } from '#game/sim/sounds/patch';

const FLAT: Mix = { bus: BUS.EFFECTS, gainDb: -6, positional: false, maxVoices: 3, priority: PRIORITY.WARNING };

// the plan's siren: an LFO swings a square between two tones, through a band-pass
const siren = definePatch({
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 760 },
    swing: { kind: KIND.LFO, wave: WAVE.SQUARE, rateHz: 1.1, depth: 110 },
    band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 1200 },
  },
  wires: [
    { from: 'swing', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'band' },
    { from: 'band', to: OUT },
  ],
  isLoop: true,
  mix: { ...FLAT, positional: true, referenceM: 15, maxM: 400 },
});

// a patch the compiler didn't check, as the studio or a link would give it; a loop, so it needs no envelope
const loose = (p: Partial<Patch> & Pick<Patch, 'modules' | 'wires'>): Patch =>
  ({ isLoop: true, mix: FLAT, ...p }) as Patch;

describe('checkPatch', () => {
  it('passes a patch built as the plan sketches it', () => {
    expect(checkPatch(siren)).toEqual([]);
  });

  it('passes a click: a one-shot that an envelope opens and closes', () => {
    const click = definePatch({
      modules: {
        body: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 900 },
        amp: { kind: KIND.ENVELOPE, attackS: 0.001, releaseS: 0.025, depth: 1 },
        vca: { kind: KIND.GAIN, gain: 0 },
      },
      wires: [
        { from: 'body', to: 'vca' },
        { from: 'amp', to: 'vca', knob: KNOB.GAIN },
        { from: 'vca', to: OUT },
      ],
      isLoop: false,
      variation: [{ module: 'body', knob: KNOB.FREQUENCY_HZ, share: 0.04, group: 'pitch' }],
      mix: { ...FLAT, bus: BUS.UI, priority: PRIORITY.AMBIENT },
    });
    expect(checkPatch(click)).toEqual([]);
  });

  it('refuses a one-shot with no envelope, which would never end', () => {
    expect(checkPatch({ ...siren, isLoop: false })).toEqual([
      'a one-shot ends when its envelopes have, so it needs one',
    ]);
  });

  it('refuses a knob outside its range or not a number, a choice not in its set, and a field its kind lacks', () => {
    const problems = checkPatch(
      loose({
        modules: {
          tone: { kind: KIND.OSCILLATOR, wave: 'wobble', frequencyHz: 50000, cutoffHz: 10 } as never,
          hum: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: Number.NaN },
        },
        wires: [
          { from: 'tone', to: OUT },
          { from: 'hum', to: OUT },
        ],
      }),
    );
    expect(problems).toEqual([
      'tone (oscillator): frequencyHz 50000 is outside 1..20000 Hz',
      'tone (oscillator): wave "wobble" isn\'t one of sine, triangle, sawtooth, square',
      'tone (oscillator) has no "cutoffHz"',
      'hum (oscillator): frequencyHz NaN is outside 1..20000 Hz',
    ]);
  });

  it('refuses a module name that isn’t kebab-case, as a tunable key needs it', () => {
    const problems = checkPatch(
      loose({
        modules: { sawA: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 45 } },
        wires: [{ from: 'sawA', to: OUT }],
      }),
    );
    expect(problems).toEqual(['sawA: a module\'s name is kebab-case and isn\'t "out"']);
  });

  it('refuses a wire Web Audio can’t make', () => {
    const problems = checkPatch(
      loose({
        modules: {
          tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 440 },
          swing: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 2, depth: 5 },
          hiss: { kind: KIND.NOISE },
          env: { kind: KIND.ENVELOPE, attackS: 0.01, releaseS: 0.1, depth: 0.5 },
        },
        wires: [
          { from: 'swing', to: OUT }, // a control isn't a sound
          { from: 'swing', to: 'tone' }, // a control goes into a knob
          { from: 'hiss', to: 'tone' }, // an oscillator takes no sound in
          { from: 'tone', to: 'hiss', knob: KNOB.CUTOFF_HZ }, // noise has no cutoff
          { from: 'ghost', to: OUT },
          { from: 'env', to: 'tone', knob: KNOB.RATIO }, // set when the sound starts, not an AudioParam
          { from: 'tone', to: OUT },
        ],
      }),
    );
    expect(problems).toEqual([
      "wire 1 (swing → out): swing (lfo) moves a knob, it isn't a sound",
      'wire 2 (swing → tone): swing (lfo) goes into a knob',
      'wire 3 (hiss → tone): tone (oscillator) takes no sound in',
      'wire 4 (tone → hiss.cutoff-hz): hiss (noise) has no knob "cutoff-hz"',
      'wire 5 (ghost → out): no module "ghost"',
      "wire 6 (env → tone.ratio): tone (oscillator)'s ratio is set when the sound starts, so nothing can move it",
    ]);
  });

  it('refuses a wire listed twice, into a knob, a module or out, and names both (#1200)', () => {
    const [swing, tone, out] = siren.wires;
    expect(checkPatch({ ...siren, wires: [swing!, tone!, out!, out!, swing!, tone!] })).toEqual([
      'wire 4 (band → out): the same as wire 3, which would count twice',
      'wire 5 (swing → tone.frequency-hz): the same as wire 1, which would count twice',
      'wire 6 (tone → band): the same as wire 2, which would count twice',
    ]);
  });

  it('refuses a silent patch and a cycle with no delay in it, also one module into its own knob', () => {
    const problems = checkPatch(
      loose({
        modules: {
          a: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 500 },
          b: { kind: KIND.GAIN, gain: 0.5 },
        },
        wires: [
          { from: 'a', to: 'b' },
          { from: 'b', to: 'a', knob: KNOB.CUTOFF_HZ },
        ],
      }),
    );
    expect(problems).toEqual([
      'nothing goes out: the patch is silent',
      'a cycle: a → b → a. Feedback needs a delay in it, at mix 1',
    ]);
    const self = checkPatch(
      loose({
        modules: {
          tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 440 },
          wob: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 2, depth: 1 },
        },
        wires: [
          { from: 'wob', to: 'wob', knob: KNOB.RATE_HZ },
          { from: 'tone', to: OUT },
        ],
      }),
    );
    expect(self).toEqual(['a cycle: wob → wob. Feedback needs a delay in it, at mix 1']);
  });

  it('passes an exhaust: a pipe that rings as a delay, grit as a shaper, a loop wired back through an echo', () => {
    const exhaust = definePatch({
      modules: {
        pulse: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 40 },
        grit: { kind: KIND.SHAPER, drive: 0.3 },
        pipe: { kind: KIND.DELAY, timeS: 0.006, feedback: 0.45, mix: 0.4 },
        echo: { kind: KIND.DELAY, timeS: 0.3, feedback: 0, mix: 1 },
        tail: { kind: KIND.GAIN, gain: 0.2 },
      },
      wires: [
        { from: 'pulse', to: 'grit' },
        { from: 'grit', to: 'pipe' },
        { from: 'pipe', to: 'echo' },
        { from: 'echo', to: 'tail' },
        { from: 'tail', to: 'grit' }, // back round through the echo, all echo: Web Audio closes the loop in its delay
        { from: 'pipe', to: OUT },
      ],
      isLoop: true,
      mix: { ...FLAT, bus: BUS.ENGINE, priority: PRIORITY.OWN_ACTION },
    });
    expect(checkPatch(exhaust)).toEqual([]);
    // the pipe mixes in its dry sound, which would close the same loop beside its delay
    const dry = checkPatch({
      ...exhaust,
      wires: [
        ...exhaust.wires.filter(w => w.from !== 'tail'),
        { from: 'tail', to: 'pipe' },
        { from: 'pipe', to: 'tail' },
      ],
    });
    expect(dry).toEqual(['a cycle: pipe → tail → pipe. Feedback needs a delay in it, at mix 1']);
    // rolled or moved below 1, the echo's dry sound would close the loop as well; the pipe carries no loop
    const loosened = checkPatch({
      ...exhaust,
      variation: [
        { module: 'echo', knob: KNOB.MIX, share: 0.5 },
        { module: 'pipe', knob: KNOB.MIX, share: 0.5 },
      ],
      controls: [
        { label: 'wet', targets: [{ module: 'echo', knob: KNOB.MIX, from: 0.5, to: 1 }] },
        { label: 'pipe', targets: [{ module: 'pipe', knob: KNOB.MIX, from: 0, to: 1 }] },
      ],
    });
    expect(loosened).toEqual([
      'variation on echo.mix: a loop goes through echo, which needs its mix at 1',
      'control 1 (wet): echo.mix: a loop goes through echo, which needs its mix at 1',
    ]);
    // a name that isn't a string is no module's, though `['echo']` reads as `echo` when it is looked up
    expect(checkPatch({ ...exhaust, variation: [{ module: ['echo'] as never, knob: KNOB.MIX, share: 0.5 }] })).toEqual([
      'variation: echo has no knob "mix"',
    ]);
  });

  it('refuses two echoes in one loop that can both lose their mix, though either alone would still hold it', () => {
    const echo = { kind: KIND.DELAY, timeS: 0.3, mix: 1 } as const;
    const ring = definePatch({
      modules: { hiss: { kind: KIND.NOISE }, sum: { kind: KIND.GAIN, gain: 0.5 }, first: echo, second: echo },
      wires: [
        { from: 'hiss', to: 'sum' },
        { from: 'sum', to: 'first' },
        { from: 'first', to: 'second' },
        { from: 'second', to: 'sum' },
        { from: 'sum', to: OUT },
      ],
      isLoop: true,
      mix: FLAT,
    });
    const first = { module: 'first', knob: KNOB.MIX } as const;
    const second = { module: 'second', knob: KNOB.MIX } as const;
    expect(checkPatch({ ...ring, variation: [{ ...first, share: 0.1 }] })).toEqual([]);
    expect(checkPatch({ ...ring, controls: [{ label: 'wet', targets: [{ ...first, from: 0, to: 1 }] }] })).toEqual([]);
    expect(
      checkPatch({
        ...ring,
        variation: [{ ...first, share: 0.1 }],
        // one slider, with both at 0.5 in its middle
        controls: [
          {
            label: 'swap',
            targets: [
              { ...first, from: 0, to: 1 },
              { ...second, from: 1, to: 0 },
            ],
          },
        ],
      }),
    ).toEqual([
      'variation on first.mix: a loop goes through first, which needs its mix at 1',
      'control 1 (swap): first.mix: a loop goes through first, which needs its mix at 1',
      'control 1 (swap): second.mix: a loop goes through second, which needs its mix at 1',
    ]);
  });

  it('refuses each of two loops apart whose echo can lose its mix, and leaves alone an echo no loop goes through', () => {
    const echo = { kind: KIND.DELAY, timeS: 0.3, mix: 1 } as const;
    const gain = { kind: KIND.GAIN, gain: 0.5 } as const;
    const pair = definePatch({
      modules: { hiss: { kind: KIND.NOISE }, left: gain, right: gain, first: echo, second: echo, after: echo },
      wires: [
        { from: 'hiss', to: 'left' },
        { from: 'left', to: 'first' },
        { from: 'first', to: 'left' },
        { from: 'hiss', to: 'right' },
        { from: 'right', to: 'second' },
        { from: 'second', to: 'right' },
        { from: 'left', to: 'after' },
        { from: 'right', to: 'after' },
        { from: 'after', to: OUT },
      ],
      isLoop: true,
      mix: FLAT,
    });
    expect(checkPatch(pair)).toEqual([]);
    const roll = (module: 'first' | 'second' | 'after') => ({ module, knob: KNOB.MIX, share: 0.1 });
    // with the other loop still there, taking one echo out of the question leaves a loop, which hid both
    expect(checkPatch({ ...pair, variation: [roll('first'), roll('second'), roll('after')] })).toEqual([
      'variation on first.mix: a loop goes through first, which needs its mix at 1',
      'variation on second.mix: a loop goes through second, which needs its mix at 1',
    ]);
    expect(checkPatch({ ...pair, variation: [roll('second'), roll('after')] })).toEqual([
      'variation on second.mix: a loop goes through second, which needs its mix at 1',
    ]);
  });

  it('refuses a delay shorter than a block of Web Audio can make in a loop, and feedback that would run away', () => {
    const problems = checkPatch(
      loose({
        modules: {
          tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 440 },
          pipe: { kind: KIND.DELAY, timeS: 0.001, feedback: 1.2 },
        },
        wires: [
          { from: 'tone', to: 'pipe' },
          { from: 'pipe', to: OUT },
        ],
      }),
    );
    expect(problems).toEqual([
      'pipe (delay): timeS 0.001 is outside 0.003..2 s',
      'pipe (delay): feedback 1.2 is outside 0..0.95 ×',
    ]);
  });

  it('lets an input replace a knob’s value and LFOs and envelopes add to it, inside the knob’s range', () => {
    const load = definePatch({
      modules: {
        throttle: {
          kind: KIND.INPUT,
          input: GAME_INPUT.THROTTLE,
          toMin: 300,
          toMax: 2500,
          curve: CURVE.LINEAR,
          smoothS: 0.05,
        },
        hum: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 45 },
        load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 300 },
        shake: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 25, depth: 200 },
      },
      wires: [
        { from: 'throttle', to: 'load', knob: KNOB.CUTOFF_HZ },
        { from: 'shake', to: 'load', knob: KNOB.CUTOFF_HZ }, // 100..2700: the input sets 300..2500, the LFO adds ±200
        { from: 'hum', to: 'load' },
        { from: 'load', to: OUT },
      ],
      isLoop: true,
      mix: { ...FLAT, bus: BUS.ENGINE, priority: PRIORITY.OWN_ACTION },
    });
    expect(checkPatch(load)).toEqual([]);
  });

  it('refuses a knob driven out of its range, two inputs into one knob, and an exponential curve through 0', () => {
    const problems = checkPatch(
      loose({
        modules: {
          speed: { kind: KIND.INPUT, input: GAME_INPUT.SPEED, toMin: 0, toMax: 20000, curve: CURVE.EXPONENTIAL },
          revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 0, toMax: 1, curve: CURVE.LINEAR },
          tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 100 },
          wide: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 3, depth: 200 },
          boost: { kind: KIND.GAIN, gain: 1 },
        },
        wires: [
          { from: 'speed', to: 'boost', knob: KNOB.GAIN },
          { from: 'revs', to: 'boost', knob: KNOB.GAIN },
          { from: 'wide', to: 'tone', knob: KNOB.FREQUENCY_HZ },
          { from: 'tone', to: 'boost' },
          { from: 'boost', to: OUT },
        ],
      }),
    );
    expect(problems).toEqual([
      'speed (input): an exponential curve needs toMin and toMax above 0',
      'boost.gain: 2 inputs drive it, and each would replace it',
      'boost (gain): its gain reaches 0..20000, outside 0..4 ×',
      'tone (oscillator): its frequency-hz reaches -100..300, outside 1..20000 Hz',
    ]);
  });

  it('refuses a ringing low-pass and noise of a colour it doesn’t have', () => {
    const problems = checkPatch(
      loose({
        modules: {
          hiss: { kind: KIND.NOISE, colour: NOISE.BROWN },
          ring: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 800, q: 10 },
          band: { kind: KIND.FILTER, type: FILTER.BANDPASS, cutoffHz: 800, q: 10 }, // a narrow band is fine
          fizz: { kind: KIND.NOISE, colour: 'blue' as never },
        },
        wires: [
          { from: 'hiss', to: 'ring' },
          { from: 'ring', to: 'band' },
          { from: 'fizz', to: 'band' },
          { from: 'band', to: OUT },
        ],
      }),
    );
    expect(problems).toEqual([
      "ring (filter): a lowpass's q above 4 rings too loud",
      'fizz (noise): colour "blue" isn\'t one of white, pink, brown',
    ]);
  });

  it('refuses names a plain object only inherits, and a module that isn’t one, as a link could give them', () => {
    const tone = { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 440 };
    const problems = checkPatch(
      loose({
        modules: { tone, ghost: { kind: 'constructor' }, nothing: null, list: [tone] } as never,
        wires: [
          { from: 'toString', to: OUT },
          { from: 'tone', to: 'constructor' },
          { from: 'tone', to: 'tone', knob: 'constructor' as never },
        ],
        variation: [{ module: 'tone', knob: 'constructor' as never, share: 0.1 }],
        controls: [{ label: 'none', targets: [{ module: 'tone', knob: 'toString' as never, from: 0, to: 1 }] }],
      }),
    );
    expect(problems).toEqual([
      'nothing: a module is a kind and its knobs',
      'list: a module is a kind and its knobs',
      'ghost: no module kind "constructor"',
      'wire 1 (toString → out): no module "toString"',
      'wire 2 (tone → constructor): no module "constructor"',
      'wire 3 (tone → tone.constructor): tone (oscillator) has no knob "constructor"',
      'nothing goes out: the patch is silent',
      'variation: tone has no knob "constructor"',
      'control 1 (none): tone has no knob "toString"',
    ]);
  });

  it('refuses a wire into the q of a low-pass, which Web Audio reads in dB, and passes one into a band-pass’s', () => {
    const sweep = (type: string) =>
      checkPatch(
        loose({
          modules: {
            hiss: { kind: KIND.NOISE },
            revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 1, toMax: 30, curve: CURVE.LINEAR },
            wah: { kind: KIND.FILTER, type, cutoffHz: 800 } as never,
          },
          wires: [
            { from: 'revs', to: 'wah', knob: KNOB.Q },
            { from: 'hiss', to: 'wah' },
            { from: 'wah', to: OUT },
          ],
        }),
      );
    expect(sweep(FILTER.BANDPASS)).toEqual([]);
    expect(sweep(FILTER.LOWPASS)).toEqual([
      "wire 1 (revs → wah.q): only a bandpass's q can be wired: Web Audio reads a low- or high-pass's in dB",
    ]);
    expect(sweep(FILTER.HIGHPASS)).toEqual(sweep(FILTER.LOWPASS));
    expect(sweep(undefined as never)).toEqual(sweep(FILTER.LOWPASS)); // a filter is a low-pass when it doesn't say
  });

  it('reads an exponential input’s end that is left out as its default', () => {
    const revs = (ends: object) =>
      checkPatch(
        loose({
          modules: {
            tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE },
            revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, curve: CURVE.EXPONENTIAL, ...ends } as never,
          },
          wires: [
            { from: 'revs', to: 'tone', knob: KNOB.FREQUENCY_HZ },
            { from: 'tone', to: OUT },
          ],
        }),
      );
    expect(revs({ toMin: 10 })).toEqual([]); // toMax is 1 when left out
    // toMin is 0 when left out
    expect(revs({ toMax: 400 })).toEqual([
      'revs (input): an exponential curve needs toMin and toMax above 0',
      'tone (oscillator): its frequency-hz reaches 0..400, outside 1..20000 Hz',
    ]);
  });

  it('refuses a variation on a missing knob or past its share, and a mix it can’t play', () => {
    const problems = checkPatch({
      ...siren,
      variation: [
        { module: 'tone', knob: KNOB.CUTOFF_HZ, share: 0.1 },
        { module: 'tone', knob: KNOB.FREQUENCY_HZ, share: 0.8 },
      ],
      mix: {
        bus: 'radio' as never,
        gainDb: Number.NaN,
        positional: true,
        maxVoices: 0,
        priority: 9 as never,
        referenceM: 50,
      },
    });
    expect(problems).toEqual([
      'variation: tone has no knob "cutoff-hz"',
      'variation on tone.frequency-hz: a share is above 0 and at most 0.5',
      'mix: no bus "radio"',
      'mix: gainDb is -60 to 12',
      'mix: maxVoices is a whole number, 1 or more',
      'mix: priority is a tier (warning, reward, own-action, world, ambient), not "9"',
      'mix: a positional patch has referenceM above 0 and maxM at least as far',
    ]);
  });
});

describe('checkPatch: controls', () => {
  const pitch = { module: 'tone', knob: KNOB.FREQUENCY_HZ };

  it('passes controls that move the patch’s own knobs between values in their ranges', () => {
    const problems = checkPatch({
      ...siren,
      controls: [
        { label: 'pitch', help: 'the middle of the wail', group: 'Tone', targets: [{ ...pitch, from: 500, to: 1600 }] },
        { label: 'width', targets: [{ module: 'swing', knob: KNOB.DEPTH, from: 50, to: 700 }] },
      ],
    });
    expect(problems).toEqual([]);
  });

  it('refuses a control with no label or the same as another, an empty help or group, no knob, or a knob it lacks', () => {
    const problems = checkPatch({
      ...siren,
      controls: [
        { label: ' ', targets: [{ ...pitch, from: 500, to: 1600 }] },
        { label: 'pitch', help: '', group: '', targets: [{ ...pitch, from: 500, to: 1600 }] },
        { label: 'pitch', targets: [{ ...pitch, from: 500, to: 1600 }] },
        { label: 'nothing', targets: [] },
        { label: 'ghost', targets: [{ module: 'ghost', knob: KNOB.GAIN, from: 0, to: 1 }] },
        {
          label: 'twice',
          targets: [
            { ...pitch, from: 500, to: 1600 },
            { ...pitch, from: 600, to: 700 },
          ],
        },
      ],
    });
    expect(problems).toEqual([
      'control 1: a control has a label',
      'control 2 (pitch): its help is a line of text, not empty',
      'control 2 (pitch): its group is a name, not empty',
      'control 3 (pitch): another control has this label',
      'control 4 (nothing): it moves no knob',
      'control 5 (ghost): ghost has no knob "gain"',
      'control 6 (twice): it moves tone.frequency-hz twice',
    ]);
  });

  it('refuses a control whose end, with what the wiring adds, leaves the knob’s range, or on a knob an input replaces', () => {
    const throttle = { kind: KIND.INPUT, input: GAME_INPUT.THROTTLE, toMin: 300, toMax: 2500, curve: CURVE.LINEAR };
    const problems = checkPatch({
      ...siren,
      modules: { ...siren.modules, throttle } as typeof siren.modules,
      wires: [...siren.wires, { from: 'throttle', to: 'band', knob: KNOB.CUTOFF_HZ }] as typeof siren.wires,
      controls: [
        // the swing adds ±110 Hz: at 50 Hz the tone would swing down to -60 Hz
        { label: 'pitch', targets: [{ ...pitch, from: 50, to: 1600 }] },
        { label: 'width', targets: [{ module: 'swing', knob: KNOB.DEPTH, from: 0, to: 20000 }] },
        { label: 'horn', targets: [{ module: 'band', knob: KNOB.CUTOFF_HZ, from: 700, to: 2800 }] },
      ],
    });
    expect(problems).toEqual([
      'control 1 (pitch) at 0: tone (oscillator): its frequency-hz reaches -60..160, outside 1..20000 Hz',
      'control 2 (width) at 1: tone (oscillator): its frequency-hz reaches -19240..20760, outside 1..20000 Hz',
      "control 3 (horn): a game input replaces band.cutoff-hz, so the control can't move it",
    ]);
  });

  it('holds a control’s ends to its module’s own rules: a low-pass that rings, an exponential curve through 0', () => {
    const problems = checkPatch(
      loose({
        modules: {
          tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE },
          revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 50, toMax: 400, curve: CURVE.EXPONENTIAL },
          low: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 800, q: 1 },
        },
        wires: [
          { from: 'revs', to: 'tone', knob: KNOB.FREQUENCY_HZ },
          { from: 'tone', to: 'low' },
          { from: 'low', to: OUT },
        ],
        controls: [
          { label: 'edge', targets: [{ module: 'low', knob: KNOB.Q, from: 1, to: 4 }] },
          { label: 'ring', targets: [{ module: 'low', knob: KNOB.Q, from: 1, to: 30 }] },
          { label: 'idle', targets: [{ module: 'revs', knob: KNOB.TO_MIN, from: -5, to: 50 }] },
        ],
      }),
    );
    expect(problems).toEqual([
      "control 2 (ring) at 1: low (filter): a lowpass's q above 4 rings too loud",
      'control 3 (idle) at 0: revs (input): an exponential curve needs toMin and toMax above 0',
      'control 3 (idle) at 0: tone (oscillator): its frequency-hz reaches -5..400, outside 1..20000 Hz',
    ]);
  });

  it('refuses a control that would move a knob out of its range, and an empty variation group', () => {
    const problems = checkPatch({
      ...siren,
      variation: [{ ...pitch, share: 0.1, group: '' }],
      controls: [{ label: 'pitch', targets: [{ ...pitch, from: 0, to: 30000 }] }],
    });
    expect(problems).toEqual([
      'variation on tone.frequency-hz: a group is a name, not empty',
      'control 1 (pitch): tone.frequency-hz 0 is outside 1..20000 Hz',
      'control 1 (pitch): tone.frequency-hz 30000 is outside 1..20000 Hz',
    ]);
  });
});

describe('MODULE_KINDS', () => {
  it('gives every knob a default inside its own range, and a line of help', () => {
    for (const [kind, spec] of Object.entries(MODULE_KINDS))
      for (const [name, knob] of Object.entries(spec.knobs)) {
        expect(knob.min <= knob.default && knob.default <= knob.max, `${kind}.${name}`).toBe(true);
        expect(knob.help, `${kind}.${name}`).not.toBe('');
      }
  });

  it('gives every choice a default from its own options', () => {
    for (const [kind, spec] of Object.entries(MODULE_KINDS))
      for (const [name, c] of Object.entries(spec.choices)) expect(c.options, `${kind}.${name}`).toContain(c.default);
  });
});
