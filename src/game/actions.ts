// What pressing E does (walk into a place, pet a cat, open the kiosk, get in or out of a car, steal one), and where you end up after Gripen! or a knock-out.
// Moved from src/game/main.ts (#177); main.ts passes in the places, the cats' menus, the police, what the HUD draws and whether the player's mesh shows. No three.js or DOM here.
// Getting in and out of a car are commands, `enter` and `exit` (#366): E only picks which and runs it through the registry,
// so a hook, the console and a test reach the same rule. A rule that says no returns a refusal from ACTION_REFUSAL with its reason, and E shows the
// reason of a refusal as a toast. The other actions follow.
import { wrap } from '#world/math';
import { type Car, CarMode } from './cars';
import type { Cat } from './cats';
import { command } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { fine, fmtKr, pay, type Wallet } from './economy';
import type { Emoting } from './emotes';
import { type Health, HP_MAX, wakeSpot, wrecked } from './health';
import { KEEPER_NIGHT_LINE, type KioskBackHatch } from './kiosk-back-hatch';
import type { Place, Places } from './places';
import { carInReach, HOME, type PlayerState, standAt, stepOut, tooFastToGetOut, tooFastToTake } from './player';
import type { Wanted } from './police';
import type { RcLab } from './rc-lab';
import { RadioEvent, withRadio } from './sim/police-radio';
import { toastSecs } from './sim/toast-secs';
import type { GameState, ViewState } from './state';

type Point = { x: number; z: number };
const WAKE_LINES = ['”Va hände? Ja minns ingenting.”', '”Aj, mitt huve…”'];
/** What you say on a new star. */
export const WANTED_LINES = [
  '”Oj, nu ä länsman efter mä!”',
  '”Ajaj, nu kommer snuten.”',
  '”Fan, nu ä snuten på mä.”',
  '”Nu blir dä bråk mä länsman, dä.”',
];

