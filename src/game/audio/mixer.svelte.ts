// The mixer (#580): every voice plays into its patch's bus, and the buses into the master, which ends in a limiter.
// A strip's volume and mute are `$state`, so a panel that shows them follows a change made anywhere (the settings, the
// console, the studio). The mixer is a plain object, not Svelte context: the game loop reaches it outside any
// component. It holds its values before there is an audio context, and makes its nodes when it is given one.
import { FILTER } from '#game/sim/sounds/kinds';
import { BUS, type Bus } from '#game/sim/sounds/patch';
import { Cabin } from './cabin';
import { Space } from './space';

/** a volume moved while sound plays glides with this time constant (s), so a slider drag doesn't click */
const GLIDE_S = 0.015;
/** the master's soft clip is a straight line up to this level, then rounds off so nothing passes 1 */
const CLIP_KNEE = 0.7;
const CLIP_POINTS = 2049;
/**
 * a shaper holds its curve's end for anything past ±1, a hard clip: the mix goes in × 1/this, and the curve spans this
 * much, so up to +12 dB over full scale still rounds off
 */
const CLIP_HEADROOM = 4;
/**
 * the music plays through a loudspeaker's band (Hz): a radio's or a fairground's, not a studio's, so it sits behind the
 * world rather than on top of it, and leaves the engine's low end and the clicks' top to them
 */
const MUSIC_LOW_HZ = 250;
const MUSIC_HIGH_HZ = 5000;
/** each edge a plain second-order roll-off, no peak (Q in dB, as Web Audio reads a low- or high-pass's) */
const MUSIC_EDGE_Q_DB = 0;

/** One fader: a bus, or the master. */
class Strip {
  private level = $state(1);
  private isMuted = $state(false);
  private node: GainNode | null = null;

  /** × what comes in, 0 to 1 */
  get volume(): number {
    return this.level;
  }
  set volume(share: number) {
    if (!Number.isFinite(share)) return;
    this.level = Math.min(1, Math.max(0, share));
    this.apply();
  }

  get muted(): boolean {
    return this.isMuted;
  }
  set muted(on: boolean) {
    this.isMuted = on;
    this.apply();
  }

  /** Makes its node, at the volume it has, and plays it into `destination`. */
  connect(ctx: BaseAudioContext, destination: AudioNode): GainNode {
    this.node = ctx.createGain();
    this.node.gain.value = this.heard;
    this.node.connect(destination);
    return this.node;
  }

  private get heard() {
    return this.isMuted ? 0 : this.level;
  }

  private apply() {
    this.node?.gain.setTargetAtTime(this.heard, this.node.context.currentTime, GLIDE_S);
  }
}

export class Mixer {
  readonly master = new Strip();
  readonly buses: Readonly<Record<Bus, Strip>> = {
    [BUS.ENGINE]: new Strip(),
    [BUS.EFFECTS]: new Strip(),
    [BUS.VOICE]: new Strip(),
    [BUS.AMBIENCE]: new Strip(),
    [BUS.UI]: new Strip(),
    [BUS.MUSIC]: new Strip(),
    [BUS.WORLD_MUSIC]: new Strip(),
  };
  /** where the world's buses are heard: everything but the menus and the place's beds comes back off the houses near you */
  readonly space = new Space();
  /** the driver's seat: the world through the car's body, ahead of the space */
  readonly cabin = new Cabin();
  /**
   * the driver's seat for the place's beds, which skip the space: a bed is the place itself, its own space in it (the
   * wood's echo), and the houses' echo on it would be a second copy of the place, panned to a wall
   */
  private readonly placeCabin = new Cabin();
  private inputByBus: Record<Bus, GainNode> | null = null;

  /**
   * Makes the nodes in `ctx`: the world's buses through the cabin and the space into the master, the ambience bus through
   * a cabin of its own straight into it, the menus' straight into it, the music's through a loudspeaker's band (the
   * world's music, a box in the village, is a world bus: through the cabin and off the houses, its bass kept), and the
   * master through the limiter to the speakers, or to `destination` when one is given (the studio meters the mix).
   */
  connect(ctx: BaseAudioContext, destination: AudioNode = ctx.destination) {
    // A soft clip, not Web Audio's compressor: in Chrome that one cut a 50 ms click to a third even below its
    // threshold (found in the studio's prototype). Here a short sound plays as loud as it is, and one that runs away
    // can't pass 1.
    const limiter = ctx.createWaveShaper();
    limiter.curve = clipCurve();
    limiter.oversample = '2x';
    limiter.connect(destination);
    const headroom = ctx.createGain();
    headroom.gain.value = 1 / CLIP_HEADROOM;
    headroom.connect(limiter);
    const master = this.master.connect(ctx, headroom);
    const inputs = {} as Record<Bus, GainNode>;
    const world = this.cabin.connect(ctx, this.space.connect(ctx, master));
    const place = this.placeCabin.connect(ctx, master);
    // the menus are no place in the village: they play straight into the master; the music too, through its loudspeaker
    const music = loudspeaker(ctx, master);
    const into = (bus: Bus) =>
      bus === BUS.UI ? master : bus === BUS.MUSIC ? music : bus === BUS.AMBIENCE ? place : world;
    for (const bus of Object.values(BUS)) inputs[bus] = this.buses[bus].connect(ctx, into(bus));
    this.inputByBus = inputs;
  }

  /** Whether the ears are in the driver's seat: the world duller through the body, and the houses' echoes fainter. */
  get inside(): boolean {
    return this.cabin.inside;
  }
  set inside(on: boolean) {
    this.cabin.inside = on;
    this.placeCabin.inside = on;
    this.space.inside = on;
  }

  /** Where a voice on `bus` plays into. Only once `connect` has made the nodes. */
  input(bus: Bus): AudioNode {
    if (!this.inputByBus) throw new Error('the mixer has no audio context yet');
    return this.inputByBus[bus];
  }
}

// the music's band: a high-pass and a low-pass in a row, into `destination`; returns the way in
function loudspeaker(ctx: BaseAudioContext, destination: AudioNode): AudioNode {
  const low = ctx.createBiquadFilter();
  low.type = FILTER.HIGHPASS;
  low.frequency.value = MUSIC_LOW_HZ;
  low.Q.value = MUSIC_EDGE_Q_DB;
  const high = ctx.createBiquadFilter();
  high.type = FILTER.LOWPASS;
  high.frequency.value = MUSIC_HIGH_HZ;
  high.Q.value = MUSIC_EDGE_Q_DB;
  low.connect(high).connect(destination);
  return low;
}

function clipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(CLIP_POINTS);
  for (let i = 0; i < CLIP_POINTS; i++) {
    // the curve's −1..1 is the mix's −CLIP_HEADROOM..CLIP_HEADROOM, after the headroom gain
    const x = ((i / (CLIP_POINTS - 1)) * 2 - 1) * CLIP_HEADROOM;
    const a = Math.abs(x);
    const y = a <= CLIP_KNEE ? a : CLIP_KNEE + (1 - CLIP_KNEE) * Math.tanh((a - CLIP_KNEE) / (1 - CLIP_KNEE));
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}
