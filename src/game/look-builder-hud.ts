// The character builder's screen (#18): DOM over the canvas that draws LookBuilder (look-builder.ts), takes its clicks and
// keys, and opens from the console's `look`. You stand in the middle, so the plates keep to the edges, as the garage's do.
// With ?lab=characters its Characters tab picks who you play as (#1872): playing one loads the page again, through the
// console's `play-as`, so stepping through them with the arrow keys only shows each one.
// Page code; main.ts saves the look through AppearanceStore (appearance-store.ts).
import type { Commands } from './commands';
import { BuilderTab, LOOK_PARTS, type LookBuilder } from './look-builder';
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
  playAs(who: Playable): void; // loads the page again as them, with ?lab=characters
}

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

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`
const ACTS = { PART: 'part', PICK: 'pick', CLOSE: 'close', TAB: 'tab', CHOOSE: 'choose', PLAY: 'play' } as const;

// the key that goes to the other tab, and the letter its hint shows: Q, beside the E that closes
const TAB_KEY = { CODE: 'KeyQ', LABEL: 'Q' } as const;

const DRAG = '<span>Drag to look around, scroll to zoom</span>';
const LOOK_KEYS = `<span><kbd>↑ ↓</kbd>Part</span><span><kbd>← →</kbd>Option</span><span><kbd>1–9</kbd>Pick</span>`;
const CHARACTER_KEYS = '<span><kbd>↑ ↓</kbd>Character</span><span><kbd>Enter</kbd>Play</span>';
const TAB_KEYS = `<span><kbd>${TAB_KEY.LABEL}</kbd>Other tab</span>`;
const DONE_KEYS = '<span><kbd>Esc</kbd>Done</span>';

/** Draws the builder while it's open, and takes its clicks and keys. */
export class LookBuilderHud {
  private readonly g: LookBuilderHudDeps;
  private drawn = -1; // the LookBuilder version drawn
  private dressed: Appearance;
  private readonly view: HTMLElement; // what each draw rebuilds
  private readonly live: HTMLElement; // read out by screen readers, kept between draws: the character or tab you went to
  private said = ''; // the last line put in it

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
    g.commands.register('look', {
      help: 'change how your character looks',
      access: 'player',
      run: () => this.tryOpen() ?? 'Opened the character builder.',
    });
  }

  /** Opens the builder, on a tab when given one; why it can't open now, or null when it did. */
  tryOpen(tab?: BuilderTab): string | null {
    const why = this.g.refusal();
    if (why) return why;
    if (tab) this.g.builder.setTab(tab);
    this.open();
    this.sync(); // open() does nothing when it's open already: the tab still shows
    return null;
  }

  open() {
    const { builder, panels, root, body } = this.g;
    if (builder.isOpen) return;
    builder.open();
    panels.open(PanelId.LOOK);
    root.hidden = false;
    body.classList.add('in-look');
    this.g.turnCamera();
    this.sync();
    // the screen takes the focus, on the row that is lit, so the keyboard and a screen reader start inside it
    this.focusLitRow();
  }

  /** Focuses the row the tab lights: the character shown on Characters, the part being changed on Your look. */
  private focusLitRow() {
    const { builder } = this.g;
    this.focus(
      builder.tab === BuilderTab.CHARACTERS ? `${ACTS.CHOOSE}:${builder.chosen}` : `${ACTS.PART}:${builder.part}`,
    );
  }

  private focus(act: string) {
    this.g.root.querySelector<HTMLElement>(`[data-act="${CSS.escape(act)}"]`)?.focus({ preventScroll: true });
  }

  close = () => {
    const { builder, panels, root, body } = this.g;
    if (!builder.isOpen) return;
    builder.close();
    panels.close(PanelId.LOOK); // locks the mouse again if it was locked before
    root.hidden = true;
    body.classList.remove('in-look');
  };

  /** The builder sees each key first while it's open; true when it used it. */
  private takeKey = (e: KeyboardEvent): boolean => {
    const { builder } = this.g;
    if (!builder.isOpen) return false;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code),
      up = e.code === 'ArrowUp',
      enter = e.code === 'Enter' || e.code === 'NumpadEnter',
      characters = builder.tab === BuilderTab.CHARACTERS;
    let switched = false;
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) this.close();
    } else if (e.code === TAB_KEY.CODE && builder.tabs.length > 1) {
      if (!e.repeat) {
        builder.nextTab();
        switched = true;
      }
    } else if (characters && enter && e.repeat) {
      // a held Enter: the first press moved the focus to Play, and its repeats mustn't press it and reload the page
    } else if (characters && (up || e.code === 'ArrowDown')) builder.stepChosen(up ? -1 : 1);
    else if (characters && enter && !this.onButton()) {
      // to the Play button, with the line on what playing costs: a second Enter plays, so one key never ends the run
      this.sync();
      this.focus(ACTS.PLAY);
    } else if (characters && n) {
      const who = PLAYABLE_ORDER[Number(n[1]) - 1];
      if (who) builder.choose(who);
    } else if (characters) return false;
    else if (up || e.code === 'ArrowDown') builder.stepPart(up ? -1 : 1);
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') builder.stepOption(e.code === 'ArrowLeft' ? -1 : 1);
    else if (n) builder.pick(Number(n[1]) - 1);
    else return false;
    e.preventDefault();
    const onRow = this.focusedAct()?.startsWith(`${ACTS.CHOOSE}:`);
    this.sync();
    // the other tab's rows replace the ones you were on: start on its lit row, as opening does, so the focus stays inside
    if (switched) this.focusLitRow();
    // the focus follows the lit character, so Enter on it plays whom the screen shows, not the row you started on
    else if (onRow && characters) this.focus(`${ACTS.CHOOSE}:${builder.chosen}`);
    return true;
  };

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
    if (act === ACTS.PART) builder.setPart(arg as AppearancePart);
    else if (act === ACTS.PICK) builder.pick(Number(arg));
    else if (act === ACTS.TAB) builder.setTab(arg as BuilderTab);
    else if (act === ACTS.CHOOSE) builder.choose(arg as Playable);
    else if (act === ACTS.PLAY) return this.play();
    else if (act === ACTS.CLOSE) return this.close();
    this.sync();
    // Safari and Firefox don't focus a clicked button: a row the new tab lacks drops the focus out of the dialog
    if (act === ACTS.TAB && !this.focusedAct()) this.focus(`${ACTS.TAB}:${arg}`);
  };

  /**
   * Whether a button of the screen has the focus: Enter then presses it, as it would anywhere. Not a character's row:
   * the focus follows the lit one, so Enter there goes on to Play, as on the screen around it.
   */
  private onButton(): boolean {
    const focused = this.g.root.ownerDocument.activeElement;
    return (
      focused instanceof HTMLButtonElement &&
      this.g.root.contains(focused) &&
      !focused.dataset.act?.startsWith(`${ACTS.CHOOSE}:`)
    );
  }

  /** Plays the character the Characters tab shows, unless you already do. */
  private play() {
    const { builder } = this.g;
    if (builder.playingAs && builder.chosen !== builder.playingAs) this.g.playAs(builder.chosen);
  }

  /** Dresses you in a look that changed, and draws the screen again when anything did. */
  private sync() {
    const { builder } = this.g;
    if (builder.look !== this.dressed) {
      this.dressed = builder.look;
      this.g.dress(builder.look);
    }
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
          ? `${TAB_LABELS[builder.tab]}: ${who.name}. ${who.about}`
          : TAB_LABELS[builder.tab];
    if (line === this.said) return;
    this.said = line;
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
    const keys = [characters ? CHARACTER_KEYS : LOOK_KEYS, tabbed ? TAB_KEYS : '', DONE_KEYS, DRAG].join('');
    const refocus = this.focusedAct();
    root.classList.toggle('tabbed', tabbed);
    this.view.innerHTML = `
