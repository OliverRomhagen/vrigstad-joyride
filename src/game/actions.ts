// What pressing E does (walk into a place, pet a cat, open the kiosk, get in or out of a car, steal one), and where you end up after Gripen! or a knock-out.
// Moved from src/game/main.ts (#177); main.ts passes in the places, the cats' menus, the police, what the HUD draws and whether the player's mesh shows. No three.js or DOM here.
// Every action E does is a command (#366), and E runs the one the first offer names in the list of interactions
// (interactions.ts, #534), which the prompt reads too: getting in and out of a car are `enter` and `exit` here, the rest are
// in action-offers.ts. A hook, the console and a test reach the same rule. A rule that says no returns a refusal with its
// reason, and E shows the reason as a toast.
import { wrap } from '#world/math';
import { type ActionOffersDeps, type ActReach, actionOffers } from './action-offers';
import { type Car, CarMode } from './cars';
import { WandEnd } from './cat-wand';
import { command } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { fine, fmtKr, pay, type Wallet } from './economy';
import type { Emoting } from './emotes';
import { type Health, HP_MAX, wrecked } from './health';
import { INTERACTION_REFUSAL, Interactions } from './interactions';
import { type Places, WAKE_SPOT } from './places';
import {
  ashoreSpot,
  carInReach,
  HOME,
  type PlayerState,
  type StepDecks,
  standAt,
  stepOut,
  tooFastToGetOut,
  tooFastToTake,
} from './player';
import type { Wanted } from './police';
import { RadioEvent, withRadio } from './sim/police-radio';
import { Keeper, type RideControl, takeRide } from './sim/riding';
import { toastSecs } from './sim/toast-secs';
import { canBeDriven, Locomotion } from './sim/vehicle-spec';
import { NOBODY_NOTICED } from './sim/witness-modes';
import type { Stamina } from './stamina';
import type { GameState, ViewState } from './state';

type Point = { x: number; z: number };
const THROWN_S = 0.25, // jumping off at speed, you are thrown this many seconds of its speed on (s): 4 m at a gallop
  THROWN_HP_PER_MS = 2.5; // and hurt this much for each m/s it went as you land: 40 of 100 at a gallop, under 20 at a trot
const WAKE_LINES = ['”Va hände? Ja minns ingenting.”', '”Aj, mitt huve…”'];
/** What you say on a new star. */
export const WANTED_LINES = [
  '”Oj, nu ä länsman efter mä!”',
  '”Ajaj, nu kommer snuten.”',
  '”Fan, nu ä snuten på mä.”',
  '”Nu blir dä bråk mä länsman, dä.”',
];

/** What E reads from the rest of the game: what its offers read (action-offers.ts), and what getting in and out needs. */
export interface ActionsDeps extends Omit<ActionOffersDeps, 'game' | 'places'> {
  game: GameState;
  view: ViewState;
  player: PlayerState & Emoting;
  readonly cars: readonly Car[];
  places: Pick<Places, 'inside' | 'list'>;
  wanted: Pick<Wanted, 'addStar' | 'police' | 'stars' | 'clear'>;
  health: Health;
  stamina: Stamina; // how long you can still swim (stamina.ts): filled up when you're fished out
  wallet: Wallet;
  commands: Pick<Commands, 'execute'>; // what E runs its offers' commands through
  menuOpen(): boolean; // a screen is open (the menu plate, the garage, the pause menu): enter and exit wait, and E closes only the plate
  toast(msg: string, secs?: number): void;
  carName(c: Car): string;
  readonly knockedDown?: boolean; // knocked flat on foot (sim/knockdown.ts): you get up before you do anything
  showPlayer(shown: boolean): void; // the player's mesh: hidden while you drive
  collide(o: Point, r: number): unknown;
  inWater(x: number, z: number): boolean;
  decks?: StepDecks; // the jetties, which getting out of a car minds
  placeCar(c: Car): void;
  rnd(): number;
  pick<T>(a: readonly T[]): T;
  spokenName(c: Car): string | undefined; // the car's name as its driver says it, if its model has one
  driverOut(c: Car): void; // you throw the driver of a car you take out of it (#1763: throwDriver in thrown-driver.ts)
  replaceTaken(taken: Car, p: Point): void; // a traffic car you take: a new one drives in out of sight of p
  drawStolen(): void;
  stowForCar(): void; // getting into a car: what doesn't stay in your hands there goes in your pocket, and the bag hears of it (sim/inventory.ts stowForCar)
  stowAll(): void; // getting on a horse: what you hold goes in your pocket, a gun too, and the bag hears of it: your hands are on the reins
  knockOff(dx: number, dz: number, hp: number): void; // thrown off what you ride (dx, dz) (m) and hurt by hp: knocked flat where you land (sim/knockdown.ts)
  drawHealth(): void;
  titleCard(title: string, msg: string, secs?: number): void; // secs: how long it stays on screen, else TITLE_CARD_S; it holds you still for TITLE_CARD_S at most
  radio(e: RadioEvent): string; // the police radio's line for this moment (sim/police-radio.ts)
  respawned?(): void; // you are put back somewhere safe, however it came (Gripen!, R, knocked out): whoever was after you loses you
  caught(): void; // Gripen!, however it came: a night heist that runs (lab heist) ends, and its loot goes back
  abandonHeist(): void; // back to Torget or a safehouse without Gripen! (R, a knock-out): a running night heist ends the same way
  sayLater(line: string): void;
  pickLine(lines: readonly string[]): string;
  settleMoves(): void; // you are put down (a respawn, into a car): a lab character's move under way in the air ends there, not landed
  /**
   * You took a parked car, and sit in it: whether anyone saw (witness-lab.ts), who then calls the police.
   * Unset, a neighbour may have seen, as before: a star while any police car is out, else a roll.
   */
  readonly tookParked?: ((c: Car) => boolean) | null;
}

