import { describe, expect, it } from 'vitest';
import { NOISE_LENGTH_S, NoiseBank } from '#game/audio/noise';
import { Voice } from '#game/audio/voice';
import { CURVE, FILTER, GAME_INPUT, KIND, KNOB, NOISE, WAVE } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { BUS, definePatch, type Mix, OUT, type Patch, PRIORITY } from '#game/sim/sounds/patch';
import { rollTake } from '#game/sim/sounds/play';
import { type FakeContext, type FakeNode, fakeContext } from './fake-context';

const FLAT: Mix = { bus: BUS.EFFECTS, gainDb: -6, positional: false, maxVoices: 3, priority: PRIORITY.OWN_ACTION };

// an engine in small: a tone an octave down whose pitch the revs give, through a low-pass, wobbling in loudness
const hum = definePatch({
  modules: {
    revs: { kind: KIND.INPUT, input: GAME_INPUT.REVS, toMin: 45, toMax: 180, curve: CURVE.EXPONENTIAL, smoothS: 0.06 },
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SAW, frequencyHz: 440, ratio: 0.5 },
    load: { kind: KIND.FILTER, type: FILTER.LOWPASS, cutoffHz: 800, q: 2 },
    wobble: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 25, depth: 0.1 },
    level: { kind: KIND.GAIN, gain: 0 },
    amp: { kind: KIND.ENVELOPE, attackS: 0.1, releaseS: 0.4, depth: 0.8 },
  },
  wires: [
    { from: 'revs', to: 'tone', knob: KNOB.FREQUENCY_HZ },
    { from: 'tone', to: 'load' },
    { from: 'load', to: 'level' },
    { from: 'wobble', to: 'level', knob: KNOB.GAIN },
    { from: 'amp', to: 'level', knob: KNOB.GAIN },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: { ...FLAT, bus: BUS.ENGINE },
});

function voiceOf(patch: Patch, rnd = () => 0.25) {
  const ctx = fakeContext();
  const bus = ctx.createGain();
  const voice = new Voice(patch, patch.modules, bus as unknown as AudioNode, {
    ctx: ctx.asContext,
    noise: new NoiseBank(ctx.asContext),
    rnd,
  });
  // the voice's own output is the first node it makes, after the bus
  return { ctx, bus, voice, output: ctx.made[1] };
}
const sources = (ctx: FakeContext) => ctx.made.filter(n => n.startedAt !== null);

describe('an oscillator with a pattern', () => {
  it('plays the pattern as its wave, made once a context for every voice that plays it', () => {
    const patterned = definePatch({
      ...hum,
      modules: { ...hum.modules, tone: { ...hum.modules.tone, pattern: [1, 0.4] } },
    });
    const { ctx, voice } = voiceOf(patterned);
    const tone = ctx.made.find(n => n.kind === 'oscillator') as FakeNode;
    expect(tone.periodicWave).toMatchObject({ real: expect.any(Float32Array) });
    voice.stop();
    const again = new Voice(patterned, patterned.modules, ctx.createGain() as unknown as AudioNode, {
      ctx: ctx.asContext,
      noise: new NoiseBank(ctx.asContext),
      rnd: () => 0.25,
    });
    const waves = ctx.made.filter(n => n.periodicWave !== null).map(n => n.periodicWave);
    expect(waves).toEqual([tone.periodicWave, tone.periodicWave]);
    expect(waves[1]).toBe(waves[0]);
    again.stop();
  });

  it('keeps its pattern when a wave is chosen, and says it isn’t heard', () => {
    const patterned = definePatch({
      ...hum,
      modules: { ...hum.modules, tone: { ...hum.modules.tone, pattern: [1, 0.4] } },
    });
    const { ctx, voice } = voiceOf(patterned, () => 0.25);
    const tone = ctx.made.find(n => n.kind === 'oscillator') as FakeNode;
    const takes = ctx.made.filter(n => n.periodicWave !== null).length;
    const wave = tone.periodicWave;
    expect(voice.setChoice('tone', 'wave', WAVE.SQUARE)).toBe(false);
    expect(tone.type).not.toBe('square');
    expect(tone.periodicWave).toBe(wave);
    expect(ctx.made.filter(n => n.periodicWave !== null)).toHaveLength(takes);
  });
});

