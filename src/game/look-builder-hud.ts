// The character builder's screen (#18): DOM over the canvas that draws LookBuilder (look-builder.ts), takes its clicks and
// keys, and opens from the console's `look`. You stand in the middle, so the plates keep to the edges, as the garage's do,
// and it works as the garage does: tabs on top, shelves on the left, choices on the right with Ångra and the confirm button
// under them; ← → switch tab, ↑ ↓ shelf, 1–9 pick, Enter confirms and Esc leaves with nothing changed. A pick shows on you
// at once. With ?lab=characters its Characters tab picks who you play as (#1872): confirming one loads the page again,
// through the console's `play-as`.
// Page code; main.ts saves the look through AppearanceStore (appearance-store.ts).
import { choice, command, described, optional } from './command-args';
import { type Commands, refuse } from './commands';
import { fmtKr } from './economy';
import { BuilderTab, type LookBuilder, type LookSession } from './look-builder';
import { esc } from './menu';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import { type Appearance, AppearancePart, Hat, Top } from './sim/appearance';
import { PLAYABLE_ORDER, PLAYABLES, Playable } from './sim/playable';

/** What the builder's screen draws into and reads. */
export interface LookBuilderHudDeps {
  root: HTMLElement; // #look
  body: HTMLElement; // gets .in-look, which hides the HUD
  builder: LookBuilder;
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open, so you can click round the screen
  commands: Pick<Commands, 'register'>;
  refusal(): string | null; // why the builder can't open now (in a car, inside a house), or null
  turnCamera(): void; // round to your front as it opens
  dress(look: Appearance): void; // puts the look on your character
  preview(who: Playable | null, look: Appearance): void; // stands them in your place, in that look if it's you; null for your own body
  playAs(who: Playable): void; // loads the page again as them, with ?lab=characters
}

/** How long the live region stays empty before a line is written again, ms: long enough for screen readers to read it as new. */
const REREAD_MS = 100;
/** Why `look` didn't open. */
const LOOK_REFUSAL = {
  /** the tab asked for isn't there: Characters, with the characters lab off */
  NO_TAB: 'no-tab',
  /** something else holds you (a car, the cat wand): its reason says what */
  BUSY: 'busy',
} as const;
const PART_LABELS: Readonly<Record<AppearancePart, string>> = {
  [AppearancePart.BUILD]: 'Build',
  [AppearancePart.SKIN]: 'Skin',
  [AppearancePart.FACE]: 'Face',
  [AppearancePart.HAIR]: 'Hair',
  [AppearancePart.TOP]: 'Top',
  [AppearancePart.BOTTOM]: 'Bottom',
  [AppearancePart.HAT]: 'Hat',
};
// the options' names on screen; one missing here shows as its id
const OPTION_LABELS: Readonly<Record<string, string>> = { [Top.TSHIRT]: 'T-shirt', [Hat.NONE]: 'None' };
const optionLabel = (option: string) => OPTION_LABELS[option] ?? option[0].toUpperCase() + option.slice(1);

