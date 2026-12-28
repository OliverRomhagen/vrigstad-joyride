// The weapons' sounds (#512): a shot leaving the gun, a throw leaving the hand, the minigun's
// barrels, a shot landing by its ammo, a bounce, a grenade going off, and the tick of a hit that counts. Each family is
// its own recipe (weapons.ts). The lab calls in as each happens, as the crashes do (impact-sound.ts): there is no event
// bus yet (#367). It reads what it is given and never writes it. Loaded with the lab, so with the flag off nothing here
// runs.
import { AmmoId } from '#game/sim/ammo';
import type { GunHeat } from '#game/sim/gun-heat';
import { HitKind, type Shot, type WeaponId } from '#game/sim/shots';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import { approachShare } from '#game/sim/sounds/siren';
import {
  landSound,
  landWeight,
  MINIGUN_SOUND,
  missileSound,
  SHATTER_SOUND,
  SHOT_SOUND,
  WEAPON_SOUND,
  type WeaponSoundId,
} from '#game/sim/sounds/weapons';
import { closingMs, type WorldPoint } from './place';
import type { PlayingSound, SoundPlayer } from './player';
import type { InputShares } from './voice';

/** frames to wait before asking again for a loop the player wouldn't start (sound off, the voices full) */
const RETRY_FRAMES = 30;
/** missiles whose motors are heard at once: two of each kind, as many as each kind's sound keeps voices for */
const MISSILES_HEARD = 4;

/** What a missile's motor reads of its shot: where it is, how it moves, and whether it homes. */
type MissileShot = Readonly<Pick<Shot, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'homing'>>;

/** One missile's motor, heard while it burns. */
interface Burn {
  shot: MissileShot | null;
  voice: PlayingSound | null;
  /** which missile heard it was, counting from the first: the lowest is the oldest */
  startedN: number;
  readonly shares: InputShares;
}

/** ears at the world's middle, for a caller that gives none: no Doppler is right then, as nothing is placed */
const NO_EARS: Readonly<WorldPoint> = { x: 0, y: 0, z: 0 };

export class WeaponSound {
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private motor: PlayingSound | null = null;
  private retryIn = 0;
  private wasOverheated = false;
  private readonly motorShares: InputShares = {
    [GAME_INPUT.SPIN]: 0,
    [GAME_INPUT.HEAT]: 0,
    [GAME_INPUT.TRIGGER]: 0,
  };

  private readonly burns: Burn[] = Array.from({ length: MISSILES_HEARD }, () => ({
    shot: null,
    voice: null,
    startedN: 0,
    shares: { [GAME_INPUT.APPROACH]: 0.5 },
  }));
  private burnsStarted = 0;
  // missiles whose burn a newer one took: quiet until they burn out, or each would take another's back every frame
  private readonly bumped = new Set<MissileShot>();

  constructor(
    private readonly player: Pick<SoundPlayer, 'play'>,
    /** where the ears are, for how fast a missile comes or goes */
    private readonly ears: () => Readonly<WorldPoint> = () => NO_EARS,
  ) {}

  /**
   * Once a frame for each missile in the air (lab rc), from the step it leaves: its motor heard while it `burning`,
   * carried with it and bent by how fast it comes or goes. Not burning (burnt out, landed, gone), it is let go. The
   * same shot may be a missile again later: a new one is told apart by having been let go in between.
   */
  missile(shot: MissileShot, burning: boolean) {
    let burn: Burn | null = null;
    for (const b of this.burns) if (b.shot === shot) burn = b;
    if (!burning) {
      if (burn) this.letGo(burn);
      this.bumped.delete(shot);
      return;
    }
    if (this.bumped.has(shot)) return;
    if (burn && !burn.voice) return; // refused, or taken for a sound that matters more: quiet until it burns out
    if (burn?.voice?.isEnding) {
      burn.voice = null;
      return;
    }
    const at = this.place(shot.x, shot.y, shot.z);
    if (!burn) {
      burn = this.freeBurn();
      burn.shot = shot;
      burn.startedN = ++this.burnsStarted;
    }
    burn.shares[GAME_INPUT.APPROACH] = approachShare(closingMs(at, shot.vx, shot.vy, shot.vz, this.ears()));
    if (burn.voice) {
      burn.voice.setInputs(burn.shares);
      burn.voice.moveTo(at);
    } else burn.voice = this.player.play(missileSound(!!shot.homing), burn.shares, at);
  }

  /**
   * Once a frame: under the pause menu every missile's motor is let go, as the effects bus plays on there and the
   * missiles stand still; one still burning as play goes on is heard again from there, unless a newer one had taken
   * its burn.
   */
  hold(paused: boolean) {
    if (paused) for (const b of this.burns) if (b.shot) this.letGo(b);
  }

