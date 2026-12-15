// The recorded-engine lab (?lab=recorded-engine, #1332): the Volvo 240's engine played from recordings of real ones
// instead of synthesized, to compare the two by ear. Three loops cut from Freesound recordings (credited in LICENSE)
// at steady revs, each sped up or slowed down to the revs the car has, and the two nearest them crossfaded. The engine
// sound (engine-sound.ts) drives it with the same inputs as the synthesized one. A trial, not the file module #1332
// plans for the patch format: nothing here is a patch, so the studio and `sound set` can't touch it.
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import type { Mix } from '#game/sim/sounds/patch';
import type { WorldPoint } from './place';
import type { BuiltVoice, BuiltVoiceOut, PlayingSound, SoundPlayer } from './player';
// the files are served beside the page, not inlined into it, so only the lab downloads them (vite.config.ts)
import highUrl from './recordings/volvo240-high.wav';
import idleUrl from './recordings/volvo240-idle.wav';
import midUrl from './recordings/volvo240-mid.wav';
import { CUT_FADE_S, holdAt, type InputShares } from './voice';

/** One loop: a recording at steady revs, and the rpm it was made at (its firing rate × 30, a four-stroke four). */
export interface EngineLoop {
  url: string;
  rpm: number;
  /** its balance against the others (dB): they are cut to the same loudness, and a revving engine is louder */
  gainDb: number;
}

/**
 * The Volvo 240's loops, lowest first: a 1990 240's smooth idle (j_soundeffects, Freesound 843896), an '83 245 held
 * a little above idle in a garage (nissse, 39882), and a 240 revved near 4 800 rpm (j_soundeffects, 639227).
 */
export const VOLVO240_LOOPS: readonly EngineLoop[] = [
  { url: idleUrl, rpm: 960, gainDb: 0 },
  { url: midUrl, rpm: 1310, gainDb: 0 },
  { url: highUrl, rpm: 4800, gainDb: 5 },
];

/** the revs at the revs input's 0 and 1: a B230F idles near 900 rpm and pulls to about 5 500 */
const IDLE_RPM = 900;
const TOP_RPM = 5500;
/** a loop is played no slower or faster than this share of its own speed: beyond, it is a different sound */
const MIN_RATE = 0.25;
const MAX_RATE = 4;
/** the throttle opens the sound from this low-pass cutoff to this (Hz): off the throttle the engine is muffled */
const CLOSED_HZ = 1600;
const OPEN_HZ = 9000;
/** and lifts it this much (dB): the engine under load is louder than the same revs coasting */
const THROTTLE_DB = 4;
/** the revs and the throttle glide with this time constant (s), so a frame's step isn't heard as one */
const GLIDE_S = 0.04;
/** a stopped engine dies away with this time constant (s), and its nodes stop after this many of them */
const STOP_S = 0.12;
const STOP_CONSTANTS = 5;
/** it fades in with this time constant (s): each loop starts mid-wave, and a step from silence to it clicks */
const FADE_IN_S = 0.003;

const gainOf = (db: number) => 10 ** (db / 20);

/** The rpm the revs input's share stands for: below 0 is under idle, as the starter turns it (revs.ts). */
export const rpmOf = (revs: number) => IDLE_RPM * (TOP_RPM / IDLE_RPM) ** Math.min(1, Math.max(-1, revs));

/**
 * Each loop's share of the sound at `rpm`, from the rpm each was made at (lowest first): the two either side of it,
 * crossfaded with equal power by where it lies between them on a log scale, as pitch is heard. Below the lowest or
 * above the highest, that one alone.
 */
export function loopShares(loopRpms: readonly number[], rpm: number, shares: number[] = []): number[] {
  shares.length = loopRpms.length;
  shares.fill(0);
  const above = loopRpms.findIndex(r => r >= rpm);
  if (above <= 0) shares[above === 0 ? 0 : loopRpms.length - 1] = 1;
  else {
    const t = Math.log(rpm / loopRpms[above - 1]) / Math.log(loopRpms[above] / loopRpms[above - 1]);
    shares[above - 1] = Math.cos((t * Math.PI) / 2);
    shares[above] = Math.sin((t * Math.PI) / 2);
  }
  return shares;
}

/** Fetches and decodes the loops. Their samples don't belong to a context, so the player's own can play them. */
export async function loadLoops(loops: readonly EngineLoop[]): Promise<AudioBuffer[]> {
  const decoder = new OfflineAudioContext(1, 1, 22050);
  return Promise.all(
    loops.map(async loop => {
      const response = await fetch(loop.url);
      if (!response.ok) throw new Error(`${loop.url}: ${response.status}`);
      return decoder.decodeAudioData(await response.arrayBuffer());
    }),
  );
}

