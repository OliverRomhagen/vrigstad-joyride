// The kiosk's and the cats' menus, on the menu plate (src/game/menu.ts): what the kiosk sells, petting and adopting a stray, your own cat's menu.
// Moved from src/game/main.ts (#177); main.ts passes in the plate, the cats, your health and what the HUD draws. No three.js or DOM here.

import { KioskSide } from './cast/kiosk-keeper';
import { CAT_TREAT, type Cat, type CatColony, canTend, treatsOf } from './cats';
import { brokeLine, fmtKr, KORV_KR, pay, RULLE_KR, TREAT_BAG, TREATS_KR, TRISS_KR, type Wallet } from './economy';
import { type Health, HP_MAX, heal, KORV_HP, RULLE_HP } from './health';
import { POTATO } from './hot-potato';
import type { KioskVisits } from './kiosk-visits';
import { closedLine, KIOSK_HOURS } from './opening-hours';
import type { MenuItem } from './pets';
import type { Place } from './places';
import { give, type Items, roomFor } from './sim/inventory';
import type { GameState } from './state';

type Point = { x: number; z: number };

/** What the menus read from the rest of the game. */
export interface KioskCatMenusDeps {
  game: Pick<GameState, 'ride' | 'inventory'>;
  items: Items; // every item there is: the treats' limit is theirs
  readonly player: Point;
  colony: Pick<CatColony, 'pet' | 'adopt' | 'decline' | 'treat' | 'play' | 'sendHome'>;
  health: Health;
  openMenu(
    kind: string,
    title: string,
    items: MenuItem[],
    pick: (k: string) => void,
    stay?: (() => boolean) | null,
  ): void;
  esc(t: string): string; // escapes a name for the menu's HTML
  toast(msg: string, secs?: number): void;
  scratch(): void; // a trisslott
  potato(): void; // a round of het potatis
  wallet: Wallet;
  nearPlace(): Place | null;
  readonly kioskSide: KioskSide; // by the clock (kioskSideAt)
  visits: Pick<KioskVisits, 'greet'>; // the keeper remembers you for the session, and greets you by it
  readonly stars: number; // wanted now: she noticed the sirens
  showHeart(k: Cat): void;
  drawPets(): void;
  drawTreats(): void;
  drawHealth(): void;
}

/** The kiosk's menu and the cats' menus. */
export class KioskCatMenus {
  private readonly g: KioskCatMenusDeps;

  constructor(g: KioskCatMenusDeps) {
    this.g = g;
  }

