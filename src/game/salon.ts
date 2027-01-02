// The barber chair in the hair salon at Torget 11 (#2924): what E offers at it, the `barber-chair` command E runs, and
// the haircut's price. Sitting down opens the character builder on your hair only, facing the mirror; keeping a new
// style costs HAIRCUT_KR, within SALON_HOURS. Its door is salon-door.ts's. Where the salon is and what stands in it is world/salon.ts's, its look render/salon.ts's.
// No DOM here: the builder and the camera come in as callbacks.
import type { Room } from '#world/rooms';
import { BARBER_CHAIR, CHAIR_BEHIND, CHAIR_SIDE, SALON_FACING_BACK, salonPoint, seatFloorAt } from '#world/salon';
import { command } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { clockText } from './day-cycle';
import { fmtKr, HAIRCUT_KR, pay, type Wallet } from './economy';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction } from './interactions';
import type { LookSession } from './look-builder';
import { SALON_HOURS } from './opening-hours';
import { GO_REFUSAL, type GoTarget } from './places';
import { type Appearance, AppearancePart } from './sim/appearance';

/** What keeping a new look in the barber chair comes to. */
export const HaircutBill = {
  /** the same hair as you came in with: nothing to pay, nothing changed */
  SAME: 'same',
  /** a new style, paid for */
  PAID: 'paid',
  /** a new style you can't pay for: it isn't cut */
  CANT_AFFORD: 'cant-afford',
} as const;
export type HaircutBill = (typeof HaircutBill)[keyof typeof HaircutBill];

/** The bill for going from `from` to `to` with `kr` in your wallet: only the hair is the barber's. */
export function haircutBill(from: Pick<Appearance, 'hair'>, to: Pick<Appearance, 'hair'>, kr: number): HaircutBill {
  if (from.hair === to.hair) return HaircutBill.SAME;
  return kr >= HAIRCUT_KR ? HaircutBill.PAID : HaircutBill.CANT_AFFORD;
}

/** What the builder says when you can't pay. */
const HAIRCUT_REFUSAL = `You can't afford a haircut: it costs ${fmtKr(HAIRCUT_KR)}.`;

/** Pays for the haircut from `from` to `to` when it is one; why it can't, or null when it's paid or free. */
export function payForHaircut(wallet: Wallet, from: Pick<Appearance, 'hair'>, to: Pick<Appearance, 'hair'>) {
  const bill = haircutBill(from, to, wallet.kr);
  if (bill === HaircutBill.CANT_AFFORD) return HAIRCUT_REFUSAL;
  if (bill === HaircutBill.PAID) pay(wallet, HAIRCUT_KR);
  return null;
}

/** Where `go frisor` (and the `frisor` mode) takes you: inside, behind the barber chair, facing it and the mirror. Only on
 * foot: `go` takes the car you drive with you, and one put in the room couldn't get out through its door. `offFirst` says
 * what to get off first: out of the car, or off the horse (Actions.offFirst). */
export function salonGoTarget(game: { readonly ride: object | null }, offFirst: () => string): GoTarget {
  return () =>
    game.ride
      ? refuse(GO_REFUSAL.IN_CAR, offFirst())
      : {
          ...salonPoint(CHAIR_BEHIND.u, CHAIR_BEHIND.v),
          h: SALON_FACING_BACK,
          name: 'the barber chair in the salon on Torget',
        };
}

/** The parts the barber chair changes. */
export const HAIRCUT_PARTS: readonly AppearancePart[] = [AppearancePart.HAIR];

/** The command E runs at the chair. */
export const BARBER_CHAIR_COMMAND = 'barber-chair';
/** Why the chair didn't seat you, beside not being in reach. */
const SalonRefusal = {
  /** the builder can't open now (the cat's wand out, say) */
  BUILDER: 'builder-refused',
  /** the builder is open already, for something else */
  BUILDER_OPEN: 'builder-open',
  /** you play as another character, whose hair is their own */
  NOT_YOURSELF: 'not-yourself',
  /** Start isn't pressed yet: E does nothing then, but a typed `barber-chair` gets here */
  NOT_STARTED: 'not-started',
  /** you are knocked flat: E skips the chair then, but a typed `barber-chair` gets here */
  KNOCKED_DOWN: 'knocked-down',
  /** outside SALON_HOURS: nobody cuts hair, and the lamps are out */
  SHUT: 'shut',
} as const;
/** what the chair says outside SALON_HOURS: nobody stands in the shut salon to say closedLine, so it's the game's line */
const SALON_SHUT_LINE = `The salon is shut. It's open ${clockText(SALON_HOURS.opensH)} to ${clockText(SALON_HOURS.closesH)}.`;
/** what the chair says while you play as someone else */
export const NOT_YOURSELF_LINE = 'You can only get a haircut as yourself.';

/** how far from the chair's middle E reaches it (m) */
const CHAIR_REACH_M = 1.3;

