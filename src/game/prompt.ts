// The E prompt (what pressing E would do here), the safehouse plate with its lying-low timer, and the speed plate.
// DOM over the canvas. Moved from src/game/main.ts (#177); main.ts passes in what the prompt asks about.
import type { Car } from './cars';
import { KioskSide } from './cast/kiosk-keeper';
import { type Cat, treatsOf } from './cats';
import { clockText } from './day-cycle';
import { fmtKr } from './economy';
import { wrecked } from './health';
import type { KioskBackHatch } from './kiosk-back-hatch';
import { KIOSK_HOURS } from './opening-hours';
import type { Place } from './places';
import { tooFastToGetOut } from './player';
import { hasLimiterSwitch } from './sim/upgrades';
import type { GameState } from './state';
import { DOG_NAME } from './yard-dog';

// a tuned EPA's limiter on the speed plate, with the key that flips it; a touch screen shows the Limiter button instead
const limiterNote = (c: Car, coarse: boolean) =>
  hasLimiterSwitch(c) ? (c.limiterOff ? ' · limiter off' : ' · limiter on') + (coarse ? '' : ' (T)') : '';
// beside "Get out": the key that switches to the driver's seat and back (cockpit.ts); a touch screen has the View button
const viewNote = (inDriverSeat: boolean) =>
  '<span class="also"><kbd>V</kbd>' + (inDriverSeat ? 'Behind the car' : 'Driver’s seat') + '</span>';

/** What the prompt reads from the rest of the game. The getters are read every time it is drawn. */
// the kiosk's prompt by its side: no E while the shutter is down, as it sells nothing then (E still gets her word that
// it's shut); her night side is round the back
const kioskPrompt = (side: KioskSide) =>
  side === KioskSide.DAY ? '<kbd>E</kbd>Handla i kiosken' : 'Closed · opens ' + clockText(KIOSK_HOURS.opensH);

export interface ActionPromptDeps {
  $(id: string): HTMLElement;
  game: Pick<GameState, 'started' | 'inCar' | 'pcar' | 'inventory'>;
  places: { readonly inside: Place | null };
  wanted: { readonly stars: number; readonly hideLeft: number };
  readonly menuOpen: boolean; // a menu covers the prompt
  coarse: boolean; // a touch screen: no "Get out" prompt, the E button says it
  readonly inDriverSeat: boolean; // the camera is in the driver's seat (cockpit.ts)
  readonly hasDriverSeat: boolean; // what you drive has a seat to look from: not the motocross bike (cockpit.ts)
  nearPlace(): Place | null;
  readonly kioskSide: KioskSide; // the kiosk's day side, shut, or the keeper's night side (?lab=kiosk-keeper)
  readonly kioskBack: Pick<KioskBackHatch, 'canKnock' | 'canTalk' | 'answering'> | null; // its secret back hatch, with the flag
  skrotenBuys(): boolean; // the car you drive stands on Skroten's ring, and Skroten would buy it
  skrotenLiftRepairKr(): number | null; // the car you drive stands on the workshop's lift: what Plåt-Pelle asks to mend it (0 for a whole car); null when he wouldn't work on it
  skrotenDeals(): boolean; // Plåt-Pelle does business with you now
  nearOwner(): boolean; // you stand on foot next to Plåt-Pelle
  nearDog(): boolean; // you stand on foot next to Bulten, and can pet him
  nearCat(): Cat | null;
  nearestCar(): Car | null;
  catFirst(kt: Cat | null, pl: Place | null): boolean;
  carName(c: Car): string;
  esc(t: string): string; // escapes a name for HTML
}

/** Redraws the prompt and the plates; the loop calls `update` a few times a second. */
export class ActionPrompt {
  private readonly g: ActionPromptDeps;

  constructor(g: ActionPromptDeps) {
    this.g = g;
  }

