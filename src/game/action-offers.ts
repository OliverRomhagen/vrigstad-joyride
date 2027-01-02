// What E can do in the game as it stands, as interactions (interactions.ts, #534): each one's offer for the prompt and E,
// and the player command it runs, which a typed line, a script or a test runs too. Each command checks for itself that
// what it acts on is there, as E only runs it when it is. Getting in and out of a car (`enter`, `exit`) are actions.ts's
// own commands, and the range's round (`gallery`) the range's. New things to do add their own interaction where their
// code lives, at a rank in INTERACTION_RANK.

import { BASS_BOX_KEYS, GAME_KEY } from './car-keys';
import type { Car } from './cars';
import { KioskSide } from './cast/kiosk-keeper';
import type { WandEnd } from './cat-wand';
import { type Cat, treatsOf } from './cats';
import { CHARACTERS, NamedCharacter } from './characters';
import { command } from './command-args';
import { type Command, type Outcome, refuse } from './commands';
import { clockText } from './day-cycle';
import { fmtKr } from './economy';
import { wrecked } from './health';
import {
  INTERACTION_RANK,
  INTERACTION_REFUSAL,
  type Interaction,
  type Offer,
  type PromptNote,
  PromptNoteKind,
} from './interactions';
import { KEEPER_NIGHT_LINE, type KioskBackHatch } from './kiosk-back-hatch';
import { KIOSK_HOURS } from './opening-hours';
import { type Place, PlaceKind, placeMark } from './places';
import { tooFastToGetOut, tooFastToTake } from './player';
import type { RcLab } from './rc-lab';
import { PART_SLOTS } from './sim/car-part-types';
import { BassBoxMode } from './sim/parts/bass-box';
import { Keeper } from './sim/riding';
import type { GameState } from './state';
import { LAB_KEYS } from './weapon-keys';
import { DOG_NAME } from './yard-dog';

/** What the offers read from the rest of the game. */
export interface ActionOffersDeps {
  game: Pick<GameState, 'inCar' | 'pcar' | 'ride' | 'inventory'>;
  player: { readonly x: number; readonly z: number }; // where you stand: how far each spot is
  places: { readonly inside: Place | null };
  readonly wandOut: boolean; // you play with your cat with the wand (cats.ts)
  endWand(why?: WandEnd): void; // put the wand away, saying why (cats.ts's CAT_WAND_END); by default you put it away
  menuOpen(): boolean; // a screen is open: the menu plate, the garage or the pause menu
  plateOpen(): boolean; // the menu plate is open, the one screen closeMenu closes
  closeMenu(): void;
  leaveHouse(): void;
  nearPlace(): Place | null;
  enterHouse(p: Place): void;
  readonly kioskSide: KioskSide; // the kiosk's day side, shut, or the keeper's night side
  openKiosk(): void;
  nearCat(): Cat | null;
  catFirst(kt: Cat | null, pl: Place | null): boolean;
  openOwnCat(k: Cat): void;
  petCat(k: Cat): void;
  /** what E at the range's firing line offers, `Shoot Pistolserien`, built once for each round; null where it offers none */
  nearRange(): string | null;
  readonly kioskBack: Pick<KioskBackHatch, 'canKnock' | 'canTalk' | 'answering' | 'knock'> | null;
  nearDog(): boolean;
  petDog(): void;
  nearOwner(): boolean;
  talkToOwner(): void;
  openSkroten(): boolean;
  skrotenHere(): boolean; // the car you drive stands on Skroten's ring or the workshop's lift
  skrotenBuys(): boolean; // the car you drive stands on Skroten's ring, and Skroten would buy it
  skrotenLiftRepairKr(): number | null; // on the workshop's lift: what Plåt-Pelle asks to mend it (0 for a whole car); null when he wouldn't work on it
  skrotenDeals(): boolean; // Plåt-Pelle does business with you now
  offerCar(c: Car): void;
  carName(c: Car): string;
  toast(msg: string, secs?: number): void;
  readonly coarse: boolean; // a touch screen: its E button says "Get out", so the prompt doesn't
  readonly inDriverSeat: boolean;
  readonly hasDriverSeat: boolean;
  readonly bassBoxSeat?: {
    readonly on: boolean;
    readonly mode: BassBoxMode;
    near(): boolean;
    climb(): void;
    leave(): void;
  } | null;
  readonly remote?: Pick<
    RcLab,
    | 'steering'
    | 'prompt'
    | 'putDownKey'
    | 'plate'
    | 'rangePrompt'
    | 'buildPrompt'
    | 'press'
    | 'pressFromRange'
    | 'nearM'
  > | null;
  readonly gateway?: { readonly offer: Offer | null; press(): boolean } | null;
  readonly rangeTable?: { readonly offer: Offer | null } | null; // a gun on the range's weapon table in reach: E borrows it
  readonly gunBench?: { readonly offer: Offer | null } | null; // the range's gun bench in reach: E puts the gun in your hand in its vise
  readonly pickup?: { readonly offer: Offer | null; press(): boolean } | null; // an item lying in reach (the shovel, #339): press is false when none is
  // someone in the street to talk to (#718): near is where the nearest in reach stands, talk what they said, null when nobody is
  readonly person?: { near(): { readonly x: number; readonly z: number } | null; talk(): string | null } | null;
}

