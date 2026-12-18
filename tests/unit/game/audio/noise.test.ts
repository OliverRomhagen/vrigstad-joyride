import { describe, expect, it } from 'vitest';
import { NoiseBank } from '#game/audio/noise';
import { NOISE } from '#game/sim/sounds/kinds';

// just enough of an audio context to make buffers: the noise bank only reads the rate and fills one channel
const contextAt = (sampleRate: number) =>
  ({
    sampleRate,
    createBuffer: (_channels: number, length: number) => {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    },
  }) as unknown as BaseAudioContext;

describe('NoiseBank', () => {
  it('loops coloured noise without a jump where it wraps', () => {
    const bank = new NoiseBank(contextAt(8000));
    for (const colour of [NOISE.PINK, NOISE.BROWN]) {
      const data = bank.buffer(colour).getChannelData(0);
      const last = data.length - 1;
      // the step from the last sample into the first, against the largest step anywhere inside the buffer
      let largest = 0;
      for (let i = 1; i <= last; i++) largest = Math.max(largest, Math.abs(data[i] - data[i - 1]));
      expect(Math.abs(data[0] - data[last])).toBeLessThanOrEqual(largest);
    }
  });
});
