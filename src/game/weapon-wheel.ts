// The weapon wheel (#526, lab: pickadoll): a ring of slices over the middle of the view, each a weapon and its ammo
// (./sim/loadout.ts), round a disc that names the slice pointed at, or what you hold. It only draws: the lab
// (./pickadoll.ts) opens it, says which slice is pointed at and carries out the pick. A page module: it uses the DOM.
import { createElement, type IconNode } from 'lucide';

/** One slot as the wheel shows it. */
export interface WheelSlot {
  name: string; // the weapon's, or Hands
  ammo: string | null; // the ammo's name, null on Hands and on a weapon that fires only its own
  icon: IconNode; // the ammo's, or the hand
}

const SVG_NS = 'http://www.w3.org/2000/svg';
// the ring in the SVG's units, its outer radius 100: the disc in the middle takes this much of it, and the slices
// are this share of a turn apart
const DISC_R = 36,
  GAP_TURN = 0.005;

// a point on a circle of radius r, a share of a turn clockwise from the top, as pointedSlot counts
const at = (r: number, turn: number) => {
  const a = turn * 2 * Math.PI;
  return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
};

// the slice of the ring from one share of a turn to another
function slicePath(from: number, to: number) {
  const large = to - from > 0.5 ? 1 : 0;
  return `M${at(100, from)}A100 100 0 ${large} 1 ${at(100, to)}L${at(DISC_R, to)}A${DISC_R} ${DISC_R} 0 ${large} 0 ${at(DISC_R, from)}Z`;
}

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
  private slots: HTMLElement[] = [];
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
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', slicePath(i / n - half, i / n + half));
      path.classList.toggle('held', i === held);
      this.slices.insertBefore(path, this.slices.lastChild); // under the disc
      return path;
    });
    this.slots = views.map((v, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.classList.toggle('held', i === held);
      slot.style.setProperty('--turn', i / n + 'turn');
      describe(slot, v);
      return slot;
    });
    this.labels.replaceChildren(...this.slots);
    this.pointed = -2; // so point(-1) below draws the middle
    this.point(-1, 0, 0);
    this.isOpen = true;
    this.el.classList.add('open');
  }

  /** Marks the slot pointed at, -1 for none, and moves the dot to the pointer: x and y from -1 to 1 of its reach. */
  point(index: number, x: number, y: number) {
    this.dot.style.setProperty('--x', x.toFixed(3));
    this.dot.style.setProperty('--y', y.toFixed(3));
    this.dot.classList.toggle('dead', index < 0);
    if (index === this.pointed) return;
    this.paths[this.pointed]?.classList.remove('pointed');
    this.slots[this.pointed]?.classList.remove('pointed');
    this.pointed = index;
    this.paths[index]?.classList.add('pointed');
    this.slots[index]?.classList.add('pointed');
    const v = this.views[index] ?? this.holding;
    if (!v) return this.centre.replaceChildren();
    describe(this.centre, v);
    if (index < 0) {
      const hint = document.createElement('small');
      hint.textContent = 'Let go to keep';
      this.centre.append(hint);
    }
  }

  /** Hides the wheel. */
  hide() {
    this.holding = null;
    this.pointed = -2; // so the middle empties even when nothing was pointed at
    this.point(-1, 0, 0); // and the middle goes quiet, so a screen reader doesn't find it later
    this.isOpen = false;
    this.el.classList.remove('open');
  }
}
