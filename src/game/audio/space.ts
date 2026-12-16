// Where the world's sounds are heard (#580, docs/plans/audio.md, "Space"): a sound with nothing round it plays inside
// the listener's head. Here everything on the world's buses also comes back off the nearest house on either side, as
// it does in a street: later the farther the wall is, quieter, duller, and from that side. No walls in range, as in a
// field, and nothing comes back. One stage for the whole mix, not one per sound: two delays, whatever is playing.
import type { WallsBeside } from '#world/walls';

/** How far a wall can be and still send sound back (m): past it the echo is too faint and too late to place a sound. */
export const SPACE_RANGE_M = 60;

/** What `?space=` takes. */
export const SpaceSetting = { OFF: 'off' } as const;

/** the speed of sound in air (m/s) */
const SOUND_MS = 343;
/** how much of the sound comes back off a wall right beside you, × the sound itself; it falls to nothing at the range */
const REFLECTION = 0.12;
/** a wall's echo fades faster than in a line with distance: the sound spreads on the way there and back */
const FALLOFF_POWER = 1.5;
/** what comes back is duller than what went out: a wall and the air take the highs (Hz) */
const REFLECTION_TONE_HZ = 1800;
/** how far to its side each wall's echo is heard, 0 in the middle to 1 hard over */
const SIDE_PAN = 0.75;
/** the shortest echo (s): a wall closer than a metre is a car's length of delay all the same */
const MIN_DELAY_S = 0.006;
/** the delay a node is made to hold (s): the range, there and back */
const MAX_DELAY_S = (2 * SPACE_RANGE_M) / SOUND_MS + 0.05;
/** a wall's echo moves to its new time and level with these time constants (s): slow, so a house passing doesn't warble */
const TIME_GLIDE_S = 0.5;
const LEVEL_GLIDE_S = 0.12;
/**
 * the most a heard echo's time may glide (s): a delay that changes while sound runs through it bends its pitch by the
 * rate it changes at. 6 ms over a half-second glide (TIME_GLIDE_S) bends it about 1 % at the start and less after, too
 * little to hear under an engine; 20 ms over a quarter second bent it 8 %, heard as a house passing. A bigger jump, the
 * nearest wall now another house, is made under a duck instead
 */
const GLIDE_MAX_S = 0.006;
/** how long the echo is ducked to silence while its delay jumps (s): short enough to pass as the walls changing */
const DUCK_S = 0.05;
/** a level gliding to 0 is silent this many of its time constants on: e^−5, under 1 % */
const SILENT_AFTER_GLIDES = 5;
/**
 * from the driver's seat the houses are heard through the glass: their echoes × this (−10 dB), duller (Hz), still
 * there so a street sounds unlike a field; and crossing over as the view changes (s)
 */
const INSIDE_ECHO = 0.3;
/**
 * an echo back sooner than this (s) isn't heard as one: mixed with the sound it colours it, and as you drive past a
 * house it sweeps like a flanger, a whoosh. It fades in from nothing at the first to full at the second
 */
const COMB_UNDER_S = 0.012;
const ECHO_FROM_S = 0.025;
const INSIDE_TONE_HZ = 900;
const INSIDE_CROSS_S = 0.05;

interface Side {
  delay: DelayNode;
  tone: BiquadFilterNode;
  level: GainNode;
  /** from when, on the audio clock (s), the echo is silent, so its delay can jump unheard; Infinity while a wall is heard */
  silentFrom: number;
  /** the time the delay is going to (s) */
  timeS: number;
  /** when, on the audio clock (s), a ducked echo's delay jumps and it fades back in; past, when none is waiting */
  jumpAt: number;
}

export class Space {
  private left: Side | null = null;
  private right: Side | null = null;
  private on = true;
  private isInside = false;
  private readonly walls: WallsBeside = { leftM: Number.POSITIVE_INFINITY, rightM: Number.POSITIVE_INFINITY };

  /** Whether walls send sound back. Off: the mix plays dry, to hear what the space adds. */
  get enabled(): boolean {
    return this.on;
  }
  set enabled(on: boolean) {
    this.on = on;
    this.apply();
  }

  /** Whether the ears are in the driver's seat. */
  get inside(): boolean {
    return this.isInside;
  }
  set inside(on: boolean) {
    if (on === this.isInside) return;
    this.isInside = on;
    for (const side of [this.left, this.right])
      side?.tone.frequency.setTargetAtTime(
        on ? INSIDE_TONE_HZ : REFLECTION_TONE_HZ,
        side.tone.context.currentTime,
        INSIDE_CROSS_S,
      );
    this.apply();
  }

