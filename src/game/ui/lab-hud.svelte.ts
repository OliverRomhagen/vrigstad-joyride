// The pickadoll lab's buttons (#17, ?lab=pickadoll): Fire and Aim at the front of the touch pad, and the weapon and ammo
// plates at the top right. The lab (../pickadoll.ts) sets what they show here, and passes in what each one does;
// ./LabPadButtons.svelte and ./LabWeaponButtons.svelte draw them.
import type { LucideIcon } from '@lucide/svelte';
import { mount } from 'svelte';
import LabPadButtons from './LabPadButtons.svelte';
import LabWeaponButtons from './LabWeaponButtons.svelte';

/** The letters on the buttons, which they also announce as their shortcuts. */
export interface LabKeyLabels {
  fire: string;
  aim: string;
  weapon: string;
  ammo: string;
}

/** Where the buttons go and what they do. */
export interface LabHudDeps {
  pad: HTMLElement; // the touch pad
  plates: HTMLElement; // the HUD's column at the top right
  keys: LabKeyLabels;
  holdTrigger: (button: HTMLElement) => void; // the trigger is held while Fire is
  toggleAim: () => void;
  holdWheel: () => void; // the weapon button went down: the wheel opens if it stays down
  pointWheel: (dx: number, dy: number) => void; // a drag from the weapon button, in pixels
  letGoWheel: (byPlayer: boolean) => void; // let go: false when the touch was cancelled, so nothing is picked
  nextWeapon: () => void; // a click from the keyboard, which has no pointer to hold
  nextAmmo: () => void;
  refocus: () => void; // back to the view, so the keys keep working
}

/** An ammo as its button shows it. */
export interface AmmoLabel {
  name: string;
  icon: LucideIcon;
}

/** What the buttons show, which the lab sets. */
export class LabHud {
  weapon: string;
  ammo: AmmoLabel;
  isAimKept = $state(false);

  constructor(deps: LabHudDeps, weapon: string, ammo: AmmoLabel) {
    this.weapon = $state(weapon);
    this.ammo = $state.raw(ammo); // replaced whole, never changed in place
    deps.pad.classList.add('lab'); // four buttons: index.html stacks them on a narrow phone
    mount(LabPadButtons, { target: deps.pad, anchor: deps.pad.firstChild ?? undefined, props: { hud: this, deps } });
    mount(LabWeaponButtons, { target: deps.plates, props: { hud: this, deps } });
  }
}
