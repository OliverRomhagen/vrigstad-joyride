// The hands plate (#1313): what you hold, or last put away, in the HUD's top right corner, pressed while it is in your
// hands. A tap or a click puts it away or takes it out, as H does, so a touch screen has the same control. Weapons have
// their own button (the weapon HUD), so the plate leaves them out. A page module: it uses the DOM.
import type { Inventory, Items } from './sim/inventory';

export interface HandsPlateDeps {
  button: HTMLButtonElement;
  items: Pick<Items, 'get'>;
  inventory: Readonly<Inventory>;
  /** whether the item is shown by a HUD of its own (a weapon), not by the plate */
  shownElsewhere(id: string): boolean;
  inCar(): boolean;
  /** runs a command line as a key would, so its refusals and hooks apply */
  run(line: string): void;
}

export class HandsPlate {
  private readonly g: HandsPlateDeps;
  private readonly label: HTMLSpanElement;
  // what the plate shows now, so update() touches the DOM only on a change
  private shownId: string | null = null;
  private isShownHeld = false;

  constructor(g: HandsPlateDeps) {
    this.g = g;
    this.label = document.createElement('span');
    g.button.append(this.label);
    g.button.addEventListener('click', () => {
      const id = this.shownId;
      if (id !== null) g.run(this.g.inventory.held === id ? 'stow' : 'hold ' + id);
    });
  }

  // the item the plate is about: the one in your hands, else the one you last put away; none for a weapon or in a car
  private get item(): string | null {
    const { inventory, shownElsewhere, inCar } = this.g;
    const id = inventory.held ?? inventory.lastHeld;
    return id === null || inCar() || shownElsewhere(id) ? null : id;
  }

  /** Each frame: follows what is in your hands, however it changed. */
  update() {
    const id = this.item,
      isHeld = id !== null && this.g.inventory.held === id;
    if (id === this.shownId && isHeld === this.isShownHeld) return;
    this.shownId = id;
    this.isShownHeld = isHeld;
    const b = this.g.button;
    b.hidden = id === null;
    if (id === null) return;
    const name = this.g.items.get(id)?.name ?? id;
    this.label.textContent = name;
    b.setAttribute('aria-pressed', String(isHeld));
    b.title = (isHeld ? 'Put away: ' : 'Take out: ') + name;
  }
}
