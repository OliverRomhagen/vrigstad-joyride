// The hands plate (#1313): what you hold, or last put away, in the HUD's top right corner, pressed while it is in your
// hands. A tap or a click puts it away or takes it out, as H does, so a touch screen has the same control. Weapons have
// their own button (the weapon HUD), so the plate leaves them out. A page module: it uses the DOM.
import { INVENTORY_COMMANDS, type Inventory, type Items } from './sim/inventory';

export interface HandsPlateDeps {
  button: HTMLButtonElement;
  items: Pick<Items, 'get'>;
  inventory: Readonly<Inventory>;
  /** whether the item is shown by a HUD of its own (a weapon), not by the plate */
  shownElsewhere(id: string): boolean;
  riding(): boolean;
  /** runs a command line as a key would, so its refusals and hooks apply */
  run(line: string): void;
  /** reads a line out to a screen reader, showing nothing */
  say(line: string): void;
  /** the key that does what the plate does, H: the letter the plate shows and announces */
  key: { readonly label: string };
}

export class HandsPlate {
  private readonly g: HandsPlateDeps;
  private readonly label: HTMLSpanElement;
  // what the plate shows now, so update() touches the DOM only on a change
  private shownId: string | null = null;
  private isShownHeld = false;
  private lastOwn: string | null = null; // the last item the plate is about that you held: kept while a weapon is out

  constructor(g: HandsPlateDeps) {
    this.g = g;
    const kbd = document.createElement('kbd');
    kbd.setAttribute('aria-hidden', 'true');
    kbd.textContent = g.key.label;
    g.button.setAttribute('aria-keyshortcuts', g.key.label);
    this.label = document.createElement('span');
    g.button.append(kbd, this.label);
    g.button.addEventListener('click', () => {
      const id = this.shownId;
      if (id !== null)
        g.run(this.g.inventory.held === id ? INVENTORY_COMMANDS.STOW : `${INVENTORY_COMMANDS.HOLD} ${id}`);
    });
  }

  // the item the plate is about: the one in your hands, else the last of its own you held or put away, so a weapon
  // drawn in between (shown by its own HUD) doesn't take the plate away; none while you ride or once you don't own it
  private itemNow(): string | null {
    const { inventory, shownElsewhere, riding } = this.g;
    const { held, lastHeld } = inventory;
    if (held !== null && !shownElsewhere(held)) this.lastOwn = held;
    else if (this.lastOwn === null && lastHeld !== null && !shownElsewhere(lastHeld)) this.lastOwn = lastHeld;
    const id = this.lastOwn;
    return id === null || riding() || !inventory.counts[id] ? null : id;
  }

  private nameOf(id: string) {
    return this.g.items.get(id)?.name ?? id;
  }

  /** Each frame: follows what is in your hands, however it changed. */
  update() {
    const id = this.itemNow(),
      isHeld = id !== null && this.g.inventory.held === id;
    if (id === this.shownId && isHeld === this.isShownHeld) return;
    // taken out or put away, however it came (H, a tap, a car): the pressed state changed without focus, so say it
    if (id !== null && id === this.shownId)
      this.g.say((isHeld ? 'In your hands: ' : 'Put away: ') + this.nameOf(id) + '.');
    this.shownId = id;
    this.isShownHeld = isHeld;
    const b = this.g.button;
    b.hidden = id === null;
    if (id === null) return;
    const name = this.nameOf(id);
    this.label.textContent = name;
    b.setAttribute('aria-pressed', String(isHeld));
    b.title = (isHeld ? 'Put away: ' : 'Take out: ') + name;
  }
}