/** What the chair reads from the rest of the game. */
export interface SalonDeps {
  room: Room;
  game: { readonly ride: object | null; readonly started: boolean }; // on foot is !ride: nobody sits down from a car or a saddle
  /** the salon keeps its hours now (SALON_HOURS) */
  readonly isOpen: boolean;
  /** knocked flat on foot (sim/knockdown.ts): you get up before you sit */
  readonly knockedDown: boolean;
  player: { readonly x: number; readonly z: number };
  wallet: Wallet;
  /** whether you play as yourself: another character's body (Conny's, Kaparen's, lillebror's) keeps its own hair */
  readonly asYourself: boolean;
  /** the character builder, open or not */
  builder: { readonly isOpen: boolean };
  /** stands you at (x, z), facing h (a heading), on foot and still */
  standAt(x: number, z: number, h: number): void;
  /** sits you down where you stand, as the sit emote does, or stands you up */
  sit(on: boolean): void;
  /** opens the character builder for the session; why it can't, or null when it did */
  openBuilder(session: LookSession): string | null;
  /** closes the builder, when something else got you up (a respawn) */
  closeBuilder(): void;
}

/** The barber chair: E sits you down, the builder on your hair opens, and getting up stands you beside it. */
export class Salon {
  /** you sit in the barber chair */
  seated = false;
  private readonly g: SalonDeps;
  private readonly chair: { x: number; z: number };
  private readonly side: { x: number; z: number };
  private readonly session: LookSession;

  constructor(g: SalonDeps) {
    this.g = g;
    this.chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v);
    this.side = salonPoint(CHAIR_SIDE.u, CHAIR_SIDE.v);
    // the builder says a refusal to pay beside its button, so it is no toast as well
    this.session = {
      parts: HAIRCUT_PARTS,
      label: () => 'Cut',
      // no bill while the style you came in with is picked: nothing is owed for it
      bill: (from, to) => {
        const bill = haircutBill(from, to, g.wallet.kr);
        return bill === HaircutBill.SAME
          ? null
          : { what: 'Haircut', kr: HAIRCUT_KR, over: bill === HaircutBill.CANT_AFFORD };
      },
      pay: (from, to) => payForHaircut(g.wallet, from, to),
      closed: () => this.getUp(),
    };
  }

  private near(): number | null {
    if (this.g.game.ride || this.seated) return null;
    const d = Math.hypot(this.chair.x - this.g.player.x, this.chair.z - this.g.player.z);
    return d < CHAIR_REACH_M ? d : null;
  }

  /** E at the chair, at its rank. */
  get interaction(): Interaction {
    return {
      rank: INTERACTION_RANK.BARBER_CHAIR,
      reaches: true,
      offer: () => {
        const distM = this.near();
        return distM === null ? null : { label: 'Sit in the barber chair', run: BARBER_CHAIR_COMMAND, distM };
      },
    };
  }

  /** The floor under (x, z) while you sit (m, the terrain's), or null: main.ts's floorAt asks it first. */
  floorAt(x: number, z: number): number | null {
    return this.seated ? seatFloorAt(this.g.room, x, z) : null;
  }

  /** Opens the builder on your hair and sits you down facing the mirror; why you weren't seated, or null when you were.
   * Refused, you stay where you stand. */
  private sitDown(): Outcome | null {
    if (!this.g.game.started) return refuse(SalonRefusal.NOT_STARTED, 'Press Start first.');
    if (this.g.knockedDown) return refuse(SalonRefusal.KNOCKED_DOWN, 'Get up first.');
    if (!this.g.isOpen) return refuse(SalonRefusal.SHUT, SALON_SHUT_LINE);
    if (!this.g.asYourself) return refuse(SalonRefusal.NOT_YOURSELF, NOT_YOURSELF_LINE);
    if (this.g.builder.isOpen) return refuse(SalonRefusal.BUILDER_OPEN, 'Close the character builder first.');
    const why = this.g.openBuilder(this.session);
    if (why) return refuse(SalonRefusal.BUILDER, why);
    this.seated = true;
    this.g.standAt(this.chair.x, this.chair.z, SALON_FACING_BACK);
    this.g.sit(true);
    return null;
  }

  /** Stands you up beside the chair, facing into the shop; nothing when you don't sit. */
  getUp() {
    if (!this.seated) return;
    this.seated = false;
    this.g.sit(false);
    this.g.standAt(this.side.x, this.side.z, SALON_FACING_BACK);
  }

  /** Each step: something that moved you off the chair (a respawn, Gripen!) gets you up, and closes the builder. */
  step(x: number, z: number) {
    if (!this.seated || seatFloorAt(this.g.room, x, z) !== null) return;
    this.seated = false;
    this.g.sit(false);
    this.g.closeBuilder();
  }

  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      BARBER_CHAIR_COMMAND,
      command({
        help: 'sit in the barber chair at the salon on Torget, for a haircut',
        details: `Opens the character builder on your hair, facing the mirror. A new style costs ${fmtKr(HAIRCUT_KR)}.`,
        examples: [BARBER_CHAIR_COMMAND],
        access: 'player',
        args: [],
        run: () => {
          if (this.near() === null)
            return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'The barber chair is in the salon on Torget.');
          return this.sitDown() ?? 'You sit down in the barber chair.';
        },
      }),
    );
  }
}
