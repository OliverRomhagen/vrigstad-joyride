// The garage's screen (#3): Plåt-Pelle's lift, drawn as a workshop (workshop-screen.ts) from Garage (garage.ts), with a
// till for the bill and the colour picker for his own-colour special.
import type { Wallet } from './economy';
import type { Garage, GarageShelf, GarageTab } from './garage';
import { PanelId, type Panels } from './panels.svelte';
import { WorkshopScreen } from './workshop-screen';

/** What the garage's screen draws into and reads. */
export interface GarageHudDeps {
  root: HTMLElement; // #garage
  canvas: Pick<HTMLElement, 'focus'>; // gets the focus back when the garage closes
  body: HTMLElement; // gets .in-garage, which hides the driving HUD
  garage: Garage;
  wallet: Wallet;
  carName(): string; // the car on the lift
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open, so you can click round the screen
  getOut(): void; // puts you on foot beside the car: the garage's Kliv ur, since E on the lift opens the garage
}

const KEYS =
  '<span><kbd>← →</kbd>Tab</span><span><kbd>↑ ↓</kbd>Shelf</span><span><kbd>1–9</kbd>Pick</span><span><kbd>Enter</kbd>Betala</span><span><kbd>Esc</kbd>Nä, dä får va</span><span>Drag to spin the car</span>';

/** The garage's screen: a workshop screen with everything the garage has. */
export function garageScreen(g: GarageHudDeps): WorkshopScreen<GarageTab, GarageShelf> {
  const { garage, wallet } = g;
  return new WorkshopScreen({
    root: g.root,
    canvas: g.canvas,
    body: g.body,
    bodyClass: 'in-garage',
    panelId: PanelId.GARAGE,
    panels: g.panels,
    workshop: garage,
    sign: { title: 'Skroten · Verkstan', sub: 'Plåt-Pelle’s lift' },
    speaker: 'Plåt-Pelle',
    subject: g.carName,
    tabsLabel: 'Verkstan',
    tabsLang: 'sv',
    statsLabel: 'What it does to the car',
    keys: KEYS,
    leave: [
      { id: 'out', label: 'Kliv ur', lang: 'sv', act: g.getOut },
      { id: 'close', label: 'Nä, dä får va', lang: 'sv', act: () => {} }, // closing is all it does
    ],
    till: {
      kr: () => wallet.kr,
      bill: () => garage.bill(),
      pay: () => garage.pay(),
      undo: () => garage.undo(),
    },
    paint: garage,
  });
}