/** What E reads from the rest of the game. */
export interface ActionsDeps {
  game: GameState;
  view: ViewState;
  player: PlayerState & Emoting;
  readonly cars: readonly Car[];
  places: Pick<Places, 'inside' | 'list'>;
  wanted: Pick<Wanted, 'addStar' | 'police' | 'stars' | 'clear'>;
  health: Health;
  wallet: Wallet;
  commands: Pick<Commands, 'execute'>; // what E runs enter and exit through
  menuOpen(): boolean; // a screen is open (the menu plate, the garage, the pause menu): E closes the plate, and enter and exit wait
  closeMenu(): void;
  showPlayer(shown: boolean): void; // the player's mesh: hidden while you drive
  nearPlace(): Place | null;
  enterHouse(p: Place): void;
  leaveHouse(): void;
  nearCat(): Cat | null;
  catFirst(kt: Cat | null, pl: Place | null): boolean;
  openOwnCat(k: Cat): void;
  petCat(k: Cat): void;
  openKiosk(): void;
  openSkroten(): boolean; // Skroten's offer for the car you drive on its ring; false when it makes none, so E gets you out
  nearOwner(): boolean; // you stand on foot next to Plåt-Pelle
  talkToOwner(): void;
  nearDog(): boolean; // you stand on foot next to Bulten, Skroten's yard dog, and can pet him
  readonly kioskBack: Pick<KioskBackHatch, 'canKnock' | 'canTalk' | 'answering' | 'knock'> | null; // the kiosk's secret back hatch; null where a test leaves it out
  petDog(): void;
  nearRange(): boolean; // you stand on foot at the shooting range's firing line, where E starts a round (#545)
  offerCar(c: Car): void; // Plåt-Pelle's price for a car on Skroten's lot
  collide(o: Point, r: number): unknown;
  inWater(x: number, z: number): boolean;
  placeCar(c: Car): void;
  rnd(): number;
  pick<T>(a: readonly T[]): T;
  toast(msg: string, secs?: number): void;
  carName(c: Car): string;
  spokenName(c: Car): string | undefined; // the car's name as its driver says it, if its model has one
  driverOut(c: Car): void; // you throw the driver of a car you take out of it (#1763: throwDriver in thrown-driver.ts)
  replaceTaken(taken: Car, p: Point): void; // a traffic car you take: a new one drives in out of sight of p
  drawStolen(): void;
  stowForCar(): void; // getting into a car: what doesn't stay in your hands there goes in your pocket, and the bag hears of it (sim/inventory.ts stowForCar)
  drawHealth(): void;
  titleCard(title: string, msg: string, secs?: number): void; // secs: how long it stays on screen, else TITLE_CARD_S; it holds you still for TITLE_CARD_S at most
  radio(e: RadioEvent): string; // the police radio's line for this moment (sim/police-radio.ts)
  readonly bassBoxSeat?: { readonly on: boolean; near(): boolean; climb(): void; leave(): void } | null; // a bass box to climb onto and man (lab crews, #2140)
  respawned?(): void; // you are put back somewhere safe, however it came (Gripen!, R, knocked out): whoever was after you loses you
  caught(): void; // Gripen!, however it came: a night heist that runs (lab heist) ends, and its loot goes back
  abandonHeist(): void; // back to Torget or a safehouse without Gripen! (R, a knock-out): a running night heist ends the same way
  sayLater(line: string): void;
  pickLine(lines: readonly string[]): string;
  readonly remote?: Pick<RcLab, 'steering' | 'press' | 'pressFromRange'> | null; // the toys you steer by remote (lab rc); null without the lab
  readonly gateway?: { press(): boolean } | null; // a gateway in reach switches you into its mode, or out (#2211); false when none is
  readonly pickup?: { press(): boolean } | null; // an item lying in reach (the shovel) is yours, in your hands (#339); false when none is
  settleMoves(): void; // you are put down (a respawn, into a car): a lab character's move under way in the air ends there, not landed
  readonly knockedDown?: boolean; // knocked flat on foot (sim/knockdown.ts): you get up before you do anything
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
  MENU_OPEN: 'menu-open',
  ALREADY_DRIVING: 'already-driving',
  NO_CAR_IN_REACH: 'no-car-in-reach',
  /** the car in reach is Plåt-Pelle's to sell: E asks its price */
  CAR_FOR_SALE: 'car-for-sale',
  NOT_DRIVING: 'not-driving',
  /** the car you drive is too fast to get out of */
  TOO_FAST: 'too-fast',
  /** the car in reach has someone driving it and is too fast to take (#1763) */
  CAR_MOVING: 'car-moving',
  /** you are knocked flat (sim/knockdown.ts) */
  KNOCKED_DOWN: 'knocked-down',
} as const;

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
// a car with a seat: not a radio-controlled toy (lab rc), whose remote E takes instead
const hasSeat = (c: Car) => !c.T.toy;

/** What E does, and putting you back on your feet. */
export class Actions {
  private readonly g: ActionsDeps;

  constructor(g: ActionsDeps) {
    this.g = g;
  }