/**
 * Why an action didn't happen, by name: what a tutorial, a sound or a test matches on (`outcome.code`), while the
 * sentence beside it stays free to be reworded. It grows as more of what E does becomes a command.
 */
export const ACTION_REFUSAL = {
  /** Start isn't pressed yet */
  NOT_STARTED: 'not-started',
  /** a title card (Gripen!, Däckad!) still holds you still */
  TITLE_CARD: 'title-card',
  /** you are inside a safehouse */
  INDOORS: 'indoors',
  /** you are up on a roof (#1526): nothing below is in reach */
  ON_ROOF: 'on-roof',
  /** a menu is open: the kiosk's, a cat's, Skroten's */
  MENU_OPEN: INTERACTION_REFUSAL.MENU_OPEN,
  ALREADY_DRIVING: INTERACTION_REFUSAL.ALREADY_DRIVING,
  NO_CAR_IN_REACH: 'no-car-in-reach',
  /** the car in reach is Plåt-Pelle's to sell: E asks its price */
  CAR_FOR_SALE: 'car-for-sale',
  NOT_DRIVING: 'not-driving',
  /** the car you drive is too fast to get out of */
  TOO_FAST: INTERACTION_REFUSAL.TOO_FAST,
  /** the car in reach has someone driving it and is too fast to take (#1763) */
  CAR_MOVING: 'car-moving',
  /** you are knocked flat (sim/knockdown.ts) */
  KNOCKED_DOWN: 'knocked-down',
  /** the jetski you ride is out on the lake, with no dry ground in a stride to step off onto (#2786) */
  NO_SHORE: 'no-shore',
} as const;

const _shore = { x: 0, z: 0 }; // where canStepOff finds you could step ashore: asked, not used

// the refusal when nobody can act at all, if that is so: Start not pressed, or a title card still up. E ignores the
// press then, but a typed line, a script or a test gets to a rule without E
const notPlaying = (game: GameState): Outcome | undefined =>
  !game.started
    ? refuse(ACTION_REFUSAL.NOT_STARTED, 'Press Start first.')
    : game.titleCardT > 0
      ? refuse(ACTION_REFUSAL.TITLE_CARD, 'Wait a moment.')
      : undefined;

// a car you can get straight back into: one you got out of, while it still drives
const enterable = (c: Car) => c.mode === CarMode.IDLE && !wrecked(c);
// a car with a seat for you: not a radio-controlled toy, whose remote E takes instead, nor one that only stands there, as the bus
const hasSeat = (c: Car) => !c.T.toy && canBeDriven(c.T);

