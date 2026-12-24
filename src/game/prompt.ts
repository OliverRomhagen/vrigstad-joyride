// The E prompt (what pressing E would do here), the safehouse plate with its lying-low timer, and the speed plate.
// DOM over the canvas. Moved from src/game/main.ts (#177); main.ts passes in what the prompt asks about.
import type { Car } from './cars';
import { KioskSide } from './cast/kiosk-keeper';
import { type Cat, treatsOf } from './cats';
import { CHARACTERS, NamedCharacter } from './characters';
import { clockText } from './day-cycle';
import { fmtKr } from './economy';
import { wrecked } from './health';
import type { KioskBackHatch } from './kiosk-back-hatch';
import { KIOSK_HOURS } from './opening-hours';
import type { Place } from './places';
import { tooFastToGetOut, tooFastToTake } from './player';
import type { RcLab } from './rc-lab';
import { PART_SLOTS } from './sim/car-part-types';
import { BassBoxMode } from './sim/parts/bass-box';
import { hasHydraulics } from './sim/parts/suspension';
import { hasLimiterSwitch } from './sim/upgrades';
import type { GameState } from './state';
import { LAB_KEYS } from './weapon-keys';
import { DOG_NAME } from './yard-dog';

// a tuned EPA's limiter on the speed plate, with the key that flips it; a touch screen shows the Limiter button instead
const limiterNote = (c: Car, coarse: boolean) =>
  hasLimiterSwitch(c) ? (c.limiterOff ? ' · limiter off' : ' · limiter on') + (coarse ? '' : ' (T)') : '';
/** The key that switches a car's neon off and on (sim/parts/neon.ts): one constant for the key and the letter the speed plate shows. */
export const NEON_KEY = { CODE: 'KeyN', LABEL: 'N' } as const;
/** The keys a driver plays a car's bass box with (sim/parts/bass-box.ts): off and on, and the volume down and up. */
export const BASS_BOX_KEYS = {
  POWER: { CODE: 'KeyK', LABEL: 'K' },
  DOWN: { CODE: 'Comma', LABEL: ',' },
  UP: { CODE: 'Period', LABEL: '.' },
} as const;
// beside "Get out", in a car with a bass box: its switch and its volume, as keys (the prompt shows on a keyboard only:
// the pad has no room for them)
const bassBoxNote = (c: Car) =>
  c.parts[PART_SLOTS.BASS_BOX]
    ? `<span class="also"><kbd>${BASS_BOX_KEYS.POWER.LABEL}</kbd>${c.bassBoxOff ? 'Music on' : 'Music off'}</span>` +
      `<span class="also"><kbd>${BASS_BOX_KEYS.DOWN.LABEL}</kbd><kbd>${BASS_BOX_KEYS.UP.LABEL}</kbd>Volume</span>`
    : '';
// the neon's switch on the speed plate, on a keyboard only: a touch screen has no button for it yet (#1844)
const neonNote = (c: Car, coarse: boolean) =>
  c.parts[PART_SLOTS.NEON] && !coarse ? (c.neonOff ? ' · neon off' : ' · neon on') + ` (${NEON_KEY.LABEL})` : '';
// beside "Get out": the key that switches to the driver's seat and back (cockpit.ts); a touch screen has the View button
const viewNote = (inDriverSeat: boolean) =>
  '<span class="also"><kbd>V</kbd>' + (inDriverSeat ? 'Behind the car' : 'Driver’s seat') + '</span>';

/**
 * The prompt's quieter second key: who a named character is (#1476), or an RC toy's build mode at its stand (lab rc),
 * which are never in reach together. One constant for the key and the letter the prompt shows.
 */
export const SECOND_KEY = { CODE: 'KeyB', LABEL: 'B' } as const;