/** Where a command can run from, besides what it acts on being there. */
export interface ActReach {
  /** it acts on something below you, which you can't reach from up on a roof (#1526), as E can't */
  reaches?: boolean;
  /** it runs with a screen open: it is what E does then (closing it), or comes before it (inside, up on a box) */
  inMenu?: boolean;
  /** it runs whatever else is going on, knocked flat or under a title card too: putting the wand away */
  always?: boolean;
}

/** What the offers take from Actions itself. */
export interface ActionOffersOwn {
  /** why a command can't run now, as `enter` says it (before Start, knocked flat, on a roof, a menu open), else undefined */
  refusal(where: ActReach): Outcome | undefined;
  nearestCar(): Car | null;
  /** what to say when you must be on foot first: out of the car, or off the horse */
  offFirst(): string;
  /** false on a vehicle that floats with no dry ground in a stride, where `exit` refuses */
  canStepOff(c: Car): boolean;
}

const SKROTEN_MARK = placeMark({ name: 'Skroten' });

const away = (reason: string) => refuse(INTERACTION_REFUSAL.NOT_IN_REACH, reason);
const keys = (text: string, ...k: string[]): PromptNote => ({ kind: PromptNoteKind.KEYS, keys: k, text });

// beside "Get out", in a car with a bass box: its switch and its volume
const bassBoxNotes = (c: Car): PromptNote[] =>
  c.parts[PART_SLOTS.BASS_BOX]
    ? [
        keys(c.bassBoxOff ? 'Music on' : 'Music off', BASS_BOX_KEYS.POWER.LABEL),
        keys('Volume', BASS_BOX_KEYS.DOWN.LABEL, BASS_BOX_KEYS.UP.LABEL),
      ]
    : [];

