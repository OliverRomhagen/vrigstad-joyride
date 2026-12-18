import { describe, expect, it } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { SPACE_RANGE_M, Space } from '#game/audio/space';
import { BUS } from '#game/sim/sounds/patch';
import { type FakeNode, fakeContext } from './fake-context';

const NONE = Number.POSITIVE_INFINITY;

function spaceOf() {
  const ctx = fakeContext();
  const space = new Space();
  const out = ctx.createGain();
  const input = space.connect(ctx.asContext, out as unknown as AudioNode) as unknown as FakeNode;
  const [left, right] = ctx.of('delay');
  // each side: delay → tone → place → level
  const levelOf = (delay: FakeNode) => ((delay.to[0] as FakeNode).to[0] as FakeNode).to[0] as FakeNode;
  const panOf = (delay: FakeNode) => (delay.to[0] as FakeNode).to[0] as FakeNode;
  return { ctx, space, input, out, left, right, levelOf, panOf };
}

describe('Space', () => {
  it('passes the sound on as it is, and by way of a wall on each side, silent until there is one', () => {
    const { input, out, left, right, levelOf, panOf } = spaceOf();
    expect(input.to.map(n => n === out || n === left || n === right)).toEqual([true, true, true]);
    expect(panOf(left).pan.value).toBeLessThan(0);
    expect(panOf(right).pan.value).toBe(-panOf(left).pan.value);
    for (const side of [left, right]) {
      expect(levelOf(side).to[0]).toBe(out);
      expect(levelOf(side).gain.value).toBe(0);
      expect(levelOf(side).gain.target).toBe(0);
    }
  });

  it('brings a wall’s echo back later the farther it is, there and back at the speed of sound, and quieter', () => {
    const { space, left, right, levelOf } = spaceOf();
    space.set({ leftM: 5, rightM: 30 });
    expect(left.delayTime.target).toBeCloseTo(10 / 343);
    expect(right.delayTime.target).toBeCloseTo(60 / 343);
    const near = levelOf(left).gain.target as number;
    const far = levelOf(right).gain.target as number;
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    expect(near).toBeLessThan(0.4); // never as loud as the sound itself
  });

  it('sends nothing back from a side with no wall in range, and leaves its delay where it was', () => {
    const { ctx, space, left, right, levelOf } = spaceOf();
    space.set({ leftM: 12, rightM: NONE });
    expect(levelOf(right).gain.target).toBe(0);
    expect(right.delayTime.scheduled).toEqual([]);
    space.set({ leftM: SPACE_RANGE_M, rightM: NONE }); // a field
    expect(levelOf(left).gain.target).toBe(0);
    expect(left.delayTime.target).toBeCloseTo(24 / 343); // still where the last wall was
    // the next wall, once the echo has faded, is set at once: no glide there, which would sweep the pitch
    ctx.currentTime = 1;
    space.set({ leftM: 40, rightM: NONE });
    expect(left.delayTime.scheduled.at(-1)).toEqual(['setValueAtTime', expect.closeTo(80 / 343, 6), 1]);
    space.set({ leftM: 39.5, rightM: NONE }); // passing along it, a little nearer: this one glides
    expect(left.delayTime.scheduled.at(-1)?.[0]).toBe('setTargetAtTime');
  });

  it('ducks a heard echo while its delay jumps to a wall much nearer or farther, rather than bending its pitch', () => {
    const { ctx, space, left, levelOf } = spaceOf();
    space.set({ leftM: 10, rightM: NONE });
    const level = levelOf(left).gain;
    const heard = level.target as number;
    ctx.currentTime = 2;
    space.set({ leftM: 30, rightM: NONE }); // the next house along stands back from the street
    expect(left.delayTime.scheduled.slice(-2)).toEqual([
      ['cancelScheduledValues', 2],
      ['setValueAtTime', expect.closeTo(60 / 343, 6), 2.05],
    ]);
    expect(level.scheduled.slice(-3)).toEqual([
      ['cancelScheduledValues', 2],
      ['setTargetAtTime', 0, 2, expect.any(Number)],
      ['setTargetAtTime', expect.any(Number), 2.05, expect.any(Number)],
    ]);
    expect(level.target).toBeGreaterThan(0);
    expect(level.target).toBeLessThan(heard); // farther, so quieter
  });

  it('takes a ducked echo out of range with nothing left to bring it back', () => {
    const { ctx, space, left, levelOf } = spaceOf();
    space.set({ leftM: 10, rightM: NONE });
    ctx.currentTime = 2;
    space.set({ leftM: 30, rightM: NONE }); // ducked, back in at 2.05
    ctx.currentTime = 2.03;
    space.set({ leftM: NONE, rightM: NONE });
    const level = levelOf(left).gain;
    expect(level.scheduled.slice(-2)).toEqual([
      ['cancelScheduledValues', 2.03],
      ['setTargetAtTime', 0, 2.03, expect.any(Number)],
    ]);
  });

  it('keeps a duck waiting to jump when the walls are set again before it, jumping to the newest wall', () => {
    for (const nextM of [30, 45]) {
      const { ctx, space, left, levelOf } = spaceOf();
      space.set({ leftM: 10, rightM: NONE });
      ctx.currentTime = 2;
      space.set({ leftM: 30, rightM: NONE });
      ctx.currentTime = 2.03;
      space.set({ leftM: nextM, rightM: NONE });
      expect(left.delayTime.scheduled.slice(-2)).toEqual([
        ['cancelScheduledValues', 2.03],
        ['setValueAtTime', expect.closeTo((2 * nextM) / 343, 6), 2.05],
      ]);
      const level = levelOf(left).gain;
      expect(level.scheduled.slice(-2)).toEqual([
        ['cancelScheduledValues', 2.03],
        ['setTargetAtTime', expect.any(Number), 2.05, expect.any(Number)],
      ]);
      space.inside = true; // the seat changes inside the duck too
      expect(left.delayTime.scheduled.at(-1)).toEqual(['setValueAtTime', expect.closeTo((2 * nextM) / 343, 6), 2.05]);
      expect(level.scheduled.at(-1)?.[2]).toBe(2.05);
    }
  });

  it('counts an echo silent only once it has faded: a wall back in range before then is ducked, not set at once', () => {
    const { ctx, space, left } = spaceOf();
    space.set({ leftM: 10, rightM: NONE });
    ctx.currentTime = 1;
    space.set({ leftM: NONE, rightM: NONE }); // a gap between houses
    ctx.currentTime = 1.1;
    space.set({ leftM: 40, rightM: NONE }); // still fading: a jump now would be heard
    expect(left.delayTime.scheduled.at(-1)).toEqual([
      'setValueAtTime',
      expect.closeTo(80 / 343, 6),
      expect.closeTo(1.15, 6),
    ]);
    ctx.currentTime = 2;
    space.set({ leftM: NONE, rightM: NONE });
    space.set({ leftM: NONE, rightM: NONE }); // still out of range: it is silent from when it left, not from now
    ctx.currentTime = 2.7;
    space.set({ leftM: 10, rightM: NONE });
    expect(left.delayTime.scheduled.at(-1)).toEqual(['setValueAtTime', expect.closeTo(20 / 343, 6), 2.7]);
  });

  it('plays the mix dry when it is switched off, and takes the walls up again when on', () => {
    const { space, left, levelOf } = spaceOf();
    space.set({ leftM: 5, rightM: 5 });
    space.enabled = false;
    expect(levelOf(left).gain.target).toBe(0);
    space.enabled = true;
    expect(space.enabled).toBe(true);
    expect(levelOf(left).gain.target).toBeGreaterThan(0);
  });

  it('holds the walls it is given before there is an audio context', () => {
    const space = new Space();
    space.set({ leftM: 5, rightM: NONE });
    const ctx = fakeContext();
    space.connect(ctx.asContext, ctx.createGain() as unknown as AudioNode);
    expect(ctx.of('delay')[0].delayTime.target).toBeCloseTo(10 / 343);
  });

  it('from the driver’s seat brings the walls back fainter and duller, still there', () => {
    const { space, left, levelOf } = spaceOf();
    space.set({ leftM: 5, rightM: NONE });
    const outside = levelOf(left).gain.target as number;
    space.inside = true;
    expect(levelOf(left).gain.target).toBeCloseTo(outside * 0.3);
    expect((left.to[0] as FakeNode).frequency.target).toBe(900);
    space.inside = false;
    expect(levelOf(left).gain.target).toBeCloseTo(outside);
    expect((left.to[0] as FakeNode).frequency.target).toBe(1800);
  });

  it('takes the seat into account when the sound starts there', () => {
    const ctx = fakeContext();
    const space = new Space();
    space.inside = true;
    space.connect(ctx.asContext, ctx.createGain() as unknown as AudioNode);
    expect((ctx.of('delay')[0].to[0] as FakeNode).frequency.value).toBe(900);
  });

  it('sends nothing back off a wall so close its echo would only sweep like a flanger, and fades one in further off', () => {
    const { space, left, right, levelOf } = spaceOf();
    space.set({ leftM: 1.5, rightM: 3 }); // back in 9 ms and in 17 ms
    expect(levelOf(left).gain.target).toBe(0);
    const fading = levelOf(right).gain.target as number;
    space.set({ leftM: 1.5, rightM: 5 }); // back in 29 ms: heard as an echo
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(levelOf(right).gain.target as number);
  });
});