<header class="g-top"><div class="g-sign">Spegeln<small>${characters ? 'Who you play' : 'Your look'}</small></div></header>
${tabs}
${characters ? this.charactersView() : this.lookView()}
<div class="g-keys">${keys}</div>`;
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top
    if (refocus) this.focus(refocus);
  }

  /** The parts down one side, the options of the one you're changing on the other. */
  private lookView(): string {
    const { builder } = this.g;
    const parts = LOOK_PARTS.map(
      p =>
        `<button type="button" class="g-row" data-act="${ACTS.PART}:${p}" aria-pressed="${p === builder.part}"><span class="g-name">${PART_LABELS[p]}</span><span class="g-sub">${optionLabel(builder.look[p])}</span></button>`,
    ).join('');
    const options = builder
      .options()
      .map(
        (o, i) =>
          `<button type="button" class="g-part" data-act="${ACTS.PICK}:${i}" aria-pressed="${o === builder.look[builder.part]}"><kbd>${i + 1}</kbd><span class="g-ttl">${optionLabel(o)}</span></button>`,
      )
      .join('');
    // playing someone else, the look waits for you: their bodies keep their own colours
    const other = builder.playingAs && builder.playingAs !== Playable.YOU ? PLAYABLES[builder.playingAs].name : null;
    const note = other
      ? `<p class="g-note">You play as ${other} now. This is the look you have when you play as You.</p>`
      : '';
    return `
<nav class="g-nav plate" aria-label="Parts">${parts}</nav>
<section class="g-parts plate" aria-label="${PART_LABELS[builder.part]}">
  ${note}
  <div class="g-list">${options}</div>
  <div class="g-fill"></div>
  <div class="g-leave"><button type="button" class="g-close" data-act="${ACTS.CLOSE}">Done</button></div>
</section>`;
  }

  /** The characters down one side; the one you're looking at on the other, with the button that plays them. */
  private charactersView(): string {
    const { builder } = this.g;
    const rows = PLAYABLE_ORDER.map(
      (p, i) =>
        `<button type="button" class="g-row" data-act="${ACTS.CHOOSE}:${p}" aria-pressed="${p === builder.chosen}"><kbd>${i + 1}</kbd><span class="g-name">${PLAYABLES[p].name}</span><span class="g-sub">${p === builder.playingAs ? 'Playing' : ''}</span></button>`,
    ).join('');
    const { name, about } = PLAYABLES[builder.chosen],
      playing = builder.chosen === builder.playingAs;
    // one button either way, aria-disabled rather than disabled, so the focus stays on it as the arrows step past you
    const play = `<button type="button" class="g-pay" data-act="${ACTS.PLAY}" aria-describedby="look-reload" aria-disabled="${playing}">${playing ? 'Playing' : 'Play'} as ${name}</button>`;
    return `
<nav class="g-nav plate" aria-label="Characters">${rows}</nav>
<section class="g-parts plate" aria-label="${name}">
  <p class="g-who">${name}</p>
  <p class="g-about">${about}</p>
  <div class="g-fill"></div>
  <p class="g-reload" id="look-reload">Playing someone else loads the page again: you start where you stand, on foot, and your car, money and stars start over.</p>
  <div class="g-actions">${play}</div>
  <div class="g-leave"><button type="button" class="g-close" data-act="${ACTS.CLOSE}">Done</button></div>
</section>`;
  }
}