const TAB_LABELS: Readonly<Record<BuilderTab, string>> = {
  [BuilderTab.CHARACTERS]: 'Characters',
  [BuilderTab.LOOK]: 'Your look',
};

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`. SHELF is the Characters tab's
// one shelf, the characters themselves, as PART is each of Your look's
const ACTS = {
  PART: 'part',
  PICK: 'pick',
  SHELF: 'shelf',
  CHOOSE: 'choose',
  TAB: 'tab',
  UNDO: 'undo',
  CONFIRM: 'confirm',
  CLOSE: 'close',
} as const;

// the garage's keys (garage-hud.ts), so the two screens play alike; ↑ ↓ only on Your look, as the characters are one shelf
const TAB_KEYS = '<span><kbd>← →</kbd>Tab</span>';
const PART_KEYS = '<span><kbd>↑ ↓</kbd>Part</span>';
const KEYS =
  '<span><kbd>1–9</kbd>Pick</span><span><kbd>Enter</kbd>Confirm</span><span><kbd>Esc</kbd>Leave</span><span>Drag to look around, scroll to zoom</span>';
// the ids of the lines that describe the confirm button: what playing someone else costs, and where your look shows
const RELOAD_ID = 'look-reload',
  NOTE_ID = 'look-note';
// what confirming costs when it plays someone else: beside the button, and read out as you pick them
const RELOAD_LINE =
  'Playing someone else loads the page again: you start where you stand, on foot, and your car, money and stars start over.';
/** Why the builder can't open for a session while it is open for another, or for none. */
const BUILDER_BUSY_LINE = 'Close the character builder first.';

/** Draws the builder while it's open, and takes its clicks and keys. */
export class LookBuilderHud {
  private readonly g: LookBuilderHudDeps;
  private drawn = -1; // the LookBuilder version drawn
  private dressed: Appearance;
  private readonly view: HTMLElement; // what each draw rebuilds
  private readonly live: HTMLElement; // read out by screen readers, kept between draws: the character or tab you went to
  private said = ''; // the last line put in it
  private sayLater = 0; // the timer that writes a line read out again (confirm), cleared when any other line takes its place
  private drawnShelf = ''; // the tab and part drawn: the plate keeps its scroll while they stay the same
  private returnFocus: HTMLElement | null = null; // where the focus was before the builder took it, given back on close

  constructor(g: LookBuilderHudDeps) {
    this.g = g;
    this.dressed = g.builder.look;
    g.dress(this.dressed);
    g.root.innerHTML = '<div class="g-view"></div><p class="g-live" aria-live="polite"></p>';
    this.view = g.root.firstElementChild as HTMLElement;
    this.live = g.root.lastElementChild as HTMLElement;
    g.root.addEventListener('click', this.runAction);
    g.panels.register({
      id: PanelId.LOOK,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: this.close,
    });
    g.commands.register(
      'look',
      command({
        help: 'change how your character looks, or who you play',
        details: 'The closet at the back of the salon on Torget opens it on Characters (#2925).',
        examples: ['look', 'look characters'],
        access: 'player',
        args: [
          optional(
            described(
              choice('tab', Object.values(BuilderTab)),
              'the tab to open it on: Characters (with ?lab=characters) or Your look',
            ),
          ),
        ],
        run: ({ tab }) => {
          // open for a session (the barber chair's), its tabs are the session's: tryOpen says it is busy, the right reason
          if (tab && !g.builder.session && !g.builder.tabs.includes(tab))
            return refuse(LOOK_REFUSAL.NO_TAB, 'Who you play is picked with the characters lab on: lab on characters.');
          const why = this.tryOpen(tab);
          return why ? refuse(LOOK_REFUSAL.BUSY, why) : 'Opened the character builder.'; // a refusal, so a gateway's E says it
        },
      }),
    );
  }

  /** Opens the builder, on a tab when given one, or for a session's parts only (the barber chair's); why it can't open
   * now, or null when it did. */
  tryOpen(tab?: BuilderTab, session: LookSession | null = null): string | null {
    const why = this.g.refusal();
    if (why) return why;
    const { builder } = this.g;
    if (!builder.isOpen) {
      this.open(session, tab);
      return null;
    }
    // open already: for another session, or none, it would keep that one's parts and bill
    if (builder.session !== session) return BUILDER_BUSY_LINE;
    if (tab) builder.setTab(tab);
    this.sync();
    return null;
  }

  /** Opens the builder, for a session when given one, on `tab` when it shows; nothing when it's open already. */
  open(session: LookSession | null = null, tab?: BuilderTab) {
    const { builder, panels, root, body } = this.g;
    if (builder.isOpen) return;
    const before = root.ownerDocument.activeElement;
    this.returnFocus = before instanceof HTMLElement && !root.contains(before) ? before : null;
    builder.open(session, tab);
    panels.open(PanelId.LOOK);
    root.hidden = false;
    body.classList.add('in-look');
    this.g.turnCamera();
    this.sync();
    // the screen takes the focus, on the row that is lit, so the keyboard and a screen reader start inside it
    this.focusLitRow();
  }

  /** Focuses the shelf the tab lights: the characters' one on Characters, the part being changed on Your look. */
  private focusLitRow() {
    const { builder } = this.g;
    this.focus(
      builder.tab === BuilderTab.CHARACTERS ? `${ACTS.SHELF}:${BuilderTab.CHARACTERS}` : `${ACTS.PART}:${builder.part}`,
    );
  }

  private focus(act: string) {
    this.g.root
      .querySelector<HTMLElement>(`[data-act="${CSS.escape(act)}"]:not(:disabled)`)
      ?.focus({ preventScroll: true });
  }

  close = () => {
    const { builder, panels, root, body } = this.g;
    if (!builder.isOpen) return;
    builder.close(); // takes off what you only tried on
    panels.close(PanelId.LOOK); // locks the mouse again if it was locked before
    root.hidden = true;
    body.classList.remove('in-look');
    this.said = ''; // so the first line is read again next time it opens
    clearTimeout(this.sayLater);
    this.live.textContent = '';
    this.drawnShelf = ''; // opened again, it starts at the plate's top
    this.sync(); // and puts your own body and look back
    // the focus was on a button that's hidden now: give it back where it was (the pause menu's button, the console), or
    // to the game when that's gone too
    const back = this.returnFocus;
    this.returnFocus = null;
    if (back?.isConnected && back.offsetParent !== null) back.focus({ preventScroll: true });
    else root.ownerDocument.getElementById('gl')?.focus({ preventScroll: true });
  };

  /** The builder sees each key first while it's open; true when it used it. */
  private takeKey = (e: KeyboardEvent): boolean => {
    const { builder } = this.g;
    if (!builder.isOpen) return false;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code),
      characters = builder.tab === BuilderTab.CHARACTERS;
    let switched = false;
    if (e.code === 'Tab') return this.wrapTab(e);
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) this.close(); // a held E opened it: its repeats mustn't close it again
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      const was = builder.tab;
      builder.stepTab(e.code === 'ArrowLeft' ? -1 : 1);
      switched = builder.tab !== was; // with one tab, nothing changes and the focus stays where it is
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      if (!characters) builder.stepPart(e.code === 'ArrowUp' ? -1 : 1); // the characters are one shelf
    } else if (n) {
      // a number held since before the builder opened picks nothing
      if (!e.repeat) characters ? this.choose(Number(n[1]) - 1) : builder.pick(Number(n[1]) - 1);
    } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !this.onButton()) {
      if (!e.repeat) this.confirm(); // a held Enter confirms once, and loads the page once
    } else if (e.code === 'Backspace') builder.undoTab();
    else return false;
    e.preventDefault();
    const onShelf = this.onShelf();
    this.sync();
    // the other tab's rows replace the ones you were on: start on its lit row, as opening does, so the focus stays inside
    if (switched && builder.isOpen) this.focusLitRow();
    // the focus follows the lit shelf, so Enter on it confirms, as on the screen around it
    else if (onShelf && builder.isOpen) this.focusLitRow();
    return true;
  };

  /**
   * Keeps Tab inside the builder, as a modal dialog does: past the last button it goes to the first, and Shift+Tab from
   * the first to the last. The game's canvas comes before the builder in the page and can't be made inert, as dragging it
   * looks around. True when it moved the focus; in between, the browser's own Tab does.
   */
  private wrapTab(e: KeyboardEvent): boolean {
    const { root } = this.g;
    const buttons = [...root.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter(
      b => b.offsetParent !== null,
    );
    if (!buttons.length) return false;
    const at = buttons.indexOf(root.ownerDocument.activeElement as HTMLElement),
      to = e.shiftKey ? (at <= 0 ? buttons.length - 1 : -1) : at === -1 || at === buttons.length - 1 ? 0 : -1;
    if (to < 0) return false;
    e.preventDefault();
    buttons[to].focus({ preventScroll: true });
    return true;
  }

  /** The data-act of the screen's button that has the focus, if one has. */
  private focusedAct(): string | undefined {
    const focused = this.g.root.ownerDocument.activeElement;
    return focused instanceof HTMLElement && this.g.root.contains(focused) ? focused.dataset.act : undefined;
  }

  private runAction = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!el) return;
    const { builder } = this.g,
      [act, arg] = el.dataset.act!.split(':');
    if (el.disabled) return;
    if (act === ACTS.PART) builder.setPart(arg as AppearancePart);
    else if (act === ACTS.PICK) builder.pick(Number(arg));
    else if (act === ACTS.TAB) builder.setTab(arg as BuilderTab);
    else if (act === ACTS.CHOOSE) builder.choose(arg as Playable);
    else if (act === ACTS.UNDO) builder.undoTab();
    else if (act === ACTS.CONFIRM) return this.confirm();
    else if (act === ACTS.CLOSE) return this.close();
    this.sync();
    // Safari and Firefox don't focus a clicked button: a row the new tab lacks drops the focus out of the dialog
    if (act === ACTS.TAB && !this.focusedAct()) this.focus(`${ACTS.TAB}:${arg}`);
  };

  /** Whether a shelf's row has the focus: where the builder puts it, on the lit one, as it opens. */
  private onShelf(): boolean {
    const act = this.focusedAct();
    return !!act && (act.startsWith(`${ACTS.PART}:`) || act.startsWith(`${ACTS.SHELF}:`));
  }

  /**
   * Whether a button of the screen has the focus: Enter then presses it, as it would anywhere. Not a shelf's row: the
   * focus starts on the lit one and follows it, and pressing it again does nothing, so Enter there confirms.
   */
  private onButton(): boolean {
    const focused = this.g.root.ownerDocument.activeElement;
    return focused instanceof HTMLButtonElement && this.g.root.contains(focused) && !this.onShelf();
  }

  /** Shows the character the Characters tab numbers `i`; nothing for a number it doesn't have. */
  private choose(i: number) {
    const who = PLAYABLE_ORDER[i];
    if (who) this.g.builder.choose(who);
  }

  /** Keeps the look you tried on and leaves; on Characters, playing someone else loads the page again as them. Saving
   * your look while a character is picked keeps the pick and the builder open. Nothing when there is nothing to confirm. */
  private confirm() {
    const { builder } = this.g;
    if (!builder.canConfirm) return;
    const keptPick = builder.saveKeepsPick ? builder.keptPickLine : null,
      who = builder.confirm(),
      refused = builder.refusal;
    // nothing kept (the haircut you can't pay for): the builder stays open and says why, beside the button. Or the pick
    // stays for Characters' button: the builder stays open, and says where to play them from
    const stays = refused ?? keptPick;
    if (stays) {
      this.sync();
      this.sayAgain(stays);
      if (!this.focusedAct()) this.focusLitRow();
      return;
    }
    this.close();
    if (who) this.g.playAs(who);
  }

  /**
   * Reads out `line`, also when the live region holds it already, as a second refusal or save in a row writes: emptied
   * first, then written a moment later. Not kept in `said`, so the next say() leaves it be until the tab or character
   * changes.
   */
  private sayAgain(line: string) {
    this.live.textContent = '';
    clearTimeout(this.sayLater);
    this.sayLater = window.setTimeout(() => {
      this.live.textContent = line;
    }, REREAD_MS);
  }

  /** Dresses you in a look that changed, stands in whom the mirror shows, and draws the screen again when anything did. */
  private sync() {
    const { builder } = this.g;
    if (builder.look !== this.dressed) {
      this.dressed = builder.look;
      this.g.dress(builder.look);
    }
    // your own body while it is whom the mirror shows: you as yourself, or the character you play
    const standingIn =
      builder.isOpen && builder.inMirror !== (builder.playingAs ?? Playable.YOU) ? builder.inMirror : null;
    this.g.preview(standingIn, builder.look);
    if (builder.isOpen && this.drawn !== builder.version) this.draw();
    if (builder.isOpen) this.say();
  }

  /** Reads out the tab or the character you went to; nothing when they're as last read. */
  private say() {
    const { builder } = this.g;
    if (builder.tabs.length < 2) return;
    const who = PLAYABLES[builder.chosen],
      line =
        builder.tab === BuilderTab.CHARACTERS
          ? `${TAB_LABELS[builder.tab]}: ${who.name}. ${who.about}${builder.toPlay ? ` The Play as ${who.name} button below plays them, and loads the page again.` : ''}`
          : `${TAB_LABELS[builder.tab]}${builder.lookNote ? `. ${builder.lookNote}` : ''}`;
    if (line === this.said) return;
    this.said = line;
    clearTimeout(this.sayLater); // a newer line: the one waiting to be read again is out of date
    this.live.textContent = line;
  }

  private draw() {
    const { builder, root } = this.g;
    this.drawn = builder.version;
    const tabbed = builder.tabs.length > 1,
      characters = builder.tab === BuilderTab.CHARACTERS;
    const tabs = tabbed
      ? `<div class="g-tabs" role="tablist" aria-label="Character builder">${builder.tabs
          .map(
            t =>
              `<button type="button" role="tab" data-act="${ACTS.TAB}:${t}" aria-selected="${t === builder.tab}">${TAB_LABELS[t]}</button>`,
          )
          .join('')}</div>`
      : '';
    // ↑ ↓ only where there is another part to go to
    const keys = (tabbed ? TAB_KEYS : '') + (characters || builder.parts.length < 2 ? '' : PART_KEYS) + KEYS;
    const refocus = this.focusedAct();
    // the plate scrolls on a short screen, and the redraw makes it anew at its top: on the same tab and part, put it back,
    // so a pick doesn't scroll the confirm button out of view (as the garage does)
    const shelf = `${builder.tab}:${builder.part}`,
      scrolled = shelf === this.drawnShelf ? (this.view.querySelector('.g-parts')?.scrollTop ?? 0) : 0;
    this.drawnShelf = shelf;
    root.classList.toggle('tabbed', tabbed);
    this.view.innerHTML = `
