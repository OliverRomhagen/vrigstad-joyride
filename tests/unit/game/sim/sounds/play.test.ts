import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import { CURVE, GAME_INPUT, KIND, KNOB, WAVE } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { BUS, definePatch, type InputModule, type Mix, OUT, PRIORITY } from '#game/sim/sounds/patch';
import { knobValue, mapInput, oneShotLengthS, rollTake, settleInputs, shaperAt } from '#game/sim/sounds/play';

const FLAT: Mix = { bus: BUS.EFFECTS, gainDb: -6, positional: false, maxVoices: 3, priority: PRIORITY.OWN_ACTION };

// two tones that vary together, and a third on its own
const chord = definePatch({
  modules: {
    low: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 100 },
    high: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 200 },
    top: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 19000 },
    amp: { kind: KIND.ENVELOPE, delayS: 0.3, attackS: 0.01, holdS: 0.2, releaseS: 0.5, depth: 1 },
    blip: { kind: KIND.ENVELOPE, attackS: 0.01, releaseS: 0.02, depth: 1 },
  },
  wires: [{ from: 'low', to: OUT }],
  isLoop: false,
  variation: [
    { module: 'low', knob: KNOB.FREQUENCY_HZ, share: 0.1, group: 'pitch' },
    { module: 'high', knob: KNOB.FREQUENCY_HZ, share: 0.1, group: 'pitch' },
    { module: 'top', knob: KNOB.FREQUENCY_HZ, share: 0.5 },
  ],
  mix: FLAT,
});

// gives the numbers it is made with, in order, then the last one again
const rolls = (...values: number[]) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

describe('knobValue', () => {
  it('reads a knob the module gives, and its kind’s default when it leaves it out', () => {
    expect(knobValue(chord.modules.amp, KNOB.RELEASE_S)).toBe(0.5);
    expect(knobValue(chord.modules.blip, KNOB.HOLD_S)).toBe(0);
    expect(knobValue(chord.modules.low, KNOB.RATIO)).toBe(1);
    expect(() => knobValue(chord.modules.low, KNOB.CUTOFF_HZ)).toThrow('oscillator: no knob "cutoff-hz"');
  });
});

describe('rollTake', () => {
  it('rolls each variation once, entries of one group together, and leaves the patch as it was', () => {
    // 1 is the top of a roll, which is the share above the value; 0 the bottom
    const take = rollTake(chord, rolls(1, 0));
    expect(knobValue(take.low, KNOB.FREQUENCY_HZ)).toBeCloseTo(110);
    expect(knobValue(take.high, KNOB.FREQUENCY_HZ)).toBeCloseTo(220); // the same roll as low: still an octave apart
    expect(knobValue(take.top, KNOB.FREQUENCY_HZ)).toBeCloseTo(9500); // its own roll
    expect(knobValue(chord.modules.low, KNOB.FREQUENCY_HZ)).toBe(100);
    expect(rollTake(chord, rolls(0.5)).low).toEqual(chord.modules.low); // the middle of a roll is the knob as set
  });

  it('keeps a rolled value inside its knob’s range', () => {
    expect(knobValue(rollTake(chord, rolls(1)).top, KNOB.FREQUENCY_HZ)).toBe(20000); // 28500 rolled
  });
});

describe('oneShotLengthS', () => {
  it('is the longest envelope, from the start of its delay to the end of its release', () => {
    expect(oneShotLengthS(chord.modules)).toBeCloseTo(0.3 + 0.01 + 0.2 + 0.5);
    expect(oneShotLengthS({ low: chord.modules.low })).toBe(0);
  });

  it('rings on after the envelope until its echo has died away', () => {
    const env = chord.modules;
    // 0.3 at 0.17 s apart: 0.3^4 is under 1%, so the first repeat and four more
    const echo = { kind: KIND.DELAY, timeS: 0.17, feedback: 0.3, mix: 0.25 } as const;
    expect(oneShotLengthS({ ...env, echo })).toBeCloseTo(0.3 + 0.01 + 0.2 + 0.5 + 0.17 * 5);
    // no feedback: one repeat
    expect(oneShotLengthS({ ...env, echo: { ...echo, feedback: 0 } })).toBeCloseTo(1.01 + 0.17);
    // the longest echo the knobs allow holds the voice 3 s at most
    expect(oneShotLengthS({ ...env, echo: { ...echo, timeS: 2, feedback: 0.95 } })).toBeCloseTo(1.01 + 3);
    // an echo with no envelope to sound through it still lasts nothing
    expect(oneShotLengthS({ echo })).toBe(0);
  });
});

