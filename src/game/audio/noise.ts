// The noise every patch's noise module plays: one long buffer per colour, made the first time a sound needs it and
// shared by every voice after.
import { NOISE, type NoiseColour } from '#game/sim/sounds/kinds';
import { makeRnd } from '#world/random';

/** Seconds of noise: long enough that a slow random gate (birdsong, lapping water) doesn't audibly repeat as it loops. */
export const NOISE_LENGTH_S = 10;
// the same hiss in every browser and on every visit, so a sound tuned in the studio is the sound heard in the game
const NOISE_SEED = 0x9e3779b9;

export class NoiseBank {
  private readonly bufferByColour = new Map<NoiseColour, AudioBuffer>();

  constructor(private readonly ctx: BaseAudioContext) {}

  buffer(colour: NoiseColour): AudioBuffer {
    let buffer = this.bufferByColour.get(colour);
    if (!buffer) {
      const { sampleRate } = this.ctx;
      buffer = this.ctx.createBuffer(1, NOISE_LENGTH_S * sampleRate, sampleRate);
      fill(buffer.getChannelData(0), colour);
      this.bufferByColour.set(colour, buffer);
    }
    return buffer;
  }
}

function fill(data: Float32Array, colour: NoiseColour) {
  const rnd = makeRnd(NOISE_SEED);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = rnd() * 2 - 1;
    if (colour === NOISE.PINK) {
      // Paul Kellet's economy pink filter
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
    } else if (colour === NOISE.BROWN) {
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = brown * 3.5;
    } else data[i] = white;
  }
}
