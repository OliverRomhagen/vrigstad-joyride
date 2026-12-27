// A workshop's screen: DOM over the canvas that draws a Workshop (workshop.ts) and sends it what you pick. Plåt-Pelle's
// garage (garage-hud.ts) draws its lift with it, and a toy's build mode its stand. What a workshop doesn't have (a till
// to pay at, a colour picker) isn't drawn. The camera circles what's worked on meanwhile, so the plates keep to the edges.
import { mount, unmount } from 'svelte';
import { fmtKr } from './economy';
import { esc } from './menu';
import { type PanelId, PanelKind, type Panels } from './panels.svelte';
import ColourPicker from './ui/ColourPicker.svelte';
import type { Workshop } from './workshop';

/** A way out of the screen: a button that closes the workshop, then does `act`. */
export interface WorkshopLeave {
  /** kebab-case; the button's data-act, so it can't be one of the screen's own acts (tab, shelf, pick, pay, undo) */
  id: string;
  label: string;
  act(): void;
  /** The button can't be pressed now (a build that can't be made can't be tried). Read as the screen draws, so what
   * it reads must change the workshop's version. It stays in the Tab order, with the screen's line saying why. */
  disabled?(): boolean;
  /** Enter presses it, away from the screen's buttons, as it pays at a till; one way out at most, on a screen without a till. */
  pressedByEnter?: boolean;
  /** The label's language, when it isn't English ('sv' for Prova). */
  lang?: string;
}

/** A tool on the screen: a button that does `act` and keeps the screen open, on every tab (the gun bench's Ta isär). */
export interface WorkshopTool {
  /** kebab-case; the button's data-act, so it can't be one of the screen's own acts, nor a way out's id */
  id: string;
  label: string;
  /** what it does: the button's description, read by a screen reader, and the pointer's tooltip */
  help: string;
  act(): void;
  /**
   * Nothing to do now (a gun already apart). Read as the screen draws, so what it reads must change the workshop's
   * version. It stays in the Tab order, so the focus stays on it once pressed.
   */
  disabled?(): boolean;
  /** why there is nothing to do while it's disabled: its description then, in place of `help` */
  whyDisabled?: string;
  /** The label's language, when it isn't English: on the label alone, as the help is English. */
  lang?: string;
}

/** A till: what's picked is paid for on one bill, from the wallet. */
export interface WorkshopTill {
  kr(): number; // what the wallet holds
  bill(): { jobs: number; kr: number };
  pay(): void;
  undo(): void;
}

/** A colour picker under the paints, open while the workshop's own-colour choice is picked. */
export interface WorkshopPaint {
  readonly customOpen: boolean;
  readonly customColour: string; // #rrggbb
  pickerPresets(): { name: string; hex: string; recent: boolean }[];
  setCustomColour(hex: string): void;
}