describe('mapInput', () => {
  const revs: InputModule = { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 45, toMax: 180, curve: CURVE.LINEAR };

  it('maps a share onto the input’s range, in a line or by ratio, and holds the share inside 0 to 1', () => {
    expect(mapInput(revs, 0)).toBe(45);
    expect(mapInput(revs, 0.5)).toBeCloseTo(112.5);
    expect(mapInput(revs, 1)).toBe(180);
    expect(mapInput(revs, 1.4)).toBe(180);
    expect(mapInput(revs, -1)).toBe(45);
    // by ratio, halfway is the octave between 45 and 180
    expect(mapInput({ ...revs, curve: CURVE.EXPONENTIAL }, 0.5)).toBeCloseTo(90);
    // an exponential curve from 0 has no ratio: a patch that got past checkPatch still maps
    expect(mapInput({ ...revs, toMin: 0, curve: CURVE.EXPONENTIAL }, 0.5)).toBeCloseTo(90);
  });

  it('carries an exponential-below curve on under its low end, down to −1, where the others hold at their end', () => {
    const below: InputModule = { ...revs, curve: CURVE.EXPONENTIAL_BELOW };
    // the revs under idle as the starter turns the engine: half a share below is an octave under 45
    expect(mapInput(below, -0.5)).toBeCloseTo(22.5);
    expect(mapInput(below, -1)).toBeCloseTo(11.25);
    expect(mapInput(below, -3)).toBeCloseTo(11.25);
    expect(mapInput(below, 0.5)).toBeCloseTo(90); // above 0 it is the exponential curve
    expect(mapInput({ ...revs, curve: CURVE.EXPONENTIAL }, -0.5)).toBe(45);
    expect(mapInput(revs, -0.5)).toBe(45);
  });
});

describe('shaperAt', () => {
  it('is a straight line at drive 0, and rounds the loud parts off as drive rises, never past 1', () => {
    expect(shaperAt(0, 0.4)).toBe(0.4);
    expect(shaperAt(0, -1)).toBe(-1);
    expect(shaperAt(1, 1)).toBeCloseTo(1);
    expect(shaperAt(1, 0.1)).toBeCloseTo(Math.tanh(5)); // k = 50: a quiet sample is already near the top
    expect(shaperAt(0.3, -0.5)).toBeCloseTo(-shaperAt(0.3, 0.5)); // the same both ways
    expect(shaperAt(0.3, 0.5)).toBeGreaterThan(0.5);
  });
});

describe('settleInputs', () => {
  const hit = (isLoop: boolean) =>
    definePatch({
      modules: {
        thud: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 100 },
        level: { kind: KIND.GAIN, gain: 0 },
        amp: { kind: KIND.ENVELOPE, attackS: 0.01, releaseS: 0.1, depth: 1 },
        hard: { kind: KIND.INPUT, input: GAME_INPUT.IMPACT, toMin: 0.2, toMax: 1, curve: CURVE.LINEAR },
      },
      wires: [
        { from: 'thud', to: 'level' },
        { from: 'amp', to: 'level', knob: KNOB.GAIN },
        { from: 'hard', to: 'amp', knob: KNOB.DEPTH },
        { from: 'level', to: OUT },
      ],
      isLoop,
      mix: FLAT,
    });

  it('writes a one-shot’s inputs into the knobs they set, and leaves them out with their wires', () => {
    const patch = hit(false);
    const modules = rollTake(patch, () => 0.5);
    const wires = settleInputs(patch, modules, { [GAME_INPUT.IMPACT]: 0.5 });
    expect(modules.hard).toBeUndefined();
    expect(knobValue(modules.amp, KNOB.DEPTH)).toBeCloseTo(0.6);
    expect(wires.some(w => w.from === 'hard')).toBe(false);
    expect(wires).toHaveLength(3);
    expect(patch.modules.hard).toBeDefined(); // the patch itself is as it was
  });

  it('keeps an input it can’t settle, with all its wires', () => {
    const patch = hit(false);
    // a knob the envelope doesn't have, as only an unchecked patch could give
    const odd = { ...patch, wires: [...patch.wires, { from: 'hard', to: 'thud', knob: KNOB.Q }] };
    const modules = rollTake(odd, () => 0.5);
    const wires = settleInputs(odd, modules, { [GAME_INPUT.IMPACT]: 0.5 });
    expect(wires.filter(wire => wire.from === 'hard')).toHaveLength(2);
    expect(modules.hard).toBeDefined();
  });

  it('keeps a loop’s inputs, which follow the game every frame', () => {
    const patch = hit(true);
    const modules = rollTake(patch, () => 0.5);
    expect(settleInputs(patch, modules, { [GAME_INPUT.IMPACT]: 0.5 })).toBe(patch.wires);
    expect(modules.hard).toBeDefined();
  });
});

describe('the library', () => {
  it('holds only patches that can be played, under kebab-case ids', () => {
    for (const [id, patch] of Object.entries(SOUNDS)) {
      expect(checkPatch(patch), id).toEqual([]);
      expect(id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
    }
  });

  it('keeps the warning tier for the siren and the "no", above every other sound it has', () => {
    // the sounds the tier is for, by their ids once they are in the library: the "no" isn't yet
    const WARNINGS: string[] = [SOUND.SIREN];
    const warnings = Object.entries(SOUNDS).filter(([, patch]) => patch.mix.priority === PRIORITY.WARNING);
    expect(warnings.map(([id]) => id).filter(id => !WARNINGS.includes(id))).toEqual([]);
  });
});
