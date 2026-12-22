// The garage's screen (#3): DOM over the canvas that draws Garage (garage.ts) and sends it what you pick.
// The camera circles the car meanwhile (render/camera-rig.ts), so the plates keep to the edges and leave the middle to it.
import { mount, unmount } from 'svelte';
import { fmtKr, type Wallet } from './economy';
import { type Garage, type GarageShelf, type GarageTab, SHELF_LABELS } from './garage';
import { esc } from './menu';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import ColourPicker from './ui/ColourPicker.svelte';

/** What the garage's screen draws into and reads. */
export interface GarageHudDeps {
  root: HTMLElement; // #garage
  body: HTMLElement; // gets .in-garage, which hides the driving HUD
  garage: Garage;
  wallet: Wallet;
  carName(): string; // the car on the lift
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open, so you can click round the screen
  getOut(): void; // puts you on foot beside the car: the garage's Kliv ur, since E on the lift opens the garage
}

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`
const ACTS = { TAB: 'tab', SHELF: 'cat', PICK: 'pick', PAY: 'pay', UNDO: 'undo', CLOSE: 'close', OUT: 'out' } as const;

const KEYS =
  '<span><kbd>← →</kbd>Tab</span><span><kbd>↑ ↓</kbd>Shelf</span><span><kbd>1–9</kbd>Pick</span><span><kbd>Enter</kbd>Betala</span><span><kbd>Esc</kbd>Nä, dä får va</span><span>Drag to spin the car</span>';

/** Draws the garage while it's open, and takes its clicks and keys. */
export class GarageHud {
  private readonly g: GarageHudDeps;
  private drawn = -1; // the Garage version drawn
  private drawnKr = -1;
  private drawnShelf = ''; // the tab and shelf drawn: the parts plate keeps its scroll while they stay the same
  // the colour on the own-colour row's swatch: a move between two mixed colours doesn't change the Garage's version, so the
  // swatch is recoloured in place, as a redraw would take the focus out of a typed hex and close a phone's keyboard
  private drawnColour = '';
  private wasOpen = false;
  // what each draw rebuilds; display: contents, so its plates are still the grid's items. The live line stays outside it,
  // the same node throughout, so a screen reader reads Plåt-Pelle only when what he says changes, not on every redraw
  private readonly view: HTMLElement;
  private readonly live: HTMLElement;
  // the colour picker (#1044) lives in a node of its own that each draw moves into the new markup, so a drag or a typed hex
  // isn't cut by a redraw: no draw runs while a pointer is down in it
  private readonly pickerHost: HTMLElement;
  private picker: ReturnType<typeof mount> | null = null;
  // the colour the picker last sent: when the garage's colour is another (Ångra put the car's own back), the picker,
  // which reads its colour only when made, is made again from it
  private pickerSent = '';
  private pickerDown = false;

  constructor(g: GarageHudDeps) {
    this.g = g;
    g.root.innerHTML = '<div class="g-view"></div><p class="g-live" aria-live="polite"></p>';
    this.view = g.root.firstElementChild as HTMLElement;
    this.live = g.root.lastElementChild as HTMLElement;
    g.root.addEventListener('click', this.runAction);
    this.pickerHost = g.root.ownerDocument.createElement('div');
    this.pickerHost.className = 'g-picker';
    // its keys are its own (typing a hex, arrows on the wheel): the garage's and the game's keys must not see them, but Esc still closes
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
      id: PanelId.GARAGE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: () => g.garage.close(),
    });
  }

  /** Every frame: shows or hides the screen, and draws it again when the garage or the wallet changed. */
  update() {
    const { garage, root, body, wallet } = this.g,
      open = garage.isOpen;
    if (open !== this.wasOpen) {
      if (open) this.g.panels.open(PanelId.GARAGE);
      else this.g.panels.close(PanelId.GARAGE); // locks the mouse again if it was locked before
      root.hidden = !open;
      if (!open) {
        this.live.textContent = ''; // so his first line is read again next time it opens
        this.closePicker();
        this.drawnShelf = ''; // opened again, it starts at the plate's top
      }
      body.classList.toggle('in-garage', open);
      this.wasOpen = open;
      this.drawn = -1;
    }
    if (open && !this.pickerDown && (this.drawn !== garage.version || this.drawnKr !== wallet.kr)) this.draw();
    if (open && garage.customOpen && this.drawnColour !== garage.customColour) this.recolourSwatch();
  }

  // the picked row with a swatch, while the picker is open, is the own-colour choice: the shelf's listed paints aren't picked then
  private recolourSwatch() {
    const { garage } = this.g,
      i = garage.choices().findIndex(c => c.picked && c.swatch),
      swatch = this.view.querySelector<HTMLElement>(`[data-act="${ACTS.PICK}:${i}"] .g-swatch`);
    if (swatch) swatch.style.background = garage.customColour;
    this.drawnColour = garage.customColour;
  }

  /** The garage sees each key first while it's open; true when it used it. */
  private takeKey = (e: KeyboardEvent): boolean => {
    const { garage } = this.g;
    if (!garage.isOpen) return false;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code),
      onButton = e.target instanceof HTMLButtonElement;
    if (e.target instanceof Node && this.pickerHost.contains(e.target) && e.code !== 'Escape') return false; // its keys, if any got here
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) garage.close(); // a held E opened it: its repeats mustn't close it again
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') garage.stepTab(e.code === 'ArrowLeft' ? -1 : 1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') garage.stepShelf(e.code === 'ArrowUp' ? -1 : 1);
    else if (n) {
      if (!e.repeat) garage.pick(Number(n[1]) - 1); // a number held since before the garage opened picks nothing
    } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !onButton) garage.pay();
    else if (e.code === 'Backspace') garage.undo();
    else return false;
    e.preventDefault();
    this.update();
    return true;
  };

  private runAction = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!el || el.disabled) return;
    const { garage } = this.g,
      [act, arg] = el.dataset.act!.split(':');
    if (act === ACTS.TAB) garage.setTab(arg as GarageTab);
    else if (act === ACTS.SHELF) garage.setShelf(arg as GarageShelf);
    else if (act === ACTS.PICK) garage.pick(Number(arg));
    else if (act === ACTS.PAY) garage.pay();
    else if (act === ACTS.UNDO) garage.undo();
    else if (act === ACTS.CLOSE) garage.close();
    else if (act === ACTS.OUT) {
      garage.close(); // first, so what you only tried on comes off the car
      this.update(); // and off the panels, which would refuse the exit command while a screen is open
      this.g.getOut();
    }
    this.update();
  };

  // puts the colour picker in its slot: made when the slot first shows, and taken down when it goes
  private placePicker(slot: Element | null, hadFocus: HTMLElement | null) {
    if (!slot) {
      this.closePicker();
      return;
    }
    const { garage } = this.g;
    const remade = !!this.picker && garage.customColour !== this.pickerSent;
    if (remade) this.closePicker();
    const opening = !this.picker;
    if (opening) this.pickerSent = garage.customColour;
    if (!this.picker)
      this.picker = mount(ColourPicker, {
        target: this.pickerHost,
        props: {
          value: garage.customColour,
          presets: garage.pickerPresets(),
          oninput: (hex: string) => {
            garage.setCustomColour(hex);
            this.pickerSent = garage.customColour; // what the garage took: a half-typed hex isn't a colour yet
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
    const { garage, root, wallet, carName } = this.g,
      { jobs, kr } = garage.bill(),
      over = kr > wallet.kr;
    this.drawn = garage.version;
    this.drawnKr = wallet.kr;
    this.drawnColour = garage.customColour;
    const tabs = garage
      .tabs()
      .map(t => {
        const n = t.cats.filter(c => garage.changed(c)).length;
        return `<button type="button" role="tab" data-act="${ACTS.TAB}:${t.id}" aria-selected="${t.id === garage.tab}">${t.label}<small>${n ? n + ' ●' : ''}</small></button>`;
      })
      .join('');
    const shelves = garage
      .cats()
      .map(
        c =>
          `<button type="button" class="g-row" data-act="${ACTS.SHELF}:${c}" aria-pressed="${c === garage.cat}"><span class="g-name">${SHELF_LABELS[c]}</span><span class="g-sub">${esc(garage.pickedName(c))}</span><span class="g-dot">${garage.changed(c) ? '●' : ''}</span></button>`,
      )
      .join('');
    const choices = garage
      .choices()
      .map(
        (ch, i) =>
          `<button type="button" class="g-part" data-act="${ACTS.PICK}:${i}" aria-pressed="${ch.picked}"${ch.locked ? ' disabled' : ''}><kbd>${i + 1}</kbd>${ch.swatch ? `<span class="g-swatch" style="background:${ch.swatch}" aria-hidden="true"></span>` : ''}<span class="g-txt"><span class="g-ttl">${esc(ch.name)}</span><span class="g-help">${esc(ch.help)}</span></span><span class="g-price">${ch.price}</span></button>`,
      )
      .join('');
    const stats = garage
      .stats()
      .map(s => {
        const lo = Math.min(s.fromShare, s.toShare) * 100,
          hi = Math.max(s.fromShare, s.toShare) * 100,
          changed = s.from !== s.to;
        return `<div class="g-stat"><span>${s.label}</span><div class="g-bar"><i style="width:${hi}%" class="${s.better ? 'up' : 'down'}"></i><i style="width:${lo}%"></i></div><span class="g-val">${s.from}${changed ? ` <em class="${s.better ? 'up' : 'down'}">→ ${s.to}</em>` : ''}</span></div>`;
      })
      .join('');
    const note = garage.note(),
      line = 'Plåt-Pelle: ' + garage.line(),
      focused = root.ownerDocument.activeElement,
      refocus = focused instanceof HTMLElement && root.contains(focused) ? focused.dataset.act : undefined;
    const hadFocus = this.pickerHost.contains(focused) ? (focused as HTMLElement) : null; // the redraw takes the node out of the page, which drops its focus
    // the parts plate scrolls on a phone, and the redraw makes it anew at its top: on the same shelf, put it back where it was,
    // so the colour wheel doesn't scroll out of view when a drag changes the bill
    const shelf = garage.tab + ':' + garage.cat,
      scrolled = shelf === this.drawnShelf ? (this.view.querySelector('.g-parts')?.scrollTop ?? 0) : 0;
    this.drawnShelf = shelf;
    this.view.innerHTML = `