/** The interactions for what E does today, in rank order, and the commands they run. */
export function actionOffers(
  g: ActionOffersDeps,
  own: ActionOffersOwn,
): { interactions: Interaction[]; commands: [string, Command][] } {
  const { game, places } = g;
  // a player command that acts on something in reach: refused before Start and the like, as `enter` is
  const act = (
    name: string,
    help: string,
    details: string,
    run: () => string | Outcome,
    where: ActReach = {},
  ): [string, Command] => [
    name,
    command({
      help,
      details,
      examples: [name],
      access: 'player',
      args: [],
      run: () => own.refusal(where) ?? run(),
    }),
  ];
  // a place's offer: the safehouse's door, or the kiosk's hatch by its side (no E while the shutter is down, though E
  // still gets her word that it's shut)
  const placeOffer = (pl: Place): Offer => {
    const at = { mark: placeMark(pl), distM: Math.hypot(pl.x - g.player.x, pl.z - g.player.z) };
    return pl.kind === PlaceKind.SAFE
      ? { label: 'Go inside the safehouse', run: 'hide', ...at }
      : g.kioskSide === KioskSide.DAY
        ? { label: 'Shop at the kiosk', run: 'shop', ...at }
        : { label: 'Closed · opens ' + clockText(KIOSK_HOURS.opensH), noKey: true, run: 'shop', ...at };
  };
  const onFoot = () => !game.ride && !places.inside;
  // the range's offer for each round, by its label, made the first time it's offered: the prompt asks every frame
  const rangeOffers = new Map<string, Offer>();
  const rangeOffer = (label: string) => {
    let offer = rangeOffers.get(label);
    if (!offer) {
      offer = { label, run: 'gallery' };
      rangeOffers.set(label, offer);
    }
    return offer;
  };

  const interactions: Interaction[] = [
    {
      rank: INTERACTION_RANK.WAND,
      offer: () => (g.wandOut ? { label: 'Put the wand away', run: 'put-away-wand' } : null),
    },
    { rank: INTERACTION_RANK.INSIDE, offer: () => (places.inside ? { label: 'Go outside', run: 'go-outside' } : null) },
    // the prompt waits behind a screen, and E closes the menu plate; the garage and the pause menu close from their own keys,
    // so E does nothing behind them, as it did before the offers
    {
      rank: INTERACTION_RANK.MENU,
      offer: () => (g.menuOpen() ? { label: '', quiet: true, run: g.plateOpen() ? 'close-menu' : undefined } : null),
    },
    {
      rank: INTERACTION_RANK.BOX_SEAT,
      offer: () => {
        const seat = g.bassBoxSeat;
        if (!seat?.on) return null;
        const isMusic = seat.mode === BassBoxMode.MUSIC,
          other = isMusic ? 'Switch to paint shots' : 'Switch to bass blasts';
        return {
          label: 'Get down',
          run: 'get-down',
          // on touch the pad's Fire says how to fire, and the pad has no room for a switch: a chip to tap instead
          notes: [
            keys('or the mouse button: hold to ' + (isMusic ? 'fire on the beat' : 'spray paint'), LAB_KEYS.FIRE.label),
            keys(other, LAB_KEYS.WEAPON.label),
            { kind: PromptNoteKind.BOX_MODE, text: other },
          ],
        };
      },
    },
    {
      rank: INTERACTION_RANK.REMOTE_HELD,
      offer: () => {
        const r = g.remote;
        if (!r?.steering || !r.prompt) return null;
        // what Space (and Shift, for the helicopter) does with the toy, after the controls' toast has gone
        const notes = [keys(r.plate?.brake ?? '', GAME_KEY.BRAKE.LABEL)];
        if (r.plate?.down) notes.push(keys(r.plate.down, GAME_KEY.RUN.LABEL));
        return { label: r.prompt, run: 'remote', notes, key: r.putDownKey };
      },
    },
    { rank: INTERACTION_RANK.GUN_BENCH, reaches: true, offer: () => g.gunBench?.offer ?? null },
    { rank: INTERACTION_RANK.RANGE_TABLE, reaches: true, offer: () => g.rangeTable?.offer ?? null },
    { rank: INTERACTION_RANK.GATEWAY, reaches: true, offer: () => g.gateway?.offer ?? null },
    { rank: INTERACTION_RANK.PICKUP, reaches: true, offer: () => g.pickup?.offer ?? null },
    {
      rank: INTERACTION_RANK.CAT,
      reaches: true,
      offer: () => {
        const kt = g.nearCat();
        if (!kt || !g.catFirst(kt, places.inside ? null : g.nearPlace())) return null;
        // no distance: catFirst already weighs the cat against the place, and the cat keeps its rank against the rest
        return kt.owned
          ? { label: 'Hang out with ' + kt.name, run: 'hang-out' }
          : { label: 'Pet the cat' + (treatsOf(game.inventory) ? ' (offer a treat)' : ''), run: 'pet-cat' };
      },
    },
    {
      rank: INTERACTION_RANK.PLACE,
      reaches: true,
      offer: () => {
        const pl = places.inside ? null : g.nearPlace();
        return pl ? placeOffer(pl) : null;
      },
    },
    {
      rank: INTERACTION_RANK.RANGE,
      reaches: true,
      offer: () => {
        const label = g.nearRange();
        return label ? rangeOffer(label) : null;
      },
    },
    {
      rank: INTERACTION_RANK.KIOSK_BACK,
      reaches: true,
      offer: () => {
        const back = g.kioskBack;
        // no E while she comes: it waits, rather than steal a car parked behind
        if (back?.canTalk) return { label: 'Talk to the kiosk keeper', run: 'talk-keeper' };
        if (back?.answering) return { label: 'Someone’s coming…', noKey: true };
        if (back?.canKnock) return { label: 'Knock', run: 'knock' };
        return null;
      },
    },
    {
      rank: INTERACTION_RANK.DOG,
      reaches: true,
      offer: () => (g.nearDog() ? { label: 'Pet ' + DOG_NAME, run: 'pet-dog' } : null),
    },
    {
      rank: INTERACTION_RANK.OWNER,
      reaches: true,
      offer: () =>
        g.nearOwner()
          ? {
              label: 'Talk to ' + CHARACTERS[NamedCharacter.PLAT_PELLE].name,
              run: 'talk-pelle',
              notes: [{ kind: PromptNoteKind.WHO, who: NamedCharacter.PLAT_PELLE }],
            }
          : null,
    },
    {
      rank: INTERACTION_RANK.REMOTE_TOY,
      reaches: true,
      offer: () => {
        const r = g.remote;
        if (game.ride || !r || r.steering || !r.prompt) return null;
        const build = r.buildPrompt;
        return {
          label: r.prompt,
          run: 'remote',
          distM: r.nearM ?? undefined,
          notes: build ? [{ kind: PromptNoteKind.BUILD, label: build }] : undefined,
        };
      },
    },
    {
      rank: INTERACTION_RANK.SKROTEN,
      offer: () => {
        const c = game.inCar ? game.pcar : null;
        if (!c || tooFastToGetOut(c)) return null; // too fast, E only says so, as exit refuses
        if (g.skrotenBuys())
          return { label: 'Sell the ' + g.carName(c) + ' at Skroten', run: 'skroten', mark: SKROTEN_MARK };
        const kr = g.skrotenLiftRepairKr();
        if (kr !== null)
          return {
            label: kr ? 'Repair the ' + g.carName(c) + ' · ' + fmtKr(kr) : 'Upgrade or paint the ' + g.carName(c),
            run: 'skroten',
          };
        // on his ring or lift when he won't, he says why, and you get out
        return g.skrotenHere() ? { label: '', run: 'skroten', fallThrough: true } : null;
      },
    },
    {
      rank: INTERACTION_RANK.EXIT,
      offer: () => {
        const c = game.inCar ? game.pcar : null;
        if (!c) return null;
        // too fast to get out, or out on the lake, only the bass box's keys stay: you play it while you drive
        const music = bassBoxNotes(c);
        if (tooFastToGetOut(c) || !own.canStepOff(c))
          return { label: '', noKey: true, quiet: g.coarse || !music.length, run: 'exit', notes: music };
        const view = g.hasDriverSeat
          ? [keys(g.inDriverSeat ? 'Behind the car' : 'Driver’s seat', GAME_KEY.VIEW.LABEL)]
          : [];
        return { label: 'Get out', quiet: g.coarse, run: 'exit', notes: [...view, ...music] };
      },
    },
    {
      rank: INTERACTION_RANK.BOX_CLIMB,
      reaches: true,
      offer: () => (onFoot() && g.bassBoxSeat?.near() ? { label: 'Climb onto the bass box', run: 'climb' } : null),
    },
    {
      rank: INTERACTION_RANK.CAR,
      reaches: true,
      offer: () => {
        const c = onFoot() ? own.nearestCar() : null;
        if (!c) return null;
        // like the sell prompt, none when Plåt-Pelle would refuse: with stars, or closed
        if (c.saleKr)
          return { label: 'Buy the ' + g.carName(c) + ' · ' + fmtKr(c.saleKr), quiet: !g.skrotenDeals(), run: 'price' };
        return {
          label:
            (c.keeper === Keeper.VILLAGE ? 'Steal the ' : 'Get in the ') + // yours, or nobody's, is no theft (takeRide)
            g.carName(c) +
            (wrecked(c) ? ' (wrecked)' : ''),
          quiet: tooFastToTake(c), // like enter, which refuses a car someone drives this fast
          run: 'enter',
        };
      },
    },
    {
      rank: INTERACTION_RANK.PERSON,
      reaches: true,
      offer: () => {
        const n = onFoot() ? (g.person?.near() ?? null) : null;
        // no distM: Talk keeps its rank, after the places and the car, rather than take E from a door it stands nearer
        return n ? { label: 'Talk', run: 'talk' } : null;
      },
    },
    {
      rank: INTERACTION_RANK.REMOTE_RANGE,
      reaches: true,
      offer: () => (!game.ride && g.remote?.rangePrompt ? { label: g.remote.rangePrompt, run: 'remote' } : null),
    },
  ];

  const cat = () => g.nearCat();
  const place = () => (places.inside || game.ride ? null : g.nearPlace());
  const commands: [string, Command][] = [
    act(
      'put-away-wand',
      'put the wand away when you play with your cat',
      'What E does while you play.',
      () => {
        if (!g.wandOut) return away('You are not playing with a cat.');
        g.endWand();
        return 'You put the wand away.';
      },
      { always: true, inMenu: true },
    ),
    act(
      'go-outside',
      'go out of the safehouse you are in',
      'What E does inside a safehouse.',
      () => {
        if (!places.inside) return away('You are not inside a house.');
        g.leaveHouse();
        return 'You are outside.';
      },
      { inMenu: true },
    ),
    act(
      'close-menu',
      'close the menu plate',
      'What E does while it is open. The garage and the pause menu close from their own keys.',
      () => {
        if (!g.plateOpen())
          return g.menuOpen()
            ? refuse(INTERACTION_REFUSAL.MENU_OPEN, 'The menu plate isn’t open: close this screen with its own key.')
            : away('No menu is open.');
        g.closeMenu();
        return 'The menu is closed.';
      },
      { inMenu: true },
    ),
    act(
      'get-down',
      'get down from the bass box you man',
      'What E does up on a bass box (lab crews).',
      () => {
        if (!g.bassBoxSeat?.on) return away('You are not on a bass box.');
        g.bassBoxSeat.leave();
        return 'You are down from the bass box.';
      },
      { inMenu: true },
    ),
    act(
      'climb',
      'climb onto the bass box of the car beside you',
      'What E does at its tail (lab crews).',
      () => {
        if (!onFoot() || !g.bassBoxSeat?.near()) return away('No bass box in reach.');
        g.bassBoxSeat.climb();
        return 'You are up on the bass box.';
      },
      { reaches: true },
    ),
    act('remote', "take an RC toy's remote, or put it down", 'What E does at a toy, or while you steer one.', () => {
      const r = g.remote;
      // taking a toy reaches below you, so not from up on a roof, as E can't; putting the remote down works anywhere
      const fromRoof = r?.steering ? undefined : own.refusal({ reaches: true });
      if (fromRoof) return fromRoof;
      if (!r?.steering && game.ride) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, own.offFirst());
      if (!r || !(r.press() || r.pressFromRange())) return away('No RC toy in reach.');
      return r.steering ? 'You have the remote.' : 'You put the remote down.';
    }),
    act(
      'talk',
      'talk to the person in reach',
      'What E does on foot beside someone in the street (#718): they stop, turn to you and say a line.',
      () => {
        if (game.ride) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, own.offFirst());
        const said = onFoot() ? (g.person?.talk() ?? null) : null;
        return said === null ? away('Nobody in reach to talk to.') : 'They say: ”' + said + '”';
      },
      { reaches: true },
    ),
    act(
      'gateway',
      'step into the gateway in reach, or back out',
      'What E does at a gateway (#2211).',
      () => (g.gateway?.press() ? 'Done at the gateway.' : away('No gateway in reach.')),
      { reaches: true },
    ),
    act(
      'pick-up',
      'pick up the item lying in reach, into your hands',
      'What E does at an item lying in the village, such as the shovel by Torget (#339).',
      () => {
        if (game.ride) return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, own.offFirst());
        // inside a safehouse the shovel outside is out of reach, though you stand by its door
        return onFoot() && g.pickup?.press() ? 'It is yours.' : away('Nothing to pick up in reach.');
      },
      { reaches: true },
    ),
    act(
      'pet-cat',
      'pet the cat in reach',
      'What E does by a cat that isn’t yours.',
      () => {
        const k = cat();
        if (!k || k.owned) return away('No stray cat in reach.');
        g.petCat(k);
        return 'You pet the cat.';
      },
      { reaches: true },
    ),
    act(
      'hang-out',
      'hang out with your cat in reach',
      'What E does by your own cat.',
      () => {
        const k = cat();
        if (!k?.owned) return away('Your cat isn’t in reach.');
        g.openOwnCat(k);
        return 'You hang out with ' + k.name + '.';
      },
      { reaches: true },
    ),
    act(
      'hide',
      'go into the safehouse in reach',
      'What E does at its door; not if a police car sees you.',
      () => {
        const pl = place();
        if (pl?.kind !== PlaceKind.SAFE) return away('No safehouse door in reach.');
        g.enterHouse(pl);
        return places.inside ? 'You are inside.' : 'You stay outside.';
      },
      { reaches: true },
    ),
    act(
      'shop',
      'shop at the kiosk on Torget',
      'What E does at its hatch.',
      () => {
        if (place()?.kind !== PlaceKind.KIOSK) return away('Go to the kiosk’s hatch first.');
        g.openKiosk();
        return 'At the kiosk.';
      },
      { reaches: true },
    ),
    act(
      'knock',
      "knock on the kiosk's back wall",
      'What E does there on her night side.',
      () => (g.kioskBack?.knock() ? 'You knock.' : away('Nothing to knock on here.')),
      { reaches: true },
    ),
    act(
      'talk-keeper',
      'talk to the kiosk keeper through her back hatch',
      'What E does once it is open.',
      () => {
        if (!g.kioskBack?.canTalk) return away('Her back hatch isn’t open.');
        g.toast(KEEPER_NIGHT_LINE, 3.5);
        return KEEPER_NIGHT_LINE;
      },
      { reaches: true },
    ),
    act(
      'pet-dog',
      'pet ' + DOG_NAME + ', Skroten’s yard dog',
      'What E does beside him.',
      () => {
        if (!g.nearDog()) return away(DOG_NAME + ' isn’t in reach.');
        g.petDog();
        return 'You pet ' + DOG_NAME + '.';
      },
      { reaches: true },
    ),
    act(
      'talk-pelle',
      'talk to Plåt-Pelle at Skroten',
      'What E does beside him.',
      () => {
        if (!g.nearOwner()) return away('Plåt-Pelle isn’t in reach.');
        g.talkToOwner();
        return 'You talk to Plåt-Pelle.';
      },
      { reaches: true },
    ),
    act(
      'skroten',
      "Skroten's offer for the car you drive",
      "What E does in a car on Skroten's ring (his price) or the workshop's lift (his garage). He says why when he won't.",
      () => {
        // E offers nothing while you roll (its offer checks the same); openSkroten itself doesn't check, so a typed line must
        if (game.inCar && game.pcar && tooFastToGetOut(game.pcar))
          return refuse(INTERACTION_REFUSAL.TOO_FAST, 'Slow down before Plåt-Pelle can look at the car.');
        return g.openSkroten() ? 'Plåt-Pelle makes an offer.' : away('Plåt-Pelle makes no offer here.');
      },
    ),
    act(
      'price',
      "ask Plåt-Pelle's price for the car in reach on his lot",
      'What E does by one.',
      () => {
        const c = onFoot() ? own.nearestCar() : null;
        if (!c?.saleKr) return away('No car for sale in reach.');
        g.offerCar(c);
        return 'Plåt-Pelle names his price.';
      },
      { reaches: true },
    ),
  ];
  return { interactions, commands };
}