  /** Adds `enter` and `exit`: what E runs at a car, for the console, a script and a test too. */
  registerCommands(commands: Pick<Commands, 'register'>): void {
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
        help: 'get out of the car you drive',
        details: 'What E does in a car, once it is slow enough.',
        examples: ['exit'],
        access: 'player',
        args: [],
        run: () => this.exitCar(),
      }),
    );
  }

  nearestCar = () => {
    const { player, cars } = this.g,
      c = carInReach(player, cars, hasSeat);
    // E only asks the price of a car on Skroten's lot, so the car you got out of beats a nearer one of those: you step out right
    // beside them. Only then: anywhere else the nearest car wins, or you couldn't walk up to a car beside your own and take it
    return c?.saleKr ? (carInReach(player, cars, enterable) ?? c) : c;
  };
  // park the car where it stands and put you on foot; the caller places you
  leaveCar = () => {
    const { game, placeCar, showPlayer } = this.g;
    const c = game.pcar!;
    c.mode = CarMode.IDLE;
    c.v = c.slip = c.drift = c.boost = c.thr = c.st = 0;
    c.air = c.vy = c.airT = 0; // out of a jump too: nothing lands an idle car
    placeCar(c);
    game.pcar = null;
    game.inCar = false;
    showPlayer(true);
  };
  // out of the car you drive and onto your feet beside it, looking where you looked
  getOut = () => {
    const { game, view, player, collide, inWater } = this.g;
    stepOut(player, game.pcar!, collide, inWater);
    // only here, where you step out yourself: a car you were busted or knocked out in stays behind, and goes with the rest
    game.lastCar = game.pcar;
    this.leaveCar();
    game.jumpQ = false;
    view.camYaw = wrap(view.camYaw + view.lookOff);
    view.lookOff = 0;
  };
  action = () => {
    this.g.player.emote = null; // whatever else E does
    const {
      game,
      places,
      menuOpen,
      closeMenu,
      nearPlace,
      enterHouse,
      leaveHouse,
      nearCat,
      catFirst,
      openOwnCat,
      petCat,
      openKiosk,
      openSkroten,
      nearOwner,
      talkToOwner,
      nearDog,
      petDog,
      nearRange,
      offerCar,
    } = this.g;
    if (!game.started || game.titleCardT > 0 || this.g.knockedDown) return;
    if (places.inside) {
      leaveHouse();
      return;
    }
    if (menuOpen()) {
      closeMenu();
      return;
    }
    const { remote, bassBoxSeat: seat } = this.g;
    if (seat?.on) {
      seat.leave(); // up on a box you man, E gets you down, whatever else is in reach
      return;
    }
    if (remote?.steering) {
      remote.press(); // puts the remote down, whatever else is in reach
      return;
    }
    if (game.onRoof && !game.inCar) return; // up on a roof, nothing below is in reach (#1526), and the prompt offers none
    if (this.g.gateway?.press()) return; // on foot at a gateway, before the cats, places and cars around it (#2211)
    if (this.g.pickup?.press()) return; // on foot at an item lying there, as at a gateway (#339)
    const pl = nearPlace(),
      kt = nearCat();
    if (catFirst(kt, pl)) {
      if (kt!.owned) openOwnCat(kt!);
      else petCat(kt!);
      return;
    }
    if (pl) {
      if (pl.kind === 'safe') enterHouse(pl);
      else openKiosk();
      return;
    }
    if (nearRange()) {
      this.press('gallery');
      return;
    }
    const { kioskBack } = this.g;
    if (kioskBack?.canTalk) {
      this.g.toast(KEEPER_NIGHT_LINE, 3.5);
      return;
    }
    if (kioskBack?.answering || kioskBack?.knock()) return; // while she comes, E waits: it would steal a car parked behind
    if (nearDog()) {
      petDog();
      return;
    }
    if (nearOwner()) {
      talkToOwner();
      return;
    }
    if (!game.inCar && remote?.press()) return; // a toy in reach: its remote
    if (game.inCar) {
      // too fast, exit refuses; otherwise Skroten's offer for the car on its ring comes before getting out
      if (tooFastToGetOut(game.pcar!) || !openSkroten()) this.press('exit');
      return;
    }
    if (!game.inCar && seat?.near()) {
      seat.climb(); // at its car's tail, before the car itself: its doors are further forward
      return;
    }
    const c = this.nearestCar();
    if (!c) {
      remote?.pressFromRange(); // no car near: the helicopter in the air or on a roof, taken back from where you stand
      return;
    }
    if (c.saleKr) offerCar(c);
    else this.press('enter');
  };
  // runs a command as the player's key press; when it is refused, by its rule or by a hook, the reason is what you see
  private press = (line: string) => {
    const outcome = this.g.commands.execute(line, 'input');
    if (!outcome.ok) this.g.toast(outcome.text, 2);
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
    if (game.onRoof && !game.inCar) return refuse(ACTION_REFUSAL.ON_ROOF, 'Get down from the roof first.');
    if (game.inCar)
      return refuse(ACTION_REFUSAL.ALREADY_DRIVING, 'You are already in the ' + carName(game.pcar!) + '.');
    const c = this.nearestCar();
    if (!c) return refuse(ACTION_REFUSAL.NO_CAR_IN_REACH, 'No car in reach.');
    if (c.saleKr) return refuse(ACTION_REFUSAL.CAR_FOR_SALE, 'The ' + carName(c) + ' is for sale at Skroten.');
    // as fast as you could get out of a car, and no faster, you can still pull open the door of one someone drives
    if (tooFastToTake(c)) return refuse(ACTION_REFUSAL.CAR_MOVING, 'The ' + carName(c) + ' is moving too fast.');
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
    } else if (!c.owned) {
      if (wanted.police.length || rnd() < 0.35)
        wanted.addStar(
          pickLine(WANTED_LINES) + ' A neighbour saw you take the ' + carName(c) + ' and called the police.',
        );
      else
        toast(
          c.type === 'epa'
            ? 'EPA-traktor: legally limited to 30 km/h. Good luck outrunning anyone.'
            : 'You took the ' + carName(c) + '. Nobody noticed.',
        );
    }
    if (!c.owned) {
      c.owned = true;
      game.stolen++;
      drawStolen();
    }
    c.mode = CarMode.PLAYER;
    c.vh = c.h;
    c.slip = c.drift = c.boost = c.loose = c.thr = c.st = 0;
    game.pcar = c;
    game.inCar = true;
    this.g.stowForCar(); // your hands are on the wheel: what you held is in your pocket, but for a gun (#713)
    player.y = player.vy = player.floor = 0;
    this.g.settleMoves();
    showPlayer(false);
    view.lookOff = 0;
    view.camYaw = c.h;
    return 'You are in the ' + carName(c) + '.';
  };
  /** The `exit` command: out of the car you drive, unless it is still too fast. Returns the line to show, or a refusal with its reason. */
  exitCar = (): string | Outcome => {
    const { game, menuOpen, carName } = this.g;
    const refusal = notPlaying(game);
    if (refusal) return refusal;
    if (menuOpen()) return refuse(ACTION_REFUSAL.MENU_OPEN, 'Close the menu first.');
    if (!game.inCar) return refuse(ACTION_REFUSAL.NOT_DRIVING, 'You are not in a car.');
    if (tooFastToGetOut(game.pcar!)) return refuse(ACTION_REFUSAL.TOO_FAST, 'Slow down before you get out.');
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
    standAt(player, HOME.x, HOME.z);
    player.emote = null;
    this.g.settleMoves();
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
  // health at zero: with the police after you it's Gripen!, otherwise you come to at the nearest safehouse, or Torget
  knockedOut = () => {
    const { player, view, places, wanted, health, collide, drawHealth, titleCard, sayLater, pickLine } = this.g;
    if (wanted.stars) {
      const stars = wanted.stars;
      wanted.clear();
      this.busted(stars);
      return;
    } // Gripen! expects the stars cleared
    this.g.abandonHeist();
    const spot = wakeSpot(player.x, player.z, HOME, places.list);
    this.respawn();
    standAt(player, spot.x, spot.z);
    collide(player, 0.6);
    // you and the camera face the door, which is behind the spot: the spot is the door's outward normal away, so the door is the other way
    const { door } = spot as Place;
    if (door) view.camYaw = player.h = Math.atan2(-door.nx, door.nz);
    health.hp = HP_MAX;
    drawHealth();
    titleCard(
      'Däckad!',
      'Knocked out. You come to ' +
        ('name' in spot && spot.name ? 'at the safehouse on ' + spot.name : 'at Torget') +
        '.',
    );
    sayLater(pickLine(WAKE_LINES));
  };
}
