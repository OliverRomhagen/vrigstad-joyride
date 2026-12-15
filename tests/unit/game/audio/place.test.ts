import { describe, expect, it } from 'vitest';
import { Ears } from '#game/audio/place';
import { fakeContext } from './fake-context';

describe('Ears', () => {
  it('holds where the camera is before there is a context, and gives it to the context as it is made', () => {
    const ears = new Ears();
    ears.set(10, 3, -4, 1, 0, 0);
    expect(ears.distanceTo({ x: 10, y: 3, z: 8 })).toBe(12);

    const ctx = fakeContext();
    ears.connect(ctx.asContext);
    const { listener } = ctx;
    expect([listener.positionX.value, listener.positionY.value, listener.positionZ.value]).toEqual([10, 3, -4]);
    expect([listener.forwardX.value, listener.forwardY.value, listener.forwardZ.value]).toEqual([1, 0, 0]);
    expect([listener.upX.value, listener.upY.value, listener.upZ.value]).toEqual([0, 1, 0]); // y is up
  });

  it('follows the camera each frame with a short glide, not a step', () => {
    const ears = new Ears();
    const ctx = fakeContext();
    ears.connect(ctx.asContext);
    ctx.currentTime = 2;
    ears.set(1, 2, 3, 0, 0, -1);
    expect(ctx.listener.positionX.scheduled).toEqual([['setTargetAtTime', 1, 2, 0.03]]);
    expect(ctx.listener.forwardZ.target).toBe(-1);
  });

  it('places the ears with an older Firefox’s two calls, where it has no parameters for them', () => {
    const calls: number[][] = [];
    const listener = {
      setPosition: (...at: number[]) => void calls.push(at),
      setOrientation: (...to: number[]) => void calls.push(to),
    };
    const ears = new Ears();
    ears.connect({ currentTime: 0, listener } as unknown as BaseAudioContext);
    ears.set(1, 2, 3, 0, 0, -1);
    expect(calls.slice(-2)).toEqual([
      [1, 2, 3],
      [0, 0, -1, 0, 1, 0],
    ]);
  });
});
