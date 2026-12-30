// The weapon wheel (#526): a ring of slices over the middle of the view, each a weapon and its ammo
// (../sim/loadout.ts), round a disc that names the slice pointed at, or what you hold. It only shows: the weapons
// (../pickadoll.ts) open it, say which slice is pointed at and carry out the pick. This holds what the wheel shows, and
// ./WeaponWheel.svelte draws it.
import type { LucideIcon } from '@lucide/svelte';
import { mount } from 'svelte';
import WeaponWheelView from './WeaponWheel.svelte';
import type { WeaponLook } from './weapon-hud.svelte';

/** One slot as the wheel shows it. */
export interface WheelSlot {
  name: string; // the weapon's, or Hands
  ammo: string | null; // the ammo's name, null on Hands and on a weapon that fires only its own
  icon: LucideIcon; // the ammo's, or the hand
  look: WeaponLook; // the weapon's picture, over its name
  key?: string; // the number key that takes it, shown near the rim
}

/** One ammo in a slot's fan. */
export interface FanAmmo {
  name: string;
  icon: LucideIcon;
}

/** The ring, shown while Q or the weapon button is held. */
export class WeaponWheel {
  private shownSlots = $state.raw<readonly WheelSlot[]>([]);
  private heldSlot = $state(-1);
  private holdingSlot = $state.raw<WheelSlot | null>(null);
  private pointedSlot = $state(-1);
  private pointerAt = $state.raw({ x: 0, y: 0 });
  private isOpen = $state(false);
  // the open fan: its slot (-1 while none is open), its ammos, the one the slot holds and the one pointed at
  private fanSlotIndex = $state(-1);
  private shownFan = $state.raw<readonly FanAmmo[]>([]);
  private fanHeldIndex = $state(-1);
  private fanPointedIndex = $state(-1);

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

  /** What you hold, which the middle names while no slot is pointed at; null while the wheel is shut. */
  get holding() {
    return this.holdingSlot;
  }

  /** The slot pointed at, -1 for none. */
  get pointed() {
    return this.pointedSlot;
  }

  /** Where the mouse or the drag points: x and y from -1 to 1 of its reach. */
  get pointer() {
    return this.pointerAt;
  }

  get fanOpen() {
    return this.fanSlotIndex >= 0;
  }

  /** The slot whose ammo is fanned out, -1 for none. */
  get fanSlot() {
    return this.fanSlotIndex;
  }

  get fan() {
    return this.shownFan;
  }

  /** The ammo in the fan that its slot holds. */
  get fanHeld() {
    return this.fanHeldIndex;
  }

  /** The ammo pointed at in the fan, -1 for none. */
  get fanPointed() {
    return this.fanPointedIndex;
  }

  /** Shows the slots, clockwise from the top, with the one you hold marked, and what you hold in the middle. */
  show(slots: readonly WheelSlot[], held: number, holding: WheelSlot) {
    this.shownSlots = slots;
    this.heldSlot = held;
    this.holdingSlot = holding;
    this.closeFan();
    this.point(-1, 0, 0);
    this.isOpen = true;
  }

  /** Marks the slot pointed at, -1 for none, and moves the dot to the pointer: x and y from -1 to 1 of its reach. */
  point(index: number, x: number, y: number) {
    this.pointedSlot = index;
    this.pointerAt = { x, y };
  }

  /** Fans out the ammos slot `slot` can hold, beyond the ring, with the one it holds marked. */
  openFan(slot: number, ammos: readonly FanAmmo[], held: number) {
    this.fanSlotIndex = slot;
    this.shownFan = ammos;
    this.fanHeldIndex = held;
    this.fanPointedIndex = -1;
  }

  /** Marks the ammo pointed at in the open fan, -1 for none: then letting go takes the slot as it is. */
  pointFan(index: number) {
    if (this.fanSlotIndex >= 0) this.fanPointedIndex = index;
  }

  /** Folds the fan away, if one is open. */
  closeFan() {
    this.fanSlotIndex = this.fanPointedIndex = -1;
    this.shownFan = [];
  }

  /** Shows each slot's picture anew: one that wasn't drawn as the wheel opened may be now. */
  redraw(looks: readonly WeaponLook[]) {
    if (!this.isOpen) return;
    this.shownSlots = this.shownSlots.map((s, i) => ({ ...s, look: looks[i] ?? s.look }));
  }

  /** Hides the wheel. */
  hide() {
    this.closeFan();
    this.point(-1, 0, 0);
    this.holdingSlot = null; // and the middle goes quiet, so a screen reader doesn't find it later
    this.isOpen = false;
  }
}
