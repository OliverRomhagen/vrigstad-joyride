// The weapon wheel (#526, lab: pickadoll): a ring of slices over the middle of the view, each a weapon and its ammo
// (./sim/loadout.ts), round a disc that names the slice pointed at, or what you hold. It only draws: the lab
// (./pickadoll.ts) opens it, says which slice is pointed at and carries out the pick. A page module: it uses the DOM.
import { createElement, type IconNode } from 'lucide';
import { FAN_ITEM_TURN } from './sim/loadout';

/** One slot as the wheel shows it. */
export interface WheelSlot {
  name: string; // the weapon's, or Hands
  ammo: string | null; // the ammo's name, null on Hands and on a weapon that fires only its own
  icon: IconNode; // the ammo's, or the hand
  key?: string; // the number key that takes it, shown near the rim
}

/** One ammo in a slot's fan. */
export interface FanAmmo {
  name: string;
  icon: IconNode;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
// the ring in the SVG's units, its outer radius 100: the disc in the middle takes this much of it, the slices are
// this share of a turn apart, and a slot's ammo fans out between these radii, just beyond the ring
const DISC_R = 36,
  GAP_TURN = 0.005,
  FAN_IN = 103,
  FAN_OUT = 124;

// a point on a circle of radius r, a share of a turn clockwise from the top, as pointedSlot counts
const at = (r: number, turn: number) => {
  const a = turn * 2 * Math.PI;
  return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
};

// a slice of a ring, from one share of a turn to another
function slicePath(from: number, to: number, inner = DISC_R, outer = 100) {
  const large = to - from > 0.5 ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}Z`;
}

const svgPath = (d: string, cls: string) => {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.classList.add(cls);
  return path;
};

// a weapon's name over a row with its ammo's icon and name
function describe(parent: HTMLElement, v: WheelSlot) {
  const name = document.createElement('b'),
    ammo = document.createElement('span');
  name.textContent = v.name;
  ammo.className = 'ammo';
  ammo.append(createElement(v.icon, { 'aria-hidden': 'true' }), v.ammo ?? '');
  parent.replaceChildren(name, ammo);
}

/** The ring, built once and shown while Q or the weapon button is held. */
export class WeaponWheel {
  private readonly el: HTMLElement;
  private readonly slices: SVGSVGElement;
  private readonly labels: HTMLElement;
  private readonly dot: HTMLElement; // where the mouse or the drag points, inside the disc
  private readonly centre: HTMLElement; // the slot pointed at, or what you hold, in full
  private paths: SVGPathElement[] = [];
  // the open fan: its slot (-1 while none is open), its ammos, their slices and labels, and the one pointed at
  private fanSlot = -1;
  private fanAmmos: readonly FanAmmo[] = [];
  private fanPaths: SVGPathElement[] = [];
  private fanLabels: HTMLElement[] = [];
  private fanPointed = -1;
  private slotLabels: HTMLElement[] = [];
  private views: readonly WheelSlot[] = [];
  private holding: WheelSlot | null = null;
  private pointed = -1;
  private isOpen = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'lab-wheel';
    this.slices = document.createElementNS(SVG_NS, 'svg');
    this.slices.setAttribute('viewBox', '-100 -100 200 200');
    this.slices.setAttribute('aria-hidden', 'true');
    const disc = document.createElementNS(SVG_NS, 'circle');
    disc.setAttribute('r', String(DISC_R - 1.5));
    disc.classList.add('disc');
    this.slices.append(disc);
    this.labels = document.createElement('div');
    this.labels.className = 'labels';
    this.labels.setAttribute('aria-hidden', 'true'); // read out through the disc's live label instead
    this.dot = document.createElement('i');
    this.dot.className = 'dot';
    this.centre = document.createElement('p');
    this.centre.className = 'centre';
    this.centre.setAttribute('aria-live', 'polite');
    this.centre.setAttribute('aria-atomic', 'true'); // its lines are rebuilt together: read them as one
    this.el.append(this.slices, this.labels, this.dot, this.centre);
    parent.append(this.el);
  }

  get open() {
    return this.isOpen;
  }

  /** Shows the slots, clockwise from the top, with the one you hold marked, and what you hold in the middle. */
  show(views: readonly WheelSlot[], held: number, holding: WheelSlot) {
    this.views = views;
    this.holding = holding;
    const n = views.length,
      half = n > 1 ? 0.5 / n - GAP_TURN / 2 : 0.4995; // a lone slot takes the whole ring, near enough
    for (const p of this.paths) p.remove();
    this.paths = views.map((_v, i) => {
      const path = svgPath(slicePath(i / n - half, i / n + half), 'slice');
      path.classList.toggle('held', i === held);
      this.slices.insertBefore(path, this.slices.lastChild); // under the disc
      return path;
    });
    this.slotLabels = views.map((v, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.classList.toggle('held', i === held);
      slot.style.setProperty('--turn', i / n + 'turn');
      describe(slot, v);
      return slot;
    });
    const caps = views.flatMap((v, i) => {
      if (!v.key) return [];
      const cap = document.createElement('kbd');
      cap.textContent = v.key;
      cap.style.setProperty('--turn', (i - 0.3) / n + 'turn'); // in the slice's corner, clear of its name
      return [cap];
    });
    this.labels.replaceChildren(...this.slotLabels, ...caps);
    // shown before the middle is written: a screen reader doesn't read a live region that changes while hidden
    this.isOpen = true;
    this.el.classList.add('open');
    this.pointed = -2; // so point(-1) below draws the middle
    this.point(-1, 0, 0);
  }

  /** Marks the slot pointed at, -1 for none, and moves the dot to the pointer: x and y from -1 to 1 of its reach. */
  point(index: number, x: number, y: number) {
    this.dot.style.setProperty('--x', x.toFixed(3));
    this.dot.style.setProperty('--y', y.toFixed(3));
    this.dot.classList.toggle('dead', index < 0);
    if (index === this.pointed) return;
    this.paths[this.pointed]?.classList.remove('pointed');
    this.slotLabels[this.pointed]?.classList.remove('pointed');
    this.pointed = index;
    this.paths[index]?.classList.add('pointed');
    this.slotLabels[index]?.classList.add('pointed');
    const v = this.views[index] ?? this.holding;
    if (!v) return this.centre.replaceChildren();
    describe(this.centre, v);
    if (index < 0) {
      const hint = document.createElement('small');
      hint.textContent = 'Let go to keep';
      this.centre.append(hint);
    }
  }

  get fanOpen() {
    return this.fanSlot >= 0;
  }

  /** Fans out the ammos slot `slot` can hold, beyond the ring, with the one it holds marked. */
  openFan(slot: number, ammos: readonly FanAmmo[], held: number) {
    this.closeFan();
    const mid = slot / this.views.length,
      half = FAN_ITEM_TURN / 2 - GAP_TURN / 2;
    this.fanSlot = slot;
    this.fanAmmos = ammos;
    this.fanPaths = ammos.map((_a, i) => {
      const turn = mid + (i - (ammos.length - 1) / 2) * FAN_ITEM_TURN,
        path = svgPath(slicePath(turn - half, turn + half, FAN_IN, FAN_OUT), 'fan');
      path.classList.toggle('held', i === held);
      this.slices.insertBefore(path, this.slices.lastChild);
      return path;
    });
    this.fanLabels = ammos.map((a, i) => {
      const label = document.createElement('span');
      label.className = 'fan-item';
      label.classList.toggle('held', i === held);
      label.style.setProperty('--turn', mid + (i - (ammos.length - 1) / 2) * FAN_ITEM_TURN + 'turn');
      label.append(createElement(a.icon, { 'aria-hidden': 'true' })); // the middle names the one pointed at
      return label;
    });
    this.labels.append(...this.fanLabels);
    this.el.classList.add('fanned');
    this.fanPointed = -2; // so pointFan(-1) below draws the middle
    this.pointFan(-1);
  }

  /** Marks the ammo pointed at in the open fan, -1 for none: then letting go takes the slot as it is. */
  pointFan(index: number) {
    if (index === this.fanPointed || this.fanSlot < 0) return;
    this.fanPaths[this.fanPointed]?.classList.remove('pointed');
    this.fanLabels[this.fanPointed]?.classList.remove('pointed');
    this.fanPointed = index;
    this.fanPaths[index]?.classList.add('pointed');
    this.fanLabels[index]?.classList.add('pointed');
    const slot = this.views[this.fanSlot],
      ammo = this.fanAmmos[index];
    describe(this.centre, ammo ? { name: slot.name, ammo: ammo.name, icon: ammo.icon } : slot);
    if (!ammo) {
      const hint = document.createElement('small');
      hint.textContent = 'Move out for ammo';
      this.centre.append(hint);
    }
  }

  /** Folds the fan away, if one is open. */
  closeFan() {
    if (this.fanSlot < 0) return;
    for (const el of [...this.fanPaths, ...this.fanLabels]) el.remove();
    this.fanPaths = [];
    this.fanLabels = [];
    this.fanSlot = this.fanPointed = -1;
    this.el.classList.remove('fanned');
  }

  /** Hides the wheel. */
  hide() {
    this.closeFan();
    this.holding = null;
    this.pointed = -2; // so the middle empties even when nothing was pointed at
    this.point(-1, 0, 0); // and the middle goes quiet, so a screen reader doesn't find it later
    this.isOpen = false;
    this.el.classList.remove('open');
  }
}