describe('Mixer and the space', () => {
  it('sends the world’s buses through the space, and the beds’ and the menus’ around it to the master', () => {
    const ctx = fakeContext();
    const mixer = new Mixer();
    mixer.connect(ctx.asContext);
    const [limiter] = ctx.of('shaper');
    // the master, then the headroom ahead of the limiter
    const headroom = ctx.of('gain').find(n => n.to.includes(limiter)) as FakeNode;
    expect(headroom.gain.value).toBe(0.25);
    const master = ctx.of('gain').find(n => n.to.includes(headroom)) as FakeNode;
    const ui = mixer.input(BUS.UI) as unknown as FakeNode;
    const engine = mixer.input(BUS.ENGINE) as unknown as FakeNode;
    expect(ui.to[0]).toBe(master);
    // through the cabin first: its low-pass, its boom and its level (cabin.test.ts)
    const cabin = engine.to[0] as FakeNode;
    const world = ((cabin.to[0] as FakeNode).to[0] as FakeNode).to[0] as FakeNode;
    expect(world).not.toBe(master);
    expect(world.to.includes(master)).toBe(true);
    expect(world.to).toHaveLength(3); // on as it is, and to each wall
    for (const bus of [BUS.EFFECTS, BUS.VOICE]) expect((mixer.input(bus) as unknown as FakeNode).to[0]).toBe(cabin);
    // the place's beds through a cabin of their own, then straight to the master: no echo off the houses
    const placeCabin = (mixer.input(BUS.AMBIENCE) as unknown as FakeNode).to[0] as FakeNode;
    expect(placeCabin).not.toBe(cabin);
    expect(((placeCabin.to[0] as FakeNode).to[0] as FakeNode).to).toEqual([master]);
    // and it is in the driver's seat with the rest of the world: its low-pass closes as the world's does
    mixer.inside = true;
    expect(placeCabin.frequency.target).toBe(2000);
  });
});
