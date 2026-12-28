// The horn of the car you drive (#130): held H sounds it for as long as you hold it, from behind the car's grille, each
// model with its own (horns.ts). A tap still gives a short honk. Leaving the car or opening a menu stops it at once.
// A car with no horn (the motocross bike, a radio-controlled toy) stays quiet. It reads the car and never writes it.
// A horn bought on Plåt-Pelle's lift (#465) sounds instead of the car's own: the cow is held as the others are, and La Cucaracha plays its
// tune through once a press, a tap as much as a hold. On the lift, picking a horn honks it once (preview).
import type { Car } from '#game/cars';
import { HORN_TUNE_S, hornSoundFor, SOUND, type SoundId } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';

/** a tap honks at least this long (s): shorter, the contact barely closes and it is heard as a click */
export const MIN_HONK_S = 0.18;
/** a horn whose tap needs longer, by its sound: the cow's moo hasn't risen before 0.45 s, so a tap is a short "mö" */
const MIN_HONK_BY_SOUND: Readonly<Partial<Record<SoundId, number>>> = { [SOUND.HORN_COW]: 0.45 };
/** how long the garage's try-on holds a held horn (s): long enough to tell one from another, and the cow's rise, sag and fall */
export const PREVIEW_S = 0.5;
const PREVIEW_BY_SOUND: Readonly<Partial<Record<SoundId, number>>> = { [SOUND.HORN_COW]: 1.3 };
/** a tune refused at the press (the context still waking, every voice taken) is tried again this long, and then not, so it never starts late (s) */
const TUNE_RETRY_S = 0.1;
/** the horn sits this share of the car's length ahead of its middle, behind the grille, and this far up (m) */
const NOSE_SHARE = 0.45;
const HORN_UP_M = 0.6;

/** What it reads of a car: which horn it has, and where its nose is. */
type HornCar = Pick<Car, 'x' | 'z' | 'h' | 'type' | 'model' | 'parts'> & { T: Pick<Car['T'], 'lengthM'> };

export class HornSound {
  private voice: PlayingSound | null = null;
  private car: HornCar | null = null;
  private isHeld = false;
  /** the player cut its voice to make room for another sound: it stays silent until the next press, as it always has, but is still blown */
  private isCut = false;
  private startedS = 0;
  /** the honk sounds at least this long once started, held or not (s): a tap's, or the try-on's */
  private atLeastS = MIN_HONK_S;
  /** how long the horn's tune plays (s), or null for a held horn */
  private tuneS: number | null = null;
  /** the garage's try-on: played the same in both ears, since the turntable turns the drawn car and not the car */
  private isFlat = false;
  /** the horn that last began to sound, for the test hook: a try-on is over before a slow test's next look */
  lastSounded: SoundId | null = null;
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** a clock in seconds */
    private readonly now: () => number,
  ) {}

  /** Whether a horn sounds now, for the test hook. */
  get isHonking(): boolean {
    return this.voice !== null && !this.voice.isEnding;
  }

  /** Whether the horn is blown, whether or not a sound plays (sound off, no voice free): what NPCs hear. */
  get isBlown(): boolean {
    return this.car !== null && !this.isFlat && !!hornSoundFor(this.car); // the garage's try-on raises no noise
  }

  /** H went down: `car` is the one you drive, or null on foot, where H puts away what you hold or takes it out again (main.ts) and the horn is silent. A tune horn already playing plays on. */
  press(car: HornCar | null) {
    this.isHeld = true;
    if (!car || this.isHonking) return;
    this.begin(car, false);
  }

  /** The garage's try-on: `car`'s horn once, not held, as long as a tap would let you tell it from the others (a tune plays through). */
  preview(car: HornCar) {
    this.end();
    this.isHeld = false;
    this.begin(car, true);
  }

  /** The garage closed: a try-on still sounding stops, so a horn you didn't buy doesn't follow you off the lift. A real honk plays on. */
  endPreview() {
    if (this.isFlat) this.end();
  }

  /** H was let go: a held horn stops once it has sounded its least; a tune plays on. */
  release() {
    this.isHeld = false;
  }

  /** Once a frame: `car` is the one being driven, or null on foot. */
  update(car: HornCar | null, paused: boolean) {
    if (!this.car) return;
    const sinceS = this.now() - this.startedS;
    const isDone = this.tuneS !== null ? sinceS >= this.tuneS : !this.isHeld && sinceS >= this.atLeastS;
    // a tune at its end ends itself, timed on the audio clock: a cut on this clock would clip one that started late, as the context woke
    if (isDone && this.tuneS !== null) this.voice = null;
    if (!car || car !== this.car || paused || isDone) {
      this.end();
      return;
    }
    // cut by the player to make room for another sound, or a tune at its end: silent until the next press, but still blown for NPCs to hear
    if (this.voice?.isEnding) {
      this.voice = null;
      this.isCut = true;
    }
    // refused at the press (the context still waking, every voice taken): held, it tries again each frame; a tune only just after the press
    const mayRetry = this.tuneS === null || sinceS < TUNE_RETRY_S;
    if (!this.voice && !this.isCut && mayRetry) this.start(car);
    else if (this.voice && !this.isFlat) this.voice.moveTo(this.noseOf(car));
  }

  private begin(car: HornCar, isPreview: boolean) {
    const id = hornSoundFor(car);
    this.car = car;
    this.isCut = false;
    this.isFlat = isPreview;
    this.startedS = this.now();
    this.tuneS = id ? (HORN_TUNE_S[id] ?? null) : null;
    this.atLeastS =
      (id && (isPreview ? PREVIEW_BY_SOUND[id] : MIN_HONK_BY_SOUND[id])) || (isPreview ? PREVIEW_S : MIN_HONK_S);
    this.start(car);
  }

  // a held horn fades as it is let go; a tune has no release of its own, so it is cut short
  private end() {
    if (this.voice) {
      if (this.tuneS !== null) this.voice.cut();
      else this.voice.stop();
    }
    this.voice = null;
    this.car = null;
  }

  private start(car: HornCar) {
    const id = hornSoundFor(car);
    if (!id) return;
    this.voice = this.player.play(id, undefined, this.isFlat ? undefined : this.noseOf(car));
    if (this.voice) this.lastSounded = id;
  }

  private noseOf(car: HornCar): WorldPoint {
    const ahead = car.T.lengthM * NOSE_SHARE;
    this.at.x = car.x + Math.sin(car.h) * ahead;
    this.at.z = car.z - Math.cos(car.h) * ahead;
    this.at.y = this.groundAt(this.at.x, this.at.z) + HORN_UP_M;
    return this.at;
  }
}
