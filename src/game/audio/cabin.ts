// Inside the car (#580): from the driver's seat the world is heard through the glass and the doors, duller and a little
// quieter, and the body booms low. One stage for the whole world's mix, ahead of the houses' echoes, not one per sound:
// a low-pass, a boom and a level, all open while you are outside, so outside it changes nothing.

/** the low-pass when outside: above hearing, so it passes everything (Hz) */
const OPEN_HZ = 20000;
/** the glass and the doors take the highs: the low-pass from the driver's seat (Hz) */
const INSIDE_HZ = 2000;
/** a Butterworth low-pass, no bump at the cutoff: q 0.71, which Web Audio reads in dB for a low-pass */
const LOWPASS_Q = 20 * Math.log10(Math.SQRT1_2);
/** the cabin booms around this note (Hz), as a car's body does, this many dB over the rest */
const BOOM_HZ = 110;
const BOOM_Q = 1.2;
const BOOM_DB = 4;
/** what the world loses through the body, × it: −4 dB */
const INSIDE_LEVEL = 0.63;
/** a change of view crosses over with this time constant (s): settled in about 150 ms, without a click */
const CROSS_S = 0.05;

export class Cabin {
  private on = false;
  private lowpass: BiquadFilterNode | null = null;
  private boom: BiquadFilterNode | null = null;
  private level: GainNode | null = null;

  /** Whether the ears are in the driver's seat. */
  get inside(): boolean {
    return this.on;
  }
  set inside(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    this.apply(CROSS_S);
  }

  /** Makes the nodes: what comes in goes on to `destination`, through the body while inside. Returns the way in. */
  connect(ctx: BaseAudioContext, destination: AudioNode): AudioNode {
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = LOWPASS_Q;
    const boom = ctx.createBiquadFilter();
    boom.type = 'peaking';
    boom.frequency.value = BOOM_HZ;
    boom.Q.value = BOOM_Q;
    const level = ctx.createGain();
    lowpass.connect(boom).connect(level).connect(destination);
    this.lowpass = lowpass;
    this.boom = boom;
    this.level = level;
    this.apply(0);
    return lowpass;
  }

  private apply(crossS: number) {
    const { lowpass, boom, level, on } = this;
    if (!lowpass || !boom || !level) return;
    const now = lowpass.context.currentTime;
    set(lowpass.frequency, on ? INSIDE_HZ : OPEN_HZ, now, crossS);
    set(boom.gain, on ? BOOM_DB : 0, now, crossS);
    set(level.gain, on ? INSIDE_LEVEL : 1, now, crossS);
  }
}

function set(param: AudioParam, value: number, now: number, crossS: number) {
  if (crossS > 0) param.setTargetAtTime(value, now, crossS);
  else param.value = value;
}