  // the kiosk's one lucka, on the menu plate; outside its hours, the keeper's word that it's shut: at night too, as
  // her night side is round the back (kiosk-back-hatch.ts)
  openKiosk = () => {
    const { openMenu, toast, scratch, potato, nearPlace } = this.g;
    if (this.g.kioskSide !== KioskSide.DAY) {
      toast(closedLine(KIOSK_HOURS), 3.5);
      return;
    }
    openMenu(
      'kiosk',
      this.g.esc(this.g.visits.greet(this.g.stars > 0)), // her lines hold no markup; escaped all the same
      [
        ['triss', 'Trisslott <small>' + fmtKr(TRISS_KR) + '</small>'],
        ['potato', 'Het potatis <small>' + fmtKr(POTATO.FEE_KR) + ' · vinst ' + fmtKr(POTATO.PRIZE_KR) + '</small>'],
        ['treats', 'Kattgodis (' + TREAT_BAG + ' st) <small>' + fmtKr(TREATS_KR) + '</small>'],
        ['korv', 'Korv me brö <small>' + fmtKr(KORV_KR) + ' · +' + KORV_HP + ' health</small>'],
        ['vego', 'Vegokorv me brö <small>' + fmtKr(KORV_KR) + '</small>'],
        ['rulle', 'Smålandsrulle <small>' + fmtKr(RULLE_KR) + ' · +' + RULLE_HP + ' health</small>'],
        ['no', 'Nä tack'],
      ],
      k => {
        if (k === 'triss') scratch();
        else if (k === 'potato') potato();
        else if (k === 'treats') this.buyTreats();
        else if (k === 'korv')
          this.eat(KORV_HP, KORV_KR, '”En korv me brö, tack.”', '”Varsågod. Senap å ketchup ä på disken.”');
        else if (k === 'vego')
          toast('”En vegokåv me brö, tack.”\n”Vegokåv? Nä vi ha ingen vegokåv! Den ligger i frysen.”', 4); // always sold out
        else if (k === 'rulle')
          this.eat(RULLE_HP, RULLE_KR, '”En smålandsrulle, tack.”', '”Varsågod, mos å räksallad å allt. Dä ä mat dä!”');
      },
      () => nearPlace()?.kind === 'kiosk' && this.stillOpen(),
    );
  };
  // the menu stays while the kiosk is on its day side; when the shutter comes down on it, she says why
  private stillOpen() {
    if (this.g.kioskSide === KioskSide.DAY) return true;
    this.g.toast(closedLine(KIOSK_HOURS), 3.5);
    return false;
  }
  // food from the kiosk; \n puts each speaker on their own line in the toast: you order first, then the kiosk answers
  private eat(n: number, kr: number, order: string, reply: string) {
    const { health, wallet, toast, drawHealth } = this.g;
    if (health.hp >= HP_MAX) {
      toast(order + '\n”Du ser ju mätt ut, du. Kom tebaks när du ä hungrig.”', 3);
      return;
    }
    if (!pay(wallet, kr)) {
      toast(order + '\n' + brokeLine(kr), 3.5);
      return;
    }
    heal(health, n);
    drawHealth();
    toast(order + '\n' + reply + ' +' + n + ' health.', 3.5);
  }
  private buyTreats() {
    const { game, items, wallet, toast, drawTreats } = this.g;
    if (roomFor(items, game.inventory, CAT_TREAT.id) <= 0) {
      toast('”Nämen, du har ju fickera fulla redan!”', 2.5);
      return;
    }
    if (!pay(wallet, TREATS_KR)) {
      toast(brokeLine(TREATS_KR), 3);
      return;
    }
    give(items, game.inventory, CAT_TREAT.id, TREAT_BAG); // a bag that doesn't all fit still costs a bag
    drawTreats();
    toast('”En påse kattgodis, varsågo. Kattera ä tôcka i dä.”', 4);
  }

  // a cat's menu stays open while canTend holds (src/game/cats.ts)
  private nearMenuCat = (k: Cat) => () => canTend(k, this.g.player, !!this.g.game.ride);
  // petting plays out first (cat-petting.ts): `petted` comes when your hand gets there
  petCat = (k: Cat) => {
    // your own cat's menu stays open out of reach (CAT_MENU_M), so Klappa can be chosen from where a pet can't start
    if (!this.g.colony.pet(k)) this.g.toast(`Go closer to pet ${k.name}.`, 2.5);
  };
  // the pet landed: the heart, and on the good pet that makes a cat ready to be adopted, whether it comes home with you
  petted = (k: Cat, ready: boolean) => {
    const { colony, openMenu, showHeart, drawPets } = this.g;
    showHeart(k);
    if (ready)
      openMenu(
        'adopt',
        '”Ska du följa mä hem, kisse?”',
        [
          ['adopt', 'Ja, adoptera'],
          ['no', 'Nä, inte nu'],
        ],
        c => {
          if (c === 'adopt') {
            colony.adopt(k);
            showHeart(k);
          } else colony.decline(k);
          drawPets();
        },
        this.nearMenuCat(k),
      );
  };
  // your own cat: E opens its menu rather than petting it straight away; Ge godis shows only while you have treats
  openOwnCat = (k: Cat) => {
    const { game, colony, openMenu, esc, showHeart } = this.g;
    openMenu(
      'cat',
      '”' + esc(k.name) + '”',
      [
        ['pet', 'Klappa'],
        ...(treatsOf(game.inventory) ? [['treat', 'Ge godis'] as MenuItem] : []),
        ['play', 'Leka'],
        ['home', 'Skicka hem'],
        ['no', 'Stäng'],
      ],
      c => {
        if (c === 'pet') this.petCat(k);
        else if (c === 'treat') {
          if (colony.treat(k)) showHeart(k);
        } else if (c === 'play') colony.play(k);
        else if (c === 'home') colony.sendHome();
      },
      this.nearMenuCat(k),
    );
  };
}
