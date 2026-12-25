// The crosser's plastics, graphics and number (#1784), drawn together. They share the model's materials (the shrouds' white
// plastic, the panels, the number plates), so each drawer sets its choice here and the bike is restyled from all three: a drawer
// running alone would clone the others' clones.
//
// The Husqvarna's parts, by the words in their material names (tools/vehicles/husqvarna_250cr.py): `white plastic` the fenders and
// shrouds, `tank stripe blue` the panels, `tank stripe yellow` and `plate ring` the trim, `plate white` the number plates (the one
// on the fork, and the ones on the seat's sides). The model's meshes have no uv: render/car-parts/bike-uv.ts projects them.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { type BikePattern, numberTexture, patternTexture } from './bike-textures';
import { BikeUv, ensureBikeUv } from './bike-uv';
import type { PartTarget } from './index';

/** What the three drawers choose. */
export const BikeLook = { PLASTICS: 'plastics', GRAPHICS: 'graphics', NUMBER: 'number' } as const;
export type BikeLook = (typeof BikeLook)[keyof typeof BikeLook];

const Role = { BODY: 'body', PANEL: 'panel', TRIM: 'trim', PLATE: 'plate' } as const;
type Role = (typeof Role)[keyof typeof Role];
const ROLE_OF: readonly (readonly [RegExp, Role])[] = [
  [/white plastic/, Role.BODY],
  [/tank stripe blue/, Role.PANEL],
  [/tank stripe yellow|plate ring/, Role.TRIM],
  [/plate white/, Role.PLATE],
];

const DARK = '#1b1d22',
  WHITE = '#f2f3f5',
  BLUE = '#1c4fb5';
/** Each option's colours (sRGB) for the four roles. */
const PLASTICS: Readonly<Record<string, Record<Role, string>>> = {
  orange: { body: '#f26a1b', panel: DARK, trim: WHITE, plate: WHITE },
  'white-blue': { body: WHITE, panel: BLUE, trim: BLUE, plate: BLUE },
  lime: { body: '#86c440', panel: DARK, trim: WHITE, plate: WHITE },
  yellow: { body: '#f2c21b', panel: DARK, trim: WHITE, plate: WHITE },
};

const STOCK_KEY = 'stockBikeMaterial';
const STEERING = 'steering';
const NUMBER_ID = /^nr-(\d+)$/;

interface State {
  choice: Record<BikeLook, string | null>;
  made: Map<string, THREE.Material>; // by variant: what the bike wears now
}
const states = new WeakMap<THREE.Object3D, State>();

/** The css colour of a material's colour (linear, as `col()` makes it). */
function cssOf(c: THREE.Color) {
  const s = c.clone().convertLinearToSRGB(),
    h = (v: number) =>
      Math.round(Math.min(Math.max(v, 0), 1) * 255)
        .toString(16)
        .padStart(2, '0');
  return `#${h(s.r)}${h(s.g)}${h(s.b)}`;
}

/** Sets one of the three choices and restyles the bike from all of them; a null for every one puts the stock parts back. */
export function applyBikeLook({ root, materials }: PartTarget, which: BikeLook, id: string | null) {
  const state = states.get(root) ?? { choice: { plastics: null, graphics: null, number: null }, made: new Map() };
  if (state.choice[which] === id) return; // every part change runs every drawer, on the cars too: nothing here changed
  states.set(root, state);
  state.choice[which] = id;
  const { plastics, graphics, number } = state.choice,
    palette = plastics ? PLASTICS[plastics] : undefined,
    digits = number ? Number(NUMBER_ID.exec(number)?.[1]) : Number.NaN,
    before = state.made,
    made = new Map<string, THREE.Material>();
  state.made = made;
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    node.userData[STOCK_KEY] ??= node.material;
    const stock = node.userData[STOCK_KEY] as THREE.Material,
      role = ROLE_OF.find(([words]) => words.test(stock.name.toLowerCase()))?.[1];
    if (!role || !(stock instanceof THREE.MeshStandardMaterial)) return;
    const front = node.parent?.name === STEERING,
      pattern = role === Role.BODY && graphics ? (graphics as BikePattern) : null,
      plate = role === Role.PLATE && !Number.isNaN(digits),
      ground = palette ? palette[role] : cssOf(stock.color);
    if (!palette && !pattern && !plate) {
      node.material = stock;
      return;
    }
    const variant = `${stock.uuid}:${ground}:${pattern ?? ''}:${plate ? (front ? 'f' : 's') + digits : ''}`;
    let m = made.get(variant) ?? before.get(variant); // the parts the change doesn't touch keep their material
    if (!m) {
      m = stock.clone();
      const own = m as THREE.MeshStandardMaterial;
      if (pattern) {
        own.map = patternTexture(pattern, ground);
        own.color.set(0xffffff);
      } else if (plate) {
        own.map = numberTexture(digits, ground);
        own.color.set(0xffffff);
      } else own.color.copy(col(ground));
      own.name = stock.name; // the ramp the cel-shaded style picks reads the name
      materials.add(m);
    }
    made.set(variant, m);
    if (pattern) ensureBikeUv(node.geometry, BikeUv.PATTERN);
    if (plate) ensureBikeUv(node.geometry, front ? BikeUv.FRONT_NUMBER : BikeUv.SIDE_NUMBER);
    node.material = m;
  });
  for (const [variant, m] of before) {
    if (made.has(variant)) continue;
    materials.delete(m);
    m.dispose();
  }
}
