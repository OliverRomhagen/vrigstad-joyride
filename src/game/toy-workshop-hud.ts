// The RC toys' build mode on screen (#703, lab rc): a workshop screen (workshop-screen.ts) drawn from ToyWorkshop
// (toy-workshop.ts), with no till and no paint. Its plates go in an element of their own, made only with the lab on.
import { PanelId, type Panels } from './panels.svelte';
import type { ToyShelf, ToyTab, ToyWorkshop } from './toy-workshop';
import { WorkshopScreen } from './workshop-screen';

/** What the build mode's screen draws into and reads. */
export interface ToyWorkshopHudDeps {
  stage: HTMLElement; // what its element goes in, over the canvas
  canvas: Pick<HTMLElement, 'focus'>; // gets the focus back when the build mode closes
  body: HTMLElement; // gets .in-toy-workshop, which hides the HUD and the prompt
  workshop: ToyWorkshop;
  panels: Pick<Panels, 'register' | 'open' | 'close'>;
  toast(msg: string, secs?: number): void;
}

/** The body's class while the build mode is open (src/index.html). */
const BODY_CLASS = 'in-toy-workshop';

const KEYS =
  '<span><kbd>← →</kbd>Tab</span><span><kbd>↑ ↓</kbd>Shelf</span><span><kbd>1–9</kbd>Pick</span><span><kbd>Enter</kbd><span lang="sv">Prova</span></span><span><kbd>Esc</kbd><span lang="sv">Avbryt</span></span><span>Drag to look round it</span><span>The toy looks the same whatever its parts, for now</span>';

/** Makes the build mode's element and its screen. */
export function toyWorkshopHud(g: ToyWorkshopHudDeps): WorkshopScreen<ToyTab, ToyShelf> {
  const root = g.stage.ownerDocument.createElement('div');
  root.id = 'toy-workshop';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Rebuild the RC toy');
  root.hidden = true;
  g.stage.append(root);
  const { workshop } = g;
  return new WorkshopScreen({
    root,
    canvas: g.canvas,
    body: g.body,
    bodyClass: BODY_CLASS,
    panelId: PanelId.TOY_WORKSHOP,
    panels: g.panels,
    workshop,
    sign: { title: 'Bygg om', sub: 'The RC toys’ stand' },
    speaker: '',
    subject: () => workshop.subject,
    tabsLabel: 'Bygg om',
    tabsLang: 'sv',
    statsLabel: 'What it does to the toy',
    keys: KEYS,
    leave: [
      // after the screen closes the workshop: what you tried goes on the toy, so the next E drives or throws it
      {
        id: 'try',
        label: 'Prova',
        lang: 'sv',
        pressedByEnter: true, // Enter tries the build, as it pays at the garage
        act: () => {
          const said = workshop.tryOn();
          if (said) g.toast(said, 3);
        },
        disabled: () => !!workshop.refusal,
      },
      { id: 'cancel', label: 'Avbryt', lang: 'sv', act: () => {} }, // closing is all it does: the toy stays as it was
    ],
  });
}
