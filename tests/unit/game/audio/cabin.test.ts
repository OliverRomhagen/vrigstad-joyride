import { describe, expect, it } from 'vitest';
import { Cabin } from '#game/audio/cabin';
import { type FakeNode, fakeContext } from './fake-context';

function cabinOf() {
  const ctx = fakeContext();
  const cabin = new Cabin();
  const out = ctx.createGain();
  const lowpass = cabin.connect(ctx.asContext, out as unknown as AudioNode) as unknown as FakeNode;
  const boom = lowpass.to[0] as FakeNode;
  const level = boom.to[0] as FakeNode;
  return { cabin, out, lowpass, boom, level };
}

describe('Cabin', () => {
  it('changes nothing while you are outside: open to every pitch, no boom, the level as it is', () => {
    const { lowpass, boom, level, out } = cabinOf();
    expect(level.to[0]).toBe(out);
    expect(lowpass.type).toBe('lowpass');
    expect(lowpass.frequency.value).toBe(20000);
    expect(boom.gain.value).toBe(0);
    expect(level.gain.value).toBe(1);
  });

  it('from the driver’s seat takes the highs, booms low and is quieter, crossing over without a click', () => {
    const { cabin, lowpass, boom, level } = cabinOf();
    cabin.inside = true;
    expect(lowpass.frequency.target).toBe(2000);
    expect(boom.type).toBe('peaking');
    expect(boom.frequency.value).toBe(110);
    expect(boom.gain.target).toBe(4);
    expect(level.gain.target).toBeCloseTo(0.63);
    expect(level.gain.scheduled.at(-1)?.[0]).toBe('setTargetAtTime');

    cabin.inside = false;
    expect(lowpass.frequency.target).toBe(20000);
    expect(level.gain.target).toBe(1);
  });
});
