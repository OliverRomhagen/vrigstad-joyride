// The weapon wheel (#526, lab: pickadoll): a ring of slots over the middle of the view, each a weapon and its ammo
// (../sim/loadout.ts). It only shows: the lab (../pickadoll.ts) opens it, says which slot is pointed at and carries out
// the pick. This holds what the wheel shows, and ./WeaponWheel.svelte draws it.
import type { LucideIcon } from '@lucide/svelte';
import { mount } from 'svelte';
import WeaponWheelView from './WeaponWheel.svelte';

/** One slot as the wheel shows it. */
export interface WheelSlot {
  name: string; // the weapon's, or Hands
  ammo: string | null; // the ammo's name, null on Hands
  icon: LucideIcon;
}

/** The ring of slots, shown while Q or the weapon button is held. */
export class WeaponWheel {
  private shownSlots = $state.raw<readonly WheelSlot[]>([]);
  private heldSlot = $state(-1);
  private pointedSlot = $state(-1);
  private isOpen = $state(false);

  constructor(parent: HTMLElement) {
    mount(WeaponWheelView, { target: parent, props: { wheel: this } });
  }

  get open() {
    return this.isOpen;
  }

  get slots() {
    return this.shownSlots;
  }

  /** The slot you hold, marked on the wheel. */
  get held() {
    return this.heldSlot;
  }

  /** The slot pointed at, -1 for none. */
  get pointed() {
    return this.pointedSlot;
  }

  /** Shows the slots, clockwise from the top, with the one you hold marked. */
  show(slots: readonly WheelSlot[], held: number) {
    this.shownSlots = slots;
    this.heldSlot = held;
    this.pointedSlot = -1;
    this.isOpen = true;
  }

  /** Marks the slot pointed at, -1 for none. */
  point(index: number) {
    this.pointedSlot = index;
  }

  /** Hides the wheel. */
  hide() {
    this.pointedSlot = -1; // and the middle's label goes quiet, so a screen reader doesn't find it later
    this.isOpen = false;
  }
}
