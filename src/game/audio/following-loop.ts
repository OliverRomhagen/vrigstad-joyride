// A loop that follows something in the world: started while its condition holds, moved and fed its inputs each frame,
// let go by its own release. The engine, tyre and wheel sounds each keep their own way of retrying (#1294).
import type { SoundId } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

/** frames to wait before asking again for a loop the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;

/**
 * One loop that follows a thing while its condition holds, asked for again now and then if it wouldn't start: a burst
 * tyre's thump, a car's wading, a police car's siren.
 */
export class FollowingLoop {
  private voice: PlayingSound | null = null;
  private retryIn = 0;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    private readonly id: SoundId,
  ) {}

  /** Whether it plays now, or is still being asked for. */
  get playing(): boolean {
    return this.voice !== null && !this.voice.isEnding;
  }

  /** Keeps it playing with these inputs at `at`, or starts it. */
  follow(shares: InputShares, at: Readonly<WorldPoint>) {
    if (this.voice?.isEnding) this.voice = null; // taken for a sound that matters more, or cut with the sound off
    if (this.voice) {
      this.voice.setInputs(shares);
      this.voice.moveTo(at);
      return;
    }
    if (--this.retryIn > 0) return;
    this.voice = this.player.play(this.id, shares, at);
    if (!this.voice) this.retryIn = RETRY_FRAMES;
  }

  /** Lets it die away by its own release. */
  stop() {
    this.voice?.stop();
    this.voice = null;
    this.retryIn = 0;
  }
}