// Lucide's external-link and circle-question-mark (ISC), inline: the prompt is plain HTML, not a Svelte component
const lucideIcon = (paths: string) =>
  `<svg class="icon" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const EXTERNAL_LINK_ICON = lucideIcon(
  '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
);
const WHO_ICON = lucideIcon(
  '<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',
);

/**
 * Beside a named character's E prompt: on a keyboard, a quieter second key that opens their wiki page; on touch, a chip
 * to tap, at the prompt's left end (the prompt itself sits above the pad on touch, #947).
 */
const whoNote = (name: string, coarse: boolean) =>
  coarse
    ? `<button type="button" class="who" data-who aria-label="Who’s ${name}? Opens the wiki in a new tab" title="Who’s this?">${WHO_ICON}</button>`
    : `<span class="also"><kbd>${SECOND_KEY.LABEL}</kbd>Who’s this? ${EXTERNAL_LINK_ICON}</span>`;

// beside an RC toy's prompt (lab rc): the key that opens its build mode; on touch, a chip to tap, as the pad is full
const buildNote = (label: string, coarse: boolean) =>
  coarse
    ? `<button type="button" class="build" data-build lang="sv">${label}</button>`
    : `<span class="also"><kbd>${SECOND_KEY.LABEL}</kbd><span lang="sv">${label}</span></span>`;

// the kiosk's prompt by its side: no E while the shutter is down, as it sells nothing then (E still gets her word that
// it's shut); her night side is round the back
const kioskPrompt = (side: KioskSide) =>
  side === KioskSide.DAY ? '<kbd>E</kbd>Shop at the kiosk' : 'Closed · opens ' + clockText(KIOSK_HOURS.opensH);

/** What the prompt reads from the rest of the game. The getters are read every time it is drawn. */
export interface ActionPromptDeps {
  $(id: string): HTMLElement;
  game: Pick<GameState, 'started' | 'inCar' | 'onRoof' | 'pcar' | 'inventory'>;
  places: { readonly inside: Place | null };
  wanted: { readonly stars: number; readonly hideLeft: number };
  readonly menuOpen: boolean; // a menu covers the prompt
  readonly bassBoxSeat?: {
    readonly on: boolean;
    readonly mode: BassBoxMode;
    near(): boolean;
    switchMode(): void;
  } | null; // a bass box you could climb onto or man, and what it fires (lab crews, #2140)
  readonly knockedDown?: boolean; // knocked flat on foot (sim/knockdown.ts): E does nothing until you are up
  coarse: boolean; // a touch screen: no "Get out" prompt, the E button says it
  readonly inDriverSeat: boolean; // the camera is in the driver's seat (cockpit.ts)
  readonly hasDriverSeat: boolean; // what you drive has a seat to look from: not the motocross bike (cockpit.ts)
  nearPlace(): Place | null;
  readonly kioskSide: KioskSide; // the kiosk's day side, shut, or the keeper's night side
  readonly kioskBack: Pick<KioskBackHatch, 'canKnock' | 'canTalk' | 'answering'> | null; // its secret back hatch; null where a test leaves it out
  skrotenBuys(): boolean; // the car you drive stands on Skroten's ring, and Skroten would buy it
  skrotenLiftRepairKr(): number | null; // the car you drive stands on the workshop's lift: what Plåt-Pelle asks to mend it (0 for a whole car); null when he wouldn't work on it
  skrotenDeals(): boolean; // Plåt-Pelle does business with you now
  nearOwner(): boolean; // you stand on foot next to Plåt-Pelle
  nearDog(): boolean; // you stand on foot next to Bulten, and can pet him
  nearRange(): boolean; // you stand on foot at the shooting range's firing line, where E starts a round (#545)
  readonly wandOut: boolean; // you play with your cat with the wand, and E puts it away (cats.ts)
  readonly gatewayPrompt?: string | null; // what E does at a gateway in reach, as HTML, or null away from one (#2211)
  readonly pickupPrompt?: string | null; // what E takes from an item lying in reach, as HTML, or null away from one (#339)
  readonly remote?: Pick<
    RcLab,
    'steering' | 'prompt' | 'rangePrompt' | 'plate' | 'buildPrompt' | 'openWorkshop'
  > | null; // the toys you steer by remote (lab rc); null without the lab
  nearCat(): Cat | null;
  nearestCar(): Car | null;
  catFirst(kt: Cat | null, pl: Place | null): boolean;
  carName(c: Car): string;
  esc(t: string): string; // escapes a name for HTML
  showWho(who: NamedCharacter): void; // opens a named character's wiki page: the prompt's chip, tapped
}

/** Redraws the prompt and the plates; the loop calls `update` a few times a second. */
export class ActionPrompt {
  private readonly g: ActionPromptDeps;
  // the named character the prompt is beside, whose page B opens; null when it is beside none
  private whoNear: NamedCharacter | null = null;
  // the prompt offers an RC toy's build mode (lab rc), which B opens: only then, not whenever a toy is in reach, as the
  // prompt can be offering something else (a cat, the kiosk) with a toy beside it
  private buildOffered = false;
  // what the prompt last showed: it is drawn a few times a second, and rewriting the same HTML would swap the who
  // chip out from under a finger
  private shown = '';

  constructor(g: ActionPromptDeps) {
    this.g = g;
    g.$('prompt').addEventListener('click', e => {
      const at = e.target instanceof Element ? e.target : null,
        chip = at?.closest<HTMLElement>('[data-who]'),
        build = at?.closest<HTMLElement>('[data-build]'),
        boxMode = at?.closest<HTMLElement>('[data-box-mode]');
      if (chip && this.whoNear) {
        g.showWho(this.whoNear);
        chip.blur(); // or Enter, the game's action key, would also press the chip again
      } else if (build && this.buildOffered) {
        this.g.remote?.openWorkshop();
        build.blur();
      } else if (boxMode && this.g.bassBoxSeat?.on) {
        this.g.bassBoxSeat.switchMode();
        boxMode.blur();
      }
    });
  }

  /** the named character the prompt is beside, whose page B opens; null when it is beside none */
  get who() {
    return this.whoNear;
  }

  /** the prompt offers an RC toy's build mode, which B opens (lab rc) */
  get offersBuild() {
    return this.buildOffered;
  }

  private show(pr: HTMLElement, html: string) {
    if (html === this.shown) return;
    this.shown = html;
    pr.innerHTML = html;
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
      nearRange,
      nearCat,
      nearestCar,
      catFirst,
      carName,
      esc,
    } = this.g;
    const pr = $('prompt'),
      canReach = game.started && !(game.onRoof && !game.inCar) && !this.g.knockedDown, // up on a roof, nothing below is in reach (#1526); knocked flat, nothing is
      pl = canReach && !places.inside ? nearPlace() : null,
      kt = canReach ? nearCat() : null,
      c = canReach && !game.inCar && !places.inside ? nearestCar() : null,
      liftKr = game.inCar ? skrotenLiftRepairKr() : null;
    this.whoNear = null;
    this.buildOffered = false;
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
      this.show(pr, '<kbd>E</kbd>Go outside');
    } else if (this.g.bassBoxSeat?.on) {
      pr.hidden = this.g.menuOpen;
      const isMusic = this.g.bassBoxSeat.mode === BassBoxMode.MUSIC,
        fires = isMusic ? 'fire on the beat' : 'spray paint',
        other = isMusic ? 'Switch to paint shots' : 'Switch to bass blasts';
      this.show(
        pr,
        '<kbd>E</kbd>Get down' +
          // on touch the pad's Fire says how to fire, and the pad has no room for a switch: a chip to tap instead
          (coarse
            ? `<button type="button" class="build" data-box-mode>${other}</button>`
            : `<span class="also"><kbd>${LAB_KEYS.FIRE.label}</kbd>or the mouse button: hold to ${fires}</span>` +
              `<span class="also"><kbd>${LAB_KEYS.WEAPON.label}</kbd>${other}</span>`),
      );
    } else if (this.g.remote?.steering) {
      pr.hidden = this.g.menuOpen;
      // on a keyboard, what Space (and Shift, for the helicopter) does with the toy, after the controls' toast has gone; touch labels its buttons
      const space = coarse
        ? ''
        : '<span class="also"><kbd>Space</kbd>' +
          (this.g.remote.plate?.brake ?? '') +
          '</span>' +
          (this.g.remote.plate?.down
            ? '<span class="also"><kbd>Shift</kbd>' + this.g.remote.plate.down + '</span>'
            : '');
      this.show(pr, '<kbd>E</kbd>' + this.g.remote.prompt + space);
    } else if (this.g.wandOut) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, '<kbd>E</kbd>Put the wand away');
    } else if (canReach && this.g.gatewayPrompt) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, this.g.gatewayPrompt);
    } else if (canReach && this.g.pickupPrompt) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, this.g.pickupPrompt);
    } else if (kt && catFirst(kt, pl)) {
      pr.hidden = this.g.menuOpen;
      this.show(
        pr,
        '<kbd>E</kbd>' +
          (kt.owned
            ? 'Hang out with ' + esc(kt.name)
            : 'Pet the cat' + (treatsOf(game.inventory) ? ' (offer a treat)' : '')),
      );
    } else if (pl) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, pl.kind === 'safe' ? '<kbd>E</kbd>Go inside the safehouse' : kioskPrompt(this.g.kioskSide));
    } else if (canReach && nearRange()) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, '<kbd>E</kbd>Shoot a round');
    } else if (canReach && (this.g.kioskBack?.canKnock || this.g.kioskBack?.canTalk || this.g.kioskBack?.answering)) {
      pr.hidden = this.g.menuOpen;
      const back = this.g.kioskBack;
      // no E while she comes: it waits
      this.show(
        pr,
        back.canTalk
          ? '<kbd>E</kbd>Talk to the kiosk keeper'
          : back.answering
            ? 'Someone’s coming…'
            : '<kbd>E</kbd>Knock',
      );
    } else if (canReach && nearDog()) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, '<kbd>E</kbd>Pet ' + DOG_NAME);
    } else if (canReach && nearOwner()) {
      pr.hidden = this.g.menuOpen;
      this.whoNear = NamedCharacter.PLAT_PELLE;
      const { name } = CHARACTERS[this.whoNear];
      this.show(
        pr,
        coarse
          ? whoNote(esc(name), coarse) + '<kbd>E</kbd>Talk to ' + esc(name)
          : '<kbd>E</kbd>Talk to ' + esc(name) + whoNote(esc(name), coarse),
      );
    } else if (game.inCar && game.pcar && skrotenBuys()) {
      pr.hidden = this.g.menuOpen || tooFastToGetOut(game.pcar);
      this.show(pr, '<kbd>E</kbd>Sell the ' + carName(game.pcar) + ' at Skroten');
    } else if (game.inCar && game.pcar && liftKr !== null) {
      pr.hidden = this.g.menuOpen || tooFastToGetOut(game.pcar);
      this.show(
        pr,
        liftKr
          ? '<kbd>E</kbd>Repair the ' + carName(game.pcar) + ' · ' + fmtKr(liftKr)
          : '<kbd>E</kbd>Upgrade or paint the ' + carName(game.pcar),
      );
    } else if (game.inCar && game.pcar && !coarse) {
      // too fast to get out, only the bass box's keys stay: you play it while you drive
      const fast = tooFastToGetOut(game.pcar),
        music = bassBoxNote(game.pcar);
      pr.hidden = this.g.menuOpen || (fast && !music);
      this.show(
        pr,
        fast ? music : '<kbd>E</kbd>Get out' + (this.g.hasDriverSeat ? viewNote(this.g.inDriverSeat) : '') + music,
      );
    } else if (!game.inCar && this.g.remote?.prompt) {
      pr.hidden = this.g.menuOpen;
      const build = this.g.remote.buildPrompt;
      this.buildOffered = !!build;
      this.show(pr, '<kbd>E</kbd>' + this.g.remote.prompt + (build ? buildNote(build, coarse) : ''));
    } else if (canReach && !game.inCar && this.g.bassBoxSeat?.near()) {
      pr.hidden = this.g.menuOpen;
      this.show(pr, '<kbd>E</kbd>Climb onto the bass box');
    } else if (c?.saleKr) {
      pr.hidden = this.g.menuOpen || !skrotenDeals(); // like the sell prompt, none when Plåt-Pelle would refuse: with stars, or closed
      this.show(pr, '<kbd>E</kbd>Buy the ' + carName(c) + ' · ' + fmtKr(c.saleKr));
    } else if (c) {
      pr.hidden = tooFastToTake(c); // like E, which refuses a car someone drives this fast
      this.show(
        pr,
        '<kbd>E</kbd>' + (c.owned ? 'Get in the ' : 'Steal the ') + carName(c) + (wrecked(c) ? ' (wrecked)' : ''),
      );
    } else if (!game.inCar && this.g.remote?.rangePrompt) {
      pr.hidden = this.g.menuOpen; // asked after the cars, as E does
      this.show(pr, '<kbd>E</kbd>' + this.g.remote.rangePrompt);
    } else pr.hidden = true;
    const toy = game.inCar ? null : (this.g.remote?.plate ?? null);
    const bl = game.inCar ? 'Brake' : toy ? toy.brake : 'Jump';
    if ($('p-brake').textContent !== bl) $('p-brake').textContent = bl;
    $('speed').hidden = !game.inCar && !toy;
    if ($('dmg').hidden !== !!toy) $('dmg').hidden = !!toy; // a toy has no damage to show: the meter would still hold the last car's
    if (toy) {
      const kmh = String(Math.round(Math.abs(toy.ms) * 3.6));
      if ($('kmh').textContent !== kmh) $('kmh').textContent = kmh;
      if ($('carname').textContent !== toy.name) $('carname').textContent = toy.name;
    } else if (game.inCar && game.pcar) {
      $('kmh').textContent = String(Math.round(Math.abs(game.pcar.v) * 3.6));
      $('carname').textContent =
        carName(game.pcar) +
        (wrecked(game.pcar) ? ' · wrecked' : limiterNote(game.pcar, coarse) + neonNote(game.pcar, coarse));
    }
    $('p-limiter').hidden = !(game.inCar && game.pcar && hasLimiterSwitch(game.pcar));
    $('p-hop').hidden = !(game.inCar && game.pcar && hasHydraulics(game.pcar.parts));
  }
}