  // a burn no missile holds, or the oldest's: past MISSILES_HEARD, its sound has already stopped the oldest of its kind
  private freeBurn(): Burn {
    let oldest = this.burns[0];
    for (const b of this.burns) {
      if (!b.shot) return b;
      if (b.startedN < oldest.startedN) oldest = b;
    }
    if (oldest.shot) this.bumped.add(oldest.shot);
    this.letGo(oldest);
    return oldest;
  }

  private letGo(burn: Burn) {
    burn.voice?.stop();
    burn.voice = null;
    burn.shot = null;
  }

  /** A shot left `weapon` at (x, y, z): a pop for a gun, a whoosh for a throw. The minigun's are its motor's rattle. */
  fired(weapon: WeaponId, x: number, y: number, z: number) {
    const id = SHOT_SOUND[weapon];
    if (id) this.player.play(id, {}, this.place(x, y, z));
  }

  /** A shot with a sound of its own left at (x, y, z): a bass box's, on its music's grid (lab crews). */
  firedOwn(id: WeaponSoundId, x: number, y: number, z: number) {
    this.player.play(id, {}, this.place(x, y, z));
  }

  /** A flare's shot shattered where it landed, at (x, y, z). */
  shattered(x: number, y: number, z: number) {
    this.player.play(SHATTER_SOUND, {}, this.place(x, y, z));
  }

  /** A homing pea bounced at (x, y, z) and locked onto a new target: a glint over its bounce's ting. */
  relock(x: number, y: number, z: number) {
    this.player.play(WEAPON_SOUND.PEA_RELOCK, {}, this.place(x, y, z));
  }

  /**
   * A shot of `weapon`'s, loaded with `ammo`, met `kind` at (x, y, z) with `pushNs` of push. `bounced`: it flies on, off
   * the ground, a wall or a car; `wentOff`: a grenade's fuse ran out, or it met a person. `isStream`: one of a stream's
   * many, a bass box's paint shots.
   */
  landed(
    weapon: WeaponId,
    ammo: AmmoId,
    kind: HitKind,
    x: number,
    y: number,
    z: number,
    pushNs: number,
    bounced: boolean,
    wentOff: boolean,
    isStream = false,
  ) {
    // pang on a person is someone thrown over: the impacts' knock-down, as a car's is
    const isKnockDown = ammo === AmmoId.PANG && kind === HitKind.PERSON && !bounced && !wentOff;
    const id = isKnockDown ? SOUND.KNOCK_DOWN : landSound(weapon, ammo, kind, bounced, wentOff, isStream);
    if (id) this.player.play(id, { [GAME_INPUT.IMPACT]: landWeight(pushNs) }, this.place(x, y, z));
  }

  /** A shot landed on a person or a car: the tick of a hit that counts, brighter for a head. Flat, as the crosshair is. */
  marked(isHead: boolean) {
    this.player.play(isHead ? WEAPON_SOUND.HIT_MARK_HEAD : WEAPON_SOUND.HIT_MARK);
  }

  /**
   * Once a frame: the gun in hand's barrels and heat (null for a gun that doesn't spin up), whether its trigger is
   * held, and where the gun is. The motor runs while the barrels turn or the gun cools; it hisses once as it overheats.
   */
  gun(heat: Readonly<GunHeat> | null, held: boolean, x: number, y: number, z: number, paused: boolean) {
    if (heat?.overheated && !this.wasOverheated)
      this.player.play(WEAPON_SOUND.MINIGUN_OVERHEAT, {}, this.place(x, y, z));
    // kept while no spinning gun is in hand, so switching away from an overheated minigun and back doesn't clunk again
    if (heat) this.wasOverheated = heat.overheated;
    if (this.motor?.isEnding) this.motor = null; // taken for a sound that matters more, or cut with the sound off
    const running = !!heat && !paused && (heat.spin > 0 || heat.heat > 0);
    if (!running) {
      this.motor?.stop();
      this.motor = null;
      this.retryIn = 0;
      return;
    }
    const { motorShares: shares } = this;
    shares[GAME_INPUT.SPIN] = heat.spin;
    shares[GAME_INPUT.HEAT] = heat.heat;
    shares[GAME_INPUT.TRIGGER] = held && !heat.overheated ? 1 : 0;
    const at = this.place(x, y, z);
    if (this.motor) {
      this.motor.setInputs(shares);
      this.motor.moveTo(at);
      return;
    }
    if (this.retryIn-- > 0) return;
    this.motor = this.player.play(MINIGUN_SOUND, shares, at);
    if (!this.motor) this.retryIn = RETRY_FRAMES;
  }

  private place(x: number, y: number, z: number) {
    const { at } = this;
    at.x = x;
    at.y = y;
    at.z = z;
    return at;
  }
}