/** The recorded engine as the engine sound asks for it: which cars it plays for, and a voice for one. */
export class RecordedEngine {
  constructor(
    private readonly player: Pick<SoundPlayer, 'playBuilt'>,
    private readonly loops: readonly EngineLoop[],
    private readonly buffers: readonly AudioBuffer[],
    /** how the synthesized engine it stands in for sits in the mix: its bus, loudness, distance and priority */
    private readonly mix: Mix,
    /** the cars whose engine it is */
    readonly plays: (car: object) => boolean,
    /** its own stream of numbers in [0, 1), for where in its loops each play starts */
    private readonly rnd: () => number,
  ) {}

  play(shares: InputShares, at: Readonly<WorldPoint>): PlayingSound | null {
    return this.player.playBuilt(
      'engine-recorded',
      this.mix,
      out => new LoopVoice(out, this.loops, this.buffers, this.mix.gainDb, this.rnd),
      shares,
      at,
    );
  }
}

/** The loops playing together, each at the speed that puts it at the car's revs, mixed by how near they are. */
class LoopVoice implements BuiltVoice {
  ended: (() => void) | null = null;
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly tone: BiquadFilterNode;
  private readonly sources: AudioBufferSourceNode[];
  private readonly levels: GainNode[];
  private readonly gain: number;
  private readonly rpms: readonly number[];
  // each loop's share, filled in each frame rather than made anew
  private readonly shares: number[] = [];
  private stopping = false;
  private over = false;

  constructor(
    { ctx, destination }: BuiltVoiceOut,
    private readonly loops: readonly EngineLoop[],
    buffers: readonly AudioBuffer[],
    gainDb: number,
    private readonly rnd: () => number,
  ) {
    this.ctx = ctx;
    this.gain = gainOf(gainDb);
    this.rpms = loops.map(l => l.rpm);
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.5;
    this.tone.connect(this.output).connect(destination);
    this.sources = buffers.map(buffer => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      return source;
    });
    this.levels = this.sources.map(source => {
      const level = ctx.createGain();
      level.gain.value = 0;
      source.connect(level).connect(this.tone);
      return level;
    });
    this.sources[0].onended = this.release;
  }

  start(at: number, shares: InputShares) {
    this.follow(shares, at, 0);
    this.output.gain.setValueAtTime(0, at);
    this.output.gain.setTargetAtTime(this.gain, at, FADE_IN_S);
    // each from its own place in its loop, so two plays don't begin on the same bang
    for (const source of this.sources) source.start(at, this.rnd() * (source.buffer?.duration ?? 0));
  }

  get isEnding(): boolean {
    return this.stopping || this.over;
  }

  setInputs(shares: InputShares) {
    if (!this.stopping) this.follow(shares, this.ctx.currentTime, GLIDE_S);
  }

  stop(at = this.ctx.currentTime) {
    if (this.stopping) return;
    this.stopping = true;
    const now = Math.max(at, this.ctx.currentTime);
    holdAt(this.output.gain, now, this.gain); // past the fade-in by then, or so close that holding at the top won't click
    this.output.gain.setTargetAtTime(0, now, STOP_S);
    this.endAt(now + STOP_S * STOP_CONSTANTS);
  }

  cut() {
    if (this.over) return;
    this.stopping = true;
    const now = this.ctx.currentTime;
    holdAt(this.output.gain, now, this.gain);
    this.output.gain.setTargetAtTime(0, now, CUT_FADE_S / 6);
    this.endAt(now + CUT_FADE_S);
  }

  // every loop's speed and level, and the tone, to the game's values at `at`; gliding unless `glideS` is 0
  private follow(shares: InputShares, at: number, glideS: number) {
    const rpm = rpmOf(shares[GAME_INPUT.REVS] ?? 0);
    const throttle = Math.min(1, Math.max(0, shares[GAME_INPUT.THROTTLE] ?? 0));
    loopShares(this.rpms, rpm, this.shares);
    for (let i = 0; i < this.loops.length; i++) {
      const loop = this.loops[i];
      this.set(this.sources[i].playbackRate, Math.min(MAX_RATE, Math.max(MIN_RATE, rpm / loop.rpm)), at, glideS);
      this.set(this.levels[i].gain, this.shares[i] * gainOf(loop.gainDb + THROTTLE_DB * (throttle - 1)), at, glideS);
    }
    this.set(this.tone.frequency, CLOSED_HZ * (OPEN_HZ / CLOSED_HZ) ** throttle, at, glideS);
  }

  // a glide drops the one the last frame asked for where the browser can, so they don't pile up on the parameter
  private set(param: AudioParam, value: number, at: number, glideS: number) {
    if (glideS <= 0) {
      param.setValueAtTime(value, at);
      return;
    }
    holdAt(param, at);
    param.setTargetAtTime(value, at, glideS);
  }

  private endAt(at: number) {
    for (const source of this.sources) source.stop(at);
  }

  private release = () => {
    if (this.over) return;
    this.over = true;
    this.output.disconnect();
    this.ended?.();
  };
}