  update() {
    const {
      $,
      game,
      places,
      wanted,
      coarse,
      nearPlace,
      skrotenBuys,
      skrotenLiftRepairKr,
      skrotenDeals,
      nearOwner,
      nearDog,
      nearCat,
      nearestCar,
      catFirst,
      carName,
      esc,
    } = this.g;
    const pr = $('prompt'),
      pl = game.started && !places.inside ? nearPlace() : null,
      kt = game.started ? nearCat() : null,
      c = game.started && !game.inCar && !places.inside ? nearestCar() : null,
      liftKr = game.inCar ? skrotenLiftRepairKr() : null;
    $('hide').hidden = !places.inside;
    if (places.inside) {
      $('hide').innerHTML = wanted.stars
        ? 'Lying low<b>' +
          Math.floor(Math.ceil(Math.max(0, wanted.hideLeft)) / 60) +
          ':' +
          String(Math.ceil(Math.max(0, wanted.hideLeft)) % 60).padStart(2, '0') +
          '</b>'
        : 'Safehouse · ' + places.inside.name;
      pr.hidden = false;
      pr.innerHTML = '<kbd>E</kbd>Go outside';
    } else if (kt && catFirst(kt, pl)) {
      pr.hidden = this.g.menuOpen;
      pr.innerHTML =
        '<kbd>E</kbd>' +
        (kt.owned
          ? 'Hang out with ' + esc(kt.name)
          : 'Pet the cat' + (treatsOf(game.inventory) ? ' (offer a treat)' : ''));
    } else if (pl) {
      pr.hidden = this.g.menuOpen;
      pr.innerHTML = pl.kind === 'safe' ? '<kbd>E</kbd>Go inside the safehouse' : kioskPrompt(this.g.kioskSide);
    } else if (
      game.started &&
      (this.g.kioskBack?.canKnock || this.g.kioskBack?.canTalk || this.g.kioskBack?.answering)
    ) {
      pr.hidden = this.g.menuOpen;
      const back = this.g.kioskBack;
      // no E while she comes: it waits
      pr.innerHTML = back.canTalk
        ? '<kbd>E</kbd>Talk to the kiosk keeper'
        : back.answering
          ? 'Someone’s coming…'
          : '<kbd>E</kbd>Knock';
    } else if (game.started && nearDog()) {
      pr.hidden = this.g.menuOpen;
      pr.innerHTML = '<kbd>E</kbd>Pet ' + DOG_NAME;
    } else if (game.started && nearOwner()) {
      pr.hidden = this.g.menuOpen;
      pr.innerHTML = '<kbd>E</kbd>Talk to Plåt-Pelle';
    } else if (game.inCar && game.pcar && skrotenBuys()) {
      pr.hidden = this.g.menuOpen || tooFastToGetOut(game.pcar);
      pr.innerHTML = '<kbd>E</kbd>Sell the ' + carName(game.pcar) + ' at Skroten';
    } else if (game.inCar && game.pcar && liftKr !== null) {
      pr.hidden = this.g.menuOpen || tooFastToGetOut(game.pcar);
      pr.innerHTML = liftKr
        ? '<kbd>E</kbd>Repair the ' + carName(game.pcar) + ' · ' + fmtKr(liftKr)
        : '<kbd>E</kbd>Upgrade or paint the ' + carName(game.pcar);
    } else if (game.inCar && game.pcar && !coarse) {
      pr.hidden = tooFastToGetOut(game.pcar);
      pr.innerHTML = '<kbd>E</kbd>Get out' + (this.g.hasDriverSeat ? viewNote(this.g.inDriverSeat) : '');
    } else if (c?.saleKr) {
      pr.hidden = this.g.menuOpen || !skrotenDeals(); // like the sell prompt, none when Plåt-Pelle would refuse: with stars, or closed
      pr.innerHTML = '<kbd>E</kbd>Buy the ' + carName(c) + ' · ' + fmtKr(c.saleKr);
    } else if (c) {
      pr.hidden = false;
      pr.innerHTML =
        '<kbd>E</kbd>' + (c.owned ? 'Get in the ' : 'Steal the ') + carName(c) + (wrecked(c) ? ' (wrecked)' : '');
    } else pr.hidden = true;
    const bl = game.inCar ? 'Brake' : 'Jump';
    if ($('p-brake').textContent !== bl) $('p-brake').textContent = bl;
    $('speed').hidden = !game.inCar;
    if (game.inCar && game.pcar) {
      $('kmh').textContent = String(Math.round(Math.abs(game.pcar.v) * 3.6));
      $('carname').textContent =
        carName(game.pcar) + (wrecked(game.pcar) ? ' · wrecked' : limiterNote(game.pcar, coarse));
    }
    $('p-limiter').hidden = !(game.inCar && game.pcar && hasLimiterSwitch(game.pcar));
  }
}