<header class="g-top"><div class="g-sign">Spegeln<small>${characters ? 'Who you play' : 'Your look'}</small></div></header>
${tabs}
${characters ? this.charactersView() : this.lookView()}
<div class="g-keys">${keys}</div>`;
    const parts = this.view.querySelector('.g-parts');
    if (parts && scrolled) parts.scrollTop = scrolled;
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top
    if (refocus) this.focus(refocus);
    // a button that went disabled (Ångra once it undid) can't take the focus: the lit shelf does, so Tab stays inside
    if (refocus && !this.focusedAct()) this.focusLitRow();
  }

  /** The parts down one side, the options of the one you're changing on the other, with the buttons under them. */
  private lookView(): string {
    const { builder } = this.g;
    const parts = builder.parts
      .map(
        p =>
          `<button type="button" class="g-row" data-act="${ACTS.PART}:${p}" aria-pressed="${p === builder.part}"><span class="g-name">${PART_LABELS[p]}</span><span class="g-sub">${optionLabel(builder.look[p])}</span><span class="g-dot" aria-hidden="true">${builder.lookChanged(p) ? '●' : ''}</span></button>`,
      )
      .join('');
    const options = builder
      .options()
      .map(
        (o, i) =>
          `<button type="button" class="g-part" data-act="${ACTS.PICK}:${i}" aria-pressed="${o === builder.look[builder.part]}"><kbd>${i + 1}</kbd><span class="g-ttl">${optionLabel(o)}</span></button>`,
      )
      .join('');
    return `
