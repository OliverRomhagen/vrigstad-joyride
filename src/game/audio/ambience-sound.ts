// The village's ambient sound (#131): birds and leaves where the trees are, the lake lapping near it, the wind over open
// ground. Each is a bed that plays while its place is around you, as loud as how much of it there is, and fades out as
// you leave. Heard from where the camera is, as every sound is; it reads the world and the clock and never writes them.
// It plays on under the pause menu, the map and the bag, as a place doesn't stop when the game does; only the clock
// stands still, so the birds keep their hour.
import { type AmbienceMoment, type AmbienceShares, ambienceShares } from '#game/sim/sounds/ambience';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, type SoundId } from '#game/sim/sounds/library';
import type { Around, Surroundings } from '#world/surroundings';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

/** frames to wait before asking again for a bed the player wouldn't start (sound off, no voice free) */
const RETRY_FRAMES = 30;
/**
 * frames a bed waits after its voice was taken for a sound that matters more, about 4 s: a crash's burst of sounds is
 * over before it asks again, rather than it coming back between them to be cut again, heard as the place pumping
 */
const TAKEN_RETRY_FRAMES = 240;
/**
 * frames a bed plays on under its stop level, its level following its presence down, before it is told to stop: about
 * its fade (3 s), so walking back into the place meanwhile finds it still there rather than fading in from nothing
 */
const LINGER_FRAMES = 180;
/** what is around you is asked about this often (frames): a place doesn't change within a few metres */
const LOOK_EVERY_FRAMES = 15;
/**
 * a bed starts once its presence (the square of how much of its place is around you, ambience.ts) is this, a fifth of
 * the place, and stops under that, about an eighth: apart, so it doesn't flicker at the edge. The wind's presence also
 * carries the wind's strength: at the default 7 m/s it starts at about 28% open ground and stops at about 17%
 */
const START_PRESENCE = 0.04;
const STOP_PRESENCE = 0.015;

/** The moment as the beds hear it: the day's clock and the wind. */
export interface AmbienceClock {
  /** the hour on the day's clock, and how far through the night's skip (day-cycle.ts) */
  readonly hour: number;
  readonly night: number;
  /** the wind's speed (m/s), as the clouds drift on it */
  readonly windMps: number;
}

interface Bed {
  readonly id: SoundId;
  readonly shares: InputShares;
  voice: PlayingSound | null;
  retryIn: number;
  /** frames its presence has been under its stop level while it plays */
  quietFor: number;
}

export class AmbienceSound {
  private readonly around: Around = { water: 0, trees: 0, built: 0 };
  private readonly shares: AmbienceShares = { forest: {}, lake: {}, wind: {} };
  // made once, as it is asked every frame
  private readonly moment: AmbienceMoment = { around: this.around, hour: 0, night: 0, windMps: 0, indoors: false };
  private readonly beds: Bed[];
  private lookIn = 0;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play' | 'hasRoom' | 'isPlaying'>,
    private readonly surroundings: Pick<Surroundings, 'around'>,
    private readonly clock: () => AmbienceClock,
  ) {
    const bed = (id: SoundId, shares: InputShares): Bed => ({ id, shares, voice: null, retryIn: 0, quietFor: 0 });
    this.beds = [
      bed(SOUND.AMBIENCE_FOREST, this.shares.forest),
      bed(SOUND.AMBIENCE_LAKE, this.shares.lake),
      bed(SOUND.AMBIENCE_WIND, this.shares.wind),
    ];
  }

  /** For the test hook: what is around the ears, and the beds playing. */
  get state(): { around: Readonly<Around>; playing: SoundId[] } {
    return { around: { ...this.around }, playing: this.beds.flatMap(b => (b.voice ? [b.id] : [])) };
  }

  /** Once a frame, from where the ears are (x, z), and whether they are indoors (a safehouse). */
  update(x: number, z: number, indoors: boolean) {
    const { around } = this;
    if (--this.lookIn <= 0) {
      this.lookIn = LOOK_EVERY_FRAMES;
      this.surroundings.around(x, z, around);
    }
    const { moment } = this;
    const { hour, night, windMps } = this.clock();
    moment.hour = hour;
    moment.night = night;
    moment.windMps = windMps;
    moment.indoors = indoors;
    ambienceShares(moment, this.shares);
    for (const bed of this.beds) this.follow(bed);
  }

  private follow(bed: Bed) {
    const presence = bed.shares[GAME_INPUT.PRESENCE] ?? 0;
    if (bed.voice?.isEnding) {
      // taken for a sound that matters more, or cut with the sound off
      bed.voice = null;
      bed.retryIn = TAKEN_RETRY_FRAMES;
    }
    if (bed.voice) {
      bed.voice.setInputs(bed.shares);
      bed.quietFor = presence < STOP_PRESENCE ? bed.quietFor + 1 : 0;
      if (bed.quietFor > LINGER_FRAMES) {
        bed.voice.stop();
        bed.voice = null;
        bed.quietFor = 0;
      }
      return;
    }
    bed.retryIn = Math.max(0, bed.retryIn - 1);
    if (bed.retryIn > 0 || presence < START_PRESENCE) return;
    // only into a free voice: with them all taken, a bed asking would take another bed's, the same priority as its own,
    // and the beds would take turns cutting each other. Nor over the console's `sound play` of the same bed, which its
    // one voice would cut
    const free = this.player.hasRoom && !this.player.isPlaying(bed.id);
    bed.voice = free ? this.player.play(bed.id, bed.shares) : null;
    if (!bed.voice) bed.retryIn = RETRY_FRAMES;
  }
}
