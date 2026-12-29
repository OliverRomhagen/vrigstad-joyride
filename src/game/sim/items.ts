// Items (docs/plans/powers.md): what you wear decides how you move. A power comes from an item in a slot of the body,
// any body; each item has three tiers, and each tier adds a move. Conny's kit is the rocket and EPA-lillebror's the
// sneakers: their labs wear those at the top tier, and ?lab=characters&wear= puts any items on the box person.
// Plain data and functions: no DOM, no three.js.
import { type FootInput, type FootMoves, HOP, type HopStep, type PlayerState } from '#game/player';

/** The items there are, by the names players read and type. */
export const Item = { RAKETEN: 'raketen', DOJORNA: 'dojorna', ARMBANDET: 'armbandet' } as const;
export type Item = (typeof Item)[keyof typeof Item];

/** Where on the body an item sits: one item per slot. Slots can share a button: the back and the feet both use Jump. */
const Slot = { BACK: 'back', FEET: 'feet', WRIST: 'wrist' } as const;
type Slot = (typeof Slot)[keyof typeof Slot];

/**
 * The order the loop steps each slot's foot moves in (combineMoves): the feet first, so a burst takes its Jump press
 * before anything else sees it, and the back last, as it owns the air. A new slot with foot moves takes its place here.
 */
const STEP_ORDER: readonly Slot[] = [Slot.FEET, Slot.WRIST, Slot.BACK];

/** Every move an item can give, named as they're typed and read. */
export const Move = {
  BOOST: 'boost',
  HOVER: 'hover',
  SLAM: 'slam',
  BURST: 'burst',
  WALL_RUN: 'wall-run',
  AFTERIMAGE: 'afterimage',
  INVISIBILITY: 'invisibility',
  QUICK_VANISH: 'quick-vanish',
} as const;
export type Move = (typeof Move)[keyof typeof Move];

/** the top tier: all in on an item */
export const MAX_TIER = 3;

/**
 * Each item's slot, and its moves with the tier each comes at. A move that `yields` waits while another item holds the
 * body (the sneakers on a wall: FootMoves.holdsBody); one that doesn't takes the body off the hold (FootMoves.letGo).
 */
const ITEMS: Readonly<Record<Item, { slot: Slot; moves: readonly { move: Move; tier: number; yields?: boolean }[] }>> =
  {
    // Raketen, on Conny's back: Jump and Use in the air. On a wall the run holds him: only a slam takes him off it
    [Item.RAKETEN]: {
      slot: Slot.BACK,
      moves: [
        { move: Move.BOOST, tier: 1, yields: true },
        { move: Move.HOVER, tier: 2, yields: true },
        { move: Move.SLAM, tier: 3 },
      ],
    },
    // Dojorna, lillebror's sneakers: Jump while running
    [Item.DOJORNA]: {
      slot: Slot.FEET,
      moves: [
        { move: Move.BURST, tier: 1 },
        { move: Move.WALL_RUN, tier: 2 },
        { move: Move.AFTERIMAGE, tier: 3 },
      ],
    },
    // Armbandet, Kaparen's cloaking bracelet: a button of its own. Its tier 1, quiet steps, comes with Kaparen's lab
    [Item.ARMBANDET]: {
      slot: Slot.WRIST,
      moves: [
        { move: Move.INVISIBILITY, tier: 2 },
        { move: Move.QUICK_VANISH, tier: 3 },
      ],
    },
  };

/** The tier of each item worn, 0 for one not worn. */
export type Worn = Record<Item, number>;

export const nothingWorn = (): Worn => ({ [Item.RAKETEN]: 0, [Item.DOJORNA]: 0, [Item.ARMBANDET]: 0 });

/** The URL parameter whose items the box person wears, with ?lab=characters; parseWear reads its value. */
export const WEAR_PARAM = 'wear';

/** What an empty `wear=`, and the older ?lab=powers without one, put on: the rocket at the top tier, the sneakers' first */
export const DEFAULT_WEAR = `${Item.RAKETEN}:${MAX_TIER},${Item.DOJORNA}:1`;

/** What a `wear=` value gave: the tiers, and what in it couldn't be used, to warn about. */
export interface ParsedWear {
  worn: Worn;
  problems: string[];
}

const isItem = (s: string): s is Item => (Object.values(Item) as string[]).includes(s);

