// The village's ambient sound (#131): birds and leaves where the trees are, the lake lapping near it, the wind over open
// ground. Each is a bed that plays while its place is around you, as loud as how much of it there is, and fades out as
// you leave. Heard from where the camera is, as every sound is; it reads the world and the clock and never writes them.
// It plays on under the pause menu, the map and the bag, as a place doesn't stop when the game does; only the clock
// stands still, so the birds keep their hour.
import { type AmbienceMoment, type AmbienceShares, ambienceShares, INDOOR_SHARE } from '#game/sim/sounds/ambience';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, type SoundId } from '#game/sim/sounds/library';
import type { Around, Surroundings } from '#world/surroundings';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

// The waits are in seconds of real time, not frames: a phone limited to 30 fps and a 120 Hz screen wait as long.
/** how long (s) to wait before asking again for a bed the player wouldn't start (sound off, no voice free) */
const RETRY_S = 0.5;
/**
 * how long (s) a bed waits after its voice was taken for a sound that matters more: a crash's burst of sounds is over
 * before it asks again, rather than it coming back between them to be cut again, heard as the place pumping
 */
const TAKEN_RETRY_S = 4;
/**
 * how long (s) a bed plays on under its stop level, its level following its presence down (over 2 s, ambience.ts),
 * before it is told to stop: about its fade, so walking back into the place meanwhile finds it still there rather than
 * fading in from nothing
 */
const LINGER_S = 3;
/** what is around you is asked about this often (s): a place doesn't change within a few metres */
const LOOK_EVERY_S = 0.25;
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
  /** when (s) it may ask for a voice again */
  retryAtS: number;
  /** since when (s) its presence has been under its stop level while it plays, or null */
  quietSinceS: number | null;
  /** how many times sound had been switched off as its voice started (SoundPlayer.timesSwitchedOff) */
  offsAtStart: number;
}

export class AmbienceSound {
  private readonly around: Around = { water: 0, trees: 0, built: 0 };
  private readonly shares: AmbienceShares = { forest: {}, lake: {}, wind: {} };
  // made once, as it is asked every frame
  private readonly moment: AmbienceMoment = { around: this.around, hour: 0, night: 0, windMps: 0, indoors: false };
  private readonly beds: Bed[];
  private lookAtS = -Infinity;
  /** the walls' share of every bed's presence this frame: 1 outdoors */
  private walls = 1;

  constructor(
    private readonly player: Pick<SoundPlayer, 'play' | 'hasRoom' | 'isPlaying' | 'timesSwitchedOff'>,
    private readonly surroundings: Pick<Surroundings, 'around'>,
    private readonly clock: () => AmbienceClock,
  ) {
    const bed = (id: SoundId, shares: InputShares): Bed => ({
      id,
      shares,
      voice: null,
      retryAtS: 0,
      quietSinceS: null,
      offsAtStart: 0,
    });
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

  /** Once a frame, from where the ears are (x, z), whether they are indoors (a safehouse), at `nowS` of real time. */
  update(x: number, z: number, indoors: boolean, nowS: number) {
    const { around } = this;
    if (nowS >= this.lookAtS) {
      this.lookAtS = nowS + LOOK_EVERY_S;
      this.surroundings.around(x, z, around);
    }
    const { moment } = this;
    const { hour, night, windMps } = this.clock();
    moment.hour = hour;
    moment.night = night;
    moment.windMps = windMps;
    moment.indoors = indoors;
    this.walls = indoors ? INDOOR_SHARE : 1;
    ambienceShares(moment, this.shares);
    for (const bed of this.beds) this.follow(bed, nowS);
  }

  private follow(bed: Bed, nowS: number) {
    // started and stopped by the place outside; the walls only turn it down
    const presence = (bed.shares[GAME_INPUT.PRESENCE] ?? 0) / this.walls;
    if (bed.voice?.isEnding) {
      // taken for a sound that matters more, which waits out the busy moment, or cut with the sound off, which may come
      // back as soon as it is on again
      const switchedOff = this.player.timesSwitchedOff !== bed.offsAtStart;
      bed.voice = null;
      bed.quietSinceS = null;
      bed.retryAtS = nowS + (switchedOff ? 0 : TAKEN_RETRY_S);
    }
    if (bed.voice) {
      bed.voice.setInputs(bed.shares);
      if (presence >= STOP_PRESENCE) bed.quietSinceS = null;
      else if (bed.quietSinceS === null) bed.quietSinceS = nowS;
      else if (nowS - bed.quietSinceS > LINGER_S) {
        bed.voice.stop();
        bed.voice = null;
        bed.quietSinceS = null;
      }
      return;
    }
    if (nowS < bed.retryAtS || presence < START_PRESENCE) return;
    // only into a free voice: with them all taken, a bed asking would take another bed's, the same priority as its own,
    // and the beds would take turns cutting each other. Nor over the console's `sound play` of the same bed, which its
    // one voice would cut
    const free = this.player.hasRoom && !this.player.isPlaying(bed.id);
    bed.voice = free ? this.player.play(bed.id, bed.shares) : null;
    bed.offsAtStart = this.player.timesSwitchedOff;
    if (!bed.voice) bed.retryAtS = nowS + RETRY_S;
  }
}
