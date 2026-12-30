// The E prompt (the first offer of the interactions, interactions.ts: what pressing E would do here), the safehouse plate with its lying-low timer, and the speed plate.
// DOM over the canvas. Moved from src/game/main.ts (#177); main.ts passes in what the prompt asks about.

import { GAME_KEY, NEON_KEY } from './car-keys';
import type { Car } from './cars';
import { CHARACTERS, type NamedCharacter } from './characters';
import { wrecked } from './health';
import { type Offer, PromptNoteKind } from './interactions';
import type { Place } from './places';
import type { RcLab } from './rc-lab';
import { PART_SLOTS } from './sim/car-part-types';
import { hasHydraulics } from './sim/parts/suspension';
import { hasLimiterSwitch } from './sim/upgrades';
import type { GameState } from './state';

// a tuned EPA's limiter on the speed plate, with the key that flips it; a touch screen shows the Limiter button instead
const limiterNote = (c: Car, coarse: boolean) =>
  hasLimiterSwitch(c) ? (c.limiterOff ? ' · limiter off' : ' · limiter on') + (coarse ? '' : ' (T)') : '';
// the neon's switch on the speed plate, on a keyboard only: a touch screen has no button for it yet (#1844)
const neonNote = (c: Car, coarse: boolean) =>
  c.parts[PART_SLOTS.NEON] && !coarse ? (c.neonOff ? ' · neon off' : ' · neon on') + ` (${NEON_KEY.LABEL})` : '';
/**
 * The prompt's quieter second key: who a named character is (#1476), an RC toy's build mode at its stand (lab rc), or
 * an offer's second thing to do (a safehouse's wardrobe, #2217), which are never in reach together. One constant for
 * the key and the letter the prompt shows.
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

// an offer's second thing to do (the wardrobe beside Go outside): its key, or on touch a chip to tap, as the build's is
const secondNote = (label: string, coarse: boolean) =>
  coarse
    ? `<button type="button" class="build" data-second>${label}</button>`
    : `<span class="also"><kbd>${SECOND_KEY.LABEL}</kbd>${label}</span>`;

/** What the prompt reads from the rest of the game. The getters are read every time it is drawn. */
export interface ActionPromptDeps {
  $(id: string): HTMLElement;
  game: Pick<GameState, 'inCar' | 'pcar'>;
  places: { readonly inside: Place | null };
  wanted: { readonly stars: number; readonly hideLeft: number };
  interactions: { readonly top: Offer | null }; // what E would do here: the prompt draws it
  readonly bassBoxSeat?: { readonly on: boolean; switchMode(): void } | null; // a bass box you man (lab crews, #2140): its chip switches what it fires
  coarse: boolean; // a touch screen: notes with keys stay off, chips to tap show instead
  readonly remote?: Pick<RcLab, 'plate' | 'openWorkshop'> | null; // the toys you steer by remote (lab rc); null without the lab
  carName(c: Car): string;
  esc(t: string): string; // escapes a name for HTML
  showWho(who: NamedCharacter): void; // opens a named character's wiki page: the prompt's chip, tapped
  runSecond(line: string): void; // runs an offer's second command line: B, or its chip tapped
}

/** Redraws the prompt and the plates; the loop calls `update` a few times a second. */
export class ActionPrompt {
  private readonly g: ActionPromptDeps;
  // the named character the prompt is beside, whose page B opens; null when it is beside none
  private whoNear: NamedCharacter | null = null;
  // the prompt offers an RC toy's build mode (lab rc), which B opens: only then, not whenever a toy is in reach, as the
  // prompt can be offering something else (a cat, the kiosk) with a toy beside it
  private buildOffered = false;
  // the command line of the second thing to do the prompt offers, which B runs; null when it offers none
  private secondLine: string | null = null;
  /** the offer the prompt drew last, shown or quiet: the marks light its ring, without asking the list again */
  offer: Offer | null = null;
  // what the prompt last showed: it is drawn a few times a second, and rewriting the same HTML would swap the who
  // chip out from under a finger
  private shown = '';
  private hideShown = ''; // what the safehouse line last showed

