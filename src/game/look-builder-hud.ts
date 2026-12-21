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

  constructor(g: LookBuilderHudDeps) {
    this.g = g;
    this.dressed = g.builder.look;
    g.dress(this.dressed);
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
      characters = builder.tab === BuilderTab.CHARACTERS;
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) this.close();
    } else if (e.code === TAB_KEY.CODE) builder.nextTab();
    else if (characters && (up || e.code === 'ArrowDown')) builder.stepChosen(up ? -1 : 1);
    else if (characters && (e.code === 'Enter' || e.code === 'NumpadEnter') && !this.onButton()) {
      if (!e.repeat) this.play();
    } else if (characters && n) {
      const who = PLAYABLE_ORDER[Number(n[1]) - 1];
      if (who) builder.choose(who);
    } else if (characters) return false;
    else if (up || e.code === 'ArrowDown') builder.stepPart(up ? -1 : 1);
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') builder.stepOption(e.code === 'ArrowLeft' ? -1 : 1);
    else if (n) builder.pick(Number(n[1]) - 1);
    else return false;
    e.preventDefault();
    this.sync();
    return true;
  };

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
  };

  /** Whether a button of the screen has the focus: Enter then presses it, as it would anywhere. */
  private onButton(): boolean {
    const focused = this.g.root.ownerDocument.activeElement;
    return focused instanceof HTMLButtonElement && this.g.root.contains(focused);
  }

  /** Plays the character the Characters tab shows, unless you already do. */
  private play() {
    const { builder } = this.g;
    if (builder.playing && builder.chosen !== builder.playing) this.g.playAs(builder.chosen);
  }

  /** Dresses you in a look that changed, and draws the screen again when anything did. */
  private sync() {
    const { builder } = this.g;
    if (builder.look !== this.dressed) {
      this.dressed = builder.look;
      this.g.dress(builder.look);
    }
    if (builder.isOpen && this.drawn !== builder.version) this.draw();
  }

  private draw() {
    const { builder, root } = this.g;
    this.drawn = builder.version;
    const tabbed = builder.tabs.length > 1,
      characters = builder.tab === BuilderTab.CHARACTERS;
    const tabs = tabbed
      ? `<div class="g-tabs" role="tablist" aria-label="Spegeln">${builder.tabs
          .map(
            t =>
              `<button type="button" role="tab" data-act="${ACTS.TAB}:${t}" aria-selected="${t === builder.tab}">${TAB_LABELS[t]}</button>`,
          )
          .join('')}</div>`
      : '';
    const keys = [characters ? CHARACTER_KEYS : LOOK_KEYS, tabbed ? TAB_KEYS : '', DONE_KEYS, DRAG].join('');
    const focused = root.ownerDocument.activeElement,
      refocus = focused instanceof HTMLElement && root.contains(focused) ? focused.dataset.act : undefined;
    root.classList.toggle('tabbed', tabbed);
    root.innerHTML = `
<header class="g-top"><div class="g-sign">Spegeln<small>${characters ? 'Who you play' : 'Your look'}</small></div></header>
${tabs}
${characters ? this.charactersView() : this.lookView()}
<div class="g-keys">${keys}</div>`;
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top
    if (refocus) root.querySelector<HTMLElement>(`[data-act="${CSS.escape(refocus)}"]`)?.focus({ preventScroll: true });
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
    const other = builder.playing && builder.playing !== Playable.YOU ? PLAYABLES[builder.playing].name : null;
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
        `<button type="button" class="g-row" data-act="${ACTS.CHOOSE}:${p}" aria-pressed="${p === builder.chosen}"><kbd>${i + 1}</kbd><span class="g-name">${PLAYABLES[p].name}</span><span class="g-sub">${p === builder.playing ? 'Playing' : ''}</span></button>`,
    ).join('');
    const { name, about } = PLAYABLES[builder.chosen],
      playing = builder.chosen === builder.playing;
    const play = playing
      ? `<button type="button" class="g-pay" disabled>Playing as ${name}</button>`
      : `<button type="button" class="g-pay" data-act="${ACTS.PLAY}" aria-describedby="look-reload">Play as ${name}</button>`;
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
