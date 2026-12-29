// The weapons' buttons (#17): Fire and Aim at the front of the touch pad, and the weapon and ammo plates at the top
// right. The weapons (../pickadoll.ts) set what they show here, and pass in what each one does;
// ./FireAimButtons.svelte, ./WeaponButton.svelte and ./AmmoButton.svelte draw them.
import type { LucideIcon } from '@lucide/svelte';
import { mount } from 'svelte';
import type { TileLook } from '#game/sim/weapon-tile';
import AmmoButton from './AmmoButton.svelte';
import FireAimButtons from './FireAimButtons.svelte';
import type { PadLabel } from './pad-labels';
import WeaponButton from './WeaponButton.svelte';

/** The letters on the buttons, which they also announce as their shortcuts. */
export interface WeaponKeyLabels {
  fire: string;
  aim: string;
  weapon: string;
  ammo: string;
}

/** Where the buttons go and what they do. */
export interface WeaponHudDeps {
  pad: HTMLElement; // the touch pad
  plates: HTMLElement; // the HUD's column at the top right
  keys: WeaponKeyLabels;
  holdTrigger: (button: HTMLElement) => void; // the trigger is held while Fire is
  toggleAim: () => void;
  holdWheel: () => void; // the weapon button went down: the wheel opens if it stays down
  isWheelHeld: () => boolean; // false once the game let go of the hold (the pause, a menu), whatever the finger did
  pointWheel: (dx: number, dy: number, isTouch: boolean) => void; // a drag from the weapon button, in pixels, by a finger or not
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

/**
 * A weapon as its picture shows it, on the weapon plate and in the wheel (./WeaponTile.svelte): the picture's URL once
 * it is drawn (render/weapon-icons.ts), null until then and for Hands, when the tile shows `icon` instead
 * (sim/weapon-tile.ts tileLook).
 */
export type WeaponLook = TileLook<LucideIcon>;

/** What the buttons show, which the weapons set. */
export class WeaponHud {
  weapon: string;
  look: WeaponLook; // the weapon's picture, beside its name
  ammo: AmmoLabel;
  isAimKept = $state(false);
  isShown = $state(false); // with no weapon to take out, none of the buttons show
  isFireShown = $state(false); // Fire alone, for the guns of an RC toy you steer (lab rc), with or without a weapon
  isMeleeShown = $state(false); // Fire and Aim, which shove and kick on Hands, with or without a weapon
  handsLabel = $state<PadLabel | null>(null); // what Fire says on Hands, the weapons put away, where Aim kicks; null with a weapon out
  private readonly pad: HTMLElement;

  constructor(deps: WeaponHudDeps, weapon: string, look: WeaponLook, ammo: AmmoLabel) {
    this.weapon = $state(weapon);
    this.look = $state.raw(look); // replaced whole, never changed in place
    this.ammo = $state.raw(ammo); // replaced whole, never changed in place
    this.pad = deps.pad;
    mount(FireAimButtons, { target: deps.pad, anchor: deps.pad.firstChild ?? undefined, props: { hud: this, deps } });
    mount(WeaponButton, { target: deps.plates, props: { hud: this, deps } });
    mount(AmmoButton, { target: deps.plates, props: { hud: this, deps } }); // after the weapon's, as mount appends
  }

  /**
   * Shows Fire alone while the toy you steer has guns, even with no weapon of your own: three buttons with the toy's
   * two, which fit beside the joystick on a phone; with a weapon's Aim too, `lab` stacks the four as it does on foot.
   */
  showFireFor(toyGuns: boolean) {
    this.isFireShown = toyGuns;
  }

  /**
   * Shows the buttons while you have a weapon to take out and hides them while you have none; Fire and
   * Aim show without one, since on Hands they shove and kick, but not the weapon and ammo plates.
   */
  showFor(hasWeapon: boolean, hasMelee: boolean) {
    this.isShown = hasWeapon;
    this.isMeleeShown = hasMelee;
    this.pad.classList.toggle('lab', hasWeapon || hasMelee); // four buttons: the game's page stacks them on a narrow phone
  }
}
