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
  /** The button can't be pressed now (a build that can't be made can't be tried). */
  disabled?(): boolean;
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
  root: HTMLElement; // gets the screen's plates; its class `workshop` lays them out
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
  /** The stats plate's name, for a screen reader. */
  statsLabel: string;
  /** The key strip at the foot: HTML, written by the caller, never from data. */
  keys: string;
  leave: readonly WorkshopLeave[];
  till?: WorkshopTill;
  paint?: WorkshopPaint;
}

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`; a way out's is its id
const ACTS = { TAB: 'tab', SHELF: 'shelf', PICK: 'pick', PAY: 'pay', UNDO: 'undo' } as const;

/**
 * The data-act of the button to focus again after a redraw, given the one that had the focus. A shelf's button is by its
 * place on the tab, so once the tab has changed (← or →) the same place is another shelf: the focus isn't put there, and
 * falls to the page, where Enter pays.
 */
export function refocusAct(focused: string | undefined, tabChanged: boolean): string | undefined {
  return tabChanged && focused?.startsWith(ACTS.SHELF + ':') ? undefined : focused;
}

/** Draws a workshop while it's open, and takes its clicks and keys. */
export class WorkshopScreen<T extends string, S extends string> {
  private readonly g: WorkshopScreenDeps<T, S>;
  private drawn = -1; // the Workshop version drawn
  private drawnKr = -1;
  private drawnShelf = ''; // the tab and shelf drawn: the parts plate keeps its scroll while they stay the same
  private drawnTab = ''; // the tab drawn: a focused shelf isn't focused again on another tab
  private drawnLeave = ''; // which ways out could be pressed, as drawn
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

  constructor(g: WorkshopScreenDeps<T, S>) {
    this.g = g;
    g.root.classList.add('workshop');
    g.root.innerHTML = '<div class="g-view"></div><p class="g-live" aria-live="polite"></p>';
    this.view = g.root.firstElementChild as HTMLElement;
    this.live = g.root.lastElementChild as HTMLElement;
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
      if (open) this.g.panels.open(this.g.panelId);
      else this.g.panels.close(this.g.panelId); // locks the mouse again if it was locked before
      root.hidden = !open;
      if (!open) {
        this.live.textContent = ''; // so the first line is read again next time it opens
        this.closePicker();
        this.drawnShelf = ''; // opened again, it starts at the plate's top
        this.drawnTab = '';
      }
      body.classList.toggle(this.g.bodyClass, open);
      this.wasOpen = open;
      this.drawn = -1;
    }
    if (
      open &&
      !this.pickerDown &&
      (this.drawn !== workshop.version || (till && this.drawnKr !== till.kr()) || this.drawnLeave !== this.leaveKey())
    )
      this.draw();
    if (open && paint?.customOpen && this.drawnColour !== paint.customColour) this.recolourSwatch(paint);
  }

  // which ways out can be pressed, as one string to compare
  private leaveKey() {
    let k = '';
    for (const l of this.g.leave) k += l.disabled?.() ? '0' : '1';
    return k;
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
      onButton = e.target instanceof HTMLButtonElement;
    if (e.target instanceof Node && this.pickerHost.contains(e.target) && e.code !== 'Escape') return false; // its keys, if any got here
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) workshop.close(); // a held E opened it: its repeats mustn't close it again
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') workshop.stepTab(e.code === 'ArrowLeft' ? -1 : 1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') workshop.stepShelf(e.code === 'ArrowUp' ? -1 : 1);
    else if (n) {
      if (!e.repeat) workshop.pick(Number(n[1]) - 1); // a number held since before the workshop opened picks nothing
    } else if (till && (e.code === 'Enter' || e.code === 'NumpadEnter') && !onButton) till.pay();
    else if (till && e.code === 'Backspace') till.undo();
    else return false;
    e.preventDefault();
    this.update();
    return true;
  };

  private runAction = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!el || el.disabled) return;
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
      const way = this.g.leave.find(l => l.id === act);
      if (way) {
        workshop.close(); // first, so what you only tried on comes off
        this.update(); // and off the panels, which would refuse a command (the exit) while a screen is open
        way.act();
      }
    }
    this.update();
  };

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
    this.drawnLeave = this.leaveKey();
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
        return `<div class="g-stat"><span>${esc(s.label)}</span><div class="g-bar"><i style="width:${hi}%" class="${s.better ? 'up' : 'down'}"></i><i style="width:${lo}%"></i></div><span class="g-val">${esc(s.from)}${changed ? ` <em class="${s.better ? 'up' : 'down'}">→ ${esc(s.to)}</em>` : ''}</span></div>`;
      })
      .join('');
    const note = workshop.note(),
      said = workshop.line(),
      line = speaker ? `${speaker}: ${said}` : said,
      focused = root.ownerDocument.activeElement,
      refocus = refocusAct(
        focused instanceof HTMLElement && root.contains(focused) ? focused.dataset.act : undefined,
        this.drawnTab !== workshop.tab,
      );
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
          `<button type="button" class="g-close" data-act="${esc(l.id)}"${l.disabled?.() ? ' disabled' : ''}>${esc(l.label)}</button>`,
      )
      .join('');
    this.view.innerHTML = `
<header class="g-top"><div class="g-sign">${esc(sign.title)}<small>${esc(sign.sub)}</small></div><div class="g-car plate"><b>${esc(this.g.subject())}</b></div>${till ? `<div class="g-kr plate">${fmtKr(till.kr())}</div>` : ''}</header>
<div class="g-tabs" role="tablist" aria-label="${esc(this.g.tabsLabel)}">${tabs}</div>
<nav class="g-nav plate" aria-label="Shelves">${shelves}</nav>
<section class="g-parts plate" aria-label="Parts">
  <p class="g-pelle" aria-hidden="true">${esc(line)}</p>
  <div class="g-list">${choices}</div>
  ${paint?.customOpen ? '<div class="g-picker-slot"></div>' : ''}
  <div class="g-fill"></div>
  ${till ? this.tillHtml(till) : ''}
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
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top
    if (refocus)
      this.view
        .querySelector<HTMLElement>(`[data-act="${CSS.escape(refocus)}"]:not(:disabled)`)
        ?.focus({ preventScroll: true });
  }

  // the bill, Ångra and Betala: what's picked, paid for at once
  private tillHtml(till: WorkshopTill) {
    const { jobs, kr } = till.bill(),
      over = kr > till.kr();
    return `<div class="g-bill"><span>${jobs ? jobs + (jobs === 1 ? ' job on the bill' : ' jobs on the bill') : 'Nothing picked yet'}</span><b class="${over ? 'over' : ''}">${fmtKr(kr)}</b></div>
  <div class="g-actions"><button type="button" data-act="${ACTS.UNDO}"${jobs ? '' : ' disabled'}>Ångra</button><button type="button" class="g-pay" data-act="${ACTS.PAY}"${!jobs || over ? ' disabled' : ''}>Betala &amp; montera</button></div>`;
  }
}
