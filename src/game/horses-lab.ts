// ?lab=horses (#97): the paddock's horses as the game meets them. Makes the herd (sim/horses.ts), and adds what E does
// by a horse: over the fence it pets it (`pet-horse`), on its side of the fence it gets you on (`ride-horse`), and on its back
// it gets you off (`exit`, Actions). Each is an interaction for the prompt and a command the console runs too. While you
// ride, the horse is your RideControl (sim/riding.ts), which the loop steps with your intent (sim/horse-ride.ts). Loaded
// with import() behind the lab's gate in main.ts, which draws the herd (render/horse-meshes.ts) and steps it.

import { pointInPolygon } from '#world/polygon';
import { makeRnd } from '#world/random';
import { command } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction } from './interactions';
import { bumpHorse, HORSE_R_M, newRein, type RideWorld, rideHorse, STEP_OFF_MS } from './sim/horse-ride';
import { type Horse, HorseHerd } from './sim/horses';
import { PADDOCK_CORNERS } from './sim/paddock';
import type { RideControl, RideView } from './sim/riding';

type Point = { x: number; z: number };

/** What the horses read from the rest of the game. */
export interface HorsesLabDeps {
  /** where you stand on foot, outside a house: null while you ride or drive */
  you(): Point | null;
  /** where you are, on foot, riding or driving */
  where(): Point;
  /** the walls a ridden horse stops at, and the world's edges */
  world: Omit<RideWorld, 'others'>;
  /** onto the horse, which is ready for you (Actions.getOnRide) */
  getOn(c: RideControl): void;
  commands: Pick<Commands, 'register'>;
  interactions: { add(...items: Interaction[]): void };
  toast(msg: string, secs?: number): void;
  /** why nobody can pet now, if so: before Start, knocked flat, up on a roof, a menu open (Actions.refusal) */
  refusal(): Outcome | undefined;
}

/** The commands E runs by a horse, which the console runs too: over the fence, and inside the paddock. */
const PET_HORSE = 'pet-horse',
  RIDE_HORSE = 'ride-horse',
  EXIT = 'exit'; // Actions' own, which gets you off what you ride

// what a pet sounds like and what you say to the horse, {name} its name (from the writer agent, as Bulten's PET_LINES)
const PET_LINES = [
  '”*frustar*”\n”Lugn, {name}. Ja har inga äpplen mä mä.”',
  '”Hnnhhh-hhh!”\n”Ja, du ä en fin en, du, {name}.”',
  '”*puffar mä mulen*”\n”Hörru {name}, dä ä ingen havre i fickan.”',
  '”*stampar*”\n”Klia på halsen? Där ja, {name}.”',
];
const PET_TOAST_S = 3;
// the camera behind a horse you ride: closer and lower than behind a car, aimed at your chest in the saddle (m, m per m/s)
const HORSE_VIEW: RideView = { distM: 7, distPerMs: 0.12, lookM: 2.3 };
const ON_TOAST_S = 2.5;

/** The paddock's herd, and E by a horse. */
export class HorsesLab {
  readonly herd: HorseHerd;
  private readonly g: HorsesLabDeps;
  private readonly rnd = makeRnd(971); // the lines' own stream, apart from the herd's
  private readonly controls = new Map<Horse, RideControl>();

  constructor(g: HorsesLabDeps) {
    this.g = g;
    this.herd = new HorseHerd({ you: g.you, where: g.where });
    g.commands.register(
      PET_HORSE,
      command({
        help: 'pet the horse in reach, over the paddock’s fence',
        details: 'What E does beside a horse (lab horses).',
        examples: [PET_HORSE],
        access: 'player',
        args: [],
        run: () => {
          const no = g.refusal();
          if (no) return no;
          const k = this.near();
          if (!k) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'No horse is in reach.');
          this.pet(k);
          return 'You pet ' + k.name + '.';
        },
      }),
    );
    g.commands.register(
      RIDE_HORSE,
      command({
        help: 'get on the horse in reach, on your side of the paddock’s fence',
        details:
          'What E does beside a horse in the paddock with you, or out of it with you (lab horses). E gets you off again.',
        examples: [RIDE_HORSE],
        access: 'player',
        args: [],
        run: () => {
          const no = g.refusal();
          if (no) return no;
          const on = this.herd.ridden;
          if (on) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, 'You are on ' + on.name + ' already.');
          const k = this.near();
          if (!k) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'No horse is in reach.');
          if (!this.sameSide(k)) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'The fence is in the way.');
          this.getOn(k);
          return 'You are on ' + k.name + '.';
        },
      }),
    );
    g.interactions.add(
      {
        rank: INTERACTION_RANK.HORSE,
        reaches: true,
        offer: () => {
          const k = this.near();
          return !k
            ? null
            : this.sameSide(k)
              ? { label: 'Ride ' + k.name, run: RIDE_HORSE }
              : { label: 'Pet ' + k.name, run: PET_HORSE };
        },
      },
      {
        rank: INTERACTION_RANK.EXIT,
        offer: () => {
          const c = this.riding;
          return c ? { label: c.tooFastToStepOff ? 'Jump off' : 'Get off', run: EXIT } : null;
        },
      },
    );
  }

  /** The horse you ride, as the game steers it: null when you ride none. */
  get riding(): RideControl | null {
    const k = this.herd.ridden;
    return k ? this.controlOf(k) : null;
  }

  // you stand on the same side of the paddock's fence as `k`: both in it, or both out of it
  private sameSide(k: Horse) {
    const you = this.g.you();
    return !!you && pointInPolygon(PADDOCK_CORNERS, you.x, you.z) === pointInPolygon(PADDOCK_CORNERS, k.x, k.z);
  }

  private getOn(k: Horse) {
    this.herd.takeUp(k);
    this.g.getOn(this.controlOf(k));
    this.g.toast('You are on ' + k.name + '.', ON_TOAST_S);
  }

  // the horse as the game rides it: one made for each horse the first time it is ridden, keeping its reins between steps
  private controlOf(k: Horse): RideControl {
    let c = this.controls.get(k);
    if (!c) {
      const { herd } = this,
        { collide, bounds } = this.g.world,
        world = { collide, bounds, others: herd.horses },
        rein = newRein();
      c = {
        ride: k,
        noun: 'horse',
        name: k.name,
        get tooFastToStepOff() {
          return Math.abs(k.v) > STEP_OFF_MS;
        },
        radiusM: HORSE_R_M,
        view: HORSE_VIEW,
        step: (dt, intent) => rideHorse(k, rein, intent, dt, world),
        bumped: (x, z) => bumpHorse(k, x, z),
        letGo: () => {
          Object.assign(rein, newRein());
          herd.letGo(k);
        },
        sendHome: () => {
          Object.assign(rein, newRein());
          herd.sendHome(k);
        },
      };
      this.controls.set(k, c);
    }
    return c;
  }

  /** Each of the game's steps. */
  step = (dt: number) => this.herd.update(dt);

  private near(): Horse | null {
    const you = this.g.you();
    return you ? this.herd.petTarget(you) : null;
  }

  private pet(k: Horse) {
    this.herd.pet(k);
    const line = PET_LINES[Math.floor(this.rnd() * PET_LINES.length)]!;
    this.g.toast(line.replaceAll('{name}', k.name), PET_TOAST_S);
  }
}