<header class="g-top"><div class="g-sign">Skroten · Verkstan<small>Plåt-Pelle’s lift</small></div><div class="g-car plate"><b>${esc(carName())}</b></div><div class="g-kr plate">${fmtKr(wallet.kr)}</div></header>
<div class="g-tabs" role="tablist" aria-label="Verkstan">${tabs}</div>
<nav class="g-nav plate" aria-label="Shelves">${shelves}</nav>
<section class="g-parts plate" aria-label="Parts">
  <p class="g-pelle" aria-hidden="true">${esc(line)}</p>
  <div class="g-list">${choices}</div>
  ${garage.customOpen ? '<div class="g-picker-slot"></div>' : ''}
  <div class="g-fill"></div>
  <div class="g-bill"><span>${jobs ? jobs + (jobs === 1 ? ' job on the bill' : ' jobs on the bill') : 'Nothing picked yet'}</span><b class="${over ? 'over' : ''}">${fmtKr(kr)}</b></div>
  <div class="g-actions"><button type="button" data-act="${ACTS.UNDO}"${jobs ? '' : ' disabled'}>Ångra</button><button type="button" class="g-pay" data-act="${ACTS.PAY}"${!jobs || over ? ' disabled' : ''}>Betala &amp; montera</button></div>
  <div class="g-leave"><button type="button" class="g-close" data-act="${ACTS.OUT}">Kliv ur</button><button type="button" class="g-close" data-act="${ACTS.CLOSE}">Nä, dä får va</button></div>
</section>
<section class="g-stats plate" aria-label="What it does to the car">${stats}${note ? `<p class="g-note">${note.limiterKey ? '<kbd>T</kbd>' : ''}${esc(note.text)}</p>` : ''}</section>
<div class="g-keys">${KEYS}</div>`;
    const opening = garage.customOpen && !this.picker; // placePicker scrolls a new wheel into view: leave that be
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
}