describe('Voice', () => {
  it('plays the click: every source starts on the same sample and stops once its longest envelope has fallen', () => {
    const { ctx, bus, voice, output } = voiceOf(SOUNDS[SOUND.CLICK]);
    expect(output.to).toEqual([bus]);
    expect(output.gain.value).toBe(1); // 0 dB
    expect(sources(ctx)).toEqual([]); // silent until it is started

    let ended = 0;
    voice.ended = () => ended++;
    voice.start(2);
    // the tone and its two envelopes, the noise and its one
    expect(sources(ctx).map(n => n.kind)).toEqual(['oscillator', 'constant', 'constant', 'buffer-source', 'constant']);
    for (const node of sources(ctx)) expect(node.startedAt).toBe(2);
    const [noise] = ctx.of('buffer-source');
    expect(noise.loop).toBe(true);
    expect(noise.offsetS).toBe(0.25 * NOISE_LENGTH_S); // somewhere of its own in the buffer
    // tone-amp: attack 0.002, no hold, release 0.015, the longest of the four
    for (const node of sources(ctx)) expect(node.stopAt).toBeCloseTo(2 + 0.002 + 0.015 + 0.05);

    expect(output.isDisconnected).toBe(false);
    ctx.endSources();
    ctx.endSources(); // a second `ended` changes nothing
    expect(output.isDisconnected).toBe(true);
    expect(ended).toBe(1);
  });

  it('schedules a one-shot’s envelope: up in its attack, held, then a fall that ends at 0', () => {
    const blip = definePatch({
      modules: {
        tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 600 },
        level: { kind: KIND.GAIN, gain: 0 },
        amp: { kind: KIND.ENVELOPE, delayS: 0.3, attackS: 0.01, holdS: 0.2, releaseS: 0.5, depth: 0.6 },
      },
      wires: [
        { from: 'tone', to: 'level' },
        { from: 'amp', to: 'level', knob: KNOB.GAIN },
        { from: 'level', to: OUT },
      ],
      isLoop: false,
      mix: FLAT,
    });
    const { ctx, voice, output } = voiceOf(blip);
    expect(output.gain.value).toBeCloseTo(0.501); // −6 dB
    voice.start(1);
    const [shape] = ctx.of('constant');
    const at = (n: number) => expect.closeTo(n, 6);
    expect(shape.offset.scheduled).toEqual([
      ['setValueAtTime', 0, at(1.3)],
      ['linearRampToValueAtTime', 1, at(1.31)],
      ['setValueAtTime', 1, at(1.51)],
      ['setTargetAtTime', 0, at(1.51), at(0.1)],
      ['setValueAtTime', 0, at(2.01)],
    ]);
    // the shape goes through its depth into the gain's own parameter, which adds it to the gain's 0
    const depth = shape.to[0] as FakeNode;
    expect(depth.gain.value).toBe(0.6);
    const level = ctx.of('gain').find(n => n.to.includes(output));
    expect(depth.to).toEqual([level?.gain]);
  });

  it('builds each kind as Web Audio reads it: a ratio as detune, a low-pass’s q in dB, an input in place of the knob', () => {
    const { ctx, voice } = voiceOf(hum);
    const [tone, wobble] = ctx.of('oscillator');
    expect(tone.type).toBe('sawtooth');
    expect(tone.detune.value).toBeCloseTo(-1200); // an octave down, whatever its frequency is
    expect(tone.frequency.value).toBe(0); // the input replaces the 440
    expect(wobble.frequency.value).toBe(25);
    const [load] = ctx.of('filter');
    expect(load.type).toBe('lowpass');
    expect(load.Q.value).toBeCloseTo(20 * Math.log10(2));

    voice.start(0, { [GAME_INPUT.REVS]: 0.5 });
    const revs = ctx.of('constant').find(n => n.to.includes(tone.frequency));
    expect(revs?.offset.target).toBeCloseTo(90); // halfway by ratio between 45 and 180
    // a loop's envelope goes up and stays
    const amp = ctx.of('constant').find(n => n !== revs);
    expect(amp?.offset.scheduled.map(s => s[0])).toEqual(['setValueAtTime', 'linearRampToValueAtTime']);
    for (const node of sources(ctx)) expect(node.stopAt).toBeNull();
  });

  it('wires into a detune: an input takes the detune over, keeping the ratio, and an LFO adds to it', () => {
    const bent = definePatch({
      modules: {
        doppler: { kind: KIND.INPUT, input: GAME_INPUT.APPROACH, toMin: -200, toMax: 200, curve: CURVE.LINEAR },
        drift: { kind: KIND.LFO, wave: WAVE.SINE, rateHz: 0.05, depth: 100 },
        tone: { kind: KIND.OSCILLATOR, wave: WAVE.SQUARE, frequencyHz: 1000, detuneCents: 50, ratio: 2 },
        other: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 300, detuneCents: 30 },
        level: { kind: KIND.GAIN, gain: 0.5 },
      },
      wires: [
        { from: 'doppler', to: 'tone', knob: KNOB.DETUNE_CENTS },
        { from: 'drift', to: 'other', knob: KNOB.DETUNE_CENTS },
        { from: 'tone', to: 'level' },
        { from: 'other', to: 'level' },
        { from: 'level', to: OUT },
      ],
      isLoop: true,
      mix: FLAT,
    });
    const { ctx, voice } = voiceOf(bent);
    const [, tone, other] = ctx.of('oscillator');
    expect(tone.detune.value).toBeCloseTo(1200); // the input replaces the 50 cents, the octave up stays
    expect(other.detune.value).toBe(30); // an LFO adds to the detune's own value
    expect(ctx.made.some(n => n.to.includes(other.detune))).toBe(true); // through the drift's depth
    voice.start(0, { [GAME_INPUT.APPROACH]: 0.75 });
    const doppler = ctx.of('constant').find(n => n.to.includes(tone.detune));
    expect(doppler?.offset.target).toBeCloseTo(100);
  });

  it('follows the game’s values while it plays, dropping the glide of the frame before', () => {
    const { ctx, voice } = voiceOf(hum);
    voice.start(0);
    const [tone] = ctx.of('oscillator');
    const revs = ctx.of('constant').find(n => n.to.includes(tone.frequency)) as FakeNode;
    ctx.currentTime = 3;
    voice.setInputs({ [GAME_INPUT.REVS]: 1 });
    expect(revs.offset.scheduled.slice(-2)).toEqual([
      ['cancelAndHoldAtTime', 3],
      ['setTargetAtTime', 180, 3, 0.02], // a third of its smoothing time
    ]);
    voice.setInputs({}); // a value the game doesn't give is 0
    expect(revs.offset.target).toBe(45);
  });

  it('lets a loop’s envelopes fall when it is stopped, then ends it', () => {
    const { ctx, voice, output } = voiceOf(hum);
    voice.start(0);
    ctx.currentTime = 5;
    voice.stop();
    const [tone] = ctx.of('oscillator');
    const amp = ctx.of('constant').find(n => !n.to.includes(tone.frequency)) as FakeNode;
    expect(amp.offset.scheduled.slice(-2)).toEqual([
      ['cancelAndHoldAtTime', 5],
      ['setTargetAtTime', 0, 5, expect.closeTo(0.08, 6)],
    ]);
    expect(output.gain.scheduled).toEqual([['setTargetAtTime', 0, 5, expect.closeTo(0.1, 6)]]);
    for (const node of sources(ctx)) expect(node.stopAt).toBeCloseTo(5 + 0.4 + 0.05);
    ctx.currentTime = 5.1;
    voice.stop(); // already falling: nothing is scheduled again
    expect(output.gain.scheduled).toHaveLength(1);
    ctx.endSources();
    expect(output.isDisconnected).toBe(true);
  });

  it('stops a loop inside its attack from where the envelope has got to, in a browser that can’t hold a parameter', () => {
    const { ctx, voice } = voiceOf(hum);
    const [tone] = ctx.of('oscillator');
    const amp = ctx.of('constant').find(n => !n.to.includes(tone.frequency)) as FakeNode;
    const revs = ctx.of('constant').find(n => n !== amp) as FakeNode;
    // Firefox: no cancelAndHoldAtTime, and a parameter's value doesn't follow what was scheduled (it stays 0 here)
    for (const node of [amp, revs]) node.offset.cancelAndHoldAtTime = undefined as never;
    voice.start(1);
    ctx.currentTime = 1.025; // a quarter of the way up its 0.1 s attack
    voice.setInputs({ [GAME_INPUT.REVS]: 1 });
    // nothing is dropped and nothing is read: the new glide starts from where the last one is
    expect(revs.offset.scheduled.at(-1)).toEqual(['setTargetAtTime', 180, 1.025, 0.02]);
    expect(revs.offset.scheduled.map(s => s[0])).not.toContain('cancelScheduledValues');
    voice.stop();
    expect(amp.offset.scheduled.slice(-3)).toEqual([
      ['cancelScheduledValues', 1.025],
      ['setValueAtTime', expect.closeTo(0.25, 6), 1.025],
      ['setTargetAtTime', 0, 1.025, expect.closeTo(0.08, 6)],
    ]);
  });

  it('stops a loop at a time to come, from where its envelope will be then', () => {
    const { ctx, voice, output } = voiceOf(hum);
    voice.start(0);
    ctx.currentTime = 1;
    voice.stop(3);
    const [tone] = ctx.of('oscillator');
    const amp = ctx.of('constant').find(n => !n.to.includes(tone.frequency)) as FakeNode;
    expect(amp.offset.scheduled.slice(-2)).toEqual([
      ['cancelAndHoldAtTime', 3],
      ['setTargetAtTime', 0, 3, expect.closeTo(0.08, 6)],
    ]);
    expect(output.gain.scheduled).toEqual([['setTargetAtTime', 0, 3, expect.closeTo(0.1, 6)]]);
    for (const node of sources(ctx)) expect(node.stopAt).toBeCloseTo(3 + 0.4 + 0.05);
  });

  it('cuts a voice within a few milliseconds, without a step', () => {
    const { ctx, voice, output } = voiceOf(hum);
    voice.start(0);
    ctx.currentTime = 2;
    voice.cut();
    expect(output.gain.scheduled).toEqual([
      ['cancelScheduledValues', 2],
      ['setTargetAtTime', 0, 2, 0.01],
    ]);
    for (const node of sources(ctx)) expect(node.stopAt).toBeCloseTo(2.06);
    ctx.endSources();
    voice.cut(); // over: nothing more to cut
    expect(output.gain.scheduled).toHaveLength(2);
  });

  it('builds an echo with its feedback inside it, and grit as a curve from −1 to 1', () => {
    const exhaust = definePatch({
      modules: {
        hiss: { kind: KIND.NOISE, colour: NOISE.BROWN },
        grit: { kind: KIND.SHAPER, drive: 0 },
        pipe: { kind: KIND.DELAY, timeS: 0.006, feedback: 0.45, mix: 0.4 },
      },
      wires: [
        { from: 'hiss', to: 'grit' },
        { from: 'grit', to: 'pipe' },
        { from: 'pipe', to: OUT },
        { from: 'ghost' as 'hiss', to: OUT }, // no such module: left out, and the rest plays
      ],
      isLoop: true,
      mix: FLAT,
    });
    const { ctx, output } = voiceOf(exhaust);
    const [shaper] = ctx.of('shaper');
    const curve = shaper.curve as Float32Array;
    expect([curve[0], curve[(curve.length - 1) / 2], curve.at(-1)]).toEqual([-1, 0, 1]); // drive 0: a straight line
    const [delay] = ctx.of('delay');
    expect(delay.delayTime.value).toBeCloseTo(0.006);
    const feedback = delay.to.find(n => (n as FakeNode).to?.includes(delay)) as FakeNode;
    expect(feedback.gain.value).toBe(0.45);
    // the sound itself at 0.6 and its echo at 0.4, into one way out
    const out = ctx.of('gain').find(n => n.to.includes(output)) as FakeNode;
    const mixed = ctx.of('gain').filter(n => n.to.includes(out));
    expect(mixed.map(n => n.gain.value).sort()).toEqual([0.4, 0.6]);
  });

  it('gives an echo that is all echo no way round its delay, so a loop wired back through it plays', () => {
    const ring = definePatch({
      modules: {
        hiss: { kind: KIND.NOISE },
        sum: { kind: KIND.GAIN, gain: 0.5 },
        echo: { kind: KIND.DELAY, timeS: 0.3, feedback: 0, mix: 1 },
      },
      wires: [
        { from: 'hiss', to: 'sum' },
        { from: 'sum', to: 'echo' },
        { from: 'echo', to: 'sum' },
        { from: 'sum', to: OUT },
      ],
      isLoop: true,
      mix: FLAT,
    });
    const { ctx } = voiceOf(ring);
    const [delay] = ctx.of('delay');
    // Web Audio mutes a loop with no delay in it, going by the connections: from the echo's way in, the only way on is the delay
    const wayIn = ctx.made.find(n => n.to.includes(delay) && n.kind === 'gain' && !delay.to.includes(n)) as FakeNode;
    expect(wayIn.to).toEqual([delay]);
  });
});