  /** Makes the nodes: what comes in goes on to `destination` as it is, and by way of each wall. Returns the way in. */
  connect(ctx: BaseAudioContext, destination: AudioNode): AudioNode {
    const input = ctx.createGain();
    input.connect(destination);
    const side = (pan: number): Side => {
      const delay = ctx.createDelay(MAX_DELAY_S);
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = this.isInside ? INSIDE_TONE_HZ : REFLECTION_TONE_HZ;
      const place = ctx.createStereoPanner();
      place.pan.value = pan;
      const level = ctx.createGain();
      level.gain.value = 0;
      input.connect(delay).connect(tone).connect(place).connect(level).connect(destination);
      return { delay, tone, level, silentFrom: 0, timeS: 0, jumpAt: 0 };
    };
    this.left = side(-SIDE_PAN);
    this.right = side(SIDE_PAN);
    this.apply();
    return input;
  }

  /** Where the walls are now; a few times a second is enough. */
  set(walls: Readonly<WallsBeside>) {
    this.walls.leftM = walls.leftM;
    this.walls.rightM = walls.rightM;
    this.apply();
  }

  private apply() {
    this.move(this.left, this.walls.leftM);
    this.move(this.right, this.walls.rightM);
  }

  private move(side: Side | null, wallM: number) {
    if (!side) return;
    const now = side.level.context.currentTime;
    if (!this.on || wallM >= SPACE_RANGE_M) {
      side.level.gain.cancelScheduledValues(now); // a ducked echo's fade back in, still to come
      side.level.gain.setTargetAtTime(0, now, LEVEL_GLIDE_S);
      if (side.silentFrom === Number.POSITIVE_INFINITY) side.silentFrom = now + SILENT_AFTER_GLIDES * LEVEL_GLIDE_S;
      return; // the delay stays where the last wall was
    }
    const thereAndBackS = Math.max(MIN_DELAY_S, (2 * wallM) / SOUND_MS);
    const heardAsEcho = Math.min(1, Math.max(0, (thereAndBackS - COMB_UNDER_S) / (ECHO_FROM_S - COMB_UNDER_S)));
    const level =
      REFLECTION * (this.isInside ? INSIDE_ECHO : 1) * heardAsEcho * (1 - wallM / SPACE_RANGE_M) ** FALLOFF_POWER;
    const { delay, level: fader } = side;
    if (now >= side.silentFrom) {
      // a wall coming into range is set at once, while its echo is still silent: gliding there from wherever the
      // last wall was would be heard as a sweep in pitch
      delay.delayTime.cancelScheduledValues(now);
      delay.delayTime.setValueAtTime(thereAndBackS, now);
      fader.gain.setTargetAtTime(level, now, LEVEL_GLIDE_S);
    } else if (now < side.jumpAt) {
      // still ducked for a jump: it jumps to this wall instead, at the same moment, and nothing moves before then
      fader.gain.cancelScheduledValues(now);
      delay.delayTime.cancelScheduledValues(now);
      delay.delayTime.setValueAtTime(thereAndBackS, side.jumpAt);
      fader.gain.setTargetAtTime(level, side.jumpAt, LEVEL_GLIDE_S);
    } else if (Math.abs(thereAndBackS - side.timeS) <= GLIDE_MAX_S) {
      // one already heard moves slowly, as you pass along it
      delay.delayTime.setTargetAtTime(thereAndBackS, now, TIME_GLIDE_S);
      fader.gain.setTargetAtTime(level, now, LEVEL_GLIDE_S);
    } else {
      // the nearest wall is now another, much nearer or farther: duck the echo, jump while it is silent, bring it back
      fader.gain.cancelScheduledValues(now);
      fader.gain.setTargetAtTime(0, now, DUCK_S / SILENT_AFTER_GLIDES);
      side.jumpAt = now + DUCK_S;
      delay.delayTime.cancelScheduledValues(now);
      delay.delayTime.setValueAtTime(thereAndBackS, side.jumpAt);
      fader.gain.setTargetAtTime(level, side.jumpAt, LEVEL_GLIDE_S);
    }
    side.silentFrom = Number.POSITIVE_INFINITY;
    side.timeS = thereAndBackS;
  }
}
