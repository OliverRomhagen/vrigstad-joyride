// The character builder's screen (#18): DOM over the canvas that draws LookBuilder (look-builder.ts), takes its clicks and
// keys, and opens from the console's `look`. You stand in the middle, so the plates keep to the edges, as the garage's do.
// Page code: it saves the look in localStorage.
import type { Commands } from './commands';
import { LOOK_PARTS, type LookBuilder } from './look-builder';
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import { type Appearance, AppearancePart, Hat, parseAppearance, Top } from './sim/appearance';

const STORE_KEY = 'vrigstad-joyride.look';

/** What localStorage gives the builder; a getter, since reading localStorage throws where site data is blocked. */
type LookStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

/** The look saved last time, or the default look when there is none or it can't be read. */
export function loadLook(storage: LookStorage): Appearance {
  try {
    return parseAppearance(JSON.parse(storage().getItem(STORE_KEY) ?? 'null'));
  } catch {
    return parseAppearance(null);
  }
}

/** Saves the look; blocked storage only means it isn't kept. */
export function saveLook(storage: LookStorage, look: Appearance) {
  try {
    storage().setItem(STORE_KEY, JSON.stringify(look));
  } catch {
    // blocked storage: the look lasts until the page closes
  }
}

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

// what a button on the screen does, as its data-act says: `<act>` or `<act>:<argument>`
const ACTS = { PART: 'part', PICK: 'pick', CLOSE: 'close' } as const;

const KEYS =
  '<span><kbd>↑ ↓</kbd>Part</span><span><kbd>← →</kbd>Option</span><span><kbd>1–9</kbd>Pick</span><span><kbd>Esc</kbd>Done</span><span>Drag to look around, scroll to zoom</span>';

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
      run: () => {
        const why = g.refusal();
        if (why) return why;
        this.open();
        return 'Opened the character builder.';
      },
    });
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
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (e.code === 'Escape' || e.code === 'KeyE') {
      if (!e.repeat) this.close();
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') builder.stepPart(e.code === 'ArrowUp' ? -1 : 1);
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
    else if (act === ACTS.CLOSE) return this.close();
    this.sync();
  };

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
    const focused = root.ownerDocument.activeElement,
      refocus = focused instanceof HTMLElement && root.contains(focused) ? focused.dataset.act : undefined;
    root.innerHTML = `
<header class="g-top"><div class="g-sign">Spegeln<small>Your look</small></div></header>
<nav class="g-nav plate" aria-label="Parts">${parts}</nav>
<section class="g-parts plate" aria-label="${PART_LABELS[builder.part]}">
  <div class="g-list">${options}</div>
  <div class="g-fill"></div>
  <div class="g-leave"><button type="button" class="g-close" data-act="${ACTS.CLOSE}">Done</button></div>
</section>
<div class="g-keys">${KEYS}</div>`;
    // the button you were on is a new node now: focus it again, so Tab carries on from there instead of from the top
    if (refocus) root.querySelector<HTMLElement>(`[data-act="${CSS.escape(refocus)}"]`)?.focus({ preventScroll: true });
  }
}