/** What a workshop's screen draws into and reads. */
export interface WorkshopScreenDeps<T extends string, S extends string> {
  root: HTMLElement; // gets the screen's plates; its class `workshop` lays them out. A dialog: it takes the focus while open
  canvas: Pick<HTMLElement, 'focus'>; // gets the focus back on close, when what had it before is gone
  body: HTMLElement; // gets `bodyClass` while it's open, which hides the driving HUD
  bodyClass: string;
  panelId: PanelId;
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open, so you can click round the screen
  workshop: Workshop<T, S>;
  sign: { title: string; sub: string };
  /** Who says the workshop's line, before it ('Plåt-Pelle'); '' says it with no one's name. */
  speaker: string;
  /** What is worked on, on the plate beside the sign. */
  subject(): string;
  /** The tab strip's name, for a screen reader. */
  tabsLabel: string;
  /** The tabs' language, when it isn't English ('sv'), so a screen reader says them right. */
  tabsLang?: string;
  /** The stats plate's name, for a screen reader. */
  statsLabel: string;
  /** The key strip at the foot: HTML, written by the caller, never from data. */
  keys: string;
  leave: readonly WorkshopLeave[];
  /** Buttons that act and stay, over the ways out. */
  tools?: readonly WorkshopTool[];
  till?: WorkshopTill;
  paint?: WorkshopPaint;
}

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`; a way out's is its id
const ACTS = { TAB: 'tab', SHELF: 'shelf', PICK: 'pick', PAY: 'pay', UNDO: 'undo' } as const;

/** What refocusAct gives for the shelf's picked choice, where Enter pays or tries the build. */
export const PICKED = 'picked';

/**
 * The data-act of the button to focus again after a redraw, given the one that had the focus, or PICKED. Shelves are
 * buttons by their place, so once the tab has changed (← or →) a shelf's place is another shelf: the focus goes to the
 * picked choice instead. A choice's focus follows the pick (a number key, ↑ or ↓ to another shelf), so Enter then pays
 * for or tries what is picked, rather than picking again the choice that had the focus.
 */
export function refocusAct(focused: string | undefined, tabChanged: boolean): string | undefined {
  if (focused?.startsWith(ACTS.SHELF + ':') && tabChanged) return PICKED;
  if (focused?.startsWith(ACTS.PICK + ':')) return PICKED;
  return focused;
}

/**
 * Whether Enter presses the screen's Enter way (the till's Betala, or a way out such as Prova): when the focus isn't on a
 * button, whose own Enter would press it, or is on the picked choice, which picking again would leave as it is.
 */
export function enterPays(onButton: boolean, onPickedChoice: boolean): boolean {
  return !onButton || onPickedChoice;
}

/** Draws a workshop while it's open, and takes its clicks and keys. */
export class WorkshopScreen<T extends string, S extends string> {
  private readonly g: WorkshopScreenDeps<T, S>;
  private drawn = -1; // the Workshop version drawn
  private drawnKr = -1;
  private drawnShelf = ''; // the tab and shelf drawn: the parts plate keeps its scroll while they stay the same
  private drawnTab = ''; // the tab drawn: a focused shelf isn't focused again on another tab
  // the colour on the own-colour row's swatch: a move between two mixed colours doesn't change the workshop's version, so the
  // swatch is recoloured in place, as a redraw would take the focus out of a typed hex and close a phone's keyboard
  private drawnColour = '';
  private wasOpen = false;
  // what each draw rebuilds; display: contents, so its plates are still the grid's items. The live line stays outside it,
  // the same node throughout, so a screen reader reads the line only when what is said changes, not on every redraw
  private readonly view: HTMLElement;
  private readonly live: HTMLElement;
  // the colour picker (#1044) lives in a node of its own that each draw moves into the new markup, so a drag or a typed hex
  // isn't cut by a redraw: no draw runs while a pointer is down in it
  private readonly pickerHost: HTMLElement;
  private picker: ReturnType<typeof mount> | null = null;
  // the colour the picker last sent: when the workshop's colour is another (Ångra put the car's own back), the picker,
  // which reads its colour only when made, is made again from it
  private pickerSent = '';
  private pickerDown = false;
  // what had the focus when the screen opened, which gets it back on close; null for the page itself
  private focusBefore: HTMLElement | null = null;
  private focusOnDraw = false; // the screen has just opened: its first draw puts the focus in it

  constructor(g: WorkshopScreenDeps<T, S>) {
    this.g = g;
    g.root.classList.add('workshop');
    g.root.setAttribute('aria-modal', 'true');
    g.root.tabIndex = -1; // takes the focus when no choice can: Enter pays from there
    g.root.innerHTML = '<div class="g-view"></div><p class="g-live" aria-live="polite"></p>';
    this.view = g.root.firstElementChild as HTMLElement;
    this.live = g.root.lastElementChild as HTMLElement;
    this.live.id = `${g.root.id || 'workshop'}-line`; // a way out that can't be pressed points at it for why
    g.root.addEventListener('click', this.runAction);
    this.pickerHost = g.root.ownerDocument.createElement('div');
    this.pickerHost.className = 'g-picker';
    // its keys are its own (typing a hex, arrows on the wheel): the workshop's and the game's keys must not see them, but Esc still closes
    this.pickerHost.addEventListener('keydown', e => {
      if (e.code !== 'Escape') e.stopPropagation();
    });
    this.pickerHost.addEventListener('pointerdown', () => {
      this.pickerDown = true;
    });
    const release = () => {
      if (!this.pickerDown) return;
      this.pickerDown = false;
      this.update();
    };
    g.root.ownerDocument.addEventListener('pointerup', release);
    g.root.ownerDocument.addEventListener('pointercancel', release);
    g.panels.register({
      id: g.panelId,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: () => g.workshop.close(),
    });
  }

  /** Every frame: shows or hides the screen, and draws it again when the workshop or the wallet changed. */
  update() {
    const { workshop, root, body, till, paint } = this.g,
      open = workshop.isOpen;
    if (open !== this.wasOpen) {
      if (open) {
        const had = root.ownerDocument.activeElement;
        this.focusBefore = had instanceof HTMLElement && had !== root.ownerDocument.body ? had : null;
        this.focusOnDraw = true;
        this.g.panels.open(this.g.panelId);
      } else this.g.panels.close(this.g.panelId); // locks the mouse again if it was locked before
      root.hidden = !open;
      if (!open) {
        this.live.textContent = ''; // so the first line is read again next time it opens
        this.closePicker();
        this.drawnShelf = ''; // opened again, it starts at the plate's top
        this.drawnTab = '';
      }
      body.classList.toggle(this.g.bodyClass, open);
      if (!open) this.returnFocus(); // after the class goes, so a HUD button that had the focus can be seen, and take it, again
      this.wasOpen = open;
      this.drawn = -1;
    }
    if (open && !this.pickerDown && (this.drawn !== workshop.version || (till && this.drawnKr !== till.kr())))
      this.draw();
    if (open && paint?.customOpen && this.drawnColour !== paint.customColour) this.recolourSwatch(paint);
  }

  // the picked row with a swatch, while the picker is open, is the own-colour choice: the shelf's listed paints aren't picked then
  private recolourSwatch(paint: WorkshopPaint) {
    const i = this.g.workshop.choices().findIndex(c => c.picked && c.swatch),
      swatch = this.view.querySelector<HTMLElement>(`[data-act="${ACTS.PICK}:${i}"] .g-swatch`);
    if (swatch) swatch.style.background = paint.customColour;
    this.drawnColour = paint.customColour;
  }

  /** The workshop sees each key first while it's open; true when it used it. */
  private takeKey = (e: KeyboardEvent): boolean => {
    const { workshop, till } = this.g;
    if (!workshop.isOpen) return false;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code),
      onButton = e.target instanceof HTMLButtonElement,
      onPicked =
        onButton &&
        e.target.dataset.act?.startsWith(ACTS.PICK + ':') &&
        e.target.getAttribute('aria-pressed') === 'true',
      enterWay = this.g.leave.find(l => l.pressedByEnter);
    if (e.target instanceof Node && this.pickerHost.contains(e.target) && e.code !== 'Escape') return false; // its keys, if any got here
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) workshop.close(); // a held E opened it: its repeats mustn't close it again
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') workshop.stepTab(e.code === 'ArrowLeft' ? -1 : 1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') workshop.stepShelf(e.code === 'ArrowUp' ? -1 : 1);
    else if (n) {
      if (!e.repeat) workshop.pick(Number(n[1]) - 1); // a number held since before the workshop opened picks nothing
    } else if (
      (till || enterWay) &&
      (e.code === 'Enter' || e.code === 'NumpadEnter') &&
      enterPays(onButton, !!onPicked)
    ) {
      if (e.repeat) {
        // a held Enter pays or tries once
      } else if (till) till.pay();
      else if (enterWay && !enterWay.disabled?.()) this.leaveBy(enterWay);
    } else if (e.code === 'Tab') {
      // Tab wraps inside the screen, as the map's does, so it never reaches the HUD hidden behind it (the root is aria-modal)
      const buttons = [...this.view.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],
        at = buttons.indexOf(e.target as HTMLButtonElement),
        to = e.shiftKey ? (at <= 0 ? buttons.length - 1 : -1) : at < 0 || at === buttons.length - 1 ? 0 : -1;
      if (to < 0) return true; // inside, not at an end: the browser moves it
      e.preventDefault();
      buttons[to]?.focus();
      return true;
    } else if (till && e.code === 'Backspace') till.undo();
    else if (e.code === 'Space') {
      // the game's Space (a jump on foot, the brake) waits while the screen is open; on a button, its own Space presses it
      if (!onButton) e.preventDefault();
      return true;
    } else return false;
    e.preventDefault();
    this.update();
    return true;
  };

  private runAction = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const { workshop, till } = this.g,
      [act, arg] = el.dataset.act!.split(':'),
      i = Number(arg);
    if (act === ACTS.TAB) {
      const tab = workshop.tabs()[i];
      if (tab) workshop.setTab(tab.id);
    } else if (act === ACTS.SHELF) {
      const shelf = workshop.shelves()[i];
      if (shelf !== undefined) workshop.setShelf(shelf);
    } else if (act === ACTS.PICK) workshop.pick(i);
    else if (act === ACTS.PAY) till?.pay();
    else if (act === ACTS.UNDO) till?.undo();
    else {
      const way = this.g.leave.find(l => l.id === act),
        tool = this.g.tools?.find(t => t.id === act);
      if (way) this.leaveBy(way);
      else tool?.act();
    }
    this.update();
  };

  private leaveBy(way: WorkshopLeave) {
    this.g.workshop.close(); // first, so what you only tried on comes off
    this.update(); // and off the panels, which would refuse a command (the exit) while a screen is open
    way.act();
  }

  // the focus goes back where it was before the screen opened, or to the game's canvas when that is gone
  private returnFocus() {
    const back = this.focusBefore;
    this.focusBefore = null;
    if (back?.isConnected && !this.g.root.contains(back)) back.focus({ preventScroll: true });
    if (this.g.root.ownerDocument.activeElement !== back) this.g.canvas.focus({ preventScroll: true }); // gone, hidden or not focusable
  }

  // puts the colour picker in its slot: made when the slot first shows, and taken down when it goes
  private placePicker(slot: Element | null, hadFocus: HTMLElement | null) {
    const { paint } = this.g;
    if (!slot || !paint) {
      this.closePicker();
      return;
    }
    const remade = !!this.picker && paint.customColour !== this.pickerSent;
    if (remade) this.closePicker();
    const opening = !this.picker;
    if (opening) this.pickerSent = paint.customColour;
    if (!this.picker)
      this.picker = mount(ColourPicker, {
        target: this.pickerHost,
        props: {
          value: paint.customColour,
          presets: paint.pickerPresets(),
          oninput: (hex: string) => {
            paint.setCustomColour(hex);
            this.pickerSent = paint.customColour; // what the workshop took: a half-typed hex isn't a colour yet
          },
        },
      });
    slot.replaceWith(this.pickerHost);
    // a wheel below the panel's fold is easy to miss: bring it into view, smoothly only for those who haven't asked for less motion
    if (opening && !remade)
      this.pickerHost.querySelector('.cp-wheel')?.scrollIntoView({
        block: 'nearest',
        behavior: this.g.root.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: no-preference)').matches
          ? 'smooth'
          : 'auto',
      });
    hadFocus?.focus({ preventScroll: true });
  }

  private closePicker() {
    if (this.picker) void unmount(this.picker);
    this.picker = null;
    this.pickerDown = false;
    this.pickerHost.remove();
  }

  private draw() {
    const { workshop, root, till, paint, sign, speaker } = this.g;
    this.drawn = workshop.version;
    this.drawnKr = till ? till.kr() : -1;
    if (paint) this.drawnColour = paint.customColour;
    const tabs = workshop
      .tabs()
      .map((t, i) => {
        const n = t.shelves.filter(s => workshop.changed(s)).length;
        return `<button type="button" role="tab" data-act="${ACTS.TAB}:${i}" data-id="${esc(t.id)}" aria-selected="${t.id === workshop.tab}">${esc(t.label)}<small>${n ? n + ' ●' : ''}</small></button>`;
      })
      .join('');
    const shelves = workshop
      .shelves()
      .map(
        (s, i) =>
          `<button type="button" class="g-row" data-act="${ACTS.SHELF}:${i}" data-id="${esc(s)}" aria-pressed="${s === workshop.shelf}"><span class="g-name">${esc(workshop.shelfLabel(s))}</span><span class="g-sub">${esc(workshop.pickedName(s))}</span><span class="g-dot">${workshop.changed(s) ? '●' : ''}</span></button>`,
      )
      .join('');
    const choices = workshop
      .choices()
      .map(
        (ch, i) =>
          `<button type="button" class="g-part" data-act="${ACTS.PICK}:${i}" aria-pressed="${ch.picked}"${ch.locked ? ' disabled' : ''}><kbd>${i + 1}</kbd>${ch.swatch ? `<span class="g-swatch" style="background:${esc(ch.swatch)}" aria-hidden="true"></span>` : ''}<span class="g-txt"><span class="g-ttl">${esc(ch.name)}</span><span class="g-help">${esc(ch.help)}</span></span><span class="g-price">${esc(ch.price)}</span></button>`,
      )
      .join('');
    const stats = workshop
      .stats()
      .map(s => {
        const lo = Math.min(s.fromShare, s.toShare) * 100,
          hi = Math.max(s.fromShare, s.toShare) * 100,
          changed = s.from !== s.to;
        return `<div class="g-stat"><span>${esc(s.label)}</span><div class="g-bar"><i style="width:${hi}%" class="${s.better ? 'up' : 'down'}"></i><i style="width:${lo}%"></i></div><span class="g-val">${esc(s.from)}${changed ? ` <em class="${s.better ? 'up' : 'down'}">→ ${esc(s.to)}<span class="g-sr"> (${s.better ? 'better' : 'worse'})</span></em>` : ''}</span></div>`;
      })
      .join('');
    const note = workshop.note(),
      said = workshop.line(),
      line = speaker ? `${speaker}: ${said}` : said,
      focused = root.ownerDocument.activeElement,
      hadFocusIn = this.focusOnDraw || (focused instanceof HTMLElement && root.contains(focused)),
      refocus = this.focusOnDraw
        ? PICKED // just opened: the focus goes in, on the picked choice
        : refocusAct(
            focused instanceof HTMLElement && root.contains(focused) ? focused.dataset.act : undefined,
            this.drawnTab !== workshop.tab,
          );
    this.focusOnDraw = false;
    this.drawnTab = workshop.tab;
    const hadFocus = this.pickerHost.contains(focused) ? (focused as HTMLElement) : null; // the redraw takes the node out of the page, which drops its focus
    // the parts plate scrolls on a phone, and the redraw makes it anew at its top: on the same shelf, put it back where it was,
    // so the colour wheel doesn't scroll out of view when a drag changes the bill
    const shelf = workshop.tab + ':' + workshop.shelf,
      scrolled = shelf === this.drawnShelf ? (this.view.querySelector('.g-parts')?.scrollTop ?? 0) : 0;
    this.drawnShelf = shelf;
    const leave = this.g.leave
      .map(
        l =>
          `<button type="button" class="g-close" data-act="${esc(l.id)}"${l.lang ? ` lang="${esc(l.lang)}"` : ''}${l.disabled?.() ? ` aria-disabled="true" aria-describedby="${this.live.id}"` : ''}>${esc(l.label)}</button>`,
      )
      .join('');
    // each tool is described by a hidden line, so a greyed one says why it is, not only that it's dimmed; `hidden`, so
    // a screen reader reads it only as the button's description, not again as text after it
    const tools = (this.g.tools ?? [])
      .map(t => {
        const off = !!t.disabled?.(),
          whyId = `${this.g.root.id || 'workshop'}-tool-${t.id}`;
        return `<button type="button" class="g-tool" data-act="${esc(t.id)}" title="${esc(t.help)}" aria-describedby="${esc(whyId)}"${off ? ' aria-disabled="true"' : ''}>${t.lang ? `<span lang="${esc(t.lang)}">${esc(t.label)}</span>` : esc(t.label)}</button><span hidden id="${esc(whyId)}">${esc(off ? (t.whyDisabled ?? t.help) : t.help)}</span>`;
      })
      .join('');
    this.view.innerHTML = `