/** What E does, and putting you back on your feet. */
export class Actions {
  private readonly g: ActionsDeps;
  /** what E can do where you stand, in order: E and the prompt read its first offer; a feature adds its own */
  readonly interactions: Interactions;
  private readonly offerCommands: ReturnType<typeof actionOffers>['commands'];
  /** what you ride that isn't a car, as you steer it (a horse, #97): set while you ride it, null in a car or on foot */
  private riding: RideControl | null = null;
  /** Why nobody can act where you stand now, if so, with the same checks and names as enter's: a command that acts on
   * something in reach runs it first, as E's own commands do, so the console is refused where E is ignored. */
  readonly refusal: (where: ActReach) => Outcome | undefined;

  constructor(g: ActionsDeps) {
    this.g = g;
    const { game } = g;
    // up on a roof, nothing below is in reach (#1526); knocked flat, nothing is
    this.interactions = new Interactions({
      canReach: () => game.started && !(game.onRoof && !game.ride) && !g.knockedDown,
    });
    this.refusal = where =>
      where.always
        ? undefined
        : (notPlaying(game) ??
          (g.knockedDown
            ? refuse(ACTION_REFUSAL.KNOCKED_DOWN, 'Get up first.')
            : where.reaches && game.onRoof && !game.ride
              ? refuse(ACTION_REFUSAL.ON_ROOF, 'Get down from the roof first.')
              : !where.inMenu && g.menuOpen()
                ? refuse(ACTION_REFUSAL.MENU_OPEN, 'Close the menu first.')
                : undefined));
    const offers = actionOffers(g, {
      refusal: this.refusal,
      nearestCar: () => this.nearestCar(),
      offFirst: () => this.offFirst,
      canStepOff: c => this.canStepOff(c),
    });
    this.interactions.add(...offers.interactions);
    this.offerCommands = offers.commands;
  }

  /** Adds `enter`, `exit` and the commands of the rest of what E does, for the console, a script and a test too. */
  registerCommands(commands: Pick<Commands, 'register'>): void {
    for (const [name, c] of this.offerCommands) commands.register(name, c);
    commands.register(
      'enter',
      command({
        help: 'get into the car in reach, taking it if it is not yours',
        details: 'What E does beside a car. Taking someone else’s car can bring the police.',
        examples: ['enter'],
        access: 'player',
        args: [],
        run: () => this.enterCar(),
      }),
    );
    commands.register(
      'exit',
      command({
        help: 'get out of the car you drive, or off what you ride',
        details:
          'What E does in a car, once it is slow enough, or on a horse (lab horses): at a trot or faster you jump off and land hard.',
        examples: ['exit'],
        access: 'player',
        args: [],
        run: () => this.exitCar(),
      }),
    );
  }

  /** What you ride that isn't a car, as you steer it (a horse, #97): null in a car or on foot. */
  get rideControl(): RideControl | null {
    return this.riding;
  }

  /** What to say when you must be on foot first: out of the car, or off the horse. */
  get offFirst(): string {
    return this.riding ? 'Get off the ' + this.riding.noun + ' first.' : 'Get out of the car first.';
  }

  /** Onto a ride that isn't a car (a horse, #97), which the caller has got ready for you: the loop steps it from now on. */
  getOnRide = (c: RideControl) => {
    const { game, view, player } = this.g;
    player.emote = null;
    this.riding = c;
    game.ride = c.ride;
    this.g.stowAll();
    player.y = player.vy = player.floor = 0;
    player.crouched = false;
    this.g.settleMoves();
    game.onRoof = game.jumpQ = false;
    view.lookOff = 0;
    view.camYaw = c.ride.h;
  };
  // off what you ride: on your feet beside it, or thrown down beside it at speed, looking where you looked
  getOffRide = () => {
    const c = this.riding!,
      r = c.ride,
      { player, collide, inWater } = this.g,
      thrown = c.tooFastToStepOff,
      v = r.v;
    stepOut(player, r, collide, inWater);
    this.leaveRide();
    c.letGo();
    // at speed you jump, and carry on the way it went as you land, hurt the more the faster it went
    if (thrown)
      this.g.knockOff(
        Math.sin(r.h) * v * THROWN_S,
        -Math.cos(r.h) * v * THROWN_S,
        Math.round(Math.abs(v) * THROWN_HP_PER_MS),
      );
    return (thrown ? 'You jumped off ' : 'You got off ') + c.name + '.';
  };
  /** Off what you ride on your feet beside it at any speed, as a script that moves you somewhere does (a gateway, `go`). */
  stepOffRide = () => {
    const c = this.riding;
    if (!c) return;
    const { player, collide, inWater } = this.g;
    stepOut(player, c.ride, collide, inWater);
    this.leaveRide();
    c.letGo();
  };
  /** Thrown off what you ride, by a car that hit you (loop.ts): down beside it, hurt by `hp`. */
  throwOffRide = (dx: number, dz: number, hp: number) => {
    const c = this.riding;
    if (!c) return;
    const { player, collide, inWater } = this.g;
    stepOut(player, c.ride, collide, inWater);
    this.leaveRide();
    c.letGo();
    this.g.knockOff(dx, dz, hp);
  };
  // you are no longer on what you ride; the caller places you and says what becomes of it
  private leaveRide() {
    const { game, view } = this.g;
    this.g.showPlayer(true); // a scope you looked through as you got on may have hidden you
    game.ride = null;
    this.riding = null;
    game.jumpQ = false;
    view.camYaw = wrap(view.camYaw + view.lookOff);
    view.lookOff = 0;
  }