describe('Voice.setKnob', () => {
  // its own copy of the modules, as a play has, since a knob set is written into them
  function playing() {
    const ctx = fakeContext();
    const voice = new Voice(
      hum,
      rollTake(hum, () => 0.5),
      ctx.createGain() as unknown as AudioNode,
      {
        ctx: ctx.asContext,
        noise: new NoiseBank(ctx.asContext),
        rnd: () => 0.5,
      },
    );
    voice.start(0, { [GAME_INPUT.REVS]: 0.5 });
    ctx.currentTime = 2;
    return { ctx, voice };
  }

  it('glides a parameter to its new value while the voice plays', () => {
    const { ctx, voice } = playing();
    expect(voice.setKnob('load', KNOB.CUTOFF_HZ, 1500)).toBe(true);
    expect(ctx.of('filter')[0].frequency.scheduled).toEqual([['setTargetAtTime', 1500, 2, 0.015]]);
    expect(hum.modules.load).toMatchObject({ cutoffHz: 800 }); // the patch itself is the bank's to change
  });

  it('writes a ratio as detune and a low-pass’s q in dB, as it built them', () => {
    const { ctx, voice } = playing();
    expect(voice.setKnob('tone', KNOB.RATIO, 2)).toBe(true);
    expect(ctx.of('oscillator')[0].detune.target).toBeCloseTo(1200);
    expect(voice.setKnob('tone', KNOB.DETUNE_CENTS, 10)).toBe(true);
    expect(ctx.of('oscillator')[0].detune.target).toBeCloseTo(1210);
    expect(voice.setKnob('load', KNOB.Q, 4)).toBe(true);
    expect(ctx.of('filter')[0].Q.target).toBeCloseTo(20 * Math.log10(4));
  });

  it('moves where an input lands when its mapping changes, and leaves a knob an input drives to the input', () => {
    const { ctx, voice } = playing();
    const [tone] = ctx.of('oscillator');
    const revs = ctx.of('constant').find(n => n.to.includes(tone.frequency)) as FakeNode;
    expect(voice.setKnob('revs', KNOB.TO_MAX, 720)).toBe(true);
    expect(revs.offset.target).toBeCloseTo(180); // halfway by ratio between 45 and 720
    expect(voice.setKnob('tone', KNOB.FREQUENCY_HZ, 999)).toBe(true);
    expect(tone.frequency.scheduled).toEqual([]); // the revs are its value: nothing is written over them
  });

  it('says when a knob is only read as a sound starts, or isn’t there', () => {
    const { voice } = playing();
    expect(voice.setKnob('amp', KNOB.RELEASE_S, 1)).toBe(false);
    expect(voice.setKnob('ghost', KNOB.GAIN, 1)).toBe(false);
    expect(voice.setKnob('tone', KNOB.CUTOFF_HZ, 1)).toBe(false);
  });

  it('oversamples grit only while its drive bends the sound, as the knob turns too', () => {
    const gritty = definePatch({
      modules: { hiss: { kind: KIND.NOISE }, grit: { kind: KIND.SHAPER, drive: 0 } },
      wires: [
        { from: 'hiss', to: 'grit' },
        { from: 'grit', to: OUT },
      ],
      isLoop: true,
      mix: FLAT,
    });
    const { ctx, voice } = voiceOf(gritty);
    const [shaper] = ctx.of('shaper');
    expect(shaper.oversample).toBe('');
    expect(voice.setKnob('grit', KNOB.DRIVE, 0.5)).toBe(true);
    expect(shaper.oversample).toBe('4x');
    voice.setKnob('grit', KNOB.DRIVE, 0);
    expect(shaper.oversample).toBe('none');
  });
});