<header class="g-top"><div class="g-sign">${esc(sign.title)}<small>${esc(sign.sub)}</small></div><div class="g-car plate"><b>${esc(this.g.subject())}</b></div>${till ? `<div class="g-kr plate">${fmtKr(till.kr())}</div>` : ''}</header>
<div class="g-tabs" role="tablist" aria-label="${esc(this.g.tabsLabel)}"${this.g.tabsLang ? ` lang="${esc(this.g.tabsLang)}"` : ''}>${tabs}</div>
<nav class="g-nav plate" aria-label="Shelves">${shelves}</nav>
<section class="g-parts plate" aria-label="Parts">
  <p class="g-pelle" aria-hidden="true">${esc(line)}</p>
  <div class="g-list">${choices}</div>
  ${paint?.customOpen ? '<div class="g-picker-slot"></div>' : ''}
  <div class="g-fill"></div>
  ${till ? this.tillHtml(till) : ''}
  ${tools ? `<div class="g-tools">${tools}</div>` : ''}
  <div class="g-leave">${leave}</div>
</section>
<section class="g-stats plate" aria-label="${esc(this.g.statsLabel)}">${stats}${note ? `<p class="g-note">${note.key ? `<kbd>${esc(note.key)}</kbd>` : ''}${esc(note.text)}</p>` : ''}</section>
<div class="g-keys">${this.g.keys}</div>`;
    const opening = !!paint?.customOpen && !this.picker; // placePicker scrolls a new wheel into view: leave that be
    this.placePicker(root.querySelector('.g-picker-slot'), hadFocus);
    const parts = this.view.querySelector('.g-parts'); // after the picker is back in it, or the plate is too short to scroll that far
    if (parts && scrolled && !opening) parts.scrollTop = scrolled;
    if (this.live.textContent !== line) this.live.textContent = line;
    // on a phone the shelves scroll (a row sideways held upright, a short column held sideways), and a redraw puts them back at the
    // start: bring the open shelf into view on whichever axis scrolls
    const nav = this.view.querySelector<HTMLElement>('.g-nav'),
      open = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (nav && open) {
      const [n, o] = [nav.getBoundingClientRect(), open.getBoundingClientRect()];
      if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft += o.left - n.left - (n.width - o.width) / 2;
      if (nav.scrollHeight > nav.clientHeight) nav.scrollTop += o.top - n.top - (n.height - o.height) / 2;
    }
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top. The
    // focus stays in the screen: on the picked choice, else on the screen itself, where Enter still pays
    const again = !refocus
      ? null
      : refocus === PICKED
        ? this.view.querySelector<HTMLElement>(`[data-act^="${ACTS.PICK}:"][aria-pressed="true"]:not(:disabled)`)
        : this.view.querySelector<HTMLElement>(`[data-act="${CSS.escape(refocus)}"]:not(:disabled)`);
    if (again) again.focus({ preventScroll: true });
    else if (hadFocusIn && !root.contains(root.ownerDocument.activeElement)) root.focus({ preventScroll: true });
  }

  // the bill, Ångra and Betala: what's picked, paid for at once
  private tillHtml(till: WorkshopTill) {
    const { jobs, kr } = till.bill(),
      over = kr > till.kr();
    return `<div class="g-bill"><span>${jobs ? jobs + (jobs === 1 ? ' job on the bill' : ' jobs on the bill') : 'Nothing picked yet'}</span><b class="${over ? 'over' : ''}">${fmtKr(kr)}</b></div>
  <div class="g-actions"><button type="button" data-act="${ACTS.UNDO}"${jobs ? '' : ' disabled'}>Ångra</button><button type="button" class="g-pay" data-act="${ACTS.PAY}"${!jobs || over ? ' disabled' : ''}>Betala &amp; montera</button></div>`;
  }
}