  nearestCar = () => {
    const { player, cars } = this.g,
      c = carInReach(player, cars, hasSeat);
    // E only asks the price of a car on Skroten's lot, so the car you got out of beats a nearer one of those: you step out right
    // beside them. Only then: anywhere else the nearest car wins, or you couldn't walk up to a car beside your own and take it
    return c?.saleKr ? (carInReach(player, cars, enterable) ?? c) : c;
  };
  // a vehicle that floats is only got off with dry ground in a stride
  private canStepOff = (c: Car) =>
    c.T.locomotion !== Locomotion.WATER || ashoreSpot(c, this.g.collide, this.g.inWater, _shore);
  // park the car where it stands and put you on foot; the caller places you
  leaveCar = () => {
    const { game, placeCar, showPlayer } = this.g;
    const c = game.pcar!;
    c.mode = CarMode.IDLE;
    c.v = c.slip = c.drift = c.boost = c.thr = c.st = 0;
    c.air = c.vy = c.airT = 0; // out of a jump too: nothing lands an idle car
    placeCar(c);
    game.pcar = game.ride = null;
    game.inCar = false;
    showPlayer(true);
  };
  // out of the car you drive and onto your feet beside it, looking where you looked
  getOut = () => {
    const { game, view, player, collide, inWater, decks } = this.g;
    const c = game.pcar!;
    // off a jetski onto the shore beside it; with none in a stride (a sale or a gateway taking you off it), into the lake
    if (c.T.locomotion === Locomotion.WATER && ashoreSpot(c, collide, inWater, player)) player.h = c.h;
    else stepOut(player, c, collide, inWater, decks);
    // only here, where you step out yourself: a car you were busted or knocked out in stays behind, and goes with the rest
    game.lastCar = game.pcar;
    this.leaveCar();
    game.jumpQ = false;
    view.camYaw = wrap(view.camYaw + view.lookOff);
    view.lookOff = 0;
  };
  action = () => {
    const { game, player, commands, toast } = this.g;
    player.emote = null; // whatever else E does
    // the wand goes away whatever else holds you, as it always did; otherwise nothing before Start, under a title card or knocked flat
    if (!this.g.wandOut && (!game.started || game.titleCardT > 0 || this.g.knockedDown)) return;
    // when a rule says no, its reason is what you see
    this.interactions.press(
      line => commands.execute(line, 'input'),
      refused => toast(refused.text, 2),
    );
  };
  /** The `enter` command: into the car in reach, taking it if it isn't yours. Returns the line to show, or a refusal with its reason. */
  enterCar = (): string | Outcome => {
    const {
      game,
      view,
      player,
      places,
      wanted,
      menuOpen,
      showPlayer,
      rnd,
      pick,
      toast,
      carName,
      spokenName,
      driverOut,
      replaceTaken,
      drawStolen,
      pickLine,
    } = this.g;
    player.emote = null; // typed, it gets here without E
    // E checks these before it picks, but a typed line, a script or a test gets here without E
    const refusal = notPlaying(game);
    if (refusal) return refusal;
    if (places.inside) return refuse(ACTION_REFUSAL.INDOORS, 'You are inside a house.');
    if (menuOpen()) return refuse(ACTION_REFUSAL.MENU_OPEN, 'Close the menu first.');
    if (this.g.knockedDown) return refuse(ACTION_REFUSAL.KNOCKED_DOWN, 'Get up first.');
    if (game.onRoof && !game.ride) return refuse(ACTION_REFUSAL.ON_ROOF, 'Get down from the roof first.');
    if (game.inCar)
      return refuse(ACTION_REFUSAL.ALREADY_DRIVING, 'You are already in the ' + carName(game.pcar!) + '.');
    if (game.ride) return refuse(ACTION_REFUSAL.ALREADY_DRIVING, this.offFirst);
    const c = this.nearestCar();
    if (!c) return refuse(ACTION_REFUSAL.NO_CAR_IN_REACH, 'No car in reach.');
    if (c.saleKr) return refuse(ACTION_REFUSAL.CAR_FOR_SALE, 'The ' + carName(c) + ' is for sale at Skroten.');
    // as fast as you could get out of a car, and no faster, you can still pull open the door of one someone drives
    if (tooFastToTake(c)) return refuse(ACTION_REFUSAL.CAR_MOVING, 'The ' + carName(c) + ' is moving too fast.');
    // with witnesses, whether anyone saw you take a parked car is asked once you sit in it, below: before, the car's
    // own body would hide you from anyone across it
    const { tookParked } = this.g,
      askWitnesses =
        c.mode !== CarMode.AI && c.mode !== CarMode.CREW && c.keeper === Keeper.VILLAGE ? tookParked : null; // only a theft is asked about: a ride nobody keeps is no crime (takeRide)
    if (c.mode === CarMode.AI) {
      driverOut(c);
      wanted.addStar(
        pick([
          '”Hörru! Det där är min bil!”',
          '”Men va fan gör du?!”',
          '”Polisen! Han tar ' + (spokenName(c) || 'min ' + c.T.name) + '!”',
          '”Ring snuten! Han snor min bil!”',
        ]) + ' The driver calls the police.',
      );
      replaceTaken(c, player);
    } else if (c.mode === CarMode.CREW) {
      // the crew's members are drawn by the crew itself and stand where they lost it, so nobody is thrown out of the door,
      // and no car takes its place in traffic. The EPA gang names its EPA; any other crew (Moheda's raggare, #704) its car
      const isEpa = c.type === 'epa';
      wanted.addStar(
        pick([
          isEpa ? '”Hörru! Dä ä våran EPA!”' : '”Hörru! Dä ä våran bil!”',
          isEpa ? "”Va fan, han snor EPA:n! Kom tebaks mä'n!”" : "”Va fan, han snor bilen! Kom tebaks mä'n!”",
          "”Men sluta! Vi har ju precis vaxat'n!”",
          "”Ge hit'n! Ja har inte ens fått köra än!”",
        ]) + ' Someone nearby calls the police.',
      );
    } else if (c.keeper === Keeper.VILLAGE && !tookParked) {
      if (wanted.police.length || rnd() < 0.35)
        wanted.addStar(
          pickLine(WANTED_LINES) + ' A neighbour saw you take the ' + carName(c) + ' and called the police.',
        );
      else
        toast(
          c.type === 'epa'
            ? 'EPA-traktor: legally limited to 30 km/h. Good luck outrunning anyone.'
            : 'You took the ' + carName(c) + '. ' + NOBODY_NOTICED,
        );
    }
    // true when it was someone's in the village: then it counts as stolen, the first time only
    if (takeRide(c)) {
      game.stolen++;
      drawStolen();
    }
    c.mode = CarMode.PLAYER;
    c.vh = c.h;
    c.slip = c.drift = c.boost = c.loose = c.thr = c.st = 0;
    game.pcar = game.ride = c;
    game.inCar = true;
    this.g.stowForCar(); // your hands are on the wheel: what you held is in your pocket, but for a gun (#713)
    player.y = player.vy = player.floor = 0;
    this.g.settleMoves();
    showPlayer(false);
    view.lookOff = 0;
    view.camYaw = c.h;
    if (askWitnesses && !askWitnesses(c))
      toast(
        c.type === 'epa'
          ? 'EPA-traktor: legally limited to 30 km/h. Good luck outrunning anyone.'
          : 'You took the ' + carName(c) + '. ' + NOBODY_NOTICED,
      );
    return 'You are in the ' + carName(c) + '.';
  };
  /**
   * The `exit` command: out of the car you drive, unless it is still too fast, or off what you ride, at any speed (a
   * jump, at speed). Returns the line to show, or a refusal with its reason.
   */
  exitCar = (): string | Outcome => {
    const { game, menuOpen, carName } = this.g;
    const refusal = notPlaying(game);
    if (refusal) return refusal;
    if (menuOpen()) return refuse(ACTION_REFUSAL.MENU_OPEN, 'Close the menu first.');
    if (this.riding) return this.getOffRide();
    if (!game.inCar) return refuse(ACTION_REFUSAL.NOT_DRIVING, 'You are not in a car.');
    if (tooFastToGetOut(game.pcar!)) return refuse(ACTION_REFUSAL.TOO_FAST, 'Slow down before you get out.');
    if (!this.canStepOff(game.pcar!)) return refuse(ACTION_REFUSAL.NO_SHORE, 'Steer in to the shore to get off.');
    const name = carName(game.pcar!);
    this.getOut();
    return 'You got out of the ' + name + '.';
  };
  respawn = () => {
    const { game, player, leaveHouse, collide } = this.g;
    leaveHouse();
    if (game.inCar) {
      if (game.lastCar === game.pcar) game.lastCar = null; // one you'd got out of before stays behind too, not for good
      this.leaveCar();
    }
    const c = this.riding;
    if (c) {
      this.leaveRide();
      c.sendHome(); // it doesn't stand about where you were caught: it is back where it belongs
    }
    standAt(player, HOME.x, HOME.z);
    player.emote = null;
    this.g.settleMoves();
    if (this.g.wandOut) this.g.endWand(WandEnd.LEFT); // R, Gripen! or a knock-out: you left your cat, with a word
    this.g.respawned?.();
    game.jumpQ = false;
    collide(player, 0.6);
  };
  // R: Torget, but with the police after you it is Gripen!, or R would end any chase (#67)
  backToTorget = () => {
    const { wanted, abandonHeist } = this.g;
    if (!wanted.stars) {
      abandonHeist(); // or R would carry the loot past the patrols, as looting unseen gives no stars
      return this.respawn();
    }
    const stars = wanted.stars;
    wanted.clear();
    this.busted(stars);
  };
  // the fine goes by the stars you had, which are already cleared
  busted = (stars = 0) => {
    const { health, wallet, drawHealth, titleCard, caught, radio } = this.g;
    const said = radio(RadioEvent.CAUGHT); // asked before the respawn, so it names the street you were caught on
    caught();
    const fineKr = fine(wallet.kr, stars);
    pay(wallet, fineKr);
    this.respawn();
    health.hp = HP_MAX;
    drawHealth();
    const msg = withRadio(
      'Busted. The police ' + (fineKr ? 'fine you ' + fmtKr(fineKr) + ' and ' : '') + 'drop you off at Torget.',
      said,
    );
    titleCard('Gripen!', msg, said ? toastSecs(msg) : undefined); // a radio line makes the card long: it stays on screen long enough to read, as a toast does, though you move again after TITLE_CARD_S
  };
  // out of stamina in deep water (#92): Torget and the stars cleared, as Gripen!, but no fine, as the police didn't catch
  // you; and a night heist ends as on R or a knock-out
  drowned = () => {
    const { wanted, health, stamina, drawHealth, titleCard, abandonHeist } = this.g;
    wanted.clear();
    abandonHeist();
    this.respawn();
    health.hp = HP_MAX;
    stamina.leftS = stamina.maxS;
    drawHealth();
    titleCard('Drunknad!', 'You ran out of strength. Someone fished you out and dropped you off at Torget.');
  };
  // health at zero: with the police after you it's Gripen!, otherwise you come to at the health centre
  knockedOut = () => {
    const { player, view, wanted, health, collide, drawHealth, titleCard, sayLater, pickLine } = this.g;
    if (wanted.stars) {
      const stars = wanted.stars;
      wanted.clear();
      this.busted(stars);
      return;
    } // Gripen! expects the stars cleared
    this.g.abandonHeist();
    this.respawn();
    standAt(player, WAKE_SPOT.x, WAKE_SPOT.z);
    collide(player, 0.6);
    view.camYaw = player.h = WAKE_SPOT.yaw; // the doors in view, so you see where you are (#285)
    health.hp = HP_MAX;
    drawHealth();
    titleCard('Däckad!', 'Knocked out. You come to at the health centre.');
    sayLater(pickLine(WAKE_LINES));
  };
}