describe('Voice.setChoice and setLevel', () => {
  function playing() {
    const ctx = fakeContext();
    const voice = new Voice(
      hum,
      rollTake(hum, () => 0.5),
      ctx.createGain() as unknown as AudioNode,
      { ctx: ctx.asContext, noise: new NoiseBank(ctx.asContext), rnd: () => 0.5 },
    );
    voice.start(0, { [GAME_INPUT.REVS]: 0.5 });
    ctx.currentTime = 2;
    return { ctx, voice, output: ctx.made[1] };
  }

  it('changes a tone’s or an LFO’s wave while it plays', () => {
    const { ctx, voice } = playing();
    const [tone, wobble] = ctx.of('oscillator');
    expect(voice.setChoice('tone', 'wave', WAVE.SQUARE)).toBe(true);
    expect(tone.type).toBe('square');
    expect(voice.setChoice('wobble', 'wave', WAVE.TRIANGLE)).toBe(true);
    expect(wobble.type).toBe('triangle');
    expect(hum.modules.tone).toMatchObject({ wave: WAVE.SAW }); // the patch itself is the bank's to change
  });

  it('writes a filter’s q again in the new type’s unit, at once with the type', () => {
    const { ctx, voice } = playing();
    const [load] = ctx.of('filter');
    expect(voice.setChoice('load', 'type', FILTER.BANDPASS)).toBe(true);
    expect(load.type).toBe('bandpass');
    // a band-pass's q as it is, with no glide in which the old unit's q is read in the new one
    expect(load.Q.scheduled).toEqual([
      ['cancelScheduledValues', 2],
      ['setValueAtTime', 2, 2],
    ]);
  });

  it('moves where an input lands when it reads another value from the game', () => {
    const { ctx, voice } = playing();
    const [tone] = ctx.of('oscillator');
    const revs = ctx.of('constant').find(n => n.to.includes(tone.frequency)) as FakeNode;
    expect(voice.setChoice('revs', 'input', GAME_INPUT.SPEED)).toBe(true);
    expect(revs.offset.target).toBe(45); // no speed given: 0
  });

  it('says when a choice waits for the next play, or isn’t there', () => {
    const hiss = definePatch({
      modules: { hiss: { kind: KIND.NOISE, colour: NOISE.WHITE } },
      wires: [{ from: 'hiss', to: OUT }],
      isLoop: true,
      mix: FLAT,
    });
    const { voice } = voiceOf(hiss);
    expect(voice.setChoice('hiss', 'colour', NOISE.PINK)).toBe(false); // its buffer is picked as it is built
    expect(voice.setChoice('hiss', 'wave', WAVE.SINE)).toBe(false);
    expect(voice.setChoice('ghost', 'wave', WAVE.SINE)).toBe(false);
    const { voice: humming } = playing();
    expect(humming.setChoice('tone', 'wave', 'bell')).toBe(false);
  });

  it('glides its level in the mix, and leaves a voice on its way out to its fade', () => {
    const { voice, output } = playing();
    expect(voice.setLevel(0)).toBe(true);
    expect(output.gain.scheduled).toEqual([['setTargetAtTime', 1, 2, 0.015]]);
    voice.stop();
    expect(voice.setLevel(-3)).toBe(false);
    expect(output.gain.target).toBe(0);
  });
});

describe('NoiseBank', () => {
  it('makes ten seconds of each colour once, the same on every visit', () => {
    const ctx = fakeContext();
    const bank = new NoiseBank(ctx.asContext);
    const white = bank.buffer(NOISE.WHITE);
    expect(white.length).toBe(NOISE_LENGTH_S * ctx.sampleRate);
    expect(bank.buffer(NOISE.WHITE)).toBe(white);
    const again = new NoiseBank(fakeContext().asContext).buffer(NOISE.WHITE);
    expect(again.getChannelData(0)).toEqual(white.getChannelData(0));
    for (const colour of Object.values(NOISE)) {
      const data = bank.buffer(colour).getChannelData(0);
      const peak = data.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
      expect(peak, colour).toBeGreaterThan(0.2);
      expect(peak, colour).toBeLessThanOrEqual(1.2);
    }
  });
});