/**
 * Reads `raketen:3,dojorna:1`: an item and its tier, comma-separated, or an item alone, at the top tier; tier 0 takes
 * it off. A tier is cut to MAX_TIER; an unknown item, a tier that isn't a number or is below 0, or a second item for a
 * slot already taken is left out, and named in `problems`, as is an item worn at a tier that gives no move yet.
 */
export function parseWear(value: string): ParsedWear {
  const worn = nothingWorn(),
    problems: string[] = [],
    taken = new Map<Slot, Item>();
  for (const part of value.split(',')) {
    const entry = part.trim();
    if (!entry) continue;
    const [name, tierText] = entry.split(':').map(s => s.trim().toLowerCase()),
      tier = tierText === undefined ? MAX_TIER : Number(tierText);
    if (!isItem(name)) {
      problems.push(`unknown item "${name}"`);
      continue;
    }
    if (!tierText && tierText !== undefined) {
      problems.push(`"${entry}" needs a tier, 1 to ${MAX_TIER}`);
      continue;
    }
    if (!Number.isFinite(tier) || tier < 0) {
      problems.push(`"${entry}" needs a tier, 1 to ${MAX_TIER}`);
      continue;
    }
    if (Math.round(tier) === 0) {
      worn[name] = 0;
      continue;
    }
    const slot = ITEMS[name].slot,
      other = taken.get(slot);
    if (other && other !== name) {
      problems.push(`${name} and ${other} both go on the ${slot}: ${other} stays`);
      continue;
    }
    taken.set(slot, name);
    worn[name] = Math.min(MAX_TIER, Math.round(tier));
    if (!ITEMS[name].moves.some(m => m.tier <= worn[name]))
      problems.push(`${name} at tier ${worn[name]} gives nothing yet`);
  }
  return { worn, problems };
}

/** Whether what's worn gives `move`. */
export function hasMove(worn: Readonly<Worn>, move: Move): boolean {
  for (const item of Object.values(Item))
    if (ITEMS[item].moves.some(m => m.move === move && worn[item] >= m.tier)) return true;
  return false;
}

/** Whether what's worn gives `move` now: one that yields waits while another item holds the body (`held`). */
export function canUse(worn: Readonly<Worn>, move: Move, held: boolean): boolean {
  if (!hasMove(worn, move)) return false;
  return !held || !Object.values(ITEMS).some(i => i.moves.some(m => m.move === move && m.yields));
}

/**
 * The foot moves of the items worn, as one, for the loop: null with none, an item's own with one. With more, each
 * `pace` in turn, in their slots' STEP_ORDER, multiplied (a burst takes the Jump press, so a later item doesn't also
 * see it), then each `hop` in turn. The hop's numbers are the last item's, the one on the back, which owns the air, but
 * for the gravity of an item that holds the body (sneakers on a wall), and a roof's edge is grabbed only if every item
 * lets it be. The body is held while any item holds it, and a let-go reaches every item.
 */
export function combineMoves(byItem: Readonly<Partial<Record<Item, FootMoves>>>): FootMoves | null {
  const list: FootMoves[] = [];
  for (const slot of STEP_ORDER)
    for (const item of Object.values(Item)) {
      const moves = byItem[item];
      if (moves && ITEMS[item].slot === slot) list.push(moves);
    }
  if (list.length <= 1) return list[0] ?? null;
  const out: HopStep = { ...HOP };
  return {
    pace: (p: PlayerState, dt: number, input: FootInput) => {
      let k = 1;
      for (const m of list) if (m.pace) k *= m.pace(p, dt, input);
      return k;
    },
    hop: (p: PlayerState, dt: number, input: FootInput) => {
      out.grabsEdges = true;
      let heldMs2 = Number.NaN;
      for (const m of list) {
        const how = m.hop(p, dt, input);
        out.jumpMs = how.jumpMs;
        out.gravityMs2 = how.gravityMs2;
        out.grabsEdges &&= how.grabsEdges;
        if (m.holdsBody?.()) heldMs2 = how.gravityMs2;
      }
      if (!Number.isNaN(heldMs2)) out.gravityMs2 = heldMs2;
      return out;
    },
    holdsBody: () => list.some(m => m.holdsBody?.()),
    letGo: () => {
      for (const m of list) m.letGo?.();
    },
  };
}