<nav class="g-nav plate" aria-label="Parts">${parts}</nav>
<section class="g-parts plate" aria-label="${PART_LABELS[builder.part]}">
  <div class="g-list">${options}</div>
  ${this.buttons()}
</section>`;
  }

  /** The characters as one shelf, as the garage's tabs have theirs; each character a choice on the other side. */
  private charactersView(): string {
    const { builder } = this.g;
    const shelf = `<button type="button" class="g-row" data-act="${ACTS.SHELF}:${BuilderTab.CHARACTERS}" aria-pressed="true"><span class="g-name">${TAB_LABELS[BuilderTab.CHARACTERS]}</span><span class="g-sub">${PLAYABLES[builder.chosen].name}</span><span class="g-dot" aria-hidden="true">${builder.toPlay ? '●' : ''}</span></button>`;
    const choices = PLAYABLE_ORDER.map(
      (p, i) =>
        `<button type="button" class="g-part" data-act="${ACTS.CHOOSE}:${p}" aria-pressed="${p === builder.chosen}"><kbd>${i + 1}</kbd><span class="g-txt"><span class="g-ttl">${PLAYABLES[p].name}</span><span class="g-help">${PLAYABLES[p].about}</span></span><span class="g-price">${p === builder.playingAs ? 'Playing' : ''}</span></button>`,
    ).join('');
    return `
