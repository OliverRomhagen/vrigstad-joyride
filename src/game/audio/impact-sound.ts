// Hits (#1192): a car into a wall or another car, a person knocked down, a prop knocked over. Each is played once, where
// it happened, as hard as it was (impacts.ts). The game calls in as each happens: there is no event bus yet (#367). It
// reads what it is given and never writes it.
import type { Car } from '#game/cars';
import {
  crashHardness,
  crashHeard,
  type HeardCrash,
  IMPACT,
  type ImpactMember,
  personHardness,
  propHardness,
  toyHardness,
} from '#game/sim/sounds/impacts';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { IMPACT_SOUND } from '#game/sim/sounds/library';
import type { WorldPoint } from './place';
import type { SoundPlayer } from './player';

/** a crash sounds this far above the ground (m): a car's bumper and wings */
const CRASH_UP_M = 0.6;
/** a person's hit sounds at their hips, and a prop's at its middle (m) */
const PERSON_UP_M = 0.9;
const PROP_UP_M = 0.6;
/** a prop knocked over takes its hardness from the fastest car this close to it (m) */
const PROP_CAR_M = 6;

/** an RC car's crash sounds this far above the ground (m): the toy is a hand high */
const TOY_UP_M = 0.1;

/** What a crash reads of a car: where it is, how fast it goes, and whether it is an RC toy. */
type ImpactCar = Pick<Car, 'x' | 'z' | 'v'> & { readonly T?: { readonly toy?: true } };

export class ImpactSound {
  // each car's last crash heard: the game reports a crash every step two cars touch (crashHeard)
  private readonly heard = new WeakMap<object, HeardCrash>();
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** the ground's height at (x, z), in metres */
    private readonly groundAt: (x: number, z: number) => number,
    /** the game's clock in seconds, which the crashes come on: below 15 frames a second it runs slower than the wall's */
    private readonly now: () => number,
    /** the cars, for how fast the one that knocked a prop over was going */
    private readonly cars: () => readonly ImpactCar[],
  ) {}

  /**
   * Car `c` hit `o`, or a wall when `o` is null, at `impactMs` into the hit (m/s), its body touching at `touch`, as the
   * cars report it. `cracked`: the hit cracked the glass of one of them, so it is the crash with the glass breaking.
   */
  crash(c: ImpactCar, o: ImpactCar | null, impactMs: number, touch: { x: number; z: number }, cracked = false) {
    const nowS = this.now();
    // two cars that meet report it from each side: the hit is heard once, and goes on both cars' clocks
    if (!crashHeard(this.heard.get(c), nowS, impactMs)) return;
    if (o && !crashHeard(this.heard.get(o), nowS, impactMs)) return;
    const last = { atS: nowS, impactMs };
    this.heard.set(c, last);
    if (o) this.heard.set(o, last);
    // an RC car into anything, or a car into it, is a toy breaking: no car's crunch for a toy against a kerb
    if (c.T?.toy || o?.T?.toy) this.hit(IMPACT.TOY, toyHardness(impactMs), touch.x, touch.z, TOY_UP_M);
    // where the body touched, so a hit to the nose sounds ahead and one to the flank beside you
    else this.hit(cracked ? IMPACT.CAR_GLASS : IMPACT.CAR, crashHardness(impactMs), touch.x, touch.z, CRASH_UP_M);
  }

  /** An RC toy broke at (x, y, z), at `impactMs` into the hit (m/s), or fell into the water (`isSplash`). */
  toyBroke(x: number, y: number, z: number, impactMs: number, isSplash: boolean) {
    const { at } = this;
    at.x = x;
    at.y = y;
    at.z = z;
    this.player.play(
      IMPACT_SOUND[isSplash ? IMPACT.TOY_SPLASH : IMPACT.TOY],
      { [GAME_INPUT.IMPACT]: toyHardness(impactMs) },
      at,
    );
  }

  /** Glass burst at (x, y, z), `hardness` 0 to 1: a pane of a bus shelter's, by your car, a shot or a swing (glass-panes.ts). */
  paneBroke(x: number, y: number, z: number, hardness: number) {
    const { at } = this;
    at.x = x;
    at.y = y;
    at.z = z;
    this.player.play(IMPACT_SOUND[IMPACT.GLASS], { [GAME_INPUT.IMPACT]: hardness }, at);
  }

  /** A person at (x, z) knocked down, or the player run over, by a car at `speedMs`. */
  knockDown(x: number, z: number, speedMs: number) {
    this.hit(IMPACT.PERSON, personHardness(Math.abs(speedMs)), x, z, PERSON_UP_M);
  }

  /** A prop at (x, z) knocked off its foot: by the fastest car near it, as the physics doesn't say which hit it. */
  propDown(member: ImpactMember, x: number, z: number) {
    let speedMs = 0;
    for (const c of this.cars())
      if (Math.hypot(c.x - x, c.z - z) < PROP_CAR_M) speedMs = Math.max(speedMs, Math.abs(c.v));
    this.hit(member, propHardness(speedMs), x, z, PROP_UP_M);
  }

  private hit(member: ImpactMember, hardness: number, x: number, z: number, upM: number) {
    const { at } = this;
    at.x = x;
    at.z = z;
    at.y = this.groundAt(x, z) + upM;
    // the place is copied as the sound starts; its shares are a new object for each hit, as the voice keeps them
    this.player.play(IMPACT_SOUND[member], { [GAME_INPUT.IMPACT]: hardness }, at);
  }
}