  constructor(g: ActionPromptDeps) {
    this.g = g;
    g.$('prompt').addEventListener('click', e => {
      const at = e.target instanceof Element ? e.target : null,
        chip = at?.closest<HTMLElement>('[data-who]'),
        build = at?.closest<HTMLElement>('[data-build]'),
        boxMode = at?.closest<HTMLElement>('[data-box-mode]'),
        second = at?.closest<HTMLElement>('[data-second]');
      if (chip && this.whoNear) {
        g.showWho(this.whoNear);
        chip.blur(); // or Enter, the game's action key, would also press the chip again
      } else if (build && this.buildOffered) {
        this.g.remote?.openWorkshop();
        build.blur();
      } else if (boxMode && this.g.bassBoxSeat?.on) {
        this.g.bassBoxSeat.switchMode();
        boxMode.blur();
      } else if (second) {
        second.blur(); // first: what it opens (the builder) keeps the focus to give back, and Enter on the chip would open it again
        this.pressSecond();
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

  /** B, or its chip: runs the second thing to do the prompt offers; false when it offers none */
  pressSecond(): boolean {
    if (!this.secondLine) return false;
    this.g.runSecond(this.secondLine);
    return true;
  }

  private show(pr: HTMLElement, html: string) {
    if (html === this.shown) return;
    this.shown = html;
    pr.innerHTML = html;
  }

  // an offer as the prompt's HTML: its E, its label and its notes; on touch a who chip goes first, at the prompt's left end
  private html(o: Offer) {
    const { coarse, esc } = this.g;
    let before = '',
      after = '';
    for (const n of o.notes ?? []) {
      if (n.kind === PromptNoteKind.KEYS) {
        if (!coarse)
          after += `<span class="also">${n.keys.map(k => `<kbd>${esc(k)}</kbd>`).join('')}${esc(n.text)}</span>`;
      } else if (n.kind === PromptNoteKind.TAG) after += `<span class="also">${esc(n.text)}</span>`;
      else if (n.kind === PromptNoteKind.WHO) {
        this.whoNear = n.who;
        const note = whoNote(esc(CHARACTERS[n.who].name), coarse);
        if (coarse) before += note;
        else after += note;
      } else if (n.kind === PromptNoteKind.BUILD) {
        this.buildOffered = true;
        after += buildNote(esc(n.label), coarse);
      } else if (n.kind === PromptNoteKind.SECOND) {
        this.secondLine = n.run;
        after += secondNote(esc(n.label), coarse);
      } else if (n.kind === PromptNoteKind.BOX_MODE && coarse)
        after += `<button type="button" class="build" data-box-mode>${esc(n.text)}</button>`;
    }
    return before + (o.noKey ? '' : `<kbd>${esc(o.key ?? GAME_KEY.ACTION.LABEL)}</kbd>`) + esc(o.label) + after;
  }

  update() {
    const { $, game, places, wanted, coarse, carName } = this.g;
    const pr = $('prompt'),
      o = this.g.interactions.top;
    this.offer = o;
    this.whoNear = null;
    this.buildOffered = false;
    this.secondLine = null;
    $('hide').hidden = !places.inside;
    if (places.inside) {
      const hide = wanted.stars
        ? 'Lying low<b>' +
          Math.floor(Math.ceil(Math.max(0, wanted.hideLeft)) / 60) +
          ':' +
          String(Math.ceil(Math.max(0, wanted.hideLeft)) % 60).padStart(2, '0') +
          '</b>'
        : 'Safehouse · ' + places.inside.name;
      // only when it changed: the countdown ticks once a second, and a new innerHTML rebuilds the element's children
      if (hide !== this.hideShown) $('hide').innerHTML = this.hideShown = hide;
    }
    pr.hidden = !o || !!o.quiet;
    if (o && !o.quiet) this.show(pr, this.html(o));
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
      const kmh = String(Math.round(Math.abs(game.pcar.v) * 3.6)),
        name =
          carName(game.pcar) +
          (wrecked(game.pcar) ? ' · wrecked' : limiterNote(game.pcar, coarse) + neonNote(game.pcar, coarse));
      if ($('kmh').textContent !== kmh) $('kmh').textContent = kmh;
      if ($('carname').textContent !== name) $('carname').textContent = name;
    }
    $('p-limiter').hidden = !(game.inCar && game.pcar && hasLimiterSwitch(game.pcar));
    $('p-hop').hidden = !(game.inCar && game.pcar && hasHydraulics(game.pcar.parts));
  }
}