<nav class="g-nav plate" aria-label="Shelves">${shelf}</nav>
<section class="g-parts plate" aria-label="Characters">
  <div class="g-list">${choices}</div>
  ${this.buttons()}
</section>`;
  }

  /** Under the choices on either tab, as under the garage's: Ångra and the confirm button, then leaving. */
  private buttons(): string {
    const { builder } = this.g,
      who = builder.confirmPlays,
      // playing someone else, the look waits for you: their bodies keep their own colours
      lookNote = builder.refusal ?? builder.lookNote,
      bill = builder.bill;
    // playing someone else costs the run: say so beside the button that does it
    const reload = who ? `<p class="g-reload" id="${RELOAD_ID}">${RELOAD_LINE}</p>` : '',
      note = lookNote ? `<p class="g-note" id="${NOTE_ID}">${esc(lookNote)}</p>` : '',
      describedBy = who ? RELOAD_ID : lookNote ? NOTE_ID : null;
    // what a session's confirm costs, as the garage shows its bill: the button keeps to a word, so the price fits a phone
    const billed = bill
      ? `<div class="g-bill"><span>${esc(bill.what)}</span><b class="${bill.over ? 'over' : ''}">${fmtKr(bill.kr)}</b></div>`
      : '';
    return `<div class="g-fill"></div>
  ${reload}
  ${billed}
  <div class="g-actions"><button type="button" lang="sv" data-act="${ACTS.UNDO}"${builder.canUndo ? '' : ' disabled'}>Ångra</button><button type="button" class="g-pay" data-act="${ACTS.CONFIRM}"${describedBy ? ` aria-describedby="${describedBy}"` : ''}${builder.canConfirm ? '' : ' disabled'}>${esc(builder.confirmLabel)}</button></div>
  ${note}
  <div class="g-leave"><button type="button" class="g-close" data-act="${ACTS.CLOSE}">Leave</button></div>`;
  }
}
